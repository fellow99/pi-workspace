# 205 插件：编译与 npm 发布记录（release）

> 日期：2026-12-31 · 包：`@pi-agent-hub/pi-plugin-session-relocate@0.1.0`
> 参照包：`D:\pi-agent-hub\packages\pi-plugin-pi-desktop`（TS 编译到 `dist/`、`files:["dist"]`、`publishConfig.access=public`、`main` 指向 dist）
> 状态：**Released? 否（等待 npm OTP）；Build/Test 已通过**

## 1. 包信息（已定）

| 项 | 值 |
|---|---|
| npm 包名 | `@pi-agent-hub/pi-plugin-session-relocate` |
| 版本 | `0.1.0` |
| 入口 | `main`: `./dist/index.js`；`PiDesktop.node`: `./dist/index.js`；`PiDesktop.ui`: `./dist/ui.js` |
| 发布文件 | `files: ["dist"]`（npm 自动附带 `README.md`、`package.json`） |
| 插件 id（宿主派生） | `@pi-agent-hub/pi-plugin-session-relocate` → `pi-agent-hub__pi-plugin-session-relocate` |
| registry | `https://registry.npmjs.org/` |
| 访问级别 | `publishConfig.access: "public"` |
| 维护者 | `lnaigg <fellow99@163.com>`（npm view @pi-agent-hub/pi-plugin-pi-desktop maintainers 已核实） |

## 2. 编译方案

插件源码保持自包含 ESM JavaScript；新增 `scripts/build.mjs` 作为构建脚本（对齐参考包的 `dist/` 发布形态）：

- 清理并生成 `dist/`：
  - `dist/index.js` ← `index.js`（Node 入口）
  - `dist/ui.js` ← `ui.js`（自包含面板 UI）
  - `dist/src/*.js` ← `src/*.js`（引擎/桥/客户端/路径/原子写）
- 构建后校验 `package.json#PiDesktop.node/ui` 必须指向 `./dist/*` 且产物存在。
- `dist/`、`*.tgz` 写入插件 `.gitignore`（构建产物不提交；发布前 `prepack` 自动 build）。
- `pretest` 自动 build，确保宿主集成测试按发布形态（`dist/`）加载插件；41/41 用例通过。
- `npm pack --dry-run` 校验 tarball 10 个文件（README、package.json、dist 6 个 JS + dist/index.js + dist/ui.js），28.2 kB。

## 3. 命令记录与结果

```bash
cd D:/pi-workspace/plugins/pi-plugin-session-relocate
npm run build      # ✅ build ok: dist/index.js, dist/ui.js, dist/src/{errors,paths,piweb-client,relocate-engine,runtime-bridge,session-file}.js
npm run check      # ✅ 通过
npm test           # ✅ 41/41 通过（含插件宿主按新包名派生 id 的集成测试）
npm pack --dry-run # ✅ 10 files / 28.2 kB
npm config set registry https://registry.npmjs.org/   # ✅ 当前 registry = https://registry.npmjs.org/
npm publish --access public --registry https://registry.npmjs.org/
# ⛔ EOTP：npm 账号 lnaigg 已开启 2FA，需要 --otp=<6位验证码>
```

已执行发布尝试（2026-12-31）：`npm publish --access public --registry https://registry.npmjs.org/` → `npm error code EOTP`
（包名/版本/权限/认证均已通过，仅缺一次性验证码；尚未发布）。

## 4. 待用户操作 / 发布命令

需要在本机（已登录 `lnaigg` 且可访问 `@pi-agent-hub` scope）执行，或把 6 位 OTP 提供给本会话由我代执行：

```bash
npm config set registry https://registry.npmjs.org/

cd D:/pi-workspace/plugins/pi-plugin-session-relocate
npm run build
npm run check
npm test
npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>
```

发布后校验：

```bash
npm view @pi-agent-hub/pi-plugin-session-relocate@0.1.0 version dist.tarball \
  --registry https://registry.npmjs.org/
```

预期：`version = '0.1.0'`，tarball 指向 `https://registry.npmjs.org/@pi-agent-hub/pi-plugin-session-relocate/-/pi-plugin-session-relocate-0.1.0.tgz`。

发布成功后需回写：
- 本文件 §1 / §3 状态改为已发布（记录发布时间、tarball、shasum/integrity）；
- `README.md` 安装说明去掉“发布后”限定；
- `spec.md` / `plan.md` / `tasks.md` 的 T5 发布项改为完成。

## 5. 安装（发布后）

```json
POST /api/platform-plugins
{ "action": "install", "source": "npm:@pi-agent-hub/pi-plugin-session-relocate@0.1.0" }
```
