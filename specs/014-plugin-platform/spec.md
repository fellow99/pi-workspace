# 014 — 插件机制（plugin-platform）功能规格

> **需求编号:** 014-plugin-platform · **需求名称:** 插件机制
> **Status:** Implemented（P1 契约 + desktop 端到端；第二轮更新：插件维护界面整合 / 面板重开入口 / Windows npm 安装修复）
> **设计依据（权威）:** 父工程 [`../../docs/014-插件机制.md`](../../docs/014-插件机制.md)（方案 C：pi-web 单一通用补丁 + 壳私有 Node 宿主 + marker 路由）
> **涉及工程:** 父工程 / pi-desktop / pi-desktop-ark / pi-desktop-android
> **编号说明:** 父工程 `0XX` = 公共模块，本需求为**跨工程公共模块**，故用 `014`；各子工程同名目录记录本端落点与验证状态。

---

## 1. 目的与范围

### 1.1 目的

建立**本工程专用**插件机制：一个 npm/git 包（manifest 带 `PiDesktop` 标记）即可同时提供

1. **Node 后端**（常驻、跨会话、可访问壳能力）；
2. **pi-web 前端 UI**（右侧面板标签页）；
3. **pi-web 设置分区**（声明式表单或自绘），

三者共用一条**同源 HTTP invoke + SSE** 通道与一份壳私有配置。

**不是** pi 的扩展机制、**不用** pi-web 的 web cards：契约自订（`PluginHostAPI`），marker 走 `package.json` 顶层 `PiDesktop` 键。

### 1.2 范围

**包含（本轮 P1 + 第二轮更新）**

- 契约 v1：manifest schema、`PluginHostAPI`、UI 模块 API、网关协议、权限枚举。
- 共享宿主包 `@fellow99/pi-desktop-plugin-host`（manifest/config/registry/installer/host/gateway/logs）。
- pi-web 补丁 `P014-1`：`/api/platform-plugins/**` 路由、插件注册表、面板标签页槽、设置分区**注册表化**、声明式设置表单、i18n ×7。
- 三端接线：desktop（Electron 主进程，支持 isolated）、ark/android（进程内 Node，仅 inprocess）。
- 一个示例插件 `hello-plugin`（随 desktop 仓库 `packages/`，不入产品包）。
- 介绍文档更新：`README.md`、`README_zh.md`、`pi-desktop-website/index.html`、`index_zh.html`。
- **第二轮更新**：`Settings › 插件` 维护界面混合 pi 包与平台插件（新增「平台」保存目标、列表混合枚举、平台插件详情/启停/删除走 `/api/platform-plugins` 流程）；右侧面板标签栏新增「插件」重开入口；Windows 下平台插件 npm 源安装修复 `spawn npm ENOENT`。

**不包含**

- 插件市场 / 索引 / 审核 / 签名（沿用 Q7 先例：不做重复建设）。
- `PiDesktop.settings.ui` 自绘设置模块（声明式 `fields` 已覆盖本轮需求；自绘留 v2）。
- 侧栏分区槽（`SessionSidebar`）——本轮只做面板标签页 + 设置分区。
- 插件跨机同步、插件间 RPC 权限隔离（事件总线本轮为同进程广播）。
- 修改 pi / pi-web 既有界面行为（插件只「加槽位」）。

### 1.3 反目标（做了即失败）

- 插件 UI 走运行时 DOM 注入；
- 插件跑在渲染进程（nodeIntegration）；
- Node↔UI 引入自定义协议或裸 socket（服务端必须进程内直调）;
- 每个插件各自携带 pi-web 补丁。

---

## 2. 功能需求（FR-014-*）

### 2.1 契约与标记

- **FR-014-001** 插件必须是一个 npm 包 / git 仓库 / 本地目录，`package.json` 顶层含 `PiDesktop` 对象。
- **FR-014-002** `PiDesktop.contract` 必须存在且为整数；宿主只接管 `contract === 1` 的包；其它值 MUST 视为「非本工程插件」忽略并记 WARN，MUST NOT 报错中断。
- **FR-014-003** `PiDesktop` 支持字段：`contract`、`node`、`ui`、`settings{title,fields[],ui?}`、`slots[]`、`permissions[]`、`runtime`、`description`。未知字段 MUST 忽略（向前兼容）。
- **FR-014-004** `slots` 只接受 `panel` / `settings`；其它值非法 → 安装时校验失败。
- **FR-014-005** `settings.fields[]` 每项：`key`、`type`（`string`|`number`|`boolean`|`select`|`password`）、`label`，可选 `placeholder`/`default`/`options[]`/`description`。密钥类 MUST 用 `password`。
- **FR-014-006** 安装目录 MUST 隔离于 pi 的发现路径（`<configRoot>/plugins-install/<id>/`），使 pi 的扩展自动发现不会看到它们（零上游改动）。

