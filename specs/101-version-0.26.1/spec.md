# 101-version-0.26.1 — 版本升级（pi-web v0.26.1 + pi v1.12.0 → 四壳 + 官网 + CI）

> 需求编号：`101-version-0.26.1` · 状态：已发布（Android 真机验证通过；其余端测试按约定暂缓）
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.26.1 （含 v0.26.0）

## 1. 背景

- `pi` 已固化 `tag=v1.12.0`（commit `145f6b3a1f9239e82e587ad60a17290227ae1b55`，分支 `Branch_v1.12.0`）。
- `pi-web` 已固化 `tag=v0.26.1`（commit `5e5d582f24409adcbe4f81cdb22e485f3bc66696`，分支 `Branch_v0.26.1`）。
- 上游 commit 范围 `v0.25.0..v0.26.1` 共 **63 提交 / 250 文件 / +9369 −1790**（跨 0.26.0 与 0.26.1 两个 release）。
- 四壳当前在 v0.25.0 系列，需按 pi-web v0.26.1 + pi v1.12.0 重建。
- 分支不改动：各壳在当前分支（main）工作，不新建分支。

## 2. 上游 v0.26.0 / v0.26.1 关键功能点与冲突评估结论

### 2.1 功能要点（官方 release notes 摘要）

**v0.26.0：**
- **安卓应用与手机远程访问（测试版）**（#2361）：仅 pi-web 自带桌面 app（Mac 菜单 / Windows 托盘）提供，npm/Docker 版无；四壳不消费该打包器。
- **升级到 pi 1.12.0**（#2337）：与我们 pi v1.12.0 固化**一致**（正向对齐，非冲突）。
- 粘贴文件附件（#2314）、Markdown 预览引用（#2354）、读写卡片代码着色（#2319）、系统提示词面板（#2279）、子代理进度（#2362）、侧栏右键菜单/复制会话 ID（#2342/#2335/#2340）、PageUp/PageDown 滚动（#2353）、停止键跟随 `app.interrupt`（#2320）、网页卡片全屏（#2325）。
- 修复：6+ 终端卡顿（#2329）、斜杠命令气泡自动消失（#2368）、Markdown 标题锚点跳转（#2364）、登录密码不丢（#2361）、安卓返回键逐层关闭（#2278）、标题生成/模型测试会话标识（#2360）、密钥来源说明（#2317/#2321/#2350）、编号列表 Tab 缩进（#2333）、`git init` 空仓识别（#2296）、隐藏文件夹排最后（#2318）、刷新恢复布局（#2344/#2343/#2348）、**拒绝同站跨源 API GET**（#2328）、运行中图片/工具参数不走事件流（#2281–#2311）。
- **构建**：`next build` 不再 trace 整个工程（#3764db1d 对应 `fix(build)`）。

**v0.26.1：**
- **CLI 启动不再写安装目录**（#2381）：0.25.0/0.26.0 在无法写安装目录时拒绝启动（Docker `user:`、只读容器、root 全局安装后他用户运行）；现启动不写安装目录，密码验证与请求来源检查仍有效。
- Markdown 预览目录（#2382）、手机右滑打开会话列表（#2376）、终端跟随应用主题并成为默认（#2375）、输入法重命名/新建文件夹回车 Esc 不提前提交（#2378）。

### 2.2 补丁冲突评估（v0.25.0 patch 系列对 pristine v0.26.1 树 dry-run）

| # | 冲突文件 | 涉及工程 | 上游变更 | 我方 patch 意图 | 性质 | 处理 |
|---|---|---|---|---|---|---|
| 1 | `components/SettingsPanel.tsx` | 全部四壳（plugin-platform） | #2278 移动端 Back 分层关闭（import 区 + `usePhoneSettingsLevel`） | 新增插件设置区块 | 上下文漂移（仅 2 hunk：import 区 + `usePhoneSettingsLevel` 区；patch 其余文件全部干净） | 机械 rebase，保留 #2278 |
| 2 | `lib/directory-browser.ts` | hos（workspace-picker-roots）、ark/android（directory-picker） | #2318 隐藏文件夹排最后（sort 比较器） | 沙箱根 / 目录选择器 | 上下文漂移（sort 区） | 机械 rebase，两者都保留 |
| 3 | `app/api/sessions/[id]/export/route.ts` | hos 0002、ark 0004、android 0004 | **#2311 大改：删除整条 CLI-spawn 路径，改为始终进程内 `exportFromFile`** | 给 CLI-spawn 加守卫，鸿蒙/安卓强制回退进程内导出（避免 ENOENT/EACCES） | **语义冲突——我方 patch 已被上游取代** | **丢弃这 3 个 patch**（上游已达成我方目标） |

