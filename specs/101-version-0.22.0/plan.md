# 101 — 版本更新：0.22.0（version）跨工程技术方案

> **Module:** 101-version-0.22.0 ｜ **Status:** In-progress ｜ **Last Updated:** 2026-12-10
> **对应规格:** [`spec.md`](./spec.md) ｜ **任务清单:** [`tasks.md`](./tasks.md) ｜ **用例:** [`test-cases.md`](./test-cases.md)
> **日志目录:** 父工程 `logs/20261210-1/`（不入库）

---

## 1. 执行顺序

1. **环境评估**：`pi` @ `Branch_v1.9.0` / `v1.9.0`（`1a6ac0bd`）、`pi-web` @ `Branch_v0.22.0` / `v0.22.0`（`50ce24a3`）已由用户固化；
   五子工程均在 v0.21.0 线、各自分支（本轮**不改分支**）；本机 Node 24.7.0（`engines.node >= 22.19.0` 满足）。
2. **冲突评估**：GitHub Release v0.22.0 中文/英文正文（已取回）+ `git diff v0.21.0 v0.22.0`（181 文件）
   + pi v1.9.0 Release 说明（无 Breaking Changes 一节）；19 条补丁在 detached worktree 上累加 dry-run。
3. **向用户汇报**：结论「 ark/android 4 条补丁机械漂移需 rebase，其余零功能冲突」；用户已确认（全自动执行）。
4. **补丁重生成** → 四个 `patches/v0.22.0/`（UTF-8 / LF），逐端 `apply --check` + apply→reverse 还原验证。
5. **逐工程**：清理 → 版本号 0.22.0 / 2200 → 上游 tag 常量 → 构建 → 冒烟/断言。
6. **官网 + README + CI** 更新。
7. **Code Review**（`requesting-code-review` → `receiving-code-review`）→ 修复 → 复评。
8. **测试**：构建期断言 + 打包态/真机验证 + `docs/能力对照清单.md` 端侧能力项 + **Linux arm64 打包实测**（192.168.0.119）。
9. **打 tag `v0.22.0`**（五子工程 + 父工程）；**不推送**（推送留给人工）。

## 2. 冲突评估（dry-run 实测）

方法：`git -C pi-web worktree add --detach .tmp/wt-022 v0.22.0`，在 worktree 内按文件名排序逐条
`git apply --check` → `git apply` 累加；四端各自 `git checkout .` + `git clean -fd` 重置后独立测。

### 2.1 实测结果：19 条补丁中 **15 通过 / 4 冲突**（均为上下文漂移）

| 工程 | 补丁 | 结果 |
|---|---|---|
| pi-desktop | `0001-plugin-platform` | OK（整目录字节级沿用） |
| pi-desktop-hos | `0000` / `0001` / `0002` / `0003` | OK ×4（旧补丁可干净应用；交付按新基线重生成——AppShell/i18n 行号顺移，语义逐字不变，其中 `0002` 字节级复制） |
| pi-desktop-ark | `0000` / `0001` / `0002` / `0004` / `0008` | OK |
| pi-desktop-ark | `0003-cwd-hdc-path-alias-normalize` | **FAIL**（`lib/directory-browser.ts`、`app/api/cwd/validate/route.ts`） |
| pi-desktop-ark | `0005-directory-picker` | **FAIL**（同上两文件） |
| pi-desktop-android | `0000` / `0001` / `0002` / `0004` / `0008` | OK |
| pi-desktop-android | `0003-cwd-adb-path-alias-normalize` | 同 ark **FAIL** |
| pi-desktop-android | `0005-directory-picker` | 同 ark **FAIL** |

### 2.2 我方补丁触及 与 上游本轮改动 的交集（4 文件）与零改动清单

