# 101-version-0.27.0 — 测试用例

> 依据 `specs/101-version-0.27.0/spec.md` D8 与 `docs/能力对照清单.md`。
> 敏感信息（API KEY / 机器凭据 / 测试 URL）只走运行时注入，**禁止写入本文件或任何入库文档**。

## 1. 基本功能四件套（每端必测）

| # | 用例 | 步骤 | 预期 |
|---|---|---|---|
| T1 | 设置 DeepSeek API KEY | 设置 → 模型 → 配置 DeepSeek provider，运行期注入 KEY | 保存成功，`/api/auth/providers` 显示 configured；会话可调用模型 |
| T2 | 创建工作区 | 在沙箱中创建测试目录并打开为工作区 | 工作区打开，文件树可见；目录选择器可浏览/新建 |
| T3 | 文本对话 | 新建会话，发送「介绍一下你自己」 | 流式返回，`stopReason=stop`，无报错 |
| T4 | 图片分析对话 | 附加一张测试图片（如自绘红圆），提问图片内容 | 图片进入会话且管线正确；模型回复符合 Provider 能力（支持视觉则识别正确，不支持则明确提示） |
| T5 | 版本徽标 | 查看关于/状态栏版本徽标与 `/api/app-update` | `web v0.27.0 · pi v1.12.0` |

## 2. 本轮重点回归（针对 v0.27.0 变更）

| # | 用例 | 关联上游/补丁 | 预期 |
|---|---|---|---|
| T6 | 会话导出（移动端重点） | 进程内导出（0.26.1 起） | 导出 HTML 成功，无 500/ENOENT/EACCES |
| T7 | 目录选择器（ark/android） | C1 手工合并（根 Tab + 键盘导航 + 权限流） | 根 Tab 渲染/切换正常；方向键/Home/End 可导航列表；Escape 关闭；错误提示可见；新建默认目录名去重；无手动路径输入 |
| T8 | 目录浏览 API 权限语义（ark/android） | C2 `isPermissionError` | 无权限根 → 403 + permission；不存在路径 → 404；hdc/adb 路径别名仍可解析 |
| T9 | 插件平台设置分区与插件面板 | plugin-platform 补丁 + fr 语言包 | 设置内插件分区可见/可保存；插件 Tab 正常；法语界面键无缺失 |
| T10 | 多语言键集一致性 | `registry.test.mjs` / `next build` | 7 语言包键集与占位符完全一致 |
| T11 | 登录/首屏（双 cookie 兼容） | #2476 `pi_web_session_http` | 桌面壳注入鉴权后首屏正常；`/api/web-auth` 探针就绪 |
| T12 | 会话搜索/侧栏/复制到项目/移动项目链接 | #2533/#2592/#2600 | 新 UI 可用，无主机壳相关回归 |
| T13 | 设置面板 Back/抽屉（移动端） | #2278 + system-back 补丁 | 系统 Back 按层关闭，不误退出应用 |
| T14 | 终端主题/键盘/流 | #2375/#2388 等 | 终端能力按端状态（desktop/Android 可用；ark unsupported） |
| T15 | Windows 路径/文件引用 | #2574/#2577 等 | Windows 沙箱工作区内文件引用/路径正常 |

## 3. 端侧环境能力抽测（依据 docs/能力对照清单.md）

| # | 能力 | 端 | 用例/预期 |
|---|---|---|---|
| C1 | 进程内 Node 宿主 + 就绪探针 | 全端 | 启动到首屏；`/api/web-auth` 探针就绪 |
| C2 | 工具链（bash/write/read/ls/find/grep） | 全端 | `uname -a`、写读文件、find/grep 语义正常 |
| C3 | 文件管理（mkdir/rename/move/delete） | 全端 | 沙箱工作区内文件树操作 |
| C4 | 沙箱工作区根 + 路径别名 | ark/android/desktop | 选择器根清单（ark 三根 / android 按实现）；路径别名规整 |
| C5 | 会话持久化/导出 | 全端 | 重启后会话仍在；导出成功 |
| C6 | 通知 | 全端 | 按各端能力（desktop 原生通知 / mobile 桥/权限）记录结果 |
| C7 | 前台服务/保活 | android | `runtime.keepAlive` + 前台服务存在 |
| C8 | Git/CLI 工具链 | 全端 | desktop 系统 git；android 真实 git/pnpm 状态；ark 按能力清单 |
| C9 | 终端/PTY | desktop/android/ark | desktop node-pty 可用；android 产品化 PTY；ark unsupported |
| C10 | 文件上传 `<input type=file>` | 全端 | 图片/文件选择上传 |
| C11 | 外链分流/弹窗/返回键 | 全端 | 系统浏览器分流；Back 分层 |
| C12 | 品牌化/版本 | 全端 | 应用名/图标/版本徽标 0.27.0；web 页面品牌化检查 |
| C13 | codemode/JIT | ark/android | 按各端固定形态记录（ark jitless 不可用；android 默认 JIT 未端到端验证） |

## 4. 测试环境矩阵

| 环境 | 方式 | 用例 |
|---|---|---|
| Windows x64 | `tests/windows-x64`（Docker Desktop + dockur Windows 11 VM + KVM） | T1–T5 + T7/T8/T9/T10/T11/T12/T15 + C1–C6/C8/C9/C10/C11/C12 |
| Linux x64 | `tests/linux-x64`（Docker noVNC + CDP） | T1–T5 + probe R1–R7 + 相关能力项 |
| OHOS arm64 | `tests/ohos-arm64`（Docker + QEMU TCG） | ark 安装/启动/首屏/徽标 + T1–T5（按容器网络/性能实际可达范围）+ T7/T8/T9/T10/T13 |
| Android arm64 | `tests/android-arm64` 需要 native arm64 宿主（Docker Desktop amd64 不可运行）；可经内部 arm64 Linux 测试宿主（见 `tests/android-arm64/README.md`）执行或登记原因 | T1–T5 + T7/T8/T13/C7 |

## 5. 通过标准

- 基本功能四件套（T1–T5）在可执行环境通过；不可执行环境登记原因与后续建议。
- 本轮重点回归 T7–T10 无失败（C1/C2/fr 键合并的正确性验证）。
- 端侧能力抽测按各端状态记录（✅/🔧/⚠️/❌/⬜），不阻断发版但需登记。
- 所有测试证据（日志/截图）落 `logs/<日期>-<轮次>/`（gitignored），敏感信息脱敏。
- 仓库内无 API KEY / 凭据 / 测试密码落盘（提交前 grep 校验）。
