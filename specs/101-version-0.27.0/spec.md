# 101-version-0.27.0 — 版本更新：0.27.0

> 需求编号：`101-version-0.27.0` · 需求名称：版本更新：0.27.0 · 状态：已发布（四端本地构建 + VM/容器验证通过；四子工程已打 tag `v0.27.0` 并推送；CI/Release 全绿，Release 资产已发布）
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.27.0
> 日期：2027-01-01

## 1. 背景与基线

| 上游 | 固化 tag | commit | 分支 | 本轮变化 |
|---|---|---|---|---|
| `pi` | `v1.12.0` | `145f6b3a1f9239e82e587ad60a17290227ae1b55` | `Branch_v1.12.0` | 与上轮持平（未移动） |
| `pi-web` | `v0.27.0` | `5b5b6ff0935f74289488d097ea9d85a43f577dc6` | `Branch_v0.27.0` | 上轮 `v0.26.1` → 本轮 `v0.27.0`（177 提交 / 528 文件 / +28098 −3452） |

涉及工程：`pi-desktop`、`pi-desktop-ark`、`pi-desktop-android`、`pi-desktop-website`（+ 父工程 README 与子模块指针）。
分支纪律：**不改动分支**（四个子工程均在当前 `main` 分支工作，不新建分支）。
`pi-desktop-hos` 已停止维护并从父工程移除，不在本轮范围。

## 2. 上游 v0.27.0 功能要点（release notes 摘要）

### 2.1 新增与重点能力

- **手机远程访问（测试版）增强**：连接速度大幅提升、会话提醒、无直连时默认节点中转、电脑列表显示直连/中转与延迟、设置自动同步；需要上游桌面版 0.27.0 + 安卓应用 0.10.0（上游自有打包器，非本工程壳）。
- **性能大幅提升**：长会话主线程占用下降（1500 步任务 51% → 13%）、会话打开更快、多任务启动更快、多标签页不再卡顿、搜索更快、终端输入更流畅、大文件夹/长文件/宽表格浏览更快。
- **通知增强**：覆盖所有会话、页面打开时不再依赖浏览器厂商推送服务、通知显示回复开头。
- **远程桌面插件** `@agegr/pi-remote-desktop`（上游 example / npm 包）。
- **建议的下一条消息**（`pi-next-prompt` 等扩展建议显示在空输入框，Tab 填入）。
- **复制会话到其他项目**、**项目文件夹移动/改名后关联到新位置**、**编辑指令文件与提示词模板**、失败回复下方**重试**按钮。
- 模型列表按 provider 折叠、搜索支持多词；折叠代码块保留前三行；回复文字可拖入输入框；网络代理关闭后记住地址；会话长时间断线显示「正在重新连接…」。
- 新增**法语**界面（`lib/i18n/messages/fr.ts`）与繁体中文 README。
- 补充 PDF 页面片段 e2e、公开 `bin/pi-web-options.js` IPv6 hostname 规整、`next.config.ts` 关闭 `agentRules`/`experimental.agentUpgrade`。

### 2.2 关键修复

- 桌面版检查更新不再受 GitHub API 次数限制（#2397）。
- 同一主机 https + http 不再反复回到登录页（#2476：新增 `pi_web_session_http` cookie，`hasValidWebSession` 同时接受两个名字）。
- 部分图片读取失败时其他图片不丢失（#2604）。
- 过程详情折叠保持阅读位置；断线重连旧数据不覆盖已恢复会话；扩展界面占满聊天区域。
- Windows 路径/文件引用/插件开关改进（#2488/#2492/#2574/#2577）；引用块中代码块与公式改进。
- 分支/文件夹选择器/会话搜索键盘操作（#2507/#2533/#2597/#2599）；减弱动态效果时停止持续动画。
- 上游无破坏性 API/依赖变更：`pi` 系依赖仍为 `1.12.0`、`next` 仍为 `16.5.1`、`node-pty` 仍为 `1.2.0-beta.15`、`engines.node` 仍为 `>=22.19.0`。

## 3. 与四壳的冲突评估

> 方法：在 pristine `pi-web@v0.27.0` detached worktree 上顺序 dry-run 当前 `patches/v0.26.1/` 补丁；逐文件比对上游改动面与补丁所有权文件；核对壳源码/测试对上游接口的依赖。

### 3.1 需手工处理的补丁冲突（共 2 个文件、10 个 patch hunk）

