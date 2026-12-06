# 101 — 版本更新：0.21.0（version）测试用例

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md) ｜ **任务:** [`tasks.md`](./tasks.md)
> 状态：`✅ PASS` / `❌ FAIL` / `⬜ 未执行`（环境不具备）/ `🅿 BLOCK`（外部阻塞）。
> **证据目录（不入库）**：父工程 `logs/20261206-1/`。
>
> **测试边界**：Windows（打包态）、Android 真机（已连数据线）、Debian 12 x64、Ubuntu 22.04 arm64。
> 鸿蒙真机**暂缓**。敏感信息（API Key / 口令 / SSH 凭据）仅运行期注入，不落盘。

## A. 上游基线与补丁（构建前，主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| A-1 | `pi` 工作树版本 | `git describe` = `v1.8.0`，分支 `Branch_v1.8.0` | ⬜ |
| A-2 | `pi-web` 工作树版本 | `git describe` = `v0.21.0`，分支 `Branch_v0.21.0` | ⬜ |
| A-3 | 16 条补丁在 pristine `v0.21.0` 上 | 按文件名排序**依次** `git apply --check` 全绿 | ⬜ |
| A-4 | 补丁往返 | apply 全部 → 反序 `--reverse` → `git status --porcelain` 为空 | ⬜ |
| A-5 | 补丁编码 | 全部 `v0.21.0/*.patch` 为 UTF-8 且无 CRLF | ⬜ |
| A-6 | 补丁集合一致性 | 每端 `patches/v0.21.0` 文件数 = 1 / 3 / 6 / 6 | ⬜ |
| A-7 | **i18n 键集完整性** | `Object.keys(enMessages)` ⊆ `en/zh-CN/zh-TW/ko` 各语言包键集 | ⬜ |
| A-8 | 构建后上游 pristine | 四端构建结束后 `../pi`、`../pi-web` 的 `git status --porcelain` 为空 | ⬜ |

## B. 版本号与产物（构建后）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| B-1 | pi-desktop `package.json` | `version` = `0.21.0`；安装包名含 `0.21.0` | ⬜ |
| B-2 | pi-desktop 载荷 | 包内 `pi-web` = `0.21.0`、`next` = `16.4.6`、`pi-coding-agent` = `1.8.0` | ⬜ |
| B-3 | pi-desktop 运行时徽标 | `web v0.21.0 · pi v1.8.0` | ⬜ |
| B-4 | hos `AppScope/app.json5` | `versionCode 2100` / `versionName 0.21.0` | ⬜ |
| B-5 | hos HAP `pack.info` | `2100` / `0.21.0`，HAP 内嵌 manifest 同值 | ⬜ |
| B-6 | ark `app.json5` + `pack.info` | `2100` / `0.21.0` | ⬜ |
| B-7 | ark 载荷归档 | 包内 `pi-web 0.21.0` / `pi-coding-agent 1.8.0` | ⬜ |
| B-8 | android `aapt dump badging` | `versionCode='2100'` / `versionName='0.21.0'` | ⬜ |
| B-9 | android 载荷归档 | 包内 `pi-web 0.21.0` / `next 16.4.6` / `pi-coding-agent 1.8.0` | ⬜ |
| B-10 | 官网两页 | 版本号、versionCode、补丁数、上游基线均为 0.21.0 / 2100 / v1.8.0 | ⬜ |
| B-11 | README/AGENTS | 父工程 + 五子工程无残留 0.20.0 当轮口径 | ⬜ |
| B-12 | CI workflow | `PI_REF`/`PI_SHA`/`PI_WEB_REF`/`PI_WEB_SHA`/`PI_WEB_TAG` 与 §3.1 一致 | ⬜ |
| B-13 | `pi-agent-hub` 移除 | `.gitmodules` 无该条目；`git ls-files --stage pi-agent-hub` 为空；工作树无 `pi-agent-hub/` | ⬜ |
| B-14 | 文档无 `pi-agent-hub` 配套描述 | 父/子 README、官网两页、website README/AGENTS 中无 `#hub` 区块与配套工程描述 | ⬜ |
| B-15 | pi-desktop README `现状` | 含 `301-sync-daemon` 描述与 `https://github.com/fellow99/pi-agent-hub` 引用 | ⬜ |

