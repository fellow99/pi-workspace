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
> 同一容器里还承载 **`pi-agent-hub`** —— 一个配套工程：把多台机器上各 agent 的会话汇总、只读查看，并能把一条消息
> 下发回指定会话。它**不是**第五种桌面版别，也不在四个封装的数据面上。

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
**1 条**、Electron on HarmonyOS 版 **3 条**已登记补丁、HarmonyOS 版以幂等可逆的补丁文件施加
（`pi-desktop-ark/patches/v0.20.0/`，v0.20.0 时为 **6** 条），Android 版在 `pi-desktop-android/patches/v0.20.0/` 施加同构的 **6** 条幂等补丁。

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
├── pi-agent-hub/                   # [submodule] pi-agent-hub —— 多智能体会话汇总 / 查看 / 下发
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
| `pi-agent-hub` | **多智能体会话汇总中心**：汇总 + 只读查看 + 受控下发 | —（独立服务；不在四版数据面上） |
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

## pi-agent-hub（配套工程）

`pi-agent-hub` 是本容器里的**独立工程** —— 不是又一个桌面版别，也不在上面那条共享数据面上。各 agent（`pi`、`opencode`、
`deepseek-harness`）把会话存在运行它的那台机器上；`pi-agent-hub` 把它们收到一处，让你**在一个查看器里读完**，
并能**把一条消息发回指定的会话**：

- **每机一个 `sync-daemon` + 插件** —— 每个 agent 适配器一个 Node 子进程，读该 agent 自己的存档
  （直读存储 → agent API → CLI），归一为 **pi session format v3** entries，再以
  `manifest → 时间戳差分 → REST 同步` 上行。每个 `(主机, agent, native 会话)` 的 `hubSessionId` 确定性派生，
  重复采集天然幂等；大负载走 gzip upload 流而不用塞 JSON body。
- **`hub-service`** —— Express 5 + `node:sqlite`：合并进 pi v3 JSONL 镜像（事实源）并维护可重建的 SQLite 索引，
  提供只读会话 API，维持 SSE 下行，并托管 console 构建产物。
- **`hub-console`** —— 自研 Vue 3 SPA（项目 → `host|agent` → 会话树、带工具调用 / 图片 / 子 agent 的正文、
  工程目录浏览、聊天框）。**不使用 `pi-web`**：查看器在本工程内实现。
- **受控下行** —— SSE 把 `deliver`（文本 + 图片 + 模型 + 思考深度）、只读主机目录浏览（`fs_request`）、
  模型目录请求送到拥有该会话的机器；写入一律由 agent **自身**接口完成（pi RPC / pi-web HTTP / opencode HTTP 或 CLI /
  dsh RPC），**绝不直接改存档**。
- **`sync-daemon-tray`** —— Tauri 托盘（Windows / macOS）负责守护 daemon 与编辑 `sync-daemon.json`；
  Linux 用 `pm2` 或用户级 systemd。

部署只有一份 compose 文件：`docker compose -f pi-agent-hub/deploy/docker-compose.yml up -d`
（`hub-service` + `hub-console` + nginx 反代，已关 SSE 缓冲）。

