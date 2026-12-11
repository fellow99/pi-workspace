# 101 — 版本更新：0.22.0（version）测试用例

> **对应规格:** [`spec.md`](./spec.md) ｜ **方案:** [`plan.md`](./plan.md) ｜ **任务:** [`tasks.md`](./tasks.md)
> 状态：`✅ PASS` / `❌ FAIL` / `⬜ 未执行`（环境不具备）/ `🅿 BLOCK`（外部阻塞）。
> **证据目录（不入库）**：父工程 `logs/20261210-1/`。
>
> **测试边界**：Windows（打包态，本机 x64）、Android 真机（已连数据线）、Debian 12 x64（192.168.0.135）、Ubuntu 22.04.5 arm64（192.168.0.119，含打包）。
> 鸿蒙真机**暂缓**。敏感信息（API Key / 口令 / SSH 凭据）仅运行期注入，不落盘。

## A. 上游基线与补丁（构建前，主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| A-1 | `pi` 工作树版本 | `git describe` = `v1.9.0`，分支 `Branch_v1.9.0` | ⬜ |
| A-2 | `pi-web` 工作树版本 | `git describe` = `v0.22.0`，分支 `Branch_v0.22.0` | ⬜ |
| A-3 | 19 条补丁在 pristine `v0.22.0` 上 | 按文件名排序**依次** `git apply --check` 全绿 | ⬜ |
| A-4 | 补丁往返 | apply 全部 → 反序 `--reverse` → `git status --porcelain` 为空 | ⬜ |
| A-5 | 补丁编码 | 全部 `v0.22.0/*.patch` 为 UTF-8 且无 CRLF | ⬜ |
| A-6 | 补丁集合一致性 | 每端 `patches/v0.22.0` 文件数 = 1 / 4 / 7 / 7 | ⬜ |
| A-7 | **i18n 键集完整性** | `Object.keys(enMessages)` ⊆ `en/zh-CN/zh-TW/ko` 各语言包键集 | ⬜ |
| A-8 | 构建后上游 pristine | 四端构建结束后 `../pi`、`../pi-web` 的 `git status --porcelain` 为空 | ⬜ |

## B. 版本号与产物（构建后）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| B-1 | pi-desktop `package.json` | `version` = `0.22.0`；安装包名含 `0.22.0` | ⬜ |
| B-2 | pi-desktop 载荷 | 包内 `pi-web` = `0.22.0`、`next` = `16.4.6`、`pi-coding-agent` = `1.9.0` | ⬜ |
| B-3 | pi-desktop 运行时徽标 | `web v0.22.0 · pi v1.9.0` | ⬜ |
| B-4 | hos `AppScope/app.json5` | `versionCode 2200` / `versionName 0.22.0` | ⬜ |
| B-5 | hos HAP `pack.info` | `2200` / `0.22.0`，HAP 内嵌 manifest 同值 | ⬜ |
| B-6 | ark `app.json5` + `pack.info` | `2200` / `0.22.0` | ⬜ |
| B-7 | ark 载荷归档 | 包内 `pi-web 0.22.0` / `pi-coding-agent 1.9.0` | ⬜ |
| B-8 | android `aapt dump badging` | `versionCode='2200'` / `versionName='0.22.0'` | ⬜ |
| B-9 | android 载荷归档 | 包内 `pi-web 0.22.0` / `next 16.4.6` / `pi-coding-agent 1.9.0` | ⬜ |
| B-10 | 官网两页 | 版本号、versionCode、补丁数、上游基线均为 0.22.0 / 2200 / v1.9.0 | ⬜ |
| B-11 | README/AGENTS | 父工程 + 五子工程无残留 0.21.0 当轮口径 | ⬜ |
| B-12 | CI workflow | `PI_REF`/`PI_WEB_REF`/`PI_WEB_TAG` 与 spec §3.1 一致 | ⬜ |

## C. 功能冒烟（主机侧）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| C-1 | `smoke-desktop` | 全 PASS（0 FAIL） | ⬜ |
| C-2 | `smoke-node22 --allow-any-node` | 0 FAIL | ⬜ |
| C-3 | 依赖门禁（ark/android `assemble-payload`） | 通过，无「构建树逐条比对」误报 | ⬜ |
| C-4 | 桌面打包态 `probe-renderer` | 全 PASS | ⬜ |
| C-5 | 补丁 rebase 语义（ark/android `0003`） | `isHomeRelative` 上游语义生效：`~/x`、`~\x`、沙箱根 Tab / hdc·adb 别名归一化并存 | ⬜ |

## D. 基本功能（DeepSeek，Windows 打包态 + 各端）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| D-1 | 设置 DeepSeek API Key | 模型列表可选、Key 生效（运行期注入，不落盘） | ⬜ |
| D-2 | 工作区创建 | 沙箱内创建测试目录成功，会话绑定该 cwd | ⬜ |
| D-3 | 文本对话「介绍一下你自己」 | 回复正常（0.22.0 composer 修复回归：快输入不丢字符） | ⬜ |
| D-4 | 图片分析对话 | 多模态模型分析图片成功 | ⬜ |
| D-5 | `@` 菜单显式路径（0.22.0 新增） | `~/`、绝对路径、盘符/UNC 列目录并补全下一级 | ⬜ |
| D-6 | 终端同文件夹多开（0.22.0 新增） | 标题栏「+」开第二个 shell，标签 `name (2)`，刷新各自重连 | ⬜ |
| D-7 | 设置 › 模型 samplingParams（0.22.0 新增） | 自定义模型高级设置可编辑采样参数 | ⬜ |

## E. 端侧环境能力（`docs/能力对照清单.md`）

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| E-1 | Windows x64 打包态 | 能力清单各项按清单口径实测 | ⬜ |
| E-2 | Android 真机 | 安装 / 启动 / 基本功能 / 清单各项 | ⬜ |
| E-3 | Debian 12 x64（192.168.0.135） | 安装 / 启动 / 基本功能 | ⬜ |
| E-4 | Ubuntu 22.04.5 arm64（192.168.0.119） | **打包** / 安装 / 启动 / 基本功能 | ⬜ |
| E-5 | 鸿蒙真机 | 暂缓（用户指定） | ⬜ |

## F. 敏感信息与纪律

| ID | 用例 | 期望 | 结果 |
|---|---|---|---|
| F-1 | 文档/提交敏感信息扫描 | Key、口令、SSH 凭据 0 命中（`logs/` 外） | ⬜ |
| F-2 | 分支纪律 | 五子工程与父工程分支未变 | ⬜ |
| F-3 | tag 纪律 | 各仓 tag `v0.22.0` 指向最终提交；未推送 | ⬜ |
