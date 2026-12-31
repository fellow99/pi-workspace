# 205 插件：工作目录迁移及会话迁移 —— 头脑风暴 / 设计决策

> 日期：2026-12-31 · 需求编号：`205-plugin-session-relocate`
> 输入：
> - 上游 PR 设计：`D:\knowledge-base\pi-workspace\pi-web\{DESIGN,ISSUE,PR}-工作目录迁移及会话迁移.md`
> - pi-web 实现分支：`D:\GitHub\fellow99\pi-web` `feat/session-relocate`（`862b8967`）
> - 平台规格：[`../014-plugin-platform/spec.md`](../014-plugin-platform/spec.md)
>
> 本文记录头脑风暴阶段的路线对比与决策，作为 `spec.md` / `plan.md` 的输入。

## 1. 需求复述

把 pi-web 上游 PR #2570「主动迁移会话与项目工作目录」从「pi-web 核心功能（fork 分支）」改为
**Pi Desktop 插件机制（plugin-platform，contract v1）** 的形式实现：

- 保留原地迁移语义：session id 不变，只改 JSONL header 的 `cwd` 并把文件搬到目标 cwd 对应的默认 session 目录；
- 根会话携带 subagent / side-chat family 一起迁移；运行中的 session 拒绝迁移，空闲 wrapper 在写盘前关闭；
- 项目批量迁移按「旧 root → 目标目录」相对映射，预演确认、可勾选、防重叠；
- 可选隐藏说明 `custom_message`（`display:false`，默认不勾选），不改写既有历史；
- 同步改写 fork `header.parentSession` 与 subagent metadata `parentSessionPath`；
- 项目搬空后把旧项目的置顶/名称/顺序转移到新项目（目标已有设置优先）；
- 交付物限 `父工程` + `plugins/pi-plugin-session-relocate`（不改 pi-web / pi-desktop 子模块源码）。

## 2. 现状约束（源码核实）

| 事实 | 影响 |
|---|---|
| 已发布 Pi Desktop v0.26.1 已带 `P014-1` 插件平台补丁：`/api/platform-plugins/**`、面板标签页、声明式设置分区 | 插件必须只依赖 **现有 contract v1**，不能改平台补丁或宿主包（否则已装好的 Windows x64 环境不可用） |
| `PiDesktop.slots` 只允许 `panel` / `settings` | 无法在 `SessionSidebar` 会话行/项目组菜单注入入口，也无法替换 AppShell 的选中会话逻辑 |
| 插件 UI 在 `sandbox="allow-scripts"` iframe（`connect-src 'none'`）中运行，仅 `ctx.invoke/on/emit/theme/locale/close` | UI 只能通过插件 Node 后端与自身面板工作，不能操作父页面 DOM / 本地存储 |
| 插件 Node 后端与内嵌 pi-web 同进程（in-process，Electron 主进程内 Next 启动；四端皆进程内） | 声明 `runtime: "inprocess"` 时可通过 `globalThis` 访问 pi-web 的运行态注册表/缓存（`__piSessions` 等），用于关闭空闲 wrapper 与失效缓存 |
| 内嵌 pi-web 开启随机 `PI_WEB_PASSWORD`，`host.piweb.fetch` 不自动带鉴权 | 插件调用 `/api/*` 需用 `process.env.PI_WEB_PASSWORD` 计算 Basic 头（同源 HTTP 契约仍成立） |
| `host.piweb.fetch` 可调用现有公开 API：`GET /api/sessions?force=1`、`POST /api/cwd/validate`、`GET/POST /api/sessions/ui-state` | 会话清单、目标项目解析、允许根、UI 状态转移均可复用 pi-web 自身逻辑 |
| 侧栏每 2.5s 轮询 `/api/agent/running`；`sessionListVersion` 变化即重载会话列表，`sessionUiStateRevision` 变化即重载 UI state | 插件执行后递增 `__piSessionListGeneration`，侧栏数秒内自动刷新，无需自定义刷新通道 |
| 现有会话目录规则：`<agentDir>/sessions/--<cwd 去掉首分隔符，把 / \ : 换成 ->--` | 插件可按同一规则计算目标路径（无需依赖 pi SDK 包） |
| 上游 PR 的会话行/项目组菜单入口无法由 contract v1 表达 | 入口降级为右侧面板标签页；其余迁移语义与验收保持一致 |

