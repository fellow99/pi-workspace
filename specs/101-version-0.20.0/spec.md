# 101 — 版本更新：0.20.0（version）跨工程功能规格

> **Module:** 101-version-0.20.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-01
> **上游基线:** `pi` v1.7.0（`fb0fe823539f6d04850f6e34748c01f01f212e1f`，轻量 tag，Branch_v1.7.0）· `pi-web` v0.20.0（commit `ef517d7c86c6f2fbc66a901d6ff2f2215f905116`，annotated tag `06b0012e916a188485d5193dc69e2323ca182223`，Branch_v0.20.0）
> **发布 tag:** `v0.20.0`
> **适用范围:** `pi-desktop` · `pi-desktop-hos` · `pi-desktop-ark` · `pi-desktop-android` · `pi-desktop-website`
> **父/子分工:** 本文写**跨工程版本口径与矩阵**；各子工程的升级步骤、补丁、构建证据写在各自提交与 `patches/v0.20.0/`。

---

## 1. 模块概述

### 1.1 目的

把五个工程统一收敛到 `v0.20.0` 基线，并把上游基线升到 `pi` v1.7.0 + `pi-web` v0.20.0。

### 1.2 解决的问题

- **上游 `pi-web` v0.19.0 → v0.20.0**：71 文件，+4089/−988，11 提交。功能要点（逐条冲突评估见 plan §2）：
  - **文件树内管理文件（#1838）**：文件行的 ⋯ 菜单与右键菜单提供「提及 / 下载 / 重命名 / 新建文件夹 / 删除」，
    文件栏新增「新建文件夹」；行拖到文件夹上即移动、拖到输入框插入 `@` 引用；移动与重命名可撤销；
    已打开的文件标签页随之更新（`components/file-tab-state.ts` 新增 `retargetFileTabs` / `dropDeletedFileTabs`）。
    服务端新增 `lib/file-manage.ts`（`mkdir` / `move` / `delete`）+ `app/api/files/[...path]/route.ts` 的
    `MANAGE_TYPES` 分支，权限沿用 `/api/files` 允许列表（`path-security` 的 `isPathWithinRoots` / `realpath` 双校）。
  - **「在文件管理器中打开」移入菜单 + `reveal`（#1838）**：`app/api/open-in-explorer/route.ts` 支持 `{ reveal }`，
    `lib/open-in-file-manager.ts` 新增 `fileManagerRevealCommand()`（darwin `open -R` / win32 `explorer /select,` / linux 打开父目录）。
  - **上传文件夹（含子文件夹，#1840 承接 #1786）**：`<input webkitdirectory>` + 拖放 `webkitGetAsEntry()` 递归；
    上传接口 `upload-check` / `upload` 由 `fileNames` 改为 `paths`（相对路径，保留目录结构）；
    单个上传请求体上限 +16 MiB（`MAX_UPLOAD_REQUEST_BYTES`），总大小仍在浏览器侧先判 100 MB。
  - **扩展斜杠命令参数补全（#1829）**：pi 标准 `getArgumentCompletions(prefix)` 经新 RPC 命令
    `get_argument_completions`（`lib/rpc-manager.ts`）供 `components/ChatInput.tsx` 使用。
  - **批量删除自定义 provider 的模型（#1831）**：设置 › 模型中多选后删除（仅改草稿，保存才写 `models.json`）。
  - **侧边栏行高两档（25425543）**：`hooks/useIsMobile.ts` 新增 `useTouchRows()`（`(max-width: 640px), (pointer: coarse)`），
    `app/globals.css` 引入 `--row-height` 等 CSS token；会话列表与文件树统一两档尺寸，触屏更大。
  - **修复**：子 Agent 关闭 general-purpose 后不再谎称默认类型（#1839）；会话向上翻页后切换会话再切回保留窗口且条目不错位（#1836）；
    正文里裸 `<session-reference>` 不再吞掉后续内容（#1837）；短文件树下拖放提示固定底部。
