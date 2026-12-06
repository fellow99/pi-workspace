# 101 — 版本更新：0.21.0（version）跨工程技术方案

> **Module:** 101-version-0.21.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-06
> **对应规格:** [`spec.md`](./spec.md) ｜ **任务清单:** [`tasks.md`](./tasks.md) ｜ **用例:** [`test-cases.md`](./test-cases.md)
> **日志目录:** 父工程 `logs/20261206-1/`（不入库）

---

## 1. 执行顺序

1. **环境评估**：`pi` @ `Branch_v1.8.0` / `v1.8.0`（`867444aa`）、`pi-web` @ `Branch_v0.21.0` / `v0.21.0`（`0b010e2d`）已由用户固化；
   五子工程均在 v0.20.0 线、各自分支（本轮**不改分支**）；本机 Node 24.7.0（`engines.node >= 22.19.0` 满足）。
2. **冲突评估**：GitHub Release v0.21.0 中文/英文正文（已取回）+ `git diff v0.20.0 v0.21.0`（373 文件 / +28978−13403）
   + pi v1.8.0 Release 说明（Breaking Changes 一节）；16 条补丁在 detached worktree 上累加 dry-run。
3. **向用户汇报**：结论「2 项须处置（i18n 键集、`window.confirm`），其余零冲突」；用户已确认处置方式（全自动执行）。
4. **补丁重生成** → 四个 `patches/v0.21.0/`（UTF-8 / LF），逐端 `apply --check` + apply→reverse 还原验证；**并补齐 `ko.ts` 键**。
5. **逐工程**：清理 → 版本号 0.21.0 / 2100 → 上游 tag 常量 → 构建 → 冒烟/断言。
6. **官网 + README + AGENTS + CI** 更新；**移除 `pi-agent-hub` submodule 与文档描述**。
7. **Code Review**（`requesting-code-review` → `receiving-code-review`）→ 修复 → 复评。
8. **测试**：构建期断言 + 打包态/真机验证 + `docs/能力对照清单.md` 端侧能力项 + **Linux arm64 打包实测**。
9. **打 tag `v0.21.0`**（五子工程 + 父工程）；**不推送**（推送留给人工）。

## 2. 冲突评估（dry-run 实测）

方法：`git -C ../pi-web worktree add --detach ../.tmp/wt-021 v0.21.0`，在 worktree 内按文件名排序逐条
`git apply --check` → `git apply` 累加；四端各自 `git checkout .` + `git clean -fd` 重置后独立测。

### 2.1 实测结果：16 条补丁中 **10 通过 / 6 冲突**（均为上下文漂移）

| 工程 | 补丁 | 结果 |
|---|---|---|
| pi-desktop | `0001-sync-daemon-settings-tab` | **FAIL**（`lib/i18n/messages/{en,zh-CN,zh-TW}.ts`） |
| pi-desktop-hos | `0001-workspace-picker-roots` | **FAIL**（`components/DirectoryPicker.tsx`、`en.ts`） |
| pi-desktop-hos | `0002` / `0003` | OK / OK（`AppShell.tsx` 重构后仍可应用） |
| pi-desktop-ark | `0001` / `0002` / `0004` / `0008` | OK |
| pi-desktop-ark | `0003-cwd-hdc-path-alias-normalize` | **FAIL**（`app/api/agent/new/route.ts`、`app/api/cwd/validate/route.ts`） |
| pi-desktop-ark | `0005-directory-picker` | **FAIL**（`app/api/cwd/browse/route.ts`、`components/DirectoryPicker.tsx`、`en.ts`） |
| pi-desktop-android | 同 ark（文件名 `0003-cwd-adb-path-alias-normalize`） | 同上 |

### 2.2 我方补丁触及 与 上游本轮改动 的交集（8 文件）与零改动清单

