# 205 — 插件：工作目录迁移及会话迁移 功能规格

> **需求编号:** `205-plugin-session-relocate` · **需求名称:** 插件：工作目录迁移及会话迁移
> **类型:** 父工程插件模块（2XX）
> **Status:** In Progress
> **涉及工程:** 父工程（`specs/`、`plugins/pi-plugin-session-relocate`）
> **上游参照:** pi-web PR #2570（`feat/session-relocate@862b8967`）+ `specs/014-plugin-platform`
> **设计依据:** [`./design.md`](./design.md) · **技术方案:** [`./plan.md`](./plan.md)

---

## 1. 目的与范围

### 1.1 目的

在 **Pi Desktop 插件机制（plugin-platform contract v1）** 下重新实现「工作目录迁移及会话迁移」：
用户主动把某个会话（及其 subagent / side-chat family）或某个项目下的会话迁移到另一个已存在目录，
会话 id 与历史保持不变，JSONL header `cwd` 与文件位置更新，必要时写入隐藏迁移说明并同步父引用。

### 1.2 范围

**包含**

- 独立插件包 `plugins/pi-plugin-session-relocate/`（`package.json#PiDesktop` manifest、Node 后端、面板 UI、单元测试）。
- 会话迁移 + 项目批量迁移的预演与执行（原地迁移语义，与 PR 一致）。
- 可选隐藏说明（默认不勾选）、family 随迁、运行态保护、父引用改写、项目 UI 状态转移。
- 父工程规格文档（`specs/205-plugin-session-relocate/`）。

**不包含**

- 插件平台槽位/契约扩展（不加侧栏菜单槽、不重建 `pi-desktop` 补丁/安装包）。
- PR 原生的侧栏会话行/项目组菜单入口与 AppShell 自动重选；改用右面板标签页入口（见 design D2/D10）。
- 迁移撤销、目录变更监听、跨浏览器偏好迁移、未落盘 transient 会话迁移、自动复制项目信任。

## 2. 功能需求（FR-205-*）

### 2.1 插件形态

- **FR-205-001** 插件 MUST 为 `plugins/pi-plugin-session-relocate` 下的 npm 包，包名 `@pi-agent-hub/pi-plugin-session-relocate`、版本 `0.1.1`，`package.json` 顶层含 `PiDesktop` 且 `contract === 1`、`slots: ["panel"]`、`runtime: "inprocess"`，`node`/`ui` 入口指向构建产物 `./dist/index.js` / `./dist/ui.js`（落在包根内）。
- **FR-205-040** 包 MUST 提供 `npm run build`（`scripts/build.mjs`）生成 `dist/{index.js,ui.js,src/*.js}`，`files: ["dist"]`、`publishConfig.access: "public"`、`main: "./dist/index.js"`；`dist/` MUST 不提交 Git，`prepack` MUST 先构建。
- **FR-205-041** 发布目标 MUST 为 `https://registry.npmjs.org/`；发布记录（状态/命令/结果/tarball 校验）MUST 回写 `specs/205-plugin-session-relocate/release.md`。
- **FR-205-002** UI MUST 为自包含单文件模块，默认导出 `mount(el, ctx)`，只通过 `ctx.invoke/on/emit/theme/locale/close`
  与宿主交互；MUST NOT 依赖父页面 DOM/网络。
- **FR-205-003** 插件 Node 后端 MUST 以 `host.events.on("ui:<method>", …)` 暴露：
  `ui:catalogue`、`ui:pickDirectory`、`ui:preview`、`ui:relocate`。
- **FR-205-004** 插件 MUST 声明最小权限（`piweb.api`、`native.dialog`、`fs.read`、`fs.write`），日志 MUST 不泄露凭据。

### 2.2 预演（只读）