## C. 功能冒烟（主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| C-1 | `smoke-desktop` | 全 PASS（0 FAIL） | ⬜ |
| C-2 | `smoke-node22 --allow-any-node` | 0 FAIL | ⬜ |
| C-3 | 依赖门禁（ark/android `assemble-payload`） | 通过，无「构建树逐条比对」误报 | ⬜ |
| C-4 | 桌面打包态 `probe-renderer` | 全 PASS | ⬜ |
| C-5 | i18n 单测（`registry.test.mjs`） | 各语言包键集与英文一致 | ⬜ |
| C-6 | 设置未保存草稿关闭确认 | 弹出确认；取消时不关闭 | ⬜ |
| C-7 | 文件就地编辑（Edit / Save / Cancel） | 保存成功；磁盘变更提示 Reload；不新建文件 | ⬜ |
| C-8 | 扩展斜杠命令参数补全 | 输入扩展命令后出现参数建议 | ⬜ |
| C-9 | worktree 缺失「Project folder not found」 | 打开已删除 worktree 的会话时提示；新建改在项目根 | ⬜ |

## D. 端侧环境能力（`docs/能力对照清单.md`）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| D-1 | 基本功能：DeepSeek API KEY 设置 | 设置保存成功（Key 仅运行期注入，不落盘） | ✅ PASS（经 App 自身 `POST /api/auth/api-key/deepseek` 设置成功；UI「模型」页显示「已配置」并列出 2 个模型） |
| D-2 | 基本功能：创建工作区（沙箱内测试目录） | 目录创建并作为工作区打开 | ✅ PASS（`/api/cwd/validate` 沙箱根 `.../files/workspace` 成功；`pi-hos-picker-contract` 三根可见） |
| D-3 | 基本功能：文本对话「介绍一下你自己」 | `stopReason=stop`，正常输出 | ✅ PASS（回复为完整的 pi 自我介绍，`stopReason=stop`；UTF-8 中文往返正确） |
| D-4 | 基本功能：图片分析对话 | 模型支持图片时正常返回 | ✅ PASS（自绘红色圆形 PNG → 模型答「红色圆形。」） |
| D-5 | `window.confirm` 门控（Android/Ark） | 弹窗可见且可交互；确认后执行 | ⚠️ 部分 —— 有未保存草稿时设置面板**正常关闭**（`window.confirm` 未恒为 false，不阻断）；但未捕获到原生确认弹窗（可能静默返回 true），提示可见性待人工确认 |
| D-6 | 扩展网页卡片（sandbox iframe） | 卡片正常渲染并可用（否则记能力缺口） | ⬜ 未执行（未安装带卡片的扩展） |
| D-7 | 最近 3 个文件标签常挂载 | 切换标签瞬时；内存/帧率可接受 | ⬜ 未专项测 |
| D-8 | 端侧工具链（`docs/能力对照清单.md`） | write / bash / node / git 可用 | ✅ PASS（agent 实际执行：write 创建 `hello.txt`、`uname -a` aarch64 Toybox、node `v26.13.0`、git `2.56.0`；CLI 探针落盘 10/10 可用） |

## E. 真机 / 打包态

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| E-1 | Windows 打包态启动 | 冷启动进入 UI，版本 0.21.0 | ⬜ |
| E-2 | Android `adb install -r` | 安装成功，启动进入 UI，版本 0.21.0 / 2100 | ✅ PASS（release APK 装机成功；启动进入 UI，徽标 `web v0.21.0 · pi v1.8.0`） |
| E-3 | Debian 12 (x64) 安装启动 | 安装成功，启动进入 UI | ⬜ |
| E-4 | Ubuntu 22.04 (arm64) 打包 | 在本地产出 arm64 产物（deb/rpm/zip） | ⬜ |
| E-5 | Ubuntu 22.04 (arm64) 安装启动 | 安装成功，启动进入 UI，版本 0.21.0 | ⬜ |
| E-6 | 鸿蒙 HAP 装机 | 暂缓（用户指定） | 🅿 SKIP |

## F. 提交与 tag

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| F-1 | 提交信息 | 前缀为 `git-commit` 表内 type；中文 description 无句号；body 列表 `；` 结尾；无 AI footer | ⬜ |
| F-2 | 提交 Author | `--author` 指定 AI 工具名 + 模型名 @`aicoder.pcitech.com` | ⬜ |
| F-3 | 暂存纪律 | 未使用 `git add -A` / `git add .` | ⬜ |
| F-4 | 分支 | 六仓库分支未变 | ⬜ |
| F-5 | tag | 五子工程 + 父工程均有 `v0.21.0` | ⬜ |
| F-6 | 敏感信息 | 提交内无 Key / 口令 / 私钥 / keystore | ⬜ |
