import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import test from "node:test";
import { RelocateError } from "../src/errors.js";
import { isWithinRoot, sessionDirForCwd, sessionPathKey } from "../src/paths.js";
import { createRelocateEngine } from "../src/relocate-engine.js";
import { createPiWebClient, transferProjectUiState } from "../src/piweb-client.js";
import { createFakeRuntime, makeSessionFile, tempDir } from "./helpers.mjs";

function sessionFileName(id) {
  return `20261231T000000Z_${id}.jsonl`;
}

function findSessionFile(agentDir, id) {
  const sessionsRoot = join(agentDir, "sessions");
  if (!existsSync(sessionsRoot)) return null;
  for (const dir of readdirSync(sessionsRoot, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = join(sessionsRoot, dir.name);
    for (const file of readdirSync(dirPath)) {
      if (file.endsWith(`_${id}.jsonl`)) return join(dirPath, file);
    }
  }
  return null;
}

function sessionHeader(file) {
  const line = readFileSync(file, "utf8").split("\n")[0].replace(/\r$/, "");
  return JSON.parse(line);
}

function createFixture() {
  const root = tempDir();
  const agentDir = join(root, "agent");
  const oldRoot = join(root, "old-project");
  const targetRoot = join(root, "new-project");
  const outside = join(root, "outside");
  for (const dir of [agentDir, join(oldRoot, "sub"), join(targetRoot, "sub"), outside]) {
    mkdirSync(dir, { recursive: true });
  }

  const state = {
    runningIds: new Set(),
    records: [],
    targetCalls: [],
    sourceRoot: oldRoot,
    sourceKey: oldRoot,
    targetRoot,
    targetKey: targetRoot,
  };

  function addSession(id, { cwd, entries = [{ type: "message", id: `m-${id}`, parentId: null, message: { role: "user", content: `hi ${id}` } }], extraHeader, parentSession, subagentMeta, relation, parentSessionId, transient = false, name, projectRoot, projectKey } = {}) {
    const dir = sessionDirForCwd(cwd, agentDir);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, sessionFileName(id));
    makeSessionFile(path, { id, cwd, entries, extraHeader, parentSession, subagentMeta });
    const record = {
      id,
      path,
      cwd,
      name: name || `Session ${id}`,
      firstMessage: `Hello ${id}`,
      messageCount: entries.length,
      created: "2026-12-31T00:00:00.000Z",
      modified: "2026-12-31T00:00:02.000Z",
      transient,
      ...(relation ? { relation } : {}),
      ...(parentSessionId ? { parentSessionId } : {}),
      ...(projectKey ? { projectRoot: projectRoot ?? cwd, projectKey } : projectRoot ? { projectRoot } : {}),
    };
    state.records.push(record);
    return { id, path, record };
  }

  function projectInfoFor(cwd) {
    if (isWithinRoot(targetRoot, cwd)) {
      const rel = cwd.slice(targetRoot.length);
      return { projectRoot: rel && rel !== "/" && rel !== "\\" ? cwd : targetRoot, projectKey: cwd };
    }
    if (isWithinRoot(oldRoot, cwd)) return { projectRoot: cwd, projectKey: cwd };
    return { projectRoot: cwd, projectKey: cwd };
  }

  function listSessions() {
    const sessions = [];
    for (const record of state.records) {
      const path = record.path && existsSync(record.path)
        ? record.path
        : findSessionFile(agentDir, record.id) ?? record.path;
      if (!existsSync(path)) continue;
      const header = sessionHeader(path);
      const cwd = header.cwd || record.cwd;
      const info = record.projectKey && cwd === record.cwd
        ? { projectRoot: record.projectRoot ?? cwd, projectKey: record.projectKey }
        : projectInfoFor(cwd);
      sessions.push({
        ...record,
        path,
        cwd,
        ...info,
      });
    }
    return Promise.resolve({ sessions, runningSessionIds: [...state.runningIds], sessionListVersion: 1 });
  }

  function validateCwd(cwd) {
    state.targetCalls.push(cwd);
    if (!existsSync(cwd)) return Promise.reject(new Error(`missing ${cwd}`));
    return Promise.resolve({ cwd, ...projectInfoFor(cwd) });
  }

  const transfers = [];
  const runtimeHarness = createFakeRuntime(agentDir);
  const engine = createRelocateEngine({
    listSessions,
    validateCwd,
    runtime: runtimeHarness.bridge,
    transferProjectUiState: async (transfer) => {
      transfers.push(transfer);
      return { changed: true };
    },
    now: () => "2026-12-31T12:00:00.000Z",
    uuid: (() => {
      let n = 0;
      return () => `note-${++n}`;
    })(),
  });

  return { root, agentDir, oldRoot, targetRoot, outside, state, addSession, listSessions, validateCwd, engine, runtimeHarness, transfers };
}

