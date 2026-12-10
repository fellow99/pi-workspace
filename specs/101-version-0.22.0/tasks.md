# 101 — 版本更新：0.22.0（version）任务清单

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md)
> 状态：`[ ]` 待做 ｜ `[x]` 完成 ｜ `[!]` 阻塞

## 阶段 0 — 前置

- [x] T0-1 核实 `pi` @ `Branch_v1.9.0` / tag `v1.9.0`（`1a6ac0bd`）
- [x] T0-2 核实 `pi-web` @ `Branch_v0.22.0` / tag `v0.22.0`（`50ce24a3`，annotated `84321230`）
- [x] T0-3 取回 GitHub Release v0.22.0（中/英）与 pi v1.9.0 Release 说明，逐条整理功能要点
- [x] T0-4 建立 v0.22.0 detached worktree（`.tmp/wt-022`）
- [x] T0-5 19 条补丁 dry-run：15 通过 / 4 冲突（ark/android `0003`/`0005` 机械漂移）
- [x] T0-6 向用户汇报冲突评估结论；用户确认处置方式（全自动执行）

## 阶段 1 — 补丁重生成（`patches/v0.22.0/`，UTF-8/LF）

- [x] T1-1 pi-desktop：`0001-plugin-platform` 字节级拷贝 + `patches/README.md` rebase 记录
- [x] T1-2 pi-desktop-hos：4 条字节级拷贝 + `patches/README.md` rebase 记录
- [x] T1-3 pi-desktop-ark：5 条字节级拷贝 + `0003`/`0005` rebase（采纳 `isHomeRelative`，重放 cwd 沙箱根 + 目录选择器）
- [x] T1-4 pi-desktop-android：同 ark（`0003-cwd-adb-path-alias-normalize`、`0005-directory-picker`）
- [x] T1-5 往返校验：四端 apply → 反序 reverse → `git status --porcelain` 为空
- [x] T1-6 i18n 键集校验：`Object.keys(enMessages)` ⊆ 每个语言包键集
- [x] T1-7 脚本上游常量：`PIN_UPSTREAM.baseline` / `EXPECTED_PI_WEB_VERSION` / `PI_WEB_PATCH_TAG` → v0.22.0

## 阶段 2 — 各工程（清理 → 版本 → 构建 → 提交）

### pi-desktop
- [ ] T2-1 清理派生目录与旧版本产物
- [ ] T2-2 `package.json` version → `0.22.0`
- [ ] T2-3 `prepare-next`（`npm ci` + `next build`）+ `collect-pi` + `smoke` + `electron-forge make`
- [ ] T2-4 产物断言（版本徽标 / 包内 `pi-web 0.22.0` / `next 16.4.6` / `pi-coding-agent 1.9.0`）
- [ ] T2-5 提交 + tag `v0.22.0`

### pi-desktop-hos
- [ ] T3-1 清理 `build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz`
- [ ] T3-2 `AppScope/app.json5` → `0.22.0` / `2200`
- [ ] T3-3 `collect-runtime` + `prepare-next` + `smoke-node22 --allow-any-node` + `collect-pi` + `collect-app`
- [ ] T3-4 HAP 构建 + 签名 + `pack.info` 断言（`2200/0.22.0`）
- [ ] T3-5 提交 + tag `v0.22.0`

### pi-desktop-ark
- [ ] T4-1 清理 `entry/build/`、`entry/src/main/resources/resfile/pi-web/`
- [ ] T4-2 `AppScope/app.json5` → `0.22.0` / `2200`
- [ ] T4-3 `assemble-payload --apply`（7 补丁往返 + 依赖门禁 + 重编）
- [ ] T4-4 HAP 构建 + `pack.info` 断言 + 载荷版本断言
- [ ] T4-5 提交 + tag `v0.22.0`