| 交集文件 | 上游改动 | 处置 |
|---|---|---|
| `components/AppShell.tsx` | +279/−282（toolbar-feed 重构） | 我方 `system-back` hunk 上下文完整 → 直接沿用 |
| `components/SettingsPanel.tsx` | +14/−5（dirty 跟踪 + `motion-*`） | rebase |
| `components/DirectoryPicker.tsx` | +23/−9（browse/edit 竞态守卫 + `motion-*`） | rebase |
| `app/api/agent/new/route.ts` | +7/−5（`refusal` / `httpErrorStatus`） | rebase |
| `app/api/cwd/validate/route.ts` | +8/−2（`cwdMissingBody` / ENOENT） | rebase（须保留上游 missing-cwd 语义） |
| `lib/i18n/messages/en.ts` | 拆 `enMessages` + `enLocale` | rebase + **`ko.ts` 补键** |
| `lib/i18n/messages/{zh-CN,zh-TW}.ts` | 新增键（`settings.discardChanges`、`auth.showPassword` 等） | rebase + **`ko.ts` 补键** |

上游本轮**零改动**的我方补丁触及文件（逐条 `git diff --numstat v0.20.0 v0.21.0 -- <file>` 验证）：
`components/SyncConfig.tsx`、`lib/settings-navigation.ts`、`app/api/cwd/browse/route.ts`、
`app/api/cwd/workspace-permission/route.ts`、`app/api/host/perm/route.ts`、`app/api/terminal/route.ts`、
`app/api/sessions/[id]/export/route.ts`、`lib/directory-browser.ts`、`lib/terminal-capability.ts`、
`lib/hos-sandbox-path.ts`、`lib/android-sandbox-path.ts`。

### 2.3 为什么补丁冲突不算功能冲突

上游本轮改动虽大（373 文件），但与我方 16 条补丁的 touched 列表取交集只剩 8 个文件，
且**每一处改动都是新增行 / 新增导入**，未删除或重排我方 hunk 依赖的逻辑：

- `AppShell.tsx`：`handleBranchDataChange`/`handleSessionStatsChange` 等回调被合并为 `onToolbarFeed`（重构），
  但 `handleOpenSettings`、`handleSidebarToggle`、`settingsSection`/`sidebarOpen` 状态均**保留**，
  我方 `pi-back` 监听 hunk（插入在 `handleOpenSettings` 之后）上下文完整 → `apply` 通过。
- `DirectoryPicker.tsx`：新增 `browseRef`/`editRef` 与 `motion-open-*` class；我方「沙箱根展示」hunk 落在渲染主体，未受影响。
- `agent/new/route.ts`、`cwd/validate/route.ts`：仅错误构造与状态码改用 `refusal`/`httpErrorStatus`/`cwdMissingBody`；
  我方「路径别名归一化」hunk 须与之合并（保留 `cwdMissingBody` 以免破坏 `forgetRequestedCwd`）。
- i18n 三包：新增键与 `settings.sync*` / `directoryPicker.*` **键名无重叠**（`tsc` 兜底重复键）。

### 2.4 功能层面评估（逐条）

| 0.21.0 变更 | 涉及上游文件 | 与四端的关系 | 结论 |
|---|---|---|---|
| 扩展网页卡片（ADR 0008） | `app/api/web-plugins/route.ts`、`lib/web-plugins.ts`、`components/{WebCardFrame,PluginUiCard,PluginToolCard}.tsx`、`hooks/useWebCards.ts` | 卡片跑在无网沙箱 iframe；四端不 patch 这些文件；ArkWeb/Android WebView 对 `sandbox=""` iframe 的支持 `⬜ 待真机验证` | 继承受益；失败则退化为 ANSI/浮动面板 |
| 就地编辑文本文件（ADR 0009） | `lib/text-edit*.ts`、`components/FileTextEditor.tsx`、`app/api/files/[...path]/route.ts` | 写操作仍走 `getAllowedFileRoots()`（`file-access.ts` 零改动）；四端沙箱根自动生效 | 继承受益，无冲突 |
| 输入框增高 30% | `components/ChatInput.tsx`、`lib/composer-textarea.ts` | 纯前端 | 继承受益 |
| 韩语界面 | `lib/i18n/messages/ko.ts`、`registry.ts` | 新增语言包 | 继承受益 |
| i18n 键集强校验 | `lib/i18n/types.ts` | 我方补丁新增键必须同步 `ko.ts` | **须处置（例外 1）** |
| `window.confirm` 门控 | `SettingsPanel.tsx`、`AppShell.tsx`、`FileViewer.tsx` | Android `onJsConfirm` / Ark `onConfirm` 未桥接 | **⬜ 待真机验证（例外 2）** |
| 最近 3 个文件标签常挂载 | `components/file-tab-state.ts`（`MAX_KEPT_FILE_TABS=3`） | 移动端内存略增（iframe/PDF 常驻） | 继承行为，记入待办 |
| worktree/missing-cwd 修复 | `lib/missing-cwd.ts`、`lib/forget-requested-cwd.ts`、`lib/worktree.ts` | 四端沙箱 `?cwd=` 行为受益；须保留我方 `cwdMissingBody` 语义 | 继承受益 |
| pi 1.8.0 破坏性 1：`getShellConfig` commandTransport | 上游 pi 包 | 四端 grep `getShellConfig` / `commandTransport` **0 命中** | 无影响 |
| pi 1.8.0 破坏性 2：`SessionManager.open` sessionDir | 上游 pi 包 | 四端不直接调用 | 无影响 |
| pi 1.8.0 破坏性 3：OpenRouter 图像 API 改名 | 上游 pi 包 | 四端不涉及 | 无影响 |

