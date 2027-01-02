# 014 插件机制 —— 任务清单（tasks）

> 规格：[`spec.md`](./spec.md) · 方案：[`plan.md`](./plan.md)

## T1 契约与宿主包（pi-desktop/packages/plugin-host）

- [x] T1-1 包骨架：`package.json`（exports ./manifest ./ui）、`tsconfig.json`
- [x] T1-2 `src/manifest.ts`：`PiDesktop` schema 解析与校验（contract/slots/fields/permissions/runtime）
- [x] T1-3 `src/paths.ts`：四端配置根解析（可注入 env 覆盖，便于测试）
- [x] T1-4 `src/config-store.ts`：`config.json` / `secrets.json` 原子写 + 类型校验 + 掩码 + 512 KiB 上限 + 串行队列
- [x] T1-5 `src/registry.ts`：`plugins.json` 读写（enabled/runtime/purge）
- [x] T1-6 `src/installer.ts`：npm/git/local 三种源安装 + manifest 校验 + 卸载（含 purge）
- [x] T1-7 `src/gateway.ts`：进程内直调 + isolated（utilityProcess/fork + JSON-RPC）+ 权限白名单
- [x] T1-8 `src/host.ts`：生命周期、invoke 路由、事件总线、日志、退出清理
- [x] T1-9 `src/index.ts` + `src/ui.ts` 导出面
- [x] T1-10 单元测试 `test/*.test.mjs`（manifest/config/registry/gateway 协议/权限过滤）

## T2 pi-web 补丁 P014-1

- [x] T2-1 `lib/plugin-registry.ts`：清单缓存 + 面板/设置注册表
- [x] T2-2 `app/api/plugins/route.ts`、`app/api/plugins/[id]/invoke/route.ts`、`.../ui/route.ts`、`.../config/route.ts`、`app/api/plugins/events/route.ts`
- [x] T2-3 `components/PluginTab.tsx`：沙箱 iframe + postMessage 桥（复用 WebCardFrame 机制）
- [x] T2-4 `components/PluginSettingsSection.tsx`：声明式字段 → `SettingsUi` 组件
- [x] T2-5 `components/AppShell.tsx`：`panelTabs` 增加 `kind:"plugin"` 来源
- [x] T2-6 `lib/settings-navigation.ts` + `components/SettingsPanel.tsx`：分区注册表化
- [x] T2-7 `lib/i18n/messages/{en,zh-CN,zh-TW,ko}.ts`：`plugins.*` 键
- [x] T2-8 生成补丁到 `patches/v0.21.0/0001-plugin-platform.patch` 并登记 `P014-1`

## T3 三端接线

- [x] T3-1 desktop：`src/main/plugin-host-service.ts` + `index.ts` 启停 + `package.json` 依赖
- [x] T3-3 ark：node 引导脚本启动宿主 + ArkTS native bridge 回调
- [x] T3-4 android：node 引导脚本启动宿主 + Kotlin native bridge 回调

## T4 示例插件

- [x] T4-1 `packages/plugin-host/examples/hello-plugin/`：node + ui + settings 三合一

## T5 介绍文档

- [x] T5-1 `README.md` / `README_zh.md`
- [x] T5-2 `pi-desktop-website/index.html` / `index_zh.html`

## T6 各工程规格

- [x] T6-1 父工程 `specs/014-plugin-platform/`
- [x] T6-2 pi-desktop / ark / android 的 `specs/014-plugin-platform/`

## T7 验证

- [x] T7-1 单测全绿
- [x] T7-2 desktop `tsc --noEmit` + `prepare-next`（补丁往返 + next build）+ pi-web pristine
- [x] T7-3 isolated/inprocess 等价性脚本验证
- [ ] T7-4 移动三端构建（需重装载荷 + DevEco/AS 环境，本轮未跑）
- [x] T7-5 功能测试（Windows x64 本机）：80/80 通过（`pi-desktop/logs/20261210-1/{TEST_CHECKLIST,TEST_REPORT}.md` + `harness.mjs` + 截图）；隔离方式为临时配置根 + 随机端口，未干扰运行中的 pi-desktop
- [ ] T7-6 打包态与 Electron `utilityProcess` 真分支（需独立机器/非本会话）

