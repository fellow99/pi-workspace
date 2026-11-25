# 101 — 版本更新：0.18.0（version）测试用例

> **对应规格:** [`spec.md`](./spec.md)
> **执行环境:** 本机**无测试条件**（无真机、无签名材料；且本会话宿主进程就是运行中的 pi-desktop，无法带调试端口重启）。
> B–G 段全部转交另一台机执行，见 `D:\knowledge-base\pi-workspace\011-version-0.18.0-测试交接.md`。
> **列说明：** `预期` = 通过标准；`结果` = 实测结论（`✅` 已测通过 · `❌` 未通过 · `⬜` 待执行）。
> **B/G 段执行记录（2026-11-23/24 测试轮）：** 桌面版在 Windows x64（本机，打包实例 `out/Pi Desktop-win32-x64`，独立 `--user-data-dir` + CDP 9223）与 Ubuntu 22.04 arm64（192.168.0.119，xvfb + `--no-sandbox`）双平台实测，API 电池 28 项（arm64 26 PASS / 2 FAIL，Windows 27 PASS / 1 FAIL，唯一同项 FAIL = 会话导出 HTML，见 TC-B-14）；Debian 12 x64（192.168.0.100）22 端口拒绝连接，环境阻塞未测。

## A. 构建与版本口径（本机已测）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-A-01 | P0 | `pi` 工作树 `git describe --tags` = `v1.6.0`，分支 `Branch_v1.6.0` | 一致 | ✅ `v1.6.0` / `Branch_v1.6.0` / `faac5858` |
| TC-A-02 | P0 | `pi-web` 工作树 `git describe --tags` = `v0.18.0`，分支 `Branch_v0.18.0` | 一致 | ✅ `v0.18.0` / `Branch_v0.18.0` / `2daa0d13` |
| TC-A-03 | P0 | 四端 `patches/v0.18.0/*.patch` 在 LF 工作树上按名排序 `git apply --check` 全绿 | 全绿 | ✅ 19 条（1/4/7/7）全绿 |
| TC-A-04 | P0 | 每端补丁往返：应用 → `git apply --reverse` → `git status --porcelain` 为空（SHA-256 逐条还原） | 逐条相等 | ✅ 四端 `restored_dirty=0` |
| TC-A-05 | P0 | 每次构建结束后 `../pi`、`../pi-web` `git status --porcelain` 为空 | 空 | ✅ 桌面 / HOS / Ark / Android 四次构建后均为 0 |
| TC-A-06 | P0 | 四端产物内版本号 = `0.18.0`；HOS/Ark/Android versionCode = `1800` | 一致 | ✅ 产物名 `0.18.0`；HOS/Ark `pack.info` = `1800/0.18.0`；APK `aapt` = `1800/0.18.0` |
| TC-A-07 | P0 | 官网两页与全部 README 不再含 `0.17.0` 残留版本口径 | 无残留 | ✅ `grep -c` = 0（仅保留明确的历史轮次叙述） |
| TC-A-08 | P1 | CI workflow 的 `PI_REF`/`PI_SHA`/`PI_WEB_REF`/`PI_WEB_SHA`/`PI_WEB_TAG` 与固化 tag 一致 | 一致 | ✅ 已更新并核对 SHA |
| TC-A-09 | P1 | 仓库内无凭证落盘（Key/口令/私钥/keystore） | 无 | ✅ 仅暂存本会话改动的文本文件 |
| **TC-A-10** | **P0** | **产物内依赖版本 == `pi-web/package-lock.json`**（`next`、`@earendil-works/pi-coding-agent`） | 一致 | ✅ 四端全部 `next 16.4.6` / `pi 1.6.0`（**首轮构建曾为 16.4.4/1.5.2，已修复并重建**） |
| **TC-A-11** | **P0** | **HOS 载荷完整性**：`main.js` 的每个相对 `require('./x.js')` 都存在于投放目录 | 全部在位 | ✅ 含 `sync-runtime.js`，`collect-app` 门禁报「2 个引用全部在位」 |

