# 101-version-0.22.2 — 测试用例（官网 + 四壳构建产物）
> 执行记录（2026-12-15 凌晨自动执行）

| 用例 | 结果 | 证据 |
|---|---|---|
| TC-01 官网双页 | ✅ PASS | `Deploy to GitHub Pages` success（run on b4beb24）；EN/ZH 6 section / 7 card 结构一致 |
| TC-02 补丁链（四壳） | ✅ PASS | pristine worktree 依次 apply + 反序 reverse：desktop 1/1、hos 4/4、ark 7/7、android 7/7 全部 dirty=0 |
| TC-02b CI 类型检查 | ✅ PASS（两轮修复后） | desktop CI run `49344599312` 四平台全绿；android build-release run `49350073971`/`49350124123` 双绿 |
| TC-03 CI 引用 | ✅ PASS | PI_REF/PI_WEB_REF/PI_WEB_TAG/SHA 钉住全部更新；desktop CI/Release、android build-release 全绿 |
| TC-04a Windows 本机 | ⚠️ 受限 | 本机即运行中的 pi-desktop（进程隔离，符合预期）；本地 `next build` 受上游 v0.22.2 webpack 内存回归阻塞（见 spec §5），改由 CI 产出正式产物 |
| TC-04b Linux arm64 | ⚠️ 部分 | CI `ubuntu-24.04-arm` 产出 `Pi.Desktop-linux-arm64-0.22.2.zip`/arm64.deb/rpm（12 资产）；远端 192.168.0.119 部署冒烟：进程存活 + 进程内 Next 服务器绑定 loopback（Xvfb/GPU 限制致 GUI 响应未完成，如实记录） |
| TC-04c Android 真机 | ✅ PASS | `install -r` 覆盖安装成功（数据保留）；`dumpsys` versionCode=2202/versionName=0.22.2；启动后 UI 渲染、会话数据留存 |
| TC-04d 鸿蒙真机（HOS + Ark） | ✅ PASS | **HOS**：签名 HAP 313.4 MB（Profile type=debug 断言通过）→ `install -r` → 启动全链路（进程内 Next 监听 45701 → `/api/web-auth` 200 → 鉴权注入 → 首屏就绪）；截图版本徽标 **`v0.22.2 · web · pi v1.10.0`**、历史数据留存。**Ark**：签名 HAP 136.3 MB → 装机启动 → ArkWeb 资源加载活跃、UI 同徽标（设备 HUAWEI MateBook Pro API 26，2026-12-15） |

## TC-01 官网 EN/ZH 双页结构与版本口径（pi-desktop-website）

| 步骤 | 预期 |
|---|---|
| 1. `file://` 打开 `index.html` / `index_zh.html` | 控制台零错误、零外部请求 |
| 2. 检查 Hero trust 行版本号 | `pi-desktop` v0.22.0 → v0.22.2；上游基线 `pi-web` v0.22.2 + `pi` v1.10.0 |
| 3. 检查 §2 事实表 pi-desktop 版本行 | 与 Hero 一致，来源指向 `package.json` |
| 4. 检查平台卡补丁数 | desktop 1 / hos 3 / ark 6 / android 6（descriptive 不变） |
| 5. 检查新增插件机制区块（doc 014） | EN/ZH 结构 1:1，锚点在导航 |
| 6. 1280 / 768 / 390 三宽度 × 明暗主题 | 无横向溢出（scrollWidth === clientWidth） |

## TC-02 各壳 patch 目录与版本配置（四个壳并行）

| 步骤 | 预期 |
|---|---|
| 1. 各壳 `package.json` 版本 | pi-web 侧 patch tag 由 `package.json` 推导 = v0.22.2 |
| 2. 各壳 `patches/v0.22.2/` 存在 | 补丁条数与 v0.22.0 同口径（desktop 1 / hos 2 / ark 6 / android 6），唯一干预 i18n 补丁保持不变 |
| 3. `node scripts/patches.mjs status`（hos/ark/android）或 pi-desktop `prepare-next` 内建 | 状态 clean/applied，无 conflict |
| 4. 清理中间文件后全量构建 | 构建成功，产物含 `web 0.22.2 · pi 1.10.0` 徽标 |

## TC-03 CI workflow 引用（pi-desktop / pi-desktop-android）

| 步骤 | 预期 |
|---|---|
| 1. `.github/workflows/*.yml` 中 PI_REF/PI_WEB_REF | `v1.10.0` / `v0.22.2` |
| 2. tag v0.22.2 推送 | CI 触发且（参考上一轮失败修复后）pin sha 不变即可绿 |

## TC-04 真机/桌面基本功能（按既有环境）

| 步骤 | 预期 |
|---|---|
| 1. Windows：本机 pi-desktop 0.22.2（进程路径隔离） | 启动正常、UI 加载 |
| 2. Windows：设置 DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 | 全链路 PASS |
| 3. Debian/Ubuntu arm64：打包产物部署 | 启动正常、基本功能 PASS |
| 4. Android 真机：APK 安装 → 启动 → 基本功能 | 启动正常、基本功能 PASS |
