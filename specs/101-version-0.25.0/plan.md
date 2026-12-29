# 101-version-0.25.0 — 实施计划

> 依据 `specs/101-version-0.25.0/spec.md`；执行顺序按依赖关系编排。

## 1. 前置（已完成）

- [x] 上游固化确认：pi-web = tag v0.25.0（`167d493f`）；pi = tag v1.11.0（`968e93846b`）
- [x] 冲突评估：补丁面 3 类文件冲突（SettingsPanel / DirectoryPicker / directory-browser），行为面 2 项（预览密钥 fail-closed、system-back 重叠）并已获用户确认

## 2. 阶段 A：补丁 rebase（四壳并行，互不依赖）

| # | 任务 | 要点 | 验收 |
|---|---|---|---|
| A1 | pi-desktop：rebase `0001-plugin-platform.patch` → `patches/v0.25.0/` | detached worktree 按 v0.25.0 重建；SettingsPanel 冲突手工重放 | pristine v0.25.0 上 apply --check + apply 全绿；reverse 后工作树干净；i18n 键集校验 |
| A2 | pi-desktop-hos：rebase 4 条（0000–0003）→ `patches/v0.25.0/` | 同 A1 流程 | 同 A1 |
| A3 | pi-desktop-ark：rebase 7 条（0000–0008）→ `patches/v0.25.0/` | 同 A1 流程 | 同 A1 |
| A4 | pi-desktop-android：rebase 7 条（0000–0008）→ `patches/v0.25.0/` | 同 A1 流程 | 同 A1 |
| A5 | 更新四壳 `patches/README.md` 基线说明（pi-web v0.25.0 / pi v1.11.0） | 四壳各自 README 补 rebase 记录表 | 文档与目录一致 |

## 3. 阶段 B：版本钉扎、清理与 fail-closed 轮换

| # | 任务 | 验收 |
|---|---|---|
| B1 | 四壳清理中间/临时文件（`.tmp/`、`build-*.log`、`logs/` 内 e2e 数据、`.hvigor` 缓存等只清本会话产生的） | `git status --porcelain` 只余本会话改动；`patches/v0.25.0/` 与版本文件就位 |
| B2 | pi-desktop：`package.json` version 0.25.0；`upstream.lock.json` 更新为 pi v1.11.0 + pi-web v0.25.0；`host.ts` 轮换失败即中止 | 字段全部 0.25.0 / v0.25.0 / v1.11.0 |
| B3 | pi-desktop-hos：`app.json5` 版本 0.25.0 + versionCode 2500；`pi-dist.version` 同步；`src-main/main.js`（含 web_engine 副本）、`prepare-next.mjs`、`smoke-node22.mjs` fail-closed | 版本 0.25.0、versionCode 2500 |
| B4 | pi-desktop-ark：`AppScope/app.json5` 版本 0.25.0 + versionCode 2500；`payload/pi-web-launch.js` fail-closed；payload 复用 hos 侧确认 | 版本 0.25.0 |
| B5 | pi-desktop-android：`build.gradle.kts` versionName 0.25.0 + versionCode 2500；`payload/pi-web-launch.js` fail-closed | 版本 0.25.0 |

## 4. 阶段 C：构建（按资源错峰）

| # | 任务 | 验收 |
|---|---|---|
| C1 | pi-desktop Windows x64：`prepare:next` → `npm run package` | Setup 产物 + BUILD_ID 徽标 `web v0.25.0 · pi v1.11.0` |
| C2 | pi-desktop-hos：`build-hap`（DevEco JBR） | HAP 产物 + smoke-node22 PASS |
| C3 | pi-desktop-ark：`build-hap`（复用 payload） | HAP 产物 |
| C4 | pi-desktop-android：debug + release APK（gradle） | 双 APK + `dumpsys` 断言 0.25.0 |
| C5 | Linux arm64（192.168.0.119 `/data/pi-workspace`）：同步 → 构建 → 环境内冒烟 | arm64 部署包可用 |

## 5. 阶段 D：文档与 CI

| # | 任务 | 验收 |
|---|---|---|
| D1 | 官网 index.html/index_zh.html：版本/状态描述 0.25.0；本工程专属插件机制区块（依据 docs/014-插件机制.md） | 双页镜像、无外部请求、口径一致 |
| D2 | 父 README/README_zh + 各子工程 README：0.25.0 口径 + 插件机制区块 | 五份 README 一致 |
| D3 | CI：pi-desktop ci.yml/release.yml、android workflow：`PI_WEB_REF/PI_WEB_TAG: v0.25.0`、`PI_SHA: 968e938...` | workflow 引用更新 |
| D4 | 四壳 tag `v0.25.0` + 父工程提交子模块指针 | tag 可达 |

## 6. 阶段 E：Code Review（requesting → receiving）

- 派发 reviewer subagent：BASE=各壳 v0.24.1、HEAD=v0.25.0；范围=补丁 rebase + 版本钉扎 + fail-closed 轮换 + 文档区块 + CI。
- Critical/Important 修复后进入测试阶段；Minor 记录留档。

## 7. 阶段 F：测试与回归

| # | 环境 | 用例 |
|---|---|---|
| F1 | Windows x64（本机，注意进程路径不自杀） | DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 → 版本徽标 |
| F2 | Debian 12 x64（CI） | 同 F1 基本功能 |
| F3 | Ubuntu 22.04.5 arm64（192.168.0.119） | 同 F1 + arm64 部署包 |
| F4 | Android 真机（CI / adb） | 启动 → 徽标 → 文本对话 → 图片分析 |
| F5 | 鸿蒙真机（CI） | 按 CI 口径验证 HAP |
| F6 | 全端 | `docs/能力对照清单.md` 相关环境能力项抽测 |

## 8. 风险与对策

| 风险 | 对策 |
|---|---|
| 上游 `SettingsPanel/DirectoryPicker/directory-browser` 改动致补丁 rebase 失败 | 手工重放冲突 hunk，保留上游 `useBackToClose` / `compareFileNames` 语义，逐条验证 |
| 预览密钥 fail-closed 改动破坏启动冒烟 | 确认 `.next/server/preview-props.json` 存在且可写；失败日志明确指向文件 |
| 多壳并发构建资源争抢 | 构建错峰：desktop Windows → hos → ark → android |
| 敏感信息落盘 | 测试 KEY/机器凭据只走运行时/env，文档一律脱敏 |