test("preview returns a ready single-session plan without writing or closing wrappers", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const plan = await f.engine.previewRelocation({ kind: "session", id: "s1" }, f.targetRoot);
  assert.equal(plan.targetCwd, f.targetRoot);
  assert.equal(plan.families.length, 1);
  const family = plan.families[0];
  assert.equal(family.status, "ready");
  assert.equal(family.defaultSelected, true);
  assert.equal(family.rootSessionId, "s1");
  assert.equal(family.members.length, 1);
  assert.equal(family.members[0].oldPath, s.path);
  assert.equal(family.members[0].newCwd, f.targetRoot);
  assert.equal(family.members[0].newPath, join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path)));
  assert.equal(existsSync(family.members[0].newPath), false);
  assert.equal(f.runtimeHarness.closed.length, 0);
});

test("preview blockers and selector refusals", async () => {
  const f = createFixture();
  f.addSession("run", { cwd: f.oldRoot });
  f.addSession("tr", { cwd: f.oldRoot, transient: true });
  f.addSession("child", { cwd: f.oldRoot, relation: { kind: "subagent", parentSessionId: "root", profile: "p", description: "d", status: "done" }, parentSessionId: "root" });
  const conflict = f.addSession("conf", { cwd: f.oldRoot });
  const newPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(conflict.path));
  mkdirSync(join(newPath, ".."), { recursive: true });
  writeFileSync(newPath, "different\n", "utf8");
  f.state.runningIds.add("run");

  const runPlan = await f.engine.previewRelocation({ kind: "session", id: "run" }, f.targetRoot);
  assert.deepEqual(runPlan.families[0].blockers, ["running"]);

  const trPlan = await f.engine.previewRelocation({ kind: "session", id: "tr" }, f.targetRoot);
  assert.ok(trPlan.families[0].blockers.includes("unsaved"));

  const confPlan = await f.engine.previewRelocation({ kind: "session", id: "conf" }, f.targetRoot);
  assert.ok(confPlan.families[0].blockers.includes("target-conflict"));

  await assert.rejects(
    () => f.engine.previewRelocation({ kind: "session", id: "child" }, f.targetRoot),
    (error) => error instanceof RelocateError && error.code === "family-member",
  );
  await assert.rejects(
    () => f.engine.previewRelocation({ kind: "session", id: "missing" }, f.targetRoot),
    (error) => error instanceof RelocateError && error.code === "not_found",
  );
  await assert.rejects(
    () => f.engine.previewRelocation({ kind: "session", id: "run" }, "relative/path"),
    (error) => error instanceof RelocateError && error.code === "cwd-invalid",
  );
});

