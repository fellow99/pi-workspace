import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sessionDirForCwd } from "../src/paths.js";
import { tempDir } from "./helpers.mjs";

const require = createRequire(import.meta.url);
const pluginRoot = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const pluginHostDist = join(pluginRoot, "..", "..", "pi-desktop", "packages", "plugin-host", "dist", "index.js");

function scanSession(agentDir, id) {
  const sessionsRoot = join(agentDir, "sessions");
  if (!existsSync(sessionsRoot)) return null;
  for (const dir of readdirSync(sessionsRoot, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = join(sessionsRoot, dir.name);
    for (const file of readdirSync(dirPath)) {
      if (!file.endsWith(`_${id}.jsonl`)) continue;
      const fullPath = join(dirPath, file);
      const header = JSON.parse(readFileSync(fullPath, "utf8").split("\n")[0].replace(/\r$/, ""));
      return { path: fullPath, cwd: header.cwd };
    }
  }
  return null;
}

test("plugin host installs the plugin, validates manifest and routes invoke/UI", async () => {
  const { createPluginHost } = require(pluginHostDist);
  const root = tempDir("pi-relocate-host-");
  const configRoot = join(root, "config");
  const agentDir = join(root, "agent");
  const oldDir = join(root, "old");
  const newDir = join(root, "new");
  for (const dir of [agentDir, oldDir, newDir]) mkdirSync(dir, { recursive: true });

  const password = randomBytes(12).toString("hex");
  const previousPassword = process.env.PI_WEB_PASSWORD;
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  const previousConfigRoot = process.env.PI_DESKTOP_CONFIG_ROOT;
  process.env.PI_WEB_PASSWORD = password;
  process.env.PI_CODING_AGENT_DIR = agentDir;
  process.env.PI_DESKTOP_CONFIG_ROOT = configRoot;

  const savedGlobals = {};
  for (const key of ["__piSessions", "__piStartLocks", "__piSmCache", "__piSessionPathCache", "__piPathToSessionIdCache", "__piSessionListGeneration", "__piProjectCache", "__piProjectRefresh", "__piProjectCacheGeneration"]) {
    savedGlobals[key] = globalThis[key];
  }
  globalThis.__piSessions = new Map();
  globalThis.__piStartLocks = new Map();
  globalThis.__piSmCache = new Map();
  globalThis.__piSessionPathCache = new Map();
  globalThis.__piPathToSessionIdCache = new Map();
  globalThis.__piSessionListGeneration = 1;
  globalThis.__piProjectCache = new Map();
  globalThis.__piProjectRefresh = new Map();
  globalThis.__piProjectCacheGeneration = 0;

  const sessionId = "s1";
  const sessionPath = join(sessionDirForCwd(oldDir, agentDir), `20261231T000000Z_${sessionId}.jsonl`);
  mkdirSync(join(sessionPath, ".."), { recursive: true });
  writeFileSync(
    sessionPath,
    [
      JSON.stringify({ type: "session", version: 3, id: sessionId, timestamp: "2026-12-31T00:00:00.000Z", cwd: oldDir }),
      JSON.stringify({ type: "message", id: "e1", parentId: null, message: { role: "user", content: "hello" } }),
    ].join("\n") + "\n",
    "utf8",
  );

  let sawAuthorization = false;
  const targetCalls = [];
  const server = createServer((req, res) => {
    const expected = `Basic ${Buffer.from(`pi:${password}`).toString("base64")}`;
    if (req.headers.authorization !== expected) {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Authentication required" }));
      return;
    }
    sawAuthorization = true;
    if (req.method === "GET" && req.url.startsWith("/api/sessions")) {
      const found = scanSession(agentDir, sessionId);
      const sessions = found
        ? [{
            id: sessionId,
            path: found.path,
            cwd: found.cwd,
            name: "Integration session",
            firstMessage: "hello",
            projectRoot: found.cwd,
            projectKey: found.cwd.toLowerCase(),
            messageCount: 1,
            created: "2026-12-31T00:00:00.000Z",
            modified: "2026-12-31T00:00:02.000Z",
          }]
        : [];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ sessions, runningSessionIds: [], sessionListVersion: 1 }));
      return;
    }
    if (req.method === "POST" && req.url === "/api/cwd/validate") {
      let body = "";
      req.on("data", (chunk) => { body += chunk; });
      req.on("end", () => {
        const parsed = JSON.parse(body || "{}");
        targetCalls.push(parsed.cwd);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ success: true, cwd: parsed.cwd, projectRoot: parsed.cwd, projectKey: parsed.cwd.toLowerCase() }));
      });
      return;
    }
    if (req.method === "GET" && req.url === "/api/sessions/ui-state") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ state: { version: 1, revision: 0, sessions: {}, projects: {} } }));
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const host = createPluginHost({
    platform: "desktop",
    home: root,
    agentDir,
    piWebBaseUrl: baseUrl,
    supportsIsolated: false,
    native: {
      showOpenDialog: async () => ({ canceled: false, paths: [newDir] }),
    },
  });

  try {
    await host.start();
    const installed = await host.install(pluginRoot);
    assert.equal(installed.id, "pi-plugin-session-relocate");
    const views = await host.list();
    const view = views.find((item) => item.id === installed.id);
    assert.ok(view);
    assert.equal(view.enabled, true);
    assert.equal(view.status, "running");
    assert.deepEqual(view.slots, ["panel"]);
    assert.equal(view.mode, "inprocess");
    assert.ok(view.permissions.includes("piweb.api"));

    const catalogue = await host.invoke(installed.id, "catalogue", {});
    assert.equal(catalogue.ok, true);
    assert.equal(catalogue.sessions.length, 1);
    assert.equal(catalogue.sessions[0].id, sessionId);

    const picked = await host.invoke(installed.id, "pickDirectory", {});
    assert.deepEqual(picked, { ok: true, path: newDir });

    const preview = await host.invoke(installed.id, "preview", { selector: { kind: "session", id: sessionId }, cwd: newDir });
    assert.equal(preview.ok, true);
    assert.equal(preview.plan.families[0].status, "ready");

    const relocated = await host.invoke(installed.id, "relocate", {
      selector: { kind: "session", id: sessionId },
      cwd: newDir,
      rootSessionIds: [sessionId],
      includeNote: false,
    });
    assert.equal(relocated.ok, true);
    assert.equal(relocated.result.moved.length, 1);
    assert.equal(relocated.result.moved[0].cwd, newDir);
    assert.equal(existsSync(sessionPath), false);
    const moved = scanSession(agentDir, sessionId);
    assert.ok(moved);
    assert.equal(moved.cwd, newDir);
    assert.ok(targetCalls.includes(newDir));
    assert.equal(sawAuthorization, true);

    const uiCode = await host.readUiModule(installed.id);
    assert.ok(uiCode.includes("export default function mount"));
    assert.ok(uiCode.length < 2 * 1024 * 1024);

    await host.setEnabled(installed.id, false);
    await assert.rejects(
      () => host.invoke(installed.id, "catalogue", {}),
      /plugin_not_running|plugin_not_found/,
    );

    await host.uninstall(installed.id);
    const after = await host.list();
    assert.equal(after.some((item) => item.id === installed.id), false);
  } finally {
    await host.stop();
    await new Promise((resolve) => server.close(resolve));
    for (const [key, value] of Object.entries(savedGlobals)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
    if (previousPassword === undefined) delete process.env.PI_WEB_PASSWORD;
    else process.env.PI_WEB_PASSWORD = previousPassword;
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
    if (previousConfigRoot === undefined) delete process.env.PI_DESKTOP_CONFIG_ROOT;
    else process.env.PI_DESKTOP_CONFIG_ROOT = previousConfigRoot;
    void pathToFileURL;
  }
});