### 2.2 宿主与生命周期

- **FR-014-010** 宿主 MUST 在 pi-web 服务就绪后启动；MUST NOT 阻塞主流程（失败只记日志）。
- **FR-014-011** 插件生命周期：`load`（import + 调用默认导出）→ `activate` → 运行 → `deactivate` → `unload`（调用 `host.onShutdown` 注册的清理，超时 1.5 s 后强制终止）。
- **FR-014-012** 禁用/卸载 MUST 使三部分同时消失：Node 侧停止、面板标签页消失、设置分区摘除。
- **FR-014-013** 单个插件加载失败 MUST NOT 影响其它插件或宿主本身。
- **FR-014-014** 宿主 MUST 纳入应用退出链，退出前 stop 所有插件（无残留子进程）。
- **FR-014-015** `host.spawn.node(args, opts?)`（权限 `spawn.node`）：以 argv 数组（无 shell）拉起独立进程，返回句柄 `{pid, output(), kill(), onExit()}`；宿主跟踪全部句柄，插件停用/卸载时 MUST 自动 kill（无残留子进程）；isolated 下未申报 MUST 硬拒 `permission_denied`，inprocess 只申报/告警；宿主未注入执行器（ark/android）MUST 返回 `capability_unavailable`。

### 2.3 运行模式（进程内 / 独立进程）

- **FR-014-020** 两种模式 MUST 都支持，且**插件代码逐字相同**（宿主 API 为代理对象）。
- **FR-014-021** desktop（Electron）MUST 支持 `isolated`（`utilityProcess.fork`，退路 `fork(process.execPath, {env:{ELECTRON_RUN_AS_NODE:'1'}})`）。
- **FR-014-022** ark / android MUST 只支持 `inprocess`；遇到 `runtime: "isolated"` MUST 降级并记 WARN。
- **FR-014-023** `runtime: "auto"`（默认）→ 支持则 isolated，否则 inprocess。
- **FR-014-024** `isolated` 模式下，网关 MUST 按 manifest `permissions` 白名单拒绝未申报的 `method`，返回 `permission_denied` 并记 WARN。
- **FR-014-025** `inprocess` 模式下 MUST 只做申报/展示/告警；文档 MUST 明示此时权限不可强制。

### 2.4 通信机制

- **FR-014-030** UI → 宿主：`POST /api/platform-plugins/<id>/invoke`，体 `{method, params}`，返回 `{result}` 或 `{error:{code,message}}`；须与其它 route 同鉴权口径。
- **FR-014-031** 宿主 → UI：`GET /api/platform-plugins/events`（SSE），事件 `{plugin, channel, data}`；单条数据上限 64 KiB，超出 MUST 截断并报 `payload_too_large`。
- **FR-014-032** 宿主与 pi-web 路由 MUST 为**进程内函数调用**（不引入端口/协议）。
- **FR-014-033** 插件 UI 模块经 `GET /api/platform-plugins/<id>/ui` 提供：root 约束（realpath 防逃逸）、`.js/.mjs/.ts/.mts`、2 MiB 上限、mtime 缓存、禁止越出插件目录。
- **FR-014-034** `GET /api/platform-plugins` MUST 返回已装插件清单（id/name/version/slots/settings schema/状态/runtime），MUST NOT 返回 secrets 明文。
- **FR-014-035** `PluginHostAPI.piwebBaseUrl`：内嵌 pi-web 同源基址只读字符串（启动期常量，无权限门槛）；inprocess 随 host 对象给出，isolated 经 worker 握手注入；纯新增字段，contract 1 向后兼容。

### 2.5 UI 槽位

