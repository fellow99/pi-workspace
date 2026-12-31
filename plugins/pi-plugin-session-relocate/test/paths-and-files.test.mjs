import { strict as assert } from "node:assert";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  isWithinRoot,
  mapProjectCwd,
  projectIdentityKey,
  samePath,
  sessionDirForCwd,
  sessionDirSegment,
  sessionPathKey,
} from "../src/paths.js";
import {
  buildRelocatedContent,
  rewriteReferencesInContent,
  writeSessionFileAtomicSync,
} from "../src/session-file.js";
import { tempDir } from "./helpers.mjs";

test("sessionDirSegment follows pi's default session dir encoding", () => {
  assert.equal(sessionDirSegment("C:\\Work\\Repo", "win32"), "--C--Work-Repo--");
  assert.equal(sessionDirSegment("/home/me/repo", "posix"), "--home-me-repo--");
  assert.equal(
    sessionDirForCwd("C:\\Work\\Repo", "C:\\Users\\me\\.pi\\agent", "win32"),
    "C:\\Users\\me\\.pi\\agent\\sessions\\--C--Work-Repo--",
  );
});

test("samePath / isWithinRoot / mapProjectCwd handle Windows case and nesting", () => {
  assert.equal(samePath("D:\\Repo", "d:/repo/", "win32"), true);
  assert.equal(samePath("/a/b", "/a/b", "posix"), true);
  assert.equal(isWithinRoot("D:\\Repo", "D:\\Repo\\sub", "win32"), true);
  assert.equal(isWithinRoot("D:\\Repo", "D:\\Repo2", "win32"), false);
  assert.equal(isWithinRoot("D:\\Repo", "D:\\Other", "win32"), false);
  assert.equal(mapProjectCwd("D:\\Repo", "D:\\Repo", "E:\\New", "win32"), "E:\\New");
  assert.equal(mapProjectCwd("D:\\Repo\\sub\\deep", "D:\\Repo", "E:\\New", "win32"), "E:\\New\\sub\\deep");
  assert.equal(mapProjectCwd("D:\\Other", "D:\\Repo", "E:\\New", "win32"), null);
  assert.equal(projectIdentityKey("D:\\Repo\\", "win32"), "d:\\repo");
  assert.equal(sessionPathKey("D:\\Repo\\a.jsonl", "win32"), "d:\\repo\\a.jsonl");
});

test("buildRelocatedContent rewrites only header cwd and keeps history bytes", () => {
  const original = [
    JSON.stringify({ type: "session", version: 3, id: "s1", timestamp: "t", cwd: "/old" }),
    JSON.stringify({ type: "message", id: "e1", parentId: null, message: { role: "user", content: "keep  spacing" } }),
    JSON.stringify({ type: "custom", id: "e2", parentId: "e1", customType: "x", data: { weird: [1, 2] } }),
  ].join("\n") + "\n";
  const next = buildRelocatedContent(original, "/old", "/new", false);
  const originalLines = original.split("\n");
  const nextLines = next.split("\n");
  assert.equal(originalLines.length, nextLines.length);
  const header = JSON.parse(nextLines[0]);
  assert.equal(header.cwd, "/new");
  assert.equal(header.id, "s1");
  assert.equal(nextLines[1], originalLines[1]);
  assert.equal(nextLines[2], originalLines[2]);
});

test("buildRelocatedContent preserves CRLF on untouched lines", () => {
  const original = [
    JSON.stringify({ type: "session", version: 3, id: "s1", cwd: "/old" }),
    JSON.stringify({ type: "message", id: "e1", parentId: null }),
  ].join("\r\n") + "\r\n";
  const next = buildRelocatedContent(original, "/old", "/new", false);
  assert.ok(next.includes("\r\n"));
  assert.equal(JSON.parse(next.split("\r\n")[0]).cwd, "/new");
  assert.equal(next.split("\r\n")[1], JSON.stringify({ type: "message", id: "e1", parentId: null }));
});

test("buildRelocatedContent appends a hidden note with the current leaf id", () => {
  const original = [
    JSON.stringify({ type: "session", version: 3, id: "s1", cwd: "/old" }),
    JSON.stringify({ type: "message", id: "e1", parentId: null }),
    JSON.stringify({ type: "message", id: "e2", parentId: "e1" }),
  ].join("\n") + "\n";
  let counter = 0;
  const next = buildRelocatedContent(original, "/old", "/new", true, {
    now: () => "2026-12-31T12:00:00.000Z",
    uuid: () => `id-${++counter}`,
  });
  const lines = next.split("\n").filter(Boolean);
  assert.equal(lines.length, 4);
  const note = JSON.parse(lines[3]);
  assert.equal(note.type, "custom_message");
  assert.equal(note.customType, "pi-web:project-relocated");
  assert.equal(note.display, false);
  assert.equal(note.id, "id-1");
  assert.equal(note.parentId, "e2");
  assert.equal(note.timestamp, "2026-12-31T12:00:00.000Z");
  assert.ok(note.content.includes("/old"));
  assert.ok(note.content.includes("/new"));
  assert.equal(JSON.parse(lines[0]).cwd, "/new");
});

test("rewriteReferencesInContent updates fork parentSession and subagent parentSessionPath only", () => {
  const oldParent = "/old/parent.jsonl";
  const newParent = "/new/parent.jsonl";
  const content = [
    JSON.stringify({ type: "session", id: "child", cwd: "/old", parentSession: oldParent }),
    JSON.stringify({ type: "custom", id: "m1", parentId: null, customType: "pi-web:subagent", data: { parentSessionId: "parent", parentSessionPath: oldParent, profile: "x" } }),
    JSON.stringify({ type: "message", id: "e1", parentId: "m1", message: { role: "user", content: "untouched" } }),
  ].join("\n") + "\n";
  const pathMap = new Map([[sessionPathKey(oldParent), newParent]]);
  const rewritten = rewriteReferencesInContent(content, pathMap);
  assert.equal(rewritten.changed, true);
  const lines = rewritten.content.split("\n").filter(Boolean);
  assert.equal(JSON.parse(lines[0]).parentSession, newParent);
  assert.equal(JSON.parse(lines[1]).data.parentSessionPath, newParent);
  assert.equal(JSON.parse(lines[1]).data.parentSessionId, "parent");
  assert.equal(lines[2], JSON.stringify({ type: "message", id: "e1", parentId: "m1", message: { role: "user", content: "untouched" } }));
});

test("writeSessionFileAtomicSync writes content without temp leftovers", () => {
  const dir = tempDir();
  const file = join(dir, "session.jsonl");
  writeFileSync(file, "old\n", "utf8");
  writeSessionFileAtomicSync(file, "new\n");
  assert.equal(readFileSync(file, "utf8"), "new\n");
  assert.deepEqual(readdirSync(dir), ["session.jsonl"]);
  assert.equal(existsSync(file), true);
});
