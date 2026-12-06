# 101 — 版本更新：0.21.0（version）跨工程功能规格

> **Module:** 101-version-0.21.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-06
> **上游基线:** `pi` v1.8.0（`867444aa64f64a5dd69efe74a620530fa5fd37ea`，轻量 tag，Branch_v1.8.0）· `pi-web` v0.21.0（commit `0b010e2df52dfedc249a9b573190c46cd7048efb`，annotated tag `e483da43b795eed115a893e000662cf791de14c3`，Branch_v0.21.0）
> **发布 tag:** `v0.21.0`
> **适用范围:** `pi-desktop` · `pi-desktop-hos` · `pi-desktop-ark` · `pi-desktop-android` · `pi-desktop-website`
> **父/子分工:** 本文写**跨工程版本口径与矩阵**；各子工程的升级步骤、补丁、构建证据写在各自提交与 `patches/v0.21.0/`。

---

## 1. 模块概述

### 1.1 目的

把五个工程统一收敛到 `v0.21.0` 基线，并把上游基线升到 `pi` v1.8.0 + `pi-web` v0.21.0；
同时把 `pi-agent-hub` 从父工程移除（已抽出为独立工程 `d:\pi-agent-hub\`）。

### 1.2 解决的问题

- **上游 `pi-web` v0.20.0 → v0.21.0**：373 文件，+28978/−13403。功能要点（逐条冲突评估见 plan §2）：
  - **扩展网页卡片（ADR 0008，#1865 / #1885）**：扩展可在 pi 事件总线上为工具注册浏览器卡片
    （`pi-web/v1/tool-card`），并用 `pi-web/v1/claim-ui` 接管 `ctx.ui.custom()`；卡片运行在**无网络的沙箱 iframe** 中。
    `placement` 支持 `"float"`（默认，取代浮动面板）与 `"panel"`（右侧面板标签页）。新增 `app/api/web-plugins/route.ts`、
    `lib/web-plugins.ts`、`components/WebCardFrame.tsx` / `PluginToolCard.tsx` / `PluginUiCard.tsx`、`hooks/useWebCards.ts`。
  - **文件查看器内就地编辑文本（ADR 0009，#1936）**：新增 `lib/text-edit.ts` / `text-edit-write.ts` / `text-editor.ts`、
    `components/FileTextEditor.tsx`；Save/Cancel 或 Cmd/Ctrl+S，保存前校验文件哈希，磁盘已变则提示 Reload。
    写操作经 `app/api/files/[...path]/route.ts` 的既有允许列表（`file-access.ts` 本轮**零改动**）。
  - **输入框增高到视口 30%**（#1964，#1949）：下限仍 200 px。
  - **韩语界面**（#1842）：新增 `lib/i18n/messages/ko.ts`。
  - **i18n 键集强校验**（#1902）：`lib/i18n/types.ts` 改为 `MessageKey = keyof typeof enMessages` +
    `LocalePlugin.messages: Record<MessageKey, string>`；`en.ts` 拆出 `enMessages`（`enLocale` 引用之）。
  - **设置未保存草稿关闭前确认**（#1897）：`SettingsPanel` 新增 dirty 跟踪与 `window.confirm`。
  - **登录密码显示/隐藏**（#1874）、**工具卡片主目录显示 `~`**（#1846）。
  - **修复**：worktree 已删除时「Project folder not found」与新建改在项目根（#1898/#1880/#1931/#1961）；
    `?cwd=` 文件夹删除后不再卡在「Unable to open workspace」（#1884）；子 Agent append 模式加载项目
    `AGENTS.md`/`CLAUDE.md`（#1896）；只读会话拒绝可写工具子 Agent（#1953）；MCP `mcp.json` 去 BOM（#1866）；
    `settings.json` 锁毫秒级重试（#1962）；启动器随进程退出不再成孤儿（#1859）。
  - **性能/视觉**：最近 3 个文件标签保持挂载（#1860，`MAX_KEPT_FILE_TABS = 3`）；状态色 token 化（#1916/#1918/#1958）；浅色主题中性化（#1890）。
  - **内部重构**：拆分 `rpc-manager` / `useAgentSession` / `AppShell`，`AppShell.tsx` 净变 +279/−282（toolbar-feed + `useSyncExternalStore`）。
- **`pi` v1.7.0 → v1.8.0**：2314 文件。破坏性 3 项（见 FR-101-210-005）。
  - 新增：MCP 2026-07-28（无 initialize 握手）、`mcp.json` JSON schema、`pi.appendUsage()`、OpenRouter `/images` 模型、llama.cpp 未加载模型入 `/model`。
  - 安全：`cross-spawn` 7.1.2（Windows `cmd.exe` 批处理注入）、`minimatch` 11.0.9。
- **`pi-agent-hub` 抽出**：父工程不再是其容器，移除 submodule 与各 README/官网中的配套工程描述；
  `pi-desktop` 的 `### 现状` / `### Current status` 补 `301-sync-daemon` 模块描述并引用独立仓库。

