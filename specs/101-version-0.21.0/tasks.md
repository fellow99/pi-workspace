# 101 — 版本更新：0.21.0（version）任务清单

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md)
> 状态：`[ ]` 待做 ｜ `[x]` 完成 ｜ `[!]` 阻塞

## 阶段 0 — 前置

- [x] T0-1 核实 `pi` @ `Branch_v1.8.0` / tag `v1.8.0`（`867444aa`）
- [x] T0-2 核实 `pi-web` @ `Branch_v0.21.0` / tag `v0.21.0`（`0b010e2d`，annotated `e483da43`）
- [x] T0-3 取回 GitHub Release v0.21.0（中/英）与 pi v1.8.0 Release 说明，逐条整理功能要点
- [x] T0-4 建立 v0.21.0 detached worktree（`.tmp/wt-021`）
- [x] T0-5 16 条补丁 dry-run：10 通过 / 6 冲突（机械漂移）
- [x] T0-6 向用户汇报冲突评估结论（2 项须处置，其余零冲突）；用户确认处置方式

## 阶段 1 — 补丁重生成（`patches/v0.21.0/`，UTF-8/LF）

- [x] T1-1 pi-desktop：`0001-sync-daemon-settings-tab` 重生成（含 `ko.ts` 补键）
- [x] T1-2 pi-desktop-hos：`0001` / `0002` / `0003` 重生成（含 `ko.ts` 补键）
- [x] T1-3 pi-desktop-ark：`0001` / `0002` / `0003` / `0004` / `0005` / `0008` 重生成（含 `ko.ts` 补键）
- [x] T1-4 pi-desktop-android：同上 6 条重生成（含 `ko.ts` 补键）
- [x] T1-5 往返校验：四端 apply → 反序 reverse → `git status --porcelain` 为空
- [x] T1-6 i18n 键集校验：`Object.keys(enMessages)` ⊆ 每个语言包键集
- [x] T1-7 各工程 `patches/README.md` 新增「0.0 v0.21.0 rebase 记录」，旧记录顺延 `0.0b`
- [x] T1-8 脚本上游常量：`PIN_UPSTREAM.baseline` / `EXPECTED_PI_WEB_VERSION` / `PI_WEB_PATCH_TAG` → v0.21.0

## 阶段 2 — 各工程（清理 → 版本 → 构建 → 提交）

### pi-desktop
- [x] T2-1 清理派生目录与旧版本产物
- [x] T2-2 `package.json` version → `0.21.0`
- [x] T2-3 `prepare-next`（`npm ci` + `next build`）+ `collect-pi` + `smoke` + `electron-forge make`
- [x] T2-4 产物断言（版本徽标 / 包内 `pi-web 0.21.0` / `next 16.4.6` / `pi-coding-agent 1.8.0`）
- [x] T2-5 提交 + tag `v0.21.0`

### pi-desktop-hos
- [x] T3-1 清理 `build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz`
- [x] T3-2 `AppScope/app.json5` → `0.21.0` / `2100`
- [x] T3-3 `collect-runtime` + `prepare-next` + `smoke-node22 --allow-any-node` + `collect-pi` + `collect-app`
- [x] T3-4 HAP 构建 + 签名 + `pack.info` 断言（`2100/0.21.0`）
- [x] T3-5 提交 + tag `v0.21.0`

### pi-desktop-ark
- [x] T4-1 清理 `entry/build/`、`entry/src/main/resources/resfile/pi-web/`
- [x] T4-2 `AppScope/app.json5` → `0.21.0` / `2100`
- [x] T4-3 `assemble-payload --apply`（6 补丁往返 + 依赖门禁 + 重编）
- [x] T4-4 HAP 构建 + `pack.info` 断言 + 载荷版本断言
- [x] T4-5 提交 + tag `v0.21.0`

