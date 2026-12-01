# 101 — 版本更新：0.20.0（version）跨工程技术方案

> **Module:** 101-version-0.20.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-01
> **对应规格:** [`spec.md`](./spec.md) ｜ **任务清单:** [`tasks.md`](./tasks.md) ｜ **用例:** [`test-cases.md`](./test-cases.md)
> **日志目录:** 父工程 `logs/20261201-1/`（不入库）

---

## 1. 执行顺序

1. **环境评估**：`pi` @ `Branch_v1.7.0` / `v1.7.0`（`fb0fe82`）、`pi-web` @ `Branch_v0.20.0` / `v0.20.0`（`ef517d7`）已由用户固化；
   五子工程均在 v0.19.0 线、各自分支（本轮**不改分支**）；本机 Node 24.7.0（`engines.node >= 22.19.0` 满足）。
2. **冲突评估**：GitHub Release v0.20.0 中文正文（已取回，含逐条 PR 链接）+ `git diff v0.19.0 v0.20.0`（71 文件 / +4089−988 / 11 提交）
   + pi v1.7.0 Release 说明（Breaking Changes 一节）；16 条补丁在 detached worktree 上累加 dry-run。
3. **向用户汇报**：结论「零冲突」，汇报后继续（用户指令：仅**存在冲突**时才需先确认）。
4. **补丁重生成** → 四个 `patches/v0.20.0/`（UTF-8 / LF），逐端 `apply --check` + apply→reverse 还原验证。
5. **逐工程**：清理 → 版本号 0.20.0 / 2000 → 上游 tag 常量 → 构建 → 冒烟/断言。
6. **官网 + README + AGENTS + CI** 更新。
7. **Code Review**（`requesting-code-review` → `receiving-code-review`）→ 修复 → 复评。
8. **测试**：构建期断言 + 可行的打包态/真机验证。
9. **打 tag `v0.20.0`**（五子工程 + 父工程）；**不推送**（推送留给人工）。

## 2. 冲突评估（dry-run 实测）

方法：`git -C ../pi-web worktree add --detach ../.tmp/wt-020 v0.20.0`，在 worktree 内按文件名排序逐条
`git apply --check` → `git apply` 累加；四端各自 `git checkout .` + `git clean -fd` 重置后独立测。

### 2.1 实测结果：16 条补丁 **全部通过**（0 冲突）

| 工程 | 补丁 | 结果 |
|---|---|---|
| pi-desktop | `0001-sync-daemon-settings-tab` | OK |
| pi-desktop-hos | `0001-workspace-picker-roots` / `0002-session-export-in-process-fallback` / `0003-system-back` | OK / OK / OK |
| pi-desktop-ark | `0001` `0002` `0003` `0004` `0005` `0008` | 全 OK |
| pi-desktop-android | `0001` `0002` `0003` `0004` `0005` `0008` | 全 OK |

### 2.2 为什么本轮零冲突

`v0.19.0..v0.20.0` 只改 71 个文件。与我方 16 条补丁的 touched 列表取交集，只剩两个文件：

| 我方补丁触及且上游本轮有改动 | 上游改动 | 是否破坏上下文 |
|---|---|---|
| `components/AppShell.tsx`（hos `0003`、ark/android `0008` system-back） | +39/−4：`handleAtMentions` 改签名、新增 `handleFileEntryMoved` / `handleFileEntryDeleted` 并作为 props 传入 `FileExplorer` | 否 —— 纯**新增**回调，未触碰 `popstate` / `history` / 面板开合逻辑，我方 hunk 的上下文完整 |
| `lib/i18n/messages/{en,zh-CN,zh-TW}.ts`（desktop `0001`、hos `0001`、ark/android `0005`） | +26/−7：新增 `sidebar.uploadFolder`、`sidebar.showIn*`、`files.more`/`rename`/`newFolder`/`delete*`/`undo`/`dropToMove`、`models.select*` 等键，改写 `files.*` 上传相关键 | 否 —— 我方键（sync daemon、目录选择器）与上游新增键名**无重叠**（构建期 `tsc` 仍会兜底重复键） |

上游本轮**零改动**的我方补丁触及文件（逐条 `git diff --numstat v0.19.0 v0.20.0 -- <file>` 验证）：
`components/SettingsPanel.tsx`、`components/DirectoryPicker.tsx`、`app/api/cwd/browse/route.ts`、
`app/api/cwd/validate/route.ts`、`app/api/cwd/workspace-permission/route.ts`、`app/api/agent/new/route.ts`、
`app/api/terminal/route.ts`、`app/api/sessions/[id]/export/route.ts`、`app/api/host/perm/route.ts`、
`lib/directory-browser.ts`、`lib/settings-navigation.ts`。

