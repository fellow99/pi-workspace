# 101 — 版本更新：0.20.0（version）任务清单

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md)
> 状态：`[ ]` 待做 ｜ `[x]` 完成 ｜ `[!]` 阻塞

## 阶段 0 — 前置

- [x] T0-1 核实 `pi` @ `Branch_v1.7.0` / tag `v1.7.0`（`fb0fe82`）
- [x] T0-2 核实 `pi-web` @ `Branch_v0.20.0` / tag `v0.20.0`（`ef517d7`，annotated `06b0012e`）
- [x] T0-3 取回 GitHub Release v0.20.0 中文正文与 pi v1.7.0 Release 说明，逐条整理功能要点
- [x] T0-4 建立 v0.20.0 detached worktree（`../.tmp/wt-020`）
- [x] T0-5 16 条补丁 dry-run：**16 通过 / 0 冲突**
- [x] T0-6 向用户汇报冲突评估结论（零阻断性冲突、零功能冲突）

## 阶段 1 — 补丁重生成（`patches/v0.20.0/`，UTF-8/LF）

- [x] T1-1 pi-desktop：`0001-sync-daemon-settings-tab` 重生成
- [x] T1-2 pi-desktop-hos：`0001` / `0002` / `0003` 重生成
- [x] T1-3 pi-desktop-ark：`0001` / `0002` / `0003` / `0004` / `0005` / `0008` 重生成
- [x] T1-4 pi-desktop-android：同上 6 条重生成
- [x] T1-5 往返校验：四端 apply → 反序 reverse → `git status --porcelain` 为空
- [x] T1-6 各工程 `patches/README.md` 新增「0.0 v0.20.0 rebase 记录」，旧记录顺延 `0.0b`
- [x] T1-7 脚本上游常量：`PIN_UPSTREAM.baseline` / `EXPECTED_PI_WEB_VERSION` / `PI_WEB_PATCH_TAG` → v0.20.0

## 阶段 2 — 各工程（清理 → 版本 → 构建 → 提交）

### pi-desktop
- [x] T2-1 清理派生目录与旧版本产物
- [x] T2-2 `package.json` version → `0.20.0`
- [x] T2-3 `prepare-next`（`npm ci` + `next build`）+ `collect-pi` + `smoke` + `electron-forge make`
- [x] T2-4 产物断言（版本徽标 / 包内 `pi-web 0.20.0` / `next 16.4.6` / `pi-coding-agent 1.7.0`）
- [x] T2-5 提交 + tag `v0.20.0`

### pi-desktop-hos
- [x] T3-1 清理 `build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz`
- [x] T3-2 `AppScope/app.json5` → `0.20.0` / `2000`
- [x] T3-3 `collect-runtime` + `prepare-next` + `smoke-node22 --allow-any-node` + `collect-pi` + `collect-app`
- [x] T3-4 HAP 构建 + 签名 + `pack.info` 断言（`2000/0.20.0`）
- [x] T3-5 提交 + tag `v0.20.0`

### pi-desktop-ark
- [x] T4-1 清理 `entry/build/`、`entry/src/main/resources/resfile/pi-web/`
- [x] T4-2 `AppScope/app.json5` → `0.20.0` / `2000`
- [x] T4-3 `assemble-payload --apply`（6 补丁往返 + 依赖门禁 + 重编）
- [x] T4-4 HAP 构建 + `pack.info` 断言 + 载荷版本断言
- [x] T4-5 提交 + tag `v0.20.0`

### pi-desktop-android
- [x] T5-1 清理 `build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/`
- [x] T5-2 `app/build.gradle.kts` → `0.20.0` / `2000`
- [x] T5-3 `provision-engine --check` + `assemble-payload --apply`（6 补丁往返 + 依赖门禁 + 重编）
- [x] T5-4 `assembleDebug` / `assembleRelease` + `aapt` 版本断言（`2000/0.20.0`）
- [x] T5-5 提交 + tag `v0.20.0`

### pi-desktop-website
- [x] T6-1 `index.html` / `index_zh.html`：版本号 / versionCode / 补丁数 / 上游基线 / 各版状态
- [x] T6-2 `README.md` 版本矩阵
- [x] T6-3 提交 + tag `v0.20.0`

## 阶段 3 — 全局收尾

- [x] T7-1 父工程 `README.md` / `README_zh.md` 版本矩阵与状态
- [x] T7-2 四子工程 `README*.md` / `AGENTS.md` / `docs/` 版本口径
- [x] T7-3 `pi-desktop/.github/workflows/{ci,release}.yml` 上游钉住
- [x] T7-4 `pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG`
- [x] T7-5 父工程 `docs/能力对照清单.md` 新增本轮小节
- [x] T7-6 父工程 submodule 指针 + 提交 + tag `v0.20.0`

## 阶段 4 — Code Review

- [x] T8-1 `requesting-code-review`：分派 reviewer（Critical/Important/Minor 分级）→ **3 Critical / 5 Important / 8 Minor**
- [x] T8-2 产出 `logs/20261201-1/REVIEW_REPORT.md`
- [x] T8-3 `receiving-code-review`：18 条逐条核验（Critical 3 / Important 5 全部成立并修复；Minor 9–13 顺手修复，14–16 为流程建议已执行）
- [x] T8-4 修复提交并复评（复评无新增 Critical）

## 阶段 5 — CI 与交接

- [x] T9-1 交付清单：各端产物路径 / 大小 / SHA-256、tag 列表、CI 待人工推送说明