### 1.3 范围

**包含**：五版上游基线一致性（pi v1.8.0、pi-web v0.21.0）；应用版本/versionCode/产物/tag 矩阵；
`patches/v0.21.0/` 重生成与幂等验证（含 `ko.ts` 键补齐）；四端清理中间/临时文件；四端构建产物；
官网/README/AGENTS 更新；CI 上游钉住更新；`pi-agent-hub` submodule 与文档描述移除；父工程与各子工程 tag `v0.21.0`；
构建期冒烟 + 打包态/真机验证 + **Linux arm64 打包与实测**。
**不包含**：修改上游源码（只允许幂等补丁）；鸿蒙真机验证（暂缓）；签名 HAP 材料变更；`git push` 之外的远端操作（由 CI/人工触发）。

---

## 2. 需求条目

### FR-101-210-001 上游基线一致性
`pi` 工作树必须位于 `Branch_v1.8.0` / tag `v1.8.0`；`pi-web` 必须位于 `Branch_v0.21.0` / tag `v0.21.0`。
四端补丁目录名为 `patches/v0.21.0/`；`patches/README.md`、`scripts/*.mjs` 中的上游 tag 常量同步。

### FR-101-210-002 补丁集 rebase 与幂等
每条补丁须满足既有补丁纪律（幂等、冲突即终止、不带镜像噪声、按上游 tag 组织、可往返还原、只在 detached worktree 生成、登记三要素）。
补丁文件一律 **UTF-8 / LF**。在 `v0.21.0` 工作树上按文件名排序**依次** `git apply --check` 全绿，
且 apply → reverse 后 `git status --porcelain` 为空。

### FR-101-210-003 版本号与产物矩阵
四端应用内版本 `0.21.0`、versionCode `2100`；产物名/tag 与矩阵一致（见 §3.2）。

### FR-101-210-004 清理中间/临时文件
构建前清理各工程构建产物与临时目录（各工程 `.gitignore` 已列明的派生目录），不删除源码、不删除已入库文件、
不删除签名材料与本地配置。

### FR-101-210-005 功能与编译冲突处置
四端**不得**为适配 0.21.0 而新增除补丁 rebase 之外的源码改动，**唯三例外**见下。判定依据为 pristine `v0.21.0` 上的 dry-run 实测：
- **补丁层冲突（机械）**：我方 16 条补丁与上游本轮改动的**交集文件 8 个**，其中 3 端 6 条补丁 `apply --check` 失败
  （desktop `0001`；hos `0001`；ark/android `0003`、`0005`），根因均为上游**新增行**导致的上下文漂移，
  逐条 rebase 即可。`components/AppShell.tsx`（+279/−282 重构）上我方 `system-back` hunk 仍可应用。
- **例外 1（必须适配）— i18n 键集强校验 + 韩语包**：0.21.0 将 `LocalePlugin.messages` 收紧为
  `Record<MessageKey, string>`（`MessageKey = keyof typeof enMessages`），且 `lib/i18n/registry.test.mjs` 断言所有语言包键集与英文一致。
  我方补丁新增 `settings.sync*`（desktop 26 键）与 `directoryPicker.*`（ark/android 各 6 键），
  故**补丁必须同步为 `ko.ts` 补齐同键**（缺失时以英文占位），否则 `next build` 类型检查与 i18n 单测必失败。
