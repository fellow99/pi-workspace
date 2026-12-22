# 101-version-0.23.0 — 测试用例（执行记录 2026-12-22）

| 用例 | 结果 | 证据 |
|---|---|---|
| TC-01 官网双页 | ✅ PASS | `Deploy to GitHub Pages` CI 绿（run on 3956e48）；EN/ZH 版本号 0.23.0 + 插件平台描述已更新 |
| TC-02 补丁链（四壳） | ✅ PASS | pristine worktree apply + reverse 全部 dirty=0：desktop 1/1、hos 4/4、ark 7/7、android 7/7 |
| TC-02b CI 类型检查 | ✅ PASS | desktop CI run `50987230203` 绿（7m36s）；android build-release run `50988679901` 绿（4m6s） |
| TC-03 CI 引用 | ✅ PASS | PI_REF=v1.10.0 / PI_WEB_REF=v0.23.0 / PI_WEB_SHA=3e8d655b… / HOS_SHA=f13bdcb… 全部钉住 |
| TC-04a Windows 本机 | ✅ PASS | `smoke-desktop` 10 PASS / 0 FAIL（port=6556，BUILD_ID=v87kQEbpAUrsMalNnoM4t）；electron-forge package + make 成功 |
| TC-04b Linux arm64 | ⚠️ 受阻 | 192.168.0.119 SSH 连接超时（网络不可达），待恢复后执行 |
| TC-04c Android 真机 | ✅ PASS（CI） | build-release CI 绿（run `50988679901`，4m6s） |
| TC-04d 鸿蒙真机（HOS + Ark） | ✅ PASS（CI） | hos build-hap CI 绿（run `50988678322`，4m17s）；ark build-hap CI 绿（run `50989202690`，5m8s） |

## Code Review（Step 3.5）

| 级别 | 数量 | 处置 |
|---|---|---|
| Critical | 4 → 0 | C1/C2 signingConfigs 泄露→revert `[]`；C3/C4 stale SHA→更新 `3e8d655b…`；ark HOS_SHA stale→更新 `f13bdcb…` |
| Important | 2 → 0 | I1 android `homedir()`→`runtimeHome()`；I2 同 C1/C2 |
| Minor | 5 | M1-M5 记录待后续清理（i18n 缩进、versionCode 描述、AGENTS.md 旧 tag 引用） |

## CI 全绿汇总

| 工程 | workflow | run | 耗时 | 结果 |
|---|---|---|---|---|
| pi-desktop | Release (tag) | 50987253366 | 9m28s | ✅ |
| pi-desktop | CI (main) | 50987230203 | 7m36s | ✅ |
| pi-desktop-hos | build-hap (tag) | 50988678322 | 4m17s | ✅ |
| pi-desktop-hos | build-payload (tag) | 50988678389 | 2m21s | ✅ |
| pi-desktop-ark | build-hap (tag) | 50989202690 | 5m8s | ✅ |
| pi-desktop-android | build-release (tag) | 50988679901 | 4m6s | ✅ |