| # | 文件 / 工程 | 上游变更 | 我方补丁 | 性质 | 建议处置 |
|---|---|---|---|---|---|
| C1 | `components/DirectoryPicker.tsx`（ark/android `0005-directory-picker.patch`） | #2597 键盘焦点与方向键导航（path 输入框/列表）、Escape `stopPropagation`、加载/错误提示移出滚动列表、`busy` 时禁用行、`aria`/键盘可达性 | 重写选择器：去掉手动路径输入（根围栏，FR-203-007）、新增主目录 Tab（`roots`）、权限 403 流程、截断提示、默认目录名 | **语义冲突（设计取舍）**：上游为路径输入框加键盘导航，我方补丁刻意删除路径输入框 | 保留我方根 Tab/围栏/权限设计；移植上游列表方向键/Home/End 导航、Escape 处理、错误提示移出滚动区、`busy` 禁用、`aria` 属性到新结构（不恢复手动路径输入） |
| C2 | `app/api/cwd/browse/route.ts`（ark/android `0002`/`0003`/`0005`） | 新增 `isPermissionError()`：GET 遇到 EACCES/EPERM 回 403，POST 统一权限错误判定；保留「目录不存在」404 语义 | 声明根浏览（`?root=`）+ picker contract + 权限 403 流程 + hdc/adb 路径别名 + 创建目录自动去重 | **上下文冲突**（语义可合并） | 保留我方 roots/contract/permission 流程与路径别名；在通用 path 分支采用上游 `isPermissionError`，EACCES/EPERM → 403，其余不存在 → 404 |

### 3.2 新语言包（`fr.ts`）导致 i18n 键集不完整

- 上游 v0.27.0 新增 `lib/i18n/messages/fr.ts` 并注册为第 7 个 locale；`lib/i18n/types.ts` 将 `Locale` 扩为 `"en" | ... | "fr"`，`frLocale` 以 `LocalePlugin` 约束；`registry.test.mjs` 强制**所有非 en 语言包键集与 en 完全一致且占位符一致**。
- 我方补丁新增的键（`plugins.loading/apply/applying/applied/show/hide/secretSet` 七键 + `directoryPicker.rootsLabel/truncatedNotice/defaultDirectoryName/permissionNeededTitle/requestPermission/refreshList` 六键）**未出现在上游 fr.ts**。
- 若不补 fr.ts：`next build` 类型检查失败 + `registry.test.mjs` 失败。
- 建议处置（机械、无行为损失）：在相应补丁中同步把新增键补入 `fr.ts`（按上游法语术语风格提供法语译文/占位符一致），并在 `patches/v0.27.0/` 重新生成补丁；验证七语言包键集一致。

### 3.3 无冲突（干净应用 / 不涉及）

| 项 | 评估结论 |
|---|---|
| `0000/0001-plugin-platform.patch`（desktop/ark/android） | 对 pristine v0.27.0 **干净应用**；需按 §3.2 补 `fr.ts` 七键；`AppShell.tsx`/`SettingsPanel.tsx`/其他 i18n 文件上游有改动但 hunk 上下文仍匹配 |
| `0008-system-back.patch`（ark/android） | **干净应用**；与上游 AppShell 改动无重叠 |
| `0001-terminal-capability-unsupported.patch`（ark/android） | **干净应用**；上游终端改动未触及 `app/api/terminal/route.ts` / `lib/terminal-capability.ts` |
| `lib/directory-browser.ts` | 上游仅 `normalizeDirectory` 新增「去除 Explorer 复制路径首尾双引号」；我方在文件其他位置新增 roots/fence/自动去重，合并保留两者（v0.27.0 上可应用，需合并后复核） |
| 上游桌面版/手机远程访问/远程桌面插件/Windows/macOS 打包器改动（`packaging/**`、`examples/**`、`.github/workflows/*-app.yml`） | 四壳**不消费**上游打包器，无冲突 |
| `next.config.ts` 新增 `agentRules: false` / `experimental.agentUpgrade: false` | 无冲突（仅影响 `next dev` 行为与升级提示） |
| `bin/pi-web-options.js` IPv6 hostname 规整 | 四壳进程内 `startServer` 不经过该 CLI 入口，无影响 |
| `lib/web-auth.ts` + `app/api/web-auth/route.ts` + `proxy.ts` 双会话 cookie | 桌面壳注入 `pi_web_session` 仍被 `hasValidWebSession` 接受；移动端 loopback 免密（`PI_WEB_PASSWORD` 未设）不受影响；`/api/web-auth` 探针仍可用。**测试阶段验证登录/首屏** |
| `public/sw.js` Web Locks 判断通知前台会话 | 不影响壳加载；移动端 WebView/ArkWeb 无 Service Worker 场景维持原行为 |
| `instrumentation-node.ts` 关闭 stream hubs / page streams | 无冲突（进程退出清理增强） |
| `lib/rpc-manager.ts` 新增 `__piStartingManagers`/`getStartingSessionManager` 等 | 仍保留 `__piStartLocks` / `__piStartRegisteredIds` / `__piStartingSessionCwds` / `getLiveRpcSession` 等符号；`plugins/pi-plugin-session-relocate` 的运行时桥依赖未变（grep 核对） |
| 上游 web-plugins 二进制通道（新 `/api/web-plugins/channel`、`examples/pi-remote-desktop`） | 与壳侧 `platform-plugins`（`/api/platform-plugins`）命名空间独立，未改 `lib/plugin-host-bridge.ts`/`lib/plugin-registry.ts`；无冲突 |

### 3.4 待用户确认的冲突处置口径

