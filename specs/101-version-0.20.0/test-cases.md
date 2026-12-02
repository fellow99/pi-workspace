# 101 — 版本更新：0.20.0（version）测试用例

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md) ｜ **任务:** [`tasks.md`](./tasks.md)
> 状态：`✅ PASS` / `❌ FAIL` / `⬜ 未执行`（环境不具备）/ `🅿 BLOCK`（外部阻塞）。
> **证据目录（不入库）**：父工程 `logs/20261201-1/`（`BUILD_EVIDENCE.md` + `desktop-*.log` / `hos-build.log` / `ark-build.log` / `android-build.log` / `device-test.log`）
>
> **本轮测试边界（实际结果）**
> ① **Windows**：打包态验证完成 —— `smoke-desktop` 10 PASS、打包态 `probe-renderer` 7 PASS、徽标 `web v0.20.0 · pi v1.7.0`、
> `GET /api/open-in-explorer` → `supported:true`。**DeepSeek Key / 工作区 / 真实文本对话 / 图片分析对话本轮未复测**（沿用 0.19.0 结论）。
> ② **HarmonyOS**：设备 `pci_mpc_lite` 已连接（`bm dump -a` 42 个应用、无 Pi 应用），但 382 MB HAP 经 `hdc app install -r` 传输中通道中断
> （`SendWithCmd hChannel nullptr` → `E000004` → `E001005`），**两版 HAP 均未装机**。
> ③ **Android**：`adb devices` 为空，**无设备接入，未装机**。

## A. 上游基线与补丁（构建前，主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| A-1 | `pi` 工作树版本 | `git describe` = `v1.7.0`，分支 `Branch_v1.7.0`，`git status` 干净 | ✅ PASS（`fb0fe82`，轻量 tag） |
| A-2 | `pi-web` 工作树版本 | `git describe` = `v0.20.0`，分支 `Branch_v0.20.0`，`git status` 干净 | ✅ PASS（`ef517d7c`，annotated `06b0012e`） |
| A-3 | 16 条补丁在 pristine `v0.20.0` 上 | 按文件名排序**依次** `git apply --check` 全绿 | ✅ PASS（1/3/6/6 全通过；后序补丁依赖前序已应用） |
| A-4 | 补丁往返 | apply 全部 → 反序 `--reverse` → `git status --porcelain` 为空 | ✅ PASS（四端 residue = 0） |
| A-5 | 补丁编码 | 全部 `v0.20.0/*.patch` 为 UTF-8 且无 CRLF | ✅ PASS（逐文件 CRLF 计数 0） |
| A-6 | 补丁集合一致性 | 每端 `patches/v0.20.0` 文件数 = 1 / 3 / 6 / 6，文件名与 `v0.19.0` 同名 | ✅ PASS |
| A-7 | 构建后上游 pristine | 四端构建结束后 `../pi`、`../pi-web` 的 `git status --porcelain` 为空 | ✅ PASS（`prepare-next` / `assemble-payload` 均已回退补丁） |