test("execute moves a session, preserves history bytes, optionally appends hidden notes", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const original = readFileSync(s.path, "utf8");
  const result = await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: f.targetRoot,
    rootSessionIds: ["s1"],
    includeNote: true,
  });
  const newPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  assert.equal(existsSync(s.path), false);
  assert.equal(existsSync(newPath), true);
  assert.equal(result.moved.length, 1);
  assert.equal(result.moved[0].id, "s1");
  assert.equal(result.moved[0].cwd, f.targetRoot);
  assert.equal(result.moved[0].path, newPath);
  const lines = readFileSync(newPath, "utf8").split("\n").filter(Boolean);
  const header = JSON.parse(lines[0]);
  assert.equal(header.id, "s1");
  assert.equal(header.cwd, f.targetRoot);
  const originalLines = original.split("\n").filter(Boolean);
  assert.equal(lines[1], originalLines[1]);
  const note = JSON.parse(lines[lines.length - 1]);
  assert.equal(note.customType, "pi-web:project-relocated");
  assert.equal(note.display, false);
  assert.equal(note.parentId, "m-s1");
  assert.equal(f.runtimeHarness.getWorkspaceInvalidated(), 1);
  assert.ok(f.runtimeHarness.pathUpdates.some((item) => item.id === "s1" && item.newPath === newPath));
  assert.ok(f.state.targetCalls.includes(f.targetRoot));
});

test("no note leaves entries byte-identical", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const originalLines = readFileSync(s.path, "utf8").split("\n");
  await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: f.targetRoot,
    rootSessionIds: ["s1"],
    includeNote: false,
  });
  const newPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  const lines = readFileSync(newPath, "utf8").split("\n");
  assert.equal(lines.length, originalLines.length);
  assert.equal(JSON.parse(lines[0]).cwd, f.targetRoot);
  assert.deepEqual(lines.slice(1), originalLines.slice(1));
});

test("family moves together and wrappers close children before root", async () => {
  const f = createFixture();
  const root = f.addSession("root", { cwd: f.oldRoot });
  const sub = f.addSession("sub", { cwd: f.oldRoot, relation: { kind: "subagent", parentSessionId: "root", profile: "p", description: "d", status: "done" }, parentSessionId: "root" });
  const side = f.addSession("side", { cwd: f.oldRoot, relation: { kind: "side", parentSessionId: "root" }, parentSessionId: "root" });
  const wrapped = new Map();
  for (const item of [root, sub, side]) {
    wrapped.set(item.id, {
      sessionFile: item.path,
      isAlive: () => true,
      isRunning: () => false,
      shutdown: async () => {},
    });
  }
  const runtime = createFakeRuntime(f.agentDir, { wrappers: wrapped });
  const engine = createRelocateEngine({
    listSessions: f.listSessions,
    validateCwd: f.validateCwd,
    runtime: runtime.bridge,
    now: () => "2026-12-31T12:00:00.000Z",
    uuid: () => "note-id",
  });
  const plan = await engine.previewRelocation({ kind: "session", id: "root" }, f.targetRoot);
  assert.equal(plan.families[0].members.length, 3);
  const result = await engine.executeRelocation({
    selector: { kind: "session", id: "root" },
    cwd: f.targetRoot,
    rootSessionIds: ["root"],
    includeNote: true,
  });
  assert.equal(result.moved.length, 3);
  for (const item of [root, sub, side]) {
    assert.equal(existsSync(item.path), false);
    const movedPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(item.path));
    assert.equal(existsSync(movedPath), true);
    const lines = readFileSync(movedPath, "utf8").split("\n").filter(Boolean);
    const note = JSON.parse(lines[lines.length - 1]);
    assert.equal(note.type, "custom_message");
  }
  assert.deepEqual(runtime.closed.slice(-3), ["side", "sub", "root"]);
});

