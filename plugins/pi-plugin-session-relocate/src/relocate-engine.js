import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { RelocateError, errorMessage } from "./errors.js";
import {
  isWithinRoot,
  mapProjectCwd,
  samePath,
  sessionDirForCwd,
  sessionPathKey,
} from "./paths.js";
import {
  buildRelocatedContent,
  isRelocatedContentCompatible,
  relocatedContentHasNote,
  rewriteReferencesInContent,
  writeSessionFileAtomicSync,
} from "./session-file.js";

function uniqueBlockers(blockers) {
  return [...new Set(blockers)];
}

function addChild(map, parentId, childId) {
  const children = map.get(parentId) ?? [];
  if (!children.includes(childId)) children.push(childId);
  map.set(parentId, children);
}

function isHiddenRelation(relation) {
  return relation?.kind === "subagent" || relation?.kind === "side";
}

function hiddenParentId(session) {
  const relation = session.relation;
  return relation && (relation.kind === "subagent" || relation.kind === "side") ? relation.parentSessionId : null;
}

function normalizeTargetCwd(raw) {
  if (typeof raw !== "string") throw new RelocateError("cwd-invalid", 400, "cwd is required");
  const trimmed = raw.trim();
  if (!trimmed || !isAbsolute(trimmed)) {
    throw new RelocateError("cwd-invalid", 400, "cwd must be an absolute path");
  }
  const target = resolve(trimmed);
  let isDirectory = false;
  try {
    isDirectory = statSync(target).isDirectory();
  } catch {
    // 统一在下方以 cwd-invalid 拒绝。
  }
  if (!isDirectory) throw new RelocateError("cwd-invalid", 400, `Directory does not exist: ${trimmed}`);
  return target;
}

function validateSelector(raw) {
  if (!raw || typeof raw !== "object") {
    throw new RelocateError("invalid-request", 400, "selector is required");
  }
  if (raw.kind === "session" && typeof raw.id === "string" && raw.id.trim()) {
    return { kind: "session", id: raw.id.trim() };
  }
  if (raw.kind === "project" && typeof raw.projectKey === "string" && raw.projectKey.trim()) {
    return {
      kind: "project",
      projectKey: raw.projectKey.trim(),
      ...(typeof raw.sourceRoot === "string" && raw.sourceRoot.trim() ? { sourceRoot: raw.sourceRoot.trim() } : {}),
    };
  }
  throw new RelocateError("invalid-request", 400, "selector must name a session or project");
}

function normalizeSession(session) {
  return {
    ...session,
    path: typeof session.path === "string" ? session.path : "",
    cwd: typeof session.cwd === "string" ? session.cwd : "",
  };
}

function sessionTitle(session) {
  return session?.name || session?.firstMessage || undefined;
}

