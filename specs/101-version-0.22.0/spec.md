# 101 — 版本更新：0.22.0（version）跨工程功能规格

> **Module:** 101-version-0.22.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-10
> **上游基线:** `pi` v1.9.0（`1a6ac0bd5f435e21e35f1f9314ac24765664820d`，轻量 tag，Branch_v1.9.0）· `pi-web` v0.22.0（commit `50ce24a34544d593df951b905930d95175e9096c`，annotated tag `843212309219f3bb670360a3a3d1f38f22ff3de9`，Branch_v0.22.0）
> **发布 tag:** `v0.22.0`
> **适用范围:** `pi-desktop` · `pi-desktop-hos` · `pi-desktop-ark` · `pi-desktop-android` · `pi-desktop-website`
> **父/子分工:** 本文写**跨工程版本口径与矩阵**；各子工程的升级步骤、补丁、构建证据写在各自提交与 `patches/v0.22.0/`。

---

## 1. 模块概述

### 1.1 目的

把五个工程统一收敛到 `v0.22.0` 基线，并把上游基线升到 `pi` v1.9.0 + `pi-web` v0.22.0。

### 1.2 解决的问题

- **上游 `pi-web` v0.21.0 → v0.22.0**：181 文件（`git diff --numstat` = +5166/−2536 级别）。功能要点（逐条冲突评估见 plan §2）：
  - **扩展的自定义页脚和页眉**（#2036）：`ctx.ui.setFooter()` / `ctx.ui.setHeader()` 不再空操作；自定义页脚在输入框下方取代状态行，页眉在会话首条消息上方随对话滚动。
  - **`stop_subagent`**（#2033，修复 #2029）：主 agent 可停止它启动的排队中/运行中子 Agent。
  - **`@` 菜单补全显式路径**（#2026）：`./`、`../`、`~/`、绝对/盘符/UNC 路径列出该目录，选中文件夹继续补全下一级。
  - **设置 › 模型 编辑 `samplingParams`**（#2018，修复 #2007）：自定义模型高级设置可编辑采样参数与按思考等级覆盖。
  - **终端**：标题栏「+」同文件夹再开一个终端，标签依次 `name (2)` / `name (3)`，刷新各自重连（#2000）；触屏粘贴：竖屏额外按键行 PASTE 键 + 长按粘贴（#2035，感谢 Ed Schofield）。
  - **从 Agents 切换器删除已结束的子 Agent 会话**（#1981，修复 #1893）；**项目的 ⋯ 菜单「Archive all sessions」**（#1969）。
  - **桌面端打开页面时光标直接位于输入框**（#1978，修复 #1973）；文件树「Mention」按钮更宽（2ca2638e）；扩展消息 Copy/时间移到消息下方（340bd48d）。
  - **pi 插件用户文档**（中英文，README 链接，aed53746）。
  - **修复**：composer 快速输入不再丢字符（#2039）；手机 Enter 发送（#2016，修复 #1993）；输入框与对话列对齐（#2019，修复 #1991）；新输入框显示 pi 实际启动模型的思考等级（#2013/#2020，修复 #1986）；无头 tui 保留扩展状态并提供 `write`/光标方法（#2021）；扩展面板 Close 发送 Esc（#1977，修复 #1974）；展开的 widget 不再重复 key（#2040，修复 #2038）；以 `---` 开头的回复不再丢内容、文件预览只隐藏真 front matter（#2012，修复 #2011）；含映射记号的行内公式不再误判 Windows 路径（#2009，修复 #1994）；Compact context 按钮恢复（#1995）；子 Agent 继承父上下文保留**最近**对话并到达 `prompt_mode: replace`（#2017，修复 #2005）；页面离开后仍有程序运行的终端保留（#1998）；被遮住的未读标记不再无限更新（#2024）；从任意文件夹链接的技能可开关且只读有提示（#2015，修复 #2003）；仓库子目录不再经 `/api/worktrees` 扩大文件白名单（#1972，安全，感谢 Qiaochu Hu）；iOS 主屏幕图标无黑角（#2032，修复 #2030）；emoji 不再截断一半（#1980）；Windows `~\` 视为主目录（#1979）；「1 day ago」（#1984）；上传冲突单复数（#1983）。
  - **改进**：**pi 升级到 1.9.0**（Google AI Ultra 登录、codemode `api()` 查找与更短描述、模型 label/rank）；`undici` 与 pi 同版本 8.12.4（761e5822），依赖树只剩一份。