- **例外 2（如实测成立）— 移动端 `window.confirm`**：0.21.0 新增 3 处 `window.confirm` 门控（设置关闭有草稿、
  文件标签关闭有未保存编辑、FileViewer 丢弃草稿）。`⬜ 待真机验证`：若 Android `WebChromeClient.onJsConfirm`
  / Ark `onConfirm` 未桥接导致 confirm 恒为 false，则允许做**最小宿主改动**补齐桥接（仅此一处宿主源码改动）。
- **例外 3（潜伏 bug 修复）— `pi-desktop/scripts/prepare-next.mjs` 的 `LOG` 未定义**：依赖漂移门禁在命中漂移时引用未定义的 `LOG`，导致脚本中断（v0.20.0 起潜伏，仅在漂移时触发）。本轮补 `const LOG = '[pi-desktop][prepare-next]'`（最小改动，与同族脚本口径一致）。
- **零功能冲突项**：`lib/file-access.ts`、`app/api/cwd/browse/route.ts`、`app/api/cwd/workspace-permission/route.ts`、
  `app/api/host/perm/route.ts`、`app/api/terminal/route.ts`、`app/api/sessions/[id]/export/route.ts`、
  `lib/directory-browser.ts`、`lib/settings-navigation.ts` 在 `v0.20.0..v0.21.0` **零改动** → 我方沙箱/目录/终端/导出基座稳定。
  pi 1.8.0 三项破坏性（`getShellConfig` 的 `commandTransport`、`SessionManager.open` 的 `sessionDir`、
  OpenRouter 图像 API 改名）在四端源码/脚本/补丁中 **grep 0 命中**或非直接调用。

### FR-101-210-006 官网与 README 更新
`pi-desktop-website` 两页（`index.html` / `index_zh.html`，含能力矩阵、补丁数、上游基线）与父/子工程
`README*.md`、四端 `AGENTS.md`/`docs` 的版本号、版本描述、补丁数、上游基线更新到 0.21.0 口径。

### FR-101-210-007 CI 上游钉住更新
`pi-desktop/.github/workflows/{ci,release}.yml` 的 `PI_REF`/`PI_SHA`/`PI_WEB_REF`/`PI_WEB_SHA`；
`pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG` 更新到 v1.8.0 / v0.21.0。

### FR-101-210-008 提交与 tag 纪律
提交信息遵循 `git-commit` 技能：`<type>[scope]: <描述>`，type **仅限** `feat`/`fix`/`docs`/`style`/`refactor`/`perf`/`test`/`build`/`ci`/`chore`/`revert`；
description 用现在时祈使句、≤72 字符；中文不加句号；body 为 `；` 结尾的列表（末条 `。`）；**禁止**任何 AI 署名 footer；
作者 `--author="Pi Desktop <ydy-deepseek-v4.1-flash@aicoder.pcitech.com>"`；只暂存本会话改动文件（**严禁** `git add -A`）；
**禁止** `--no-verify` / `commit --amend` / `reset` / `rebase`；各子工程与父工程打 tag `v0.21.0`；**不改动分支**。

### FR-101-210-009 测试
构建期必做：四端冒烟脚本（`smoke-desktop` / `smoke-node22` / `assemble-payload` 载荷断言 / `aapt` 版本断言）、
载荷内 `pi-web`/`next`/`pi-coding-agent` 版本逐项断言。真机/打包态验证按环境可用性执行，并覆盖
「测试基本功能（DeepSeek 对话 / 图片分析 / 工作区创建）」与 `docs/能力对照清单.md` 的端侧环境能力项。
**Linux arm64**：在 Ubuntu 22.04.5(arm64) @ 192.168.0.119 上打包并在该环境实测。

### FR-101-210-010 敏感信息不落盘
模型 API Key、测试账号口令、SSH 凭据等**只允许运行期注入**，不得写入任何文档、日志、spec、测试用例或提交内容。

