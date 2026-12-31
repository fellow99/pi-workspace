# 205 插件：工作目录迁移及会话迁移 技术方案（plan）

> 对应规格：[`./spec.md`](./spec.md) · 设计决策：[`./design.md`](./design.md)

## 1. 技术上下文

| 项 | 事实（v0.26.1 核实） |
|---|---|
| 插件平台 | contract v1；manifest `PiDesktop`；slots 仅 `panel`/`settings`；host 包 `@fellow99/pi-desktop-plugin-host` |
| 插件运行 | Node 入口与内嵌 pi-web 同进程（`runtime:"inprocess"`）；inprocess UI 经 `/api/platform-plugins/<id>/invoke` 调用 Node |
| 插件 UI | 沙箱 iframe（`sandbox="allow-scripts"`，CSP `connect-src 'none'`），blob 导入单文件模块；`ctx.invoke/on/emit/theme/locale/close` |
| 内嵌 pi-web | Next `startServer` 在 Electron 主进程内；`PI_WEB_PASSWORD` 进程环境变量；`fetch` 需 Basic 头 `pi:<password>` |
| 会话清单 | `GET /api/sessions?force=1` → `{sessions,runningSessionIds,sessionListVersion,…}`；`SessionInfo` 含 `path/id/cwd/name/firstMessage/relation/parentSessionId/projectRoot/projectKey/transient` |
| 目标校验 | `POST /api/cwd/validate {cwd}` → `{cwd,projectRoot,projectKey}`，同时 `allowFileRoot(cwd)` |
| UI 状态 | `GET/POST /api/sessions/ui-state`（动作 `pin-project`/`rename-project`/`move-project`/`add-projects` 等） |
| 会话目录 | `<agentDir>/sessions/--<cwd去掉首分隔符、/ \ : 换 ->--`（与 pi `getDefaultSessionDirPath` 一致） |
| 侧栏刷新 | 2.5s 轮询 `/api/agent/running`；`sessionListVersion` 变化重载会话列表，`sessionUiStateRevision` 变化重载 UI state |
| 进程内桥 | `__piSessions`(Map<id,wrapper>)、`__piStartLocks`、`__piSmCache`、`__piSessionPathCache`、`__piPathToSessionIdCache`、`__piSessionListGeneration`、`__piProjectCache/__piProjectRefresh/__piProjectCacheGeneration` |

## 2. 架构

```
Pi Web 右面板（PluginTab iframe，sandbox）
  └─ 会话迁移面板 ui.js
       ├─ ctx.invoke("catalogue"|"pickDirectory"|"preview"|"relocate")
       ▼
/api/platform-plugins/pi-agent-hub__pi-plugin-session-relocate/invoke（P014-1，无需改动）
       ▼
plugin-host（Electron 主进程，inprocess）
  └─ node.js  → src/relocate-engine.js（预演/执行核心）
                 ├─ src/piweb-client.js     → host.piweb.fetch（Basic 认证）→ pi-web /api/*
                 ├─ src/runtime-bridge.js   → globalThis（__piSessions 等，in-process）
                 ├─ src/session-file.js     → JSONL header/note/引用改写 + 原子写
                 └─ src/paths.js            → 路径比较/会话目录编码/projectIdentityKey
```

### 2.1 目录落点

```
plugins/pi-plugin-session-relocate/
├── package.json          # @pi-agent-hub/pi-plugin-session-relocate@0.1.0 / PiDesktop manifest（指向 dist）/ files:[dist] / publishConfig
├── scripts/build.mjs     # 构建：index.js + ui.js + src/*.js -> dist/，并校验 manifest 产物
├── .gitignore            # dist/ · *.tgz
├── index.js              # Node 入口源码（host.events 注册 4 个方法）
├── ui.js                 # 面板 UI 源码（default export mount(el, ctx)）
├── src/
│   ├── paths.js          # samePath/sessionPathKey/isWithinRoot/mapProjectCwd/sessionDirForCwd/projectIdentityKey
│   ├── session-file.js   # header 解析/重写、隐藏说明、引用改写、原子写
│   ├── runtime-bridge.js # in-process 全局桥（wrapper/缓存/agentDir）
│   ├── piweb-client.js   # HTTP 客户端（sessions/validate/ui-state + Basic 认证 + UI state 转移）
│   ├── relocate-engine.js# preview/execute/catalogue 与 blocker 规则
│   └── errors.js         # RelocateError(code,status,message,extra)
├── test/
│   ├── helpers.mjs
│   ├── paths-and-files.test.mjs
│   ├── relocate-engine.test.mjs
│   ├── runtime-bridge.test.mjs
│   ├── ui-module.test.mjs
│   └── plugin-host.integration.test.mjs
└── README.md
```