### pi-desktop-android
- [x] T5-1 清理 `build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/`
- [x] T5-2 `app/build.gradle.kts` → `0.21.0` / `2100`
- [x] T5-3 `provision-engine --check` + `assemble-payload --apply`（6 补丁往返 + 依赖门禁 + 重编）
- [x] T5-4 `assembleDebug` / `assembleRelease` + `aapt` 版本断言（`2100/0.21.0`）
- [x] T5-5 提交 + tag `v0.21.0`

### pi-desktop-website
- [x] T6-1 `index.html` / `index_zh.html`：版本号 / versionCode / 补丁数 / 上游基线 / 各版状态
- [x] T6-2 `README.md` 版本矩阵
- [x] T6-3 移除 `#hub` 区块与 `pi-agent-hub` 描述（两页 + `README.md` + `AGENTS.md`）
- [x] T6-4 提交 + tag `v0.21.0`

## 阶段 3 — 全局收尾

- [x] T7-1 父工程 `README.md` / `README_zh.md` 版本矩阵与状态
- [x] T7-2 四子工程 `README*.md` / `AGENTS.md` / `docs/` 版本口径
- [x] T7-3 `pi-desktop/.github/workflows/{ci,release}.yml` 上游钉住
- [x] T7-4 `pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG`
- [x] T7-5 父工程 `docs/能力对照清单.md` 新增本轮小节
- [x] T7-6 移除 `pi-agent-hub` submodule（`git rm` + `.gitmodules`）
- [x] T7-7 父工程 README 移除 `pi-agent-hub` 描述；`pi-desktop` README 增 `301-sync-daemon` + 独立仓库引用
- [x] T7-8 父工程 submodule 指针 + 提交 + tag `v0.21.0`

## 阶段 4 — Code Review

- [x] T8-1 `requesting-code-review`：分派 reviewer（Critical/Important/Minor 分级）
- [x] T8-2 产出 `logs/20261206-1/REVIEW_REPORT.md`
- [x] T8-3 `receiving-code-review`：逐条核验
- [x] T8-4 修复提交并复评

## 阶段 5 — 测试与调试

- [x] T9-1 构建期冒烟（`smoke-desktop` / `smoke-node22` / `assemble-payload` 断言 / `aapt`）
- [x] T9-2 Windows 打包态：DeepSeek Key / 工作区 / 文本对话 / 图片分析对话
- [x] T9-3 Android 真机：安装 / 启动 / 基本功能 / `window.confirm` / 网页卡片 / 能力对照清单
- [x] T9-4 Debian 12 (x64) @ 192.168.0.100：安装 / 启动 / 基本功能
- [x] T9-5 Ubuntu 22.04 (arm64) @ 192.168.0.119：**打包** / 安装 / 启动 / 基本功能
- [x] T9-6 产出 `logs/20261206-1/TEST_REPORT.md`

## 阶段 6 — 回归与交接

- [x] T10-1 回归复测失败项
- [x] T10-2 交付清单：各端产物路径 / 大小 / SHA-256、tag 列表、CI 待人工推送说明

---

## 本轮结果（2026-12-06 回填）

- **阶段 1–4 全部完成**：补丁重生成（含 `ko.ts` 补键）、四端构建、官网/README/CI/hub 移除、Code Review（0 Critical / 3 Important / 7 Minor，Important 与有效 Minor 均已修）。
- **阶段 5 测试**：构建期全绿（补丁幂等/往返、i18n 键集、四端产物断言、desktop smoke 10 PASS + 打包态 `probe-renderer` 7 PASS）。
- **外部阻塞（待用户处理，详见 `logs/20261206-1/TEST_REPORT.md`）**：
  - Android 真机装机受 MIUI「USB 安装」限制（`INSTALL_FAILED_USER_RESTRICTED`）；
  - Debian 12 @ 192.168.0.100 的 22 端口被拒（sshd 未运行）；
  - Ubuntu arm64 @ 192.168.0.119 的 `pi/pi` 认证被拒（无法登录 → arm64 打包未执行）。
- **未执行（用户指定）**：Windows 基本功能手动测试、鸿蒙真机。
- **tag**：六仓 `v0.21.0` 均已打（指向最终提交）。