test("external fork and subagent references are rewritten; running external reference blocks only its family", async () => {
  const f = createFixture();
  const rootA = f.addSession("rootA", { cwd: f.oldRoot, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const rootB = f.addSession("rootB", { cwd: f.oldRoot, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const fork = f.addSession("fork1", { cwd: f.oldRoot, parentSession: rootA.path, parentSessionId: "rootA", relation: { kind: "fork" } });
  const meta = f.addSession("subMeta", {
    cwd: f.oldRoot,
    parentSession: rootA.path,
    parentSessionId: "rootA",
    subagentMeta: { version: 1, parentSessionId: "rootA", parentSessionPath: rootA.path, profile: "p", description: "d" },
  });
  void fork;
  void meta;
  // rootB has no family relation; it is a separate family in the project plan.
  f.state.runningIds.add("fork1");
  const planWithRunningRef = await f.engine.previewRelocation({ kind: "project", projectKey: f.oldRoot }, f.targetRoot);
  const familyA = planWithRunningRef.families.find((family) => family.rootSessionId === "rootA");
  const familyB = planWithRunningRef.families.find((family) => family.rootSessionId === "rootB");
  assert.ok(familyA.blockers.includes("referencing-running"));
  assert.equal(familyB.status, "ready");

  f.state.runningIds.delete("fork1");
  const result = await f.engine.executeRelocation({
    selector: { kind: "project", projectKey: f.oldRoot },
    cwd: f.targetRoot,
    rootSessionIds: ["rootA"],
    includeNote: false,
  });
  assert.equal(result.moved.length, 1);
  const forkPath = findSessionFile(f.agentDir, "fork1");
  const metaPath = findSessionFile(f.agentDir, "subMeta");
  assert.ok(result.updatedReferences.some((path) => sessionPathKey(path) === sessionPathKey(forkPath)));
  assert.ok(result.updatedReferences.some((path) => sessionPathKey(path) === sessionPathKey(metaPath)));
  const newRootA = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(rootA.path));
  assert.equal(sessionHeader(forkPath).parentSession, newRootA);
  const metaLines = readFileSync(metaPath, "utf8").split("\n").filter(Boolean);
  assert.equal(JSON.parse(metaLines[1]).data.parentSessionPath, newRootA);
});

test("project batch maps subdirectories, blocks outside worktrees, rejects overlap and transfers UI state when emptied", async () => {
  const f = createFixture();
  const root = f.addSession("p-root", { cwd: f.oldRoot, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const sub = f.addSession("p-sub", { cwd: join(f.oldRoot, "sub"), projectRoot: f.oldRoot, projectKey: f.oldRoot });

  await assert.rejects(
    () => f.engine.previewRelocation({ kind: "project", projectKey: f.oldRoot }, join(f.oldRoot, "sub")),
    (error) => error instanceof RelocateError && error.code === "target-overlap",
  );

  const plan = await f.engine.previewRelocation({ kind: "project", projectKey: f.oldRoot }, f.targetRoot);
  const rootFamily = plan.families.find((family) => family.rootSessionId === "p-root");
  const subFamily = plan.families.find((family) => family.rootSessionId === "p-sub");
  assert.equal(rootFamily.status, "ready");
  assert.equal(rootFamily.newCwd, f.targetRoot);
  assert.equal(subFamily.newCwd, join(f.targetRoot, "sub"));

  // 只迁子集：旧项目仍有会话 => 不转移项目状态。
  await f.engine.executeRelocation({
    selector: { kind: "project", projectKey: f.oldRoot },
    cwd: f.targetRoot,
    rootSessionIds: ["p-root"],
    includeNote: false,
  });
  assert.equal(f.transfers.length, 0);
  assert.equal(existsSync(findSessionFile(f.agentDir, "p-root")), true);
  assert.equal(findSessionFile(f.agentDir, "p-root").startsWith(join(f.agentDir, "sessions", "--")), true);

  // 把剩余会话也迁走：旧项目搬空 => 触发转移。
  await f.engine.executeRelocation({
    selector: { kind: "project", projectKey: f.oldRoot },
    cwd: f.targetRoot,
    rootSessionIds: ["p-sub"],
    includeNote: false,
  });
  assert.equal(f.transfers.length, 1);
  assert.equal(f.transfers[0].fromKey, f.oldRoot);
  assert.equal(f.transfers[0].toKey, f.targetRoot);
  assert.equal(existsSync(root.path), false);
  assert.equal(existsSync(sub.path), false);
});

test("execute rejects with plan-changed before touching disk when a session starts running", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  let calls = 0;
  const engine = createRelocateEngine({
    listSessions: async () => {
      calls += 1;
      if (calls >= 2) f.state.runningIds.add("s1");
      return f.listSessions();
    },
    validateCwd: f.validateCwd,
    runtime: f.runtimeHarness.bridge,
  });
  await assert.rejects(
    () => engine.executeRelocation({
      selector: { kind: "session", id: "s1" },
      cwd: f.targetRoot,
      rootSessionIds: ["s1"],
    }),
    (error) => error instanceof RelocateError && error.code === "plan-changed" && Boolean(error.extra.plan),
  );
  assert.equal(existsSync(s.path), true);
  assert.equal(existsSync(join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path))), false);
});

test("noop selection writes nothing and returns existing rows", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.targetRoot });
  const result = await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: f.targetRoot,
    rootSessionIds: ["s1"],
    includeNote: true,
  });
  assert.equal(result.moved.length, 1);
  assert.equal(result.moved[0].id, "s1");
  assert.equal(result.updatedReferences.length, 0);
  assert.equal(existsSync(s.path), true);
  assert.equal(readFileSync(s.path, "utf8").includes("project-relocated"), false);
});

