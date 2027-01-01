# 206-plugin-sync-daemon 测试用例（Test Cases）

> 配套：[`./spec.md`](./spec.md) · [`./plan.md`](./plan.md)
> 单测执行记录：迁移后 `npm test` 全绿（20 用例）；历史 E2E 记录位于源工程 pi-agent-hub `logs/20261211-1/TEST_REPORT.md`

## 1. 单元测试（vitest，`plugins/pi-plugin-sync-daemon/src/__tests__/`）

| 用例 | 步骤 | 预期 |
|---|---|---|
| TC-206-U01 配置生成 | `buildDaemonConfig({enabled:true, hubUrl:"http://h:1", hostName:"n", hubToken:"t", server:"http://p:2", agentDir:"C:\\a\\.pi\\agent"})` | hub.url/token、host.name、plugins[0].package=@pi-agent-hub/sync-plugin-pi-web、options.server/agentDir、pluginInstall=false、pluginRoot 绝对路径 |
| TC-206-U02 server 剔除 | 同上但 server=undefined | 生成的 options 不含 server 键（不是 `server: undefined` 序列化残留） |
| TC-206-U03 默认值 | enabled=false / hubUrl 非法 / token 缺失 / hostName 空白 | 返回 undefined（不启动，不猜默认） |
| TC-206-U04 退避序列 | 连续触发 N 次崩溃 | 间隔 1000/2000/4000/…/60000ms 封顶；连续失败超过 10 次后不再重启，状态 error |
| TC-206-U05 主动停止区分 | stopping=true 时进程退出 | 不触发退避重启 |
| TC-206-U06 密钥脱敏 | 日志文本含 "phk_" | `redactSecrets` 对行内 token 片段打码（长度 ≥4 替换 `***`；掩码 Authorization Bearer/Basic 头） |
| TC-206-U07 hostName 回填 | config.hostName 为空且 enabled=true | 回填 os.hostname() 并经 set 写回 |
| TC-206-U08 pi-web 密码解析（as-built 新增） | 设 `PI_WEB_PASSWORD` / `PI_DESKTOP_PIWEB_PASSWORD` | `resolvePiwebPasswordFromEnv` 按优先级返回；存在时写入 options.password |
| TC-206-U09 基址优先级 | host.piwebBaseUrl 与 env 同时存在 | host.piwebBaseUrl 优先（FR-206-006 第一优先级） |
| TC-206-U10 指纹差分 | 任一输入（hubUrl/hostName/token/server/agentDir/password）变化 | 指纹改变；hubUrl 结尾斜杠归一后不变 |
| TC-206-U11 restart 终止窗口（as-built 新增） | running 中 `restart()` 后立即推过退避窗口 | 旧进程 exit 不计失败、无幽灵拉起（FR-206-017，C1 回归） |
| TC-206-U12 spawn 抛错降级 | spawn 回调抛错 | 进入 restarting 退避重试，不崩溃插件宿主 |

> 实际单测文件：`config.test.ts`（12 用例）+ `supervisor.test.ts`（8 用例）= 20 用例，迁移后全绿。
> 上表为按 spec 归类的用例视图（部分用例合并覆盖多个 TC）。

## 2. 端到端（本机 Docker + plugin-host harness，历史已验证）

前置：`docker compose -f deploy/docker-compose.yml up -d --build`（nginx:12380）；
harness：源工程 pi-agent-hub `logs/20261211-1/e2e/harness.cjs`（require pi-desktop plugin-host dist，inprocess 模式）。

> 本次为纯迁移（无行为变更），E2E 不重跑；下表为源工程 507 阶段已验证的用例基线，供回归参照。

| 用例 | 步骤 | 预期 |
|---|---|---|
| TC-206-E01 安装与设置 | `host.install(localDir)` → `list()` | 插件出现，settings 四字段声明，permissions=[config.own, spawn.node]，mode=inprocess |
| TC-206-E02 密钥落盘 | set config 含 hubToken | `~/.pi-desktop/plugins/pi-agent-hub__pi-plugin-sync-daemon/secrets.json` 有值 0600；config.json 无 token |
| TC-206-E03 关开关 | enabled=true 等待 running → enabled=false | daemon 进程退出；hub 会话不再增长 |
| TC-206-E04 开开关 + 真数据同步 | enabled=true，hubUrl=http://127.0.0.1:12380，hostName=desktop-test，token=phk_change_me；等 45s | hub console/`/api/hub/sessions` 出现 desktop-test 的 pi 会话（来自 ~/.pi/agent/sessions） |
| TC-206-E05 配置变更重启 | running 中 set hubUrl 改端口 → 修正 | 旧 daemon 退出、新 daemon 起来，单实例，无进程堆积 |
| TC-206-E06 崩溃恢复 | `kill -9` daemon | 1s 内 restarting → running（退避生效） |
| TC-206-E07 错误状态 | hubToken 错误 token | hub.status error（401），退避继续，面板可见 detail |
| TC-206-E08 手动重启 | invoke("hub.restart") | daemon 重启，状态 running |
| TC-206-E09 优雅退出 | harness stop | 无残留 daemon 进程 |
| TC-206-E10 日志脱敏 | 全链路跑一轮后 grep 插件日志与 daemon 日志 | 无 hubToken 明文 |

## 3. 真机（Pi Desktop，⬜ 待用户环境执行）

| 用例 | 步骤 | 预期 |
|---|---|---|
| TC-206-M01 设置页 | 设置 → 中枢服务 | 四字段渲染（switch/输入框/密码框），保存生效 |
| TC-206-M02 面板 | 打开「中枢服务」面板标签 | 状态实时刷新（running/error），手动重启可用 |
| TC-206-M03 生命周期 | 退出 Pi Desktop | daemon 无残留（任务管理器确认） |
| TC-206-M04 isolated 模式 | 真机 Pi Desktop（isolated spawn） | daemon 正常拉起（fork+ELECTRON_RUN_AS_NODE 主路径） |
| TC-206-M05 迁移升级 | 旧包 `pi-agent-hub__pi-plugin-pi-desktop` 升级到本包 | 数据目录切换为 `pi-agent-hub__pi-plugin-sync-daemon`；旧设置不自动迁移，需重填（README 已注明） |