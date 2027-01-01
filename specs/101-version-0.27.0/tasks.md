# 101-version-0.27.0 — 任务清单

> 依赖序执行；`[x]` 完成 · `[ ]` 进行中 · `[!]` 阻塞
> 状态：规格阶段完成；待用户确认冲突处置口径。

## 阶段 0：规格（本目录）
- [x] S1 上游 v0.27.0 功能要点/冲突评估（spec.md）
- [x] S2 plan.md / tasks.md / test-cases.md 归档
- [x] S3 向用户汇报冲突并确认处置口径（待确认）

## 阶段 A：补丁 rebase（三壳）
- [ ] A1 pi-desktop `0001-plugin-platform.patch` → `patches/v0.27.0/`（补 fr 七键）
- [ ] A2 pi-desktop-ark 6 条 → `patches/v0.27.0/`（C1/C2 手工合并 + fr 键）
- [ ] A3 pi-desktop-android 6 条 → `patches/v0.27.0/`（同 ark）
- [ ] A4 三壳 `patches/README.md` rebase 记录

## 阶段 B：清理、版本钉扎
- [ ] B1 三壳清理中间/临时文件；上游工作树 pristine
- [ ] B2 pi-desktop 版本 0.27.0 + lock/upstream 锁同步
- [ ] B3 pi-desktop-ark 版本 0.27.0 + versionCode 2700 + 补丁目录引用
- [ ] B4 pi-desktop-android 版本 0.27.0 + versionCode 2700 + 补丁目录引用

## 阶段 C：构建
- [ ] C1 pi-desktop Windows x64 构建（Setup/zip + smoke）
- [ ] C2 pi-desktop-ark HAP 构建
- [ ] C3 pi-desktop-android debug + release APK 构建
- [ ] C4 构建问题根因修复

## 阶段 D：文档 / README / CI / tag
- [ ] D1 官网双页 0.27.0
- [ ] D2 父 README + 四子工程 README 0.27.0
- [ ] D3 CI workflow 上游 tag/commit 更新
- [ ] D4 四子工程提交 + tag v0.27.0 + 父工程指针提交

## 阶段 E：Code Review
- [ ] E1 requesting-code-review 派发独立 reviewer
- [ ] E2 receiving-code-review 逐条核验并修复 Critical/Important
- [ ] E3 REVIEW_REPORT.md 归档

## 阶段 F：Docker 容器测试与能力抽测
- [ ] F1 Windows x64 容器（VM）基本功能四件套 + probe
- [ ] F2 Linux x64 容器基本功能/probe
- [ ] F3 OHOS arm64 容器（QEMU）ark 冒烟/基本功能
- [ ] F4 Android 环境按可用性执行或登记原因
- [ ] F5 能力对照清单抽测记录
- [ ] F6 TEST_REPORT.md 归档
