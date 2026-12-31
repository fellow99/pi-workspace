import { errorMessage } from "./errors.js";

const PI_WEB_AUTH_USERNAME = "pi";

export class PiWebHttpError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "PiWebHttpError";
    this.status = status;
    this.body = body;
  }
}

function basicAuthorization(password) {
  return `Basic ${Buffer.from(`${PI_WEB_AUTH_USERNAME}:${password}`, "utf8").toString("base64")}`;
}

/**
 * 内嵌 pi-web 的公开 API 客户端（host.piweb.fetch）。
 * 进程环境带 PI_WEB_PASSWORD 时自动附加 Basic 认证；密码不落盘、不写日志。
 */
export function createPiWebClient(piweb, env = process.env) {
  function authHeader() {
    const password = env.PI_WEB_PASSWORD;
    return typeof password === "string" && password.length > 0 ? basicAuthorization(password) : null;
  }

  async function requestJson(path, options = {}) {
    const headers = { ...(options.headers ?? {}) };
    const authorization = authHeader();
    if (authorization) headers.Authorization = authorization;
    const init = { method: options.method ?? "GET", headers };
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    const response = await piweb.fetch(path, init);
    const text = await response.text();
    let payload = null;
    if (text.length > 0) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    if (!response.ok) {
      const message = payload && typeof payload === "object" && typeof payload.error === "string"
        ? payload.error
        : `HTTP ${response.status} (${path})`;
      throw new PiWebHttpError(response.status, message, payload);
    }
    return payload;
  }

  async function listSessions() {
    const payload = await requestJson("/api/sessions?force=1");
    if (!payload || typeof payload !== "object" || !Array.isArray(payload.sessions)) {
      throw new Error("pi-web /api/sessions returned an unexpected payload");
    }
    return {
      sessions: payload.sessions,
      runningSessionIds: Array.isArray(payload.runningSessionIds) ? payload.runningSessionIds : [],
      sessionListVersion: typeof payload.sessionListVersion === "number" ? payload.sessionListVersion : null,
    };
  }

  async function validateCwd(cwd) {
    const payload = await requestJson("/api/cwd/validate", { method: "POST", body: { cwd } });
    if (!payload || typeof payload !== "object" || typeof payload.projectRoot !== "string") {
      throw new Error("pi-web /api/cwd/validate returned an unexpected payload");
    }
    return {
      cwd: typeof payload.cwd === "string" ? payload.cwd : cwd,
      projectRoot: payload.projectRoot,
      projectKey: typeof payload.projectKey === "string" ? payload.projectKey : payload.projectRoot,
    };
  }

  async function getUiState() {
    const payload = await requestJson("/api/sessions/ui-state");
    if (!payload || typeof payload !== "object" || !payload.state || typeof payload.state !== "object") {
      throw new Error("pi-web /api/sessions/ui-state returned an unexpected payload");
    }
    return payload.state;
  }

  async function updateUiState(request) {
    const payload = await requestJson("/api/sessions/ui-state", { method: "POST", body: request });
    return payload && typeof payload === "object" ? payload.state : null;
  }

  return { listSessions, validateCwd, getUiState, updateUiState };
}

const hasOwn = (record, key) => record !== undefined && Object.prototype.hasOwnProperty.call(record, key);

/**
 * 项目批量迁移搬空旧项目后，经公开 ui-state API 把旧项目显示状态转移到目标项目；
 * 目标已有设置优先保留；任何一步失败抛出由调用方记 warning。
 */
export async function transferProjectUiState(client, transfer) {
  const { fromKey, fromRoot, toKey, toRoot } = transfer;
  if (!fromKey || !toKey || fromKey === toKey) return { changed: false };
  const state = await client.getUiState();
  const projects = state.projects && typeof state.projects === "object" ? state.projects : {};
  const names = state.projectNames && typeof state.projectNames === "object" ? state.projectNames : {};
  const order = Array.isArray(state.projectOrder) ? state.projectOrder : [];
  const touches = hasOwn(projects, fromKey) || hasOwn(names, fromKey) || order.includes(fromKey);
  if (!touches) return { changed: false };

  let changed = false;
  const apply = async (request) => {
    await client.updateUiState(request);
    changed = true;
  };

  if (hasOwn(names, fromKey)) {
    const fromName = names[fromKey];
    if (typeof fromName === "string" && fromName.length > 0 && !hasOwn(names, toKey)) {
      await apply({ action: "rename-project", projectKey: toKey, name: fromName });
    }
    await apply({ action: "rename-project", projectKey: fromKey, name: null });
  }

  const fromProject = hasOwn(projects, fromKey) ? projects[fromKey] : undefined;
  if (fromProject) {
    if (!hasOwn(projects, toKey)) {
      await apply({ action: "pin-project", projectKey: toKey, root: toRoot, pinned: true });
    }
    await apply({ action: "pin-project", projectKey: fromKey, root: fromRoot, pinned: false });
  }

  if (order.includes(fromKey) && !order.includes(toKey)) {
    const index = order.indexOf(fromKey);
    const nextKey = order.slice(index + 1).find((key) => key !== fromKey && key !== toKey);
    const previousKey = order.slice(0, index).reverse().find((key) => key !== fromKey && key !== toKey);
    // pin-project/unpin 已改变顺序，按最新状态选择锚点，避免把目标移到旧快照的位置。
    const fresh = await client.getUiState();
    const freshOrder = Array.isArray(fresh.projectOrder) ? fresh.projectOrder : [];
    const nextAnchor = nextKey && freshOrder.includes(nextKey) ? nextKey : null;
    const previousAnchor = previousKey && freshOrder.includes(previousKey) ? previousKey : null;
    if (nextAnchor) await apply({ action: "move-project", projectKey: toKey, anchorKey: nextAnchor, position: "before" });
    else if (previousAnchor) await apply({ action: "move-project", projectKey: toKey, anchorKey: previousAnchor, position: "after" });
    else await apply({ action: "add-projects", keys: [toKey] });
  }

  return { changed };
}

export { errorMessage };
