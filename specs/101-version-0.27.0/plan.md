# 101-version-0.27.0 — 实施计划

> 依据 `specs/101-version-0.27.0/spec.md`；执行顺序按依赖关系编排。
> 状态：全部阶段完成（用户已确认冲突处置口径；四端构建与 VM/容器验证完成；本地 tag `v0.27.0`）。

## 1. 前置（待确认）

- [x] 上游固化确认：pi-web `v0.27.0`（`5b5b6ff0`）；pi `v1.12.0`（`145f6b3a1f`）
- [x] 冲突评估：pristine v0.27.0 dry-run 确认 2 个冲突文件（DirectoryPicker / cwd browse）+ fr.ts 键集不完整
- [x] 用户确认冲突处置口径（C1/C2/fr 键/13 条补丁全保留）

## 2. 阶段 A：补丁 rebase（三壳）

| # | 任务 | 要点 | 验收 |
|---|---|---|---|
| A1 | `pi-desktop`：rebase `0001-plugin-platform.patch` → `patches/v0.27.0/` | detached worktree @ v0.27.0；补 `fr.ts` 七键；其余干净应用 | pristine v0.27.0 上 apply --check + apply 全绿；reverse 后干净；七语言包键集/占位符校验通过 |
| A2 | `pi-desktop-ark`：rebase 6 条 → `patches/v0.27.0/` | `0000` 补 fr 七键；`0002`/`0003`/`0005` 合并 `route.ts` 权限错误处理；`0005` 手工合并 `DirectoryPicker.tsx`（保留根 Tab/无路径输入 + 移植上游键盘导航与 a11y）；`0005` 补 fr 六键；`0001`/`0008` 干净 | 顺序 apply 全绿；reverse 后干净；`PICKER_CONTRACT_MARKER` 等标记保留；i18n 七语言包一致 |
| A3 | `pi-desktop-android`：rebase 6 条 → `patches/v0.27.0/` | 同 A2（`android-roots` / `adb` 变体） | 同 A2 |
| A4 | 更新三壳 `patches/README.md` 基线说明（v0.27.0 / pi v1.12.0）与 rebase 记录 | 文档与目录一致 | 补丁数/冲突说明准确 |

## 3. 阶段 B：清理与版本钉扎

| # | 任务 | 验收 |
|---|---|---|
| B1 | 清理三壳中间/临时文件（本会话/历史遗留的 `build/`、`pi-dist/`、`pi-dist.tar.gz`、`.collect-pi-tmp`、`logs/` 证据、`.tmp/` 等只清构建中间产物，保留源码与已有文档证据）；确认 `pi-web`/`pi` 工作树 pristine | `git status --porcelain` 只余本会话改动；`pi-web` 无修改 |
| B2 | `pi-desktop`：`package.json` version 0.27.0 / `package-lock.json` 顶部版本同步；`pin:upstream`（若有锁文件）与 `AGENTS.md`/README 口径 | 字段全部 0.27.0 / v0.27.0 / v1.12.0 |
| B3 | `pi-desktop-ark`：`AppScope/app.json5` versionName 0.27.0 + versionCode 2700；`assemble-payload` 引用 `patches/v0.27.0` | 版本 0.27.0 / 2700 |
| B4 | `pi-desktop-android`：`app/build.gradle.kts` versionName 0.27.0 + versionCode 2700；`assemble-payload` 引用 `patches/v0.27.0` | 版本 0.27.0 / 2700 |

## 4. 阶段 C：构建

