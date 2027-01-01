# OHOS arm64 测试环境配置（Docker + QEMU + qemu-arm64-linux-full）

本目录（父工程 `D:\pi-workspace\tests\ohos-arm64`）是 `qemu-arm64-linux-full`（OpenHarmony-6.1-LTS，arm64）的 Docker 测试环境配置。
结构与 `../android-arm64/` 对称。

镜像构建源：`D:\docker-workspace\ohos-arm64-qemu\`（基于 `D:\oh-workspace\qemu-arm64-linux-full\images\` 的最终注入镜像，含真免锁屏、ArkWeb、Mesa 软件 GL、hdc TCP；**2027-01-01 起镜像为 2.0G 干净 userdata，不含预装 PiDesktopArk**，测试前需安装 HAP：QEMU 仅接受 OpenHarmony 自签 profile/HAP，不使用绑定物理机 UDID 的 DevEco 调试 profile；首次 TCG 解包约 5.5 min 可能超过 app 180s 启动等待，二次启动可正常进首屏）。

## 文件

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | 启动 `pi-desktop-ohos-arm64` 容器；端口仅绑宿主回环（noVNC 6082 / hdc 15555）；命名卷 `ohos-data:/data` |
| `smoke.sh` | 宿主侧冒烟：等待系统就绪、断言免锁屏/nwebspawn/hdcd、screendump 校验、hdc 连接/shell；`ARK_CHECK=1` 追加 PiDesktopArk 启动/首屏检查 |
| `README.md` | 本文件 |

## 前置

1. 已构建镜像：`fellow99/ohos-arm64-qemu:6.1-lts`（或 `:latest`）
   - 重新构建见 `D:\docker-workspace\ohos-arm64-qemu\README.md`；**只复制 7 个最终镜像文件**，不要带入截图/日志/pid/images_prev。
2. Docker Desktop 可用内存建议 ≥ 6–8GB（QEMU `-m 4096` + 容器开销）。
3. 宿主 `hdc.exe`：默认自动尝试 PATH 与
   `D:\oh-workspace\command-line-tools-26\sdk\default\openharmony\toolchains\hdc.exe`
   也可用环境变量 `HDC_BIN` 指定。
4. 端口未被占用：`6082`（noVNC）、`15555`（hdc）；可用 `OHOS_NOVNC_PORT` / `OHOS_HDC_PORT` 覆盖。

## 用法

```bash
cd /d/pi-workspace/tests/ohos-arm64

# 1) 启动容器
docker compose up -d
docker ps --filter name=pi-desktop-ohos-arm64
# 首次启动 TCG 约 1–3 分钟，等待 healthy：
docker inspect -f '{{.State.Health.Status}}' pi-desktop-ohos-arm64

# 2) noVNC 查看界面
# 浏览器打开：http://127.0.0.1:6082/vnc.html

# 3) 基础环境冒烟（免锁屏启动/nwebspawn/hdcd/hdc/截图）
./smoke.sh
SCREENSHOT_FILE=./smoke.png ./smoke.sh

# 4) 追加 pi-desktop-ark 冒烟（使用 golden userdata 已安装的 app）
ARK_CHECK=1 ./smoke.sh

# 可选：重新安装 HAP 后测试（只读挂载或传宿主路径）
PI_DESKTOP_ARK_HAP=/d/oh-workspace/qemu-arm64-linux-full/scripts/pi-desktop-ark-release-signed.hap \
  ARK_CHECK=1 ./smoke.sh

# 5) 结束 / 重置
docker compose down            # 保留 /data（overlays/logs/screenshots）
FORCE_RESET=1 docker compose up -d --force-recreate   # 重置到黄金基线
docker compose down -v         # 清空 /data 卷
```

## 手动操作（hdc/VNC/日志）

```bash
# hdc（宿主侧；Git Bash 建议先 MSYS_NO_PATHCONV=1）
HDC="/d/oh-workspace/command-line-tools-26/sdk/default/openharmony/toolchains/hdc.exe"
"$HDC" tconn 127.0.0.1:15555
"$HDC" -t 127.0.0.1:15555 shell "uname -a"

# 启动/查看 PiDesktopArk
"$HDC" -t 127.0.0.1:15555 shell "aa start -a EntryAbility -b top.fellow99.pi.PiDesktopArk"
"$HDC" -t 127.0.0.1:15555 shell "ps -ef | grep PiDesktopArk"
"$HDC" -t 127.0.0.1:15555 shell \
  "tail -20 /data/app/el2/100/base/top.fellow99.pi.PiDesktopArk/haps/entry/files/payload/app.log"

