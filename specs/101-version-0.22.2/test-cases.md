# 101-version-0.22.2 — 测试用例（官网 + 四壳构建产物）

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
