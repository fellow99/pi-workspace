# pi-desktop-android Android 14 arm64 测试环境配置

本目录（**父工程 `pi-workspace/tests/android-arm64`**）是 `pi-desktop-android` **Android 14 arm64 容器测试环境**的配置目录。
结构与 `../linux-arm64/` 对称，但 Android arm64 走 **Redroid**（Android in Docker）而不是 Android Emulator。

## 为什么不是 docker-android / budtmo 镜像

已核实（详见 `D:\knowledge-base\pi-workspace\构建测试环境.md`）：

- `budtmo/docker-android:emulator_playstore_14.0` **没有 linux/arm64 manifest**（`docker pull --platform linux/arm64` 返回 `no matching manifest for linux/arm64`）；其 Dockerfile 硬编码 `EMULATOR_SYS_IMG=x86_64`，安装的是 x86_64 系统镜像。
- Android Emulator 的 Linux 包只有 `emulator-linux_x64`（Google SDK repository 无 linux-aarch64 版），且 x86_64 宿主上启动 arm64 AVD 直接报
  `FATAL | Avd's CPU Architecture 'arm64' is not supported by the QEMU2 emulator on x86_64 host`；
  docker-android 的 `cli/src/device/emulator.py` 还强依赖 `/dev/kvm`（Windows Docker Desktop 容器与常见 arm64 板卡内核均无）。
- `pi-desktop-android` APK 仅含 **`arm64-v8a`** 原生库（`libnode.so` / JNI 桥）；项目 README 明确 x86_64 模拟器的 ARM 翻译层无法拉起 Next.js 引擎（确定性 SIGSEGV），因此不能拿 x86_64 模拟器替代。
- 结论：**Docker Desktop(amd64) + QEMU + docker-android 无法构建 Android arm64 测试环境**；Android arm64 应用测试需要 native arm64 Linux 宿主 + Redroid（基于宿主内核 binderfs/ashmem，无模拟器、无 KVM 依赖）。

## 文件

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | Redroid Android 14 arm64（`redroid/redroid:14.0.0_64only-latest`，`privileged`，挂载 `/dev/binderfs` 与 `/data` 卷，adb 端口映射） |
| `smoke.sh` | 设备校验（Android 14 / `arm64-v8a` / boot_completed）+ APK 安装 + 启动 `MainActivity` + 等待 `PI_WEB_READY` + 进程校验/可选截图 |
| `README.md` | 本文件 |

## 前置（native arm64 Linux Docker 宿主）

1. **内核特性**：`binderfs` + `ashmem/memfd` + IPv6 + DMA-BUF heaps，4KB 页大小。
   - RK3588 Android BSP 内核（如 5.10/6.1）通常内置 binder/ashmem；可用 `grep -i binder /proc/filesystems` / `ls /dev/ashmem` 检查。
   - 若内核只有 `binder_linux` 模块：`sudo modprobe binder_linux devices="binder,hwbinder,vndbinder"`。
2. **挂载 binderfs**（宿主一次性操作，重启后需重挂）：
   ```bash
   sudo mkdir -p /dev/binderfs
   sudo mount -t binder binder /dev/binderfs
   ```
3. **镜像**（约 1.59 GB）：
   ```bash
   docker pull --platform linux/arm64 redroid/redroid:14.0.0_64only-latest
   # 离线：在有网机器 docker save redroid/redroid:14.0.0_64only-latest | gzip > redroid14.tar.gz，
   # 上传到宿主后 docker load -i redroid14.tar.gz
   ```
4. **adb**：宿主可执行 `adb`（或通过 `ADB_BIN` 指定完整路径）。
5. **APK**：从 GitHub Releases 获取（当前 v0.27.0）或使用本地产出：
   ```bash
   gh release download v0.27.0 -R fellow99/pi-desktop-android -p "pi-desktop-android-v0.27.0.apk"
   # 校验 sha256（同时下载 .apk.sha256 对照）
   ```

## 用法

```bash
cd tests/android-arm64

# 1) 启动 Android 14 arm64 容器（默认 adb 仅绑宿主 127.0.0.1:5555）
docker compose up -d
docker ps --filter name=pi-desktop-android-arm64
# 首次冷启动约 10s；可用 adb 检查 boot_completed

# 2) 冒烟：设备校验 + 安装 APK + 启动应用 + 等 PI_WEB_READY
ADB_BIN=/path/to/adb ANDROID_ADB_PORT=5555 ./smoke.sh /path/to/pi-desktop-android-v0.27.0.apk

# 可选：保存应用首屏截图
SCREENSHOT_FILE=./pi-first.png ADB_BIN=adb ./smoke.sh /path/to/pi-desktop-android-v0.26.1.apk

# 3) 结束
docker compose down
```

### 从另一台机器（例如 Windows）用 adb 访问 Linux 测试机

默认 compose 只绑宿主回环（安全）；跨机时可用 SSH 隧道，或在可信内网显式放开：

```bash
# 方式 A（推荐）：SSH 隧道
ssh -L 5555:127.0.0.1:5555 <user>@<arm64-host> -N
adb connect 127.0.0.1:5555

# 方式 B：compose 放开监听（仅可信网络，注意 adb 无鉴权）
ANDROID_ADB_BIND=0.0.0.0 ANDROID_ADB_PORT=15555 docker compose up -d
adb connect <arm64-host>:15555
```

## 实测结果（2026-12-29，native arm64 Docker 宿主）

- Redroid 容器启动（`privileged` + `/dev/binderfs`）后 `adb` 可连：`ro.product.cpu.abi=arm64-v8a`、`ro.build.version.release=14`、`sdk=34`、`sys.boot_completed=1`。
- `pi-desktop-android-v0.26.1.apk`（514,816,431 B，SHA-256 与 Release 一致）`adb install -r` 成功（`versionName=0.26.1 / versionCode=2601 / primaryCpuAbi=arm64-v8a`）。
- 启动 `MainActivity` 后：`libnode.so` dlopen 成功（Node v26.13.0 arm64）→ 载荷物化 48 项 → 进程内 Next 服务器就绪（`PI_WEB_READY`）→ WebView 125 渲染 Pi Desktop 首屏（Get Started 页面，截图见 `pi-desktop/logs/20261229-android-arm64/pi-first.png`）。
- 容器内没有 /dev/kvm 需求；整套运行在 native arm64 宿主内核上，无 QEMU 模拟。

## 注意

- **必须在 native arm64 Linux 宿主（内核支持 binderfs/ashmem）上运行**，不能在 Windows Docker Desktop(amd64) 的 QEMU 里运行。
- 宿主重启后 `/dev/binderfs` 挂载会丢失，需重新执行 `mount -t binder binder /dev/binderfs` 再启动容器。
- adb 端口无鉴权：默认仅绑 `127.0.0.1`，不要把它暴露到公网。
- 首次启动 Redroid 会有 Android 系统初始化；`/data` 卷持久化后二次启动更快。
