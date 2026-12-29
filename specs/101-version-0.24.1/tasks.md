# 101-version-0.24.1 — 任务清单

> 依赖序执行；`[x]` 完成 · `[ ]` 进行中 · `[!]` 阻塞

## 阶段 0：规格（本目录）
- [x] S1 冲突评估与 spec.md / plan.md（上游 v0.24.0+v0.24.1 功能点 vs 四壳补丁面）
- [x] S2 tasks.md / test-cases.md
- [x] S3 提交规格工件（父仓库，`docs`/`build` 类 commit，禁 `add -A`）

## 阶段 A：补丁 rebase（四壳）
- [x] A1 pi-desktop `0001-plugin-platform.patch` → `patches/v0.24.1/`
- [x] A2 pi-desktop-hos 4 条 → `patches/v0.24.1/`
- [x] A3 pi-desktop-ark 7 条 → `patches/v0.24.1/`
- [x] A4 pi-desktop-android 7 条 → `patches/v0.24.1/`
- [x] A5 四壳 `patches/README.md` rebase 记录

## 阶段 B：清理与版本钉扎
- [x] B1 四壳清理中间/临时文件
- [x] B2 pi-desktop 版本 0.24.1 + upstream.lock.json（pi v1.11.0 / pi-web v0.24.1）
- [x] B3 pi-desktop-hos 版本 0.24.1 + versionCode + pi-dist.version
- [x] B4 pi-desktop-ark 版本 0.24.1 + versionCode
- [x] B5 pi-desktop-android 版本 0.24.1 + versionCode

## 阶段 C：构建
- [x] C1 pi-desktop Windows x64
- [x] C2 pi-desktop-hos HAP
- [x] C3 pi-desktop-ark HAP
- [x] C4 pi-desktop-android debug + release APK
- [x] C5 Linux arm64（192.168.0.119）

## 阶段 D：文档 / README / CI / tag
- [x] D1 官网双页 0.24.1 + 插件机制区块
- [x] D2 父 README + 四壳 README 0.24.1 + 插件机制区块
- [x] D3 CI workflow tag/commit 更新（desktop + android）
- [x] D4 四壳 tag v0.24.1 + 父工程指针提交

## 阶段 E：Code Review
- [x] E1 requesting-code-review 派发（BASE v0.23.0 → HEAD v0.24.1）
- [x] E2 receiving-code-review 处理（Critical/Important 必修）
- [x] E3 REVIEW_REPORT.md 归档（父工程 logs/）

## 阶段 F：测试与回归
- [x] F1 Windows x64 基本功能四件套
- [x] F2 Debian 12 x64 基本功能四件套
- [x] F3 Ubuntu arm64 基本功能四件套
- [x] F4 Android 真机四件套
- [x] F5 能力对照清单抽测

## 阶段 G：收尾
- [x] G1 TEST_REPORT.md 归档
- [x] G2 spec 状态更新为「已发布」（见 spec.md 头部）
