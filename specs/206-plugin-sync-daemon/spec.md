# 206-plugin-sync-daemon 功能规格（Specification）

> Module: 206-plugin-sync-daemon
> 需求编号：206-plugin-sync-daemon · 需求名称：插件：session 同步插件
> Status: Implemented（迁移自 pi-agent-hub `507-plugin-pi-desktop`，以源码为准）
> Last Updated: 2026-01-01
> 源：`plugins/pi-plugin-sync-daemon/src/{node,ui,config,supervisor,host-api,redact}.ts`
> 宿主契约：pi-desktop `@fellow99/pi-desktop-plugin-host` 契约 v1（PiDesktop manifest）
> 依据：[`../014-plugin-platform/spec.md`](../014-plugin-platform/spec.md)、[`./design.md`](./design.md)
> 迁移来源：`d:\pi-agent-hub\specs\507-plugin-pi-desktop\spec.md`（编号 FR-507-* → FR-206-*）

## 1. 模块概述

### 1.1 目的
**Pi Desktop 专用的会话同步插件**：把本机的 pi 会话（`~/.pi/agent/sessions`，与 Pi Desktop 内嵌 pi-web 同源）
持续同步到 pi-agent-hub 中心服务。插件本身不解析任何 agent 格式——它只负责
**拉起并监督一个 `@pi-agent-hub/sync-daemon` 子进程**（由 Pi Desktop 的插件宿主控制生命周期），
daemon 装载 `@pi-agent-hub/sync-plugin-pi-web` 完成采集/下发。

- 插件 = PiDesktop 契约 v1 包（`package.json` 顶层 `PiDesktop` 标记），`contract: 1`；
- 同步业务 100% 落在 sync-daemon + sync-plugin-pi-web（npm 固定版 0.1.7），插件只做生命周期与配置接线；
- 设置对话框新增「中枢服务」分区（声明式字段），另提供「中枢服务」面板标签页查看同步状态。

### 1.2 解决的问题
- 让 Pi Desktop 用户无需命令行、无需托盘：在**设置**里填中枢地址与令牌即可开始同步；
- 本机 pi 会话与 console/其它 agent 会话汇入同一 hub 镜像；
- daemon 以**子进程**形式运行：崩溃不拖垮插件宿主，插件宿主退出时 daemon 无残留。

### 1.3 范围
- 包含：PiDesktop manifest（node/ui/settings/slots/permissions）、设置分区四字段、daemon 子进程
  拉起/监督/退避重启、配置差分重启、`hub.status` 状态事件、面板状态 UI、优雅停止、日志脱敏。
- 不包含：会话解析（归 sync-plugin-pi-web）、hub 侧任何改动、托盘改动、npm 发布（本次为源码迁移）、
  git 分支（本需求不动分支）。

## 2. 用户故事
- 作为 Pi Desktop 用户，我在「设置 → 中枢服务」里打开开关、填中枢地址/本端名称/令牌，
  本机 pi 会话即开始同步到 hub，hub 控制台（console）能看到我的会话。
- 作为 Pi Desktop 用户，我能在「中枢服务」面板看到同步状态（已连接/重启中/异常），
  异常时错误摘要可见，并支持手动重启。
- 作为运维，插件与托盘守护的 daemon 互不干扰：插件把自己的 daemon 状态文件
  （日志/.work/幂等表）钉在插件数据目录，不与 `~/.pi-agent-hub/plugins` 混写。

## 3. 功能需求

### 3.1 插件契约（PiDesktop manifest）
- **FR-206-001**: `package.json` MUST 声明 `PiDesktop.contract = 1`、`node: ./dist/node.js`、
  `ui: ./dist/ui.js`、`slots: ["settings", "panel"]`、`settings.title = "中枢服务"`、
  `permissions: ["config.own", "spawn.node"]`、`runtime: "auto"`。
- **FR-206-002**: 设置分区字段 MUST 为：`enabled`（boolean，default false）· `hubUrl`（string，中枢服务地址）·
  `hostName`（string，本端名称）· `hubToken`（password，本端令牌）。password 值 MUST 只落 `secrets.json`
  （宿主既有纪律），`host.config.get()` 永不回显。
- **FR-206-003**: `hostName` 缺省时插件 MUST 以 `os.hostname()` 回填（经 `host.config.set` 单一写路径），
  避免 hub 侧主机名为空。