**环境结论**：`engines.node` 四份组合（pi 1.7.0/1.8.0、pi-web 0.20.0/0.21.0）均为 `>=22.19.0`，无新下限；
`next` 仍为 `16.4.6`，`node-pty` 仍为 `1.2.0-beta.15`；四端运行时版本不变。

## 3. 补丁重生成方案

统一在 `../.tmp/wt-021`（`v0.21.0` detached worktree）内进行，逐端执行：

```bash
# 逐条：apply → add → commit → 导出该条 diff（保持一号一文件）
git -C ../.tmp/wt-021 checkout -q . && git -C ../.tmp/wt-021 clean -qfd
# 对 FAIL 的补丁改用 3-way / 手工 rebase（fuzz 不通过时以 edit 方式重排 hunk）
for f in patches/v0.20.0/*.patch; do
  git -C ../.tmp/wt-021 apply --3way "$f" || echo "MANUAL: $f"
  git -C ../.tmp/wt-021 add -A
  git -C ../.tmp/wt-021 commit -qm "rebase <proj>"
  git -C ../.tmp/wt-021 diff HEAD^ HEAD > patches/v0.21.0/<同名>.patch
done
```

**本轮新增步骤（例外 1）**：对 desktop / hos / ark / android 的补丁，在导出前把新增 i18n 键**同时写入 `lib/i18n/messages/ko.ts`**
（英文占位）；导出后校验 `Object.keys(enMessages)` ⊆ 各语言包键集。

导出后统一校验：pristine `v0.21.0` 上按序 `git apply --check` 全绿 → `git apply` → 反序 `git apply --reverse` → `git status --porcelain` 为空。
文件编码：Git-Bash 直接重定向（UTF-8 / LF），**不经 PowerShell**。

各工程同步项：
- `pi-desktop`：`scripts/patches.mjs` 注释示例（`v0.20.0` → `v0.21.0`，目录由 pi-web 版本自动推导）；`scripts/pin-upstream.mjs` 的 `baseline`。
- `pi-desktop-hos`：`scripts/prepare-next.mjs` 的 `EXPECTED_PI_WEB_VERSION` / `PI_WEB_PATCH_TAG` / 注释基线。
- `pi-desktop-ark` / `pi-desktop-android`：`assemble-payload.mjs` 的 `PI_WEB_PATCH_TAG` 与用法注释。

## 4. 各工程执行方案

