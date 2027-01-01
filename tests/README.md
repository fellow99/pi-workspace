# 测试环境配置索引（`pi-workspace/tests/`）

本目录是父工程 `pi-workspace` 的容器化测试环境配置集合，当前包含 5 个环境。
每个子目录都提供独立的 `docker-compose.yml`、冒烟/探针脚本与 `README.md`，可按需单独启动或同时运行。

> 环境搭建背景、踩坑记录、验收判据与实测结果见：
> `D:\knowledge-base\pi-workspace\构建测试环境.md`。

## 环境总览

| 目录 | 被测工程 / 平台 | 运行基座 | 镜像 / 产物 | 容器名 | 宿主端口（仅 `127.0.0.1`） | 验证脚本 |
|---|---|---|---|---|---|---|
| [`linux-x64/`](linux-x64/README.md) | `pi-desktop` · Linux x64 | Docker Desktop / Linux amd64 原生 | `fellow99/ubuntu-novnc-cdp:20261229`；产物 `pi-desktop/out/Pi Desktop-linux-x64/` | `pi-desktop-linux-x64` | noVNC `6080`；CDP `9333`（探针走共享网络命名空间） | `probe.sh`（CDP R1–R7） |
| [`linux-arm64/`](linux-arm64/README.md) | `pi-desktop` · Linux arm64 | native arm64 Docker 宿主（amd64 QEMU 不可运行 arm64 Electron） | `fellow99/ubuntu-novnc-cdp:20261229-arm64`；产物 `pi-desktop/out/Pi Desktop-linux-arm64/` | `pi-desktop-linux-arm64` | noVNC `6081`；CDP `9334`（占位映射，探针走共享网络） | `probe.sh`（CDP R1–R7） |
| [`windows-x64/`](windows-x64/README.md) | `pi-desktop` · Windows x64 | Docker Desktop WSL2 + KVM + dockurr/windows Windows 11 VM | `dockurr/windows:latest`；产物 `Pi.Desktop-0.26.1.Setup.exe`（经共享目录/OEM 自动安装） | `pi-desktop-windows-x64` | Web `8006`；RDP `3389`；CDP `9333` | `probe.sh` + `install.bat`（R1–R7） |
| [`android-arm64/`](android-arm64/README.md) | `pi-desktop-android` · Android 14 arm64 | native arm64 Docker 宿主 + Redroid（binderfs/ashmem） | `redroid/redroid:14.0.0_64only-latest`；产物 `pi-desktop-android-v0.26.1.apk` | `pi-desktop-android-arm64` | adb `5555`（`ANDROID_ADB_PORT` / `ANDROID_ADB_BIND` 可改） | `smoke.sh`（设备校验/安装/启动/`PI_WEB_READY`/截图） |
| [`ohos-arm64/`](ohos-arm64/README.md) | `pi-desktop-ark` · OpenHarmony-6.1-LTS arm64 | Docker Desktop amd64 + QEMU 8.2.2 TCG（无 KVM/privileged） | `fellow99/ohos-arm64-qemu:6.1-lts`（基于 `qemu-arm64-linux-full` 最终镜像；golden userdata 已装 `PiDesktopArk` 0.26.1） | `pi-desktop-ohos-arm64` | noVNC `6082`；hdc `15555` | `smoke.sh`；`ARK_CHECK=1 ./smoke.sh` |

## 目录结构

```text
tests/
├─ README.md                    # 本索引
├─ linux-x64/
│  ├─ docker-compose.yml
│  ├─ probe.sh
│  └─ README.md
├─ linux-arm64/
│  ├─ docker-compose.yml
│  ├─ probe.sh
│  └─ README.md
├─ windows-x64/
│  ├─ docker-compose.yml
│  ├─ probe.sh
│  ├─ install.bat
│  └─ README.md
├─ android-arm64/
│  ├─ docker-compose.yml
│  ├─ smoke.sh
│  └─ README.md
└─ ohos-arm64/
   ├─ docker-compose.yml
   ├─ smoke.sh
   └─ README.md
```

## 快速开始

```bash
# Linux x64（宿主需有镜像与 linux-x64 产物）
cd tests/linux-x64 && docker compose up -d && ./probe.sh

# Linux arm64（native arm64 Docker 宿主）
cd tests/linux-arm64 && docker compose up -d && ./probe.sh

# Windows x64（首次安装/初始化较慢，详见目录 README）
cd tests/windows-x64 && docker compose up -d && ./probe.sh

# Android arm64（native arm64 宿主 + Redroid；传 APK 路径）
cd tests/android-arm64 && docker compose up -d
ADB_BIN=adb ./smoke.sh /path/to/pi-desktop-android-v0.26.1.apk

# OHOS arm64（Docker Desktop amd64 + QEMU TCG）
cd tests/ohos-arm64 && docker compose up -d
./smoke.sh                    # 基础环境冒烟
ARK_CHECK=1 ./smoke.sh        # 追加 pi-desktop-ark 进程 / PI_WEB_READY / 首屏
```

各环境的完整前置条件、环境变量、重置方式与排障说明，请直接查阅对应子目录的 `README.md`。

## 通用注意事项

- **端口仅绑定 `127.0.0.1`**：noVNC、CDP、adb、hdc 等测试端口默认无鉴权，不要暴露到局域网或公网。
- **敏感信息不落盘**：不要把 API Key / Token、签名材料、SSH 凭据等写入配置、测试脚本或证据文件；测试时通过运行期环境变量或接口注入。
- **arm64 限制**：Linux arm64 Electron 和 Android arm64 APK 都需要 native arm64 宿主；Docker Desktop amd64 上的 QEMU 不能替代（OHOS arm64 除外，其本身采用 Docker + QEMU TCG 全系统模拟）。
- **被测产物不入 `tests/`**：Linux/Windows 产物来自各工程构建或 GitHub Release；Android APK 由 `smoke.sh` 参数传入；OHOS 使用内置的 `qemu-arm64-linux-full` 最终镜像（构建源见 `D:\docker-workspace\ohos-arm64-qemu\`）。
- **范围说明**：`windows-x64` 依赖宿主 WSL2 的 KVM/TUN 配置；`android-arm64` 需要宿主内核 binderfs；`ohos-arm64` 当前仅适配 `pi-desktop-ark`，`pi-desktop-hos` 未适配。
