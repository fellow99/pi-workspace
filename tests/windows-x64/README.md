# pi-desktop Windows x64 测试环境配置

本目录（**父工程 `pi-workspace/tests/windows-x64`**）是 `pi-desktop` **Windows x64 容器测试环境**的配置目录，
使用 [dockur/windows](https://github.com/dockur/windows)（`dockurr/windows` 镜像）在 Docker 容器内运行一台
**Windows 11 Pro x64** 虚拟机（QEMU + KVM），并通过 Web 查看器 / RDP / CDP 进行测试。

> 注意：上游镜像名是 **`dockurr/windows`**（双 r，Docker Hub 用户名），不是 `dockur/windows`；`VERSION: "11"` 即 Windows 11 Pro。

## 文件

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | Windows 11 测试容器定义（`dockurr/windows:latest`、`VERSION: "11"`、`/dev/kvm` + `/dev/net/tun`、端口 8006/3389/9333、`/storage` 卷、`/shared` + `/oem` 挂载） |
| `probe.sh` | 等待 Windows 内 Pi Desktop 的 CDP（127.0.0.1:9333）就绪并运行 `pi-desktop/scripts/probe-renderer.mjs`（R1–R7） |
| `install.bat` | OEM 自动安装模板：首次登录时静默安装 `Pi.Desktop-*.Setup.exe`（Squirrel `--silent`）、等待落盘、设置 CDP portproxy/防火墙并带 `--remote-debugging-port=9333` 启动应用 |
| `README.md` | 本文件 |

## 宿主前置（Windows 11 + Docker Desktop WSL2）

dockur/windows 需要 KVM 与 TUN 设备；当前 Windows 11 Docker Desktop 的 WSL2 内核默认不加载 KVM 模块，需一次配置：

1. 在 `%USERPROFILE%\.wslconfig` 的 `[wsl2]` 段加入：
   ```ini
   nestedVirtualization=true
   ```
   然后执行 `wsl --shutdown`（Docker Desktop 会自动重启；本机已验证生效）。
2. 在 `docker-desktop` WSL 发行版中加载 KVM 模块并创建 TUN 设备节点（**每次 WSL/机器重启后需重做**）：
   ```bash
   wsl -d docker-desktop -e sh -c 'modprobe kvm_amd || modprobe kvm_intel; mkdir -p /dev/net; [ -e /dev/net/tun ] || mknod /dev/net/tun c 10 200; chmod 666 /dev/net/tun'
   ```
   验证：
   ```bash
   docker run --rm --device /dev/kvm --device /dev/net/tun alpine:3.20 sh -c 'ls -l /dev/kvm /dev/net/tun'
   ```
3. 拉取镜像（约 699 MB）：
   ```bash
   docker pull dockurr/windows:latest
   ```
4. 准备共享/自动安装目录（默认 `../../pi-desktop/.tmp/windows-x64-shared`，可用 `PI_DESKTOP_WIN_X64_SHARED_DIR` 覆盖）：
   - 从 GitHub Releases 下载 Windows x64 产物，得到 `Pi.Desktop-<version>.Setup.exe`（当前 v0.26.1 为 351,128,064 B）放入该目录（`RELEASES` 可一并放）；
   - 复制本目录 `install.bat` 到该目录（文件名为 `install.bat`，会作为 `C:\OEM\install.bat` 在首次登录执行）。
5. 宿主需有 **Node >= 22**（`probe.sh` 在本机直接运行 `probe-renderer.mjs`；本机 Node 24.8 已满足）。

## 用法

```bash
cd tests/windows-x64

# 1) 启动（首次会下载 Windows 11 ISO 约 7.7GB → 构建 64GB 磁盘 → 自动安装 Windows 11）
docker compose up -d
docker logs -f pi-desktop-windows-x64
# 浏览器打开 http://127.0.0.1:8006/ 观看安装/桌面（noVNC）

# 2) Windows 安装完成并自动登录后，C:\OEM\install.bat 会自动安装 Pi Desktop 并带 CDP 启动
#    （首次启动 Pi Desktop 会解压 pi-dist 数万文件，需要几分钟；完成后显示首屏）

# 3) 等待 CDP 并跑探针 R1–R7
./probe.sh --attach-timeout 60000

# 4) 结束/下次再启动（已安装的 Windows 与 Pi Desktop 在 windows-storage 卷中保留）
docker compose down
docker compose up -d
```

> 首次启动资源与耗时（本机实测参考）：Windows 11 Pro ISO 下载约 3 分钟（aria2 多连接，37MB/s 级）；
> Windows 自动安装 + OOBE 约 15 分钟（KVM 6 vCPU / 8GB RAM）；Pi Desktop 首次解压数万文件在 Windows Defender
> 开启时非常慢（数分钟以上，期间 VM 交互明显卡顿），`install.bat` 已加入 Defender 排除目录；解压完成后启动秒级。
> 磁盘卷 `windows-storage` 实际占用约 15GB+（64GB 可增长镜像）；容器默认内存 8GB/RAM + 6 vCPU 可在 compose 调整。

## CDP 端口说明（重要）

实测 Windows 版 Electron 与 Linux 一样，`--remote-debugging-port=9333` **只监听 guest 的 `127.0.0.1:9333`**，
即使加 `--remote-debugging-address=0.0.0.0` 也不改绑定地址；dockur 的 NAT 把容器发布端口 DNAT 到 guest 网卡
（172.30.0.2:9333），因此需要在 guest 内做 loopback 转发：

```bat
netsh interface portproxy add v4tov4 listenport=9333 listenaddress=0.0.0.0 connectport=9333 connectaddress=127.0.0.1
netsh advfirewall firewall add rule name="PiDesktopCDP" dir=in action=allow protocol=TCP localport=9333
```

`install.bat` 已自动执行这两条；之后宿主 `127.0.0.1:9333` 可经 dockur DNAT → guest portproxy → Electron CDP 连通。
若在已安装的 VM 中手工启动 Pi Desktop，也需要先执行上述两条（否则 `probe.sh` 会一直等不到 CDP）。

## 已实测（2026-12-29，Windows 11 Pro x64 in Docker Desktop WSL2 + KVM）

- `dockurr/windows:latest` + `VERSION: "11"`：自动下载/安装 Windows 11 Pro 成功；`docker compose up -d` 容器运行、Web 8006 可看桌面、Windows 以 dockur 默认本地用户自动登录。
- `Pi.Desktop-0.26.1.Setup.exe --silent` 安装成功：`%LOCALAPPDATA%\pi_desktop\app-0.26.1\pi-desktop.exe`，Start Menu/桌面快捷方式存在。
- 带 `--remote-debugging-port=9333 --remote-debugging-address=0.0.0.0` 启动 + portproxy 后，宿主 `http://127.0.0.1:9333/json/version` 返回 `PiDesktop/0.26.1 ... Electron/43.7.9`；
  应用首屏在 Windows 11 桌面正常渲染（`Pi Desktop` 窗口，Get Started 页面）。
- `./probe.sh --attach-timeout 60000`：**7 PASS / 0 FAIL**（R1–R7；R7 在 Windows PowerShell/ConPTY 下执行 `echo PI_DESKTOP_PTY_OK` 成功）。
- 应用首次解压任务完成后 userData 位于 `%APPDATA%\Pi Desktop\pi-dist`；二次启动跳过解压。

## 注意

- **必须启用 WSL2 nested virtualization 并加载 kvm 模块**；WSL/Windows 重启后需重跑步骤 2 的 `modprobe`/`mknod`。
- Windows VM 内默认账号由 dockur 创建（自动登录；RDP 凭据见上游 README）；端口 8006/3389/9333 仅绑定宿主 `127.0.0.1`，不要暴露公网。
- 若无 KVM，dockur 支持 `KVM: "N"` 纯 TCG 软件模拟，但会慢约 10 倍，不适合作为测试环境。
- Windows 里包含真实 Windows 用户数据，勿把测试用 API Key 等凭据写入本目录或文档；测试后可通过 `docker compose down -v` 清除 `windows-storage` 卷（会重装 Windows）。