- **`pi` v1.8.0 → v1.9.0**：新增 Google AI Ultra 计划登录（`/login google-ai-ultra`，Gemini 4 Hydrogen/Neon/Carbon 与 Gemini 3.5 Flash-Lite 月度配额）；codemode 脚本可 `api()` 查命名空间/工具签名，codemode 描述缩至约 1/3、`codemode.inlineBudget` 默认 0（工具清单移入 codemode system prompt 段）；`pi.getAllTools()` 报 `outputSchema`；`/model` 与 `/scoped-models` 显示模型 `label`/搜索按 `rank` 排序，`--list-models` 按 provider 内 rank 排序，模糊 `--model` 优先最低 rank；llama.cpp 已加载模型/预设列于缓存副本与 draft 之上。Release **无 Breaking Changes 一节**（破坏性风险项 grep 验证见 FR-101-220-005）。
- **与四端的关系**：本轮上游改动与我方 19 条补丁的交集文件仅 4 个（见 §2.3），其中 ark/android 各 2 条补丁上下文漂移（`0003`/`0005`），根因为 `lib/directory-browser.ts` 抽取 `isHomeRelative()`（#1979，`~/` 与 Windows `~\`）及其在 `app/api/cwd/validate/route.ts` 的导入 —— 属机械漂移，按既定流程 rebase。

### 1.3 范围

**包含**：五版上游基线一致性（pi v1.9.0、pi-web v0.22.0）；应用版本/versionCode/产物/tag 矩阵；
`patches/v0.22.0/` 重生成与幂等验证；四端清理中间/临时文件；四端构建产物；
官网/README 更新（用户已预更新官网版本描述）；CI 上游钉住更新；父工程与各子工程 tag `v0.22.0`；
构建期冒烟 + 打包态/真机验证 + **Linux arm64 打包与实测**。
**不包含**：修改上游源码（只允许幂等补丁）；鸿蒙真机验证（暂缓）；签名材料变更；`git push` 之外的远端操作。

---

## 2. 需求条目

### FR-101-220-001 上游基线一致性
`pi` 工作树必须位于 `Branch_v1.9.0` / tag `v1.9.0`（`1a6ac0bd`）；`pi-web` 必须位于 `Branch_v0.22.0` / tag `v0.22.0`（`50ce24a3`，annotated `84321230`）。四端补丁目录名为 `patches/v0.22.0/`；`patches/README.md`、`scripts/*.mjs` 中的上游 tag 常量同步。

### FR-101-220-002 补丁集 rebase 与幂等
每条补丁须满足既有补丁纪律（幂等、冲突即终止、不带镜像噪声、按上游 tag 组织、可往返还原、只在 detached worktree 生成、登记三要素）。补丁文件一律 **UTF-8 / LF**。在 `v0.22.0` 工作树上按文件名排序**依次** `git apply --check` 全绿，且 apply → reverse 后 `git status --porcelain` 为空。

### FR-101-220-003 版本号与产物矩阵
四端应用内版本 `0.22.0`、versionCode `2200`；产物名/tag 与矩阵一致（见 §3.2）。

### FR-101-220-004 清理中间/临时文件
构建前清理各工程构建产物与临时目录（各工程 `.gitignore` 已列明的派生目录），不删除源码、不删除已入库文件、不删除签名材料与本地配置。