## 3. 路线对比

| 路线 | 做法 | 优点 | 代价 / 结论 |
|---|---|---|---|
| **A（采用）纯插件 contract v1 + 面板 UI + in-process 运行时桥** | 新增 `plugins/pi-plugin-session-relocate`：Node 后端移植 PR 的迁移引擎，UI 以面板标签页承载；用公开 HTTP API 做清单/目标校验/UI state，少量 in-process 全局桥做 wrapper 关闭与缓存失效 | 不碰子模块、不改平台、现有 v0.26.1 发布包可直接安装测试；核心迁移语义 1:1 保留 | 入口不在侧栏菜单而在右面板；依赖 pi-web v0.26.1 的少量全局符号（文档化 + 缺失时明确失败）；不能改 AppShell 自动重选被迁当前会话（页面刷新/重新点选即生效） |
| B 扩展插件平台（加侧栏动作槽 + 模态宿主 + 服务端桥） | 改 `pi-desktop` 的 `P014-1` 补丁 + `plugin-host` 契约，再加插槽 | 能 1:1 复刻 PR 菜单/弹窗/自动重选 | 超出「涉及工程」；四端要重出补丁/载荷；已发布 Windows x64 环境无法测试；违反「不改上游 fork」与平台边界 |
| C 保留 pi-web 核心迁移补丁，插件只做壳 | 继续在 `pi-web` 打 relocate 补丁，插件仅转发 | UI 完全同 PR | 本质不是「以插件机制实现」，仍产生上游漂移面；与需求冲突 |
| D 纯 HTTP 插件（不碰进程内全局） | 后端只调 `/api/*` + 读写文件 | 最干净、支持 isolated | 现有 API 没有「关闭空闲 wrapper」与「失效缓存」能力；运行中检测不完整，必然损坏会话/页面状态；**不可行** |

## 4. 已做的决策（D1–D12）

- **D1 插件交付形态**：`plugins/pi-plugin-session-relocate/`，npm 包 `@pi-agent-hub/pi-plugin-session-relocate@0.1.0`（对齐参考包 `@pi-agent-hub/pi-plugin-pi-desktop` 的 `dist/` 发布形态），`package.json#PiDesktop`
  `{ contract: 1, slots: ["panel"], runtime: "inprocess" }`；源码 Node 入口 `index.js`（避免 Windows 根目录 `node.js` 遮蔽 `node` 命令）、UI 自包含单文件 `ui.js`，经 `npm run build` 输出到 `dist/` 并由 manifest 指向 `./dist/index.js` / `./dist/ui.js`。插件 id 由 npm 名派生为 `pi-agent-hub__pi-plugin-session-relocate`；发布目标 `https://registry.npmjs.org/`，记录见 [`release.md`](./release.md)。
- **D2 入口形态**：右侧面板标签页「会话迁移 / Session Relocate」；面板内提供模式切换（单个会话 / 项目批量）、
  目标目录选择（`host.native.showOpenDialog({directory:true})` + 文本框）、预演确认列表、说明勾选框、结果与错误。
  不伪造侧栏菜单入口。
- **D3 迁移核心**：移植 PR `lib/session-relocate.ts` 的预演/执行语义（选择器、family、blocker、重叠拒绝、
  目标路径映射、幂等半成品、父引用改写、缓存与 allowed roots、UI state 转移）；保持 session id/history 字节不变
  （除 header `cwd`、可选隐藏说明、父引用三处）。
- **D4 会话清单**：`GET /api/sessions?force=1`（复用 pi-web 的 projectKey/projectRoot/relation/parentSessionId/transient）；
  运行态用响应里的 `runningSessionIds` + 进程内 `__piStartLocks`/`__piSessions` 补充。
- **D5 目标目录/项目解析**：`POST /api/cwd/validate` 校验并拿到权威 `projectRoot`/`projectKey`，同时让 pi-web
  `allowFileRoot` 生效；映射基准仍是用户选择的 `targetCwd`。
- **D6 空闲 wrapper 关闭**：in-process 桥访问 `globalThis.__piSessions`，按「子会话先、根会话后，外部引用最后」
  `await wrapper.shutdown()`；若桥不可用或发现仍有运行中/启动中会话 → 拒绝执行，不写盘。
