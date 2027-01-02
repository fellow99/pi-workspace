// Pi Desktop 插件 · 工作目录迁移及会话迁移 —— 面板 UI（自包含单文件，sandbox iframe 内运行）
// 仅通过 ctx.invoke / ctx.on / ctx.theme / ctx.locale / ctx.close 与宿主交互。

const MESSAGES = {
  en: {
    title: "Session Relocate",
    subtitle: "Move sessions or a project's sessions to another folder. Session ids and history stay intact.",
    modeSession: "Single session",
    modeProject: "Project batch",
    source: "Source",
    project: "Project",
    session: "Session",
    target: "Target folder",
    targetPlaceholder: "Absolute path of an existing folder",
    browse: "Browse…",
    preview: "Preview",
    previewing: "Previewing…",
    confirm: "Move selected ({count})",
    confirming: "Moving…",
    cancel: "Cancel",
    selectAll: "Select all migratable",
    noteLabel: "Append a hidden relocation note",
    noteHint: "Default off. When on, a hidden custom message tells the model the working directory changed.",
    resultTitle: "Migration complete",
    movedCount: "Moved {count} session(s).",
    warnings: "Warnings",
    hintReload: "The sidebar refreshes within a few seconds. If the current session was moved, reselect it or refresh the page to reopen it with the new working directory.",
    previewTitle: "Preview",
    sourceRoot: "Source folder",
    targetCwd: "Target folder",
    families: "Sessions to move",
    membersCount: "+{count} subagent/side member(s)",
    unmappedTarget: "cannot determine automatically",
    loading: "Loading sessions…",
    refreshing: "Refresh",
    noSessions: "No root sessions in this project.",
    noProjects: "No sessions found.",
    noSessionSelected: "Select a session.",
    noProjectSelected: "Select a project.",
    targetRequired: "Choose a target folder first.",
    previewError: "Preview failed",
    moveError: "Migration failed",
    unsavedMark: " [unsaved]",
    unknownProject: "(unknown project)",
    externalRef: "Referencing sessions",
    externalRefRunning: "running",
    externalRefUpdate: "parent reference will be updated",
    failedItems: "Failed sessions",
    planChanged: "The sessions changed; review the refreshed list and try again.",
    blockers: {
      running: "running",
      unsaved: "not saved to disk",
      "target-missing": "target folder missing",
      "target-conflict": "target file exists",
      "outside-project": "outside project root (move it individually)",
      "target-overlap": "target overlaps source",
      "referencing-running": "a referencing session is running",
      "not-root": "not a root session",
      "same-cwd": "already in target",
      "source-missing": "source file missing",
    },
    errors: {
      "cwd-invalid": "The target folder is invalid or does not exist.",
      "not_found": "Session not found.",
      "project-not-found": "Project not found.",
      "family-member": "Move the session’s root session instead.",
      "plan-changed": "The plan changed; review the refreshed list.",
      "target-overlap": "The target folder overlaps this project.",
      "runtime-unavailable": "This plugin must run in-process with pi-web to close idle sessions safely.",
      "invalid-request": "Invalid request.",
      "conflict": "A session file changed while moving.",
      "failed": "Migration failed.",
    },
  },
  "zh-CN": {
    title: "会话迁移",
    subtitle: "把会话或项目内的会话迁移到另一个目录；session id 与历史保持完整。",
    modeSession: "单个会话",
    modeProject: "项目批量",
    source: "来源",
    project: "项目",
    session: "会话",
    target: "目标目录",
    targetPlaceholder: "已存在目录的绝对路径",
    browse: "浏览…",
    preview: "预演",
    previewing: "正在预演…",
    confirm: "迁移选中项（{count}）",
    confirming: "正在迁移…",
    cancel: "取消",
    selectAll: "全选可迁移项",
    noteLabel: "追加隐藏的迁移说明",
    noteHint: "默认不勾选。勾选后给每个被迁移会话追加一条隐藏说明，告知模型工作目录已变化。",
    resultTitle: "迁移完成",
    movedCount: "已迁移 {count} 个会话。",
    warnings: "警告",
    hintReload: "侧栏会在数秒内自动刷新。若当前打开的会话被迁移，请重新选择它或刷新页面，以新工作目录重新打开。",
    previewTitle: "预演",
    sourceRoot: "源目录",
    targetCwd: "目标目录",
    families: "待迁移会话",
    membersCount: "另含 {count} 个子代理/侧聊成员",
    unmappedTarget: "无法自动确定",
    loading: "正在加载会话…",
    refreshing: "刷新",
    noSessions: "该项目下没有根会话。",
    noProjects: "没有找到会话。",
    noSessionSelected: "请选择一个会话。",
    noProjectSelected: "请选择一个项目。",
    targetRequired: "请先选择目标目录。",
    previewError: "预演失败",
    moveError: "迁移失败",
    unsavedMark: " [未保存]",
    unknownProject: "（未知项目）",
    externalRef: "引用它的会话",
    externalRefRunning: "运行中",
    externalRefUpdate: "将同步更新父引用",
    failedItems: "失败项",
    planChanged: "会话状态已变化，请查看刷新后的清单后重试。",
    blockers: {
      running: "运行中",
      unsaved: "未落盘保存",
      "target-missing": "目标目录不存在",
      "target-conflict": "目标文件已存在",
      "outside-project": "不在项目根下（请用单个会话迁移）",
      "target-overlap": "目标与源目录重叠",
      "referencing-running": "引用它的会话正在运行",
      "not-root": "不是根会话",
      "same-cwd": "已在目标目录",
      "source-missing": "源文件丢失",
    },
    errors: {
      "cwd-invalid": "目标目录无效或不存在。",
      "not_found": "会话不存在。",
      "project-not-found": "项目不存在。",
      "family-member": "请迁移该会话的根会话。",
      "plan-changed": "迁移计划已变化，请查看刷新后的清单。",
      "target-overlap": "目标目录与本项目路径重叠。",
      "runtime-unavailable": "插件需与 pi-web 同进程运行，才能安全关闭空闲会话。",
      "invalid-request": "请求参数无效。",
      "conflict": "迁移过程中会话文件发生变化。",
      "failed": "迁移失败。",
    },
  },
  "zh-TW": {
    title: "工作階段遷移",
    subtitle: "把工作階段或專案內的工作階段遷移到另一個目錄；session id 與歷史保持完整。",
    modeSession: "單一工作階段",
    modeProject: "專案批次",
    source: "來源",
    project: "專案",
    session: "工作階段",
    target: "目標目錄",
    targetPlaceholder: "已存在目錄的絕對路徑",
    browse: "瀏覽…",
    preview: "預演",
    previewing: "正在預演…",
    confirm: "遷移選取項目（{count}）",
    confirming: "正在遷移…",
    cancel: "取消",
    selectAll: "全選可遷移項目",
    noteLabel: "附加隱藏的遷移說明",
    noteHint: "預設不勾選。勾選後為每個被遷移工作階段附加一條隱藏說明，告知模型工作目錄已改變。",
    resultTitle: "遷移完成",
    movedCount: "已遷移 {count} 個工作階段。",
    warnings: "警告",
    hintReload: "側欄會在數秒內自動重新整理。若目前開啟的工作階段被遷移，請重新選取或重新整理頁面。",
    previewTitle: "預演",
    sourceRoot: "來源目錄",
    targetCwd: "目標目錄",
    families: "待遷移工作階段",
    membersCount: "另含 {count} 個子代理／側聊成員",
    unmappedTarget: "無法自動確定",
    loading: "正在載入工作階段…",
    refreshing: "重新整理",
    noSessions: "此專案下沒有根工作階段。",
    noProjects: "找不到工作階段。",
    noSessionSelected: "請選取一個工作階段。",
    noProjectSelected: "請選取一個專案。",
    targetRequired: "請先選取目標目錄。",
    previewError: "預演失敗",
    moveError: "遷移失敗",
    unsavedMark: " [未儲存]",
    unknownProject: "（未知專案）",
    externalRef: "參照它的工作階段",
    externalRefRunning: "執行中",
    externalRefUpdate: "將同步更新父參照",
    failedItems: "失敗項目",
    planChanged: "工作階段狀態已變化，請查看重新整理後的清單後重試。",
    blockers: {
      running: "執行中",
      unsaved: "未落盤儲存",
      "target-missing": "目標目錄不存在",
      "target-conflict": "目標檔案已存在",
      "outside-project": "不在專案根目錄下（請用單一工作階段遷移）",
      "target-overlap": "目標與來源目錄重疊",
      "referencing-running": "參照它的工作階段正在執行",
      "not-root": "不是根工作階段",
      "same-cwd": "已在目標目錄",
      "source-missing": "來源檔案遺失",
    },
    errors: {
      "cwd-invalid": "目標目錄無效或不存在。",
      "not_found": "工作階段不存在。",
      "project-not-found": "專案不存在。",
      "family-member": "請遷移該工作階段的根工作階段。",
      "plan-changed": "遷移計畫已變化，請查看重新整理後的清單。",
      "target-overlap": "目標目錄與本專案路徑重疊。",
      "runtime-unavailable": "外掛需與 pi-web 同程序執行，才能安全關閉閒置工作階段。",
      "invalid-request": "請求參數無效。",
      "conflict": "遷移過程中工作階段檔案發生變化。",
      "failed": "遷移失敗。",
    },
  },
  ko: {
    title: "세션 이동",
    subtitle: "세션 또는 프로젝트의 세션을 다른 폴더로 이동합니다. 세션 id와 기록은 유지됩니다.",
    modeSession: "단일 세션",
    modeProject: "프로젝트 일괄",
    source: "원본",
    project: "프로젝트",
    session: "세션",
    target: "대상 폴더",
    targetPlaceholder: "존재하는 폴더의 절대 경로",
    browse: "찾아보기…",
    preview: "미리보기",
    previewing: "미리보기 중…",
    confirm: "선택 항목 이동 ({count})",
    confirming: "이동 중…",
    cancel: "취소",
    selectAll: "이동 가능 항목 전체 선택",
    noteLabel: "숨겨진 이동 안내 추가",
    noteHint: "기본값은 꺼짐. 켜면 모델에게 작업 디렉터리가 바뀌었음을 알리는 숨겨진 메시지를 추가합니다.",
    resultTitle: "이동 완료",
    movedCount: "{count}개 세션을 이동했습니다.",
    warnings: "경고",
    hintReload: "사이드바는 몇 초 안에 새로고침됩니다. 현재 세션이 이동되었다면 다시 선택하거나 페이지를 새로고침하세요.",
    previewTitle: "미리보기",
    sourceRoot: "원본 폴더",
    targetCwd: "대상 폴더",
    families: "이동할 세션",
    membersCount: "하위 에이전트/사이드 멤버 {count}개 포함",
    unmappedTarget: "자동으로 결정할 수 없음",
    loading: "세션 불러오는 중…",
    refreshing: "새로고침",
    noSessions: "이 프로젝트에 루트 세션이 없습니다.",
    noProjects: "세션을 찾을 수 없습니다.",
    noSessionSelected: "세션을 선택하세요.",
    noProjectSelected: "프로젝트를 선택하세요.",
    targetRequired: "먼저 대상 폴더를 선택하세요.",
    previewError: "미리보기 실패",
    moveError: "이동 실패",
    unsavedMark: " [미저장]",
    unknownProject: "(알 수 없는 프로젝트)",
    externalRef: "참조하는 세션",
    externalRefRunning: "실행 중",
    externalRefUpdate: "상위 참조 업데이트 예정",
    failedItems: "실패 항목",
    planChanged: "세션 상태가 변경되었습니다. 새 목록을 확인한 뒤 다시 시도하세요.",
    blockers: {
      running: "실행 중",
      unsaved: "디스크에 저장되지 않음",
      "target-missing": "대상 폴더 없음",
      "target-conflict": "대상 파일이 이미 있음",
      "outside-project": "프로젝트 루트 밖(개별 이동 사용)",
      "target-overlap": "대상이 원본과 겹침",
      "referencing-running": "참조 세션이 실행 중",
      "not-root": "루트 세션이 아님",
      "same-cwd": "이미 대상 폴더에 있음",
      "source-missing": "원본 파일 없음",
    },
    errors: {
      "cwd-invalid": "대상 폴더가 유효하지 않거나 존재하지 않습니다.",
      "not_found": "세션을 찾을 수 없습니다.",
      "project-not-found": "프로젝트를 찾을 수 없습니다.",
      "family-member": "해당 세션의 루트 세션을 이동하세요.",
      "plan-changed": "계획이 변경되었습니다. 새 목록을 확인하세요.",
      "target-overlap": "대상 폴더가 이 프로젝트와 겹칩니다.",
      "runtime-unavailable": "유휴 세션을 안전하게 닫으려면 플러그인이 pi-web과 같은 프로세스에서 실행되어야 합니다.",
      "invalid-request": "잘못된 요청입니다.",
      "conflict": "이동 중 세션 파일이 변경되었습니다.",
      "failed": "이동하지 못했습니다.",
    },
  },
};