1. **C1（DirectoryPicker 语义冲突）**：同意「保留我方根 Tab/围栏/无手动路径输入，移植上游列表键盘导航与可访问性改进」，还是要求保留上游手动路径输入？
2. **C2（browse route 权限错误处理）**：同意合并上游 `isPermissionError`（EACCES/EPERM → 403）与现有 roots/contract/路径别名逻辑。
3. **fr.ts 键补全**：同意为上述 13 个补丁键补齐法语条目（键集与 en 对齐；无法语原文时采用准确法语翻译而非英文占位）。
4. 本轮上游没有取代我方任何补丁：**全部 13 条保留**（desktop 1 / ark 6 / android 6），按 v0.27.0 重新生成到各工程 `patches/v0.27.0/`。

## 4. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop`：清理中间文件 → 补丁 rebase 到 `patches/v0.27.0/`（含 fr 键）→ 版本 0.27.0 → 构建 → tag `v0.27.0` | Windows x64 打包产物 + `smoke-desktop` / `probe-renderer` 通过 |
| D2 | `pi-desktop-ark`：清理 → 补丁 rebase（手工合并 C1/C2 + fr 键）→ 版本 0.27.0 / versionCode 2700 → 构建 → tag `v0.27.0` | HAP 产物 + 载荷版本断言 `pi-web 0.27.0` / `pi 1.12.0` |
| D3 | `pi-desktop-android`：清理 → 补丁 rebase（同 ark）→ 版本 0.27.0 / versionCode 2700 → debug+release 构建 → tag `v0.27.0` | 双 APK + 包内版本断言 |
| D4 | `pi-desktop-website`：`index.html` / `index_zh.html` 版本号与描述更新为 0.27.0（双页镜像、零外部请求）→ 提交 → tag `v0.27.0` | 双页一致 + 版本/补丁口径自洽 |
| D5 | 父 README (`README.md` / `README_zh.md`) 与四个子工程 README：版本号、版本描述更新为 0.27.0 口径 | 文档口径一致 |
| D6 | CI workflow：`pi-desktop` `ci.yml`/`release.yml`、`pi-desktop-android` `build-release.yml`、`pi-desktop-ark` `build-hap.yml` 的 pi/pi-web tag 与 commit 更新 | `PI_REF/PI_SHA` 仍为 `v1.12.0`/`145f6b3a…`，`PI_WEB_REF/PI_WEB_TAG/PI_WEB_SHA` 更新为 `v0.27.0`/`5b5b6ff0…` |
| D7 | Code Review（`requesting-code-review` 派发 reviewer；`receiving-code-review` 逐条核验修复） | `REVIEW_REPORT.md` 归档，无遗留 Critical/Important |
| D8 | Docker 容器测试（`tests/`）：基本功能四件套 + `docs/能力对照清单.md` 相关端侧能力抽测 | `TEST_REPORT.md` 归档；敏感信息不落盘 |

## 5. 约束

- 提交纪律：严格执行 `git-commit` 技能（Conventional Commits 类型：`feat`/`fix`/`docs`/`style`/`refactor`/`perf`/`test`/`build`/`ci`/`chore`/`revert`；只暂存本会话改动；禁 `git add -A`/`git add .`；禁 `--no-verify`）。**提交信息不使用技能类型表之外的前缀**。
- Code Review：按 `requesting-code-review` / `receiving-code-review` 执行。
- 上游只读：不修改 `pi`、`pi-web` 源码；补丁只在构建期幂等应用并在结束后回退（上游工作树保持 pristine）。
- 分支不改动；不推送到远端（除非用户另行要求）。
- 敏感信息（API KEY / 测试 URL / 账号 / 密码 / 凭证）**禁止落盘任何仓库文件/文档/日志**；测试用 API Key 仅通过运行期环境变量或应用内存储注入。
- 版本号：各壳 `0.27.0`，versionCode `2700`（major×10000 + minor×100 + patch = 0 + 27×100 + 0）。


## 6. 执行结果摘要（2027-01-01）

- 补丁：desktop 1 条 / ark 6 条 / android 6 条，全部重出到 `patches/v0.27.0/`；pristine v0.27.0 顺序 apply + 反序 reverse 干净；7 语言包键集/占位符一致；`tsc --noEmit` 通过。
- 构建：Windows `Setup.exe` 355,054,592 B + `smoke-desktop` 10 PASS；Linux x64 交叉打包目录；OHOS 未签名 HAP 138,522,459 B / 调试签名 138,574,546 B（`pack.info` 2700/0.27.0）；Android debug 504,564,553 B / release 未签名 494,225,783 B（`aapt` 2700/0.27.0）。
- 测试：Windows VM 与 Linux x64 容器 `probe-renderer` 均 7/7；四端基本功能四件套（DeepSeek Key / 沙箱工作区 / 文本对话 / 图片分析红圆识别，图片字节一致）全部通过；OHOS/Android 额外验证导出、选择器契约、终端能力边界与 codemode 形态。
- 评审：`requesting-code-review` + `receiving-code-review` 完成，0 Critical / Important 全部修复，见 `logs/20270101-1/REVIEW_REPORT.md`。
- 测试报告：`logs/20270101-1/TEST_REPORT.md`（凭据未落盘）。
- 交付：四子工程更新 README/AGENTS/CI/官网并打本地 tag `v0.27.0`；父工程更新 README/docs/能力对照清单与子模块指针。