**冲突 3 详解（用户已确认丢弃）：** 我方旧 patch 目的是防止鸿蒙/安卓 spawn CLI 失败导致导出 500，强制走进程内导出。上游 #2311 已把 CLI-spawn 整条删除、默认走进程内 `exportFromFile`——正是我方想要的结果。故这 3 个 patch 无必要，直接丢弃。**风险点**：新代码用 `getPackageDir()`（静态 import）定位 `dist/core/export-html/index.js`，需在测试阶段真机验证鸿蒙/安卓进程内导出可用；若真机失败，再针对 v0.26.1 写新守卫 patch（而非复用旧 patch）。

### 2.3 干净应用、无需处理的 patch

`system-back`（四壳）、`terminal-capability`（ark/android）、`cwd-sandbox-root`（ark/android）、`cwd-path-alias`（ark/android）——全部干净应用。

### 2.4 观察项（不冲突 patch，但构建/运行需留意）

- **#2337 升级 pi 到 1.12.0**：与我方 pi v1.12.0 固化一致（正向对齐）。
- **#3764db1d** `next build` 不再 trace 整个工程：构建行为变化，留意构建产物完整性。
- **#2328** 拒绝同站跨源 API GET：安全修复，留意壳进程内 API 请求口径。
- **#2361** 手机远程访问（beta，仅桌面 app）：留意是否影响 Electron 壳构建。
- **#2381** CLI 启动不写安装目录：四壳进程内启动路径需确认不受影响（我方本就不依赖写安装目录）。

## 3. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop` v0.26.1：清理中间文件 → 补丁 rebase 到 `patches/v0.26.1/` → 版本 0.26.1 → 构建 → tag v0.26.1 | Windows x64 产物 + 冒烟通过 |
| D2 | `pi-desktop-hos` v0.26.1：同上（HAP） | HAP 构建产物 + tag |
| D3 | `pi-desktop-ark` v0.26.1：同上（HAP） | HAP 构建产物 + tag |
| D4 | `pi-desktop-android` v0.26.1：同上（APK） | debug + release APK + tag |
| D5 | 官网（pi-desktop-website）版本号/描述更新 + 本工程专属插件机制区块（依据 `docs/014-插件机制.md`，区分 pi/pi-web/壳机制） | EN/ZH 双页镜像 + 无外部请求 |
| D6 | 父 README + 各子工程 README：版本描述更新为 0.26.1 口径 + 插件机制区块（区分 pi/pi-web/壳机制） | 文档口径一致 |
| D7 | CI 更新（pi-desktop ci.yml/release.yml、android build-release.yml 的 tag/commit 引用） | `PI_WEB_REF: v0.26.1`、`PI_WEB_SHA: 5e5d582f…`、`PI_REF: v1.12.0`、`PI_SHA: 145f6b3a…` |
| D8 | Linux arm64 打包（pi-desktop，192.168.0.119 `/data/pi-workspace`） | 部署包 + 环境内调试测试 |
| D9 | 端到端测试（Windows 本机 / Debian 12 / Ubuntu arm64 / Android 真机 / 鸿蒙真机） | DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 + 能力对照清单相关项 |

## 4. 约束

- 提交纪律：严格遵守 `git-commit` 技能（Conventional Commits 允许类型 feat/fix/docs/style/refactor/perf/test/build/ci/chore/revert；先读仓库规则、只暂存本会话改动、禁 `git add -A`、禁 `--no-verify`）。
- Code review：实现完成后按 `requesting-code-review` 派发 reviewer subagent，按 `receiving-code-review` 处理反馈（Critical/Important 修复后再进测试阶段）。
- 不改动 `pi` / `pi-web` 上游（只读引用）。
- 分支不改动：各壳在当前分支工作，不新建分支。
- 敏感信息（测试 URL / 账号 / 密码 / 凭证 / API KEY）**禁止落盘文档**；运行时注入，不得写入任何入库文件。
- 版本号：四壳应用内版本设为 `0.26.1`，versionCode `2601`（major×10000 + minor×100 + patch = 0×10000 + 26×100 + 1）。
- 用户确认口径（2026-12 本轮）：
  1. **同意丢弃** session-export 补丁（hos 0002 / ark 0004 / android 0004），上游 #2311 已取代；真机测试阶段验证进程内导出。
  2. **同意** plugin-platform（SettingsPanel）与 directory-browser 补丁按「机械 rebase 到 v0.26.1、保留上游变更」处理。
  3. 其余干净补丁原样重出到 `patches/v0.26.1/`。

## 5. 上游钉扎（CI 与 lock 文件引用）

| 上游 | tag | commit | 分支 |
|---|---|---|---|
| pi | v1.12.0 | `145f6b3a1f9239e82e587ad60a17290227ae1b55` | Branch_v1.12.0 |
| pi-web | v0.26.1 | `5e5d582f24409adcbe4f81cdb22e485f3bc66696` | Branch_v0.26.1 |