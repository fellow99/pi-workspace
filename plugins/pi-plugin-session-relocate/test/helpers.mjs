import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function tempDir(prefix = "pi-relocate-") {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function makeSessionFile(filePath, { id, cwd, parentSession, entries = [], subagentMeta, extraHeader = {} }) {
  const header = {
    type: "session",
    version: 3,
    id,
    timestamp: "2026-12-31T00:00:00.000Z",
    cwd,
    ...(parentSession ? { parentSession } : {}),
    ...extraHeader,
  };
  const lines = [JSON.stringify(header)];
  if (subagentMeta) {
    lines.push(JSON.stringify({
      type: "custom",
      customType: "pi-web:subagent",
      id: `meta-${id}`,
      parentId: null,
      timestamp: "2026-12-31T00:00:01.000Z",
      data: subagentMeta,
    }));
  }
  let parentId = subagentMeta ? `meta-${id}` : null;
  for (const entry of entries) {
    const withParent = { timestamp: "2026-12-31T00:00:02.000Z", parentId, ...entry };
    lines.push(JSON.stringify(withParent));
    if (withParent.id) parentId = withParent.id;
  }
  mkdirSync(join(filePath, ".."), { recursive: true });
  writeFileSync(filePath, lines.join("\n") + "\n", "utf8");
  return lines;
}

export function sampleSession(id, cwd, overrides = {}) {
  return {
    id,
    path: join(cwd, `${id}.jsonl`),
    cwd,
    name: `Session ${id}`,
    firstMessage: `Hello ${id}`,
    projectRoot: cwd,
    projectKey: cwd.toLowerCase(),
    created: "2026-12-31T00:00:00.000Z",
    modified: "2026-12-31T00:00:02.000Z",
    messageCount: 1,
    ...overrides,
  };
}

export function createFakeRuntime(agentDir, options = {}) {
  const wrappers = options.wrappers ?? new Map();
  const startLocks = options.startLocks ?? new Set();
  const startCwds = options.startCwds ?? new Set();
  const closed = [];
  const cacheInvalidations = [];
  const pathUpdates = [];
  let workspaceInvalidated = 0;
  const bridge = {
    available: options.available ?? (() => true),
    agentDir: () => agentDir,
    getWrapper: (id) => wrappers.get(id) ?? null,
    isRunningOrStarting: (id) => Boolean(wrappers.get(id)?.isRunning?.()) || startLocks.has(id),
    isCwdStarting: (cwd) => startCwds.has(cwd),
    hasLiveWrapper: (id) => wrappers.has(id),
    closeWrapper: async (id) => {
      const wrapper = wrappers.get(id);
      if (!wrapper) return null;
      if (wrapper.isRunning && wrapper.isRunning()) throw new Error(`session wrapper ${id} is still running`);
      if (typeof wrapper.shutdown === "function") await wrapper.shutdown();
      if (typeof wrapper.waitUntilDisposed === "function") {
        const disposed = await wrapper.waitUntilDisposed(15000);
        if (!disposed) throw new Error(`session wrapper ${id} did not dispose`);
      }
      closed.push(id);
      wrappers.delete(id);
      return wrapper.sessionFile ?? null;
    },
    invalidateManagerCache: (path) => cacheInvalidations.push(path ?? "*"),
    updateSessionPath: (id, oldPath, newPath) => pathUpdates.push({ id, oldPath, newPath }),
    invalidateWorkspace: () => {
      workspaceInvalidated += 1;
      return { invalidatedList: options.invalidateList ?? true, invalidatedProjects: true };
    },
  };
  return { bridge, closed, cacheInvalidations, pathUpdates, getWorkspaceInvalidated: () => workspaceInvalidated };
}
