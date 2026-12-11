# 014 — 插件机制技术实现方案（plan）

> 对应规格：[`./spec.md`](./spec.md) · 设计依据：[`../../docs/014-插件机制.md`](../../docs/014-插件机制.md)

## 1. 技术上下文

| 项 | 事实（已核实） |
|---|---|
| pi-web 形态 | 单页 `app/page.tsx` → `<AppShell/>`，只有 `/` 一条路由 |
| 右面板标签 | `components/TabBar.tsx` 的 `Tab.kind: terminal \| agent \| side \| extension`；`AppShell` 用 `orderPanelTabs([...fileTabs,...terminalTabs,...agentTabs,...longLivedTabs], panelTabOrder)` 组装 |
| 设置分区 | `lib/settings-navigation.ts` 的 `SETTINGS_SECTION_VALUES` 字面量数组 + `components/SettingsPanel.tsx` 硬编码 `sections` + `sectionHost(id,content)`（访问过的分区保持挂载、`hidden` 切换）+ 手机端三级导航 + `dirtySectionsRef` |
| 卡片沙箱先例 | `components/WebCardFrame.tsx` + `lib/web-card-shell.ts`（`sandbox="allow-scripts"`、CSP `connect-src 'none'`、postMessage 桥、18 个 CSS 变量主题） |
| 内嵌服务 | 主进程内 Next 服务（desktop `host.ts`）或 ark/android 的进程内 Node → Next 路由与壳 Node **同进程** |
| 补丁机制 | `patches/<tag>/*.patch` + `scripts/patches.mjs` + `prepare-next` 阶段 1b（幂等/往返/回退） |
| 配置先例 | `~/.pi-desktop/`（301 已撤销但目录约定保留）、原子写 + 0600 |

## 2. 宪法合规检查

| 项 | 结论 |
|---|---|
| 数据面零 IPC（104） | 插件 UI 走同源 HTTP（`/api/plugins/**`），不经 IPC ✅ |
| 渲染安全（104/103） | 插件 UI 在沙箱 iframe；壳能力由主进程/Node 宿主持有 ✅ |
| 上游改动（012） | pi-web 走构建期补丁，往返校验 + 构建后回退 ✅ |
| 零上游发现冲突 | 安装根 `<configRoot>/plugins-install/` 与 `agentDir` 分离 ✅ |
| 密钥卫生 | secrets.json 0600、API 不回显、日志脱敏 ✅ |
| 类型/错误处理 | 无 `as any`/`@ts-ignore`/空 catch ✅ |

## 3. 关键设计决策

| # | 决策 | 理由 |
|---|---|---|
| D1 | 共享宿主代码建成 **npm 包** `@fellow99/pi-desktop-plugin-host`，放在 `pi-desktop/packages/plugin-host/` | 用户拍板 Q1；四端以 `file:../pi-desktop/packages/plugin-host` 依赖（工作区本就强依赖兄弟目录） |
| D2 | 插件 UI 走 **iframe 沙箱**，模块自包含单文件 | 用户拍板 Q3；复用 WebCardFrame 成熟机制；避免 Next 打包产物无法 import 的问题 |
| D3 | 设置分区用 **声明式 fields + pi-web 原生组件渲染**，不用 iframe | 视觉/焦点/a11y/手机端/i18n 天然一致；设置分区不执行插件代码 |
| D4 | 设置分区**注册表化**（`SettingsSection` 放宽为 `内置 \| \`plugin:${string}\``） | 本轮一并做（Q4）；今后新增分区不再打补丁 |
| D5 | 双运行模式：inprocess（全端）/ isolated（仅 Electron） | 用户拍板 Q2；`utilityProcess.fork` 为 isolated 实现，退路 `RUN_AS_NODE` fork |
| D6 | marker 字段名 **`PiDesktop`** | 用户拍板 Q5 |
| D7 | 权限：全端声明+展示+告警；isolated 网关硬拒 | 用户拍板 Q2；诚实区分「可强制」与「不可强制」 |
| D8 | **不需要 preload 桥** | 插件 UI 全走同源 HTTP；原生能力由宿主（主进程）直接持有。比 301 的 `piDesktopSync` 更简单，且不扩大渲染层权限面 |
| D9 | 补丁只此一条（`P014-1`）覆盖全部 UI 槽 | N 插件共享一个漂移面 |
| D10 | `invoke` 服务端为**进程内函数调用**（`definePluginRoutes(getHost)` 注入） | 四端统一，无需端口协商 |

## 4. 架构

```
pi-web 页面（浏览器）
  ├─ 右面板标签 plugin:<id>    → components/PluginTab.tsx（iframe）→ GET /api/plugins/<id>/ui
  ├─ 设置分区 plugin:<id>      → components/PluginSettingsSection.tsx（声明式表单）
  ├─ invoke                   → POST /api/plugins/<id>/invoke
  └─ push                     → GET /api/plugins/events（SSE）
        ▼（同进程）
  app/api/plugins/**（补丁新增）──直接调用──▶ PluginHost（@fellow99/pi-desktop-plugin-host）
        ▼
  插件 Node 入口（inprocess：同进程 import；isolated：utilityProcess + JSON-RPC 网关）
        ├─ host.config   → <configRoot>/plugins/<id>/{config,secrets}.json
        ├─ host.events   → 事件总线 → SSE
        ├─ host.native   → 适配层 NativeBridge（Electron dialog/Notification/shell/clipboard；ark/android 桥回调）
        ├─ host.piweb    → 内嵌 pi-web /api/*（同源、带鉴权）
        └─ host.log      → <configRoot>/plugins-logs/<id>.log
```