### 2.3 功能层面评估（逐条）

| 0.20.0 变更 | 涉及上游文件 | 与四端的关系 | 结论 |
|---|---|---|---|
| 文件树管理（新建/重命名/移动/删除/撤销） | `lib/file-manage.ts`（新）、`app/api/files/[...path]/route.ts`、`components/FileExplorer.tsx`、`components/file-tab-state.ts`、`components/SidebarMenu.tsx` | 写操作仍走 `getAllowedFileRoots()` + `isPathWithinRoots` + `realpath` 双校；四端沙箱工作区根因此自动生效，未新增绕过路径 | 继承受益，无冲突 |
| 「在文件管理器中打开」移入菜单 + `reveal` | `app/api/open-in-explorer/route.ts`、`lib/open-in-file-manager.ts` | `isFileManagerSupported(process.platform)` + loopback 门控；桌面端（Windows/macOS/Linux）为新增能力，移动端入口不显示 | 继承受益，无冲突 |
| 上传文件夹（含子文件夹） | `hooks/useDragDrop.ts`、`lib/file-upload*.ts`、`components/FileExplorer.tsx`（`webkitdirectory`） | 桌面/HOS（Chromium）可用；Android WebView / ArkWeb 的系统选择器只提供**文件**，文件夹入口在移动端多半不可用 | **能力缺口**（不阻断），记入 §6 待办 |
| 扩展斜杠命令参数补全 | `lib/rpc-manager.ts`（新 RPC `get_argument_completions`）、`components/ChatInput.tsx`、`hooks/useAgentSession.ts`、`lib/pi-types.ts` | 四端不 patch 这些文件；RPC 由 pi-web 自身实现 | 继承受益 |
| 批量删除 provider 模型 | `components/ModelsConfig.tsx`、`components/models-config-helpers.ts` | 四端不 patch | 继承受益 |
| 侧边栏行高两档 / 触屏更大 | `hooks/useIsMobile.ts`（`useTouchRows`）、`app/globals.css`、`app/sidebar.css`、`app/settings.css`（新） | 四端不 patch CSS；三端移动版行高变大属正向收益 | 继承受益 |
| 会话分页窗口缓存修复 / `<session-reference>` 修复 / 子 Agent 默认类型 | `hooks/useAgentSession.ts`、`lib/session-*`、`lib/subagent-*` | 四端不 patch | 继承受益 |
| **pi 1.7.0 破坏性：移除安装遥测** | 上游 pi 包 | 四端源码/脚本/补丁 + pi-web 0.20.0 对 `enableInstallTelemetry` / `PI_TELEMETRY` / `/api/report-install` **0 命中**（grep 实测） | 无影响 |
| pi 1.7.0 `models.json` 诊断上移 | `lib/startup-issues.ts`、`lib/rpc-manager.ts` | pi-web 已用 `modelRuntime.getError()` 去重；四端不涉及 | 无影响 |
| pi 1.7.0 默认模型变更（cloudflare / ant-ling / qwen） | pi 静态模型目录 | 四端文档中的模型示例若涉及需同步（本轮 `docs/能力对照清单.md` 检查） | 仅文档 |

**环境结论**：`engines.node` 四份组合（pi 1.6.1/1.7.0、pi-web 0.19.0/0.20.0）均为 `>=22.19.0`，无新下限；
`next` 仍为 `16.4.6`，`node-pty` 仍为 `1.2.0-beta.15`；四端运行时版本不变。

## 3. 补丁重生成方案

统一在 `../.tmp/wt-020`（`v0.20.0` detached worktree）内进行，逐端执行：

```bash
# 逐端：重置 → 按文件名排序 apply → add → commit → 导出 → 反向还原校验
git -C ../.tmp/wt-020 checkout -q . && git -C ../.tmp/wt-020 clean -qfd
for f in patches/v0.19.0/*.patch; do git -C ../.tmp/wt-020 apply "$f"; done
git -C ../.tmp/wt-020 add -A
git -C ../.tmp/wt-020 commit -qm "rebase <proj>"
# 每条补丁单独导出会丢「逐条」语义，改为：逐条 apply 后逐条 diff（保持一号一文件）
```

实际做法：**逐条**应用（每条单独 `git apply` → `git add` → `git commit` → `git diff HEAD^ HEAD > patches/v0.20.0/<同名>.patch`），
这样每条补丁的 `index` 行与行号都是 v0.20.0 的真实值，且保持「一条补丁一个文件」。
导出后统一校验：pristine `v0.20.0` 上按序 `git apply --check` 全绿 → `git apply` → 反序 `git apply --reverse` → `git status --porcelain` 为空。
文件编码：Git-Bash 直接重定向（UTF-8 / LF），**不经 PowerShell**。

