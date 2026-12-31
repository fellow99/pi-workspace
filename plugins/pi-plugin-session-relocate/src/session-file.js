import { randomUUID } from "node:crypto";
import { chmodSync, existsSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { sessionPathKey } from "./paths.js";

export const RELOCATE_NOTE_TYPE = "pi-web:project-relocated";
export const SUBAGENT_META_TYPE = "pi-web:subagent";

function parseHeaderLine(line) {
  try {
    const parsed = JSON.parse(line.replace(/\r$/, ""));
    return parsed && parsed.type === "session" ? parsed : null;
  } catch {
    return null;
  }
}

function splitLines(text) {
  const rawLines = text.split("\n");
  const hadTrailingNewline = rawLines.at(-1) === "";
  const lines = hadTrailingNewline ? rawLines.slice(0, -1) : rawLines;
  const hasCr = lines.some((line) => line.endsWith("\r"));
  return { lines, hadTrailingNewline, cr: hasCr ? "\r" : "" };
}

export function noteContent(oldCwd, newCwd) {
  return [
    "[Pi Web] This session was moved from working directory:",
    oldCwd,
    "to:",
    newCwd,
    "Messages, tool calls and tool results before this note were produced in the old directory; paths they mention refer to that location unless stated otherwise. From this point on, the working directory is the new directory. Do not assume the old path exists.",
  ].join("\n");
}

/**
 * 仅改写第一行 header 的 cwd；其余历史行逐字节保留。
 * includeNote=true 时追加一条隐藏 custom_message（display:false）。
 */
export function buildRelocatedContent(original, oldCwd, newCwd, includeNote, options = {}) {
  const { lines, hadTrailingNewline, cr } = splitLines(original);
  if (lines.length === 0) throw new Error("The session file is empty");
  const header = parseHeaderLine(lines[0]);
  if (!header || typeof header.id !== "string") throw new Error("The session file has no session header");

  const ids = new Set();
  let leafId = null;
  for (let index = 1; index < lines.length; index += 1) {
    try {
      const entry = JSON.parse(lines[index].replace(/\r$/, ""));
      if (typeof entry.id === "string" && entry.id) {
        ids.add(entry.id);
        leafId = entry.id;
      }
    } catch {
      // 畸形行原样保留，且不参与 leaf 判定。
    }
  }

  const headerLine = JSON.stringify({ ...header, cwd: newCwd }) + (lines[0].endsWith("\r") ? "\r" : "");
  lines[0] = headerLine;
  if (includeNote) {
    const generateId = typeof options.uuid === "function" ? options.uuid : () => randomUUID();
    const now = typeof options.now === "function" ? options.now() : new Date().toISOString();
    let entryId = generateId();
    while (ids.has(entryId)) entryId = generateId();
    const entry = {
      type: "custom_message",
      customType: RELOCATE_NOTE_TYPE,
      content: noteContent(oldCwd, newCwd),
      display: false,
      id: entryId,
      parentId: leafId,
      timestamp: now,
    };
    lines.push(JSON.stringify(entry) + cr);
  }
  return lines.join("\n") + (hadTrailingNewline || includeNote ? "\n" : "");
}

/** 判断内容末尾是否带有一条本插件的隐藏迁移说明。 */
export function relocatedContentHasNote(content) {
  try {
    const { lines } = splitLines(content);
    if (lines.length < 2) return false;
    const last = JSON.parse(lines[lines.length - 1].replace(/\r$/, ""));
    return last !== null
      && typeof last === "object"
      && last.type === "custom_message"
      && last.customType === RELOCATE_NOTE_TYPE
      && last.display === false;
  } catch {
    return false;
  }
}

/**
 * 判断已存在的目标文件是否是“上次执行写到一半留下的半成品”：
 * 内容等于仅改 header cwd 的结果，或在其后带有一条本插件的隐藏迁移说明。
 * 这种目标允许重试时幂等完成（删旧源），不算 target-conflict。
 */
export function isRelocatedContentCompatible(existingContent, sourceContent, oldCwd, newCwd) {
  try {
    const sourceSplit = splitLines(sourceContent);
    const existingSplit = splitLines(existingContent);
    if (sourceSplit.lines.length === 0 || existingSplit.lines.length === 0) return false;
    const sourceHeader = parseHeaderLine(sourceSplit.lines[0]);
    const existingHeader = parseHeaderLine(existingSplit.lines[0]);
    if (!sourceHeader || !existingHeader) return false;
    if (sourceHeader.id !== existingHeader.id) return false;
    if (existingHeader.cwd !== newCwd) return false;
    const sourceHeaderNoCwd = { ...sourceHeader };
    const existingHeaderNoCwd = { ...existingHeader };
    delete sourceHeaderNoCwd.cwd;
    delete existingHeaderNoCwd.cwd;
    if (!isDeepStrictEqual(sourceHeaderNoCwd, existingHeaderNoCwd)) return false;

    const sourceBody = sourceSplit.lines.slice(1);
    const existingBody = existingSplit.lines.slice(1);
    if (existingBody.length !== sourceBody.length && existingBody.length !== sourceBody.length + 1) return false;
    for (let index = 0; index < sourceBody.length; index += 1) {
      if (existingBody[index] !== sourceBody[index]) return false;
    }
    if (existingBody.length === sourceBody.length) return true;
    const extra = JSON.parse(existingBody[sourceBody.length].replace(/\r$/, ""));
    return extra !== null
      && typeof extra === "object"
      && extra.type === "custom_message"
      && extra.customType === RELOCATE_NOTE_TYPE
      && extra.display === false
      && typeof extra.content === "string"
      && extra.content.includes(oldCwd)
      && extra.content.includes(newCwd);
  } catch {
    return false;
  }
}

/**
 * 同步改写引用：header.parentSession 与 subagent metadata 的 data.parentSessionPath。
 * pathMap: Map<sessionPathKey(oldPath), newPath>
 */
export function rewriteReferencesInContent(content, pathMap) {
  const { lines, hadTrailingNewline } = splitLines(content);
  if (lines.length === 0) return { content, changed: false };
  let changed = false;
  const header = parseHeaderLine(lines[0]);
  if (header && typeof header.parentSession === "string") {
    const replacement = pathMap.get(sessionPathKey(header.parentSession));
    if (replacement && replacement !== header.parentSession) {
      lines[0] = JSON.stringify({ ...header, parentSession: replacement }) + (lines[0].endsWith("\r") ? "\r" : "");
      changed = true;
    }
  }
  for (let index = 1; index < lines.length; index += 1) {
    let entry;
    try {
      entry = JSON.parse(lines[index].replace(/\r$/, ""));
    } catch {
      continue;
    }
    if (
      entry === null
      || typeof entry !== "object"
      || entry.type !== "custom"
      || entry.customType !== SUBAGENT_META_TYPE
      || entry.data === null
      || typeof entry.data !== "object"
      || Array.isArray(entry.data)
    ) continue;
    if (typeof entry.data.parentSessionPath !== "string") continue;
    const replacement = pathMap.get(sessionPathKey(entry.data.parentSessionPath));
    if (!replacement || replacement === entry.data.parentSessionPath) continue;
    entry.data = { ...entry.data, parentSessionPath: replacement };
    lines[index] = JSON.stringify(entry) + (lines[index].endsWith("\r") ? "\r" : "");
    changed = true;
  }
  if (!changed) return { content, changed: false };
  return { content: lines.join("\n") + (hadTrailingNewline ? "\n" : ""), changed: true };
}

function writeFileAtomicSync(targetPath, contents, mode, exactMode, noClobber) {
  const dir = dirname(targetPath);
  const tempPath = join(dir, `.${basename(targetPath)}-${randomUUID()}.tmp`);
  let operationFailed = false;
  try {
    writeFileSync(tempPath, contents, {
      encoding: "utf8",
      flag: "wx",
      mode: exactMode ? 0o600 : mode,
      flush: true,
    });
    if (exactMode) chmodSync(tempPath, mode);
    if (noClobber && existsSync(targetPath)) {
      const error = new Error(`Target already exists: ${targetPath}`);
      error.code = "EEXIST";
      throw error;
    }
    renameSync(tempPath, targetPath);
  } catch (error) {
    operationFailed = true;
    throw error;
  } finally {
    try {
      unlinkSync(tempPath);
    } catch (error) {
      const code = error && typeof error === "object" ? error.code : undefined;
      if (code !== "ENOENT" && !operationFailed) throw error;
    }
  }
}

/**
 * 替换会话文件并保留原权限（新文件默认 0644 through umask，可传 options.mode 精确保留源权限），
 * 符号链接保留链接；options.noClobber 在目标已存在时拒绝覆盖。
 */
export function writeSessionFileAtomicSync(filePath, contents, options = {}) {
  let target = filePath;
  try {
    target = realpathSync(filePath);
  } catch {
    // 新文件：保持目标路径本身。
  }
  const existing = statSync(target, { throwIfNoEntry: false });
  if (!existing) {
    if (typeof options.mode === "number") {
      writeFileAtomicSync(target, contents, options.mode, true, options.noClobber === true);
    } else {
      writeFileAtomicSync(target, contents, 0o644, false, options.noClobber === true);
    }
    return;
  }
  writeFileAtomicSync(target, contents, existing.mode & 0o777, true, options.noClobber === true);
}