- **`pi` v1.6.1 → v1.7.0**：1400 文件，+115317/−23832，781 提交。
  - **破坏性**：移除安装遥测 —— `/api/report-install`、`enableInstallTelemetry` 设置
    （`SettingsManager.getEnableInstallTelemetry()` / `setEnableInstallTelemetry()`）与 `PI_TELEMETRY` 环境变量。
  - 新增：终端 program resume（OSC 7577）、codemode `models.generateImages()` 的 `{ aspectRatio, size }`、
    Radius 图像/决策模型入静态目录、`--agent-dir`。
  - 变更：`cloudflare-workers-ai` / `cloudflare-ai-gateway` 默认模型改 `@cf/zai-org/glm-5.3`；
    `ant-ling` 默认模型改 `Ling-3.1-flash`（`thinkingFormat: "ant-ling"` 保留为 `deepseek` 的过渡别名）；
    `qwen4-max-preview` → `qwen4-max`；GitHub Copilot 提示缓存保持。
  - 修复：`models.json` 非法时各模式（print / JSON / RPC / SDK）都从 `createAgentSessionServices().diagnostics`
    报出（pi-web 侧改用 `modelRuntime.getError()` 去重）。

### 1.3 范围

**包含**：五版上游基线一致性（pi v1.7.0、pi-web v0.20.0）；应用版本/versionCode/产物/tag 矩阵；
`patches/v0.20.0/` 重生成与幂等验证；四端清理中间/临时文件；四端构建产物；官网/README/AGENTS 更新；
CI 上游钉住更新；父工程与各子工程 tag `v0.20.0`；构建期冒烟与可执行的真机/打包态验证。
**不包含**：修改上游源码（只允许幂等补丁）；Debian/Ubuntu/macOS 验证（暂缓）；签名 HAP 材料变更；任何 `git push`（推送仅人工执行）。

---

## 2. 需求条目

### FR-101-200-001 上游基线一致性
`pi` 工作树必须位于 `Branch_v1.7.0` / tag `v1.7.0`；`pi-web` 必须位于 `Branch_v0.20.0` / tag `v0.20.0`。
四端补丁目录名为 `patches/v0.20.0/`；`patches/README.md`、`scripts/*.mjs` 中的上游 tag 常量同步。

### FR-101-200-002 补丁集 rebase 与幂等
每条补丁必须满足既有补丁纪律（幂等、冲突即终止、不带镜像噪声、按上游 tag 组织、可往返还原、只在 detached worktree 生成、登记三要素）。
补丁文件一律 **UTF-8 / LF**。**本轮额外要求**：在 `v0.20.0` 工作树上按文件名排序**依次** `git apply --check` 全绿，且 apply → reverse 后 `git status --porcelain` 为空。
> 另：`pi-desktop-hos` / `pi-desktop-ark` / `pi-desktop-android` 本轮补齐 `.gitattributes`（`*.patch text eol=lf`），
> 使 Windows 侧（`core.autocrlf=true`）重新检出后补丁仍是 LF —— 此前只有 `pi-desktop` 有该声明。

### FR-101-200-003 版本号与产物矩阵
四端应用内版本 `0.20.0`、versionCode `2000`；产物名/tag 与矩阵一致（见 §3.2）。

### FR-101-200-004 清理中间/临时文件
构建前清理各工程构建产物与临时目录（各工程 `.gitignore` 已列明的派生目录），不删除源码、不删除已入库文件、
不删除签名材料与本地配置。