### pi-desktop-android
- [ ] T5-1 清理 `build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/`
- [ ] T5-2 `app/build.gradle.kts` → `0.22.0` / `2200`
- [ ] T5-3 `provision-engine --check` + `assemble-payload --apply`（7 补丁往返 + 依赖门禁 + 重编）
- [ ] T5-4 `assembleDebug` / `assembleRelease` + `aapt` 版本断言（`2200/0.22.0`）
- [ ] T5-5 提交 + tag `v0.22.0`

### pi-desktop-website
- [ ] T6-1 核实 `index.html` / `index_zh.html` 版本号 / versionCode / 补丁数 / 上游基线落盘口径
- [ ] T6-2 `README.md` 版本矩阵
- [ ] T6-3 提交 + tag `v0.22.0`

## 阶段 3 — 全局收尾

- [ ] T7-1 父工程 `README.md` / `README_zh.md` 版本矩阵与状态
- [ ] T7-2 四子工程 `README*.md` / `AGENTS.md` / `docs/` 版本口径
- [ ] T7-3 `pi-desktop/.github/workflows/{ci,release}.yml` 上游钉住（`PI_REF`/`PI_WEB_REF`）
- [ ] T7-4 `pi-desktop-android/.github/workflows/build-release.yml` 的 `PI_WEB_TAG`
- [ ] T7-5 父工程 submodule 指针（`pi` → v1.9.0、`pi-web` → v0.22.0）+ 提交 + tag `v0.22.0`

## 阶段 4 — Code Review

- [ ] T8-1 `requesting-code-review`：分派 reviewer（Critical/Important/Minor 分级）
- [ ] T8-2 产出 `logs/20261210-1/REVIEW_REPORT.md`
- [ ] T8-3 `receiving-code-review`：逐条核验
- [ ] T8-4 修复提交并复评

## 阶段 5 — 测试与调试

- [ ] T9-1 构建期冒烟（`smoke-desktop` / `smoke-node22` / `assemble-payload` 断言 / `aapt`）
- [ ] T9-2 Windows 打包态：DeepSeek Key / 工作区 / 文本对话 / 图片分析对话
- [ ] T9-3 Android 真机：安装 / 启动 / 基本功能 / 能力对照清单
- [ ] T9-4 Debian 12 (x64) @ 192.168.0.135：安装 / 启动 / 基本功能
- [ ] T9-5 Ubuntu 22.04.5 (arm64) @ 192.168.0.119：**打包** / 安装 / 启动 / 基本功能
- [ ] T9-6 产出 `logs/20261210-1/TEST_REPORT.md`

## 阶段 6 — 回归与交接

- [ ] T10-1 回归复测失败项
- [ ] T10-2 交付清单：各端产物路径 / 大小 / SHA-256、tag 列表、CI 待人工推送说明

## 本轮结果（2026-12-10 回填）

- **阶段 1–4 全部完成**：四端补丁 v0.22.0 重生成（ark/android 0003 采纳 isHomeRelative 的手工重放，Reviewer 独立复验语义逐字一致）、四端构建、官网/README/CI/AGENTS 更新、Code Review（0 Critical / 2 Important——均已闭环：hos 措辞修正 + 构建验证记录轮次 10 补录）。
- **阶段 5 测试**：主机侧全绿（补丁往返/编码/键集、四端产物断言、smoke 10 PASS、hos smoke-node22 8 PASS、ark/android 依赖门禁、桌面打包态 e2e **8 PASS/0 FAIL** + probe R1–R7）。
- **外部阻塞（待用户处理，详见 `logs/20261210-1/TEST_REPORT.md`）**：
  - Ubuntu arm64 @ 192.168.0.119（pi/pi）与 Debian 12 @ 192.168.0.135（fellow99/1q2w3e4r）SSH 认证均被拒 → Linux arm64 打包/实测未执行（同 0.21.0 轮）；
  - 鸿蒙两版签名与真机复验按用户指示跳过；Android 真机覆盖装机（adb install -r）+ dumpsys 2200/0.22.0 通过，深度功能沿用上轮结论（标注沿用）。
- **tag**：六仓 v0.22.0 均已打（指向最终提交）；未推送。