test("execute refuses with runtime-unavailable when the in-process bridge is missing", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const runtime = createFakeRuntime(f.agentDir, { available: () => false });
  const engine = createRelocateEngine({
    listSessions: f.listSessions,
    validateCwd: f.validateCwd,
    runtime: runtime.bridge,
  });
  await assert.rejects(
    () => engine.executeRelocation({ selector: { kind: "session", id: "s1" }, cwd: f.targetRoot, rootSessionIds: ["s1"] }),
    (error) => error instanceof RelocateError && error.code === "runtime-unavailable",
  );
  assert.equal(existsSync(s.path), true);
});

test("partial write failure keeps already moved sessions and reports failed item", async () => {
  const f = createFixture();
  const first = f.addSession("s-first", { cwd: f.oldRoot, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const deepOld = join(f.oldRoot, "deep");
  const deepTarget = join(f.targetRoot, "deep");
  mkdirSync(deepOld, { recursive: true });
  mkdirSync(deepTarget, { recursive: true });
  const deepSession = f.addSession("s-deep", { cwd: deepOld, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  // 预检时目标文件不存在；把目标 cwd 对应的 session 编码目录占成普通文件，让第二个迁移在 mkdir 阶段失败。
  const encodedTargetDir = sessionDirForCwd(deepTarget, f.agentDir);
  mkdirSync(join(encodedTargetDir, ".."), { recursive: true });
  writeFileSync(encodedTargetDir, "blocking file", "utf8");

  await assert.rejects(
    () => f.engine.executeRelocation({
      selector: { kind: "project", projectKey: f.oldRoot },
      cwd: f.targetRoot,
      rootSessionIds: ["s-first", "s-deep"],
    }),
    (error) => error instanceof RelocateError && Array.isArray(error.extra.failed) && error.extra.failed.length === 1 && error.extra.failed[0].sessionId === "s-deep",
  );
  assert.equal(existsSync(first.path), false);
  assert.equal(existsSync(deepSession.path), true);
});

test("idempotent retry completes a half-finished move instead of reporting target-conflict", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const targetPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  mkdirSync(join(targetPath, ".."), { recursive: true });
  const source = readFileSync(s.path, "utf8");
  const { buildRelocatedContent } = await import("../src/session-file.js");
  const halfFinished = buildRelocatedContent(source, f.oldRoot, f.targetRoot, true, {
    now: () => "2026-12-31T12:00:00.000Z",
    uuid: () => "previous-note-id",
  });
  writeFileSync(targetPath, halfFinished, "utf8");

  const plan = await f.engine.previewRelocation({ kind: "session", id: "s1" }, f.targetRoot);
  assert.equal(plan.families[0].status, "ready", "a compatible half-finished target is not target-conflict");
  const result = await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: f.targetRoot,
    rootSessionIds: ["s1"],
    includeNote: true,
  });
  assert.equal(result.moved.length, 1);
  assert.equal(existsSync(s.path), false);
  assert.equal(readFileSync(targetPath, "utf8"), halfFinished, "existing target is kept as-is");
});

test("idempotent retry rewrites a half-finished target to match the requested includeNote state", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const targetPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  mkdirSync(join(targetPath, ".."), { recursive: true });
  const source = readFileSync(s.path, "utf8");
  const { buildRelocatedContent, relocatedContentHasNote } = await import("../src/session-file.js");
  writeFileSync(targetPath, buildRelocatedContent(source, f.oldRoot, f.targetRoot, false), "utf8");
  assert.equal(relocatedContentHasNote(readFileSync(targetPath, "utf8")), false);

  await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: f.targetRoot,
    rootSessionIds: ["s1"],
    includeNote: true,
  });
  assert.equal(existsSync(s.path), false);
  assert.equal(relocatedContentHasNote(readFileSync(targetPath, "utf8")), true);

  // 反向：带说明的半成品 + includeNote=false -> 重写为无说明。
  const f2 = createFixture();
  const s2 = f2.addSession("s2", { cwd: f2.oldRoot });
  const target2 = join(sessionDirForCwd(f2.targetRoot, f2.agentDir), basename(s2.path));
  mkdirSync(join(target2, ".."), { recursive: true });
  const source2 = readFileSync(s2.path, "utf8");
  writeFileSync(target2, buildRelocatedContent(source2, f2.oldRoot, f2.targetRoot, true, { now: () => "t", uuid: () => "n" }), "utf8");
  await f2.engine.executeRelocation({
    selector: { kind: "session", id: "s2" },
    cwd: f2.targetRoot,
    rootSessionIds: ["s2"],
    includeNote: false,
  });
  assert.equal(existsSync(s2.path), false);
  assert.equal(relocatedContentHasNote(readFileSync(target2, "utf8")), false);
});