function pickLocale(raw) {
  const value = typeof raw === "string" ? raw.toLowerCase() : "";
  if (value.startsWith("zh-tw") || value.startsWith("zh-hk") || value.startsWith("zh-hant")) return "zh-TW";
  if (value.startsWith("zh")) return "zh-CN";
  if (value.startsWith("ko")) return "ko";
  return "en";
}

function format(template, params) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));
}

function el(tag, options, children) {
  const node = document.createElement(tag);
  const opts = options || {};
  if (opts.className) node.className = opts.className;
  if (opts.role) node.setAttribute("role", String(opts.role));
  if (opts.text !== undefined) node.textContent = String(opts.text);
  if (opts.type) node.type = opts.type;
  if (opts.title !== undefined) node.title = opts.title;
  if (opts.ariaLabel !== undefined) node.setAttribute("aria-label", opts.ariaLabel);
  if (opts.style && typeof opts.style === "object") {
    for (const [key, value] of Object.entries(opts.style)) {
      if (key.startsWith("--")) node.style.setProperty(key, value);
      else node.style[key] = value;
    }
  }
  if (opts.attrs && typeof opts.attrs === "object") {
    for (const [key, value] of Object.entries(opts.attrs)) node.setAttribute(key, value);
  }
  if (opts.on && typeof opts.on === "object") {
    for (const [event, handler] of Object.entries(opts.on)) node.addEventListener(event, handler);
  }
  if (children !== undefined && children !== null) {
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      node.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
  }
  return node;
}