## B. 版本号与产物（构建后）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| B-1 | pi-desktop `package.json` | `version` = `0.20.0`；安装包名含 `0.20.0` | ✅ PASS（`Pi Desktop-0.20.0 Setup.exe`） |
| B-2 | pi-desktop 载荷 | 包内 `pi-web` = `0.20.0`、`next` = `16.4.6`、`pi-coding-agent` = `1.7.0` | ✅ PASS（另测 `pi-tui 1.7.0` / `node-pty 1.2.0-beta.15`） |
| B-3 | pi-desktop 运行时徽标 | `web v0.20.0 · pi v1.7.0` | ✅ PASS（渲染层读取 `v0.20.0 · pi v1.7.0`） |
| B-4 | hos `AppScope/app.json5` | `versionCode 2000` / `versionName 0.20.0` | ✅ PASS（另有 `src-main/package.json` 门禁拦截并修正） |
| B-5 | hos HAP `pack.info` | `2000` / `0.20.0`，HAP 内嵌 manifest 同值 | ✅ PASS（`pack.info` + `module.json` + `resources/app/package.json` 三处一致） |
| B-6 | ark `app.json5` + `pack.info` | `2000` / `0.20.0` | ✅ PASS（`module.json` 同为 2000/0.20.0） |
| B-7 | ark 载荷归档 | 包内 `pi-web 0.20.0` / `pi-coding-agent 1.7.0` | ✅ PASS（85.7 MiB / `976588e3…`，`pi-web.version` 与归档一致） |
| B-8 | android `aapt dump badging` | `versionCode='2000'` / `versionName='0.20.0'` | ✅ PASS（debug / release 同） |
| B-9 | android 载荷归档 | 包内 `pi-web 0.20.0` / `next 16.4.6` / `pi-coding-agent 1.7.0` | ✅ PASS（76.9 MiB / `4a9b2b4d…`） |
| B-10 | 官网两页 | 版本号、versionCode、补丁数、上游基线均为 0.20.0 / 2000 / v1.7.0 | ✅ PASS（两页 + 站点 `README.md`） |
| B-11 | README/AGENTS | 父工程 + 五子工程无残留 0.19.0 当轮口径 | ✅ PASS（历史轮次记录里的旧数字按设计保留） |
| B-12 | CI workflow | `PI_REF`/`PI_SHA`/`PI_WEB_REF`/`PI_WEB_SHA`/`PI_WEB_TAG` 与 §3.1 一致 | ✅ PASS（`pi` v1.7.0 = `fb0fe82…`，`pi-web` v0.20.0 = `ef517d7c…`） |

## C. 功能冒烟（主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| C-1 | `smoke-desktop` | 全 PASS（0 FAIL） | ✅ PASS（10 PASS / 0 FAIL） |
| C-2 | `smoke-node22 --allow-any-node` | 0 FAIL | ✅ PASS（8 PASS / 2 SKIP / 0 FAIL） |
| C-3 | 依赖门禁（ark/android `assemble-payload`） | 通过，无「构建树逐条比对」误报 | ✅ PASS |
| C-4 | 桌面打包态 `probe-renderer` | 全 PASS | ✅ PASS（7 PASS / 0 FAIL；首次 attach 过早会 R4 FAIL，UI 稳定后重跑即通过） |
| C-5 | 版本徽标 | 见 B-3 | ✅ PASS |
| C-6 | 文件树管理（新建文件夹 / 重命名 / 删除 / 撤销） | 沙箱工作区内可用；`.git` 与项目文件夹被拒 | ⬜ 未执行（需在打包态 UI 逐项点验；服务端权限沿用 `/api/files` 允许列表，已有上游单测覆盖） |
| C-7 | 上传文件夹（桌面/HOS） | 目录结构保留，点开头条目被跳过 | ⬜ 未执行（需 UI 拖放/选择器人工验证） |
| C-8 | 上传文件夹（Android / Ark 真机） | 记录实际表现（可用 / 不可用 = 能力缺口） | ⬜ 未执行（真机未装机，见 D 段） |
| C-9 | 「在访达/资源管理器中显示」 | 桌面出现并可打开；移动端不出现该入口 | ✅ 部分：桌面侧 `GET /api/open-in-explorer` → `{supported:true,platform:"win32"}`（门控成立）；移动端入口隐藏未在真机确认 |
| C-10 | 扩展斜杠命令参数补全 | 输入扩展命令后出现参数建议 | ⬜ 未执行（需带 `getArgumentCompletions` 的扩展人工验证） |
| C-11 | 设置 › 模型批量删除 | 自定义 provider 多选删除后保存生效 | ⬜ 未执行 |
| C-12 | 触屏侧边栏行高 | 移动端行高变大，列表不再混用尺寸 | ⬜ 未执行（CSS token 由 `(pointer: coarse)` 触发，需真机） |
| C-13 | 文本对话（DeepSeek） | `stopReason=stop`，正常输出 | ⬜ 本轮未复测（0.19.0 轮为 825 字符 / `stopReason=stop`） |
| C-14 | 图片分析对话 | 模型支持图片时正常返回 | ⬜ 本轮未复测（0.19.0 轮亦未在本机执行） |