export function createRelocateEngine(options) {
  const {
    listSessions,
    validateCwd,
    runtime,
    transferProjectUiState,
    now = () => new Date().toISOString(),
    uuid,
  } = options;

  function sessionFilePath(session) {
    const wrapper = runtime.getWrapper(session.id);
    const wrapperPath = wrapper && typeof wrapper.sessionFile === "string" ? wrapper.sessionFile.trim() : "";
    const sessionPath = typeof session.path === "string" ? session.path.trim() : "";
    return wrapperPath || sessionPath || null;
  }

  async function collectCatalogue() {
    const payload = await listSessions();
    const sessions = payload.sessions.map(normalizeSession);
    const byId = new Map(sessions.map((session) => [session.id, session]));
    const childrenByParent = new Map();
    for (const session of sessions) {
      const parentId = hiddenParentId(session);
      if (parentId) addChild(childrenByParent, parentId, session.id);
    }
    return {
      sessions,
      byId,
      childrenByParent,
      runningIds: new Set(payload.runningSessionIds ?? []),
    };
  }

  function isRunningOrStarting(sessionId, catalogue) {
    if (catalogue?.runningIds?.has(sessionId)) return true;
    return runtime.isRunningOrStarting(sessionId);
  }

  function familyMemberIds(rootId, catalogue) {
    const ids = [];
    const seen = new Set();
    const visit = (id) => {
      if (seen.has(id)) return;
      seen.add(id);
      for (const child of catalogue.childrenByParent.get(id) ?? []) visit(child);
      ids.push(id);
    };
    visit(rootId);
    return ids;
  }

  function targetSessionPath(newCwd, oldPath, agentDir) {
    return join(sessionDirForCwd(newCwd, agentDir), basename(oldPath));
  }

  async function resolveTargetProject(cwd) {
    try {
      return await validateCwd(cwd);
    } catch (error) {
      if (error && typeof error === "object" && (error.status === 400 || error.status === 404)) {
        throw new RelocateError("cwd-invalid", 400, errorMessage(error));
      }
      throw error;
    }
  }

  function externalReferencesFor(familyIds, catalogue) {
    const refs = [];
    for (const session of catalogue.sessions) {
      if (familyIds.has(session.id)) continue;
      const parentId = hiddenParentId(session) ?? session.parentSessionId;
      if (!parentId || !familyIds.has(parentId)) continue;
      const running = isRunningOrStarting(session.id, catalogue);
      refs.push({
        sessionId: session.id,
        ...(sessionTitle(session) ? { title: sessionTitle(session) } : {}),
        running,
        status: running ? "blocked" : "would-update",
      });
    }
    return refs;
  }

  function familyPlan(root, selector, planBase, catalogue, agentDir) {
    const memberIds = familyMemberIds(root.id, catalogue);
    const orderedIds = [root.id, ...memberIds.filter((id) => id !== root.id)];
    const familyIds = new Set(orderedIds);
    const mappedRootCwd = selector.kind === "project" && planBase.sourceRoot
      ? mapProjectCwd(root.cwd, planBase.sourceRoot, planBase.targetCwd)
      : planBase.targetCwd;
    let targetDirectoryExists = false;
    if (mappedRootCwd) {
      try {
        targetDirectoryExists = statSync(mappedRootCwd).isDirectory();
      } catch {
        targetDirectoryExists = false;
      }
    }
    const externalReferences = externalReferencesFor(familyIds, catalogue);
    const referencingRunning = externalReferences.some((ref) => ref.running);

    const members = orderedIds.map((id, index) => {
      const session = catalogue.byId.get(id);
      const kind = index === 0 ? "root" : session?.relation?.kind === "side" ? "side" : "subagent";
      const oldCwd = session?.cwd ?? root.cwd;
      const oldPath = session ? sessionFilePath(session) : null;
      const blockers = [];
      const unsaved = Boolean(!session || session.transient || !oldPath);
      const running = isRunningOrStarting(id, catalogue) || Boolean(runtime.isCwdStarting?.(oldCwd));
      if (unsaved) blockers.push("unsaved");
      else if (!existsSync(oldPath)) blockers.push("source-missing");
      if (running) blockers.push("running");
      const newCwd = mappedRootCwd;
      if (!newCwd) blockers.push("outside-project");
      if (newCwd && !targetDirectoryExists) blockers.push("target-missing");
      const noop = Boolean(newCwd && samePath(oldCwd, newCwd));
      let newPath = null;
      if (newCwd && oldPath) {
        newPath = noop ? oldPath : targetSessionPath(newCwd, oldPath, agentDir);
        if (
          !noop
          && !unsaved
          && existsSync(oldPath)
          && existsSync(newPath)
          && sessionPathKey(newPath) !== sessionPathKey(oldPath)
        ) {
          // 目标已存在：若是上次写到一半的半成品（内容仅改 header cwd，或带本插件隐藏说明），
          // 允许重试幂等完成；否则才是 target-conflict。
          let compatible = false;
          try {
            const sourceContent = readFileSync(oldPath, "utf8");
            const existingContent = readFileSync(newPath, "utf8");
            let oldCwdInHeader = oldCwd;
            try {
              const header = JSON.parse(sourceContent.split("\n")[0].replace(/\r$/, ""));
              if (header && typeof header.cwd === "string" && header.cwd) oldCwdInHeader = header.cwd;
            } catch {
              oldCwdInHeader = oldCwd;
            }
            compatible = isRelocatedContentCompatible(existingContent, sourceContent, oldCwdInHeader, newCwd);
          } catch {
            compatible = false;
          }
          if (!compatible) blockers.push("target-conflict");
        }
      }
      const unique = uniqueBlockers(blockers);
      const status = unique.length > 0 ? "blocked" : noop ? "noop" : "ready";
      const title = session ? sessionTitle(session) : undefined;
      return {
        sessionId: id,
        kind,
        ...(title ? { title } : {}),
        oldPath,
        oldCwd,
        newCwd,
        newPath,
        status,
        blockers: unique,
        running,
        unsaved,
      };
    });

    const familyBlockers = uniqueBlockers([
      ...members.flatMap((member) => member.blockers),
      ...(referencingRunning ? ["referencing-running"] : []),
    ]);
    const anyMoved = members.some((member) => member.status === "ready");
    const status = familyBlockers.length > 0 ? "blocked" : anyMoved ? "ready" : "noop";
    const title = sessionTitle(root);
    return {
      rootSessionId: root.id,
      ...(title ? { title } : {}),
      oldCwd: root.cwd,
      newCwd: mappedRootCwd,
      status,
      blockers: familyBlockers,
      members,
      ...(externalReferences.length > 0 ? { externalReferences } : {}),
      defaultSelected: status === "ready",
    };
  }

  async function previewRelocation(rawSelector, rawCwd) {
    const selector = validateSelector(rawSelector);
    const targetCwd = normalizeTargetCwd(rawCwd);
    const catalogue = await collectCatalogue();
    let roots;
    let sourceRoot;
    let sourceProjectKey;

    if (selector.kind === "session") {
      const session = catalogue.byId.get(selector.id);
      if (!session) throw new RelocateError("not_found", 404, "Session not found");
      if (isHiddenRelation(session.relation)) {
        throw new RelocateError("family-member", 409, "Move the session’s root session instead");
      }
      roots = [session];
    } else {
      const matched = catalogue.sessions.filter((session) => session.projectKey === selector.projectKey);
      const rootMatched = matched.filter((session) => !isHiddenRelation(session.relation));
      if (rootMatched.length === 0) throw new RelocateError("project-not-found", 404, "Project not found");
      const derivedRoot = rootMatched.find((session) => session.projectRoot)?.projectRoot
        ?? matched.find((session) => session.projectRoot)?.projectRoot
        ?? selector.sourceRoot
        ?? rootMatched[0].projectRoot
        ?? rootMatched[0].cwd;
      sourceProjectKey = selector.projectKey;
      sourceRoot = derivedRoot;
      roots = rootMatched;
      if (
        samePath(targetCwd, sourceRoot)
        || isWithinRoot(sourceRoot, targetCwd)
        || isWithinRoot(targetCwd, sourceRoot)
      ) {
        throw new RelocateError("target-overlap", 400, "The target folder overlaps this project");
      }
    }

    const targetProject = await resolveTargetProject(targetCwd);
    const agentDir = runtime.agentDir(catalogue.sessions);
    const families = roots.map((root) => familyPlan(root, selector, { sourceRoot, targetCwd }, catalogue, agentDir));
    return {
      ...(sourceProjectKey ? { sourceProjectKey } : {}),
      ...(sourceRoot ? { sourceRoot } : {}),
      targetCwd,
      targetProjectRoot: targetProject.projectRoot,
      targetProjectKey: targetProject.projectKey,
      families,
    };
  }

  async function listCatalogueForUi() {
    const payload = await listSessions();
    return {
      sessions: payload.sessions.map((session) => ({
        id: session.id,
        path: session.path,
        cwd: session.cwd,
        name: session.name,
        firstMessage: session.firstMessage,
        relation: session.relation,
        parentSessionId: session.parentSessionId,
        projectRoot: session.projectRoot,
        projectKey: session.projectKey,
        transient: session.transient,
        messageCount: session.messageCount,
        modified: session.modified,
      })),
      runningSessionIds: payload.runningSessionIds ?? [],
    };
  }

  async function readMovedRows(ids, fallbackRows = []) {
    try {
      const fresh = await listSessions();
      const wanted = new Set(ids);
      const rows = fresh.sessions.filter((session) => wanted.has(session.id));
      if (rows.length > 0) return rows.sort((a, b) => a.id.localeCompare(b.id));
    } catch {
      // 读取列表失败时退回本地构造的行（见下）。
    }
    return fallbackRows.sort((a, b) => a.id.localeCompare(b.id));
  }

  function fallbackRow(session, newPath, newCwd, plan) {
    return {
      ...session,
      path: newPath,
      cwd: newCwd,
      projectRoot: plan.targetProjectRoot,
      projectKey: plan.targetProjectKey,
    };
  }

  async function executeRelocationUnlocked(input) {
    const selector = validateSelector(input.selector);
    const targetCwd = normalizeTargetCwd(input.cwd);
    if (!Array.isArray(input.rootSessionIds) || input.rootSessionIds.some((id) => typeof id !== "string" || !id.trim())) {
      throw new RelocateError("invalid-request", 400, "rootSessionIds must be a list of session ids");
    }
    if (typeof input.includeNote !== "undefined" && typeof input.includeNote !== "boolean") {
      throw new RelocateError("invalid-request", 400, "includeNote must be a boolean");
    }
    const includeNote = input.includeNote === true;
    const rootSessionIds = [...new Set(input.rootSessionIds.map((id) => id.trim()))];
    if (rootSessionIds.length === 0) throw new RelocateError("invalid-request", 400, "Select at least one session");

    let plan = await previewRelocation(selector, targetCwd);
    const selectedSet = new Set(rootSessionIds);
    const selectedFamilies = plan.families.filter((family) => selectedSet.has(family.rootSessionId));
    if (selectedFamilies.length !== rootSessionIds.length) {
      throw new RelocateError("plan-changed", 409, "The sessions changed; review the list and try again", { plan });
    }
    if (selectedFamilies.some((family) => family.status === "blocked")) {
      throw new RelocateError("plan-changed", 409, "The sessions changed; review the list and try again", { plan });
    }

    const readyFamilies = selectedFamilies.filter((family) => family.status === "ready");
    const actualMembers = readyFamilies.flatMap((family) => family.members).filter((member) => member.status === "ready");
    if (actualMembers.length === 0) {
      const catalogue = await collectCatalogue();
      const wanted = new Set(selectedFamilies.flatMap((family) => family.members.map((member) => member.sessionId)));
      const moved = catalogue.sessions
        .filter((session) => wanted.has(session.id) && existsSync(sessionFilePath(session) ?? ""))
        .sort((a, b) => a.id.localeCompare(b.id));
      return {
        moved,
        updatedReferences: [],
        warnings: [],
        targetCwd,
        targetProjectRoot: plan.targetProjectRoot,
        targetProjectKey: plan.targetProjectKey,
        ...(plan.sourceProjectKey ? { sourceProjectKey: plan.sourceProjectKey } : {}),
        ...(plan.sourceRoot ? { sourceRoot: plan.sourceRoot } : {}),
      };
    }

    if (!runtime.available()) {
      throw new RelocateError(
        "runtime-unavailable",
        503,
        "The plugin must run in-process with pi-web to close idle wrappers and invalidate caches",
      );
    }

    const externalIds = [...new Set(selectedFamilies.flatMap((family) => (family.externalReferences ?? []).map((ref) => ref.sessionId)))];
    const touchIds = [...new Set([...actualMembers.map((member) => member.sessionId), ...externalIds])];
    const catalogueBefore = await collectCatalogue();
    if (touchIds.some((id) => isRunningOrStarting(id, catalogueBefore))) {
      plan = await previewRelocation(selector, targetCwd);
      throw new RelocateError("plan-changed", 409, "A session started running; review the list and try again", { plan });
    }

    const sourcePathsBefore = new Map();
    for (const id of touchIds) {
      const session = catalogueBefore.byId.get(id);
      const path = session ? sessionFilePath(session) : runtime.getWrapper(id)?.sessionFile ?? null;
      if (path) sourcePathsBefore.set(id, path);
    }

    const shutdownOrder = [];
    for (const family of readyFamilies) {
      const members = family.members.filter((member) => member.status === "ready");
      for (const member of [...members].reverse()) shutdownOrder.push(member.sessionId);
    }
    for (const id of externalIds) shutdownOrder.push(id);
    const shutDown = new Set();
    for (const id of shutdownOrder) {
      if (shutDown.has(id)) continue;
      try {
        const closedPath = await runtime.closeWrapper(id);
        shutDown.add(id);
        const path = sourcePathsBefore.get(id) ?? closedPath;
        if (path) runtime.invalidateManagerCache(path);
      } catch (error) {
        plan = await previewRelocation(selector, targetCwd);
        throw new RelocateError("plan-changed", 409, `Could not close session wrapper: ${errorMessage(error)}`, { plan });
      }
    }

    const afterShutdown = await collectCatalogue();
    if (touchIds.some((id) => isRunningOrStarting(id, afterShutdown) || Boolean(runtime.hasLiveWrapper?.(id)))) {
      plan = await previewRelocation(selector, targetCwd);
      throw new RelocateError("plan-changed", 409, "A session started running; review the list and try again", { plan });
    }
    if (actualMembers.some((member) => runtime.isCwdStarting?.(member.oldCwd))) {
      plan = await previewRelocation(selector, targetCwd);
      throw new RelocateError("plan-changed", 409, "A session is starting in the source folder; review the list and try again", { plan });
    }

    const prepared = [];
    const plannedNewPaths = new Set();
    for (const member of actualMembers) {
      if (!member.oldPath || !member.newPath || !member.newCwd) {
        throw new RelocateError("plan-changed", 409, "The migration plan is incomplete", { plan });
      }
      if (!existsSync(member.oldPath)) {
        plan = await previewRelocation(selector, targetCwd);
        throw new RelocateError("plan-changed", 409, "A session file disappeared; review the list and try again", { plan });
      }
      const sourceContent = readFileSync(member.oldPath, "utf8");
      const firstLine = sourceContent.split("\n")[0];
      let sourceHeader = null;
      try {
        sourceHeader = JSON.parse(firstLine.replace(/\r$/, ""));
      } catch {
        sourceHeader = null;
      }
      if (!sourceHeader || sourceHeader.type !== "session" || sourceHeader.id !== member.sessionId) {
        throw new RelocateError("plan-changed", 409, "A session file changed; review the list and try again", { plan });
      }
      const oldCwdInHeader = sourceHeader.cwd || member.oldCwd;
      const targetContent = buildRelocatedContent(
        sourceContent,
        oldCwdInHeader,
        member.newCwd,
        includeNote,
        { now, uuid },
      );
      const samePathKey = sessionPathKey(member.newPath) === sessionPathKey(member.oldPath);
      let alreadyMoved = false;
      let inPlace = false;
      let replaceTarget = false;
      if (existsSync(member.newPath)) {
        if (samePathKey) {
          if (targetContent === sourceContent) alreadyMoved = true;
          else inPlace = true;
        } else {
          const existing = readFileSync(member.newPath, "utf8");
          if (existing === targetContent) {
            alreadyMoved = true;
          } else if (isRelocatedContentCompatible(existing, sourceContent, oldCwdInHeader, member.newCwd)) {
            // 半成品目标：若与本次 includeNote 要求一致则直接完成；否则按本次要求重写目标后再删旧源。
            if (relocatedContentHasNote(existing) === includeNote) alreadyMoved = true;
            else replaceTarget = true;
          } else {
            throw new RelocateError("plan-changed", 409, "A session file already exists at the target", { plan });
          }
        }
      }
      const key = sessionPathKey(member.newPath);
      if (plannedNewPaths.has(key) && !alreadyMoved) {
        throw new RelocateError("plan-changed", 409, "Two sessions resolve to the same target file", { plan });
      }
      plannedNewPaths.add(key);
      let sourceMode;
      try {
        sourceMode = statSync(member.oldPath).mode & 0o777;
      } catch {
        sourceMode = undefined;
      }
      prepared.push({
        member,
        oldPath: member.oldPath,
        newPath: member.newPath,
        newCwd: member.newCwd,
        sourceContent,
        targetContent,
        sourceMode,
        alreadyMoved,
        inPlace,
        replaceTarget,
      });
    }

    const movedById = new Map();
    const oldPathToNewPath = new Map();
    const failed = [];
    let writeFailure = null;
    for (const move of prepared) {
      try {
        if (runtime.isRunningOrStarting(move.member.sessionId) || Boolean(runtime.hasLiveWrapper?.(move.member.sessionId))) {
          throw new RelocateError("plan-changed", 409, "A session started running while moving", { plan });
        }
        if (!existsSync(move.oldPath)) {
          plan = await previewRelocation(selector, targetCwd);
          throw new RelocateError("plan-changed", 409, "A session file disappeared while moving", { plan });
        }
        const current = readFileSync(move.oldPath, "utf8");
        if (current !== move.sourceContent) {
          throw new RelocateError("conflict", 409, "A session file changed while moving");
        }
        mkdirSync(dirname(move.newPath), { recursive: true });
        const pathMode = typeof move.sourceMode === "number" ? { mode: move.sourceMode } : {};
        if (move.inPlace) {
          writeSessionFileAtomicSync(move.newPath, move.targetContent, pathMode);
        } else if (move.replaceTarget) {
          writeSessionFileAtomicSync(move.newPath, move.targetContent, pathMode);
        } else if (!move.alreadyMoved) {
          if (existsSync(move.newPath)) {
            throw new RelocateError("plan-changed", 409, "A session file appeared at the target while moving", { plan });
          }
          writeSessionFileAtomicSync(move.newPath, move.targetContent, { ...pathMode, noClobber: true });
        }
        if (!move.inPlace && sessionPathKey(move.oldPath) !== sessionPathKey(move.newPath)) unlinkSync(move.oldPath);
        movedById.set(move.member.sessionId, move.newPath);
        oldPathToNewPath.set(sessionPathKey(move.oldPath), move.newPath);
        runtime.updateSessionPath(move.member.sessionId, move.oldPath, move.newPath);
      } catch (error) {
        failed.push({ sessionId: move.member.sessionId, error: errorMessage(error) });
        writeFailure = { code: error instanceof RelocateError ? error.code : "failed", status: error instanceof RelocateError ? error.status : 500, message: errorMessage(error) };
        break;
      }
    }

    const updatedReferences = [];
    const warnings = [];
    const referenceContext = { map: oldPathToNewPath };
    const candidatePaths = new Set();
    for (const session of catalogueBefore.sessions) {
      if (movedById.has(session.id)) {
        candidatePaths.add(movedById.get(session.id));
        continue;
      }
      const path = sourcePathsBefore.get(session.id) ?? session.path;
      if (path && existsSync(path)) candidatePaths.add(path);
    }
    for (const id of externalIds) {
      const path = sourcePathsBefore.get(id) ?? runtime.getWrapper(id)?.sessionFile ?? catalogueBefore.byId.get(id)?.path;
      if (path && existsSync(path)) candidatePaths.add(path);
    }
    for (const path of candidatePaths) {
      try {
        const content = readFileSync(path, "utf8");
        const rewritten = rewriteReferencesInContent(content, referenceContext.map);
        if (!rewritten.changed) continue;
        writeSessionFileAtomicSync(path, rewritten.content);
        runtime.invalidateManagerCache(path);
        updatedReferences.push(path);
      } catch (error) {
        warnings.push(`Couldn't update session references in ${path}: ${errorMessage(error)}`);
      }
    }

    const invalidated = runtime.invalidateWorkspace();
    if (!invalidated.invalidatedList) warnings.push("Could not invalidate pi-web session caches; refresh the page if the sidebar does not update");
    const targetCwds = new Set([targetCwd, ...prepared.map((move) => move.newCwd)]);
    for (const cwd of targetCwds) {
      try {
        await validateCwd(cwd);
      } catch (error) {
        warnings.push(`Couldn't allow file root ${cwd}: ${errorMessage(error)}`);
      }
    }

    if (selector.kind === "project" && plan.sourceProjectKey && plan.sourceProjectKey !== plan.targetProjectKey && failed.length === 0) {
      try {
        const after = await collectCatalogue();
        const remaining = after.sessions.filter((session) => session.projectKey === plan.sourceProjectKey);
        if (remaining.length === 0 && typeof transferProjectUiState === "function") {
          await transferProjectUiState({
            fromKey: plan.sourceProjectKey,
            fromRoot: plan.sourceRoot ?? targetCwd,
            toKey: plan.targetProjectKey,
            toRoot: plan.targetProjectRoot,
          });
        }
      } catch (error) {
        warnings.push(`Couldn't transfer project settings: ${errorMessage(error)}`);
      }
    }

    const movedFallback = prepared
      .filter((move) => movedById.has(move.member.sessionId))
      .map((move) => {
        const oldSession = catalogueBefore.byId.get(move.member.sessionId) ?? { id: move.member.sessionId, cwd: move.member.oldCwd };
        return fallbackRow(oldSession, move.newPath, move.newCwd, plan);
      });
    const moved = await readMovedRows([...movedById.keys()], movedFallback);
    const result = {
      moved,
      updatedReferences,
      warnings,
      targetCwd,
      targetProjectRoot: plan.targetProjectRoot,
      targetProjectKey: plan.targetProjectKey,
      ...(plan.sourceProjectKey ? { sourceProjectKey: plan.sourceProjectKey } : {}),
      ...(plan.sourceRoot ? { sourceRoot: plan.sourceRoot } : {}),
    };
    if (writeFailure) {
      throw new RelocateError(
        writeFailure.code,
        writeFailure.status,
        writeFailure.message,
        { ...result, failed, plan },
      );
    }
    return result;
  }

  let executeChain = Promise.resolve();
  function executeRelocation(input) {
    const run = executeChain.then(
      () => executeRelocationUnlocked(input),
      () => executeRelocationUnlocked(input),
    );
    executeChain = run.catch(() => undefined);
    return run;
  }

  return { previewRelocation, executeRelocation, listCatalogueForUi, collectCatalogue };
}