test("different cwds with the same encoded session dir rewrite the header in place", async () => {
  const f = createFixture();
  const oldCwd = join(f.root, "a", "b");
  const newCwd = join(f.root, "a-b");
  mkdirSync(oldCwd, { recursive: true });
  mkdirSync(newCwd, { recursive: true });
  const s = f.addSession("s1", { cwd: oldCwd });
  const encodedNew = sessionDirForCwd(newCwd, f.agentDir);
  const encodedOld = sessionDirForCwd(oldCwd, f.agentDir);
  assert.equal(encodedNew, encodedOld, "fixture must collide in encoded directory names");
  const result = await f.engine.executeRelocation({
    selector: { kind: "session", id: "s1" },
    cwd: newCwd,
    rootSessionIds: ["s1"],
    includeNote: false,
  });
  assert.equal(result.moved.length, 1);
  assert.equal(existsSync(s.path), true);
  assert.equal(sessionHeader(s.path).cwd, newCwd);
});

test("execute waits for a closing wrapper to finish before reading the session file", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const wrapper = {
    sessionFile: s.path,
    isAlive: () => false,
    isRunning: () => false,
    shutdown: async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      const lines = readFileSync(s.path, "utf8").split("\n").filter(Boolean);
      lines.push(JSON.stringify({ type: "custom_message", id: "shutdown-entry", parentId: "m-s1", customType: "x", content: "from shutdown", display: false }));
      writeFileSync(s.path, lines.join("\n") + "\n", "utf8");
    },
    waitUntilDisposed: async () => true,
  };
  const runtime = createFakeRuntime(f.agentDir, { wrappers: new Map([["s1", wrapper]]) });
  const engine = createRelocateEngine({
    listSessions: f.listSessions,
    validateCwd: f.validateCwd,
    runtime: runtime.bridge,
  });
  await engine.executeRelocation({ selector: { kind: "session", id: "s1" }, cwd: f.targetRoot, rootSessionIds: ["s1"] });
  const movedPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  assert.ok(readFileSync(movedPath, "utf8").includes("from shutdown"));
});

test("execute rechecks running state after closing wrappers and refuses to write", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const runtime = createFakeRuntime(f.agentDir);
  const originalClose = runtime.bridge.closeWrapper;
  runtime.bridge.closeWrapper = async (id) => {
    const result = await originalClose(id);
    f.state.runningIds.add(id);
    return result;
  };
  const engine = createRelocateEngine({
    listSessions: f.listSessions,
    validateCwd: f.validateCwd,
    runtime: runtime.bridge,
  });
  await assert.rejects(
    () => engine.executeRelocation({ selector: { kind: "session", id: "s1" }, cwd: f.targetRoot, rootSessionIds: ["s1"] }),
    (error) => error instanceof RelocateError && error.code === "plan-changed",
  );
  assert.equal(existsSync(s.path), true);
});

