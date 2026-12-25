[English](./README.md) | 中文

---

# Pi Desktop Workspace

> 本仓库是一个聚合工程，把将 [Pi](https://github.com/earendil-works/pi)（可扩展的 agent harness）与其浏览器界面
> [Pi Web](https://github.com/agegr/pi-web) 封装为桌面应用所需的全部工程汇聚到一处，覆盖 Windows / macOS / Linux /
> 鸿蒙 / 安卓，共 **四种产品形态**：
> **Pi Desktop**（Electron 桌面壳 · Windows / macOS / Linux）·
> **Pi Desktop · Electron on HarmonyOS 版**（`pi-desktop-hos`）·
> **Pi Desktop · HarmonyOS 版**（`pi-desktop-ark`，ArkWeb + `@fellow99/node-bridge` / `@fellow99/node-runtime` ohpm 包提供的**进程内真 Node 运行时**）·
> **Pi Desktop · Android 版**（`pi-desktop-android`，系统 WebView + `aosp-node-bridge` 与 Maven Central `node-runtime` 提供的进程内 Node）。
> 上游仓库、运行时与品牌物料以 **git submodule + 同级普通目录**并列，使本 workspace 的目录结构恰好还原各封装工程
> 构建脚本所期望的兄弟目录布局（`../pi`、`../pi-web`、`../assets`、`../harmonypc-electron`）。

---

## 这是什么

`Pi` 是上游开源的可扩展 agent harness（MIT，[earendil-works/pi](https://github.com/earendil-works/pi)），提供
CLI / RPC / JSON / SDK 四个集成入口；`Pi Web` 是它的社区浏览器界面（MIT，[agegr/pi-web](https://github.com/agegr/pi-web)），
**一个 Node 进程同时提供 SPA 与 `/api/*`**，agent 就在该进程内创建。四个封装工程把这一整套搬进桌面（HarmonyOS 版的 Node 运行时以两个 ohpm 包分发：`@fellow99/node-bridge` + `@fellow99/node-runtime`；Android 版则用 `aosp-node-bridge` + Maven Central 的 `node-runtime` AAR）：

- **`pi-desktop`** —— Electron 桌面壳（Windows / macOS / Linux），Electron **43.7.9**：主进程**进程内**承载
  `pi-web` 的 Next 服务器（含 agent 与 `/api/*`），渲染层同源加载官方 Pi Web UI。
- **`pi-desktop-hos`** —— **Pi Desktop · Electron on HarmonyOS 版**：鸿蒙 PC / 平板移植版，基于
  `harmonypc-electron` 的 Electron-on-鸿蒙运行时（Electron **37.2.3** / Node **22.17.0**），打包为可签名分发的 **HAP**。
- **`pi-desktop-ark`** —— **Pi Desktop · HarmonyOS 版**：同一产品的**无 Chromium / 无 Electron** 形态 ——
  ArkTS 宿主 + **ArkWeb** 加载本地 `pi-web` 服务，而该服务跑在**应用进程内的真 Node.js 运行时**上
  （`@fellow99/node-bridge` + `@fellow99/node-runtime`：`dlopen` + `node::Start`）。包体更小、用系统 WebView、
  不依赖 Electron 运行时；功能目标是与 Electron on HarmonyOS 版对齐。
- **`pi-desktop-android`** —— **Pi Desktop · Android 版**：与 HarmonyOS 版同构但面向安卓 —— 无 Chromium、无 Electron，
  Kotlin 宿主 + **系统 WebView** 加载本地 pi-web 服务，而该服务跑在**应用进程内的真 Node.js 运行时**上
  （`aosp-node-bridge` **0.2.0** + Maven Central `io.github.fellow99:node-runtime` AAR，Node **26.13.0** small-ICU，
  `dlopen` 加载 `libnode.so`）。产物为**签名 APK**，由 tag 触发的 GitHub Actions workflow 发布到 GitHub Release；
  引擎来源由 `scripts/verify-runtime.mjs` 对照 `runtime.lock.json` 门禁。
- **`@fellow99/node-bridge` / `@fellow99/node-runtime`** —— **HarmonyOS 版背后的运行时包**（ArkTS HAR + NAPI
  引导件 + 独立的 Node 引擎包；均已上架 OpenHarmony ohpm 中心仓，源码：[github.com/fellow99/ohos-node-bridge](https://github.com/fellow99/ohos-node-bridge)）。
  它们**不是应用、也不是版别**，而是让任意鸿蒙应用能在自己进程内托管 Node 的那两块；唯一在册消费方是
  `pi-desktop-ark`（常规 ohpm 依赖，无需旁路源码目录）。

各封装只做**装配**：UI 100% 复用上游，不 fork、不改上游源码（依据：`pi-desktop/docs/工程规划.md` §1.1–§1.2、
`pi-desktop-hos/docs/工程规划.md` §1.1–§1.2、`pi-desktop-ark/docs/000-工程规划.md`）。补丁按**版别**计：桌面壳
**1 条**、Electron on HarmonyOS 版 **4 条**已登记补丁、HarmonyOS 版以幂等可逆的补丁文件施加
（`pi-desktop-ark/patches/v0.25.0/`，v0.25.0 时为 **7** 条），Android 版在 `pi-desktop-android/patches/v0.25.0/` 施加同构的 **7** 条幂等补丁。

本仓库自身不含产品代码 —— 它是承载这些工程的**容器**，让所有兄弟目录引用在 clone 下来时天然成立。

## 仓库布局

```
pi-workspace/                       # 本仓库 —— submodule 容器（父工程）
├── pi/                             # [submodule] 上游 agent harness（宿主 + SDK，MIT）
├── pi-web/                         # [submodule] 上游浏览器界面 + Next 服务端（MIT）
├── pi-desktop/                     # [submodule] Electron 桌面壳（Windows / macOS / Linux）
├── pi-desktop-hos/                 # [submodule] Pi Desktop · Electron on HarmonyOS 版（HAP）
├── pi-desktop-ark/                 # [submodule] Pi Desktop · HarmonyOS 版（ArkWeb + 进程内 Node，HAP）
├── pi-desktop-android/             # [submodule] Pi Desktop · Android 版（系统 WebView + 进程内 Node，APK）
├── pi-desktop-website/             # [submodule] 四个版别的产品官网（纯静态双页站点）
├── harmonypc-electron/             # [submodule] Electron-on-鸿蒙运行时（Electron 37.2.3 / Node 22.17.0）
├── assets/                         # （普通目录）品牌物料唯一来源：logo.* + screenshots/
├── harmonypc-electron-versions/    # （普通目录，未入库）运行时发行版归档 + 原生模块编译指导
└── LICENSE · README.md · README_zh.md
```

### 各角色一览

| 目录 | 角色 | 被谁消费 |
|---|---|---|
| `pi` | 上游 agent harness（宿主 + SDK） | 全部封装（源码引用与上游版本锁定基准） |
| `pi-web` | 上游浏览器界面 + Next 服务端 | 全部封装（构建期取其生产产物） |
| `pi-desktop` | Electron 桌面壳（Windows / macOS / Linux） | — |
| `pi-desktop-hos` | **Pi Desktop · Electron on HarmonyOS 版**（HAP） | — |
| `pi-desktop-ark` | **Pi Desktop · HarmonyOS 版**（HAP） | — |
| `pi-desktop-android` | **Pi Desktop · Android 版**（签名 APK；系统 WebView + Maven Central `node-runtime`） | — |
| `@fellow99/node-bridge` + `@fellow99/node-runtime`（ohpm） | 进程内 Node 运行时包（源码：`ohos-node-bridge`） | `pi-desktop-ark` |
| `aosp-node-bridge` + Maven `node-runtime` | Android 进程内 Node 运行时（`dlopen libnode.so`） | `pi-desktop-android` |
| `pi-desktop-website` | 四个版别的产品官网 | — |
| `harmonypc-electron` | Electron-on-鸿蒙运行时（原生 SO + ArkTS 外壳） | 仅 `pi-desktop-hos` |
| `assets` | **品牌物料的唯一来源**：各封装的应用图标 / 窗口图标 / 状态栏字形 / 页面 Logo，以及官网的 Logo 与截图 | 全部封装 + 官网 |
| `harmonypc-electron-versions` | 运行时发行版归档（v34 / v37）+ 原生模块重编译材料 | 仅鸿蒙壳工具链 |

### 两个普通目录（非 submodule）

- **`assets/`** —— 品牌物料：`logo.svg`、`logo.png`、`logo-1024-with-bg.png`、`logo-200-with-bg.png`、`logo.ico`、
  `logo.icns`，外加 `screenshots/`（`pc/` 与 `hos/` 两个子目录；`pc/` 现有 `1.png`–`6.png`，`hos/` 目前为空 ⬜）。
  它不随任一壳分发，而是被各封装的品牌资源生成脚本与官网当作**唯一的物料来源**读取，因此必须与它们同级。
- **`harmonypc-electron-versions/`** —— 鸿蒙运行时的各版本归档与原生模块编译指导：
  `v34.8.5-*.zip`、`v37.2.3-*.zip`、`electron144_ohos_hap/`、`libelectron/`、`better-sqlite3编译指导（Electron37）/`，
  以及两份《Electron34 / Electron37 的 node 头文件（Headers）使用指导》压缩包。用途是：当需要固定 submodule 之外的
  运行时版本，或在鸿蒙侧重编译原生模块（如 `better-sqlite3`）时取用。
  该目录**不在版本库里**（`.gitignore` 中有 `/harmonypc-electron-versions` 条目）；`assets/` 目前同样未被 git 跟踪。

## 各部分如何协作

各封装的构建脚本一律以「本工程根目录的上一级」推导上游与物料路径，脚本内**没有**安装目录回退：

| 需要的同级目录 | 文件级依据 |
|---|---|
| `../pi-web` | `pi-desktop/scripts/prepare-next.mjs`、`collect-pi.mjs`、`smoke-desktop.mjs`（`REPO_PARENT = resolve(ROOT, '..')` 后 `join(REPO_PARENT, 'pi-web')`）；`pi-desktop-hos/scripts/prepare-next.mjs`、`collect-pi.mjs`、`smoke-node22.mjs` |
| `../pi` | `pi-desktop/scripts/pin-upstream.mjs`（把 `../pi`、`../pi-web` 的 commit / describe / 分支写入 `upstream.lock.json`）；`pi-desktop-hos/scripts/prepare-next.mjs`（存在性硬校验：`pi-web` 的 `@earendil-works/*` 由同级 `../pi` 解析）；`pi-desktop/.github/workflows/ci.yml` |
| `../assets` | `pi-desktop/scripts/brand-assets.mjs` 与 `pi-desktop-hos/scripts/brand-assets.mjs`（物料目录默认为父工程 `../assets`，缺失时才回退仓内镜像 `resources/brand/`） |
| `../harmonypc-electron` | `pi-desktop-hos/scripts/collect-runtime.mjs`（从同级 `../harmonypc-electron/ohos_hap` 拷贝运行时外壳） |
| `../harmonypc-electron-versions` | `pi-desktop-hos/scripts/collect-runtime.mjs`（该阶段从同名目录解压 v37 归档取原生 SO 与 Chromium 资源） |

因此这些工程**必须**处在同一父目录下、且目录名不能改：单独 clone 某一个壳、或把上游放到别处，构建会直接失败
（`pi-desktop-hos/scripts/prepare-next.mjs` 找不到 `../pi-web` / `../pi` 即 `fail`；`pi-desktop/scripts/brand-assets.mjs`
在父工程物料与仓内镜像都不存在时同样硬失败）。CI 也照此假设工作：`pi-desktop/.github/workflows/ci.yml` 在文件头写明
「CI 只 checkout 本仓库，而构建脚本按 `../pi`、`../pi-web` 解析上游源码」，于是用 `git clone` 把两者拉到与 `pi-desktop` 平级。

**数据面是共享的**：四个封装都采用「进程内托管 `pi-web` 的 Next 服务器 + 视图同源加载」的形态 —— 在 Electron
壳（`pi-desktop`，以及跑在 Electron-on-鸿蒙运行时上的 `pi-desktop-hos`）里 agent 与 `/api/*` 位于 Electron 主进程内；
在 HarmonyOS 版里它们位于**鸿蒙应用进程自身**（ArkWeb + 内嵌 Node）；在 Android 版里则位于**安卓应用进程自身**
（系统 WebView + `dlopen` 内嵌 Node）。两者都没有 CORS、没有自定义协议、没有登录页、不 fork 上游源码。差异集中在运行时与平台接入（运行时版本、打包形态、网络绑定、平台能力缺口），以各封装自己的 README 与
`docs/工程规划.md` 为准；HarmonyOS 版的运行时契约见 [`ohos-node-bridge` `docs/000-工程规划.md`](https://github.com/fellow99/ohos-node-bridge/blob/main/docs/000-工程规划.md) §6。

## Submodule 清单

全部条目记录在 [`.gitmodules`](.gitmodules)：

| 路径 | 远端 |
|---|---|
| `pi` | https://github.com/earendil-works/pi.git |
| `pi-web` | https://github.com/agegr/pi-web.git |
| `pi-desktop` | https://github.com/fellow99/pi-desktop.git |
| `pi-desktop-hos` | https://github.com/fellow99/pi-desktop-hos.git |
| `pi-desktop-ark` | https://github.com/fellow99/pi-desktop-ark.git |
| `pi-desktop-android` | https://github.com/fellow99/pi-desktop-android.git |
| `pi-desktop-website` | https://github.com/fellow99/pi-desktop-website.git |
| `harmonypc-electron` | https://github.com/fellow99/harmonypc-electron.git |

```bash
git clone --recursive https://github.com/fellow99/pi-workspace.git
cd pi-workspace
git submodule update --init --recursive   # 拉取/刷新全部固定版本的 submodule
```

> `assets/` 与 `harmonypc-electron-versions/` 不在版本库里，clone 后不会出现；需要构建品牌资源或鸿蒙运行时归档时，
> 按「两个普通目录」一节的说明自行准备（前者缺失时，桌面壳会回退到仓内镜像 `resources/brand/`；鸿蒙壳的
> `collect-runtime` 则需要 `../harmonypc-electron-versions` 中的 v37 归档）。

如需推进固定版本，可执行 `git submodule update --remote`，随后提交新的指针。

## 现状

| 项 | 现状 |
|---|---|
| 上游基线 | 四版共同消费 `pi` **v1.11.0** + `pi-web` **v0.25.0**（tags `v1.11.0`/`v0.25.0`）；各封装以 `upstream.lock.json` / `runtime.lock.json` 记录锁定 |
| `pi-desktop` | 版本 **0.25.0**；本轮 Windows 打包构建通过、`smoke-desktop` **10 PASS / 0 FAIL**（从打包态 pi-dist 起服；BUILD_ID `aRLjdMQ8kNLHRNiOIcqBA`，载荷 197.9 MB）；打包态渲染探针移至干净的测试机（本机即日常驱动程序）；版本徽标 **`web v0.25.0 · pi v1.11.0`**；**安装-启动-卸载、打包态 e2e 与 Linux arm64 待验证（本轮 arm64 测试机不可达）**；tag `v0.25.0` |
| `pi-desktop-hos` · **Electron on HarmonyOS 版** | 版本 **0.25.0** / `versionCode` **2500**；本轮已完成构建（HAP 未签名——本地签名材料缺失，与上轮同口径；主机侧 `smoke-node22` 8 PASS / 2 SKIP / 0 FAIL，Node 版本项 SKIP——本机无 Node 22，`--allow-any-node` 放行）；真机复验通过（HAD-W32：版本徽标 + DeepSeek 文本对话）。tag `v0.25.0` |
| `pi-desktop-ark` · **HarmonyOS 版** | 版本 **0.25.0** / `versionCode` **2500**；进程内 Node `v24.2.0`、进程内 Next 服务、ArkWeb 前端、宿主桥、权限/选择器/通知；本轮已完成构建（138,547,004 B 未签名 HAP，载荷按 v0.25.0 基线重建）；真机复验通过（HAD-W32：版本徽标 + 历史会话加载 + 实时 DeepSeek 回复）。tag `v0.25.0` |
| `pi-desktop-android` · **Android 版** | 版本 **0.25.0** / `versionCode` **2500**；经 Maven Central `node-runtime` 使用进程内 Node **26.13.0**（small-ICU）、系统 WebView、7 条幂等补丁（`patches/v0.25.0/`）；tag `v0.25.0`；本轮已产出 debug（503,997,233 B）与 release（493,662,567 B）APK，`versionCode` 已由 release 清单断言；**本轮真机验证通过（MIX / Android 8.0.0）：覆盖安装保留数据、版本徽标 + DeepSeek 实时文本对话；图片分析未复测** |
| 运行时包 | 鸿蒙：`@fellow99/node-bridge` **0.1.0** + `@fellow99/node-runtime` **24.2.0**（ohpm）；安卓：`aosp-node-bridge` **0.2.0** + `io.github.fellow99:node-runtime` **26.13.0**（Maven Central） |
| 上游改动 | 桌面壳 **1 条** · Electron on HarmonyOS 版 **4 条**已登记 · HarmonyOS 版 **7 条** · Android 版 **7 条**幂等补丁 —— 均不 fork 上游源码 |
| `pi-desktop-website` | 纯静态双页站点（`index.html` / `index_zh.html`，无框架、零外部请求），经 GitHub Actions 部署到 GitHub Pages |
| 本仓库 | 双语 README（`README.md` 英文 / `README_zh.md` 中文）+ MIT `LICENSE`；`assets/` 与 `harmonypc-electron-versions/` 为本地普通目录，未入库 |

能力与验证状态的具体口径以**各产品仓内的文档**为准（本文件只做总览，可能与它们存在时差）。

### 三层插件机制（各归各的契约）

- **pi（agent 内核）**：TS 扩展系统（`ExtensionAPI`：工具/命令/provider/渲染器/系统提示词/事件钩子）＋文件化资源四件套（Skills / 提示词模板 / 主题 / Pi Packages）＋MCP；TUI、RPC、SDK 与 pi-web 四个进程入口共用同一套扩展。
- **pi-web（浏览器壳）**：进程内运行 pi 的扩展系统（刻意绑定 `ctx.mode="tui"`），只增加一条自有通道——**web 卡片**（ADR 0008，`pi-web/v1/tool-card` + `claim-ui`）；并向嵌入方暴露三个钩子：会话行右键菜单替换、保活注册表、关闭宽限期。composer / 侧栏 / 面板槽位由上游刻意保持封闭。
- **Pi Desktop 壳（本工程专属平台，spec `014-plugin-platform`、补丁 `P014-1`）**：普通 npm/git 包带 `PiDesktop` manifest 标识即被本机制接管；构建期应用一条 pi-web 补丁（构建后回退）打开通用槽位——右面板标签页（`kind:"plugin"`）、注册表化设置分区、同源 `/api/platform-plugins/*` + SSE；插件 = 一个 Node 入口（生命周期/原生能力/壳私有配置 `~/.pi-desktop/`）＋可选自包含 UI 模块（沙箱 iframe、随主题）。Electron 两版可另跑**独立进程**并硬强制权限；ark / android 进程内、权限靠声明。边界：插件**只加槽位**，不改既有 pi-web 界面。完整设计见 [`docs/014-插件机制.md`](docs/014-插件机制.md)。

## 能力对照清单

四版能力的**简化口径视图**，功能项仅显示状态图标：✅ 源码在位且真机实测通过 · 🔧 源码在位（已实现/已装配）但尚无真机实测记录 · ⚠️ 受限/部分可用 · ❌ 不可用或明确不做 · ⬜ 未实现/未实测 · ➖ 不适用。逐项源码核实与证据见 [`docs/能力对照清单.md`](./docs/能力对照清单.md)。

| 能力 | Desktop | Android | HOS | Ark |
|---|---|---|---|---|
| 流式对话 / SSE | ✅ | ✅ | ✅ | ✅ |
| 模型 / Provider / 鉴权 UI | ✅ | ✅ | ✅ | ✅ |
| 会话持久化与恢复 | ✅ | ✅ | ✅ | ✅ |
| 会话导出 | ✅ | 🔧 | ⚠️ | 🔧 |
| 图片附件 / 视觉识图 | ✅ | ✅ | ✅ | ✅ |
| `read` / `write` / `edit` / `ls` | ✅ | ✅ | ✅ | ✅ |
| `bash`（顶替 shell） | ✅ | ✅ | ✅ | ✅ |
| `find` / `grep`（纯 JS 顶替） | ✅ | ✅ | ✅ | ✅ |
| Git（isomorphic-git 扩展） | ✅ | ✅ | 🔧 | 🔧 |
| pnpm（进程内 vendored） | ✅ | ✅ | ❌ | ❌ |
| 终端 / PTY 面板 | ✅ | ✅ | ❌ | ❌ |
| codemode（JS 沙箱） | ✅ | ⬜ | ⚠️ | ❌ |
| MCP stdio（真实服务器） | ✅ | ⚠️ | ⚠️ | ⚠️ |
| 目录选择器 | ✅ | ✅ | ✅ | 🔧 |
| 用户目录访问 | ✅ | ⚠️ | ⚠️ | 🔧 |
| 原生通知 | ✅ | 🔧 | ❌ | 🔧 |
| 后台保活 / 前台服务 | ❌ | ✅ | ❌ | ❌ |
| 检查更新（半自动） | ✅ | ❌ | ❌ | ❌ |
| 系统托盘 | ✅ | ➖ | ❌ | ❌ |
| 外链交系统浏览器 | ✅ | ✅ | ✅ | ✅ |
| 项目信任门禁 | ✅ | ✅ | ✅ | ✅ |
| 对 pi-web v0.25.0 补丁数 | 1 | 4 | 7 | 7 |

## 许可

本仓库：[MIT](./LICENSE) © 2026 fellow99。

各子工程各自持有许可，本仓库不改变它们：`pi` 为 MIT（`earendil-works/pi`，© 2025 Mario Zechner）、`pi-web` 为 MIT
（`agegr/pi-web`，© 2026 agegr），
各封装与官网、运行时也各自带有仓内 `LICENSE`（MIT）。
使用某个子目录的内容时，以该目录内的 `LICENSE` 为准。

## 非官方声明

本 workspace 汇总的桌面封装工程均为**第三方作品**：它们不是 Pi / Pi Web 团队的产物，与上游作者
**无隶属关系，也未获其背书**。`Pi`（MIT，earendil-works/pi）与 `Pi Web`（MIT，agegr/pi-web）是各自作者的上游开源项目；
各封装只**装配**它们 —— 不 fork、不改上游源码。`harmonypc-electron` 是其自身作者的项目，本仓库只做同级引用。