- **FR-014-040** 面板标签页：插件声明 `slots` 含 `panel` 且存在 `ui` → AppShell 的标签栏出现 `plugin:<id>` 一项，内容为沙箱 iframe（`sandbox="allow-scripts"`，无 `allow-same-origin`，CSP `default-src 'none'; connect-src 'none'`）。
- **FR-014-041** 设置分区：插件声明 `settings` → `SettingsPanel` 分区列表出现一项，排在 `mcp` 之后；渲染使用 pi-web 自身 `SettingsUi` 组件（声明式字段），MUST NOT 使用 iframe。
- **FR-014-042** 设置分区 MUST 复用既有骨架：`sectionHost` 挂载语义、手机端三级导航、`dirtySectionsRef` 关闭确认、`setLastSettingsSection` 持久化。
- **FR-014-043** 插件 UI 主题 MUST 跟随应用主题（`WebCardFrame` 的 18 个 CSS 变量），locale MUST 透传。
- **FR-014-044** 分区文案 MUST 支持 en / zh-CN / zh-TW / ko / ru / ar / fr（`plugins.*` 基础键；插件标签文本由 manifest 提供）。
- **FR-014-045** 无插件或无宿主时，界面 MUST 与现状一致（不出现空入口）。
- **FR-014-046** 关闭插件面板标签后，右侧面板标签栏 MUST 提供「插件」入口/菜单，列出所有 `enabled` 且声明 `panel` 槽的插件；点击 MUST 调用 `reopenPluginPanelTab(pluginId)` 清除本页 `closedTabs` 记录并恢复/选中 `plugin:<id>` 标签页。`closedTabs` MUST 仅存于当前页面内存、不持久化；无此类插件时 MUST NOT 显示空入口。
- **FR-014-047** `Settings › 插件` MUST 将 Pi Desktop 平台插件（`GET /api/platform-plugins`）与 pi 包（`GET /api/plugins`）混合展示：左侧列表 MUST 包含「平台」分组枚举所有平台插件；详情 MUST 标识为平台插件并展示版本/状态/描述/ID/槽位/权限/运行模式；平台宿主不可用（接口 503/失败）时 MUST 静默省略平台分组且不影响 pi 包列表。
- **FR-014-048** 「添加插件」的保存目标 MUST 除「全局」「项目」外增加「平台」：选择「平台」后 MUST 指向平台注册表（desktop 为 `~/.pi-desktop/plugins.json`）并走 `POST /api/platform-plugins` 的 `install` 流程（源语法 `npm:`/`git:`/本地路径）；MUST 给出安装引导文案（pi 包与平台插件区分）；选择全局/项目 MUST 保持走 `/api/plugins`。
- **FR-014-049** 平台插件详情中的启停 MUST 走 `POST /api/platform-plugins {action:"setEnabled"}`，删除 MUST 走 `DELETE /api/platform-plugins/<id>`（默认保留插件配置目录）；安装/启用/禁用/删除后 MUST 刷新平台插件注册表、右侧面板标签与设置分区。

### 2.6 配置持久化

- **FR-014-050** 配置根：desktop = `~/.pi-desktop/`；ark = `<context.filesDir>/pi-desktop/`；android = `<filesDir>/pi-desktop/`。
- **FR-014-051** 布局：`plugins.json`（安装注册表）、`plugins/<id>/config.json`、`plugins/<id>/secrets.json`、`plugins/<id>/data/`、`plugins-logs/<id>.log`。
- **FR-014-052** 写入 MUST 单一写入者（宿主）+ 原子（临时文件 + rename）+ `0o600`。
- **FR-014-053** `config.json` 形状 `{schemaVersion, updatedAt, values{}}`；值 MUST 按 `fields` 的 type 校验，未知 key 丢弃 + WARN；单文件 ≤ 512 KiB。
- **FR-014-054** `password` 字段 MUST 落 `secrets.json`；读取接口 MUST 只返回 `{hasValue:true}` 或掩码，MUST NOT 回显明文。
- **FR-014-055** `GET/PUT /api/platform-plugins/<id>/config` MUST 走同一串行队列；写入后 MUST 广播 `config.changed` 事件。
- **FR-014-056** 卸载默认保留 `plugins/<id>/`（配置与数据）；卸载接口 MUST 支持 `purge: true` 显式删除。

### 2.7 安装

- **FR-014-060** 源语法沿用 pi：`npm:<spec>`、`git:<url>[@ref]`、本地路径。
- **FR-014-061** 安装后 MUST 校验 manifest（marker + contract + slots/fields 合法性）；不合格 MUST 拒装并给出可读错误。
- **FR-014-062** `plugins.json` 记录 `{id,source,version,enabled,runtime,installedAt,manifestHash}`；MUST 原子写。
- **FR-014-063** 启停/卸载 MUST 热生效（无需重启应用）。
- **FR-014-064** 依赖安装 MUST 使用原生 npm/git（不内嵌便携运行时）。
- **FR-014-065** Windows 下安装器执行 npm 源 MUST 通过 `cmd.exe /d /s /c`（或等效方式）正确执行 `npm.cmd` 并正确引用含空格/特殊字符的路径与参数，MUST NOT 因直接 `execFile("npm")` 查找 `npm.exe` 报 `spawn npm ENOENT`；非 Windows 平台 MUST 保持直接 `execFile` 行为。

---

## 3. 非功能需求