function hiddenRelation(relation) {
  return relation && (relation.kind === "subagent" || relation.kind === "side");
}

function sessionTitle(session) {
  return session.name || session.firstMessage || session.id;
}

function summarizeError(t, failure, fallbackKey) {
  if (!failure) return t(fallbackKey);
  const code = typeof failure.code === "string" ? failure.code : "";
  const localized = code && t(`errors.${code}`) && t(`errors.${code}`) !== `errors.${code}` ? t(`errors.${code}`) : "";
  const detail = typeof failure.error === "string" && failure.error.length > 0 ? failure.error : "";
  if (localized && detail && detail !== localized) return `${localized} (${detail})`;
  if (localized) return localized;
  return detail || t(fallbackKey);
}

const STYLE = `
  :root { color-scheme: normal; }
  html, body { margin: 0; padding: 0; background: var(--bg, #171717); color: var(--text, #ddd); }
  * { box-sizing: border-box; }
  .sr-root {
    width: 100%;
    max-width: 520px;
    margin: 0 auto;
    padding: 16px clamp(6px, 3vw, 24px) 32px;
    display: flex;
    flex-direction: column;
    color: var(--text, #ddd);
    font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 12px;
    line-height: 1.5;
  }
  .sr-header { display: flex; flex-direction: column; gap: 5px; }
  .sr-title { margin: 0; color: var(--text, #ddd); font-size: 15px; font-weight: 650; line-height: 1.35; }
  .sr-subtitle { color: var(--text-dim, #888); font-size: 11px; line-height: 1.5; }
  .sr-section { margin-top: 28px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .sr-section:empty, .sr-status:empty { display: none; }
  .sr-section-title { margin: 0; color: var(--text-dim, #888); font-size: 11px; font-weight: 600; line-height: 1.35; text-transform: uppercase; }
  .sr-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .sr-field-label { color: var(--text-muted, #999); font-size: 11px; font-weight: 500; line-height: 1.35; }
  .sr-input, .sr-select {
    width: 100%;
    min-width: 0;
    height: 36px;
    padding: 0 11px;
    border: 1px solid var(--border, #444);
    border-radius: 6px;
    outline: none;
    background: var(--bg-panel, #222);
    color: var(--text, #ddd);
    font-family: inherit;
    font-size: 12px;
  }
  .sr-select { appearance: none; padding-right: 30px;
    background-image:
      linear-gradient(45deg, transparent 40%, var(--text-dim, #888) 40%, var(--text-dim, #888) 60%, transparent 60%),
      linear-gradient(-45deg, transparent 40%, var(--text-dim, #888) 40%, var(--text-dim, #888) 60%, transparent 60%);
    background-size: 5px 5px;
    background-position: right 15px center, right 10px center;
    background-repeat: no-repeat;
  }
  .sr-input:focus, .sr-select:focus { border-color: var(--accent, #7aa2f7); outline: 2px solid var(--accent, #7aa2f7); outline-offset: -1px; }
  .sr-mono { font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); }
  .sr-row { display: flex; gap: 8px; align-items: center; min-width: 0; }
  .sr-row > .sr-input { flex: 1; }
  .sr-segmented {
    display: inline-flex;
    align-self: flex-start;
    margin-top: 22px;
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--border, #444);
    border-radius: 6px;
    background: var(--bg-panel, #222);
  }
  .sr-segment {
    height: 28px;
    padding: 0 12px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--text-muted, #999);
    cursor: pointer;
    font-family: inherit;
    font-size: 12px;
  }
  .sr-segment:hover { color: var(--text, #ddd); background: var(--bg-hover, #2a2a2a); }
  .sr-segment.is-active { background: var(--bg-selected, var(--bg-hover, #333)); color: var(--text, #ddd); font-weight: 600; }
  .sr-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 32px;
    padding: 0 14px;
    border: 1px solid var(--border, #444);
    border-radius: 5px;
    background: transparent;
    color: var(--text-muted, #999);
    cursor: pointer;
    font-family: inherit;
    font-size: 12px;
    line-height: 1;
    white-space: nowrap;
  }
  .sr-button:hover:not(:disabled) { border-color: var(--border, #444); background: var(--bg-hover, #2a2a2a); color: var(--text, #ddd); }
  .sr-button:focus-visible { outline: 2px solid var(--accent, #7aa2f7); outline-offset: 2px; }
  .sr-button:disabled { cursor: default; opacity: 0.5; }
  .sr-button-primary { border-color: var(--accent, #7aa2f7); background: var(--accent, #7aa2f7); color: #fff; font-weight: 600; }
  .sr-button-primary:hover:not(:disabled) { border-color: var(--accent, #7aa2f7); background: var(--accent, #7aa2f7); color: #fff; filter: brightness(1.08); }
  .sr-actions { margin-top: 16px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .sr-actions-end { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .sr-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border: 1px solid var(--border, #444);
    border-radius: 8px;
    background: var(--bg-panel, #222);
    min-width: 0;
  }
  .sr-card-title { color: var(--text, #ddd); font-size: 13px; font-weight: 650; line-height: 1.35; }
  .sr-grid { display: grid; grid-template-columns: minmax(96px, 130px) minmax(0, 1fr); gap: 9px 14px; font-size: 12px; line-height: 1.45; }
  .sr-grid-label { color: var(--text-dim, #888); }
  .sr-grid-value { min-width: 0; overflow-wrap: anywhere; }
  .sr-row-between { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .sr-list { display: flex; flex-direction: column; gap: 8px; }
  .sr-plan-row {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 9px 10px;
    border: 1px solid var(--border, #444);
    border-radius: 6px;
    background: var(--bg, #171717);
    cursor: pointer;
  }
  .sr-plan-row.is-disabled { opacity: 0.65; cursor: default; }
  .sr-plan-row input[type="checkbox"], .sr-check input[type="checkbox"] { margin: 2px 0 0; flex-shrink: 0; accent-color: var(--accent, #7aa2f7); }
  .sr-plan-text { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
  .sr-plan-title-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .sr-plan-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .sr-plan-status { color: var(--text-dim, #888); font-size: 10px; margin-left: auto; flex-shrink: 0; text-align: right; }
  .sr-plan-path { font-size: 11px; color: var(--text-muted, #999); overflow-wrap: anywhere; }
  .sr-hint { color: var(--text-dim, #888); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
  .sr-hint.is-danger { color: var(--danger, #e06c75); }
  .sr-check { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; cursor: pointer; }
  .sr-check.is-disabled { cursor: default; }
  .sr-check-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .sr-check-title { color: var(--text, #ddd); }
  .sr-alert { color: var(--danger, #e06c75); font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
  .sr-muted { color: var(--text-dim, #888); font-size: 12px; }
  .sr-result-card.is-error { border-color: rgba(239, 68, 68, 0.45); }
  .sr-result-card.is-success { border-color: var(--success, #4caf50); }
  .sr-result-title { font-size: 13px; font-weight: 650; }
  .sr-result-title.is-success { color: var(--success, #4caf50); }
  .sr-result-title.is-error { color: var(--danger, #e06c75); }
  .sr-result-heading { font-size: 11px; font-weight: 600; color: var(--danger, #e06c75); }
  .sr-result-heading.is-warning { color: var(--warning, #e5c07b); }
  .sr-result-list { margin: 0; padding-left: 18px; font-size: 11px; color: var(--text-muted, #999); overflow-wrap: anywhere; }
  .sr-status { margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
`;

