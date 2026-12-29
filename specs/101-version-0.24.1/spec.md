# 101-version-0.24.1 — 版本升级（pi-web v0.24.1 + pi v1.11.0 → 四壳 + 官网 + CI）

> 需求编号：`101-version-0.24.1` · 状态：已发布（2026-12-24） · 父工程规格入口
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.24.1（同查 v0.24.0）

## 1. 背景

- `pi-web` 已固化 `tag=v0.24.1`（commit `21625617`，`Release v0.24.1`；分支 `Branch_v0.24.1`），上游 commit 范围 `v0.23.0..v0.24.1` 共 **197 个文件**。
- `pi` 已固化 `tag=v1.11.0`（commit `968e93846b`；分支 `Branch_v1.11.0`）。
- 各壳当前在 v0.23.0 系列，需按 pi-web v0.24.1 + pi v1.11.0 重建。

## 2. 上游 v0.24.0/v0.24.1 关键功能点（冲突评估结论：**有 3 处补丁面冲突，需 rebase**）

v0.24.0 与 v0.24.1 的功能要点基本一致（v0.24.1 = v0.24.0 去掉「编辑结果 diff 直接显示」并改为「工具卡片统一默认折叠」，commit `8a119efe`）。

| 变更 | 影响评估 |
|---|---|
| **升级 pi 1.11.0**（Claude Opus 5.6 / Sonnet 5.6 / Gemini Helium） | 运行时模型目录自动继承；`@` 菜单/文件树引用插入不带 `@` 的路径（#2202）——UI 行为变化，无源码冲突，四壳自动获得 |
| **桌面应用可改端口**（#2195，菜单「端口：30141…」） | pi-web 自带桌面应用的菜单能力；我们壳自有菜单，不构成源码冲突（不要求对齐） |
| **工具预设按项目记忆**（#2206） | 运行时设置行为：升级后需重新选预设——用户侧提示，无需壳改动 |
| **工具卡片统一默认折叠**（8a119efe，v0.24.1） | UI 折叠默认值变化；四壳自动继承；插件卡片（PluginTab）不受影响 |
| **子 agent 命令环境隔离**（#2175/#2176） | pi-web 不再向子 agent 传 `PI_WEB_PASSWORD`、worktree 只在仓库根创建——运行时安全改进，四壳自动继承 |
| **终端不再继承 Pi Web 的 PORT**（#2191） | 同上，自动继承 |
| **通知开关**（#2171）Settings ‧ General ‧ Notifications | **补丁面冲突①**：`AppShell.tsx` push 订阅区 + `SettingsPanel.tsx` GeneralSettings 区被上游改写 |
| **顶栏面板 Esc/点外关闭**（#2205） | `AppShell.tsx` import 区新增 `top-panel-dismiss` —— 补丁 `@16` import hunk 上下文漂移 |
| **i18n 新键**（settings.notifications 等） | **补丁面冲突③**：4 语言包各 +15 行，与插件 key 插入点邻近 |
| **#2140 打包不再含构建/开发专用文件** | 针对 pi-web 自带 desktop/npm 包的产物精简；我们壳消费 pi-web **源码**（prepare-next 构建），不经其打包产物——经核实无影响 |

**直接冲突（补丁 rebase，需手工重放）：**
1. `components/AppShell.tsx`（+140/−45）：上游新增 `model-onboarding`/`notification-preferences`/`top-panel-dismiss` import 与 push 订阅改造；补丁的 `@16` import hunk 与 `panelTabs` 组装 hunk 上下文漂移，需重放（同 v0.22.2 先例）。
2. `components/SettingsPanel.tsx`（+40）：上游在 GeneralSettings 前加 import 并改写 push 注册调用；补丁 `@39` import hunk 与 `sections`/分区宿主 hunk 需重放。
3. `lib/i18n/messages/{en,zh-CN,zh-TW,ko}.ts`（各 +15）：上游 `settings.notifications.*` 新键与插件 key 插入点邻近，预计小漂移或干净，逐包验证。

**无冲突确认：** `components/TabBar.tsx`、`lib/plugin-registry.ts`、`lib/plugin-host-bridge.ts`、`lib/settings-navigation.ts`、`PluginTab.tsx`、`PluginSettingsSection.tsx` 等补丁所有权文件上游 **零改动**——插件平台补丁主体干净。

**运行时行为变化（非源码，验收时关注）：** 工具卡片默认折叠、子 agent 环境隔离、工具预设按项目记忆、`@` 菜单路径格式。

## 3. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop` v0.24.1：清理中间文件 → 补丁 rebase 到 `patches/v0.24.1/` → 版本 0.24.1 → 重建 → tag v0.24.1 | Windows x64 Setup 产物 + 冒烟通过 |
| D2 | `pi-desktop-hos` v0.24.1：同上（HAP） | HAP 构建产物 + tag |
| D3 | `pi-desktop-ark` v0.24.1：同上（HAP） | HAP 构建产物 + tag |
| D4 | `pi-desktop-android` v0.24.1：同上（APK） | debug + release APK + tag |
| D5 | 官网（pi-desktop-website）版本号/描述更新 + 新增**本工程专属插件机制区块**（依据 docs/014-插件机制.md，区分 pi/pi-web 机制） | EN/ZH 双页镜像 + 无外部请求 |
| D6 | 父 README + 四壳 README：版本描述更新为 0.24.1 口径 + 各 README 增加插件机制区块（区分 pi/pi-web） | 五份 README 口径一致 |
| D7 | CI 更新（pi-desktop、pi-desktop-android 的 workflow tag/commit 引用） | `PI_WEB_REF: v0.24.1`、`PI_REF: v1.11.0` |
| D8 | Linux arm64 打包（pi-desktop，192.168.0.119） | 部署包 + 环境内调试测试 |
| D9 | 端到端测试（Windows 本机 / Debian 12 / Ubuntu arm64 / Android 真机） | DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 + 能力对照清单相关项 |

## 4. 约束

- 提交纪律：Conventional Commits（`feat`/`fix`/`docs`/`style`/`refactor`/`perf`/`test`/`build`/`ci`/`chore`/`revert`），简述 ≤72 字符，祈使句；遵循 `git-commit` 技能（先读仓库规则、只暂存本会话改动、禁 `git add -A`）。
- Code review：实现完成后按 `requesting-code-review` 派发 reviewer subagent（BASE=上一 tag，HEAD=本 tag），按 `receiving-code-review` 处理反馈（Critical/Important 修复后再进测试阶段）。
- 不改动 `pi` / `pi-web` 上游（只读引用）。
- 分支不改动：各壳在当前分支工作，不新建分支。
- 敏感信息（测试 URL / 账号 / 密码 / 凭证）**禁止落盘文档**；DeepSeek API KEY 仅用于运行时测试，不得写入任何入库文件。
- 鸿蒙真机暂缓；Debian/Ubuntu/Windows/Android 测试按既有环境执行。
- 版本号：四壳应用内版本 + versionCode 按 0.24.1 口径（参考 v0.23.0 的 versionCode 2202 → 本轮沿用口径由各壳 plan 确定）。
