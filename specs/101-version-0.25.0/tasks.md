# 101-version-0.25.0 — 任务清单

> 依赖序执行；`[x]` 完成 · `[ ]` 进行中 · `[!]` 阻塞

## 阶段 0：规格（本目录）
- [x] S1 冲突评估与 spec.md / plan.md（上游 v0.25.0 功能点 vs 四壳补丁面），用户确认三项口径
- [x] S2 tasks.md / test-cases.md 归档并提交

## 阶段 A：补丁 rebase（四壳）
- [x] A1 pi-desktop `0001-plugin-platform.patch` → `patches/v0.25.0/`
- [x] A2 pi-desktop-hos 4 条 → `patches/v0.25.0/`
- [x] A3 pi-desktop-ark 7 条 → `patches/v0.25.0/`
- [x] A4 pi-desktop-android 7 条 → `patches/v0.25.0/`
- [x] A5 四壳 `patches/README.md` rebase 记录

## 阶段 B：清理、版本钉扎与 fail-closed 轮换
- [x] B1 四壳清理中间/临时文件
- [x] B2 pi-desktop 版本 0.25.0 + upstream.lock.json + host.ts fail-closed
- [x] B3 pi-desktop-hos 版本 0.25.0 + versionCode 2500 + pi-dist.version + fail-closed
- [x] B4 pi-desktop-ark 版本 0.25.0 + versionCode 2500 + fail-closed
- [x] B5 pi-desktop-android 版本 0.25.0 + versionCode 2500 + fail-closed

## 阶段 C：构建
- [x] C1 pi-desktop Windows x64
- [x] C2 pi-desktop-hos HAP
- [x] C3 pi-desktop-ark HAP
- [x] C4 pi-desktop-android debug + release APK
- [ ] C5（阻塞：192.168.0.119 不可达） Linux arm64（192.168.0.119）

## 阶段 D：文档 / README / CI / tag
- [x] D1 官网双页 0.25.0 + 本工程专属插件机制区块
- [x] D2 父 README + 各子工程 README 0.25.0 + 插件机制区块
- [x] D3 CI workflow tag/commit 更新（desktop + android）
- [x] D4 四壳 tag v0.25.0 + 父工程指针提交

## 阶段 E：Code Review
- [x] E1 requesting-code-review 派发（BASE v0.24.1 → HEAD v0.25.0）
- [x] E2 receiving-code-review 处理（Critical/Important 必修）
- [x] E3 REVIEW_REPORT.md 归档

## 阶段 F：测试与回归
- [ ] F1（仅 smoke/构建，实机 UI 未跑） Windows x64 基本功能四件套
- [ ] F2（交 CI） Debian 12 x64（CI）
- [ ] F3（阻塞：arm64 主机不可达） Ubuntu arm64 基本功能四件套 + 部署包
- [x] F4 Android 真机（覆盖安装/启动/版本徽标/DeepSeek 实时文本对话通过；图片分析未在本轮 UI 复测） Android 真机四件套（CI）
- [x] F5 鸿蒙真机（HOS + Ark 在 HAD-W32 补测通过） 鸿蒙真机（CI）
- [ ] F6（受限未抽测） 能力对照清单抽测

## 阶段 G：收尾
- [x] G1 TEST_REPORT.md 归档
- [x] G2 spec 状态更新为「已发布」
