# 101-version-0.23.0 — 实施计划

## 1. 前置：上游变更分析

### pi-web v0.23.0 变更范围
- commit 范围 `v0.22.2..v0.23.0`，50+ commits
- 关键新增：desktop/mac 打包、onboarding 一键启动、sidebar 状态保持、push 通知、model providers 默认
- 关键替换：`homedir()` → `runtimeHome()`（directory-browser.ts + cwd/validate/route.ts）

### pi v1.10.0
- 已固化，无变化（package.json 版本不变）

## 2. 各壳 patch 重建策略

### 2.1 pi-desktop（1 patch）
- patch `0001-plugin-platform.patch`：基于 v0.23.0 重新生成
- 冲突文件：`AppShell.tsx`、`SettingsPanel.tsx`、`TabBar.tsx`、`settings-navigation.ts`、`i18n/*.ts`
- 合并策略：保留我们的 plugin 逻辑，叠加 v0.23.0 的新代码

### 2.2 pi-desktop-hos（3 patches）
- `0000-plugin-platform.patch`：同 desktop
- `0001-workspace-picker-roots.patch`：**冲突** — `directory-browser.ts` 的 `getBrowseStartDirectory` 需合并 `runtimeHome()` fallback
- `0002-session-export-in-process-fallback.patch`：无冲突
- `0003-system-back.patch`：`AppShell.tsx` 间接冲突，可合并

### 2.3 pi-desktop-ark（7 patches）
- `0000-plugin-platform.patch`：同 desktop
- `0001-terminal-capability-unsupported.patch`：无冲突
- `0002-cwd-sandbox-root-from-hos-roots.patch`：**冲突** — `directory-browser.ts` 同 hos
- `0003-cwd-hdc-path-alias-normalize.patch`：**冲突** — `app/api/cwd/validate/route.ts` 需合并 `runtimeHome()`
- `0004-session-export-runtime-identity-guard.patch`：无冲突
- `0005-directory-picker.patch`：**冲突** — `directory-browser.ts` 同 hos
- `0008-system-back.patch`：`AppShell.tsx` 间接冲突，可合并

### 2.4 pi-desktop-android（7 patches）
- 同 ark 结构，冲突文件相同

## 3. 执行顺序

```
Phase A: 上游检出与准备
  A1. pi-web checkout v0.23.0，各壳 worktree 基于 v0.23.0 重建 patch 目录
  A2. 清理各壳中间文件/临时文件

Phase B: Patch 重建与合并
  B1. pi-desktop patch 重建
  B2. pi-desktop-hos patch 重建（含 directory-browser.ts 合并）
  B3. pi-desktop-ark patch 重建（含 directory-browser.ts + validate/route.ts 合并）
  B4. pi-desktop-android patch 重建（同 ark）

Phase C: 构建
  C1. pi-desktop npm ci + prepare-next + build
  C2. pi-desktop-hos 构建 HAP
  C3. pi-desktop-ark 构建 HAP
  C4. pi-desktop-android 构建 APK

Phase D: 官网
  D1. pi-desktop-website 版本号/描述更新
  D2. 插件机制区块（doc 014 落页）
  D3. 提交 + tag

Phase E: README + CI
  E1. 父 README + 四壳 README 版本更新
  E2. CI workflow tag/commit 更新

Phase F: Tag
  F1. 各壳打 tag v0.23.0 并 push

Phase G: Linux arm64 打包
  G1. SSH 192.168.0.119，clone/同步 pi-workspace
  G2. pi-desktop Linux arm64 构建
  G3. 部署冒烟测试

Phase H: Windows 本机测试
  H1. 设置 DeepSeek KEY
  H2. 创建沙箱工作区
  H3. 文本对话 + 图片分析
```

## 4. 冲突合并方案

### 4.1 `lib/directory-browser.ts` — `getBrowseStartDirectory()`

**v0.22.2 原始：**
```ts
export function getBrowseStartDirectory(directory?: string): string {
  return directory || homedir();
}
```

**我们的 hos patch（当前）：**
```ts
export function getBrowseStartDirectory(directory?: string): string {
  if (directory) return directory;
  return getWorkspaceRoots().find((root) => root.id === "sandbox")?.path || homedir();
}
```

**v0.23.0 上游：**
```ts
export function getBrowseStartDirectory(directory?: string): string {
  return directory || runtimeHome();
}
```

**合并方案：**
```ts
export function getBrowseStartDirectory(directory?: string): string {
  if (directory) return directory;
  return getWorkspaceRoots().find((root) => root.id === "sandbox")?.path || runtimeHome();
}
```

### 4.2 `app/api/cwd/validate/route.ts` — `normalizeCwd()`

**v0.23.0 上游：**
```ts
function normalizeCwd(cwd: string): string {
  if (cwd === "~") return runtimeHome();
  if (isHomeRelative(cwd)) return resolve(runtimeHome(), cwd.slice(2));
  return isAbsolute(cwd) ? cwd : resolve(cwd);
}
```

**我们的 ark/android patch：** 在此文件中可能修改了路径规范化逻辑（如 hdc/adb path alias normalize）。

**合并方案：** 保留我们的 path alias normalize 逻辑，但 `homedir()` 全部替换为 `runtimeHome()`。

## 5. 风险与缓解

| 风险 | 概率 | 缓解 |
|---|---|---|
| patch apply 冲突 | 中 | 重新从 v0.23.0 生成 patch，而非在旧 patch 上打补丁 |
| i18n new-file 模式丢失 v0.23.0 新 key | 中 | 从 v0.23.0 的 i18n 文件复制 + 追加我们的 plugin key |
| build 内存回归（webpack） | 低 | 沿用上轮 CI 产出正式产物策略 |
| Linux arm64 环境不同步 | 中 | ssh 同步后先 `git submodule update` |