| 交集文件 | 上游改动（v0.21.0→v0.22.0） | 处置 |
|---|---|---|
| `lib/directory-browser.ts` | +7/−2：`normalizeDirectory` 改走新导出的 `isHomeRelative()`（`~/` 与 win32 `~\`） | 我方 `0003`/`0005` hunk rebase —— **采纳 `isHomeRelative`**，在其上重放我方语义 |
| `app/api/cwd/validate/route.ts` | +3/−1：`normalizeCwd` 导入并改用 `isHomeRelative` | 同上（我方路径别名归一化须保留上游 missing-cwd 语义） |
| `components/AppShell.tsx` | +32/−8（本轮小改） | 我方 `system-back` hunk 上下文完整 → 直接沿用 |
| `lib/i18n/messages/{en,zh-CN,zh-TW,ko}.ts` | 各 +37~43 行（新键） | 0.21.0 已补 `ko.ts`；本轮与补丁键无重叠 → 字节级沿用 |

上游本轮**零改动**的我方补丁触及文件（逐条 `git diff --numstat v0.21.0 v0.22.0 -- <file>` 验证）：
`app/api/platform-plugins/**`、`components/{PluginTab,PluginSettingsSection,TabBar,SettingsPanel}.tsx`、
`lib/{plugin-registry,plugin-host-bridge,settings-navigation,directory-browser.test}.ts`（仅新增测试文件）、
`app/api/cwd/browse/route.ts`、`app/api/cwd/workspace-permission/route.ts`、`app/api/host/perm/route.ts`、
`app/api/terminal/route.ts`、`app/api/sessions/[id]/export/route.ts`、`lib/terminal-capability.ts`、
`lib/{hos,android}-sandbox-path.ts`、`components/DirectoryPicker.tsx`。

### 2.3 为什么补丁冲突不算功能冲突

上游本轮 181 文件中与我方 19 条补丁的交集仅 4 个文件，且改动是**新增导出函数 + 采纳式重构**（`isHomeRelative` 抽取），
未删除我方 hunk 依赖的逻辑：

- `lib/directory-browser.ts`：上游把 `startsWith("~/")` 换成 `isHomeRelative(directory)`，语义是超集（含 win32 `~\`）；
  我方 ark/android `0003` 追加的「沙箱根 + hdc/adb 路径别名」归一化在其后执行，互不干扰。
- `app/api/cwd/validate/route.ts`：上游仅换导入与调用；我方 0003 的别名归一化保留在 `normalizeCwd` 之后。
- i18n：0.21.0 键集强校验仍在（`MessageKey = keyof typeof enMessages`），我方键集在 0.21.0 已全部补齐，
  本轮上游新增键（`terminal.paste`、`agents.delete` 等）与我方键**无重叠** → 无补键需求。
- AppShell：上游本轮 +32/−8，`pi-back` 监听 hunk 上下文完整。

### 2.4 功能层面评估（逐条）

| 0.22.0 变更 | 涉及上游文件 | 与四端的关系 | 结论 |
|---|---|---|---|
| 扩展自定义页脚/页眉 | `components/{FooterHeader,ExtensionWidgets}.tsx`、`lib/footer-header.ts` 等 | 纯前端渲染；四端不 patch | 继承受益；页面壳不感知 |
| `stop_subagent` / 子 Agent 管理 | pi 包事件 + `components/AgentSessionPanel.tsx` | 宿主不改动；agents 面板继承 | 继承受益 |
| `@` 菜单显式路径 / Mention 按钮 | `components/{ChatInput,FileExplorer}.tsx` | 纯前端；与沙箱根无耦合 | 继承受益 |
| 终端同文件夹多开 + 触屏粘贴 | `components/AppShell.terminal.test.mjs` 等 | pi-pty 层；ark/android `terminal-capability` 补丁未触及 | 继承受益；`⬜` 触屏粘贴待真机验证 |
| 设置编辑 samplingParams | `components/ModelsConfig.tsx`、`app/api/models-config/route.ts` | 纯前端 + 已有 API | 继承受益 |
| 归档全部会话 / 删除子 Agent 会话 | `components/{AppShell,AgentSessionPanel}.tsx` | 纯前端 | 继承受益 |
| 思考等级显示/保留 | `lib/models.ts` 等 | 前端状态；pi 1.9.0 `thinkingLevelMap` 语义不变 | 继承受益 |
| 无头 tui 扩展状态 / Close 发 Esc | 扩展运行时 | 与我方平台插件桥无关（我方 `/api/platform-plugins/**` 独立） | 继承受益 |
| 安全修复 /api/worktrees 白名单收紧 | `app/api/worktrees/route.ts` | 收敛文件访问面，四端沙箱受益 | 继承受益（安全正向） |
| pi 升级 1.9.0 | pi 包 | 四端均以 npm 依赖 + 进程内运行；`codemode.inlineBudget` 默认 0 与 system prompt 段变化仅影响模型行为，上游已测 | 继承受益；四端源码/脚本/补丁 **grep 0 直接调用面** |
| `undici` 对齐 8.12.4 | pi-web `package.json`（精确钉住） | 满足依赖门禁铁律（只校验精确钉住的直连依赖） | 无动作 |

## 3. 各工程操作口径

### pi-desktop
1. 清理：`./out ./dist ./release pi-dist* .tmp` 等派生产物（`.gitignore` 内）。
2. `patches/v0.22.0/`：字节级拷贝 `patches/v0.21.0/0001-plugin-platform.patch`；`patches/README.md` 追加 rebase 记录。
3. 版本：`package.json` `version` → `0.22.0`；`scripts/pin-upstream.mjs` `PIN_UPSTREAM.baseline` → v1.9.0 / v0.22.0。
4. 构建：`prepare-next`（`npm ci` + `next build`，补丁阶段自动应用/回退）→ `collect-pi` → `smoke` → `electron-forge make`。
5. 断言：安装包名/载荷 `pi-web 0.22.0`、`next 16.4.6`、`pi-coding-agent 1.9.0`；运行时徽标 `web v0.22.0 · pi v1.9.0`。

### pi-desktop-hos
1. 清理：`build/`、`.hvigor/`、`pi-dist/`、`pi-dist.tar.gz`。
2. `patches/v0.22.0/`：字节级拷贝 v0.21.0 四条。
3. 版本：`AppScope/app.json5` → `0.22.0` / `2200`；`scripts/prepare-next.mjs` 常量（`EXPECTED_PI_WEB_VERSION`、`PI_WEB_PATCH_TAG`、注释）更新。
4. 构建：`collect-runtime` + `prepare-next` + `smoke-node22 --allow-any-node` + `collect-pi` + `collect-app` → HAP + 签名。
5. 断言：`pack.info` `2200`/`0.22.0`；载荷 `pi-web 0.22.0` / `pi-coding-agent 1.9.0`。

### pi-desktop-ark
1. 清理：`entry/build/`、`entry/src/main/resources/resfile/pi-web/`。
2. `patches/v0.22.0/`：5 条字节级拷贝 + `0003`、`0005` rebase（worktree 内应用 v0.21.0 补丁全集 → `git diff HEAD^ HEAD > patches/v0.22.0/<名>.patch`；手工重放漂移条目，采纳上游 `isHomeRelative`）。
3. 版本：`AppScope/app.json5` → `0.22.0` / `2200`；`scripts/assemble-payload.mjs` 常量更新。
4. 构建：`assemble-payload --apply`（补丁往返 + 依赖门禁 + 重编）→ HAP → `pack.info` 断言。
5. 断言：同上。

### pi-desktop-android
1. 清理：`build/`、`app/build/`、`.gradle/`、`app/src/main/assets/pi-web/`。
2. `patches/v0.22.0/`：同 ark（`0003-cwd-adb-path-alias-normalize`、`0005-directory-picker` rebase）。
3. 版本：`app/build.gradle.kts` → `0.22.0` / `2200`；`scripts/assemble-payload.mjs` 常量更新；CI `PI_WEB_TAG` → `v0.22.0`。
4. 构建：`provision-engine --check` + `assemble-payload --apply` → `assembleDebug` / `assembleRelease`。
5. 断言：`aapt dump badging` `2200`/`0.22.0`；载荷归档断言。

### pi-desktop-website
1. 核实两页版本号/描述落盘口径（用户已预更新）。
2. 提交 + tag `v0.22.0`。

### 全局
- 父工程 README、五子工程 README/AGENTS 版本口径更新。
- `pi-desktop/.github/workflows/{ci,release}.yml`、`pi-desktop-android/.github/workflows/build-release.yml` 上游钉住更新。
- 父工程 submodule 指针更新（`pi` → v1.9.0、`pi-web` → v0.22.0）+ 提交 + tag。

## 4. 风险与回退

| 风险 | 处置 |
|---|---|
| ark/android `0003`/`0005` rebase 后语义漂移 | 三方合并口径：采纳上游 `isHomeRelative`，保留我方「沙箱根 Tab + 别名归一化」，worktree 内逐文件 diff 复核 |
| `npm ci` 在 CI/本地口径差异（android 依赖门禁误报） | 门禁只校验 `pi-web/package.json` 精确钉住的直连依赖；不比对整棵安装树 |
| 鸿蒙/真机环境不具备 | 标注 `⬜ 待验证`；不臆测通过 |
| SSH 凭据/API Key 落盘 | 只允许运行期注入；文档/提交一律不含 |
