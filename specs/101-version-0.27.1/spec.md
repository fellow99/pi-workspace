# 101-version-0.27.1 — 版本更新：0.27.1（补丁版本）

> 需求编号：`101-version-0.27.1` · 需求名称：版本更新：0.27.1 · 状态：发布中（四工程打 tag `v0.27.1` 并推送，触发 CI/Release）
> 基线：`pi` **v1.12.0**（`145f6b3a1f`）+ `pi-web` **v0.27.0**（`5b5b6ff0`，与 `0.27.0` 相同，未移动上游）
> 日期：2027-01-02

## 1. 范围

涉及工程：`pi-desktop`、`pi-desktop-android`、`pi-desktop-ark`、父工程 `pi-workspace`。
分支纪律：不新建分支，四工程均在当前 `main` 分支提交并推送；tag 均为 `v0.27.1`。

## 2. 版本号

| 工程 | 版本 | 编码/说明 |
|---|---|---|
| `pi-desktop` | `0.27.1` | `package.json` / `package-lock.json` |
| `pi-desktop-ark` | `0.27.1` | `AppScope/app.json5`：`versionName=0.27.1`、`versionCode=2701` |
| `pi-desktop-android` | `0.27.1` | `app/build.gradle.kts`：`versionName="0.27.1"`、`versionCode=2701` |
| 父工程 | tag `v0.27.1` | 子模块指针指向各子工程 `v0.27.1` 提交 |

## 3. 本轮相对 0.27.0 的变更

- **014-plugin-platform 第二轮**：`Settings › 插件` 混合平台插件维护（「平台」保存目标 / 列表分组 / 平台详情与启停删除 / 引导文案）、右侧面板标签栏图标化「插件」重开菜单、i18n 七语言；
- **Windows npm 安装修复**：`plugin-host` 安装器经 `cmd.exe /d /s /c` 正确执行 `npm.cmd` 并引用含空格参数，修复 `spawn npm ENOENT`；
- **三端 P014-1 补丁同步**：desktop / ark / android 补丁逐字节一致（SHA-256 `1df49f8f…`）；
- **插件侧**（父工程 `plugins/`）：session-relocate `0.1.1` / sync-daemon `0.2.1` 右侧面板 UI 排版优化（参考 Settings 常规表单）。

## 4. 发布与验证

- 各子工程提交版本 bump 后推送 `main`，并打 annotated tag `v0.27.1` 推送；
- 触发工作流：
  - `pi-desktop`：`CI`（main push）+ `Release`（tag v*）；
  - `pi-desktop-ark`：`build-hap`（main push 与 tag v*）；
  - `pi-desktop-android`：`build-release`（tag v*）；
- 使用 `gh run list/watch` 观察四端流程结果并记录；
- 敏感信息不落盘；上游子模块保持 pristine。
