# @pi-agent-hub/pi-plugin-sync-daemon

> 版本：`0.2.0` · 父工程规格：`specs/206-plugin-sync-daemon/`

**Pi Desktop 专用同步插件**（PiDesktop 契约 v1）：把本机 pi 会话同步到 pi-agent-hub 中枢服务。
插件本身只做接线——设置分区「中枢服务」+ 一个被监督的 `@pi-agent-hub/sync-daemon` 子进程；
会话解析/归一/下发全部落在 daemon 家族（`sync-daemon` + `sync-plugin-pi-web`）。

## 它做什么

```
Pi Desktop 设置 → 中枢服务（enabled / hubUrl / hostName / hubToken）
        │
        ▼
本插件（dist/node.js，PiDesktop manifest, runtime: auto）
        │  fork(ELECTRON_RUN_AS_NODE) 子进程监督：崩溃退避重启、退出无残留
        ▼
@pi-agent-hub/sync-daemon（npm 0.1.7）
        │  JSON-RPC 子进程
        ▼
@pi-agent-hub/sync-plugin-pi-web（npm 0.1.7）
        ├─ collect/read：磁盘 ~/.pi/agent/sessions（无需 server）
        └─ deliver/model-info：内嵌 pi-web HTTP（options.server）
```

## 宿主契约（PiDesktop contract 1）

| 项 | 值 |
|---|---|
| Node 入口 | `./dist/node.js`（`export default async function (host)`） |
| UI 模块 | `./dist/ui.js`（面板「中枢服务」，自包含单文件） |
| 设置分区 | 「中枢服务」：`enabled`(boolean) / `hubUrl`(string) / `hostName`(string) / `hubToken`(password→secrets.json) |
| 权限 | `config.own`（读写自己的配置）+ `spawn.node`（声明保留；实际拉起路径见下） |
| 运行模式 | `auto`（desktop → isolated；inprocess 亦可，逐字相同） |

### host API 依赖面

- `host.config.get` / `host.config.secret("hubToken")` / `host.config.set`（单一写路径）；
- `host.events.on("config.changed")`（配置差分 → 启停/重启决策）；
- `host.events.emit("hub.status", {state, detail, restarts, pid})`（面板实时刷新）；
- `host.onShutdown`（优雅停止 daemon，SIGTERM→10s→进程树强杀）；
- `host.piwebBaseUrl`（**防御式读取**：缺失时回退 `PI_DESKTOP_PIWEB_BASE_URL` 环境变量，再缺省
  undefined——采集不受影响，下发按 504 报 `unsupported`）；
- **daemon 拉起主路径 = `fork(process.execPath, [daemonCli, "run", "--config", path],
  { env: { ELECTRON_RUN_AS_NODE: "1" } })`**（cwd = 插件包根）。真机证据（2026-12-12）：
  桌面端 Electron ≥28 移除 `ELECTRON_RUN_AS_NODE` 后，曾考虑改走宿主 `host.spawn.node`
  （utilityProcess wrapper），但 utilityProcess 环境里 `process.execPath = electron.exe`——daemon
  随后以 execPath spawn 插件子进程（RpcClient fork）即以 GUI Electron 启动而秒退，daemon 随即退出。
  `fork + ELECTRON_RUN_AS_NODE=1` 使整棵子树为纯 Node（execPath=node.exe）才工作，故为唯一工作路径。
  `supervisor.ts` 保留 `spawnDaemonViaHost` / `HostSpawnShim` 适配代码，但**未接入入口**。

反向需求（历史，已落盘 `D:\knowledge-base\pi-workspace\20261211-plugin-platform-需求.md`）：
向 pi-desktop 插件平台请求 `host.piwebBaseUrl` 契约字段（G1，已落地）。

## 本地开发与测试

```bash
npm install        # 依赖 @pi-agent-hub/sync-daemon@0.1.7 + sync-plugin-pi-web@0.1.7（npm 固定版）+ devDeps
npm run build      # tsc → dist/（prepack 自动构建）
npm run typecheck
npm test           # vitest：20 用例（config 生成 / 监督器退避序列）
```

## 编译与 npm 发布

```bash
npm config set registry https://registry.npmjs.org/
npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>
npm view @pi-agent-hub/pi-plugin-sync-daemon@0.2.0 version dist.tarball --registry https://registry.npmjs.org/
```

当前状态：`0.2.0` 已通过 build / typecheck / test（20/20）/ `npm pack --dry-run`（34 files / 31.9 kB）；
首次 `npm publish` 返回 `EOTP`（账号 `lnaigg` 需 2FA 一次性验证码），**尚未发布**；
完整记录与待执行步骤见 `specs/206-plugin-sync-daemon/release.md`。

E2E（本机 Docker hub + plugin-host harness）：见 `specs/206-plugin-sync-daemon/test-cases.md` §2
（历史 E2E 工件位于源工程 pi-agent-hub `logs/20261211-1/e2e/`，phase 工件，不入库）。

## 安装到 Pi Desktop

Pi Desktop 设置 → 插件（或 `pi-desktop plugin install npm:@pi-agent-hub/pi-plugin-sync-daemon@0.2.0`，发布完成后可用）：
安装后启用，在「设置 → 中枢服务」填中枢地址与令牌即可。数据落在
`~/.pi-desktop/plugins/pi-agent-hub__pi-plugin-sync-daemon/`（config / secrets / data/sync-daemon）。

## 迁移说明（自 @pi-agent-hub/pi-plugin-pi-desktop）

本插件由 pi-agent-hub 工程 `packages/pi-plugin-pi-desktop`（v0.1.8）迁移至父工程 pi-workspace
`plugins/pi-plugin-sync-daemon`，包名改为 `@pi-agent-hub/pi-plugin-sync-daemon`（v0.2.0）。

- **插件 id 随之改变**：`pi-agent-hub__pi-plugin-pi-desktop` → `pi-agent-hub__pi-plugin-sync-daemon`，
  数据目录相应改变；**旧安装设置（中枢地址/令牌）不会自动迁移**，升级后需在「设置 → 中枢服务」重新填写。
- 同步业务逻辑不变（仍为 sync-daemon@0.1.7 + sync-plugin-pi-web@0.1.7），本次为纯迁移 + 改名 + 自包含化
  （tsconfig 内联、补 devDependencies）。

## 边界（不做的事）

- 不解析会话格式、不直连 hub、不修改 agent 存档（架构铁律）；
- 不动 `~/.pi-agent-hub/plugins`（托盘 daemon 的状态根）——daemon 状态钉在插件数据目录；
- 不引入 pi 扩展双清单（本插件没有 agent 平面能力）。