| # | 任务 | 验收 |
|---|---|---|
| C1 | `pi-desktop` Windows x64：`npm ci`（按脚本）→ `prepare:next` → `collect:pi` → `package`/`make` | Setup/zip 产物；BUILD_ID；载荷内 `pi-web 0.27.0`；`smoke-desktop` 通过 |
| C2 | `pi-desktop-ark`：`prepare-next` → `collect-pi` → `assemble-payload --apply` → hvigor `assembleHap`（DevEco `d:\oh-workspace\deveco-studio-26\`） | HAP 产物（必要时 debug 签名）；`pack.info` 2700/0.27.0；载荷版本断言 `0.27.0` |
| C3 | `pi-desktop-android`：`assemble-payload`（含 provision engine/cli 按现有缓存）→ `gradlew assembleDebug` / `assembleRelease`（Android Studio JBR/`d:\android-workspace\android-studio\`） | debug + release APK；`aapt` versionName 0.27.0 / versionCode 2700；载荷版本断言 `0.27.0` |
| C4 | 构建问题修复：任何编译/类型/载荷断言失败 | 根因修复后重跑全绿 |

## 5. 阶段 D：文档、官网、CI、tag

| # | 任务 | 验收 |
|---|---|---|
| D1 | 官网 `index.html` / `index_zh.html`：版本/状态/补丁口径更新为 0.27.0；双页同步；无外部请求 | 双页 1:1 镜像；版本 0.27.0 / 2700 |
| D2 | 父 README（英/中）+ 四子工程 README：0.27.0 口径更新 | 五处 README 一致 |
| D3 | CI workflows：`pi-desktop` `ci.yml`/`release.yml`、`pi-desktop-android` `build-release.yml`、`pi-desktop-ark` `build-hap.yml`：`PI_WEB_TAG/REF`、`PI_WEB_SHA` 更新为 v0.27.0 / `5b5b6ff0935f74289488d097ea9d85a43f577dc6`；`PI_REF/PI_SHA` 保持 v1.12.0 | workflow 引用更新且 SHA 断言一致 |
| D4 | 四子工程分别提交（Conventional Commits）并打 tag `v0.27.0`；父工程提交子模块指针与 specs/logs | tag 可达、工作树干净 |

## 6. 阶段 E：Code Review（requesting → receiving）

- E1 `requesting-code-review`：派发独立 reviewer subagent，范围 = 各壳 v0.26.1 → v0.27.0 改动（补丁 rebase、版本钉扎、README、CI、官网），附 spec 引用与 diff。
- E2 `receiving-code-review`：逐条核验（源码/测试证据），按优先级修复 Critical/Important；必要时复检。
- E3 `REVIEW_REPORT.md` 归档 `logs/20270101-1/`。

## 7. 阶段 F：Docker 容器测试（tests/）

| # | 环境 | 用例 |
|---|---|---|
| F1 | `tests/windows-x64`（Windows 11 VM，KVM） | 安装 0.27.0 Setup → 首屏 → `probe.sh` R1–R7 → 基本功能四件套（API KEY 运行时注入 → 沙箱工作区 → 「介绍一下你自己」→ 图片分析）→ 能力清单抽测 |
| F2 | `tests/linux-x64`（Docker noVNC + CDP） | Linux x64 包（若本机可构建 or 用 CI 产物）→ `probe.sh` → 基本功能四件套 |
| F3 | `tests/ohos-arm64`（Docker + QEMU） | 安装/更新 `pi-desktop-ark` HAP → 启动/首屏/徽标 → 基本功能四件套（若网络/模型可达）→ 能力清单抽测（以容器可验证范围为限） |
| F4 | `tests/android-arm64` / 既有 arm64 宿主（192.168.0.119） | 说明：Docker Desktop（amd64）无法运行 arm64 Android/Electron；走 native arm64 宿主（见 tests README）或明确记录未测原因 |
| F5 | `docs/能力对照清单.md` 相关能力抽测 | 记录各端能力状态（✅/🔧/⚠️/❌/⬜），不阻断发版但登记 |

## 8. 风险与对策

| 风险 | 对策 |
|---|---|
| DirectoryPicker 手工合并引入运行时回归（根 Tab/键盘/权限） | 合并后跑 `next build` 类型检查 + 组件/路由测试；真机/容器验证选择器与沙箱工作区创建 |
| fr.ts 键集不一致导致 build/test 失败 | 脚本校验 7 语言包键集与占位符一致后再构建 |
| 上游 cookie 改名（`pi_web_session_http`）影响桌面壳登录注入 | 检查 `src/main/host.ts` cookie 注入兼容性；启动态实测首屏 |
| 陈旧载荷未清理导致版本断言假通过（历史坑） | 清理 `build/`/`pi-dist`/`assets/pi-web` 后强制重编，构建后断言包内 package.json 版本为 0.27.0 |
| 多壳并发构建争抢资源 | 错峰构建：desktop → ark → android |
| 容器测试资源/网络受限 | 逐环境启动并记录实际结果；不可用环境明确登记原因，不伪造通过 |
| 敏感信息落盘 | 测试 KEY/凭据只经运行时注入；日志/报告/截图脱敏；提交前 grep 校验 |