### 2.2 接口（插件 invoke）

| method | params | 返回 |
|---|---|---|
| `catalogue` | `{}` | `{ok:true, sessions, runningSessionIds}`（裁剪字段） |
| `pickDirectory` | `{initialPath?}` | `{ok:true, path:string\|null}` |
| `preview` | `{selector,cwd}` | `{ok:true, plan}` / `{ok:false, code, error, status, plan?}` |
| `relocate` | `{selector,cwd,rootSessionIds,includeNote?}` | `{ok:true, result}` / `{ok:false, code, error, status, plan?, result?}` |

错误在插件入口统一捕获为结构化对象（`RelocateError` → code/status/extra；其它 → `failed` 500），避免宿主只回 502 文本。

### 2.3 迁移算法（与 PR 对齐）

1. **preview**：校验 selector/target → `catalogue`（HTTP force）→ 选根（session/project）→ 项目重叠检查 →
   `validateCwd` 取 targetProject → 每个 family 收集后代（relation subagent/side 递归）+ 外部引用 →
   计算 newCwd/newPath/blockers/status/defaultSelected。
2. **execute**：校验入参 → 重新 preview → 校验选中集合/阻塞 → 再查 running（含外部引用）→ 记录源文件快照 →
   关闭空闲/关闭中 wrapper（子→根→外部，等待 dispose）并失效 manager 缓存 → 关闭后再查 running/start/live wrapper →
   全部源文件预读/构建目标内容/目标冲突与幂等预检（兼容半成品目标）→
   逐个原子写目标并删旧源（写前再校验源内容未变；保留源权限；编码目录碰撞时原地改写 header）→
   批量改写引用 → 缓存/路径/允许根更新 → 项目搬空时走 UI state API 转移 → 重新读取 moved 行返回。
3. **原子写**：临时文件 `.<name>.<uuid>.tmp`（`wx`、flush、保留/显式模式、符号链接、`noClobber`）→ `rename` → 清理；失败清理临时文件。
4. **并发/启动保护**：execute 请求在插件内串行执行；运行态桥识别 `__piStartLocks`、`__piStartRegisteredIds` 合成锁、`__piStartingSessionCwds`、closing wrapper 并等待 dispose。

### 2.4 进程内桥（兼容基线 v0.26.1）

- `isRunningOrStarting(id)`：HTTP `runningSessionIds` 合并到 engine；桥侧再查 `__piSessions.get(id).isRunning()` 与 `__piStartLocks.has(id)`。
- `closeWrapper(id)`：取 `__piSessions.get(id)`，若 `isAlive()` 且 `isRunning()` 为 false → `await shutdown()`；返回其 `sessionFile` 用于失效 `__piSmCache`。运行中 wrapper 不关闭，抛错让上层 `plan-changed`。
- `applyMoveCaches(updates)`：更新 `__piSessionPathCache`/`__piPathToSessionIdCache`，清 `__piSmCache` 对应路径。
- `invalidateWorkspace()`：`__piSessionListGeneration++`；清空 `__piProjectCache`/`__piProjectRefresh` 并递增 generation。
- `available`：存在任一桥符号即视为可用；若全缺失（例如插件运行在独立进程/开发态跨进程），执行前返回 `runtime-unavailable`（503），避免在无法关闭 wrapper 的情况下写盘。`invalidateWorkspace` 缺失时仅记 warning。
- `agentDir`：`process.env.PI_CODING_AGENT_DIR` → 现有会话路径反推 `<...>/sessions/` 前缀 → `~/.pi/agent`。

### 2.5 UI state 转移（通过公开 API）

仅在项目批量且 `fromKey !== toKey` 且执行后旧 projectKey 无剩余会话时执行：

