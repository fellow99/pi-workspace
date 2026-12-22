# 101-version-0.23.0 — 版本升级（pi-web v0.23.0 + pi v1.10.0 → 四壳 + 官网 + CI）

> 需求编号：`101-version-0.23.0` · 状态：开发中 · 父工程规格入口
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.23.0

## 1. 背景

- `pi-web` 已固化 `tag=v0.23.0`（commit `3e8d655b`），上游 commit 范围 `v0.22.2..v0.23.0` 共 50+ 个。
- `pi` 已固化 `tag=v1.10.0`（`Branch_v1.10.0`，commit `23b38e6`）。
- 各壳当前在 v0.22.2 系列，需按 pi-web v0.23.0 重建。

## 2. 上游 v0.23.0 关键功能点（冲突评估结论：有 2 处直接冲突，需合并）

| 变更 | 影响评估 |
|---|---|
| **desktop/mac 打包**（#2135/#2139） | 新增独立 desktop app 打包脚本；与我们壳的 Electron 打包不同层面，无冲突 |
| **sidebar 状态保持**（#2136） | `AppShell.tsx` 修改；与我们的 plugin tab 补丁不同区域，可合并 |
| **onboarding 一键启动页**（#2131） | 新增 `GetStarted` 组件 + `ModelOnboarding`；`AppShell.tsx` 改动，与我们的补丁不同区域 |
| **`runtimeHome()` 取代 `homedir()`** | **`directory-browser.ts` + `app/api/cwd/validate/route.ts` 直接冲突**——我们的 hos/ark/android patch 也在这些文件替换 `homedir()`，需合并 |
| **Markdown 列表 Tab/Shift+Tab 嵌套**（#2138） | `composer` 组件，与我们的补丁无交集 |
| **terminal xterm screen-reader**（#2133） | 与我们的 terminal-capability patch 不同层面 |
| **i18n 新增 key**（skills.nameCollision / workspace.getStarted / chatMinimap.* 等） | i18n 4 文件我们用 new-file 模式，需从 v0.23.0 重新生成 + 保留我们的 plugin key |
| **push 通知**（#2116） | 新增 push-client，与我们的补丁无交集 |
| **model providers 默认**（#2123） | `SettingsPanel.tsx` 加 `modelsTarget`；与我们的 plugin section 补丁不同区域，可合并 |

**直接冲突（需合并）：**
1. `lib/directory-browser.ts` — `getBrowseStartDirectory()`：我们的 hos/ark/android patch 用 `getWorkspaceRoots().find(...)` 替换 `homedir()`；v0.23.0 用 `runtimeHome()` 替换 `homedir()`。合并方案：`getWorkspaceRoots().find(...)?.path || runtimeHome()`。
2. `app/api/cwd/validate/route.ts` — `normalizeCwd()`：我们的 ark/android patch 可能也修改此文件；v0.23.0 用 `runtimeHome()` 替换 `homedir()`。合并方案：保留我们的 patch 逻辑，但 fallback 改用 `runtimeHome()`。

**间接冲突（不同区域，可合并）：**
3. `components/AppShell.tsx` — 我们的 plugin tab vs v0.23.0 的 GetStarted/sidebar。
4. `components/SettingsPanel.tsx` — 我们的 plugin section vs v0.23.0 的 modelsTarget。
5. `components/TabBar.tsx` — 我们的 "plugin" kind vs v0.23.0 的 `dir="auto"`。
6. `lib/settings-navigation.ts` — 我们的 PluginSettingsSectionId vs v0.23.0 的 ModelsSettingsTarget。
7. `lib/i18n/messages/*.ts` — 我们的 plugin key vs v0.23.0 的新 key（new-file 模式，需重新生成）。

## 3. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop` 0.23.0 patch/构建/tag v0.23.0 | `patches/v0.23.0/` 就位、构建产物发布、tag 推送 |
| D2 | `pi-desktop-hos` 0.23.0 patch/构建/tag v0.23.0 | HAP 构建与 tag |
| D3 | `pi-desktop-ark` 0.23.0 patch/构建/tag v0.23.0 | HAP 构建与 tag |
| D4 | `pi-desktop-android` 0.23.0 patch/构建/tag v0.23.0 | APK 构建与 tag |
| D5 | 官网版本号 + 插件机制区块（doc 014 落页） | EN/ZH 双页 1:1 镜像 + 无外部请求 |
| D6 | 各 README 版本描述更新 | 父 README + 四壳 README 0.23.0 口径 |
| D7 | CI workflow 更新（desktop/android tag/commit） | `PI_WEB_REF: v0.23.0`、`PI_REF: v1.10.0` |
| D8 | 各壳打 tag `v0.23.0` 并 push | tag 推送后观察 CI 是否绿 |
| D9 | Linux arm64 打包（pi-desktop） | 192.168.0.119 环境部署冒烟 |
| D10 | Windows 本机基本功能测试 | DeepSeek KEY → 沙箱工作区 → 对话 → 图片分析 |

## 4. 约束

- 提交纪律：Conventional Commits（`feat`/`fix`/`docs`/`build`/`ci`），简述 ≤72 字符，祈使句；推送后观察 CI。
- 不改动 `pi` / `pi-web` 上游（只读引用）。
- 敏感信息（测试 URL / 账号 / 密码 / 凭证）**禁止落盘文档**；构建日志中的 API KEY 属于既有轮次记录，不新增。
- 鸿蒙真机暂缓；Debian/Ubuntu/Windows 测试按既有环境执行。
- Linux arm64 打包（192.168.0.119 `/data/pi-workspace`）单独安排。
- 分支不改动：在各壳当前分支上工作。