当前状态（**v0.1.2**，MIT，Node ≥ 22.19，12 包 pnpm workspace）：会话汇总、只读查看、消息下发、工程目录浏览与
模型信息已端到端实现；会话导入仍返回 `501`，搜索仅 title/cwd 子串，保留期 GC / 审计 / SSE 补发尚未实现。
详见 [`pi-agent-hub/README_zh.md`](./pi-agent-hub/README_zh.md)（中文）·
[`pi-agent-hub/README.md`](./pi-agent-hub/README.md)（英文）·
[`pi-agent-hub/AGENTS.md`](./pi-agent-hub/AGENTS.md)（Agent 工作规范）。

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
| `pi-agent-hub` | https://github.com/fellow99/pi-agent-hub.git |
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
| 上游基线 | 四版共同消费 `pi` **v1.7.0** + `pi-web` **v0.20.0**（tags `v1.7.0`/`v0.20.0`）；各封装以 `upstream.lock.json` / `runtime.lock.json` 记录锁定 |
| `pi-desktop` | 版本 **0.20.0**；本轮 Windows 打包构建通过、`smoke-desktop` **10 PASS**（BUILD_ID `G2C_aoWHY0564zfu5lMS8`，载荷 206.7 MB），打包态 `probe-renderer` **7 PASS / 0 FAIL**（新实例只需给独立 `--user-data-dir` —— 单实例锁按 userData 区分）；版本徽标 **`web v0.20.0 · pi v1.7.0`**；`GET /api/open-in-explorer` 返回 `{supported:true,platform:"win32"}`（0.20.0 新增「在资源管理器中显示」的门控前提）；DeepSeek Key / 工作区校验 / 真实文本对话**本轮未复测**；**安装-启动-卸载、图片分析对话、打包态 e2e 与 macOS / Linux 待验证**（0.17.0 轮已端到端实测：进程内宿主 / 首屏 / 产物引导 / 品牌化 / 终端 PTY / 原生通知，见 `docs/构建验证记录.md`）；tag `v0.20.0` |
| `pi-desktop-hos` · **Electron on HarmonyOS 版** | 版本 **0.20.0** / `versionCode` **2000**；本轮已完成构建并 **debug 签名通过**（382,379,836 B HAP，载荷归档 160.3 MB / SHA-256 `f721b37e…`；本轮鸿蒙设备 `pci_mpc_lite` 已连接，但 hdc 传 HAP 时通道掉线，未装机，真机复验待设备恢复）。**最近一次真机轮次：0.18.0** —— 两版均在该轮完成真机验证（启动 / 渲染 / 版本徽标 `web v0.18.0 · pi v1.6.0` / DeepSeek Key / 沙箱工作区 / 文本对话 / Ark 侧图片附件管线字节级一致 / Git 扩展本地生命周期 / 会话导出进程内回退 / 选择器契约）；见 `docs/能力对照清单.md` §18 与 `pi-desktop-hos/docs/真机验证记录.md`。tag `v0.20.0` |
| `pi-desktop-ark` · **HarmonyOS 版** | 版本 **0.20.0** / `versionCode` **2000**；进程内 Node `v24.2.0`、进程内 Next 服务、ArkWeb 前端、宿主桥、权限/选择器/通知；本轮已完成构建并 **debug 签名通过**（136,126,912 B HAP，载荷归档 85.7 MiB / SHA-256 `976588e3bc8d…`；本轮 hdc 传 HAP 时通道掉线，未装机，真机复验待设备恢复）。**最近一次真机轮次：0.18.0** —— 启动 / 渲染 / 版本徽标 / DeepSeek Key / 沙箱工作区 / 文本对话 / 图片附件管线（模型无视觉，设备端 `python3` 像素分析替代）/ Git 扩展生命周期 / 会话导出 / `find` 新语义 / 终端 `supported:false` + HTTP 501 / 选择器契约 `pi-hos-picker-contract`；见 `docs/能力对照清单.md` §18。tag `v0.20.0` |
| `pi-desktop-android` · **Android 版** | 版本 **0.20.0** / `versionCode` **2000**；经 Maven Central `node-runtime` 使用进程内 Node **26.13.0**（small-ICU）、系统 WebView、6 条幂等补丁（`patches/v0.20.0/`）；tag `v0.20.0`；本轮已产出 debug（482,223,733 B）/ release（473,191,483 B）APK；**本轮无 Android 设备接入（`adb devices` 为空）**，安装与设备复验待执行（0.15.0 已完成多端真机验证） |
| 运行时包 | 鸿蒙：`@fellow99/node-bridge` **0.1.0** + `@fellow99/node-runtime` **24.2.0**（ohpm）；安卓：`aosp-node-bridge` **0.2.0** + `io.github.fellow99:node-runtime` **26.13.0**（Maven Central） |
| 上游改动 | 桌面壳 **1 条** · Electron on HarmonyOS 版 **3 条**已登记 · HarmonyOS 版 **6 条** · Android 版 **6 条**幂等补丁 —— 均不 fork 上游源码 |
| `pi-desktop-website` | 纯静态双页站点（`index.html` / `index_zh.html`，无框架、零外部请求），经 GitHub Actions 部署到 GitHub Pages |
| `pi-agent-hub` · **配套** | 版本 **0.1.2**；多智能体会话汇总中心（hub-service + hub-console + sync-daemon + 5 个 agent 插件 + Tauri 托盘）；汇总 / 只读查看 / 消息下发 / 目录浏览 / 模型信息已端到端实现；导入（`501`）、全文搜索、保留期 GC、审计与 SSE 补发仍待做 |
| 本仓库 | 双语 README（`README.md` 英文 / `README_zh.md` 中文）+ MIT `LICENSE`；`assets/` 与 `harmonypc-electron-versions/` 为本地普通目录，未入库 |

能力与验证状态的具体口径以**各产品仓内的文档**为准（本文件只做总览，可能与它们存在时差）。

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
| 对 pi-web v0.20.0 补丁数 | 1 | 6 | 3 | 6 |

## 许可

本仓库：[MIT](./LICENSE) © 2026 fellow99。

各子工程各自持有许可，本仓库不改变它们：`pi` 为 MIT（`earendil-works/pi`，© 2025 Mario Zechner）、`pi-web` 为 MIT
（`agegr/pi-web`，© 2026 agegr）、`pi-agent-hub` 为 MIT（`fellow99/pi-agent-hub`，© 2026 fellow99），
各封装与官网、运行时也各自带有仓内 `LICENSE`（MIT）。
使用某个子目录的内容时，以该目录内的 `LICENSE` 为准。

## 非官方声明

本 workspace 汇总的桌面封装工程均为**第三方作品**：它们不是 Pi / Pi Web 团队的产物，与上游作者
**无隶属关系，也未获其背书**。`Pi`（MIT，earendil-works/pi）与 `Pi Web`（MIT，agegr/pi-web）是各自作者的上游开源项目；
各封装只**装配**它们 —— 不 fork、不改上游源码。`harmonypc-electron` 是其自身作者的项目，本仓库只做同级引用。
