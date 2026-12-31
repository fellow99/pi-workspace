// Pi Desktop 插件 · 工作目录迁移及会话迁移（plugin-platform contract v1）
// Node 后端：注册 ui:catalogue / ui:pickDirectory / ui:preview / ui:relocate。
import { errorMessage, RelocateError } from "./src/errors.js";
import { createPiWebClient, transferProjectUiState as transferViaClient } from "./src/piweb-client.js";
import { createRelocateEngine } from "./src/relocate-engine.js";
import { createRuntimeBridge } from "./src/runtime-bridge.js";

function structuredFailure(error) {
  if (error instanceof RelocateError) {
    return {
      ok: false,
      code: error.code,
      status: error.status,
      error: error.message,
      ...error.extra,
    };
  }
  return { ok: false, code: "failed", status: 500, error: errorMessage(error) };
}

export default async function sessionRelocatePlugin(host) {
  const runtime = createRuntimeBridge();
  const client = createPiWebClient(host.piweb, process.env);
  const engine = createRelocateEngine({
    listSessions: () => client.listSessions(),
    validateCwd: (cwd) => client.validateCwd(cwd),
    runtime,
    transferProjectUiState: (transfer) => transferViaClient(client, transfer),
  });

  host.events.on("ui:catalogue", async () => {
    try {
      const catalogue = await engine.listCatalogueForUi();
      return { ok: true, ...catalogue };
    } catch (error) {
      return structuredFailure(error);
    }
  });

  host.events.on("ui:pickDirectory", async (params) => {
    try {
      const initialPath = params && typeof params.initialPath === "string" ? params.initialPath : undefined;
      const options = { directory: true, multiple: false };
      if (initialPath) options.defaultPath = initialPath;
      const result = await host.native.showOpenDialog(options);
      const paths = result && Array.isArray(result.paths) ? result.paths : [];
      const canceled = !result || result.canceled === true || paths.length === 0;
      return { ok: true, path: canceled ? null : String(paths[0]) };
    } catch (error) {
      return structuredFailure(error);
    }
  });

  host.events.on("ui:preview", async (params) => {
    try {
      const plan = await engine.previewRelocation(params?.selector, params?.cwd);
      return { ok: true, plan };
    } catch (error) {
      return structuredFailure(error);
    }
  });

  host.events.on("ui:relocate", async (params) => {
    try {
      const result = await engine.executeRelocation({
        selector: params?.selector,
        cwd: params?.cwd,
        rootSessionIds: params?.rootSessionIds,
        includeNote: params?.includeNote,
      });
      return { ok: true, result };
    } catch (error) {
      return structuredFailure(error);
    }
  });

  host.log("info", "session-relocate plugin ready", {
    runtime: host.manifest.runtime,
    permissions: host.manifest.permissions,
  });
  host.onShutdown(() => {
    host.log("info", "session-relocate plugin shutdown");
  });
}
