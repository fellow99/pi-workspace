# 101-version-0.26.1 — 任务清单

> 依赖序执行；`[x]` 完成 · `[ ]` 进行中 · `[!]` 阻塞
> 2026-12-28 状态：补丁/版本/CI/tag/文档/Code Review/Android 真机全部完成；其余端测试按约定暂缓。

## 阶段 0：规格（本目录）
- [x] S1 冲突评估与 spec.md / plan.md（上游 v0.26.0+v0.26.1 功能点 vs 四壳补丁面），用户确认三项口径（丢弃 session-export、机械 rebase 其余、干净补丁原样重出）
- [x] S2 tasks.md / test-cases.md 归档并提交

## 阶段 A：补丁 rebase（四壳）
- [x] A1 pi-desktop `0001-plugin-platform.patch` → `patches/v0.26.1/`
- [x] A2 pi-desktop-hos 补丁（丢弃 0002-session-export）→ `patches/v0.26.1/`
- [x] A3 pi-desktop-ark 补丁（丢弃 0004-session-export）→ `patches/v0.26.1/`
- [x] A4 pi-desktop-android 补丁（丢弃 0004-session-export）→ `patches/v0.26.1/`
- [x] A5 四壳 `patches/README.md` rebase 记录

## 阶段 B：清理、版本钉扎
- [x] B1 四壳清理中间/临时文件
- [x] B2 pi-desktop 版本 0.26.1 + upstream.lock.json
- [x] B3 pi-desktop-hos 版本 0.26.1 + versionCode 2601 + pi-dist.version
- [x] B4 pi-desktop-ark 版本 0.26.1 + versionCode 2601
- [x] B5 pi-desktop-android 版本 0.26.1 + versionCode 2601

## 阶段 C：构建
- [x] C1 pi-desktop Windows x64（CI Release ✅，Windows 本地打包态 e2e 待测）
- [x] C2 pi-desktop-hos HAP（CI ✅ 未签名 HAP 已发布）
- [x] C3 pi-desktop-ark HAP（CI ✅ 未签名 HAP 已发布）
- [x] C4 pi-desktop-android release APK（CI ✅ 已发布；本地亦构建并真机验证）
- [ ] C5 Linux arm64（192.168.0.119）— 按约定暂缓（CI 已产出 linux-arm64 资产）

## 阶段 D：文档 / README / CI / tag
- [x] D1 官网双页 0.26.1 + 本工程专属插件机制区块
- [x] D2 父 README + 各子工程 README 0.26.1 + 插件机制区块
- [x] D3 CI workflow tag/commit 更新（desktop + android）
- [x] D4 四壳 tag v0.26.1 + 父工程指针提交

## 阶段 E：Code Review
- [x] E1 requesting-code-review 派发 派发（BASE v0.25.0 → HEAD v0.26.1）
- [x] E2 receiving-code-review（Critical C1 + Important I1/I2/I4 已修复并重打 tag） 处理（Critical/Important 必修）
- [x] E3 REVIEW_REPORT.md 归档（logs/20261228-1/）

## 阶段 F：测试与回归
- [ ] F1 Windows x64 基本功能四件套 — 暂缓
- [ ] F2 Debian 12 x64 — 暂缓（192.168.0.137）
- [ ] F3 Ubuntu arm64 — 暂缓（192.168.0.119）基本功能四件套 + 部署包
- [x] F4 Android 真机四件套（T1–T7/T11–T13/T17 通过，MIX Android 8.0.0）
- [x] F5 鸿蒙真机（HOS + Ark）— 文本对话/导出/工具链/徽标/Back 通过；T4 图片分析与 T8 未复测（HOS + Ark）
- [ ] F6 能力对照清单抽测 — 部分完成（安卓真机；其余端随 F1–F5 暂缓）

## 阶段 G：收尾
- [x] G1 TEST_REPORT.md 归档（logs/20261228-1/）
- [x] G2 spec 状态更新为「已发布（Android 真机验证通过；其余端测试暂缓）」