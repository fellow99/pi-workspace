/**
 * @pi-agent-hub/pi-plugin-sync-daemon · 面板 UI 模块（PiDesktop 契约 v1 settings/ui）。
 *
 * 自包含单文件（无 React/打包器，宿主 iframe 沙箱直取）。
 * 通道形状与 hello-plugin 对齐：ctx.invoke("hub.restart") → 插件 Node 侧事件 ui:hub.restart。
 */

export interface HubStatusView {
  state: string;
  detail: string;
  restarts: number;
  pid?: number;
}

export interface PluginUiContext {
  invoke(method: string, params?: unknown): Promise<unknown>;
  on(channel: string, callback: (data: unknown) => void): () => void;
  emit(channel: string, data?: unknown): void;
  theme: Record<string, string>;
  locale: string;
  close(): void;
}

const STATE_TEXT: Record<string, string> = {
  disabled: "未启用",
  starting: "启动中",
  running: "已连接",
  restarting: "重启中",
  stopped: "已停止",
  error: "异常",
};

const STATE_CLASS: Record<string, string> = {
  disabled: "muted",
  starting: "warn",
  running: "ok",
  restarting: "warn",
  stopped: "muted",
  error: "err",
};

const STYLE = `
  :root { color-scheme: normal; }
  html, body { margin: 0; padding: 0; background: var(--bg, #171717); color: var(--text, #ddd); }
  * { box-sizing: border-box; }
  .sh-root {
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
  .sh-header { display: flex; flex-direction: column; gap: 5px; }
  .sh-title { margin: 0; color: var(--text, #ddd); font-size: 15px; font-weight: 650; line-height: 1.35; }
  .sh-subtitle { color: var(--text-dim, #888); font-size: 11px; line-height: 1.5; }
  .sh-section { margin-top: 28px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .sh-section-title { margin: 0; color: var(--text-dim, #888); font-size: 11px; font-weight: 600; line-height: 1.35; text-transform: uppercase; }
  .sh-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    border: 1px solid var(--border, #444);
    border-radius: 8px;
    background: var(--bg-panel, #222);
    min-width: 0;
  }
  .sh-status-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .sh-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: var(--text-dim, #888); }
  .sh-dot.is-ok { background: var(--success, #4caf50); }
  .sh-dot.is-warn { background: var(--warning, #e5c07b); }
  .sh-dot.is-err { background: var(--danger, #e06c75); }
  .sh-status-text { font-size: 13px; font-weight: 600; color: var(--text-dim, #888); }
  .sh-status-text.is-ok { color: var(--success, #4caf50); }
  .sh-status-text.is-warn { color: var(--warning, #e5c07b); }
  .sh-status-text.is-err { color: var(--danger, #e06c75); }
  .sh-grid { display: grid; grid-template-columns: minmax(96px, 130px) minmax(0, 1fr); gap: 9px 14px; font-size: 12px; line-height: 1.45; }
  .sh-grid-label { color: var(--text-dim, #888); }
  .sh-grid-value { min-width: 0; overflow-wrap: anywhere; color: var(--text, #ddd); }
  .sh-mono { font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); }
  .sh-actions { display: flex; gap: 8px; flex-wrap: wrap; }
  .sh-button {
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
  .sh-button:hover:not(:disabled) { border-color: var(--border, #444); background: var(--bg-hover, #2a2a2a); color: var(--text, #ddd); }
  .sh-button:focus-visible { outline: 2px solid var(--accent, #7aa2f7); outline-offset: 2px; }
  .sh-button:disabled { cursor: default; opacity: 0.5; }
`;

