import { homedir } from "node:os";
import path from "node:path";

/** 与 pi-web lib/project-identity.ts 一致的 projectKey 计算。 */
export function projectIdentityKey(projectRoot, platform = process.platform) {
  if (!projectRoot) return projectRoot;
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const normalized = pathApi.normalize(projectRoot);
  const rootLength = pathApi.parse(normalized).root.length;
  let end = normalized.length;
  while (end > rootLength && normalized[end - 1] === pathApi.sep) end -= 1;
  const withoutTrailingSeparators = normalized.slice(0, end);
  return platform === "win32" ? withoutTrailingSeparators.toLowerCase() : withoutTrailingSeparators;
}

/** 与 pi-web lib/session-path.ts 一致（Windows 大小写/分隔符不敏感）。 */
export function sessionPathKey(filePath, platform = process.platform) {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const normalized = pathApi.normalize(filePath);
  return platform === "win32" ? normalized.toLowerCase() : normalized;
}

function normalizeForComparison(filePath, platform) {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const normalized = pathApi.normalize(platform === "win32" ? path.win32.normalize(filePath) : filePath);
  const rootLength = pathApi.parse(normalized).root.length;
  let end = normalized.length;
  while (end > rootLength && normalized[end - 1] === pathApi.sep) end -= 1;
  return normalized.slice(0, end);
}

/** 与 pi-web lib/paths.ts samePath 一致的词法比较。 */
export function samePath(a, b, platform = process.platform) {
  if (a === b) return true;
  if (!a || !b) return false;
  const normalizedA = normalizeForComparison(a, platform);
  const normalizedB = normalizeForComparison(b, platform);
  if (platform === "win32") return normalizedA.toLowerCase() === normalizedB.toLowerCase();
  return normalizedA === normalizedB;
}

export function isWithinRoot(root, candidate, platform = process.platform) {
  if (samePath(root, candidate, platform)) return true;
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const rel = pathApi.relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${pathApi.sep}`) && !pathApi.isAbsolute(rel);
}

/** 项目批量映射：源根→target；源根之下→target+相对路径；其余（worktree 等）→null。 */
export function mapProjectCwd(oldCwd, sourceRoot, targetCwd, platform = process.platform) {
  if (!oldCwd) return null;
  if (samePath(oldCwd, sourceRoot, platform)) return targetCwd;
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const rel = pathApi.relative(sourceRoot, oldCwd);
  if (!rel || rel === ".." || rel.startsWith(`..${pathApi.sep}`) || pathApi.isAbsolute(rel)) return null;
  return pathApi.join(targetCwd, rel);
}

/** pi getDefaultSessionDirPath 的编码段：`--<cwd 去掉首分隔符，/ \ : 换 ->--`。 */
export function sessionDirSegment(cwd, platform = process.platform) {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const resolvedCwd = pathApi.resolve(cwd);
  return `--${resolvedCwd.replace(/^[/\\]/, "").replace(/[/\\:]/g, "-")}--`;
}

/** 目标 cwd 对应的默认session目录（与 SessionManager.create(newCwd).getSessionDir() 等价）。 */
export function sessionDirForCwd(cwd, agentDir, platform = process.platform) {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  return pathApi.join(pathApi.resolve(agentDir), "sessions", sessionDirSegment(cwd, platform));
}

/** 从会话路径反推 agentDir（`<agentDir>/sessions/<encoded>/<file>.jsonl`）。 */
export function inferAgentDirFromSessionPath(sessionPath) {
  if (!sessionPath) return null;
  const normalized = path.normalize(sessionPath);
  const sessionsMarker = `${path.sep}sessions${path.sep}`;
  const index = normalized.lastIndexOf(sessionsMarker);
  return index > 0 ? normalized.slice(0, index) : null;
}

export function resolveAgentDir(env = process.env, sessions = []) {
  const configured = env.PI_CODING_AGENT_DIR;
  if (typeof configured === "string" && configured.trim() !== "") return path.resolve(configured.trim());
  for (const session of sessions) {
    const inferred = inferAgentDirFromSessionPath(session?.path);
    if (inferred) return inferred;
  }
  return path.join(homedir(), ".pi", "agent");
}