### FR-101-220-005 功能与编译冲突处置
四端**不得**为适配 0.22.0 而新增除补丁 rebase 之外的源码改动。判定依据为 pristine `v0.22.0` 上的 dry-run 实测：
- **补丁层冲突（机械）**：我方 19 条补丁（desktop 1 / hos 4 / ark 7 / android 7）与上游本轮改动的**交集文件 4 个**；
  实测 ark/android 的 `0003`（cwd 沙箱根 + hdc/adb 路径别名）与 `0005`（目录选择器）`apply --check` 失败，
  根因均为上游 #1979 重构 `lib/directory-browser.ts`（抽取 `isHomeRelative()`）及其在 `app/api/cwd/validate/route.ts` 的导入；
  处置：**采纳上游重构**（`isHomeRelative` 语义），在其上重放我方逻辑，随后重生成补丁。desktop 1 条字节级沿用（上游未触及所有权文件）；
  hos 4 条语义逐字不变（上游本轮未触及所有权文件，AppShell/i18n 行号顺移，3 条按新基线重生成、1 条字节级复制）。
- **功能冲突面评估**：
  - 0.22.0 未触碰我方补丁所有权文件：`app/api/platform-plugins/**`、`lib/plugin-registry.ts`、`lib/plugin-host-bridge.ts`、
    `components/{PluginTab,PluginSettingsSection,TabBar,SettingsPanel}.tsx`、`lib/settings-navigation.ts`、
    `app/api/sessions/[id]/export/route.ts`、`app/api/terminal/route.ts`、`lib/terminal-capability.ts`、
    `app/api/host/perm/route.ts`、`app/api/agent/new/route.ts`、`lib/{hos,android}-sandbox-path.ts`、`components/DirectoryPicker.tsx`（本轮上游零改动）
    → 沙箱/目录/终端/导出/插件基座稳定。
  - i18n 四语言包上游本轮**均有新增键**（en +39、zh-CN +43、zh-TW +43、ko +37 量级），但与本轮补丁新增键**无重叠**（0.21.0 已补齐 `ko.ts`，本轮沿用）；
    0.22.0 未收紧 i18n 键集校验（沿用 0.21.0 的 `MessageKey` 口径）→ 无新增 `ko.ts` 补键需求，实测 `next build`/`tsc` 与单测通过即可。
  - pi 1.9.0 无 Breaking Changes 一节；`codemode.inlineBudget` 默认 0 与 system prompt 段变化
    仅影响模型行为（已由上游测试覆盖），四端源码/脚本/补丁中非直接调用面 **grep 验证**结论写入 plan §2.3。
- **零功能冲突**：`lib/file-access.ts`、`app/api/cwd/browse/route.ts`、`app/api/cwd/workspace-permission/route.ts` 在 v0.21.0→v0.22.0 **零改动**。

### FR-101-220-006 官网与 README 更新
`pi-desktop-website` 两页（用户已预更新版本号/版本描述，核实落盘口径）与父/子工程 `README*.md` 版本号、版本描述、补丁数、上游基线更新到 0.22.0 口径。

### FR-101-220-007 CI 上游钉住更新
`pi-desktop/.github/workflows/{ci,release}.yml` 的 `PI_REF`/`PI_WEB_REF`（→ `v1.9.0` / `v0.22.0`）；
`pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG`（→ `v0.22.0`）。

### FR-101-220-008 提交与 tag 纪律
提交信息遵循 `git-commit` 技能：`<type>[scope]: <描述>`，type **仅限** `feat`/`fix`/`docs`/`style`/`refactor`/`perf`/`test`/`build`/`ci`/`chore`/`revert`；description 用现在时祈使句、≤72 字符；body 为 `；` 结尾的列表（末条 `。`）；**禁止**任何 AI 署名 footer；作者 `--author="Pi Desktop <ydy-deepseek-v4.1-flash@aicoder.pcitech.com>"`；只暂存本会话改动文件（**严禁** `git add -A`）；**禁止** `--no-verify` / `commit --amend` / `reset` / `rebase`；各子工程与父工程打 tag `v0.22.0`；**不改动分支**。

### FR-101-220-009 测试
构建期必做：四端冒烟脚本（`smoke-desktop` / `smoke-node22` / `assemble-payload` 载荷断言 / `aapt` 版本断言）、载荷内 `pi-web`/`next`/`pi-coding-agent` 版本逐项断言。真机/打包态验证按环境可用性执行，并覆盖「测试基本功能（DeepSeek 对话 / 图片分析 / 工作区创建）」与 `docs/能力对照清单.md` 的端侧环境能力项。
**Linux arm64**：在 Ubuntu 22.04.5(arm64) @ 192.168.0.119（`/data/pi-workspace`）上打包并在该环境实测。

