# 206-plugin-sync-daemon 实施方案（Plan）

> Module: 206-plugin-sync-daemon · 配套：[`./spec.md`](./spec.md) · 决策：[`./design.md`](./design.md)
> 状态：Implemented（迁移自 pi-agent-hub `507-plugin-pi-desktop`，以源码为准）· 最后更新：2026-01-01

## 1. 架构与职责边界

```
Pi Desktop（Electron 主进程）
  └─ PluginHost（@fellow99/pi-desktop-plugin-host，契约 v1）
       └─ pi-plugin-sync-daemon（本包，PiDesktop manifest, runtime: auto）
            ├─ settings 分区「中枢服务」（声明式四字段，pi-web 原生渲染）
            ├─ panel 分区「中枢服务」（dist/ui.js，iframe 沙箱，mount(el, ctx)）
            └─ dist/node.js（Node 入口）
                 ├─ host.config.get/secret 读取设置（token 走 secrets.json）
                 ├─ 生成 sync-daemon.json → 插件数据目录（0600 原子写）
                 └─ fork(ELECTRON_RUN_AS_NODE) 子进程监督（崩溃退避重启、退出无残留）
                      └─ @pi-agent-hub/sync-daemon（npm 0.1.7）
                           ├─ HubClient：manifest/sync/SSE ↔ hub-service
                           └─ 子进程 @pi-agent-hub/sync-plugin-pi-web（npm 0.1.7）
                                ├─ collect/read：磁盘 ~/.pi/agent/sessions
                                └─ deliver/model-info：内嵌 pi-web HTTP（options.server）
```

**职责边界（不可越）**：
- 插件不解析会话格式、不直连 hub、不修改 agent 存档（架构铁律）；
- daemon 子进程由插件 spawn，业务全在 daemon/插件家族（npm 固定版）；
- 插件不直接写 hub，只写自己的配置与数据目录；
- 设置分区纯声明式（无需自绘），面板用宿主提供的 iframe 沙箱（无需自绘 React）。

## 2. 运行时模式适配

PiDesktop 契约 v1 双模式（inprocess/isolated）下插件代码逐字相同，宿主 API 是代理对象。
本插件在两种模式下差异收敛在一处——**spawn 命令**：

| 路径 | 说明 |
|---|---|
| **主路径（实际接入）** | `fork(process.execPath, [daemonCli, "run", "--config", path], { cwd: 插件包根, env: { ELECTRON_RUN_AS_NODE: "1" } })`。整棵子树为纯 Node（execPath=node.exe）。 |
| 保留未接入 | `spawnDaemonViaHost` / `HostSpawnShim`（宿主 `host.spawn.node` utilityProcess 适配）。真机证据（2026-12-12）：utilityProcess 内 `process.execPath = electron.exe`，daemon 再 spawn 插件子进程即以 GUI Electron 启动秒退，故**未接入入口**（FR-206-005）。 |

依赖解析：daemon 的 PluginManager 按「自身包根 → pluginRoot → cwd」找 `@pi-agent-hub/sync-plugin-pi-web`；
插件把 daemon cwd 设为**插件包根**（其 node_modules 含两个 @pi-agent-hub 依赖），
并设 `pluginInstall: false`（禁用动态 npm install，纯本地解析）。

## 3. 生命周期状态机

```
disabled ──(enabled=true & hubUrl/hostName/hubToken 齐全)──▶ starting ──(daemon spawn 成功)──▶ running
   ▲                                          │                              │
   │                                          │ spawn 失败                    │ 异常退出
   │                                          ▼                              ▼
   │                                     error ◀───────────────────── restarting（退避 1s→60s）
   │                                       │  连续失败 > 10 次 → 停在 error（等 config.changed）
   └──(enabled=false / onShutdown)──────────┘
```

- `config.changed` 差分键（指纹）：`hubUrl` / `hostName` / `hubToken` / `server` / `agentDir` / `password`
  （`enabled` 单独判）；任何实质变更都走「停止（等 10s 强杀）→ starting」全重启，简单且状态可预测；
- 主动停止（enabled=false/onShutdown/配置变更）置 `stopping` 标志，退出事件不触发退避重启；
- 主动 `restart()` 置 `terminatingForRestart` 终止窗口，期间旧进程 exit 不计失败、不排退避定时器（FR-206-017）；
- apply 期间到达的 `config.changed` 排队补一次应用（FR-206-016）；
- daemon 退出回调读 `stopping` 区分主动/崩溃；
- 状态机每次迁移广播 `hub.status`（state/detail/restarts/pid）。

## 4. 目录结构

