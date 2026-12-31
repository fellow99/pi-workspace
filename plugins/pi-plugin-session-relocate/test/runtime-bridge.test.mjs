import { strict as assert } from "node:assert";
import { join, resolve } from "node:path";
import test from "node:test";
import { createRuntimeBridge } from "../src/runtime-bridge.js";
import { sessionPathKey } from "../src/paths.js";

test("runtime bridge detects running wrappers and start locks", () => {
  const wrapper = { isAlive: () => true, isRunning: () => true, shutdown: async () => {} };
  const scope = {
    __piSessions: new Map([["s1", wrapper]]),
    __piStartLocks: new Map([["s2", Promise.resolve()]]),
    __piSessionPathCache: new Map(),
  };
  const bridge = createRuntimeBridge({ scope, env: { PI_CODING_AGENT_DIR: "/agent" } });
  assert.equal(bridge.available(), true);
  assert.equal(bridge.isRunningOrStarting("s1"), true);
  assert.equal(bridge.isRunningOrStarting("s2"), true);
  assert.equal(bridge.isRunningOrStarting("s3"), false);
  assert.equal(bridge.agentDir(), resolve("/agent"));
});

test("runtime bridge closes idle wrapper and invalidates session manager cache", async () => {
  const sessionFile = join("/agent", "sessions", "--old--", "2026_s1.jsonl");
  let shutdownCalls = 0;
  const wrapper = {
    sessionFile,
    isAlive: () => true,
    isRunning: () => false,
    shutdown: async () => { shutdownCalls += 1; },
  };
  const scope = {
    __piSessions: new Map([["s1", wrapper]]),
    __piSmCache: new Map([[sessionPathKey(sessionFile), { sm: true }]]),
    __piSessionPathCache: new Map([["s1", sessionFile]]),
    __piPathToSessionIdCache: new Map([[sessionPathKey(sessionFile), "s1"]]),
  };
  const bridge = createRuntimeBridge({ scope });
  const closedPath = await bridge.closeWrapper("s1");
  assert.equal(closedPath, sessionFile);
  assert.equal(shutdownCalls, 1);
  assert.equal(scope.__piSmCache.has(sessionPathKey(sessionFile)), false);
});

test("runtime bridge refuses to close a running wrapper", async () => {
  const wrapper = { isAlive: () => true, isRunning: () => true, shutdown: async () => { throw new Error("should not be called"); } };
  const scope = { __piSessions: new Map([["s1", wrapper]]) };
  const bridge = createRuntimeBridge({ scope });
  await assert.rejects(() => bridge.closeWrapper("s1"), /still running/);
});

test("runtime bridge updates path caches and invalidates workspace caches", () => {
  const oldPath = join("/agent", "sessions", "--old--", "a_s1.jsonl");
  const newPath = join("/agent", "sessions", "--new--", "a_s1.jsonl");
  const scope = {
    __piSessionPathCache: new Map([["s1", oldPath]]),
    __piPathToSessionIdCache: new Map([[sessionPathKey(oldPath), "s1"]]),
    __piSmCache: new Map([[sessionPathKey(oldPath), { sm: true }]]),
    __piSessionListGeneration: 7,
    __piProjectCache: new Map([["/old", {}]]),
    __piProjectRefresh: new Map(),
    __piProjectCacheGeneration: 3,
  };
  const bridge = createRuntimeBridge({ scope });
  assert.equal(bridge.available(), true);
  bridge.updateSessionPath("s1", oldPath, newPath);
  assert.equal(scope.__piSessionPathCache.get("s1"), newPath);
  assert.equal(scope.__piPathToSessionIdCache.get(sessionPathKey(oldPath)), undefined);
  assert.equal(scope.__piPathToSessionIdCache.get(sessionPathKey(newPath)), "s1");
  assert.equal(scope.__piSmCache.has(sessionPathKey(oldPath)), false);

  const result = bridge.invalidateWorkspace();
  assert.equal(result.invalidatedList, true);
  assert.equal(scope.__piSessionListGeneration, 8);
  assert.equal(scope.__piProjectCache.size, 0);
  assert.equal(scope.__piProjectCacheGeneration, 4);
});

test("runtime bridge awaits a closing wrapper instead of skipping it", async () => {
  let finished = false;
  const wrapper = {
    sessionFile: "/agent/sessions/--old--/a_s1.jsonl",
    isAlive: () => false,
    isRunning: () => false,
    shutdown: async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
      finished = true;
    },
    waitUntilDisposed: async () => true,
  };
  const scope = { __piSessions: new Map([["s1", wrapper]]) };
  const bridge = createRuntimeBridge({ scope });
  await bridge.closeWrapper("s1");
  assert.equal(finished, true);
});

test("runtime bridge detects synthetic start ids, starting cwds and live wrappers", () => {
  const scope = {
    __piStartLocks: new Map([["__recreate__s1", Promise.resolve()]]),
    __piStartRegisteredIds: new Map([["__recreate__s1", "s1"]]),
    __piStartingSessionCwds: new Map([[resolve("/tmp/project"), 1]]),
    __piSessions: new Map([["live", { isAlive: () => true }]]),
  };
  const bridge = createRuntimeBridge({ scope });
  assert.equal(bridge.isRunningOrStarting("s1"), true);
  assert.equal(bridge.isCwdStarting("/tmp/project"), true);
  assert.equal(bridge.isCwdStarting("/tmp/other"), false);
  assert.equal(bridge.hasLiveWrapper("live"), true);
  assert.equal(bridge.hasLiveWrapper("none"), false);
});

test("runtime bridge reports unavailable when no pi-web globals exist", () => {
  const bridge = createRuntimeBridge({ scope: {}, env: {} });
  assert.equal(bridge.available(), false);
});