### FR-101-220-010 敏感信息不落盘
模型 API Key、测试账号口令（`192.168.0.119` 的 `pi/pi`、`192.168.0.135` 的 `fellow99/1q2w3e4r`）、SSH 凭据等**只允许运行期注入**，不得写入任何文档、日志、spec、测试用例或提交内容。

---

## 3. 版本矩阵

### 3.1 上游

| 上游 | 版本 | SHA / Branch |
|---|---|---|
| `pi` | v1.9.0 | `1a6ac0bd5f435e21e35f1f9314ac24765664820d` / Branch_v1.9.0（轻量 tag） |
| `pi-web` | v0.22.0 | `50ce24a34544d593df951b905930d95175e9096c` / Branch_v0.22.0（annotated tag `84321230`） |

### 3.2 应用

| 工程 | 版本 | versionCode | 构建产物 |
|---|---|---|---|
| pi-desktop | 0.22.0 | — | Setup.exe / nupkg / zip（+ Linux arm64 deb/rpm/zip） |
| pi-desktop-hos | 0.22.0 | 2200 | HAP（签名依本机材料） |
| pi-desktop-ark | 0.22.0 | 2200 | HAP（签名依本机材料） |
| pi-desktop-android | 0.22.0 | 2200 | debug / release APK |
| pi-desktop-website | 0.22.0 | — | 静态站 |

### 3.3 补丁矩阵

| 工程 | 补丁数 | 目录 | 本轮冲突处置 |
|---|---|---|---|
| pi-desktop | 1 | `patches/v0.22.0/` | 字节级沿用 v0.21.0（上游未触及所有权文件） |
| pi-desktop-hos | 4 | `patches/v0.22.0/` | 字节级沿用 v0.21.0 |
| pi-desktop-ark | 7 | `patches/v0.22.0/` | `0003`/`0005` rebase（采纳 `isHomeRelative`，重放 cwd 沙箱根 + 目录选择器语义） |
| pi-desktop-android | 7 | `patches/v0.22.0/` | 同 ark（`0003-cwd-adb-path-alias-normalize`、`0005-directory-picker`） |

> 补丁**编号只增不改、不复用**：本轮沿用既有编号（同一补丁的升级版），不新占全局编号；空号保持空号。

---

## 4. 非功能要求

| 项 | 要求 |
|---|---|
| 上游零改动 | `../pi`、`../pi-web` 在构建窗口期之外必须 pristine（`git status` clean） |
| 补丁可往返 | 应用 → 反向 → `git status --porcelain` 为空 |
| 敏感信息 | 不落盘任何 Key / 口令 / 私钥 / keystore / SSH 凭据 |
| 构建可复现 | 补丁按文件名排序应用，结果确定性；`BUILD_ID`、归档 SHA-256 写入日志 |
| 文档一致 | 官网/README/AGENTS/CI 四处版本口径一致，无残留 0.21.0 当轮口径 |
| 分支不动 | 五个子工程与父工程均保持各自现有分支，不新建、不切换 |

## 5. 边界与假设

- 假设 1：`pi` / `pi-web` 分支已由用户固化（已核实：`Branch_v1.9.0` @ v1.9.0、`Branch_v0.22.0` @ v0.22.0）。
- 假设 2：本机具备 Electron / DevEco(hvigor) / Gradle 工具链（`d:\oh-workspace\DevEco Studio\`、`d:\android-workspace\android-studio\`）；签名材料按各自现状处理。
- 假设 3：官网两页版本描述已由用户预更新，本轮核实落盘口径后提交。
- 假设 4：真机可用性按现场确认（Android 已连数据线；鸿蒙本轮**暂缓**；Debian 12 x64 @ 192.168.0.135、Ubuntu arm64 @ 192.168.0.119 凭据仅运行期注入）。
