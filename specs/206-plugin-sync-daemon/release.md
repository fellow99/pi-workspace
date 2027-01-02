# 206 插件：编译与 npm 发布记录（release）

> 日期：2027-01-01 · 包：`@pi-agent-hub/pi-plugin-sync-daemon@0.2.0`
> 状态：**Released? 否（等待 npm OTP）；Build/Typecheck/Test 已通过**

## 1. 包信息

| 项 | 值 |
|---|---|
| npm 包名 | `@pi-agent-hub/pi-plugin-sync-daemon` |
| 版本 | `0.2.0` |
| 入口 | `main`: `./dist/node.js`；`types`: `./dist/node.d.ts`；`PiDesktop.node`: `./dist/node.js`；`PiDesktop.ui`: `./dist/ui.js` |
| 插件 id（宿主派生） | `@pi-agent-hub/pi-plugin-sync-daemon` → `pi-agent-hub__pi-plugin-sync-daemon` |
| 发布文件 | `files: ["dist"]` + npm 自动附带 README/package.json；构建产物含 `dist/**`（含 `.d.ts` / source map） |
| 依赖 | `@pi-agent-hub/sync-daemon@0.1.7`、`@pi-agent-hub/sync-plugin-pi-web@0.1.7`（npm 固定版） |
| devDependencies | `typescript@^5.7.3`、`vitest@^2.1.8`、`@types/node@^22.10.5` |
| registry | `https://registry.npmjs.org/` |
| 访问级别 | `publishConfig.access: "public"` |
| 维护者 | `lnaigg <fellow99@163.com>`（npm token 为 publish 权限、`bypass_2fa: false`） |

## 2. 编译方案

沿用参考包 `pi-plugin-pi-desktop` 的 TS→`dist/` 发布形态：

- `tsconfig.json` 自包含（不 extends monorepo base），`tsc -p tsconfig.json` 输出 `dist/{node,ui,config,supervisor,host-api,redact}.js` + `.d.ts` + sourcemap（`src/__tests__/` 也会编译到 `dist/__tests__/`）。
- `package.json#PiDesktop.{node,ui}` 指向 `dist/`；`main` / `types` 指向 dist。
- 新增 `prepack: "npm run build"`：`npm publish` / `npm pack` 前自动重新构建，避免发布陈旧 dist。
- `.gitignore` 忽略 `dist/`、`node_modules/`、`package-lock.json`、`*.tgz`（构建产物不入库）。

## 3. 命令记录与结果

```bash
cd D:/pi-workspace/plugins/pi-plugin-sync-daemon
npm run build       # ✅ tsc -p tsconfig.json
npm run typecheck   # ✅ 通过
npm test            # ✅ vitest：2 files / 20 tests 全绿
npm pack --dry-run  # ✅ 34 files / 31.9 kB（unpacked 115.8 kB）
                    # shasum b1e67c15a0a62ee302f8cdbfaae18da79b794baa
                    # integrity sha512-4rk5mAuqyjDre...xw4XLUbg9jqIQ==

npm config set registry https://registry.npmjs.org/   # ✅ 当前 registry = https://registry.npmjs.org/
npm publish --access public --registry https://registry.npmjs.org/
# ⛔ EOTP：npm 账号 lnaigg 已开启 2FA，需要 --otp=<6位验证码>
```

发布前 registry 查询：`npm view @pi-agent-hub/pi-plugin-sync-daemon` → `E404`（包尚未存在，本轮为首次发布）。

已执行发布尝试（2027-01-01）：`npm error code EOTP`（包名/版本/权限/认证均已通过，仅缺一次性验证码；**尚未发布**）。

## 4. 待用户操作 / 发布命令

需要在本机（已登录 `lnaigg`，对 `@pi-agent-hub` scope 有发布权限）执行，或把 6 位 OTP 提供给本会话由我代执行：

```bash
npm config set registry https://registry.npmjs.org/

cd D:/pi-workspace/plugins/pi-plugin-sync-daemon
npm install          # 已安装可跳过（依赖 sync-daemon@0.1.7 / sync-plugin-pi-web@0.1.7）
npm run build
npm run typecheck
npm test
npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>
```

发布后校验：

```bash
npm view @pi-agent-hub/pi-plugin-sync-daemon@0.2.0 version dist.tarball dist-tags \
  --registry https://registry.npmjs.org/
```

预期：`version = '0.2.0'`，`dist-tags.latest = '0.2.0'`，tarball 指向
`https://registry.npmjs.org/@pi-agent-hub/pi-plugin-sync-daemon/-/pi-plugin-sync-daemon-0.2.0.tgz`。

发布成功后回写：
- 本文件 §1 / §3 改为已发布（发布时间/tarball/shasum/integrity）；
- `README.md` / `README_zh.md` 安装说明状态；
- `spec.md` / `plan.md` / `tasks.md`（T12）状态。


---

## 0.2.1 —— 右侧面板 UI 排版优化（2027-01-02）

- 版本：`@pi-agent-hub/pi-plugin-sync-daemon@0.2.1`（X.Y.Z 的 Z +1）。
- 变更：`src/ui.ts` 面板排版重做，参考 Settings › 常规配置表单（520px 居中栏、section 标题/说明、状态卡片与详情网格、Settings 风格按钮）；修正面板内 `hub.url` invoke 方法名（`hub.url`，不再 `ui:hub.url` 重复前缀）。
- 验证：`npm run build` / `npm run typecheck` / `npm test`（20/20）通过；本机打包态 UI 截图检查通过。
- 发布：待手动执行 `npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>`，发布后校验 `npm view @pi-agent-hub/pi-plugin-sync-daemon@0.2.1 version dist.tarball`。