- **D7 缓存失效**：进程内清除/更新 pi-web v0.26.1 的会话路径缓存、SessionManager 缓存、项目缓存，并递增
  `__piSessionListGeneration` 触发侧栏轮询刷新；若桥缺失则仍执行文件操作但返回 warning（浏览器端可手动刷新）。
- **D8 隐藏说明**：与 PR 一致，`customType: "pi-web:project-relocated"`、`display: false`、默认不勾选；
  勾选后对每个被迁移文件（根 + subagent/side）各追加一条，`parentId` 取当时 leaf entry id。
- **D9 项目 UI 状态转移**：通过公开 `GET/POST /api/sessions/ui-state` 动作完成（pin-project / rename-project /
  move-project；目标已有设置优先、旧项目为空才转移）；不在插件内直接写 `pi-web-session-state.json` 以避免锁竞争；
  旧 key 可能仍留在 `projectOrder`（pi-web 的 pin/unpin 会重排它，位置不固定；pi-web 本身允许「不再显示的项目 key 留在顺序里」，不影响新项目显示）。
- **D10 页面状态**：不修改 AppShell；迁移成功后侧栏会在 2.5s 轮询内刷新，当前打开的会话在用户重新选择或刷新页面后
  以新 cwd 重建 runtime。面板结果区明确提示这一点。
- **D11 认证**：插件 HTTP 客户端从 `process.env.PI_WEB_PASSWORD` 计算 `Basic pi:<password>` 头；未设置密码（开发/测试）
  则不带鉴权。不写入日志、不落盘、不展示。
- **D12 测试环境**：在父工程 `logs/20261231-*` 留存阶段证据；在 Windows x64 上用单元/集成测试 + Pi Desktop 实际
  插件安装路径验证；DeepSeek API Key 仅运行时注入，文档/仓库不落盘。上游 PR 测试夹具（`relocate-route.test.mjs` 等）
  的语义迁移为插件测试用例。

## 5. 目标 / 非目标 / 反目标

**目标**
- 会话/项目迁移的全部数据安全语义与 PR 一致（id 不变、历史不改写、运行中阻止、空闲 wrapper 关闭、引用同步、隐藏说明可选、预演一致）。
- 作为插件可安装、可启停、可卸载；UI 跟随主题/locale；配置根不污染 `~/.pi` 插件发现路径。
- 只改父工程（`specs/205-*`、`plugins/pi-plugin-session-relocate/`），子模块保持 pristine。

**非目标**
- 不给插件平台新增槽位/契约；不重建 pi-desktop 安装包。
- 不实现 PR 的侧栏右键/组菜单入口与 AppShell 自动重选。
- 不实现迁移撤销、不监听目录变更、不持久化 Project 实体、不重写历史路径文本、不自动复制项目信任。

**反目标（做了即失败）**
- 迁移后 session id 改变 / 历史 entries 被重新序列化 / 丢失；
- 运行中的会话被替换文件；
- 迁移到猜测/不存在的目录；
- 插件代码写死测试凭据或把凭据写入日志/文档；
- 污染 `pi-web` / `pi-desktop` 子模块工作树。

## 6. 风险与对策

| 风险 | 对策 |
|---|---|
| pi-web 内部全局符号随版本变化 | 明确基线 v0.26.1 + 集中 `runtime-bridge.js`；缺失时 `runtime-unavailable` 明确拒绝，不做半吊子写入；README 标注兼容基线 |
| 开发态 `PI_DESKTOP_DEV_SERVER` 使插件宿主与 pi-web 不在同进程 | 文档声明运行时桥仅在生产（in-process Next）成立；测试用同进程 harness；本地 dev 跨进程场景返回明确错误 |
| 大文件迁移内存占用 | 首版按 PR 语义整文件读写（与现有 pi-web 一致）；设置文件大小上限提示（如 >64 MiB 警告/拒绝可后续加） |
| 项目批量部分失败 | 逐文件预检全部通过后才写盘；写盘阶段失败保留已完成项并返回部分结果/错误，便于重试（与 PR 一致） |
| 侧栏刷新有 2.5s 延迟，当前会话需重选/刷新 | 面板结果区明示；侧栏轮询由 `__piSessionListGeneration` 递增触发 |