- **FR-206-018**: 入口 MUST 判别宿主类型：`host.manifest` 存在（PiDesktop 宿主恒带 ResolvedManifest）→ 正常加载；
  缺失（pi 扩展加载器误装路径）→ 返回无害空扩展对象，绝不崩溃会话。判别字段 MUST 用 `manifest`
  （不能用 `events`——pi 扩展 API 同样有事件总线）。

### 3.2 daemon 配置与拉起
- **FR-206-004**: 插件 MUST 生成 daemon 配置并写入插件数据目录（`<configRoot>/plugins/<id>/data/`）：
  `hub.url/hub.token`、`host.name`、`plugins: [{ package: "@pi-agent-hub/sync-plugin-pi-web",
  options: { server?, password?, agentDir } }]`、`pluginInstall: false`、
  `pluginAllowlist: ["@pi-agent-hub/*"]`、`pluginRoot` 钉在插件数据目录子树（隔离托盘 daemon 状态文件）。
  `enabled=false` 或 `hubUrl/hostName/hubToken` 任一缺失 MUST 返回 undefined（不启动，不猜默认）。
- **FR-206-005**: daemon MUST 以子进程拉起：**主路径 `fork(process.execPath, [daemonCli, "run", "--config", path],
  { cwd: 插件包根, env: { ELECTRON_RUN_AS_NODE: "1" } })`**。终局根因（2026-12-12 真机实锤）：
  `host.spawn.node`（utilityProcess wrapper）在宿主日志中完全正常，但 utilityProcess 环境里
  `process.execPath = electron.exe`——daemon 随后以 execPath spawn 插件子进程（RpcClient fork）即以 GUI
  Electron 启动而秒退，daemon 随即退出；fork + ELECTRON_RUN_AS_NODE=1 使整棵子树为纯 Node（execPath=node.exe）
  才工作。`spawnDaemonViaHost`/`HostSpawnShim` 适配代码保留在 `supervisor.ts` 但**未接入入口**。
- **FR-206-006**: 内嵌 pi-web 基址解析优先级 MUST 为：`host.piwebBaseUrl`（pi-desktop 契约扩展，防御式读取）→
  环境变量 `PI_DESKTOP_PIWEB_BASE_URL` → undefined。undefined 时 sync-plugin-pi-web 无 `server`：
  采集（磁盘）照常，下发/模型信息按 504 既有语义报 `unsupported`。
- **FR-206-007**: agentDir MUST 按 `PI_CODING_AGENT_DIR` → `~/.pi/agent` 解析并作为 sync-plugin-pi-web
  `options.agentDir`（`~`/`~user` 前缀展开为家目录）。
- **FR-206-015**（as-built 新增）: pi-web HTTP Basic 凭据 MUST 按 `PI_DESKTOP_PIWEB_PASSWORD` →
  `PI_WEB_PASSWORD` → undefined 解析，存在时写入 daemon 配置 `options.password`
  （真实桌面以页面会话 cookie 鉴权，daemon HTTP 调用需 Basic 凭据；Pi Desktop 在 startHost 后把密码留在
  主进程 env，插件 worker fork 自动继承）。

### 3.3 生命周期与监督
- **FR-206-008**: `config.changed` MUST 差分判断（指纹键：`hubUrl/hostName/hubToken/server/agentDir/password`，
  `enabled` 单独判）：`enabled` false→true 拉起 daemon；true→false 优雅停止；任一实质变更 → 停止旧进程并用
  新配置重启；指纹无变化 → 不动。
- **FR-206-009**: daemon 异常退出（非主动停止）MUST 指数退避重启：1s→2s→4s→…→60s 封顶；连续失败**超过** 10 次
  （第 11 次）弃重启，状态置 `error` 并广播，**不崩溃插件宿主**。
- **FR-206-010**: `host.onShutdown` MUST 同步等待 daemon 优雅停止（SIGTERM 后最多 10s 强杀进程树），
  退出 Pi Desktop 无 daemon 残留进程。Windows 语义降级如实说明：win32 下 SIGTERM 即 TerminateProcess
  （立即强杀，优雅链不触发），POSIX 走完整「SIGTERM → 10s → 强杀」链。
- **FR-206-011**: 插件 MUST 广播 `hub.status` 事件（state: disabled/starting/running/restarting/stopped/error +
  detail + restarts 计数 + pid），面板消费。