export default function hubPanelMount(el: HTMLElement, ctx: PluginUiContext): { dispose(): void } {
  el.innerHTML = [
    `<style>${STYLE}</style>`,
    `<div class="sh-root">
       <div class="sh-header">
         <h2 class="sh-title">中枢服务</h2>
         <div class="sh-subtitle">把本机会话持续同步到 pi-agent-hub 中枢服务。</div>
       </div>
       <section class="sh-section">
         <div class="sh-section-title">运行状态</div>
         <div class="sh-card">
           <div class="sh-status-row">
             <span class="sh-dot" data-dot></span>
             <span class="sh-status-text" data-state>—</span>
           </div>
           <div class="sh-grid">
             <div class="sh-grid-label">中枢地址</div><div class="sh-grid-value sh-mono" data-k="hubUrl">—</div>
             <div class="sh-grid-label">自动重启</div><div class="sh-grid-value" data-k="restarts">0 次</div>
             <div class="sh-grid-label">进程</div><div class="sh-grid-value sh-mono" data-k="pid">—</div>
             <div class="sh-grid-label">状态详情</div><div class="sh-grid-value" data-k="detail">—</div>
           </div>
         </div>
       </section>
       <section class="sh-section">
         <div class="sh-section-title">操作</div>
         <div class="sh-actions"><button type="button" class="sh-button" data-action="restart">重启同步服务</button></div>
       </section>
     </div>`,
  ].join("");

  const root = el.querySelector<HTMLDivElement>(".sh-root");
  const dot = el.querySelector<HTMLElement>("[data-dot]");
  const badge = el.querySelector<HTMLElement>("[data-state]");
  const detail = el.querySelector<HTMLElement>("[data-k='detail']");
  const restarts = el.querySelector<HTMLElement>("[data-k='restarts']");
  const pid = el.querySelector<HTMLElement>("[data-k='pid']");
  const hubUrl = el.querySelector<HTMLElement>("[data-k='hubUrl']");
  const restartButton = el.querySelector<HTMLButtonElement>("[data-action='restart']");
  if (!root || !dot || !badge || !detail || !restarts || !pid || !hubUrl || !restartButton) {
    el.textContent = "面板渲染失败（宿主 DOM 结构变更）";
    return { dispose(): void { /* 无订阅 */ } };
  }

  // 闭包内使用捕获后的常量（const 收窄在闭包内保持，避免每处 `!`）
  const dotEl = dot;
  const badgeEl = badge;
  const detailEl = detail;
  const restartsEl = restarts;
  const pidEl = pid;
  const hubUrlEl = hubUrl;
  const button = restartButton;

  function render(status: HubStatusView | unknown): void {
    const view = (status ?? {}) as Partial<HubStatusView>;
    const state = typeof view.state === "string" ? view.state : "unknown";
    const tone = STATE_CLASS[state] ?? "muted";
    badgeEl.textContent = STATE_TEXT[state] ?? state;
    badgeEl.className = `sh-status-text is-${tone}`;
    dotEl.className = `sh-dot is-${tone}`;
    detailEl.textContent = typeof view.detail === "string" && view.detail.length > 0 ? view.detail : "—";
    restartsEl.textContent = `${typeof view.restarts === "number" ? view.restarts : 0} 次`;
    pidEl.textContent = typeof view.pid === "number" ? String(view.pid) : "—";
    // hubUrl 从插件配置取（invoke("hub.url") 之外的面板数据点）
    void ctx.invoke("hub.url").then(
      (value) => {
        const url = (value as { hubUrl?: unknown } | undefined)?.hubUrl;
        hubUrlEl.textContent = typeof url === "string" && url.length > 0 ? url : "—";
      },
      () => {
        hubUrlEl.textContent = "—";
      },
    );
  }

  async function onRestartClick(): Promise<void> {
    button.disabled = true;
    button.textContent = "重启中…";
    try {
      await ctx.invoke("hub.restart");
    } catch (error) {
      detailEl.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      button.disabled = false;
      button.textContent = "重启同步服务";
    }
  }

  button.addEventListener("click", () => void onRestartClick());

  const off = ctx.on("hub.status", render);
  void ctx.invoke("hub.status").then(render);

  return {
    dispose(): void {
      off();
    },
  };
}

/** 插件 Node 侧为 ui:hub.url 提供的数据点（merge 进 status 不合适，单独事件） */
export interface HubUrlView {
  hubUrl: string;
}
