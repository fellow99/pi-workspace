# 101-version-0.26.1 — 任务清单

> 依赖序执行；`[x]` 完成 · `[ ]` 进行中 · `[!]` 阻塞

## 阶段 0：规格（本目录）
- [x] S1 冲突评估与 spec.md / plan.md（上游 v0.26.0+v0.26.1 功能点 vs 四壳补丁面），用户确认三项口径（丢弃 session-export、机械 rebase 其余、干净补丁原样重出）
- [ ] S2 tasks.md / test-cases.md 归档并提交

## 阶段 A：补丁 rebase（四壳）
- [ ] A1 pi-desktop `0001-plugin-platform.patch` → `patches/v0.26.1/`
- [ ] A2 pi-desktop-hos 补丁（丢弃 0002-session-export）→ `patches/v0.26.1/`
- [ ] A3 pi-desktop-ark 补丁（丢弃 0004-session-export）→ `patches/v0.26.1/`
- [ ] A4 pi-desktop-android 补丁（丢弃 0004-session-export）→ `patches/v0.26.1/`
- [ ] A5 四壳 `patches/README.md` rebase 记录

## 阶段 B：清理、版本钉扎
- [ ] B1 四壳清理中间/临时文件
- [ ] B2 pi-desktop 版本 0.26.1 + upstream.lock.json
- [ ] B3 pi-desktop-hos 版本 0.26.1 + versionCode 2601 + pi-dist.version
- [ ] B4 pi-desktop-ark 版本 0.26.1 + versionCode 2601
- [ ] B5 pi-desktop-android 版本 0.26.1 + versionCode 2601

## 阶段 C：构建
- [ ] C1 pi-desktop Windows x64
- [ ] C2 pi-desktop-hos HAP
- [ ] C3 pi-desktop-ark HAP
- [ ] C4 pi-desktop-android debug + release APK
- [ ] C5 Linux arm64（192.168.0.119）

## 阶段 D：文档 / README / CI / tag
- [ ] D1 官网双页 0.26.1 + 本工程专属插件机制区块
- [ ] D2 父 README + 各子工程 README 0.26.1 + 插件机制区块
- [ ] D3 CI workflow tag/commit 更新（desktop + android）
- [ ] D4 四壳 tag v0.26.1 + 父工程指针提交

## 阶段 E：Code Review
- [ ] E1 requesting-code-review 派发（BASE v0.25.0 → HEAD v0.26.1）
- [ ] E2 receiving-code-review 处理（Critical/Important 必修）
- [ ] E3 REVIEW_REPORT.md 归档

## 阶段 F：测试与回归
- [ ] F1 Windows x64 基本功能四件套
- [ ] F2 Debian 12 x64（192.168.0.137）
- [ ] F3 Ubuntu arm64（192.168.0.119）基本功能四件套 + 部署包
- [ ] F4 Android 真机四件套
- [ ] F5 鸿蒙真机（HOS + Ark）
- [ ] F6 能力对照清单抽测

## 阶段 G：收尾
- [ ] G1 TEST_REPORT.md 归档
- [ ] G2 spec 状态更新为「已发布」