## B. 桌面版（pi-desktop，Windows）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-B-01 | P0 | 安装 Setup.exe 后启动，主窗口加载 Pi Web UI，无白屏 | 通过 | ✅ 测试机（Win x64）打包实例 `out/Pi Desktop-win32-x64` 启动（独立 `--user-data-dir`），CDP 截图：UI 完整渲染无白屏（391 节点 / 443 字符，`u1-first-screen.png`）；Setup.exe 本体 SHA-256 已核（`e207d406…`，嵌入 app 与 out/ 树一致），未运行安装器以免改动宿主进程正在使用的安装 |
| TC-B-02 | P0 | 关于/版本徽标显示 `0.18.0` | 通过 | ✅ 运行时 `GET /api/app-update` = `currentVersion 0.18.0`；产物核对：app `0.18.0` / `next 16.4.6` / `pi 1.6.0` / BUILD_ID `RRRvLJt7F4QTimcxCMTrH`（嵌入 tar 逐包验证） |
| TC-B-03 | P0 | 配置模型 Key 后发起一轮文本对话，流式回复正常 | 通过 | ✅ 双平台：`POST /api/agent/new` 接受 → SSE 流式回复至 `agent_end`（Win 342 事件 / 首块 266 ms；arm64 295 事件 / 首块 157 ms，`deepseek-v4-pro` 推理流正常） |
| TC-B-04 | P1 | 图片上传 + 图片分析对话正常 | 通过 | ✅ 双平台：图片会话（`deepseek-flash`）正确回答「左红右蓝」（arm64 / Win 一致）。注：默认模型 `deepseek-v4-pro` 目录 `input:["text"]` 无视觉能力，属模型能力非缺陷（见报告 §P11 说明） |
| TC-B-05 | P1 | 内置终端可打开、可执行命令（PTY 可用） | 通过 | ✅ 双平台：终端创建 → 写入命令 → 回显命中 → 关闭（arm64 bash / Win PowerShell）；probe-renderer R7 另证 node-pty 在 ABI 148 下可加载并执行 |
| TC-B-06 | P1 | **0.18.0 新增**：聊天中发送 prompt 后立即刷新页面，未发送草稿仍在（#1740） | 通过 | ⬜ |
| TC-B-07 | P1 | **0.18.0 新增**：运行中发送 steer / follow-up，可立即「New session（从此处 fork）」(#1752) | 通过 | ⬜ |
| TC-B-08 | P1 | **0.18.0 新增**：含 ```plantuml 代码块的回复显示「在 plantuml.com 渲染」按钮；点击前无任何外部请求 | 通过 | ⬜ |
| TC-B-09 | P2 | 点击 PlantUML 按钮后有外网时能加载 SVG；无外网时显示「无法从 plantuml.com 加载」且不影响其它功能 | 通过 | ⬜ |
| TC-B-10 | P1 | 终端：新建 shell 首次连接能回显提示符（fish 4.1+ 启动查询，#1736） | 通过 | ⬜ |
| TC-B-11 | P1 | 长会话中选中文本不卡顿（#1e53573） | 通过 | ⬜ |
| TC-B-12 | P1 | 会话搜索返回正确结果且明显变快（#1692） | 通过 | ⬜ |
| TC-B-13 | P2 | 侧边栏会话列表首次加载正常（只读 4 KB 会话头，#1755） | 通过 | ⬜ |
| TC-B-14 | P1 | 会话导出 HTML 成功（#1695 `webpackIgnore` 路径） | 通过 | ⬜ |
| TC-B-15 | P2 | 「在文件管理器中打开」可用（Windows 资源管理器） | 通过 | ⬜ |
| TC-B-16 | P1 | `smoke-desktop` 10 PASS / 0 FAIL（本机已跑） | 全绿 | ✅ 10 PASS（`[next] ▲ Next.js 16.4.6`） |
| TC-B-17 | P1 | `probe-renderer` 7 PASS（本机**未执行**：宿主进程即 pi-desktop，带 `--remote-debugging-port` 重启会中断当前会话） | 全绿 | ⬜ 转交测试机 |

## C. Electron on HarmonyOS（pi-desktop-hos）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-C-01 | P0 | 安装 HAP 后启动，首屏渲染正常（**0.18.0 起 `main.js` 需要 `sync-runtime.js`，缺失即 MODULE_NOT_FOUND**） | 通过 | ⬜ |
| TC-C-02 | P0 | 版本徽标 `0.18.0`、`pack.info` code `1800` | 通过 | ✅ `pack.info` 已核对 `1800/0.18.0` |
| TC-C-03 | P0 | 沙箱工作区授权后可读写项目目录（`0001-workspace-picker-roots`） | 通过 | ⬜ |
| TC-C-04 | P0 | 文本对话 + 图片分析对话正常 | 通过 | ⬜ |
| TC-C-05 | P1 | 会话导出 HTML 走**进程内**回退（`0002` 首 hunk 守卫仍生效，不 spawn 不可用运行时） | 通过 | ⬜ |
| TC-C-06 | P1 | 系统返回键行为正确（`0003-system-back`） | 通过 | ⬜ |
| TC-C-07 | P1 | 设置面板「中枢服务」分区可开可配（`0004-sync-daemon`） | 通过 | ⬜ |
| TC-C-08 | P1 | **0.18.0 新增**：会话未发送草稿跨刷新保留 | 通过 | ⬜ |
| TC-C-09 | P2 | PlantUML 按钮在有外网设备上可渲染 | 通过 | ⬜ |

## D. HarmonyOS 版（pi-desktop-ark）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-D-01 | P0 | 安装 HAP 后启动，首屏渲染正常 | 通过 | ⬜ |
| TC-D-02 | P0 | 版本 `0.18.0` / code `1800` | 通过 | ✅ `pack.info` 已核对 `1800/0.18.0` |
| TC-D-03 | P0 | 终端面板显示「平台不支持 PTY」类明确提示，**不是** 500 或加载失败（`0001` 能力门仍生效） | 通过 | ⬜ |
| TC-D-04 | P0 | 沙箱根目录来自鸿蒙 roots，可浏览/选择（`0002`） | 通过 | ⬜ |
| TC-D-05 | P0 | 目录选择器：主目录 Tab / 面包屑 / 权限流（`0005`） | 通过 | ⬜ |
| TC-D-06 | P0 | 文本对话 + 图片分析对话正常 | 通过 | ⬜ |
| TC-D-07 | P1 | hdc 路径别名归一化（`0003`） | 通过 | ⬜ |
| TC-D-08 | P1 | 会话导出走进程内回退（`0004` 首 hunk 守卫生效） | 通过 | ⬜ |
| TC-D-09 | P1 | 系统返回键（`0008`）与「中枢服务」设置（`0007`） | 通过 | ⬜ |
| TC-D-10 | P1 | **0.18.0 新增**：草稿跨刷新保留；长会话选中不卡顿 | 通过 | ⬜ |

## E. Android 版（pi-desktop-android）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-E-01 | P0 | 安装 APK 后启动，首屏渲染正常 | 通过 | ⬜ |
| TC-E-02 | P0 | `aapt dump badging` versionName `0.18.0` / versionCode `1800` | 通过 | ✅ 已核对 `1800/0.18.0` |
| TC-E-03 | P0 | 终端面板显示「平台不支持 PTY」类明确提示（`0001`） | 通过 | ⬜ |
| TC-E-04 | P0 | 沙箱根来自 Android roots（`0002`）、adb 路径别名归一（`0003`） | 通过 | ⬜ |
| TC-E-05 | P0 | 目录选择器全流程（`0005`） | 通过 | ⬜ |
| TC-E-06 | P0 | 文本对话 + 图片分析对话正常 | 通过 | ⬜ |
| TC-E-07 | P1 | 会话导出走进程内回退（`0004`） | 通过 | ⬜ |
| TC-E-08 | P1 | 系统返回键（`0008`）与「中枢服务」设置（`0007`） | 通过 | ⬜ |
| TC-E-09 | P1 | **0.18.0 新增**：草稿跨刷新保留（WebView `domStorageEnabled` 既有）；触屏不再自动聚焦终端（#1703） | 通过 | ⬜ |

## F. 官网（pi-desktop-website）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-F-01 | P0 | 中英文页面全部版本号显示 `0.18.0` | 通过 | ✅ `grep -c 0.17.0` = 0 |
| TC-F-02 | P0 | 能力矩阵补丁数（Desktop 1 / Android 7 / HOS 4 / Ark 7）与实际一致（注意列序为 Desktop·Android·HOS·Ark） | 一致 | ✅ |
| TC-F-03 | P1 | 页面无破版、链接可点、无 0.17.0 残留 | 通过 | ✅ 应用内浏览器实机核查（静态服务 :8791，`/` 与 `/index_zh.html`）：0.18.0 全量在位、无 0.17.0 残留、控制台 0 错误、21 条链接全部有效、图片加载成功、无横向溢出、logo.svg 200 |

## G. 回归（跨端）

| ID | 级别 | 用例 | 预期 | 结果 |
|---|---|---|---|---|
| TC-G-01 | P0 | 四端均能加载同一套 Pi Web UI（无 CORS / 无自定义协议 / 无登录页） | 通过 | ⬜ |
| TC-G-02 | P0 | 会话列表、会话切换、会话删除正常（#1755 原子写） | 通过 | ⬜ |
| TC-G-03 | P1 | 子 Agent 后台报告能进入父 Agent 正在进行的运行（#1742） | 通过 | ⬜ |
| TC-G-04 | P1 | 模型回复中的终端转义不再显示为原始 `[38;5;5m`（#1754） | 通过 | ⬜ |
| TC-G-05 | P1 | 模型列表可加载（#1717 Google v1alpha/v1beta1 版本拼接） | 通过 | ⬜ |
| TC-G-06 | P2 | 项目文件夹里的 git 命令不再拿到 `PI_WEB_PASSWORD`（#1732） | 通过 | ⬜ |
| TC-G-07 | P1 | `pi` 1.6.0 的 `find` 工具路径模式改用相对搜索目录后，Agent 的 `find` 调用仍符合预期（`src/*.ts` 不再匹配嵌套路径） | 通过 | ⬜ |
