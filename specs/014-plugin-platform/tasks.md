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

## T3 四端接线

- [x] T3-1 desktop：`src/main/plugin-host-service.ts` + `index.ts` 启停 + `package.json` 依赖
- [x] T3-2 hos：`src-main/` 同构接线
- [x] T3-3 ark：node 引导脚本启动宿主 + ArkTS native bridge 回调
- [x] T3-4 android：node 引导脚本启动宿主 + Kotlin native bridge 回调

## T4 示例插件

- [x] T4-1 `packages/plugin-host/examples/hello-plugin/`：node + ui + settings 三合一

## T5 介绍文档

- [x] T5-1 `README.md` / `README_zh.md`
- [x] T5-2 `pi-desktop-website/index.html` / `index_zh.html`

## T6 各工程规格

- [x] T6-1 父工程 `specs/014-plugin-platform/`
- [x] T6-2 pi-desktop / hos / ark / android 的 `specs/014-plugin-platform/`

## T7 验证

- [x] T7-1 单测全绿
- [x] T7-2 desktop `tsc --noEmit` + `prepare-next`（补丁往返 + next build）+ pi-web pristine
- [x] T7-3 isolated/inprocess 等价性脚本验证
- [ ] T7-4 移动三端构建（需重装载荷 + DevEco/AS 环境，本轮未跑）
- [x] T7-5 功能测试（Windows x64 本机）：80/80 通过（`pi-desktop/logs/20261210-1/{TEST_CHECKLIST,TEST_REPORT}.md` + `harness.mjs` + 截图）；隔离方式为临时配置根 + 随机端口，未干扰运行中的 pi-desktop
- [ ] T7-6 打包态与 Electron `utilityProcess` 真分支（需独立机器/非本会话）
