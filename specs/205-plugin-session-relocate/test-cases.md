# 205 插件：工作目录迁移及会话迁移 测试用例（test-cases）

> 验证方式：`node --test`（插件包内）+ 插件宿主集成 + Windows x64 环境验证。
> 凭据（DeepSeek API Key / pi-web password）仅运行时注入，不写入任何仓库文件或日志。

## A. 单元测试（`plugins/pi-plugin-session-relocate/test/`）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-U001 | `sessionDirForCwd`（Windows 盘符 / Unix 路径 / 大小写） | 与 pi `getDefaultSessionDirPath` 规则一致（`--C--foo--` / `--home-a--`） |
| TC-U002 | `samePath` / `isWithinRoot`（Windows 大小写、分隔符、嵌套/越出） | 正确判定；`..` 越出不算包含 |
| TC-U003 | 项目 cwd 映射 | 根→target；子目录→相对路径；越出→null |
| TC-U004 | JSONL 改 header cwd（无 note） | 首行只改 `cwd`，其余行逐字节不变（含 CRLF/末行无换行） |
| TC-U005 | 追加隐藏说明 | 末尾多 `custom_message`：`customType=pi-web:project-relocated`、`display:false`、`parentId`=原 leaf、id 不重复、ISO 时间 |
| TC-U006 | 无 note 不追加 | 输出仅 header 变化，entry 数不变 |
| TC-U007 | 父引用改写 | `header.parentSession` 与 `customType=pi-web:subagent` `data.parentSessionPath` 命中旧路径时改新路径；其他 entry 逐字节不变 |
| TC-U008 | 原子写/权限/符号链接 | 保留源文件权限；无残留 `.tmp`；目标存在按幂等规则处理 |
| TC-U009 | 预演只读 | 不调用 shutdown/写盘/改缓存；返回 plan 结构完整 |
| TC-U010 | cwd 校验 | 非绝对/不存在/非目录 → `cwd-invalid`；target 与源根重叠 → `target-overlap` |
| TC-U011 | 单会话预演 | ready/noop/blocked、defaultSelected；选择子会话 → `family-member`；不存在 → `not_found` |
| TC-U012 | 项目批量预演 | family 根集合、相对子目录映射、`outside-project`（worktree 类）、`target-missing` |
| TC-U013 | family 收集 | 根 + 多层 subagent/side 全部成员；成员目标 cwd 统一取根新 cwd |
| TC-U014 | blockers | `running`/`unsaved`/`source-missing`/`target-conflict`/`referencing-running`/全 noop→`noop` |
| TC-U015 | 外部引用运行 | 仅对应 family 加 `referencing-running`，其他 family 可 ready |
| TC-U016 | 执行成功（单会话） | 源文件移除、目标文件写入、header cwd 更新、id 不变、历史保留、结果 moved/updatedReferences |
| TC-U017 | family 随迁 | 根+子成员文件全部移动；hidden note 写每个文件 |
| TC-U018 | 外部引用更新 | fork `parentSession` 与 subagent metadata `parentSessionPath` 指向新路径 |
| TC-U019 | 空闲 wrapper 关闭顺序 | 子成员先关闭、根其后、外部引用最后；运行中 wrapper 不关闭并拒绝 |
| TC-U020 | 运行中/启动中 | 预演 blocked；执行前出现运行 → `plan-changed`，不写任何文件 |
| TC-U021 | plan-changed（状态变化） | 选中 family 消失/变 blocked → `plan-changed` 带最新 plan |
| TC-U022 | 目标冲突 / 幂等半成品 | 目标已有不同内容 → 预演 blocked/执行拒绝；内容一致视为已完成并删旧源 |
| TC-U023 | 全 noop 选中 | 不写盘、不转移项目状态、返回现有行 |
| TC-U024 | 缓存与允许根 | 更新路径缓存/清 manager 缓存/递增 generation/清项目缓存；对目标 cwd 调 validate |
| TC-U025 | 项目 UI 状态转移 | 旧项目搬空后：目标无设置时继承置顶/名称/顺序；目标已有设置优先保留；未搬空不转移；from===to 跳过 |
| TC-U026 | 部分失败 | 写盘阶段某项失败：已完成项保留、返回错误/部分结果状态，可重试 |
| TC-U027 | 引用文件写失败 | 记 warning，不阻断已迁移会话返回 |
| TC-U028 | runtime bridge 缺失 | 执行前返回 `runtime-unavailable`，不写盘 |
| TC-U029 | closing wrapper 等待 | `isAlive()===false` 但仍在 shutdown 的 wrapper 被等待完成后再读/写文件；shutdown 期间追加的 entry 进入迁移后目标 |
| TC-U030 | 编码目录碰撞原地改写 | 不同 cwd 编码到同一 session 目录时原地原子改写 header cwd 并报告成功（不跳过写盘） |
| TC-U031 | 关闭后重检 / 并发串行 | 关闭后出现运行态或 start/live wrapper → `plan-changed` 不写盘；并发 execute 串行、只产生一份文件/一条说明 |
| TC-U032 | 源权限保留 | 迁移到新路径后保留源文件权限（POSIX 断言 0600） |
| TC-U033 | 半成品重试按 includeNote 修正 | 无说明半成品 + includeNote=true 重试会补写说明；带说明半成品 + includeNote=false 会重写为无说明 |
| TC-U034 | 目标项目顺序保留 | 目标项目已在 projectOrder 时，UI state 转移不移动其原有位置 |