export default function mount(element, ctx) {
  const locale = pickLocale(ctx.locale);
  const dictionary = MESSAGES[locale] || MESSAGES.en;
  const t = (key, params) => {
    const parts = key.split(".");
    let value = dictionary;
    for (const part of parts) value = value && typeof value === "object" ? value[part] : undefined;
    if (value === undefined) {
      let fallback = MESSAGES.en;
      for (const part of parts) fallback = fallback && typeof fallback === "object" ? fallback[part] : undefined;
      value = fallback !== undefined ? fallback : key;
    }
    return typeof value === "string" ? format(value, params) : key;
  };

  const state = {
    mode: "session",
    sessions: [],
    runningSessionIds: new Set(),
    loadingCatalogue: true,
    catalogueError: null,
    selectedProjectKey: "",
    selectedSessionId: "",
    targetPath: "",
    busy: false,
    previewing: false,
    executing: false,
    picking: false,
    plan: null,
    previewSelector: null,
    previewTarget: null,
    previewError: null,
    selectedRootIds: new Set(),
    includeNote: false,
    result: null,
    actionError: null,
    failed: [],
  };

  const root = el("div", { className: "sr-root" }, [el("style", { text: STYLE })]);
  const header = el("div", { className: "sr-header" }, [
    el("h2", { className: "sr-title", text: t("title") }),
    el("div", { className: "sr-subtitle", text: t("subtitle") }),
  ]);

  const modeBar = el("div", { className: "sr-segmented" });
  const modeSessionButton = el("button", { type: "button", on: { click: () => setMode("session") } });
  const modeProjectButton = el("button", { type: "button", on: { click: () => setMode("project") } });
  modeBar.append(modeSessionButton, modeProjectButton);

  const sourceHost = el("div", { className: "sr-section" });
  const targetInput = el("input", {
    type: "text",
    className: "sr-input sr-mono",
    attrs: { placeholder: t("targetPlaceholder"), spellcheck: "false" },
    on: {
      input: () => {
        state.targetPath = targetInput.value;
        invalidatePreview();
        updateControls();
      },
    },
  });
  const browseButton = el("button", { type: "button", className: "sr-button", text: t("browse"), on: { click: () => void pickDirectory() } });
  const targetRow = el("div", { className: "sr-row" }, [targetInput, browseButton]);
  const targetBlock = el("div", { className: "sr-section" }, [
    el("div", { className: "sr-section-title", text: t("target") }),
    targetRow,
  ]);

  const previewButton = el("button", {
    type: "button",
    className: "sr-button sr-button-primary",
    on: { click: () => void handlePreview() },
  });
  const controlsRow = el("div", { className: "sr-actions" }, [previewButton]);

  const statusHost = el("div", { className: "sr-status" });
  const previewHost = el("div", { className: "sr-section" });
  const resultHost = el("div", { className: "sr-section" });

  root.append(header, modeBar, sourceHost, targetBlock, controlsRow, statusHost, previewHost, resultHost);
  element.append(root);

  function localizedBlockers(blockers) {
    return (blockers || []).map((blocker) => t(`blockers.${blocker}`) || blocker).join(" · ");
  }

  function invalidatePreview() {
    if (!state.plan && !state.previewError) return;
    state.plan = null;
    state.previewError = null;
    state.previewSelector = null;
    state.previewTarget = null;
    state.selectedRootIds = new Set();
    state.includeNote = false;
    renderPreview();
  }

  function rootSessions() {
    return state.sessions.filter((session) => !hiddenRelation(session.relation));
  }

  function projectList() {
    const byKey = new Map();
    for (const session of rootSessions()) {
      const key = session.projectKey || session.projectRoot || session.cwd || t("unknownProject");
      const root = session.projectRoot || session.cwd || key;
      const entry = byKey.get(key) || { key, root, sessions: [] };
      entry.sessions.push(session);
      byKey.set(key, entry);
    }
    return [...byKey.values()].sort((a, b) => a.root.localeCompare(b.root));
  }

  function ensureSelection() {
    const projects = projectList();
    if (projects.length === 0) {
      state.selectedProjectKey = "";
      state.selectedSessionId = "";
      return;
    }
    if (!projects.some((project) => project.key === state.selectedProjectKey)) {
      state.selectedProjectKey = projects[0].key;
    }
    const current = projects.find((project) => project.key === state.selectedProjectKey);
    if (state.mode === "session") {
      if (!current.sessions.some((session) => session.id === state.selectedSessionId)) {
        state.selectedSessionId = current.sessions[0]?.id ?? "";
      }
    } else {
      state.selectedSessionId = "";
    }
  }

  function setMode(mode) {
    if (state.busy || state.mode === mode) return;
    state.mode = mode;
    state.plan = null;
    state.previewError = null;
    state.result = null;
    state.actionError = null;
    ensureSelection();
    renderSource();
    renderStatus();
    renderPreview();
    renderResult();
    updateControls();
  }

  function selectorForCurrent() {
    if (state.mode === "session") {
      if (!state.selectedSessionId) return null;
      return { kind: "session", id: state.selectedSessionId };
    }
    if (!state.selectedProjectKey) return null;
    const project = projectList().find((item) => item.key === state.selectedProjectKey);
    return project
      ? { kind: "project", projectKey: project.key, ...(project.root ? { sourceRoot: project.root } : {}) }
      : null;
  }

  function fieldEl(label, control) {
    return el("div", { className: "sr-field" }, [
      el("div", { className: "sr-field-label", text: label }),
      control,
    ]);
  }

  function renderSource() {
    sourceHost.replaceChildren();
    modeSessionButton.textContent = t("modeSession");
    modeProjectButton.textContent = t("modeProject");
    styleTab(modeSessionButton, state.mode === "session");
    styleTab(modeProjectButton, state.mode === "project");

    if (state.loadingCatalogue) {
      sourceHost.append(el("div", { className: "sr-muted", text: t("loading") }));
      return;
    }
    if (state.catalogueError) {
      sourceHost.append(el("div", { className: "sr-alert", text: state.catalogueError }));
      return;
    }
    const projects = projectList();
    if (projects.length === 0) {
      sourceHost.append(el("div", { className: "sr-muted", text: t("noProjects") }));
      return;
    }
    ensureSelection();
    const projectSelect = el(
      "select",
      {
        className: "sr-select",
        on: {
          change: () => {
            state.selectedProjectKey = projectSelect.value;
            state.selectedSessionId = "";
            ensureSelection();
            invalidatePreview();
            renderSource();
            updateControls();
          },
        },
      },
      projects.map((project) => {
        const option = el("option", {
          text: `${project.root} (${project.sessions.length})`,
          attrs: { value: project.key },
        });
        if (project.key === state.selectedProjectKey) option.selected = true;
        return option;
      }),
    );
    sourceHost.append(el("div", { className: "sr-section-title", text: t("source") }), fieldEl(t("project"), projectSelect));

    if (state.mode === "session") {
      const current = projects.find((project) => project.key === state.selectedProjectKey);
      const sessions = current ? current.sessions : [];
      if (sessions.length === 0) {
        sourceHost.append(el("div", { className: "sr-muted", text: t("noSessions") }));
        return;
      }
      const sessionSelect = el(
        "select",
        {
          className: "sr-select",
          on: {
            change: () => {
              state.selectedSessionId = sessionSelect.value;
              invalidatePreview();
              updateControls();
            },
          },
        },
        sessions.map((session) => {
          const running = state.runningSessionIds.has(session.id) ? " ●" : "";
          const unsaved = session.transient ? t("unsavedMark") : "";
          const option = el("option", {
            text: `${sessionTitle(session)}${running}${unsaved}`,
            attrs: { value: session.id, title: session.cwd },
          });
          if (session.id === state.selectedSessionId) option.selected = true;
          return option;
        }),
      );
      sourceHost.append(fieldEl(t("session"), sessionSelect));
    }
  }

  function styleTab(button, active) {
    button.className = active ? "sr-segment is-active" : "sr-segment";
    button.setAttribute("aria-pressed", active ? "true" : "false");
  }

  function renderStatus() {
    statusHost.replaceChildren();
    if (state.loadingCatalogue) return;
    if (state.catalogueError) {
      statusHost.append(el("div", { className: "sr-alert", text: state.catalogueError }));
      return;
    }
    if (state.actionError) {
      statusHost.append(el("div", { className: "sr-alert", role: "alert", text: state.actionError }));
    }
  }

  function familyStatusText(family) {
    if (family.status === "ready") return "";
    if (family.status === "noop") return t("blockers.same-cwd");
    return localizedBlockers(family.blockers);
  }

  function refHasRunning(family) {
    return Array.isArray(family.externalReferences) && family.externalReferences.some((ref) => ref.running);
  }

  function renderPreview() {
    previewHost.replaceChildren();
    if (!state.plan) {
      if (state.previewError) {
        previewHost.append(el("div", { className: "sr-alert", role: "alert", text: state.previewError }));
      }
      return;
    }
    const plan = state.plan;
    const busy = state.busy;
    const readyFamilies = plan.families.filter((family) => family.status === "ready");
    const selectedIds = readyFamilies
      .filter((family) => state.selectedRootIds.has(family.rootSessionId))
      .map((family) => family.rootSessionId);
    const allSelected = readyFamilies.length > 0 && selectedIds.length === readyFamilies.length;

    const card = el("div", { className: "sr-card" });
    card.append(el("div", { className: "sr-card-title", text: t("previewTitle") }));

    const meta = el("div", { className: "sr-grid" });
    if (plan.sourceRoot) {
      meta.append(
        el("span", { className: "sr-grid-label", text: t("sourceRoot") }),
        el("code", { className: "sr-grid-value sr-mono", text: plan.sourceRoot }),
      );
    }
    meta.append(
      el("span", { className: "sr-grid-label", text: t("targetCwd") }),
      el("code", { className: "sr-grid-value sr-mono", text: plan.targetCwd }),
    );
    card.append(meta);

    const listHeader = el("div", { className: "sr-row-between" }, [
      el("div", { className: "sr-card-title", text: t("families") }),
    ]);
    const selectAllLabel = el("label", { className: "sr-check", style: { fontSize: "11px", color: "var(--text-muted, #999)", cursor: readyFamilies.length > 0 ? "pointer" : "default" } }, [
      el("input", {
        type: "checkbox",
        attrs: { "aria-label": t("selectAll") },
        on: {
          change: (event) => {
            if (busy) return;
            const checked = event.target.checked;
            const next = new Set(state.selectedRootIds);
            for (const family of readyFamilies) {
              if (checked) next.add(family.rootSessionId);
              else next.delete(family.rootSessionId);
            }
            state.selectedRootIds = next;
            renderPreview();
          },
        },
      }),
      t("selectAll"),
    ]);
    const selectAllCheckbox = selectAllLabel.firstChild;
    if (selectAllCheckbox) {
      selectAllCheckbox.checked = allSelected;
      selectAllCheckbox.disabled = busy || readyFamilies.length === 0;
    }
    listHeader.append(selectAllLabel);
    card.append(listHeader);

    const list = el("div", { className: "sr-list" });
    for (const family of plan.families) {
      const canSelect = family.status === "ready";
      const checked = canSelect && state.selectedRootIds.has(family.rootSessionId);
      const statusText = familyStatusText(family);
      const row = el("label", {
        className: `sr-plan-row${canSelect ? "" : " is-disabled"}`,
      });
      const checkbox = el("input", {
        type: "checkbox",
        attrs: { "aria-label": family.title || family.rootSessionId },
        on: {
          change: () => {
            if (!canSelect || busy) return;
            const next = new Set(state.selectedRootIds);
            if (next.has(family.rootSessionId)) next.delete(family.rootSessionId);
            else next.add(family.rootSessionId);
            state.selectedRootIds = next;
            renderPreview();
          },
        },
      });
      checkbox.checked = checked;
      checkbox.disabled = !canSelect || busy;
      const text = el("span", { className: "sr-plan-text" }, [
        el("span", { className: "sr-plan-title-row" }, [
          el("span", {
            className: "sr-plan-title",
            text: family.title || family.rootSessionId,
          }),
          statusText
            ? el("span", { className: "sr-plan-status", text: statusText })
            : null,
        ]),
        el("code", {
          className: "sr-plan-path sr-mono",
          text: `${family.oldCwd} → ${family.newCwd ?? t("unmappedTarget")}`,
        }),
        family.members.length > 1
          ? el("span", { className: "sr-hint", text: t("membersCount", { count: family.members.length - 1 }) })
          : null,
        Array.isArray(family.externalReferences) && family.externalReferences.length > 0
          ? el("span", {
              className: `sr-hint${refHasRunning(family) ? " is-danger" : ""}`,
              text: `${t("externalRef")}: ${family.externalReferences.map((ref) => `${ref.title || ref.sessionId} (${ref.running ? t("externalRefRunning") : t("externalRefUpdate")})`).join(", ")}`,
            })
          : null,
      ]);
      row.append(checkbox, text);
      list.append(row);
    }
    card.append(list);

    const noteCheckbox = el("input", {
      type: "checkbox",
      on: {
        change: () => {
          state.includeNote = noteCheckbox.checked;
        },
      },
    });
    noteCheckbox.checked = state.includeNote;
    noteCheckbox.disabled = busy;
    const noteLabel = el("label", { className: `sr-check${busy ? " is-disabled" : ""}` }, [
      noteCheckbox,
      el("span", { className: "sr-check-text" }, [
        el("span", { className: "sr-check-title", text: t("noteLabel") }),
        el("span", { className: "sr-hint", text: t("noteHint") }),
      ]),
    ]);
    card.append(noteLabel);

    if (state.previewError) {
      card.append(el("div", { className: "sr-alert", role: "alert", text: state.previewError }));
    }

    const buttons = el("div", { className: "sr-actions-end" });
    const cancelButton = el("button", {
      type: "button",
      className: "sr-button",
      text: t("cancel"),
      on: {
        click: () => {
          if (state.busy) return;
          state.plan = null;
          state.previewError = null;
          state.previewSelector = null;
          state.previewTarget = null;
          state.selectedRootIds = new Set();
          state.includeNote = false;
          renderPreview();
          updateControls();
        },
      },
    });
    cancelButton.disabled = busy;
    const confirmButton = el("button", {
      type: "button",
      className: "sr-button sr-button-primary",
      text: state.executing ? t("confirming") : t("confirm", { count: selectedIds.length }),
      on: { click: () => void handleConfirm(selectedIds) },
    });
    confirmButton.disabled = busy || selectedIds.length === 0;
    buttons.append(cancelButton, confirmButton);
    card.append(buttons);
    previewHost.append(card);
  }

  function renderResult() {
    resultHost.replaceChildren();
    if (!state.result) return;
    const result = state.result;
    const partial = Boolean(state.actionError);
    const card = el("div", { className: `sr-card sr-result-card ${partial ? "is-error" : "is-success"}` });
    card.append(el("div", {
      className: `sr-result-title ${partial ? "is-error" : "is-success"}`,
      text: partial ? t("moveError") : t("resultTitle"),
    }));
    card.append(el("div", { text: t("movedCount", { count: result.moved?.length ?? 0 }) }));
    if (Array.isArray(state.failed) && state.failed.length > 0) {
      card.append(el("div", { className: "sr-result-heading", text: t("failedItems") }));
      const failures = el("ul", { className: "sr-result-list" });
      for (const item of state.failed) {
        failures.append(el("li", { text: `${item.sessionId}: ${item.error}` }));
      }
      card.append(failures);
    }
    if (Array.isArray(result.warnings) && result.warnings.length > 0) {
      card.append(el("div", { className: "sr-result-heading is-warning", text: t("warnings") }));
      const warnings = el("ul", { className: "sr-result-list" });
      for (const warning of result.warnings) warnings.append(el("li", { text: warning }));
      card.append(warnings);
    }
    card.append(el("div", { className: "sr-hint", text: t("hintReload") }));
    resultHost.append(card);
  }

  function updateControls() {
    const selector = selectorForCurrent();
    const ready = !state.busy && !state.loadingCatalogue && Boolean(selector);
    previewButton.disabled = !ready || state.targetPath.trim().length === 0;
    previewButton.textContent = state.previewing ? t("previewing") : t("preview");
    browseButton.disabled = state.busy || state.picking;
  }

  async function loadCatalogue() {
    state.loadingCatalogue = true;
    state.catalogueError = null;
    renderSource();
    updateControls();
    try {
      const response = await ctx.invoke("catalogue", {});
      if (!response || response.ok !== true) {
        state.catalogueError = summarizeError(t, response, "errors.failed");
        state.sessions = [];
        state.runningSessionIds = new Set();
      } else {
        state.sessions = Array.isArray(response.sessions) ? response.sessions : [];
        state.runningSessionIds = new Set(Array.isArray(response.runningSessionIds) ? response.runningSessionIds : []);
        ensureSelection();
      }
    } catch (error) {
      state.catalogueError = error && error.message ? error.message : String(error);
    } finally {
      state.loadingCatalogue = false;
      renderSource();
      updateControls();
    }
  }

  async function pickDirectory() {
    if (state.picking || state.busy) return;
    state.picking = true;
    updateControls();
    try {
      const response = await ctx.invoke("pickDirectory", { initialPath: state.targetPath.trim() || undefined });
      if (response && response.ok === true && typeof response.path === "string" && response.path.length > 0) {
        state.targetPath = response.path;
        targetInput.value = response.path;
      } else if (response && response.ok !== true) {
        state.actionError = summarizeError(t, response, "errors.failed");
        renderStatus();
      }
    } catch (error) {
      state.actionError = error && error.message ? error.message : String(error);
      renderStatus();
    } finally {
      state.picking = false;
      updateControls();
    }
  }

  async function handlePreview() {
    if (state.busy || state.previewing) return;
    const selector = selectorForCurrent();
    if (!selector) {
      state.actionError = t(state.mode === "session" ? "noSessionSelected" : "noProjectSelected");
      renderStatus();
      return;
    }
    const cwd = state.targetPath.trim();
    if (!cwd) {
      state.actionError = t("targetRequired");
      renderStatus();
      return;
    }
    state.actionError = null;
    state.result = null;
    state.failed = [];
    state.previewError = null;
    state.busy = true;
    state.previewing = true;
    renderStatus();
    renderResult();
    renderPreview();
    updateControls();
    try {
      const response = await ctx.invoke("preview", { selector, cwd });
      if (response && response.ok === true && response.plan) {
        state.plan = response.plan;
        state.previewSelector = selector;
        state.previewTarget = cwd;
        state.selectedRootIds = new Set(response.plan.families.filter((family) => family.defaultSelected).map((family) => family.rootSessionId));
        state.includeNote = false;
        state.previewError = null;
      } else {
        if (response && response.plan) {
          state.plan = response.plan;
          state.previewSelector = selector;
          state.previewTarget = cwd;
          state.selectedRootIds = new Set(response.plan.families.filter((family) => family.defaultSelected).map((family) => family.rootSessionId));
        } else {
          state.plan = null;
        }
        state.previewError = summarizeError(t, response, "previewError");
      }
    } catch (error) {
      state.previewError = error && error.message ? error.message : String(error);
    } finally {
      state.busy = false;
      state.previewing = false;
      renderStatus();
      renderPreview();
      updateControls();
    }
  }

  async function handleConfirm(selectedIds) {
    if (state.busy || state.executing || !state.plan || !state.previewSelector || !state.previewTarget) return;
    if (!Array.isArray(selectedIds) || selectedIds.length === 0) return;
    const previousPlan = state.plan;
    state.busy = true;
    state.executing = true;
    state.actionError = null;
    state.previewError = null;
    renderStatus();
    renderPreview();
    updateControls();
    try {
      const response = await ctx.invoke("relocate", {
        selector: state.previewSelector,
        cwd: state.previewTarget,
        rootSessionIds: selectedIds,
        includeNote: state.includeNote === true,
      });
      if (response && response.ok === true && response.result) {
        state.result = response.result;
        state.plan = null;
        state.previewError = null;
        state.failed = [];
        state.selectedRootIds = new Set();
        state.includeNote = false;
        await loadCatalogue();
      } else {
        state.failed = Array.isArray(response?.failed) ? response.failed : [];
        if (response && response.plan) {
          state.plan = response.plan;
          state.selectedRootIds = new Set(response.plan.families.filter((family) => family.defaultSelected).map((family) => family.rootSessionId));
        } else {
          state.plan = previousPlan;
        }
        if (response && response.moved && Array.isArray(response.moved) && response.moved.length > 0) {
          state.result = {
            moved: response.moved,
            warnings: Array.isArray(response.warnings) ? response.warnings : [],
          };
        }
        state.actionError = response && response.code === "plan-changed"
          ? summarizeError(t, response, "planChanged")
          : summarizeError(t, response, "moveError");
        await loadCatalogue();
      }
    } catch (error) {
      state.actionError = error && error.message ? error.message : String(error);
    } finally {
      state.busy = false;
      state.executing = false;
      renderStatus();
      renderPreview();
      renderResult();
      updateControls();
    }
  }

  renderSource();
  renderStatus();
  renderPreview();
  renderResult();
  updateControls();
  void loadCatalogue();

  return {
    dispose() {
      root.remove();
    },
  };
}
