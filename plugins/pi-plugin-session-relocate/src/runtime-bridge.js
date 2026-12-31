import { realpathSync } from "node:fs";
import path from "node:path";
import { resolveAgentDir, sessionPathKey } from "./paths.js";

const DISPOSE_WAIT_MS = 15_000;

function realPathOrResolved(target) {
  const resolved = path.resolve(target);
  try {
    return realpathSync(resolved);
  } catch {
    return resolved;
  }
}

/**
 * pi-web v0.26.1 的进程内运行态桥。
 *
 * 插件宿主与内嵌 pi-web 同进程（Electron 主进程内 Next），因此可以访问 pi-web
 * 挂在 globalThis 上的运行态注册表与缓存。集中在这里，便于版本升级时只改一处；
 * 桥不可用（例如独立进程/跨进程开发服）时由调用方明确拒绝写盘。
 */

function isMap(value) {
  return value instanceof Map;
}

export function createRuntimeBridge(options = {}) {
  const scope = options.scope ?? globalThis;
  const env = options.env ?? process.env;

  function registry() {
    return isMap(scope.__piSessions) ? scope.__piSessions : null;
  }

  function getWrapper(sessionId) {
    const map = registry();
    if (!map) return null;
    const wrapper = map.get(sessionId);
    return wrapper && typeof wrapper === "object" ? wrapper : null;
  }

  function isRunningOrStarting(sessionId) {
    const wrapper = getWrapper(sessionId);
    if (wrapper && typeof wrapper.isRunning === "function" && wrapper.isRunning()) return true;
    const locks = scope.__piStartLocks;
    if (isMap(locks) && typeof locks.has === "function" && locks.has(sessionId)) return true;
    const registered = scope.__piStartRegisteredIds;
    if (isMap(registered)) {
      for (const [startKey, realId] of registered) {
        if (startKey === sessionId || realId === sessionId) return true;
      }
    }
    return false;
  }

  function isCwdStarting(cwd) {
    const starting = scope.__piStartingSessionCwds;
    if (!isMap(starting) || typeof cwd !== "string" || cwd.trim() === "") return false;
    return (starting.get(realPathOrResolved(cwd)) ?? 0) > 0;
  }

  function hasLiveWrapper(sessionId) {
    return getWrapper(sessionId) !== null;
  }

  async function closeWrapper(sessionId) {
    const wrapper = getWrapper(sessionId);
    if (!wrapper) return null;
    if (typeof wrapper.isRunning === "function" && wrapper.isRunning()) {
      throw new Error(`session wrapper ${sessionId} is still running`);
    }
    const sessionFile = typeof wrapper.sessionFile === "string" ? wrapper.sessionFile : null;
    if (typeof wrapper.shutdown === "function") {
      await wrapper.shutdown();
    } else if (typeof wrapper.isAlive === "function" && !wrapper.isAlive()) {
      throw new Error(`session wrapper ${sessionId} is closing and has no shutdown()`);
    }
    if (typeof wrapper.waitUntilDisposed === "function") {
      const disposed = await wrapper.waitUntilDisposed(DISPOSE_WAIT_MS);
      if (!disposed) throw new Error(`session wrapper ${sessionId} did not finish disposing`);
    }
    if (sessionFile) invalidateManagerCache(sessionFile);
    return sessionFile;
  }

  function invalidateManagerCache(filePath) {
    const cache = scope.__piSmCache;
    if (!isMap(cache)) return;
    if (filePath) cache.delete(sessionPathKey(filePath));
    else cache.clear();
  }

  function updateSessionPath(sessionId, oldPath, newPath) {
    const normalizedNew = path.normalize(newPath);
    const pathCache = scope.__piSessionPathCache;
    const reverse = scope.__piPathToSessionIdCache;
    if (isMap(pathCache)) {
      const previous = pathCache.get(sessionId);
      if (previous && isMap(reverse) && reverse.get(sessionPathKey(previous)) === sessionId) {
        reverse.delete(sessionPathKey(previous));
      }
      pathCache.set(sessionId, normalizedNew);
    }
    if (isMap(reverse)) {
      if (oldPath && reverse.get(sessionPathKey(oldPath)) === sessionId) {
        reverse.delete(sessionPathKey(oldPath));
      }
      reverse.set(sessionPathKey(normalizedNew), sessionId);
    }
    if (oldPath) invalidateManagerCache(oldPath);
    invalidateManagerCache(normalizedNew);
  }

  function invalidateWorkspace() {
    const hasGeneration = typeof scope.__piSessionListGeneration === "number";
    const hasProjectCache = isMap(scope.__piProjectCache) || isMap(scope.__piProjectRefresh);
    const hasPathCache = isMap(scope.__piSessionPathCache)
      || isMap(scope.__piPathToSessionIdCache)
      || isMap(scope.__piSmCache);
    if (hasGeneration) scope.__piSessionListGeneration += 1;
    else if ("__piSessionListGeneration" in scope || hasPathCache || hasProjectCache) scope.__piSessionListGeneration = 1;

    if (isMap(scope.__piProjectCache)) scope.__piProjectCache.clear();
    if (isMap(scope.__piProjectRefresh)) scope.__piProjectRefresh.clear();
    if ("__piProjectCacheGeneration" in scope || hasProjectCache) {
      scope.__piProjectCacheGeneration = (scope.__piProjectCacheGeneration ?? 0) + 1;
    }
    if (isMap(scope.__piSmCache)) scope.__piSmCache.clear();
    return { invalidatedList: hasGeneration || hasPathCache || hasProjectCache, invalidatedProjects: hasProjectCache };
  }

  function available() {
    return isMap(scope.__piSessions)
      || isMap(scope.__piSmCache)
      || isMap(scope.__piSessionPathCache)
      || isMap(scope.__piPathToSessionIdCache)
      || isMap(scope.__piProjectCache)
      || typeof scope.__piSessionListGeneration === "number";
  }

  function agentDir(sessions = []) {
    return resolveAgentDir(env, sessions);
  }

  return {
    available,
    agentDir,
    getWrapper,
    isRunningOrStarting,
    isCwdStarting,
    hasLiveWrapper,
    closeWrapper,
    invalidateManagerCache,
    updateSessionPath,
    invalidateWorkspace,
  };
}
