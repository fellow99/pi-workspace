import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const pluginRoot = join(fileURLToPath(new URL(".", import.meta.url)), "..");

class FakeNode {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.style = { setProperty: () => {} };
    this.listeners = new Map();
    this.textContent = "";
    this.value = "";
    this.checked = false;
    this.disabled = false;
    this.className = "";
    this.parent = null;
  }
  get firstChild() { return this.children[0] ?? null; }
  append(...nodes) {
    for (const node of nodes) {
      if (node && typeof node === "object") node.parent = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getAttribute(key) { return this.attributes[key]; }
  addEventListener(type, handler) {
    const list = this.listeners.get(type) ?? [];
    list.push(handler);
    this.listeners.set(type, list);
  }
  dispatch(type, event = {}) {
    for (const handler of this.listeners.get(type) ?? []) handler({ target: this, ...event });
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }
  text() {
    if (this.children.length === 0) return this.textContent;
    return this.children.map((child) => (typeof child === "string" ? child : child.text())).join(" ");
  }
  findAll(predicate, out = []) {
    if (predicate(this)) out.push(this);
    for (const child of this.children) {
      if (child && typeof child === "object" && typeof child.findAll === "function") child.findAll(predicate, out);
    }
    return out;
  }
}

function installFakeDom() {
  globalThis.document = {
    createElement: (tag) => new FakeNode(tag),
    createTextNode: (text) => ({ textContent: String(text), text() { return this.textContent; }, children: [] }),
  };
}

test("ui module is a self-contained default-export module under the size limit", () => {
  const source = readFileSync(join(pluginRoot, "ui.js"), "utf8");
  assert.ok(source.length < 2 * 1024 * 1024);
  assert.equal(/^\s*import\s/m.test(source), false, "ui.js must not import other modules");
  assert.ok(/export default function mount\(/.test(source));
});

test("ui module mounts, loads catalogue, previews and submits relocation", async () => {
  installFakeDom();
  const { default: mount } = await import("../ui.js");
  const calls = [];
  const handlers = new Map();
  const ctx = {
    locale: "zh-CN",
    theme: {},
    invoke: async (method, params) => {
      calls.push({ method, params });
      if (method === "catalogue") {
        return {
          ok: true,
          sessions: [
            { id: "s1", cwd: "/old", projectRoot: "/old", projectKey: "/old", name: "One", firstMessage: "hi" },
            { id: "s2", cwd: "/old", projectRoot: "/old", projectKey: "/old", name: "Two", firstMessage: "ho" },
          ],
          runningSessionIds: [],
        };
      }
      if (method === "preview") {
        return {
          ok: true,
          plan: {
            sourceProjectKey: "/old",
            sourceRoot: "/old",
            targetCwd: "/new",
            targetProjectRoot: "/new",
            targetProjectKey: "/new",
            families: [
              {
                rootSessionId: "s1",
                title: "One",
                oldCwd: "/old",
                newCwd: "/new",
                status: "ready",
                blockers: [],
                defaultSelected: true,
                members: [{ sessionId: "s1", kind: "root", oldCwd: "/old", newCwd: "/new", status: "ready", blockers: [], running: false, unsaved: false }],
              },
              {
                rootSessionId: "s2",
                title: "Two",
                oldCwd: "/old",
                newCwd: null,
                status: "blocked",
                blockers: ["running"],
                defaultSelected: false,
                members: [],
              },
            ],
          },
        };
      }
      if (method === "relocate") {
        return { ok: true, result: { moved: [{ id: "s1", cwd: "/new" }], warnings: [], updatedReferences: [] } };
      }
      if (method === "pickDirectory") return { ok: true, path: "/new" };
      throw new Error(`unexpected ${method}`);
    },
    on: (channel, handler) => {
      handlers.set(channel, handler);
      return () => handlers.delete(channel);
    },
    emit: () => {},
    close: () => {},
  };

  const container = new FakeNode("div");
  const handle = mount(container, ctx);
  await new Promise((resolve) => setTimeout(resolve, 0));

  const buttons = container.findAll((node) => node.tagName === "BUTTON");
  const inputs = container.findAll((node) => node.tagName === "INPUT");
  const selects = container.findAll((node) => node.tagName === "SELECT");
  assert.ok(selects.length >= 2);
  assert.ok(container.text().includes("会话迁移"));

  // 选择目标目录并点击预演
  const targetInput = inputs.find((node) => node.attributes.placeholder === "已存在目录的绝对路径");
  assert.ok(targetInput);
  targetInput.value = "/new";
  targetInput.dispatch("input");
  const previewButton = buttons.find((node) => node.textContent === "预演" || node.text().includes("预演"));
  assert.ok(previewButton);
  previewButton.dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.ok(calls.some((call) => call.method === "preview" && call.params.cwd === "/new"));
  assert.ok(container.text().includes("/old → /new"));

  // 说明默认不勾选
  const noteCheckbox = container.findAll((node) => node.tagName === "INPUT" && node.type === "checkbox").at(-1);
  assert.ok(noteCheckbox);
  assert.equal(noteCheckbox.checked, false);

  // 确认提交
  const confirmButton = container.findAll((node) => node.tagName === "BUTTON").find((node) => node.textContent.includes("迁移选中项"));
  assert.ok(confirmButton);
  confirmButton.dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const relocateCall = calls.find((call) => call.method === "relocate");
  assert.ok(relocateCall);
  assert.deepEqual(relocateCall.params.rootSessionIds, ["s1"]);
  assert.equal(relocateCall.params.includeNote, false);
  assert.ok(container.text().includes("迁移完成"));
  handle.dispose();
  assert.equal(container.children.length, 0);
});

function makeCtx(handlers) {
  return {
    locale: handlers.locale ?? "en",
    theme: {},
    invoke: async (method, params) => handlers.invoke(method, params),
    on: () => () => {},
    emit: () => {},
    close: () => {},
  };
}

test("ui module shows blockers/external references, sends includeNote=true when checked", async () => {
  installFakeDom();
  const { default: mount } = await import("../ui.js");
  let relocateParams = null;
  const ctx = makeCtx({
    locale: "en",
    invoke: async (method, params) => {
      if (method === "catalogue") {
        return {
          ok: true,
          sessions: [
            { id: "s1", cwd: "/old", projectRoot: "/old", projectKey: "/old", name: "One", firstMessage: "hi" },
            { id: "s2", cwd: "/old", projectRoot: "/old", projectKey: "/old", name: "Two", firstMessage: "ho" },
          ],
          runningSessionIds: ["s2"],
        };
      }
      if (method === "preview") {
        return {
          ok: true,
          plan: {
            sourceProjectKey: "/old",
            sourceRoot: "/old",
            targetCwd: "/new",
            targetProjectRoot: "/new",
            targetProjectKey: "/new",
            families: [
              {
                rootSessionId: "s1",
                title: "One",
                oldCwd: "/old",
                newCwd: "/new",
                status: "ready",
                blockers: [],
                defaultSelected: true,
                members: [],
                externalReferences: [{ sessionId: "fork1", title: "Fork", running: false, status: "would-update" }],
              },
              {
                rootSessionId: "s2",
                title: "Two",
                oldCwd: "/old",
                newCwd: "/new",
                status: "blocked",
                blockers: ["running"],
                defaultSelected: false,
                members: [],
              },
            ],
          },
        };
      }
      if (method === "relocate") {
        relocateParams = params;
        return { ok: true, result: { moved: [{ id: "s1" }], warnings: ["w1"], updatedReferences: [] } };
      }
      throw new Error(`unexpected ${method}`);
    },
  });
  const container = new FakeNode("div");
  const handle = mount(container, ctx);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const targetInput = container.findAll((node) => node.tagName === "INPUT" && node.attributes.placeholder === "Existing folder absolute path")[0]
    ?? container.findAll((node) => node.tagName === "INPUT")[0];
  targetInput.value = "/new";
  targetInput.dispatch("input");
  const previewButton = container.findAll((node) => node.tagName === "BUTTON").find((node) => node.textContent.includes("Preview"));
  previewButton.dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const text = container.text();
  assert.ok(text.includes("running"));
  assert.ok(text.includes("Referencing sessions"));
  assert.ok(text.includes("Fork"));
  const checkboxes = container.findAll((node) => node.tagName === "INPUT" && node.type === "checkbox");
  assert.equal(checkboxes[1].disabled, false);
  assert.equal(checkboxes[1].checked, true);
  assert.equal(checkboxes[2].disabled, true);
  assert.equal(checkboxes[2].checked, false);
  const noteCheckbox = checkboxes[checkboxes.length - 1];
  assert.equal(noteCheckbox.checked, false);
  noteCheckbox.checked = true;
  noteCheckbox.dispatch("change");
  const confirmButton = container.findAll((node) => node.tagName === "BUTTON").find((node) => node.textContent.includes("Move selected"));
  confirmButton.dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(relocateParams.includeNote, true);
  assert.deepEqual(relocateParams.rootSessionIds, ["s1"]);
  assert.ok(container.text().includes("Migration complete"));
  assert.ok(container.text().includes("w1"));
  handle.dispose();
});

test("ui module handles plan-changed failure and shows partial failed sessions", async () => {
  installFakeDom();
  const { default: mount } = await import("../ui.js");
  let previewCount = 0;
  const ctx = makeCtx({
    locale: "ko",
    invoke: async (method) => {
      if (method === "catalogue") {
        return { ok: true, sessions: [{ id: "s1", cwd: "/old", projectRoot: "/old", projectKey: "/old", name: "One" }], runningSessionIds: [] };
      }
      if (method === "preview") {
        previewCount += 1;
        return {
          ok: true,
          plan: {
            sourceRoot: "/old",
            targetCwd: "/new",
            targetProjectRoot: "/new",
            targetProjectKey: "/new",
            families: [{ rootSessionId: "s1", title: "One", oldCwd: "/old", newCwd: "/new", status: "ready", blockers: [], defaultSelected: true, members: [] }],
          },
        };
      }
      if (method === "relocate") {
        return {
          ok: false,
          code: "plan-changed",
          error: "changed",
          plan: {
            sourceRoot: "/old",
            targetCwd: "/new",
            targetProjectRoot: "/new",
            targetProjectKey: "/new",
            families: [{ rootSessionId: "s1", title: "One", oldCwd: "/old", newCwd: "/new", status: "ready", blockers: [], defaultSelected: true, members: [] }],
          },
          moved: [{ id: "s1" }],
          failed: [{ sessionId: "s2", error: "disk full" }],
          warnings: [],
        };
      }
      throw new Error(`unexpected ${method}`);
    },
  });
  const container = new FakeNode("div");
  const handle = mount(container, ctx);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const targetInput = container.findAll((node) => node.tagName === "INPUT")[0];
  targetInput.value = "/new";
  targetInput.dispatch("input");
  container.findAll((node) => node.tagName === "BUTTON").find((node) => node.textContent.includes("미리보기")).dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  container.findAll((node) => node.tagName === "BUTTON").find((node) => node.textContent.includes("선택 항목 이동")).dispatch("click");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const text = container.text();
  assert.ok(text.includes("계획이 변경되었습니다"));
  assert.ok(text.includes("실패 항목"));
  assert.ok(text.includes("disk full"));
  assert.equal(previewCount, 1);
  handle.dispose();
});