- **FR-205-010** 选择器支持 `{kind:"session", id}` 与 `{kind:"project", projectKey, sourceRoot?}`；目标 `cwd` MUST 为绝对路径且为已存在目录，否则返回 `cwd-invalid`。
- **FR-205-011** 预演 MUST 只读，不关闭 wrapper、不写任何文件；返回 `RelocationPlan`（source/target、families、members、blockers、defaultSelected）。
- **FR-205-012** 单会话选择 subagent/side 成员时 MUST 返回 `family-member`；会话不存在 `not_found`；项目不存在 `project-not-found`。
- **FR-205-013** 项目批量 MUST 以 projectKey 匹配当前完整会话清单；`sourceRoot` 取匹配会话的 `projectRoot`（回退 selector/首项）；目标与源根路径相同或互相嵌套 MUST 整体拒绝 `target-overlap`。
- **FR-205-014** 项目批量 cwd 映射 MUST 为：等于源根 → `targetCwd`；位于源根下 → `targetCwd + 相对路径`（目标子目录不存在记 `target-missing`）；否则 `newCwd=null` 且 `outside-project`。
- **FR-205-015** 根会话 MUST 携带全部 subagent / side 后代成员（含多层）一起计算；成员目标 cwd 统一取 family 根的新 cwd。
- **FR-205-016** Blocker MUST 覆盖：`running`、`unsaved`、`source-missing`、`target-conflict`、`outside-project`、`target-missing`、`referencing-running`；`same-cwd`/全 noop 记 `noop` 而非阻塞。
- **FR-205-017** 外部引用（未随迁的 fork/subagent 文件）正在运行时 MUST 仅阻塞其引用源所在 family（`referencing-running` 并在 `externalReferences` 展示），不阻塞无关 family。
- **FR-205-018** `defaultSelected` MUST 仅在 `status === "ready"` 为 true；全 noop family 默认不勾选且不阻塞其他项。

### 2.3 执行（原子/安全）

- **FR-205-020** 执行 MUST 重新预演；选中 family 缺失或任一非 ready MUST 返回 `plan-changed` 且不写任何文件。
- **FR-205-021** 任一选中成员（或将被改写的引用文件）自预演后开始运行/启动中 MUST 返回 `plan-changed`，不写任何文件。
- **FR-205-022** 空闲 wrapper MUST 在读取/写盘前关闭并等待完成：子会话优先、根会话其后、外部引用最后；关闭后必须失效对应 SessionManager 缓存。
- **FR-205-023** 写盘前 MUST 完成全部成员内容/目标预检（header id 校验、目标冲突、重复目标路径、幂等半成品判定）；任何一步失败不进入写盘。
- **FR-205-024** 每个被迁移文件 MUST：仅改写第一行 header 的 `cwd`（其余字段保留）；其余历史行逐字节保留；原子写入临时文件 + rename 后删除源文件（跨卷/覆盖安全）；保留源文件权限。
- **FR-205-025** `includeNote === true` 时 MUST 对每个被迁移文件（根 + 子成员）追加一条 `custom_message`：
  `customType: "pi-web:project-relocated"`、`display: false`、`content` 说明旧/新 cwd、`parentId` 为当前 leaf entry id、唯一 `id`、ISO `timestamp`；`false` 或缺省 MUST 不追加任何 entry。
- **FR-205-026** 迁移完成后 MUST 改写所有指向旧文件路径的引用：
  fork/`header.parentSession` 与 `customType === "pi-web:subagent"` 的 `data.parentSessionPath`；只改命中的字段，其余 entries 保持原样；单个引用文件失败记 warning 不阻断已迁移会话。
- **FR-205-027** 执行 MUST 失效会话列表/路径/管理器/项目缓存（可用时）并让目标 cwd 进入 pi-web 允许读取根；返回 `RelocationResult`（moved、updatedReferences、warnings、target 信息）。
- **FR-205-028** 项目批量迁移仅在「本次至少真正移动了一个会话且执行后旧 projectKey 已无剩余会话」时转移项目 UI 状态：
  旧置顶/自定义名/顺序进入新项目，目标已有设置优先保留；`fromKey === toKey` 跳过；失败记 warning。

### 2.4 UI 面板

