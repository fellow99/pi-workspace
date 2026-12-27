# 101-version-0.26.1 — 实施计划

> 依据 `specs/101-version-0.26.1/spec.md`；执行顺序按依赖关系编排。

## 1. 前置（已完成）

- [x] 上游固化确认：pi-web = tag v0.26.1（`5e5d582f`）；pi = tag v1.12.0（`145f6b3a1f`）
- [x] 冲突评估：补丁面 3 类文件冲突（SettingsPanel / directory-browser / session-export），其中 session-export 经用户确认**丢弃**（上游 #2311 取代）；其余机械 rebase

## 2. 阶段 A：补丁 rebase（四壳）

| # | 任务 | 要点 | 验收 |
|---|---|---|---|
| A1 | pi-desktop：rebase `0001-plugin-platform.patch` → `patches/v0.26.1/` | detached worktree 按 v0.26.1 重建；SettingsPanel 冲突手工重放（保留 #2278 Back 语义） | pristine v0.26.1 上 apply --check + apply 全绿；reverse 后工作树干净；i18n 键集校验 |
| A2 | pi-desktop-hos：rebase → `patches/v0.26.1/`（0000-plugin-platform、0001-workspace-picker-roots、~~0002-session-export~~ 丢弃、0003-system-back） | 同 A1 流程；directory-browser sort 冲突保留 #2318 | 同 A1 |
| A3 | pi-desktop-ark：rebase → `patches/v0.26.1/`（0000-plugin-platform、0001-terminal-capability、0002-cwd-sandbox-root、0003-cwd-hdc-path、~~0004-session-export~~ 丢弃、0005-directory-picker、0008-system-back） | 同 A1 | 同 A1 |
| A4 | pi-desktop-android：rebase → `patches/v0.26.1/`（同 ark，android-roots/adb-path 变体） | 同 A1 | 同 A1 |
| A5 | 更新四壳 `patches/README.md` 基线说明（pi-web v0.26.1 / pi v1.12.0）+ rebase 记录表 | 文档与目录一致 |

## 3. 阶段 B：版本钉扎、清理

| # | 任务 | 验收 |
|---|---|---|
| B1 | 四壳清理中间/临时文件（`.tmp/`、`build-*.log`、`logs/` 内 e2e 数据、`.hvigor` 缓存等只清本会话产生的） | `git status --porcelain` 只余本会话改动；`patches/v0.26.1/` 与版本文件就位 |
| B2 | pi-desktop：`package.json` version 0.26.1；`upstream.lock.json` 更新为 pi v1.12.0 + pi-web v0.26.1 | 字段全部 0.26.1 / v0.26.1 / v1.12.0 |
| B3 | pi-desktop-hos：`AppScope/app.json5` versionName 0.26.1 + versionCode 2601；`pi-dist.version` 同步 | 版本 0.26.1、versionCode 2601 |
| B4 | pi-desktop-ark：`AppScope/app.json5` versionName 0.26.1 + versionCode 2601 | 版本 0.26.1 |
| B5 | pi-desktop-android：`app/build.gradle.kts` versionName 0.26.1 + versionCode 2601 | 版本 0.26.1 |

## 4. 阶段 C：构建（按资源错峰）

| # | 任务 | 验收 |
|---|---|---|
| C1 | pi-desktop Windows x64：`prepare:next` → `npm run package` | Setup 产物 + BUILD_ID 徽标 `web v0.26.1 · pi v1.12.0` |
| C2 | pi-desktop-hos：`build-hap`（DevEco JBR，d:\oh-workspace\deveco-studio-6\） | HAP 产物 + smoke-node22 PASS |
| C3 | pi-desktop-ark：`build-hap`（复用 payload） | HAP 产物 |
| C4 | pi-desktop-android：debug + release APK（gradle，d:\android-workspace\android-studio\） | 双 APK + 版本断言 0.26.1 |
| C5 | Linux arm64（192.168.0.119 `/data/pi-workspace`）：同步 → 构建 → 环境内冒烟 | arm64 部署包可用 |

## 5. 阶段 D：文档与 CI

| # | 任务 | 验收 |
|---|---|---|
| D1 | 官网 index.html/index_zh.html：版本/状态描述 0.26.1；本工程专属插件机制区块（依据 docs/014-插件机制.md，区分 pi/pi-web/壳机制） | 双页镜像、无外部请求、口径一致 |
| D2 | 父 README/README_zh + 各子工程 README：0.26.1 口径 + 插件机制区块 | 五份 README 一致 |
| D3 | CI：pi-desktop ci.yml/release.yml、android build-release.yml：`PI_WEB_REF/PI_WEB_TAG: v0.26.1`、`PI_WEB_SHA: 5e5d582f…`、`PI_REF: v1.12.0`、`PI_SHA: 145f6b3a…` | workflow 引用更新 |
| D4 | 四壳 tag `v0.26.1` + 父工程提交子模块指针 | tag 可达 |

## 6. 阶段 E：Code Review（requesting → receiving）

- 派发 reviewer subagent：BASE=各壳 v0.25.0、HEAD=v0.26.1；范围=补丁 rebase + 版本钉扎 + 文档区块 + CI。
- Critical/Important 修复后进入测试阶段；Minor 记录留档。

## 7. 阶段 F：测试与回归

| # | 环境 | 用例 |
|---|---|---|
| F1 | Windows x64（本机，注意进程路径不自杀） | DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 → 版本徽标 |
| F2 | Debian 12 x64（192.168.0.137） | 同 F1 基本功能 |
| F3 | Ubuntu 22.04.5 arm64（192.168.0.119） | 同 F1 + arm64 部署包 |
| F4 | Android 真机（adb） | 启动 → 徽标 → 文本对话 → 图片分析 |
| F5 | 鸿蒙真机（hdc） | 按 CI 口径验证 HAP |
| F6 | 全端 | `docs/能力对照清单.md` 相关环境能力项抽测 |

## 8. 风险与对策

| 风险 | 对策 |
|---|---|
| 上游 `SettingsPanel/directory-browser` 改动致补丁 rebase 失败 | 手工重放冲突 hunk，保留上游 `useBackToClose` / 隐藏文件夹 sort 语义，逐条验证 |
| session-export 丢弃后鸿蒙/安卓进程内导出不可用 | 真机测试阶段验证；若失败针对 v0.26.1 写新守卫 patch |
| `next build` trace 行为变化（#3764db1d）破坏构建产物 | 构建后校验产物完整性（BUILD_ID、关键 chunk） |
| 多壳并发构建资源争抢 | 构建错峰：desktop Windows → hos → ark → android |
| 敏感信息落盘 | 测试 KEY/机器凭据只走运行时/env，文档一律脱敏 |