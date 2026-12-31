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

  const root = el("div", {
    className: "sr-root",
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      fontSize: "13px",
      lineHeight: "1.45",
      color: "var(--text, #ddd)",
      minWidth: 0,
    },
  });
  const header = el("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } }, [
    el("div", { text: t("title"), style: { fontSize: "15px", fontWeight: "650", color: "var(--accent, #7aa2f7)" } }),
    el("div", { text: t("subtitle"), style: { fontSize: "11px", color: "var(--text-muted, #999)" } }),
  ]);

  const modeBar = el("div", { style: { display: "flex", gap: "6px" } });
  const modeSessionButton = el("button", { type: "button", on: { click: () => setMode("session") } });
  const modeProjectButton = el("button", { type: "button", on: { click: () => setMode("project") } });
  modeBar.append(modeSessionButton, modeProjectButton);

  const sourceHost = el("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } });
  const targetInput = el("input", {
    type: "text",
    attrs: { placeholder: t("targetPlaceholder"), spellcheck: "false" },
    style: { flex: 1, minWidth: 0, fontFamily: "var(--font-mono, monospace)", fontSize: "12px" },
    on: {
      input: () => {
        state.targetPath = targetInput.value;
        invalidatePreview();
        updateControls();
      },
    },
  });
  const browseButton = el("button", { type: "button", text: t("browse"), on: { click: () => void pickDirectory() } });
  const targetRow = el("div", { style: { display: "flex", gap: "6px", alignItems: "center" } }, [targetInput, browseButton]);
  const targetBlock = el("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } }, [
    el("div", { text: t("target"), style: { fontSize: "12px", fontWeight: "600" } }),
    targetRow,
  ]);

  const previewButton = el("button", {
    type: "button",
    on: { click: () => void handlePreview() },
    style: { alignSelf: "flex-start", fontWeight: "600" },
  });
  const controlsRow = el("div", { style: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" } }, [previewButton]);

  const statusHost = el("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } });
  const previewHost = el("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } });
  const resultHost = el("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } });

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

  function selectStyle() {
    return { width: "100%", minWidth: 0, fontSize: "12px" };
  }

  function renderSource() {
    sourceHost.replaceChildren();
    modeSessionButton.textContent = t("modeSession");
    modeProjectButton.textContent = t("modeProject");
    styleTab(modeSessionButton, state.mode === "session");
    styleTab(modeProjectButton, state.mode === "project");

    if (state.loadingCatalogue) {
      sourceHost.append(el("div", { text: t("loading"), style: { fontSize: "12px", color: "var(--text-dim, #888)" } }));
      return;
    }
    if (state.catalogueError) {
      sourceHost.append(el("div", { text: state.catalogueError, style: { fontSize: "12px", color: "var(--danger, #e06c75)" } }));
      return;
    }
    const projects = projectList();
    if (projects.length === 0) {
      sourceHost.append(el("div", { text: t("noProjects"), style: { fontSize: "12px", color: "var(--text-dim, #888)" } }));
      return;
    }
    ensureSelection();
    const projectSelect = el(
      "select",
      {
        style: selectStyle(),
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
    sourceHost.append(el("div", { text: t("project"), style: { fontSize: "11px", color: "var(--text-muted, #999)" } }), projectSelect);

    if (state.mode === "session") {
      const current = projects.find((project) => project.key === state.selectedProjectKey);
      const sessions = current ? current.sessions : [];
      if (sessions.length === 0) {
        sourceHost.append(el("div", { text: t("noSessions"), style: { fontSize: "12px", color: "var(--text-dim, #888)" } }));
        return;
      }
      const sessionSelect = el(
        "select",
        {
          style: selectStyle(),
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
      sourceHost.append(
        el("div", { text: t("session"), style: { fontSize: "11px", color: "var(--text-muted, #999)" } }),
        sessionSelect,
      );
    }
  }

  function styleTab(button, active) {
    button.style.padding = "4px 10px";
    button.style.fontSize = "12px";
    button.style.borderRadius = "6px";
    button.style.border = "1px solid var(--border, #444)";
    button.style.cursor = "pointer";
    button.style.background = active ? "var(--accent, #7aa2f7)" : "var(--bg-panel, #222)";
    button.style.color = active ? "var(--bg, #111)" : "var(--text-muted, #999)";
    button.style.fontWeight = active ? "600" : "400";
  }

  function renderStatus() {
    statusHost.replaceChildren();
    if (state.loadingCatalogue) return;
    if (state.catalogueError) {
      statusHost.append(el("div", { text: state.catalogueError, style: { fontSize: "12px", color: "var(--danger, #e06c75)" } }));
      return;
    }
    if (state.actionError) {
      statusHost.append(el("div", { role: "alert", text: state.actionError, style: { fontSize: "12px", color: "var(--danger, #e06c75)", overflowWrap: "anywhere" } }));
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
        previewHost.append(el("div", { role: "alert", text: state.previewError, style: { fontSize: "12px", color: "var(--danger, #e06c75)", overflowWrap: "anywhere" } }));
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

    const card = el("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        padding: "10px",
        border: "1px solid var(--border, #444)",
        borderRadius: "8px",
        background: "var(--bg-panel, #1e1e1e)",
      },
    });
    card.append(el("div", { text: t("previewTitle"), style: { fontSize: "12px", fontWeight: "650" } }));

    const meta = el("div", { style: { display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", gap: "3px 8px", fontSize: "11px" } });
    if (plan.sourceRoot) {
      meta.append(
        el("span", { text: t("sourceRoot"), style: { color: "var(--text-dim, #888)" } }),
        el("code", { text: plan.sourceRoot, style: { fontFamily: "var(--font-mono, monospace)", overflowWrap: "anywhere" } }),
      );
    }
    meta.append(
      el("span", { text: t("targetCwd"), style: { color: "var(--text-dim, #888)" } }),
      el("code", { text: plan.targetCwd, style: { fontFamily: "var(--font-mono, monospace)", overflowWrap: "anywhere" } }),
    );
    card.append(meta);

    const listHeader = el("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" } }, [
      el("div", { text: t("families"), style: { fontSize: "12px", fontWeight: "600" } }),
    ]);
    const selectAllLabel = el("label", { style: { display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "var(--text-muted, #999)", cursor: readyFamilies.length > 0 ? "pointer" : "default" } }, [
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

    const list = el("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } });
    for (const family of plan.families) {
      const canSelect = family.status === "ready";
      const checked = canSelect && state.selectedRootIds.has(family.rootSessionId);
      const statusText = familyStatusText(family);
      const row = el("label", {
        style: {
          display: "flex",
          alignItems: "flex-start",
          gap: "8px",
          padding: "7px 8px",
          border: "1px solid var(--border, #444)",
          borderRadius: "6px",
          background: "var(--bg, #171717)",
          opacity: canSelect ? 1 : 0.65,
          cursor: canSelect && !busy ? "pointer" : "default",
        },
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
      const text = el("span", { style: { minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: "2px", fontSize: "12px" } }, [
        el("span", { style: { display: "flex", alignItems: "center", gap: "6px", minWidth: 0 } }, [
          el("span", {
            text: family.title || family.rootSessionId,
            style: { fontWeight: "600", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 },
          }),
          statusText
            ? el("span", { text: statusText, style: { color: "var(--text-dim, #888)", fontSize: "10px", marginLeft: "auto", flexShrink: 0, textAlign: "right" } })
            : null,
        ]),
        el("code", {
          text: `${family.oldCwd} → ${family.newCwd ?? t("unmappedTarget")}`,
          style: { fontFamily: "var(--font-mono, monospace)", fontSize: "11px", color: "var(--text-muted, #999)", overflowWrap: "anywhere" },
        }),
        family.members.length > 1
          ? el("span", { text: t("membersCount", { count: family.members.length - 1 }), style: { fontSize: "10px", color: "var(--text-dim, #888)" } })
          : null,
        Array.isArray(family.externalReferences) && family.externalReferences.length > 0
          ? el("span", {
              text: `${t("externalRef")}: ${family.externalReferences.map((ref) => `${ref.title || ref.sessionId} (${ref.running ? t("externalRefRunning") : t("externalRefUpdate")})`).join(", ")}`,
              style: { fontSize: "10px", color: refHasRunning(family) ? "var(--danger, #e06c75)" : "var(--text-dim, #888)", overflowWrap: "anywhere" },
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
    const noteLabel = el("label", { style: { display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "12px", cursor: busy ? "default" : "pointer" } }, [
      noteCheckbox,
      el("span", { style: { display: "flex", flexDirection: "column", gap: "2px" } }, [
        el("span", { text: t("noteLabel") }),
        el("span", { text: t("noteHint"), style: { color: "var(--text-dim, #888)", fontSize: "10px" } }),
      ]),
    ]);
    card.append(noteLabel);

    if (state.previewError) {
      card.append(el("div", { role: "alert", text: state.previewError, style: { fontSize: "12px", color: "var(--danger, #e06c75)", overflowWrap: "anywhere" } }));
    }

    const buttons = el("div", { style: { display: "flex", justifyContent: "flex-end", gap: "8px" } });
    const cancelButton = el("button", {
      type: "button",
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
      text: state.executing ? t("confirming") : t("confirm", { count: selectedIds.length }),
      on: { click: () => void handleConfirm(selectedIds) },
      style: { border: 0, background: "var(--accent, #7aa2f7)", color: "var(--bg, #111)", fontWeight: "600" },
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
    const card = el("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        padding: "10px",
        border: "1px solid var(--success, #4caf50)",
        borderRadius: "8px",
        background: "var(--bg-panel, #1e1e1e)",
      },
    });
    const partial = Boolean(state.actionError);
    card.append(el("div", {
      text: partial ? t("moveError") : t("resultTitle"),
      style: { fontSize: "12px", fontWeight: "650", color: partial ? "var(--danger, #e06c75)" : "var(--success, #4caf50)" },
    }));
    card.append(el("div", { text: t("movedCount", { count: result.moved?.length ?? 0 }), style: { fontSize: "12px" } }));
    if (Array.isArray(state.failed) && state.failed.length > 0) {
      card.append(el("div", { text: t("failedItems"), style: { fontSize: "11px", fontWeight: "600", color: "var(--danger, #e06c75)" } }));
      const failures = el("ul", { style: { margin: 0, paddingLeft: "18px", fontSize: "11px", color: "var(--text-muted, #999)" } });
      for (const item of state.failed) {
        failures.append(el("li", { text: `${item.sessionId}: ${item.error}` }));
      }
      card.append(failures);
    }
    if (Array.isArray(result.warnings) && result.warnings.length > 0) {
      card.append(el("div", { text: t("warnings"), style: { fontSize: "11px", fontWeight: "600", color: "var(--warning, #e5c07b)" } }));
      const warnings = el("ul", { style: { margin: 0, paddingLeft: "18px", fontSize: "11px", color: "var(--text-muted, #999)" } });
      for (const warning of result.warnings) warnings.append(el("li", { text: warning }));
      card.append(warnings);
    }
    card.append(el("div", { text: t("hintReload"), style: { fontSize: "11px", color: "var(--text-dim, #888)" } }));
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