- **FR-206-016**（as-built 新增）: `config.changed` 在 apply 执行期间到达时 MUST 排队补一次应用（不丢弃，
  I5 守卫），避免配置变更丢失。
- **FR-206-017**（as-built 新增）: 主动 `restart()` 的终止窗口内到达的旧进程 exit MUST 不计入失败、
  不排退避定时器（`terminatingForRestart` 守卫，防幽灵定时器重复拉起，C1 回归）。

### 3.4 日志与安全
- **FR-206-012**: `host.log` 写入 MUST NOT 包含 hubToken 明文：daemon 透传行经 `redactSecrets` 对 token 片段
  打码（长度 ≥4 的密钥替换为 `***`，并掩码 `Authorization: Bearer/Basic` 头）；插件自身日志只记 id/状态/错误摘要。
- **FR-206-013**: daemon 配置文件（含 token）MUST 0600 原子写（临时文件 + rename）。

### 3.5 单元测试
- **FR-206-014**: 配置生成（字段映射/缺省降级/server 剔除/密码解析）、状态机（启停/重启判定）、退避序列、
  密钥脱敏 MUST 有单测（vitest）。

### 3.6 打包与 npm 发布
- **FR-206-019**: 包 MUST 为 `@pi-agent-hub/pi-plugin-sync-daemon@0.2.0`，`npm run build`（`tsc -p tsconfig.json`）
  输出 `dist/{node,ui,config,supervisor,host-api,redact}.js` + `.d.ts`/sourcemap；`prepack` MUST 先构建；`files: ["dist"]`、
  `publishConfig.access: "public"`；`dist/` / `node_modules/` / `package-lock.json` MUST gitignore。
- **FR-206-020**: 发布目标 MUST 为 `https://registry.npmjs.org/`；构建/测试/发布状态与命令 MUST 回写 [`release.md`](./release.md)。

## 4. 关键实体
| 实体 | 说明 |
|---|---|
| PiDesktopManifest | `PiDesktop` 标记：contract/node/ui/settings/slots/permissions/runtime |
| PluginSettings | enabled / hubUrl / hostName / hubToken（password → secrets.json） |
| DaemonConfigJson | hub{url,token,heartbeatSeconds,sse} / host{name,labels} / plugins[] / pluginInstall / pluginAllowlist / pluginRoot |
| DaemonRuntime | 子进程句柄 + 状态机（disabled/starting/running/restarting/stopped/error） |
| hub.status 事件 | `{ state, detail, restarts, pid? }` |

## 5. 验收场景
### 场景：设置页接线（真机 Pi Desktop）
前置：Pi Desktop ≥ 插件平台版（plugin-host 契约 v1），hub-service 运行。
1. 设置 → 中枢服务：四字段可见，保存后 `~/.pi-desktop/plugins/pi-agent-hub__pi-plugin-sync-daemon/config.json`
   与 `secrets.json` 落盘；
2. enabled=false 时无 daemon 进程；
3. enabled=true 后 daemon 进程出现，`~/.pi/agent/sessions` 会话出现在 hub 控制台；
4. 面板「中枢服务」标签显示 running；强杀 daemon → 数秒内 restarting → running。

### 场景：Docker 端到端（本机，历史已验证）
前置：`docker compose -f deploy/docker-compose.yml up`（hub-service/nginx:12380）。
用 `@fellow99/pi-desktop-plugin-host` 直接创建宿主 + 本地安装本插件（源工程 507 阶段已验证，
见 `test-cases.md` §2；本次纯迁移无行为变更，不重跑）。

### 场景：密钥卫生
- secrets.json 0600；config.json 无 token；插件日志 grep 无 token 明文。

## 6. 关联
- 迁移来源：`d:\pi-agent-hub\specs\507-plugin-pi-desktop\`（已随迁移移除）
- 平台规格：[`../014-plugin-platform/spec.md`](../014-plugin-platform/spec.md)
- 先例：[`../205-plugin-session-relocate/`](../205-plugin-session-relocate/)
- 上游依赖：`@pi-agent-hub/sync-daemon@0.1.7`、`@pi-agent-hub/sync-plugin-pi-web@0.1.7`（npm 固定版）
- 反向需求（历史）：`D:\knowledge-base\pi-workspace\20261211-plugin-platform-需求.md`（G1 `host.piwebBaseUrl` 已落地）