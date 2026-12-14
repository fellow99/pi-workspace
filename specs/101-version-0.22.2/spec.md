# 101-version-0.22.2 — 版本升级（pi-web v0.22.2 + pi v1.10.0 → 四壳 + 官网 + CI）

> 需求编号：`101-version-0.22.2` · 状态：开发中 · 父工程规格入口
> 上游 release：https://github.com/agegr/pi-web/releases/tag/v0.22.2

## 1. 背景

- `pi-web` 已固化 `tag=v0.22.2`（`Branch_v0.22.2`，commit `a2d2526`），上游 commit 范围 `v0.22.0..v0.22.2` 共 16 个（82 文件）。
- `pi` 已固化 `tag=v1.10.0`（`Branch_v1.10.0`，commit `23b38e6`）。
- 各壳当前在 v0.21.0 系列（未含 v0.22.0 升级内容），需按 pi-web v0.22.2 重建。

## 2. 上游 v0.22.2 关键功能点（冲突评估结论：无阻断冲突）

| 变更 | 影响评估 |
|---|---|
| pi 1.9.1→1.10.0（package.json） | 无冲突；桌面 Node 24 / 鸿蒙 Node 22 / Android Node 26 由各壳自带，与 npm 包版本解耦 |
| next 16.4.6→16.5.1 / react 19.2.4→19.3.1 / tailwind 4.2.2→4.3.5 | 各壳 `prepare-next`/`assemble-payload` 对版本无硬假设，直接继承 |
| 首屏面板按需加载（AppShell dynamic import） | 与各壳 plugin patch 区（PluginTab/PluginSettingsSection/plugin-host-bridge/PluginTab）不同区域，正常重建 |
| i18n 新增 ru + zh-TW codemode key | i18n 4 文件交集；patch 用 `+++` 新文件模式（整文件替换），可吃上游新 key |
| fork 来源会话入口（session-catalog-helpers） | 无补丁触及该文件 |
| 事件流断线补读（agent-event-connection） | 无补丁触及该文件 |
| Code mode 侧边对话（rpc-manager codemode 传播） | 与 plugin-host-bridge 机制不同层面；`agent-event-connection` 无补丁触及 |

**结论：无需向用户汇报的冲突；v0.22.0 已验证过的 patch 语义在新 tag 上重建即可。**

## 3. 交付物

| # | 交付物 | 验收 |
|---|---|---|
| D1 | `pi-desktop` 0.22.2 patch/构建/tag v0.22.2 | `patches/v0.22.2/` 就位、构建产物发布、tag 推送 |
| D2 | `pi-desktop-hos` 0.22.2 patch/构建/tag v0.22.2 | HAP 构建与 tag |
| D3 | `pi-desktop-ark` 0.22.2 patch/构建/tag v0.22.2 | HAP 构建与 tag |
| D4 | `pi-desktop-android` 0.22.2 patch/构建/tag v0.22.2 | APK 构建与 tag |
| D5 | 官网版本号 + 插件机制区块（doc 014 落页） | EN/ZH 双页 1:1 镜像 + 无外部请求 |
| D6 | 各 README 版本描述更新 | 父 README + 四壳 README 0.22.2 口径 |
| D7 | CI workflow 更新（desktop/android tag/commit） | `PI_WEB_REF: v0.22.2`、`PI_REF: v1.10.0` |
| D8 | 各壳打 tag `v0.22.2` 并 push | tag 推送后观察 CI 是否绿 |

## 4. 约束

- 提交纪律：Conventional Commits（`feat`/`fix`/`docs`/`build`/`ci`），简述 ≤72 字符，祈使句；推送后观察 CI。
- 不改动 `pi` / `pi-web` 上游（只读引用）。
- 敏感信息（测试 URL / 账号 / 密码 / 凭证）**禁止落盘文档**；构建日志中的 API KEY 属于既有轮次记录，不新增。
- 鸿蒙真机暂缓；Debian/Ubuntu/Windows 测试按既有环境执行。
- Linux arm64 打包（192.168.0.119 `/data/pi-workspace`）单独安排。
