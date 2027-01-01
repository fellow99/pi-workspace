# 206 插件：session 同步插件 —— 迁移设计决策（Brainstorming / Design）

> 日期：2026-01-01 · 需求编号：`206-plugin-sync-daemon` · 需求名称：插件：session 同步插件
> 输入：
> - 源工程：`d:\pi-agent-hub\packages\pi-plugin-pi-desktop\`（v0.1.8，PiDesktop 契约 v1）
> - 源规范：`d:\pi-agent-hub\specs\507-plugin-pi-desktop\{spec,plan,tasks,test-cases}.md`
> - 平台规格：[`../014-plugin-platform/spec.md`](../014-plugin-platform/spec.md)
> - 先例：[`../205-plugin-session-relocate/design.md`](../205-plugin-session-relocate/design.md)
>
> 本文记录迁移阶段的头脑风暴与决策，作为 `spec.md` / `plan.md` 的输入。

## 1. 需求复述

把 pi-agent-hub 工程的 **Pi Desktop 会话同步插件**（设置分区「中枢服务」+ `@pi-agent-hub/sync-daemon`
子进程监督）整体迁移到父工程 pi-workspace：

- 代码：`pi-agent-hub/packages/pi-plugin-pi-desktop/` → `pi-workspace/plugins/pi-plugin-sync-daemon/`；
  包名 `@pi-agent-hub/pi-plugin-pi-desktop` → `@pi-agent-hub/pi-plugin-sync-daemon`，版本 `0.1.8` → `0.2.0`；
  更新 `README.md` / `README_zh.md`。
- 规范：`pi-agent-hub/specs/507-plugin-pi-desktop/` → `pi-workspace/specs/206-plugin-sync-daemon/`
  （按 specs-as-built 方法以源码为准重写）。
- 源工程移除 `packages/pi-plugin-pi-desktop/` 与 `specs/507-plugin-pi-desktop/`，并清理
  `AGENTS.md` / `pnpm-lock.yaml` 中的相关引用。
- 两仓库均留在 `main` 分支（不改动分支）。

## 2. 现状约束（源码核实）

| 事实 | 影响 |
|---|---|
| 源包 6 个 TS 源文件（node/ui/config/supervisor/host-api/redact）+ 2 个 vitest 测试，依赖 npm 固定版 `@pi-agent-hub/sync-daemon@0.1.7` + `@pi-agent-hub/sync-plugin-pi-web@0.1.7`（npm 已发布，已核实） | 迁移后需自带 node_modules 才能构建/测试 |
| 源 `tsconfig.json` **extends `../../tsconfig.base.json`**（monorepo 相对路径） | 迁移后路径断裂，必须内联 base 配置 |
| 源构建用根 workspace 的 typescript、测试用根 workspace 的 vitest（包内无 devDependencies） | pi-workspace **无根 package.json / pnpm-workspace**（纯 submodule 容器），插件必须自包含 → 补 devDependencies |
| 源码注释/测试含 `FR-507-*` 编号、包名头注释、`id: "pi-plugin-pi-desktop"`（误加载兜底）、测试临时目录名 | 需同步改名，否则与新 spec 编号不一致 |
| 源 README 陈旧：写 npm 0.1.3（实际 0.1.7）、引用 `specs/507` 路径、`pnpm --filter` 命令、旧包名安装命令与数据目录；且称 `host.spawn.node` 为「优先通道」 | 与源码矛盾（见 §3 D5），需全面修正 |
| 包名变更 → PiDesktop 插件 id 变为 `pi-agent-hub__pi-plugin-sync-daemon`，**数据目录改变**，旧安装设置不自动迁移 | README/spec 需加迁移说明 |
| `pi-agent-hub/AGENTS.md`（2 处）与 `pnpm-lock.yaml`（importer 条目）引用该包 | 移除后成为陈旧引用，需一并清理 |
| 先例 205：插件自包含（自带 .gitignore、dist 不入库）、specs 含 design/spec/plan/tasks/test-cases | 206 沿用此惯例 |

## 3. 决策记录

| # | 决策 | 理由 / 取舍 |
|---|---|---|
| D1 | 文件复制迁移（跨仓库无法 `git mv`），新目录 `plugins/pi-plugin-sync-daemon/` | 用户指定目标路径 |
| D2 | package.json：name/version 按要求改；**补 devDependencies**（typescript、vitest、@types/node，版本对齐源 monorepo 根） | pi-workspace 无根 workspace，不补则 build/typecheck/test 无法运行 |
| D3 | tsconfig.json 内联 base 配置（strict/NodeNext/declaration 等），去掉 extends | 路径断裂，必须自包含；保留源 `lib: ["ES2022","DOM"]`（ui.ts 用 DOM 类型） |
| D4 | 源码内 `FR-507-*`→`FR-206-*`、包名注释、兜底 id、测试临时目录名同步更新 | 保持源码与 spec 编号一致（205 先例用 FR-205-*） |
| D5 | **修正 README 的 spawn 路径矛盾**：源码 `node.ts` 实际以 `fork+ELECTRON_RUN_AS_NODE` 为唯一工作路径（2026-12-12 真机证据：utilityProcess 内 `process.execPath=electron.exe` 致 daemon 子进程树秒退），`spawnDaemonViaHost`/`HostSpawnShim` 保留但未接入入口；README 旧称 spawn.node 为「优先通道」与源码矛盾，按源码即真理修正 | specs-as-built 核心原则 |
| D6 | README 保留两份（均中文）；源 README.md 头部误标 English 而内容实为中文，去掉误导性语言切换器，头部改为版本 + 规格引用 | 用户要求更新两份；不擅自翻译（未要求） |
| D7 | specs/206 按 specs-as-built：迁移 4 份文档并逐条对照源码核实，编号 FR/TC-507→206；补 `design.md`（本文）；tasks.md 重写为迁移任务清单 | 用户要求 + 205 先例 |
| D8 | 验证：新目录 `npm install` + `typecheck` + `build` + `test`（单测回归）；E2E（Docker hub）跳过——纯迁移无行为变更 | devflow 测试阶段，最小充分 |
| D9 | 提交：pi-workspace 两笔（`feat(plugin)` + `docs(specs)`，仿 205 先例）；pi-agent-hub 一笔 `chore`（移除已迁移模块 + 清理引用）；均留 main | git-commit 技能 + 先例 |

## 4. as-built 新增（507 规范未记载、源码已实现）

迁移时对照源码发现以下 507 规范未覆盖、但源码已实现的行为，补入 `spec.md`：

| 新增 FR | 行为 | 源码位置 |
|---|---|---|
| FR-206-015 | pi-web HTTP Basic 凭据解析：`PI_DESKTOP_PIWEB_PASSWORD` → `PI_WEB_PASSWORD` → undefined，写入 daemon 配置 `options.password` | `config.ts` `resolvePiwebPasswordFromEnv` |
| FR-206-016 | `config.changed` 在 apply 期间到达时排队补一次应用（不丢弃，I5 守卫） | `node.ts` `applying`/`queued` |
| FR-206-017 | 主动 `restart()` 的终止窗口：期间到达的旧进程 exit 不计入失败、不排退避定时器（防幽灵拉起，C1 回归） | `supervisor.ts` `terminatingForRestart` |
| FR-206-018 | pi 扩展加载器误加载本包时返回无害空扩展，绝不崩溃会话（判别字段用 `manifest`） | `node.ts` 入口判别 |
| （修正） | 退避放弃阈值精确为「连续失败**超过** 10 次（第 11 次）」置 error | `supervisor.ts` `MAX_CONSECUTIVE_FAILURES=10` + `> ` 判定 |

## 5. 影响分析

- **插件 id / 数据目录变更**：`pi-agent-hub__pi-plugin-pi-desktop` → `pi-agent-hub__pi-plugin-sync-daemon`。
  旧安装设置不自动迁移，升级后需重填（README 已注明）。
- **npm 发布**：迁移阶段未执行；后续需求已补做构建/发布准备，当前 build/typecheck/test（20/20）通过、
  `npm publish --access public` 返回 `EOTP`（等待用户 OTP），状态与命令见 [`release.md`](./release.md)。
- **pi-agent-hub 侧**：移除包与规范后，`pnpm-lock.yaml` 需刷新（删 importer 条目），`AGENTS.md` 删相关行。