### FR-101-210-011 移除 pi-agent-hub（submodule 与文档）
父工程 `git rm` 子模块 `./pi-agent-hub`（同时移除 `.gitmodules` 条目与 gitlink）；父工程 `README.md`/`README_zh.md`、
`pi-desktop-website/{index.html,index_zh.html,README.md,AGENTS.md}` 移除对 `pi-agent-hub` 的描述与 `#hub` 区块；
`pi-desktop/README.md` / `README_zh.md` 的 `### Current status` / `### 现状` 增加 `301-sync-daemon` 模块描述，
并增加对独立仓库 `https://github.com/fellow99/pi-agent-hub` 的引用。
`pi-desktop` 仍以 **npm 包**（`@pi-agent-hub/sync-daemon` / `@pi-agent-hub/sync-plugin-pi-web`）依赖该能力，移除 submodule 不影响构建。

---

## 3. 版本矩阵

### 3.1 上游

| 上游 | 版本 | SHA / Branch |
|---|---|---|
| `pi` | v1.8.0 | `867444aa64f64a5dd69efe74a620530fa5fd37ea` / Branch_v1.8.0（轻量 tag） |
| `pi-web` | v0.21.0 | `0b010e2df52dfedc249a9b573190c46cd7048efb` / Branch_v0.21.0（annotated tag `e483da43`） |

### 3.2 应用

| 工程 | 版本 | versionCode | 构建产物 |
|---|---|---|---|
| pi-desktop | 0.21.0 | — | Setup.exe / nupkg / zip（+ Linux arm64 deb/rpm/zip） |
| pi-desktop-hos | 0.21.0 | 2100 | HAP（签名依本机材料） |
| pi-desktop-ark | 0.21.0 | 2100 | HAP（签名依本机材料） |
| pi-desktop-android | 0.21.0 | 2100 | debug / release APK |
| pi-desktop-website | 0.21.0 | — | 静态站 |

### 3.3 补丁矩阵

| 工程 | 补丁数 | 目录 | 本轮冲突处置 |
|---|---|---|---|
| pi-desktop | 1 | `patches/v0.21.0/` | 上下文漂移（`en/zh-CN/zh-TW`）→ rebase + **`ko.ts` 补键** |
| pi-desktop-hos | 3 | `patches/v0.21.0/` | `0001` 漂移（`DirectoryPicker.tsx`、`en.ts`）→ rebase + **`ko.ts` 补键** |
| pi-desktop-ark | 6 | `patches/v0.21.0/` | `0003`/`0005` 漂移 → rebase + **`ko.ts` 补键** |
| pi-desktop-android | 6 | `patches/v0.21.0/` | 同 ark |

> 补丁**编号只增不改、不复用**：本轮沿用既有编号（同一补丁的升级版），不新占全局编号；
> `0006` 为空号，`0007` 已退役，保留空号不复用。

---

## 4. 非功能要求

| 项 | 要求 |
|---|---|
| 上游零改动 | `../pi`、`../pi-web` 在构建窗口期之外必须 pristine（`git status` clean） |
| 补丁可往返 | 应用 → 反向 → `git status --porcelain` 为空 |
| 敏感信息 | 不落盘任何 Key / 口令 / 私钥 / keystore / SSH 凭据 |
| 构建可复现 | 补丁按文件名排序应用，结果确定性；`BUILD_ID`、归档 SHA-256 写入日志 |
| 文档一致 | 官网/README/AGENTS/CI 四处版本口径一致，无残留 0.20.0 当轮口径 |
| 分支不动 | 五个子工程与父工程均保持各自现有分支，不新建、不切换 |

## 5. 边界与假设

- 假设 1：`pi` / `pi-web` 分支已由用户固化（已核实：`Branch_v1.8.0` @ v1.8.0、`Branch_v0.21.0` @ v0.21.0）。
- 假设 2：本机具备 Electron / DevEco(hvigor) / Gradle 工具链（`d:\oh-workspace\DevEco Studio\`、`d:\android-workspace\android-studio\`）；
  签名材料按各自 `signing.*.local.json` / `keystore.properties` 现状处理。
- 假设 3：`pi-agent-hub` 已抽出为 `d:\pi-agent-hub\`，父工程移除后不承担其构建/文档职责。
- 假设 4：真机可用性按现场确认（Android 已连数据线；鸿蒙本轮**暂缓**）。
