# 101-version-0.23.0 — 测试用例

| 用例 | 结果 | 证据 |
|---|---|---|
| TC-01 官网双页 | ⬜ 待执行 | EN/ZH 6 section / 7 card 结构一致 |
| TC-02 补丁链（四壳） | ⬜ 待执行 | pristine worktree apply + reverse dirty=0 |
| TC-02b CI 类型检查 | ⬜ 待执行 | desktop CI 四平台全绿；android build-release 全绿 |
| TC-03 CI 引用 | ⬜ 待执行 | PI_REF/PI_WEB_REF/PI_WEB_TAG/SHA 钉住 |
| TC-04a Windows 本机 | ⬜ 待执行 | 进程路径隔离，本地 next build |
| TC-04b Linux arm64 | ⬜ 待执行 | 192.168.0.119 部署冒烟 |
| TC-04c Android 真机 | ⬜ 待执行 | install -r + 启动 |
| TC-04d 鸿蒙真机 | ⬜ 待执行 | HAP 装机启动 |

## TC-01 官网 EN/ZH 双页结构与版本口径（pi-desktop-website）
| 步骤 | 预期 |
|---|---|
| 1. file:// 打开 index.html / index_zh.html | 控制台零错误、零外部请求 |
| 2. 检查 Hero trust 行版本号 | pi-desktop v0.23.0；上游基线 pi-web v0.23.0 + pi v1.10.0 |
| 3. 检查 §2 事实表 pi-desktop 版本行 | 与 Hero 一致 |
| 4. 检查平台卡补丁数 | desktop 1 / hos 3 / ark 6 / android 6 |
| 5. 检查插件机制区块（doc 014） | EN/ZH 结构 1:1，锚点在导航 |
| 6. 1280 / 768 / 390 三宽度 × 明暗主题 | 无横向溢出 |

## TC-02 各壳 patch 目录与版本配置（四个壳并行）
| 步骤 | 预期 |
|---|---|
| 1. 各壳 package.json 版本 | pi-web 侧 patch tag 由 package.json 推导 = v0.23.0 |
| 2. 各壳 patches/v0.23.0/ 存在 | 补丁条数与 v0.22.2 同口径 |
| 3. patches.mjs status | 状态 clean/applied，无 conflict |
| 4. 清理中间文件后全量构建 | 构建成功，产物含 web 0.23.0 · pi 1.10.0 |

## TC-03 CI workflow 引用
| 步骤 | 预期 |
|---|---|
| 1. .github/workflows/*.yml 中 PI_REF/PI_WEB_REF | v1.10.0 / v0.23.0 |
| 2. tag v0.23.0 推送 | CI 触发且绿 |

## TC-04 真机/桌面基本功能
| 步骤 | 预期 |
|---|---|
| 1. Windows：本机 pi-desktop 0.23.0 | 启动正常、UI 加载 |
| 2. Windows：设置 DeepSeek KEY → 沙箱工作区 → 文本对话 → 图片分析 | 全链路 PASS |
| 3. Linux arm64：192.168.0.119 部署 | 启动正常 |
| 4. Android 真机：APK 安装 → 启动 | 启动正常 |
