# 205 插件：工作目录迁移及会话迁移 任务清单（tasks）

> 规格：[`./spec.md`](./spec.md) · 方案：[`./plan.md`](./plan.md) · 设计：[`./design.md`](./design.md)

## T1 插件骨架与契约

- [x] T1-1 `plugins/pi-plugin-session-relocate/package.json`：`PiDesktop` manifest（contract 1 / node / ui / slots:["panel"] / runtime:"inprocess" / permissions）+ scripts
- [x] T1-2 `src/errors.js`、`src/paths.js`：RelocateError、路径比较/会话目录编码/projectIdentityKey/范围判断
- [x] T1-3 `src/session-file.js`：header 解析改写、隐藏说明、父引用改写、原子写
- [x] T1-4 `src/runtime-bridge.js`：in-process 全局桥（wrapper 关闭/缓存失效/agentDir）
- [x] T1-5 `src/piweb-client.js`：Basic 认证 HTTP 客户端（sessions/validate/ui-state/UI state 转移）
- [x] T1-6 `src/relocate-engine.js`：catalogue/preview/execute（blocker/family/引用/缓存/UI state）
- [x] T1-7 `index.js`：注册 `ui:catalogue`/`ui:pickDirectory`/`ui:preview`/`ui:relocate` 与结构化错误
- [x] T1-8 `ui.js`：自包含面板 UI（模式切换/目录选择/预演清单/勾选/说明/结果/多语言/主题）

## T2 测试

- [x] T2-1 `test/paths-and-files.test.mjs`：路径规则 + JSONL 改写（字节保持/note/refs/权限/幂等）
- [x] T2-2 `test/relocate-engine.test.mjs`：预演/执行/blocker/family/引用/plan-changed/UI state/部分失败
- [x] T2-3 `test/runtime-bridge.test.mjs`：wrapper 关闭顺序、缓存失效、缺失降级
- [x] T2-4 `test/plugin-host.integration.test.mjs`：用插件宿主安装本地插件并 invoke 全链路（临时配置根）
- [x] T2-5 `test/ui-module.test.mjs`：UI 模块语法/导出/基本挂载（DOM 桩）

## T3 文档

- [x] T3-1 `plugins/pi-plugin-session-relocate/README.md`：安装、权限、运行基线、与 PR 差异、限制
- [x] T3-2 父工程 `specs/205-plugin-session-relocate/`（design/spec/plan/tasks/test-cases）
- [x] T3-3 阶段日志：`DEV_CHECKLIST.md` / `REVIEW_REPORT.md` / `TEST_REPORT.md`

## T4 验证与交付

- [x] T4-1 单元测试全绿（`npm test` in plugin）
- [x] T4-2 插件宿主集成测试全绿
- [x] T4-3 Code Review（requesting-code-review 派发 → receiving-code-review 处理）
- [x] T4-4 Windows x64 环境验证（按构建测试环境文档；凭据仅运行时）
- [x] T4-5 提交（Conventional Commits；只暂存本会话文件；子模块 pristine）

## T5 npm 打包与发布（@pi-agent-hub/pi-plugin-session-relocate@0.1.0）

- [x] T5-1 包名改为 `@pi-agent-hub/pi-plugin-session-relocate`，版本 `0.1.0`，移除 `private`，加 `publishConfig.access: "public"` / `files:["dist"]` / `main: "./dist/index.js"`
- [x] T5-2 `scripts/build.mjs` 构建 `dist/{index.js,ui.js,src/*.js}` 并校验 manifest 指向 dist；`dist/` gitignore；`prepack`/`pretest` 自动 build
- [x] T5-3 宿主集成测试按新包名派生插件 id `pi-agent-hub__pi-plugin-session-relocate`；`npm run build/check/test`（41/41）通过；`npm pack --dry-run` 校验 10 files
- [x] T5-4 registry 切换核实 `https://registry.npmjs.org/`；发布记录写入 [`release.md`](../205-plugin-session-relocate/release.md)
- [ ] T5-5 `npm publish --access public --registry https://registry.npmjs.org/`（**阻塞中**：registry 仅公开 `0.0.0-stage` 占位包；`0.1.0` 处于 npm staged 状态未公开；重发返回 `E409 Cannot publish over previously staged version "0.1.0"`）
- [ ] T5-6 待用户在 npmjs.com 批准 staged 发布（或告知 staged 操作方式/提供 OTP 后重发）→ `npm view ...@0.1.0 version dist.tarball` 校验 `latest=0.1.0` → 回写 `release.md` / README / spec 状态