- **FR-205-030** 面板 MUST 支持模式切换：单个会话 / 项目批量；加载并分组展示当前会话与项目（标题、cwd、成员数/会话数）。
- **FR-205-031** 目标目录 MUST 支持手输与原生目录选择（`native.dialog`），非法/不存在给出可读错误。
- **FR-205-032** 预演结果 MUST 展示 source/target、每个 family 的旧 cwd → 新 cwd、阻塞原因、成员数；仅 ready 项可勾选，提供全选。
- **FR-205-033** 面板 MUST 提供「追加迁移说明」checkbox（默认不勾选）；确认按钮在 busy 或无选中项时禁用。
- **FR-205-034** 执行结果 MUST 展示迁移数量、warning、失败/plan-changed 原因（可重新预演）；成功后面板刷新清单并提示侧栏自动刷新/当前会话需重选或刷新页面。
- **FR-205-035** 文案 MUST 支持至少 en / zh-CN / zh-TW / ko，跟随 `ctx.locale`；视觉跟随主题 CSS 变量。

## 3. 非功能需求

- **NFR-205-001 零上游改动**：不修改 `pi` / `pi-web` / `pi-desktop` 子模块；插件仅依赖现有 plugin-platform contract v1。
- **NFR-205-002 数据安全**：默认不写任何新 entry；运行中/启动中/冲突/未落盘一律拒绝；写前全预检。
- **NFR-205-003 密钥卫生**：`PI_WEB_PASSWORD` 只用于请求头，不落盘、不写日志、不在 UI 展示；文档不出现真实 API Key。
- **NFR-205-004 可诊断**：所有拒绝码与 PR 对齐（`cwd-invalid`、`not_found`、`project-not-found`、`family-member`、`target-overlap`、`plan-changed`、`conflict`、`invalid-request`、`runtime-unavailable` 等）。
- **NFR-205-005 兼容基线**：pi-web v0.26.1（P014-1 补丁）+ `@fellow99/pi-desktop-plugin-host` 0.1.0；进程内桥针对该版本全局符号并在缺失时明确失败。

## 4. 关键实体

| 实体 | 说明 |
|---|---|
| `RelocateSelector` | `{kind:"session",id}` / `{kind:"project",projectKey,sourceRoot?}` |
| `RelocationPlan` | `sourceProjectKey?`/`sourceRoot?`/`targetCwd`/`targetProjectRoot`/`targetProjectKey`/`families[]` |
| `RelocationFamilyPlan` | 根 id、标题、old/new cwd、status(`ready`/`blocked`/`noop`)、blockers、members[]、externalReferences?、defaultSelected |
| `RelocationMemberPlan` | sessionId、kind(root/subagent/side)、oldPath/oldCwd、newPath/newCwd、status、blockers、running、unsaved |
| `RelocationResult` | moved[]、updatedReferences[]、warnings[]、target 信息、source 信息 |
| `PiDesktop` manifest | `contract:1`、`node`、`ui`、`slots:["panel"]`、`runtime:"inprocess"`、`permissions[]` |
| in-process runtime bridge | `__piSessions`、`__piStartLocks`、`__piSmCache`、`__piSessionPathCache`、`__piPathToSessionIdCache`、`__piSessionListGeneration`、`__piProjectCache/__piProjectRefresh/__piProjectCacheGeneration` |

## 5. 验收场景

- **S1 单会话迁移**：面板选择会话 + 目标目录 → 预演 ready → 确认 → 文件搬到目标 session 目录、header cwd 更新、历史字节保留、session id 不变；侧栏 2.5s 内出现于目标项目。
- **S2 隐藏说明**：默认不追加 entry；勾选后每个 family 文件末尾多一条隐藏 `custom_message`，聊天 UI 不显示但进入上下文。
- **S3 项目批量**：选中项目 → 目标目录预演列出各 family（含子目录相对映射/不可映射 worktree 阻塞）→ 勾选子集执行；重叠目标拒绝；旧项目搬空后置顶/名称/顺序转移。
- **S4 运行态保护**：成员运行中/启动中预演 blocked、执行 `plan-changed`；空闲 wrapper 先关闭后写盘；外部引用运行仅阻塞对应 family。
- **S5 父引用**：迁移 fork 源让子 fork 的 `parentSession` 与 subagent metadata `parentSessionPath` 指向新路径。
- **S6 插件契约**：manifest 通过宿主校验；面板标签页出现、内容渲染、跟随主题/locale；幂等/卸载后消失。
- **S7 上游 pristine**：执行测试/构建后 `pi-web`、`pi-desktop` 子模块工作树无改动。