### FR-101-200-005 功能零冲突约束
四端**不得**为适配 0.20.0 而新增除补丁 rebase 之外的源码改动。0.20.0 的功能变更对四端均为继承性受益或与本机无关：
- **补丁层零冲突**：16 条补丁在 pristine `v0.20.0` 上按文件名排序**依次** `git apply --check` **全部通过**（desktop 1 / hos 3 / ark 6 / android 6；后序补丁依赖前序已应用）。
  根因：v0.19.0→v0.20.0 只改了 71 个文件，其中与我方补丁**同名**的仅有 `components/AppShell.tsx` 与
  `lib/i18n/messages/{en,zh-CN,zh-TW}.ts`，且两处改动均为**新增行**，不破坏我方 hunk 的上下文。
  逐文件核对：`components/SettingsPanel.tsx`、`components/DirectoryPicker.tsx`、`app/api/cwd/browse/route.ts`、
  `app/api/cwd/validate/route.ts`、`app/api/agent/new/route.ts`、`app/api/terminal/route.ts`、
  `app/api/sessions/[id]/export/route.ts`、`app/api/host/perm/route.ts`、`lib/directory-browser.ts`、
  `lib/settings-navigation.ts` 在 `v0.19.0..v0.20.0` **零改动**。
- **文件树管理/移动/删除**：权限仍走 `/api/files` 允许列表（`getAllowedFileRoots()`），四端的沙箱工作区根因此自动生效；
  四端未新增任何绕过路径。`.git`（任意大小写）、项目文件夹、含 worktree 的文件夹一律拒绝，跨磁盘移动显式报错。
- **`reveal`（在访达/资源管理器中显示）**：由 `isFileManagerSupported(process.platform)` + loopback Host 双重门控，
  非桌面平台返回 `unsupported-platform` 且按钮不显示；四端既有行为不变（桌面端为新增能力，移动端不出现）。
- **上传文件夹**：桌面/HOS（Electron/Chromium）原生支持 `<input webkitdirectory>` 与拖放目录；
  Android 系统 WebView 与 ArkWeb 的 `onShowFileChooser` / `onShowFileSelector` 只提供**文件**选择，
  文件夹入口在移动端可能不可用 —— 属**能力缺口而非冲突**（拖放路径在移动端本就不可用），不阻断构建，见 plan §6 待办。
- **扩展命令参数补全 / 批量删模型 / 侧边栏行高 / 会话缓存修复**：纯 pi-web 前端与 RPC 内部能力，
  四端既不 patch 也不 hook（`lib/rpc-manager.ts`、`components/ChatInput.tsx`、`components/ModelsConfig.tsx`、
  `hooks/useAgentSession.ts` 均不在任何补丁的 touched 列表内）；触屏行高对三端移动版为正向收益。
- **pi 1.7.0 破坏性项（安装遥测移除）**：四端源码、脚本、补丁与 `pi-agent-hub` 对
  `enableInstallTelemetry` / `PI_TELEMETRY` / `/api/report-install` **grep 0 命中**（pi-web v0.20.0 亦 0 命中）。
- **Node 下限未变**：`pi` 1.6.1 与 1.7.0、`pi-web` 0.19.0 与 0.20.0 的 `engines.node` 均为 `>=22.19.0`；
  四端运行时（桌面 Electron 43.7.9 = Node 24.21 / HOS Electron 37.2.3 = Node 22.17 / Ark 24.2.0 / Android 26.13.0）与上一轮一致。

### FR-101-200-006 官网与 README 更新
`pi-desktop-website` 两页（`index.html` / `index_zh.html`，含能力矩阵、补丁数、上游基线）与父/子工程
`README*.md`、四端 `AGENTS.md`/`docs` 的版本号、版本描述、补丁数、上游基线更新到 0.20.0 口径。

### FR-101-200-007 CI 上游钉住更新
`pi-desktop/.github/workflows/{ci,release}.yml` 的 `PI_REF`/`PI_SHA`/`PI_WEB_REF`/`PI_WEB_SHA`；
`pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG` 更新到 v1.7.0 / v0.20.0。

### FR-101-200-008 提交与 tag 纪律
提交信息遵循 `git-commit-structured` 技能：`--author="<AI 工具名> <模型名@aicoder.pcitech.com>"`，
type **仅限** `feat`/`fix`/`refactor`/`docs`/`test`/`chore`/`perf`/`ci`，中文 description 不加句号，
body 为 `；` 结尾的列表（末条 `。`），**禁止**任何 AI 署名 footer；只暂存本会话改动文件（严禁 `git add -A`）；
**禁止** `git push` / `--no-verify` / `commit --amend` / `reset` / `rebase`；各子工程与父工程打 tag `v0.20.0`；**不改动分支**。