test("concurrent execute requests are serialized and do not duplicate or corrupt files", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  const input = { selector: { kind: "session", id: "s1" }, cwd: f.targetRoot, rootSessionIds: ["s1"], includeNote: true };
  const [first, second] = await Promise.allSettled([f.engine.executeRelocation(input), f.engine.executeRelocation(input)]);
  assert.equal(first.status, "fulfilled");
  assert.equal(second.status, "fulfilled");
  const movedPath = join(sessionDirForCwd(f.targetRoot, f.agentDir), basename(s.path));
  assert.equal(existsSync(s.path), false);
  const text = readFileSync(movedPath, "utf8");
  assert.equal((text.match(/pi-web:project-relocated/g) || []).length, 1);
});

test("execute preserves the source file mode when moving (POSIX)", async () => {
  const f = createFixture();
  const s = f.addSession("s1", { cwd: f.oldRoot });
  chmodSync(s.path, 0o600);
  const result = await f.engine.executeRelocation({ selector: { kind: "session", id: "s1" }, cwd: f.targetRoot, rootSessionIds: ["s1"] });
  const movedPath = result.moved[0].path;
  if (process.platform !== "win32") {
    assert.equal(statSync(movedPath).mode & 0o777, 0o600);
  }
});

test("preview blocks missing target subdirectory and outside-project worktree sessions", async () => {
  const f = createFixture();
  f.addSession("p-root", { cwd: f.oldRoot, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const sub = join(f.oldRoot, "ghost");
  mkdirSync(sub, { recursive: true });
  f.addSession("p-ghost", { cwd: sub, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const worktree = join(f.outside, "worktree");
  mkdirSync(worktree, { recursive: true });
  f.addSession("p-worktree", { cwd: worktree, projectRoot: f.oldRoot, projectKey: f.oldRoot });
  const plan = await f.engine.previewRelocation({ kind: "project", projectKey: f.oldRoot }, f.targetRoot);
  const ghost = plan.families.find((family) => family.rootSessionId === "p-ghost");
  assert.ok(ghost.blockers.includes("target-missing"));
  const worktreeFamily = plan.families.find((family) => family.rootSessionId === "p-worktree");
  assert.ok(worktreeFamily.blockers.includes("outside-project"));
});

test("transferProjectUiState transfers pin/name/order through the public ui-state API", async () => {
  const state = {
    version: 1,
    revision: 0,
    sessions: {},
    projects: { [encodeURIComponent("/old")]: { pinnedAt: 10, root: "/old" } },
    projectNames: { [encodeURIComponent("/old")]: "Old name" },
    projectOrder: [encodeURIComponent("/old"), encodeURIComponent("/other")],
  };
  const requests = [];
  const client = {
    async getUiState() {
      return structuredClone(state);
    },
    async updateUiState(request) {
      requests.push(request);
      if (request.action === "rename-project") {
        state.projectNames = state.projectNames || {};
        if (request.name === null) delete state.projectNames[request.projectKey];
        else state.projectNames[request.projectKey] = request.name;
      } else if (request.action === "pin-project") {
        state.projects = state.projects || {};
        if (request.pinned) state.projects[request.projectKey] = { pinnedAt: 20, root: request.root };
        else delete state.projects[request.projectKey];
      } else if (request.action === "move-project") {
        const list = (state.projectOrder || []).filter((key) => key !== request.projectKey);
        const index = list.indexOf(request.anchorKey);
        list.splice(request.position === "before" ? Math.max(index, 0) : Math.max(index + 1, 0), 0, request.projectKey);
        state.projectOrder = list;
      } else if (request.action === "add-projects") {
        state.projectOrder = [...request.keys, ...(state.projectOrder || [])];
      }
      return structuredClone(state);
    },
  };
  const result = await transferProjectUiState(client, {
    fromKey: encodeURIComponent("/old"),
    fromRoot: "/old",
    toKey: encodeURIComponent("/new"),
    toRoot: "/new",
  });
  assert.equal(result.changed, true);
  assert.equal(state.projectNames[encodeURIComponent("/new")], "Old name");
  assert.equal(state.projectNames[encodeURIComponent("/old")], undefined);
  assert.ok(state.projects[encodeURIComponent("/new")]);
  assert.equal(state.projects[encodeURIComponent("/old")], undefined);
  assert.ok(state.projectOrder.indexOf(encodeURIComponent("/new")) >= 0);
  assert.ok(state.projectOrder.indexOf(encodeURIComponent("/new")) < state.projectOrder.indexOf(encodeURIComponent("/other")));
  assert.ok(requests.some((request) => request.action === "move-project"));

  // 目标已有名称/置顶：目标设置优先保留。
  const targetOwned = {
    version: 1,
    revision: 0,
    sessions: {},
    projects: { [encodeURIComponent("/old")]: { pinnedAt: 10, root: "/old" }, [encodeURIComponent("/new")]: { pinnedAt: 5, root: "/new" } },
    projectNames: { [encodeURIComponent("/old")]: "Old", [encodeURIComponent("/new")]: "New" },
  };
  const client2 = {
    async getUiState() { return structuredClone(targetOwned); },
    async updateUiState(request) {
      if (request.action === "rename-project" && request.name === null) delete targetOwned.projectNames[request.projectKey];
      if (request.action === "pin-project" && !request.pinned) delete targetOwned.projects[request.projectKey];
      if (request.action === "pin-project" && request.pinned) targetOwned.projects[request.projectKey] = { pinnedAt: 99, root: request.root };
      return structuredClone(targetOwned);
    },
  };
  await transferProjectUiState(client2, { fromKey: encodeURIComponent("/old"), fromRoot: "/old", toKey: encodeURIComponent("/new"), toRoot: "/new" });
  assert.equal(targetOwned.projectNames[encodeURIComponent("/new")], "New");
  assert.equal(targetOwned.projects[encodeURIComponent("/new")].pinnedAt, 5);
});

test("transferProjectUiState preserves an existing target project's order position", async () => {
  const oldKey = encodeURIComponent("/old");
  const newKey = encodeURIComponent("/new");
  const otherKey = encodeURIComponent("/other");
  const state = {
    version: 1,
    revision: 0,
    sessions: {},
    projects: { [oldKey]: { pinnedAt: 10, root: "/old" } },
    projectOrder: [newKey, otherKey, oldKey],
  };
  const requests = [];
  const client = {
    async getUiState() { return structuredClone(state); },
    async updateUiState(request) {
      requests.push(request);
      if (request.action === "pin-project" && request.pinned) state.projects[request.projectKey] = { pinnedAt: 20, root: request.root };
      if (request.action === "pin-project" && !request.pinned) delete state.projects[request.projectKey];
      return structuredClone(state);
    },
  };
  await transferProjectUiState(client, { fromKey: oldKey, fromRoot: "/old", toKey: newKey, toRoot: "/new" });
  assert.equal(requests.some((request) => request.action === "move-project"), false);
  assert.deepEqual(state.projectOrder, [newKey, otherKey, oldKey]);
});

test("piweb client adds Basic auth only when PI_WEB_PASSWORD is configured", async () => {
  const calls = [];
  const fakeFetch = async (path, init) => {
    calls.push({ path, init });
    return new Response(JSON.stringify({ sessions: [], runningSessionIds: [] }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const without = createPiWebClient({ fetch: fakeFetch }, {});
  await without.listSessions();
  assert.equal(calls[0].init.headers.Authorization, undefined);

  const fixturePassword = randomBytes(9).toString("hex");
  const withPassword = createPiWebClient({ fetch: fakeFetch }, { PI_WEB_PASSWORD: fixturePassword });
  await withPassword.listSessions();
  assert.equal(calls[1].init.headers.Authorization, `Basic ${Buffer.from(`pi:${fixturePassword}`).toString("base64")}`);
});