```
plugins/pi-plugin-sync-daemon/
├─ package.json          PiDesktop manifest + npm 固定依赖 0.1.7 + devDeps（typescript/vitest/@types/node）
├─ tsconfig.json         自包含（内联源 monorepo base：strict/NodeNext/declaration；lib 含 DOM）
├─ .gitignore            dist/ · node_modules/ · *.tgz
├─ README.md / README_zh.md  使用/安装/契约/迁移说明
└─ src/
   ├─ node.ts            插件 Node 入口（配置读取/daemon 配置生成/子进程监督/事件/误加载兜底）
   ├─ ui.ts              面板 UI 模块（mount(el, ctx)：状态展示 + invoke 重启）
   ├─ host-api.ts        PluginHostAPI 本地接口定义（契约 v1 + piwebBaseUrl 防御扩展）
   ├─ config.ts          设置值 → daemon 配置（纯函数，可单测；含密码/基址/agentDir 解析）
   ├─ supervisor.ts      daemon 子进程监督（spawn/退避/优雅停止/状态机/HostSpawnShim 保留）
   ├─ redact.ts          日志脱敏（token 片段 + Authorization 头）
   └─ __tests__/         vitest：config.test.ts / supervisor.test.ts（纯函数/序列）
```

产物：`dist/{node,ui,config,supervisor,host-api,redact}.js`（tsc）。`ui.js` 单一自包含文件
（宿主 iframe 沙箱直取，无 React/打包器——面板 DOM 原生 JS）。`dist/` 不提交 Git。

## 5. 与既有工程的接口适配点

| 依赖 | 用法 | 版本 |
|---|---|---|
| `@pi-agent-hub/sync-daemon` | 子进程 CLI（`run --config`） | 0.1.7（npm 固定） |
| `@pi-agent-hub/sync-plugin-pi-web` | daemon 的 plugins[0]（cwd 解析） | 0.1.7（npm 固定） |
| `@fellow99/pi-desktop-plugin-host` | 运行时宿主（**不**进 dependencies——宿主提供，仅本地类型对齐手工维护） | 契约 v1 |
| typescript / vitest / @types/node | devDependencies（构建/测试自包含） | ^5.7.3 / ^2.1.8 / ^22.10.5 |

sync-daemon / sync-plugin-pi-web **无代码改动**（本需求为纯迁移 + 改名 + 自包含化）。

## 6. 配置形状

插件设置（宿主 config.json / secrets.json）：
```jsonc
{ "enabled": false, "hubUrl": "", "hostName": "" }        // config.json
{ "hubToken": "phk_..." }                                   // secrets.json（password 字段）
```

生成的 daemon 配置（`<configRoot>/plugins/<id>/data/sync-daemon.json`，0600）：
```jsonc
{
  "hub": { "url": "http://127.0.0.1:12380", "token": "phk_…", "heartbeatSeconds": 30, "sse": { "retryMs": 3000 } },
  "host": { "name": "desktop-test", "labels": ["pi-desktop"] },
  "plugins": [{ "package": "@pi-agent-hub/sync-plugin-pi-web",
                "options": { "server": "http://127.0.0.1:<port>", "password": "<pi-web Basic>", "agentDir": "C:\\Users\\…\\.pi\\agent" } }],
  "pluginInstall": false,
  "pluginAllowlist": ["@pi-agent-hub/*"],
  "pluginRoot": "<configRoot>/plugins/<id>/data/sync-daemon"
}
```

`server` 缺省（未拿到基址）时**不写该键**；`password` 缺省时同样不写（FR-206-006/015）。

## 7. 测试策略

| 层 | 手段 | 覆盖 |
|---|---|---|
| 单测 | vitest（config 生成/状态迁移/退避序列/密钥剔除/密码解析） | FR-206-004~017 纯逻辑面（20 用例，迁移后全绿） |
| E2E（本机） | Docker hub + plugin-host 宿主 harness（源工程 507 阶段已验证） | spec §5 场景（本次纯迁移，不重跑） |
| 真机 | Pi Desktop 设置页/面板手工 | TC-206-M01~04（⬜ 待用户环境执行） |

## 8. 风险

| 风险 | 对策 |
|---|---|
| 包名变更致旧安装设置丢失 | README 迁移说明注明：数据目录改变，升级后需重填（无自动迁移） |
| npm 固定版与上游源码漂移 | 仓库内开发/测试用同一 registry 版（0.1.7）；升级走独立 chore(release) |
| token 泄漏 | password 走 secrets.json；daemon 日志纪律不含 token；插件 host.log 前经 redactSecrets 过滤 |
| 迁移遗漏引用 | 已 grep 核实源码无 `FR-507` / `pi-plugin-pi-desktop` 残留；构建/单测全绿 |

## 9. 编译与 npm 发布（补充，2027-01-01）

> 详细记录见 [`release.md`](./release.md)。

- **包名/版本**：`@pi-agent-hub/pi-plugin-sync-daemon@0.2.0`（插件 id `pi-agent-hub__pi-plugin-sync-daemon`）。
- **构建**：`tsconfig.json` 自包含 → `dist/`；`prepack: "npm run build"`；`files:["dist"]`；`publishConfig.access: "public"`；`dist/` gitignored。
- **当前状态**：build/typecheck/test（20/20）/`npm pack --dry-run`（34 files / 31.9 kB）通过；registry 已切 `https://registry.npmjs.org/`；
  `npm publish --access public` 返回 `EOTP`（账号 `lnaigg` 需 2FA 一次性验证码），**尚未发布**。
- **待执行**：`npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>`，
  成功后 `npm view @pi-agent-hub/pi-plugin-sync-daemon@0.2.0 version dist.tarball dist-tags --registry https://registry.npmjs.org/` 校验 `latest=0.2.0` 并回写记录。