各工程同步项：
- `pi-desktop`：`scripts/patches.mjs` 注释示例（`v0.19.0` → `v0.20.0`，目录由 pi-web 版本自动推导）；`scripts/pin-upstream.mjs` 的 `baseline`。
- `pi-desktop-hos`：`scripts/prepare-next.mjs` 的 `EXPECTED_PI_WEB_VERSION` / `PI_WEB_PATCH_TAG` / 注释基线。
- `pi-desktop-ark` / `pi-desktop-android`：`assemble-payload.mjs` 的 `PI_WEB_PATCH_TAG` 与用法注释。

## 4. 各工程执行方案

| 工程 | 版本落点 | 清理 | 构建链 |
|---|---|---|---|
| pi-desktop | `package.json` → `0.20.0` | `out/make` 内残留旧版本产物、`pi-dist/` `pi-dist.tar.gz` | `prepare-next`（`npm ci` + `next build`，补丁自动应用/回退）→ `collect-pi` → `smoke` → `electron-forge make` |
| pi-desktop-hos | `AppScope/app.json5` → `0.20.0` / `2000` | `build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz` | `collect-runtime` → `prepare-next`（Node 24.7.0 + `--max-old-space-size=12288`）→ `smoke-node22 --allow-any-node` → `collect-pi` → `collect-app` → `build-debug.ps1` |
| pi-desktop-ark | `AppScope/app.json5` → `0.20.0` / `2000` | `entry/build/`、`entry/src/main/resources/resfile/pi-web/` | `ohpm install` → `assemble-payload --apply`（补丁往返 + 依赖门禁 + 重编）→ `hvigorw assembleHap` |
| pi-desktop-android | `app/build.gradle.kts` → `versionName 0.20.0` / `versionCode 2000` | `build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/` | `provision-engine --check` → `assemble-payload --apply` → `gradlew :app:assembleDebug`（+ `assembleRelease`） |
| pi-desktop-website | `index.html` / `index_zh.html` 版本号/描述/补丁数/上游基线；`README.md` 矩阵 | — | 纯静态，无构建 |

**顺序红线（承 0.19.0 教训）**：hos 的 `collect-pi` / `collect-app` / `build-hap` 必须**早于** ark 的 `assemble-payload`；
ark 跑完后若还要重出 hos 载荷，必须重跑 hos 全链。
**新鲜度红线**：`assemble-payload` 的补丁标记判据跨版本同名必命中，因此**先清理** `build/`、`app/build/`、
`app/src/main/assets/pi-web/` 再组装，产物出来后**逐项断言**包内 `pi-web` / `next` / `pi-coding-agent` 版本（0.20.0 / 16.4.6 / 1.7.0）。

## 5. 文档与 CI

- `pi-desktop/.github/workflows/{ci,release}.yml`：`PI_REF` → `v1.7.0`、`PI_SHA` → `fb0fe823539f6d04850f6e34748c01f01f212e1f`；
  `PI_WEB_REF` → `v0.20.0`、`PI_WEB_SHA` → `ef517d7c86c6f2fbc66a901d6ff2f2215f905116`。
- `pi-desktop-android/.github/workflows/build-release.yml`：`PI_WEB_TAG` → `v0.20.0`（该流水线不钉 `pi`，`pi` 随 pi-web 的 `node_modules`）。
- 官网两页 + `README.md`；父工程 `README.md` / `README_zh.md`；四子工程 `README*.md` + `AGENTS.md` + 相关 `docs/`。
- 四端 `patches/README.md` 各新增「0.0 v0.20.0 rebase 记录（2026-12-01）」，旧的 v0.19.0 记录顺延为 `0.0b` 保留可追溯。

## 6. 待办 / 已知限制（先记录，执行后回填）

1. **移动端「上传文件夹」**：Android WebView / ArkWeb 的系统文件选择器不提供目录选择，文件夹入口可能不可用；
   需真机确认，若不可用按「能力缺口」记入 `docs/能力对照清单.md`，不改上游代码。
2. **Windows 打包态自测**：宿主若正运行 Pi Desktop，需 `--user-data-dir=<tmp> --remote-debugging-port=9222` 绕过单实例锁。
3. **Android 装机**：上轮被 MIUI「USB 安装」限制拦下（`INSTALL_FAILED_USER_RESTRICTED`），本轮按现场条件复验。
4. **推送**：按 `git-commit-structured` 纪律，本轮**不执行 `git push`**；CI 需人工推送后触发。