1. `GET /api/sessions/ui-state`；
2. 旧 key 有自定义名且目标无 → `rename-project` 目标=旧名；旧 key 清除 `name:null`；
3. 旧 key 置顶且目标未置顶 → `pin-project` 目标 `pinned:true`；旧 key `pinned:false`；
4. 若旧 key 在 `projectOrder`：重新读取最新状态，取旧位置后的最近邻 key（否则前一 key）→ `move-project` 目标 before/after，退化为 `add-projects`；旧 key 因公开 API 无删除动作可能保留（pi-web 本身保留不再显示项目的 key）；
5. 目标已有设置一律保留；任何一步失败记 warning 不影响迁移结果。

## 3. 约束与合规

| 项 | 结论 |
|---|---|
| 上游改动 | 零（不改 `pi-web` / `pi-desktop` 子模块；仅用现有 P014-1 路由） |
| 平台契约 | contract 1、slot `panel`、runtime `inprocess`、最小 permissions；不改 host 包 |
| 安全 | 无 `as any`（JS 无类型压制）；无空 catch（每个 catch 有注释/处理）；路径校验绝对+目录；不写凭据日志 |
| 平台边界 | 面板 iframe 不能操作父页面；结果提示侧栏刷新；文档明示入口与 PR 差异 |

## 4. 验证策略

- **单元**：`node --test` 覆盖路径编码、JSONL 改写（历史字节/note/refs/CRLF/末行换行）、预演 blockers/映射/重叠、执行成功/family/引用/幂等/运行中/plan-changed/部分失败、UI state 动作序列、runtime bridge 缓存与 wrapper 关闭顺序。
- **宿主集成**：用 `@fellow99/pi-desktop-plugin-host` 构建产物安装本地插件，校验 manifest、启动、`catalogue/preview/relocate` invoke、UI 模块读取；使用临时 `PI_DESKTOP_CONFIG_ROOT` 与模拟 `globalThis`/HTTP 服务。
- **UI 模块**：语法检查 + 最小 DOM 桩/真实浏览器挂载验证（Windows x64 环境）。
- **Windows x64**：按 `D:\knowledge-base\pi-workspace\构建测试环境.md` 在 Windows x64 上验证（至少宿主集成 + 真实插件面板/迁移路径）；DeepSeek 凭据仅运行时注入，不落盘。

## 5. 风险

- 进程内桥依赖 pi-web v0.26.1 内部全局符号 → 集中适配 + 缺失硬失败 + README 标注；
- 开发态 `PI_DESKTOP_DEV_SERVER` 跨进程不满足同进程桥 → 明确错误提示使用生产（进程内）模式；
- 大文件整文件读取内存 → 首版沿用 PR 约束，后续可加流式/大小上限。

## 6. 编译与 npm 发布

> 详细记录见 [`release.md`](./release.md)；参照 `D:\pi-agent-hub\packages\pi-plugin-pi-desktop`。

- **包名/版本**：`@pi-agent-hub/pi-plugin-session-relocate@0.1.0`（插件 id 派生为 `pi-agent-hub__pi-plugin-session-relocate`）。
- **构建**：`npm run build` → `scripts/build.mjs` 生成 `dist/index.js`、`dist/ui.js`、`dist/src/*.js`；`package.json#PiDesktop.{node,ui}` 指向 `dist/`，`files: ["dist"]`，`publishConfig.access: "public"`，`prepack` 自动构建，`dist/` gitignored。
- **发布 registry**：`https://registry.npmjs.org/`（账号 `lnaigg`，已核实为 `@pi-agent-hub` 既有包 maintainer）。
- **当前状态（2026-12-31）**：build/check/test（41/41）/`npm pack --dry-run`（10 files / 28.2 kB）通过；公开 registry 目前只有 `0.0.0-stage` 占位包（stub），`0.1.0` 处于 npm staged 状态未公开，重发返回 `E409 Cannot publish over previously staged version "0.1.0"`；需用户在 npmjs.com completed staged publish 批准（或告知操作方式/提供 OTP）后再校验回写。
- **待执行**：
  ```bash
  npm config set registry https://registry.npmjs.org/
  cd D:/pi-workspace/plugins/pi-plugin-session-relocate
  npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>
  npm view @pi-agent-hub/pi-plugin-session-relocate@0.1.0 version dist.tarball --registry https://registry.npmjs.org/
  ```
  发布后回写 `release.md`（时间/tarball/shasum/integrity）、README 安装说明与 tasks T5。