## B. 插件宿主集成（`test/plugin-host.integration.test.mjs`）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-I001 | manifest 校验 | `resolveManifest` 接受 `PiDesktop`；contract/slots/runtime 合法 |
| TC-I002 | 本地安装 + 启动 | `host.install("file:<plugin>")` 成功；`host.list()` 含 `pi-agent-hub__pi-plugin-session-relocate`（由新包名派生）、enabled/running |
| TC-I003 | invoke `catalogue`/`preview`/`relocate` | 走宿主网关返回预期结构（桩 HTTP + 临时 session 文件） |
| TC-I004 | `pickDirectory` | 调用注入的 native.showOpenDialog；返回 path/cancel |
| TC-I005 | UI 模块读取 | `host.readUiModule("pi-agent-hub__pi-plugin-session-relocate")` 返回 `dist/ui.js` 源码且 <2 MiB |
| TC-I006 | 禁用/卸载 | 热生效；invoke 报 not found/not running |

## C. UI 面板（`test/ui-module.test.mjs` + 真实浏览器/Windows x64）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-UI001 | 模块加载 | `ui.js` 语法合法，default export 为函数；无外部 import |
| TC-UI002 | 首次挂载 | 调用 `catalogue` 并渲染模式切换/源列表/目标输入/预览按钮；主题变量使用 |
| TC-UI003 | 预演渲染 | 显示 family 旧/新 cwd、阻塞原因、成员数；blocked 不可勾选；全选只选 ready |
| TC-UI004 | 说明 checkbox | 默认不勾选；确认提交 includeNote=false；勾选后 true |
| TC-UI005 | 错误/plan-changed | 显示错误文案并刷新 plan；busy 时禁用取消之外的确认 |
| TC-UI006 | 成功结果 | 显示迁移数/warnings/刷新提示；重新加载 catalogue |
| TC-UI007 | locale | en / zh-CN / zh-TW / ko 关键文案切换 |

## C2. 打包与发布（2026-12-31 增补）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-B001 | `npm run build` | 生成 `dist/index.js`、`dist/ui.js`、`dist/src/*.js`；manifest `./dist/index.js` / `./dist/ui.js` 存在 |
| TC-B002 | `npm test`（pretest 自动 build） | 41/41 通过；宿主集成按 `pi-agent-hub__pi-plugin-session-relocate` id 安装/启动/invoke |
| TC-B003 | `npm pack --dry-run` | `files:["dist"]` 仅含 dist + README + package.json；体积/文件数正常 |
| TC-B004 | registry 检查 | `npm config get registry` = `https://registry.npmjs.org/` |
| TC-B005 | `npm publish --access public` | 成功返回 0.1.0 tarball；当前需 2FA OTP（EOTP，待用户操作；状态见 release.md） |

## D. Windows x64 环境验证（按 `D:\knowledge-base\pi-workspace\构建测试环境.md`）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-W001 | 插件安装/启用 | 在 Windows x64 Pi Desktop 中安装（本地目录）并启用，面板标签出现 |
| TC-W002 | 真实会话迁移（单会话） | 用 DeepSeek（模型 `deepseek-flash`）创建会话 → 面板迁移 → 新目录/文件/id/历史正确，侧栏刷新到目标项目，新目录能继续对话 |
| TC-W003 | 真实项目批量迁移 | 多会话项目迁移 → 预演/执行/notes/项目状态转移/侧栏分组正确 |
| TC-W004 | 运行中阻止 | 会话运行中预演 blocked/执行拒绝 |
| TC-W005 | 敏感信息 | 日志/截图/文档不含 API Key、password、测试凭据 |