| 工程 | 版本落点 | 清理 | 构建链 |
|---|---|---|---|
| pi-desktop | `package.json` → `0.21.0` | `out/`、`pi-dist/`、`pi-dist.tar.gz`、`src-main/package.json` 锈值 | `prepare-next`（`npm ci` + `next build`，补丁自动应用/回退）→ `collect-pi` → `smoke` → `electron-forge make` |
| pi-desktop-hos | `AppScope/app.json5` → `0.21.0` / `2100` | `build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz` | `collect-runtime` → `prepare-next`（Node 24.7.0 + `--max-old-space-size=12288`）→ `smoke-node22 --allow-any-node` → `collect-pi` → `collect-app` → `build-debug.ps1` |
| pi-desktop-ark | `AppScope/app.json5` → `0.21.0` / `2100` | `entry/build/`、`entry/src/main/resources/resfile/pi-web/` | `ohpm install` → `assemble-payload --apply`（补丁往返 + 依赖门禁 + 重编）→ `hvigorw assembleHap` |
| pi-desktop-android | `app/build.gradle.kts` → `versionName 0.21.0` / `versionCode 2100` | `build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/` | `provision-engine --check` → `assemble-payload --apply` → `gradlew :app:assembleDebug`（+ `assembleRelease`） |
| pi-desktop-website | `index.html` / `index_zh.html` 版本号/描述/补丁数/上游基线；`README.md` 矩阵；**移除 `#hub` 区块** | — | 纯静态，无构建 |

**顺序红线（承 0.19.0/0.20.0 教训）**：hos 的 `collect-pi` / `collect-app` / `build-hap` 必须**早于** ark 的 `assemble-payload`；
ark 跑完后若还要重出 hos 载荷，必须重跑 hos 全链。
**新鲜度红线**：`assemble-payload` 的补丁标记判据跨版本同名必命中，因此**先清理** `build/`、`app/build/`、
`app/src/main/assets/pi-web/` 再组装，产物出来后**逐项断言**包内 `pi-web` / `next` / `pi-coding-agent` 版本（0.21.0 / 16.4.6 / 1.8.0）。

## 5. 文档、CI 与 pi-agent-hub 移除

- `pi-desktop/.github/workflows/{ci,release}.yml`：`PI_REF` → `v1.8.0`、`PI_SHA` → `867444aa64f64a5dd69efe74a620530fa5fd37ea`；
  `PI_WEB_REF` → `v0.21.0`、`PI_WEB_SHA` → `0b010e2df52dfedc249a9b573190c46cd7048efb`。
- `pi-desktop-android/.github/workflows/build-release.yml`：`PI_WEB_TAG` → `v0.21.0`。
- 官网两页 + `README.md`；父工程 `README.md` / `README_zh.md`；四子工程 `README*.md` + `AGENTS.md` + 相关 `docs/`。
- 四端 `patches/README.md` 各新增「0.0 v0.21.0 rebase 记录（2026-12-06）」，旧的 v0.20.0 记录顺延为 `0.0b` 保留可追溯。
- **`pi-agent-hub` 移除**：
  1. `git submodule deinit -f pi-agent-hub` → `git rm pi-agent-hub` → 核对 `.gitmodules` 条目消失、`git ls-files --stage pi-agent-hub` 为空；
  2. 父工程 `README.md`/`README_zh.md`：删 `pi-agent-hub` 引用（布局树、能力表、配套工程整节、许可段落）；
  3. `pi-desktop-website/{index.html,index_zh.html}`：删 `#hub` 导航锚点、`<section id="hub">` 整块；
     `pi-desktop-website/README.md`、`AGENTS.md`：删配套工程描述与 `#hub` 结构说明；
  4. `pi-desktop/README.md`（`### Current status`）/ `README_zh.md`（`### 现状`）：新增 `301-sync-daemon` 描述 + `pi-agent-hub` 独立仓库引用；
  5. 保留 `pi-desktop` 对 `@pi-agent-hub/*` npm 包依赖不变（属运行期能力）。

## 6. 待办 / 已知限制（先记录，执行后回填）

1. **移动端 `window.confirm`**：Android `onJsConfirm` / Ark `onConfirm` 未桥接；须真机确认；
   若 confirm 恒 false，按例外 2 做最小宿主桥接并更新 `docs/能力对照清单.md`。
2. **移动端扩展网页卡片**：`sandbox=""` iframe 在 ArkWeb / Android WebView 的实测表现待记录（不可用则记能力缺口）。
3. **最近 3 个文件标签常挂载**：移动端内存占用；真机观察是否需在宿主层收敛。
4. **Windows 打包态自测**：宿主若正运行 Pi Desktop，需 `--user-data-dir=<tmp> --remote-debugging-port=9222` 绕过单实例锁。
5. **鸿蒙真机**：本轮暂缓。
6. **推送**：按纪律，本轮**不执行 `git push`**；CI 需人工推送后触发。
