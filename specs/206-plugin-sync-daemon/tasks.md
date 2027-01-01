# 206-plugin-sync-daemon 任务清单（Tasks）

> 依赖顺序自上而下；每项完成后勾选。本清单为**迁移任务**（源：pi-agent-hub `507-plugin-pi-desktop`）。

- [x] T1 头脑风暴细化分析（brainstorming 技能）：需求复述 + 现状核实 + 决策记录 D1~D9 + as-built 新增识别 → [`./design.md`](./design.md)
- [x] T2 迁移插件源码：`pi-agent-hub/packages/pi-plugin-pi-desktop/` → `plugins/pi-plugin-sync-daemon/`（src 6 文件 + 2 测试）
- [x] T3 `package.json`：name → `@pi-agent-hub/pi-plugin-sync-daemon`、version → `0.2.0`、补 devDependencies（typescript/vitest/@types/node）
- [x] T4 `tsconfig.json`：内联源 monorepo base 配置（去 extends，保留 lib DOM）
- [x] T5 新增 `.gitignore`（dist/ · node_modules/ · *.tgz）
- [x] T6 源码引用更新：`FR-507-*`→`FR-206-*`、包名注释、兜底 id、测试临时目录名（grep 核实无残留）
- [x] T7 更新 `README.md` / `README_zh.md`：新名/0.2.0、修正 0.1.3→0.1.7、specs/206 路径、npm 命令、新数据目录、修正 spawn 路径矛盾（源码即真理）、加迁移说明
- [x] T8 规范文档（specs-as-built 方法）：`specs/206-plugin-sync-daemon/{design,spec,plan,tasks,test-cases}.md`，编号 FR/TC-507→206，逐条对照源码核实
- [x] T9 验证：`npm install` + `npm run typecheck` + `npm run build` + `npm test`（20 用例全绿）
- [x] T10 源工程清理（pi-agent-hub）：移除 `packages/pi-plugin-pi-desktop/`、`specs/507-plugin-pi-desktop/`，清理 `AGENTS.md` 引用、刷新 `pnpm-lock.yaml`
- [x] T11 提交（git-commit 技能：Conventional Commits）：pi-workspace `feat(plugin)` + `docs(specs)`；pi-agent-hub `chore`

## T12 npm 编译与发布（@pi-agent-hub/pi-plugin-sync-daemon@0.2.0）

- [x] T12-1 `package.json` 增加 `prepack: "npm run build"`（发布前自动 tsc → `dist/`）
- [x] T12-2 本地验证：`npm run build` / `npm run typecheck` / `npm test`（20/20）/ `npm pack --dry-run`（34 files / 31.9 kB）
- [x] T12-3 registry 切换到 `https://registry.npmjs.org/` 并核实；发布记录写入 [`release.md`](./release.md)
- [ ] T12-4 `npm publish --access public --registry https://registry.npmjs.org/ --otp=<6位验证码>`（**阻塞：账号 `lnaigg` 需 2FA OTP，待用户提供或自行执行**）
- [ ] T12-5 发布成功后 `npm view @pi-agent-hub/pi-plugin-sync-daemon@0.2.0 version dist.tarball dist-tags` 校验 `latest=0.2.0` 并回写 `release.md` / README / spec 状态

## 备注
- 本次为**纯迁移 + 改名 + 自包含化**，同步业务逻辑无变更（sync-daemon@0.1.7 + sync-plugin-pi-web@0.1.7）；
- ~~npm 发布（`@pi-agent-hub/pi-plugin-sync-daemon@0.2.0`）未执行，留待后续需求~~ → 本轮已补做（见 T12，当前阻塞在 npm OTP）；
- E2E（Docker hub）源工程 507 阶段已验证，本次不重跑；
- 两仓库均留在 `main` 分支（不改动分支）。