### FR-101-200-009 测试
构建期必做：四端冒烟脚本（`smoke-desktop` / `smoke-node22` / `assemble-payload` 载荷断言 / `aapt` 版本断言）、
载荷内 `pi-web`/`next`/`pi-coding-agent` 版本逐项断言。真机/打包态验证按环境可用性执行，
Windows 打包态可用 `--user-data-dir` + `--remote-debugging-port` 绕过单实例锁跑 `probe-renderer`。

### FR-101-200-010 敏感信息不落盘
模型 API Key、测试账号口令等**只允许运行期注入**，不得写入任何文档、日志、spec、测试用例或提交内容。

---

## 3. 版本矩阵

### 3.1 上游

| 上游 | 版本 | SHA / Branch |
|---|---|---|
| `pi` | v1.7.0 | `fb0fe823539f6d04850f6e34748c01f01f212e1f` / Branch_v1.7.0（轻量 tag） |
| `pi-web` | v0.20.0 | `ef517d7c86c6f2fbc66a901d6ff2f2215f905116` / Branch_v0.20.0（annotated tag `06b0012e`） |

### 3.2 应用

| 工程 | 版本 | versionCode | 构建产物 |
|---|---|---|---|
| pi-desktop | 0.20.0 | — | Setup.exe / nupkg / zip |
| pi-desktop-hos | 0.20.0 | 2000 | HAP（签名依本机材料） |
| pi-desktop-ark | 0.20.0 | 2000 | HAP（签名依本机材料） |
| pi-desktop-android | 0.20.0 | 2000 | debug / release APK |
| pi-desktop-website | 0.20.0 | — | 静态站 |

### 3.3 补丁矩阵

| 工程 | 补丁数 | 目录 | 本轮冲突处置 |
|---|---|---|---|
| pi-desktop | 1 | `patches/v0.20.0/` | 无冲突，按 v0.20.0 重生成 |
| pi-desktop-hos | 3 | `patches/v0.20.0/` | 无冲突（`0003` 触及的 `AppShell.tsx` 上游为纯新增） |
| pi-desktop-ark | 6 | `patches/v0.20.0/` | 无冲突，按 v0.20.0 重生成 |
| pi-desktop-android | 6 | `patches/v0.20.0/` | 无冲突，按 v0.20.0 重生成 |

> 补丁**编号只增不改、不复用**：本轮沿用既有编号（同一补丁的升级版），不新占全局编号；
> `0006` 为空号（v0.17.0 起合并进 `0005`），`0007` 已退役，保留空号不复用。

---

## 4. 非功能要求

| 项 | 要求 |
|---|---|
| 上游零改动 | `../pi`、`../pi-web` 在构建窗口期之外必须 pristine（`git status` clean） |
| 补丁可往返 | 应用 → 反向 → `git status --porcelain` 为空 |
| 敏感信息 | 不落盘任何 Key / 口令 / 私钥 / keystore |
| 构建可复现 | 补丁按文件名排序应用，结果确定性；`BUILD_ID`、归档 SHA-256 写入日志 |
| 文档一致 | 官网/README/AGENTS/CI 四处版本口径一致，无残留 0.19.0 当轮口径 |
| 分支不动 | 五个子工程与父工程均保持各自现有分支，不新建、不切换 |

## 5. 边界与假设

- 假设 1：`pi` / `pi-web` 分支已由用户固化（已核实：`Branch_v1.7.0` @ v1.7.0、`Branch_v0.20.0` @ v0.20.0）。
- 假设 2：本机具备 Electron / DevEco(hvigor) / Gradle 工具链（`d:\oh-workspace\DevEco Studio\`、`d:\android-workspace\android-studio\`）；
  签名材料按各自 `signing.*.local.json` / `keystore.properties` 现状处理。
- 假设 3：真机可用性按上一轮结论（Android 装机受 MIUI「USB 安装」限制、鸿蒙本轮是否有设备待现场确认）。
