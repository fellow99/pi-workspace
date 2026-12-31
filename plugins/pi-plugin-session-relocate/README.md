# @pi-agent-hub/pi-plugin-session-relocate

> 版本：`0.1.0` · 发布目标：`https://registry.npmjs.org/`

Pi Desktop 插件（plugin-platform contract v1）：**工作目录迁移及会话迁移**。
把 pi-web 上游 PR #2570 的「原地迁移会话 / 项目工作目录」能力实现为插件，不改 `pi` / `pi-web` / `pi-desktop` 子模块。

> 父工程规格：`specs/205-plugin-session-relocate/`（design / spec / plan / tasks / test-cases）

## 能力

- **单个会话迁移**：选择根会话 + 目标目录 → 预演 → 确认；session id 不变，仅重写 JSONL header `cwd` 并搬到目标 cwd 的默认 session 目录；历史 entries 逐字节保留。
- **项目批量迁移**：按旧项目根做相对路径映射（根→目标；子目录→目标+相对路径；不在源根下的 worktree 明确阻塞）；预演确认、可勾选子集；目标与源根重叠整体拒绝。
- **family 随迁**：根会话携带全部 subagent / side-chat 子会话一起迁移；子会话不单独迁移。
- **运行态保护**：运行中/启动中的成员或外部引用阻塞；空闲 wrapper 在写盘前按「子→根→外部引用」顺序关闭；写前全量预检 + 原子写。
- **可选隐藏说明**（默认不勾选）：勾选后给每个被迁移文件追加一条 `custom_message`（`customType: "pi-web:project-relocated"`，`display: false`），告知模型工作目录变化，不显示在聊天记录。
- **父引用同步**：fork `header.parentSession` 与 subagent metadata `parentSessionPath` 更新到新路径。
- **项目 UI 状态转移**：旧项目搬空后，经公开 `/api/sessions/ui-state` 把置顶/名称/顺序补缺到新项目（目标已有设置优先）。
- **自动刷新**：递增 pi-web 会话列表 generation，侧栏 2.5s 轮询内刷新到新项目。

## 与上游 PR 的差异（plugin-platform contract v1 约束）

| 项 | 上游 PR（pi-web fork） | 本插件 |
|---|---|---|
| 入口 | 会话行菜单 / 项目组菜单 | 右侧面板标签页（plugin id：`pi-agent-hub__pi-plugin-session-relocate`，面板内模式切换） |
| 预演弹窗 | `SessionSidebar` 内置 Dialog | 面板内预演确认区（取消/勾选/全选/说明 checkbox） |
| 当前会话自动重选 | `AppShell.handleSessionsRelocated` | 侧栏自动刷新；当前打开会话需重新选择或刷新页面（面板结果区提示） |
| 目录选择 | pi-web `DirectoryPicker` | 文本框 + 原生目录对话框（`host.native.showOpenDialog`） |
| 运行态/cache 接入 | pi-web 内部模块直调 | in-process 运行时桥（`globalThis.__piSessions` / 缓存符号，基线 pi-web v0.26.1） |

## 安装

Pi Desktop v0.26.1+（已含 `P014-1` 插件平台补丁）。

- npm 源（发布后）：`POST /api/platform-plugins` `{ "action": "install", "source": "npm:@pi-agent-hub/pi-plugin-session-relocate@0.1.0" }`
- 本地目录：`POST /api/platform-plugins` `{ "action": "install", "source": "<本目录绝对路径>" }`
- 或通过插件宿主 `host.install(...)`
- 启用后刷新页面，右面板出现插件标签页（插件 id：`pi-agent-hub__pi-plugin-session-relocate`）。

manifest（`package.json#PiDesktop`，指向构建产物 `dist/`）：

```json
{
  "contract": 1,
  "node": "./dist/index.js",
  "ui": "./dist/ui.js",
  "slots": ["panel"],
  "runtime": "inprocess",
  "permissions": ["piweb.api", "native.dialog", "fs.read", "fs.write"]
}
```

## 编译 / 测试 / 发布

```bash
npm run build   # scripts/build.mjs -> dist/{index.js,ui.js,src/*.js}（manifest 校验产物存在）
npm run check   # node --check 全部入口与源码
npm test        # pretest 自动 build；41 个 node:test 用例
```

发布到 npm（registry 必须是 `https://registry.npmjs.org/`；账号 `lnaigg` 开启了 2FA，需提供 OTP）：

```bash
npm config set registry https://registry.npmjs.org/
npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>
```

当前状态：`0.1.0` 已通过本地 build/check/test；npm registry 当前仅公开 `0.0.0-stage` 占位包（stub），`0.1.0` 处于 npm staged 状态未公开，重发返回 `E409 Cannot publish over previously staged version "0.1.0"`。需在 npmjs.com 完成 staged 发布的批准/生效后，校验 `latest=0.1.0` 并回写记录（`specs/205-plugin-session-relocate/release.md`）。

## 运行基线 / 限制

- **必须 `runtime: "inprocess"`**：插件宿主需与内嵌 pi-web 同进程，才能关闭空闲 wrapper、失效 pi-web 缓存并触发侧栏刷新。
  开发态 `PI_DESKTOP_DEV_SERVER` 若使插件宿主与 pi-web 分处两进程，执行会明确返回 `runtime-unavailable`（不写盘）。
- 内部桥针对 **pi-web v0.26.1** 的进程内符号（`__piSessions`、`__piStartLocks`、`__piSmCache`、`__piSessionPathCache`、
  `__piPathToSessionIdCache`、`__piSessionListGeneration`、`__piProjectCache/__piProjectRefresh/__piProjectCacheGeneration`）。
  pi-web 升级若改动这些符号，需同步更新 `src/runtime-bridge.js`；缺失时执行前拒绝写盘。
- 不迁移未落盘 transient 会话（预演 blocked：`unsaved`）；不重写历史文本中的旧路径；不做撤销/目录监听/项目信任继承。
- 项目 UI 状态经公开 API 转移：旧 projectKey 可能仍留在 `projectOrder`（pi-web 的 pin/unpin 会重排它，位置不固定；pi-web 对不再显示的项目 key 本来就保留），不影响新项目显示。
- 凭据：仅从进程环境 `PI_WEB_PASSWORD` 计算请求 Basic 头；不落盘、不写日志、不在 UI 展示。

## 测试说明

41 个 node:test 用例覆盖纯逻辑、JSONL/原子写、预演/执行/blocker/family/引用/UI state/运行时桥、真实插件宿主集成与 UI 模块；测试使用临时目录与随机端口/随机测试口令，不触碰真实用户配置与凭据。