## 5. 接口契约（v1）

### 5.1 manifest（`package.json#PiDesktop`）

见 spec §2.1；类型定义 `packages/plugin-host/src/manifest.ts`。

### 5.2 `PluginHostAPI`

```ts
export interface PluginHostAPI {
  readonly manifest: ResolvedManifest;   // 已解析（id/version/root/permissions/runtime）
  readonly log: (level: LogLevel, message: string, data?: unknown) => void;
  readonly config: {
    get<T = Record<string, unknown>>(): Promise<Record<string, unknown>>;
    set(values: Record<string, unknown>): Promise<void>;
    secret(key: string): Promise<string | undefined>;
  };
  readonly events: {
    emit(channel: string, data?: unknown): void;
    on(channel: string, handler: (data: unknown) => void): () => void;
  };
  readonly native: NativeBridge;         // 适配层注入；isolated 下经网关代理
  readonly piweb: { fetch(path: string, init?: RequestInit): Promise<Response> };
  readonly onShutdown: (fn: () => void | Promise<void>) => void;
}
```

### 5.3 UI 模块

```ts
export default function mount(el: HTMLElement, ctx: PluginUiApi): PluginUiHandle | void;
export interface PluginUiApi {
  readonly pluginId: string;
  invoke<T>(method: string, params?: unknown): Promise<T>;
  on(channel: string, handler: (data: unknown) => void): () => void;
  emit(channel: string, data?: unknown): void;
  readonly theme: Record<string, string>;   // --bg/--text/--accent/...（应用主题）
  readonly locale: string;
  close(): void;
}
export interface PluginUiHandle { dispose(): void }
```

### 5.4 HTTP

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/plugins?session=&cwd=` | 清单（含 settings schema、slots、状态），不含 secrets |
| POST | `/api/plugins/<id>/invoke` | `{method,params}` → `{result}` / `{error}` |
| GET | `/api/plugins/events` | SSE `{plugin,channel,data}` |
| GET | `/api/plugins/<id>/ui` | UI 模块文本（`text/javascript`） |
| GET/PUT | `/api/plugins/<id>/config` | 读取（password 掩码）/ 写入（串行队列 + 校验） |

## 6. 文件落点

| 工程 | 文件 | 动作 |
|---|---|---|
| 父工程 | `docs/014-插件机制.md`、`specs/014-plugin-platform/*` | 设计 + 规格 |
| pi-desktop | `packages/plugin-host/**` | 新增宿主包 |
| pi-desktop | `src/main/plugin-host-service.ts` | 新增：适配层 + 宿主启停 |
| pi-desktop | `src/main/index.ts` | 改：boot 后启动宿主、退出链停止 |
| pi-desktop | `package.json` | 改：`file:` 依赖 |
| pi-desktop | `patches/v0.21.0/0001-plugin-platform.patch` | 新增补丁 + README 登记 `P014-1` |
| pi-desktop | `scripts/prepare-next.mjs` | 无需改（阶段 1b 通用） |
| pi-desktop-hos | `src-main/*`（Electron 主进程） | 改：同 desktop 接线 |
| pi-desktop-ark | `payload/bootstrap.js` 或 node 引导脚本 | 改：宿主启动 + native bridge（ArkTS 回调） |
| pi-desktop-android | assets 内的 node 引导脚本 | 改：宿主启动 + native bridge（Kotlin 回调） |
| 四处 | `README.md` / `README_zh.md` / website `index*.html` | 改：介绍 |

## 7. 风险与对策

| 风险 | 对策 |
|---|---|
| pi-web 上游漂移 | 补丁一条、集中在少数文件；rebase 纪律 |
| isolated 模式下插件无法 `require` 自身依赖 | 网关内置 `import()` 在子进程内执行，依赖随包（node_modules 由安装器装） |
| `utilityProcess` 在 hos（Electron 37）行为差异 | 退路：`fork(process.execPath, RUN_AS_NODE)`（301 已验证） |
| 配置并发写 | 串行队列（`serialize()` 模式） |
| 插件死循环卡 Node 线程 | inprocess 下无解（已接受，文档明示）；isolated 下崩溃隔离 + 可选重启 |

## 8. 测试策略

- 单元（node:test）：manifest 校验、config 读写/校验/掩码、registry、invoke 路由、网关协议编解码、权限过滤。
- 集成（本地脚本）：`hello-plugin` 在 inprocess 与 isolated 下完成 invoke / emit / config 往返。
- 构建：desktop `prepare-next`（补丁 apply→往返→回退）+ `next build` + 四端 `tsc`。
- 功能测试：⬜ 待安排（用户指定）。