# 清理 hdc 连接
"$HDC" tconn 127.0.0.1:15555 -remove

# 串口日志 / 截图（容器内）
docker exec pi-desktop-ohos-arm64 tail -n 80 /data/logs/console.log
docker exec pi-desktop-ohos-arm64 /opt/ohos/bin/monitor.sh screendump /data/screenshots/shot.ppm
docker exec pi-desktop-ohos-arm64 python3 /opt/ohos/bin/check_screen.py /data/screenshots/shot.ppm
```

## 当前已验证能力（2027-01-01 实测）

- 镜像：`fellow99/ohos-arm64-qemu:6.1-lts`（/`:latest`）7.49GB，`runtime` 451MB；容器 QEMU 8.2.2；QCOW2 四盘覆盖层工作正常。
- 真免锁屏启动；`bootevent.composer_host.ready` / `renderservice.ready` / `wms.ready` / `appfwk.ready`；`nwebspawn`、`hdcd` 启动；无 `bootevent.lockscreen.ready`。
- 实测系统就绪（healthcheck = `bootevent.appfwk.ready`）：首次/重置约 132s，普通重启约 70–96s；`docker stop -t 30` 约 2s 退出；`docker compose restart` 后覆盖层复用可再次就绪。
- QEMU HMP `screendump` 输出 1280×800：基础空闲画面可能为黑屏或 Tux boot logo（`nonblack_ratio≈0.0003–0.0115`），基础 smoke 只校验尺寸；应用首屏 `nonblack_ratio≈0.9997–0.9999` / 272–275 colors。noVNC `http://127.0.0.1:6082/vnc.html` 返回 HTTP 200。
- hdc TCP：容器 5555 → 宿主 `127.0.0.1:15555`；`tconn`/`list targets`/`shell` 可用（`hdc.exe 3.2.0f`）。
- `pi-desktop-ark`：golden userdata 已含已安装的 `top.fellow99.pi.PiDesktopArk`、已解包 payload 与 `.ready` marker；`./smoke.sh` 基础 PASS；`ARK_CHECK=1 ./smoke.sh` 在重置/重启基线后冷启动实测约 58–66s 等待到进程 + `PI_WEB_READY`，并循环校验首屏截图 `nonblack_ratio≈0.9997–0.9999`（证据：`D:\oh-workspace\qemu-arm64-linux-full\logs\docker-smoke-*.png`）。
- QEMU TCG + Mesa softpipe 较慢：健康检查以 `bootevent.appfwk.ready` 为准（`bootevent.wms.fullscreen.ready` 只在应用全屏窗口出现后置位，不作为系统就绪标记）；首次 payload 解包约 3 分钟（golden userdata 已解包则 skip）。
- 注意：`smoke.sh` 在 hdc 检查开始会执行 `hdc kill` 重置宿主 hdc server，避免容器重建后旧连接/旧 target 残留；若你并行使用其他 hdc 会话，需检查后重新 `tconn`。

## 限制与注意

- 仅支持 amd64 Docker Desktop + QEMU TCG；不支持 `/dev/kvm`/`privileged`；不适用于 `pi-desktop-hos`（未适配）。
- golden 镜像只读内置（容器内 `/opt/ohos/images/*` 为 0444，`userdata.img` SHA-256 `dd6e806943adfc36550e07402082ef154c29c39d35aab8b39a66e322dc8040d7` 运行前后不变）；`/data/overlays` QCOW2 覆盖层保存运行期修改；`FORCE_RESET=1` 回到“已装 PiDesktopArk + payload 已解包”的黄金基线，不是裸系统。
- 串口 debug（`zz_dbg.cfg`）日志较大，启动时会轮转保留 `console.prev.log`；大日志/截图不要提交入库。
- 端口只绑宿主 `127.0.0.1`：noVNC 与 hdc 均无鉴权，切勿暴露到局域网/公网。
- 若 hdc 连接异常（`need connect-key` / target mismatch）：执行 `hdc kill` 后重新 `hdc tconn 127.0.0.1:15555`（smoke 已自动处理）；若仍失败检查 compose 端口映射/QEMU `hostfwd`（容器内监听 0.0.0.0:5555，宿主仅映射 127.0.0.1:15555）。
- 若 QCOW2 兼容异常，记录日志并按 `构建docker-ohos.md` 的回退方案处理；不要直接写 golden 镜像文件。