## T8 反向需求增补（20261211-plugin-platform-需求：piwebBaseUrl + spawn.node）

- [x] T8-1 `PluginHostAPI.piwebBaseUrl`：inprocess 随 host 对象；isolated 经 `GatewayWorkerBoot` 握手注入；契约类型 + 双模式等价断言（TC-I001/003 增补）
- [x] T8-2 `host.spawn.node`：契约类型（`PluginSpawnApi`/`PluginSpawnedProcess`）、新权限 `spawn.node`、inprocess 与 isolated 双侧接线、宿主跟踪 + 停用 kill（TC-016/016b/017/018）
- [x] T8-3 desktop 接线：utilityProcess wrapper 执行器（生成式脚本、退出即删）；ark/android 不注入 → `capability_unavailable`
- [x] T8-4 R2 真机 spike：Electron 43.7.9 验证 `ELECTRON_RUN_AS_NODE` 退路 → 结论「不可用（Electron 28 起移除）」写入 `docs/014-插件机制.md` §5.3.1 与 plugin-host README §4
- [x] T8-5 文档回写：`docs/014-插件机制.md`（宿主 API 示例按 as-built 校正 + 新增 §5.3.1）、plugin-host README、spec §2/§4/§8

## T9 第二轮更新（2027-01-02：插件维护界面整合 / 面板重开入口 / Windows npm 安装修复）

- [x] T9-1 父工程 `specs/014-plugin-platform/{spec,plan,tasks,test-cases}.md` 更新（FR-014-046/047/048/049/065）
- [x] T9-2 `docs/014-插件机制.md` 与 `pi-desktop/patches/README.md` 登记本轮变更
- [x] T9-3 三端 `specs/014-plugin-platform/spec.md` 更新
- [x] T9-4 `pi-desktop/packages/plugin-host/src/installer.ts`：Windows `npm.cmd` 执行修复 + 单测
- [x] T9-5 P014-1 补丁：`lib/plugin-registry.ts` 增加 `reopenPluginPanelTab` / 可重开清单
- [x] T9-6 P014-1 补丁：新增 `components/PluginPanelsMenu.tsx` 并在 `AppShell.tsx` 右侧面板标签栏接入「插件」重开菜单
- [x] T9-7 P014-1 补丁：`PluginsConfig.tsx` 混合平台插件（「平台」保存目标/列表分组/详情/启停/删除/引导文案）并刷新插件注册表
- [x] T9-8 P014-1 补丁：i18n 七语言（en/zh-CN/zh-TW/ko/ru/ar/fr）新增键
- [x] T9-9 重新生成 P014-1 补丁并同步到 ark / android 工程副本（三份一致）
- [x] T9-10 plugin-host：`npm run build` + `npm test` 全绿
- [x] T9-11 pi-desktop：`npm run typecheck` + `prepare-next`（补丁往返 + next build）+ `patches.mjs status` 为无补丁
- [x] T9-12 pi-web：相关 node:test / `tsc --noEmit` 通过；`../pi-web` pristine
- [x] T9-13 ark / android：补丁 apply/reverse 校验通过；可执行检查（`node --check` / 脚本语法/可用构建入口）
- [x] T9-14 Windows x64 Docker 容器功能测试（`tests/windows-x64`）：平台插件维护界面 + 面板重开 + Windows npm 源安装
- [x] T9-15 Code Review（`requesting-code-review` → `receiving-code-review`）并回写 `REVIEW_REPORT.md`
- [x] T9-16 各仓库 Conventional Commits 提交（父工程只暂存本会话文件；子模块各自提交）