## D. 真机

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| D-1 | Android `adb install -r` | 安装成功 | 🅿 BLOCK：`adb devices` 为空，**无设备接入** |
| D-2 | Android 启动 / 版本 | 冷启动进入 UI，版本 0.20.0 / 2000 | 🅿 BLOCK（同上；APK 已产出：debug 482,223,733 B / release 473,191,483 B） |
| D-3 | hos HAP `hdc app install -r` | 安装并启动成功 | 🅿 BLOCK：`hdc app install -r` 传输 382 MB HAP 时通道中断（`SendWithCmd hChannel nullptr`），随后 `E000004` → `E001005`；设备 `pci_mpc_lite` 初始可达且无 Pi 应用 |
| D-4 | ark HAP 同上 | 安装并启动成功 | 🅿 BLOCK（同上；HAP 已产出 136,126,912 B） |

## E. 提交与 tag

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| E-1 | 提交信息 | type 在表内；中文 description 无句号；body 列表 `；` 结尾；无 AI footer | ✅ PASS（10 个提交，type 仅用 `chore` / `ci` / `docs`；逐条 `git log --format=fuller -1` 核对） |
| E-2 | 提交 Author | `--author` 指定的 AI 工具名 + 模型名 @`aicoder.pcitech.com` | ✅ PASS（全部提交 author = `Pi Desktop <jkh-d-deepseek-flash@aicoder.pcitech.com>`，committer 为本地 git 身份） |
| E-3 | 暂存纪律 | 未使用 `git add -A` / `git add .` | ✅ PASS（逐文件 `git add <path>`） |
| E-4 | 分支 | 六仓库分支未变（不新建、不切换） | ✅ PASS（父工程与五子工程均仍在 `main`，无新建/切换） |
| E-5 | tag | 五子工程 + 父工程均有 `v0.20.0` | ✅ PASS（`git describe --tags` 六仓库均为 `v0.20.0`；父工程 tag 指向最终文档提交 `be4763a` 之后的台账提交） |
| E-6 | 推送 | 五个子工程 + 父工程推送 `main` 与 tag `v0.20.0`（用户明确授权覆盖技能默认禁令） | ✅ PASS（六个仓库均推送成功；CI 结果见 F 段） |

## F. CI 与 Release（推送后实测）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| F-1 | `pi-desktop` CI（run #27，`push main` @ `bb33fc5`） | 四平台 job 全绿 | ✅ PASS（`ubuntu-24.04` / `ubuntu-24.04-arm` / `macos-latest` / `windows-latest` 均 success，19/19 steps，≈8m13s） |
| F-2 | `pi-desktop` Release（run #16，`push tag v0.20.0` @ `bb33fc5`） | 产物构建 + 发布 GitHub Release | ✅ PASS（4 平台 build + `publish GitHub Release` 全 success，≈20m28s；发布 12 个资产，Windows `Setup.exe` 342,637,568 B） |
| F-3 | `pi-desktop-android` build-release（run #29，`push tag v0.20.0` @ `f7050f9`） | 载荷组装 + APK + 发布 Release | ✅ PASS（≈4m42s；发布 `pi-desktop-android-v0.20.0.apk` 489,138,607 B + `.sha256`） |
| F-4 | CI 中的上游钉住校验 | 检出 `pi` v1.7.0 / `pi-web` v0.20.0 且 SHA 断言通过 | ✅ PASS（`ci.yml` / `release.yml` 的 `test "${actual}" = "${PI_SHA}"` 未报错，说明钉住常量正确） |
