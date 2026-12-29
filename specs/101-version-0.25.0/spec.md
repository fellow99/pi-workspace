# 101-version-0.25.0 — 版本升级（pi-web v0.25.0 + pi v1.11.0 → 四壳 + 官网 + CI）

> 需求编号：`101-version-0.25.0` · 状态：已发布（2026-12-25；部分真机 / arm64 环境待 CI 或测试机）
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.25.0

## 1. 背景

- `pi` 已固化 `tag=v1.11.0`（commit `968e93846beaa5c881d32ed95dd8b7be072e323f`，分支 `Branch_v1.11.0`），与 0.24.1 轮相同，无新增变更。
- `pi-web` 已固化 `tag=v0.25.0`（commit `167d493f`，分支 `Branch_v0.25.0`），上游 commit 范围 `v0.24.1..v0.25.0` 共 **51 提交 / 206 文件 / +6596 −1006**。
- 四壳当前在 v0.24.1 系列，需按 pi-web v0.25.0 + pi v1.11.0 重建。

## 2. 上游 v0.25.0 关键功能点与冲突评估结论

| 变更 | 影响评估 |
|---|---|
| **预览密钥轮换安全加固**（`0f36ef55`） | 同时轮换 `.next/prerender-manifest.json` 与 `.next/server/preview-props.json`，任一失败则拒绝启动 Next。四壳进程内启动直接调用 `rotatePreviewSecrets()`，升级后自动覆盖两个文件；**行为缺口**：四壳原实现失败仅 WARN 继续启动，本轮按用户确认改为 fail-closed（失败即中止启动）。 |
| **Android Back 处理**（`#2229`） | 上游用 `CloseWatcher` 关闭抽屉/右面板/Settings 子级/DirectoryPicker。**补丁面冲突**：`components/SettingsPanel.tsx`（全部四壳）、`components/DirectoryPicker.tsx` 与 `lib/directory-browser.ts`（hos/ark/android）。行为上与我方 `system-back` 补丁（宿主拦截 Back 派发 `pi-back`）重叠，本轮按用户确认保持现有 `pi-back` 语义不变，仅 rebase。 |
| **打包启动器：登录自启动 / 菜单检查更新**（`#2275`/`#2231`） | 仅作用于 pi-web 自带 macOS/Windows 打包器，四壳不消费该打包器，无冲突。 |
| **UI/交互改进** | 工具卡/思考/代码块折叠、toast 手动关闭、会话草稿保留、搜索排序、通知失败提示、右面板空态、顶栏自适应等，四壳自动继承。 |
| **性能** | i18n 按当前语言懒加载（`#2216`）、模型目录索引、搜索/工具输出/会话读取优化；`i18n/messages/*` 与补丁键集兼容。 |
| **其它运行时修复** | 子代理 shell 环境净化、认证失败跳登录、子代理/工作树修复等，四壳自动继承。 |

**补丁冲突（需 rebase 到 `patches/v0.25.0/`）：**

1. `components/SettingsPanel.tsx`（全部四壳）：上游 `#2229` 新增 `useBackToClose` import 与 `usePhoneSettingsLevel.atEntryLevel` 逻辑，插件平台补丁的 import hunk 与函数插入 hunk 上下文漂移。
2. `components/DirectoryPicker.tsx`（hos/ark/android）：上游 `#2229` 新增 `useBackToClose` import 与两个 hook 调用，目录选择器补丁 hunk 上下文漂移。
3. `lib/directory-browser.ts`（hos/ark/android）：上游 import `compareFileNames` 并替换排序比较器，目录选择器补丁尾部 hunk 上下文漂移。

其余补丁（`AppShell.tsx`、`lib/i18n/messages/*` 六语、`app/api/platform-plugins/**`、`app/api/cwd/**`、session export、`lib/settings-navigation.ts` 等）在 pristine v0.25.0 上可带 offset 干净应用。

## 3. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop` v0.25.0：清理中间文件 → 补丁 rebase 到 `patches/v0.25.0/` → 版本 0.25.0 → 构建 → tag v0.25.0 | Windows x64 产物 + 冒烟通过 |
| D2 | `pi-desktop-hos` v0.25.0：同上（HAP） | HAP 构建产物 + tag |
| D3 | `pi-desktop-ark` v0.25.0：同上（HAP） | HAP 构建产物 + tag |
| D4 | `pi-desktop-android` v0.25.0：同上（APK） | debug + release APK + tag |
| D5 | 官网（pi-desktop-website）版本号/描述更新 + 新增本工程专属插件机制区块（依据 `docs/014-插件机制.md`，区分 pi/pi-web 机制） | EN/ZH 双页镜像 + 无外部请求 |
| D6 | 父 README + 各子工程 README：版本描述更新为 0.25.0 口径 + 插件机制区块（区分 pi/pi-web） | 文档口径一致 |
| D7 | CI 更新（pi-desktop、pi-desktop-android 的 workflow tag/commit 引用） | `PI_WEB_REF: v0.25.0`、`PI_REF: v1.11.0` |
| D8 | Linux arm64 打包（pi-desktop，192.168.0.119） | 部署包 + 环境内调试测试 |
| D9 | 端到端测试（Windows 本机 / Debian 12 / Ubuntu arm64 / Android 真机 / 鸿蒙真机按 CI 口径） | DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 + 能力对照清单相关项 |

## 4. 约束

- 提交纪律：严格遵守 `git-commit` 技能（Conventional Commits 允许类型，先读仓库规则、只暂存本会话改动、禁 `git add -A`、禁 `--no-verify`）。
- Code review：实现完成后按 `requesting-code-review` 派发 reviewer subagent，按 `receiving-code-review` 处理反馈（Critical/Important 修复后再进测试阶段）。
- 不改动 `pi` / `pi-web` 上游（只读引用）。
- 分支不改动：各壳在当前分支工作，不新建分支。
- 敏感信息（测试 URL / 账号 / 密码 / 凭证 / API KEY）**禁止落盘文档**；运行时注入，不得写入任何入库文件。
- 版本号：四壳应用内版本设为 `0.25.0`，versionCode `2500`。
- 用户确认口径：
  1. 同意四壳补丁 rebase 到 `patches/v0.25.0/`，保持既有补丁语义不变；
  2. 同意四壳预览密钥轮换改为失败即中止启动（对齐上游 fail-closed 安全修复）；
  3. 同意 `system-back` 补丁本轮保持原语义（仅 rebase），不扩展右面板/子级返回行为。