- **NFR-014-001 零上游 fork**：pi-web 改动只经 `patches/<tag>/` 构建期补丁（幂等 → 往返 SHA-256 → 构建后回退）；`../pi`、`../pi-web` 在构建窗口外保持 pristine。
- **NFR-014-002 零上游发现冲突**：插件安装根与 pi 的 `agentDir` 完全分离。
- **NFR-014-003 安全**：插件等同本机代码执行；isolated 下网关硬拒未申报能力；日志 MUST 脱敏（token/password/*secret*）。
- **NFR-014-004 稳健**：任一插件异常不得拖垮宿主或主进程；配置损坏按「无配置」处理（WARN，不抛）。
- **NFR-014-005 体积**：宿主包 ≤ 400 KB（编译后，不含依赖）；pi-web 补丁 ≤ 3000 行（第二轮更新后当前约 2773 行）。
- **NFR-014-006 三端同构**：契约单源；端差异只在适配层（native bridge / runtime 支持）。

---

## 4. 关键实体

| 实体 | 说明 |
|---|---|
| `PiDesktopManifest` | `package.json#PiDesktop`（contract/node/ui/settings/slots/permissions/runtime） |
| `PluginRecord` | `plugins.json` 条目（id/source/version/enabled/runtime/installedAt/manifestHash） |
| `PluginHostAPI` | 插件 Node 入口收到的 `host`：`config`/`events`/`native`/`piweb`/`piwebBaseUrl`/`spawn`/`log`/`onShutdown`/`manifest` |
| `PluginUiApi` | UI 模块收到的 `ctx`：`invoke`/`on`/`emit`/`theme`/`locale`/`close` |
| `GatewayMessage` | `{id,method,params}` / `{id,result}` / `{id,error}` / `{channel,data}` |
| `Permission` | `native.dialog`/`native.notification`/`native.clipboard`/`native.shell-open`/`native.window`/`piweb.api`/`agentdir.read`/`agentdir.write`/`fs.read`/`fs.write`/`net.outbound`/`config.own`/`spawn.node` |

---

## 5. 验收场景

- **S1 三合一插件**：装一个同时声明 node + ui + settings 的插件 → 面板标签页可用、设置分区可改值且后端收到 `config.changed`、后端 `emit` 能刷新面板。
- **S2 槽位边界**：插件不能改既有聊天/侧栏/设置分区（无对应槽）。
- **S3 双模式等价**：同一插件在 `inprocess` 与 `isolated` 下行为一致（desktop）。
- **S4 权限硬拒（isolated）**：调用未申报的 `native.dialog` → `permission_denied`，插件不崩。
- **S5 降级（移动端）**：`runtime:"isolated"` 在 ark/android 上降级为 inprocess + WARN。
- **S6 隔离**：安装后 `~/.pi/agent/extensions` 不被写入；pi CLI 不受影响。
- **S7 配置卫生**：`password` 字段不出现在 `config.json`；API 不回显明文；文件 0600。
- **S8 卸载**：禁用 → 三部分同时消失；卸载保留配置；`purge` 删除。
- **S9 单插件故障隔离**：坏插件加载失败，其余插件与应用正常。
- **S10 构建**：desktop `prepare-next`（含补丁应用/往返/回退）+ `next build` + `tsc` 通过；`../pi-web` 构建后 `git status --porcelain` 为空。
- **S11 文档**：四份介绍文档反映新机制。
- **S12 平台插件维护界面**：`Settings › 插件` 中「添加插件」可选「平台」并安装平台插件；左侧列表混合显示平台分组；平台插件详情有平台标识，启停/删除走平台接口；平台宿主缺失时界面与仅 pi 包时一致。
- **S13 面板重开**：关闭插件面板后，右侧面板标签栏「插件」菜单列出已启用且声明 `panel` 槽的插件；点击即恢复并选中 `plugin:<id>` 标签；页面重载后已关闭标签也恢复。
- **S14 Windows npm 安装**：Windows x64 下通过插件界面安装 `npm:` 源平台插件成功，无 `spawn npm ENOENT`，安装目录与注册表正确。
- **S15 回归**：既有 pi 包安装/启停/删除与范围选择行为不变；补丁往返校验后 `../pi-web` 保持 pristine。

---

## 6. 依赖

- pi-web **v0.21.0**（补丁基线）、pi **v1.8.0**。
- `@fellow99/pi-desktop-plugin-host`（本需求新建，位于 `pi-desktop/packages/plugin-host/`，三端以 `file:` 兄弟路径依赖，与既有「兄弟目录强依赖」策略一致）。
- Electron 43.7.9（desktop）提供 `utilityProcess`；ark/android 只有进程内 Node。

## 7. 假设与约束

- 假设：插件作者接受「等同本机代码」的信任模型（与 pi 扩展同级）。
- 约束：`../pi-web` 补丁必须按 tag 生成；升级 pi-web 需按 rebase 纪律重放。
- 约束：本轮不做功能测试（用户安排「功能测试待安排」）；以构建通过 + 单元测试 + 代码评审为交付门槛。

## 8. 本轮交付状态

| 项 | 状态 |
|---|---|
| 契约 v1 + 宿主包 + 网关 | ✅ 实现 + **54 个单测**（isolated 传输探测、权限硬拒、密钥隔离、事件 64 KiB 降级、mtime 缓存、realpath 越界拒绝） |
| pi-web 补丁 P014-1 | ✅ 生成并验证（apply → 往返 → build → 回退） |
| desktop 接线 | ✅ 实现 + 类型检查 + 构建 |
| ark / android 接线 | ✅ 适配层代码 + `assemble-payload` 投放宿主包；APK/HAP 构建需重装载荷 ⬜ |
| 功能测试（Windows x64 本机） | ✅ **80/80 通过**：单元 56 + 集成 18（HTTP）+ UI 6（Playwright 真实浏览器）；证据 `pi-desktop/logs/20261210-1/`（`logs/` 为仓库忽略目录，本地留存） |
| 反向需求增补（20261211）：`host.piwebBaseUrl` + `host.spawn.node` | ✅ 已实现：单测 60/60（新增 TC-016/016b/017/018 双模式等价、权限硬拒、未注入降级）+ desktop 接线（utilityProcess wrapper 执行器）+ R2 真机 spike 结论（ELECTRON_RUN_AS_NODE 在 Electron 43.7.9 失效，已文档化并改走 spawn 注入） |
| 第二轮更新（2027-01-02）：`Settings › 插件` 平台插件整合、面板重开入口、Windows npm 安装修复 | ✅ 已完成并通过 host/pi-desktop 构建 + Windows x64 VM（docker windows-x64）功能验证（详见 `tasks.md` T9 与 `logs/20270102-2-plugin-platform-r2/`） |
| 打包态 / Electron `utilityProcess` 真分支 / 移动两端 | ⬜ 待安排（本会话自身即 pi-desktop，无法启动第二实例） |

---

## 9. 第二轮更新（2027-01-02）

### 9.1 背景

1. 仓库存在两套插件机制：pi 包（`~/.pi/agent/settings.json#packages` → `/api/plugins`）与 Pi Desktop 平台插件（`~/.pi-desktop/plugins.json` → `/api/platform-plugins`）。此前平台插件没有维护界面，用户容易把平台插件误装为 pi 包（只显示已安装但不生效）。
2. 平台插件的右侧面板标签被关闭后（`closedTabs` 当前页内存），界面没有重新打开入口。
3. Windows 下通过插件界面安装 `npm:` 源时，安装器直接 `execFile("npm")`，Electron 主进程中找不到 `npm.exe`（系统仅 `npm.cmd`），报 `spawn npm ENOENT`。

### 9.2 本轮新增/变更需求

- **FR-014-046**：右侧面板标签栏「插件」入口/菜单 + `reopenPluginPanelTab(pluginId)` + 选中 `plugin:<id>`；`closedTabs` 仅本页内存。
- **FR-014-047**：`Settings › 插件` 混合展示平台插件（左侧「平台」分组、详情标识、平台宿主不可用时静默省略）。
- **FR-014-048**：「添加插件」保存目标增加「平台」并走 `POST /api/platform-plugins` install 流程 + 引导文案；全局/项目保持 pi 流程。
- **FR-014-049**：平台插件详情启停/删除走平台接口，操作后刷新平台注册表与 UI 槽位。
- **FR-014-065**：Windows npm 安装执行 `npm.cmd` 修复。
- 其余 FR 回归保持不变；接口路径统一以 `/api/platform-plugins/**` 为准（历史文本中的 `/api/plugins` 指代已修正）。

### 9.3 交付物

- 父工程：`specs/014-plugin-platform/*`、`docs/014-插件机制.md`
- pi-desktop：`packages/plugin-host`（installer 修复 + 单测）、`patches/v0.27.0/0001-plugin-platform.patch`、`specs/014-plugin-platform/spec.md`、`patches/README.md`
- pi-desktop-ark / pi-desktop-android：`patches/v0.27.0/0000-plugin-platform.patch`（与 desktop 同一份 PI014-1 补丁）、`specs/014-plugin-platform/spec.md`
