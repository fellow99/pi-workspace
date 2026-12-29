# pi-desktop Linux arm64 测试环境配置

本目录（**父工程 `pi-workspace/tests/linux-arm64`**）是 `pi-desktop` **Linux arm64 容器测试环境**的配置目录，
消费通用测试镜像 `fellow99/ubuntu-novnc-cdp:20261229-arm64`（源码：`d:\docker-workspace\ubuntu-novnc-cdp\`）。
结构与 `../linux-x64/` 对称，仅镜像架构、端口、容器名与产物路径不同。

## 文件

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | 测试容器定义：`platform: linux/arm64`；挂载 `pi-desktop/out/Pi Desktop-linux-arm64` 只读到 `/opt/pi-desktop`；宿主发布 `127.0.0.1:6081`（noVNC，容器内仍是 6080）与 `127.0.0.1:9334`（占位，CDP 映射实际不生效）；持久化 `/home/tester` 卷 |
| `probe.sh` | 宿主侧运行 `pi-desktop/scripts/probe-renderer.mjs`（R1–R7）；Windows 宿主自动改在 node 容器内执行（共享测试容器网络命名空间） |

## 前置

1. 本机已有 arm64 镜像：`docker images | grep ubuntu-novnc-cdp`
   - 需要 `fellow99/ubuntu-novnc-cdp:20261229-arm64`（本机已构建，约 747 MB）
   - amd64 宿主下可经 Docker Desktop Buildx + QEMU 构建/运行：
     ```bash
     # 在 d:\docker-workspace\ubuntu-novnc-cdp\ 下执行（首次约 9–10 分钟）
     docker buildx build --platform linux/arm64 \
       -t fellow99/ubuntu-novnc-cdp:20261229-arm64 \
       -t ubuntu-novnc-cdp:arm64 --load .
     ```
2. 已产出 Linux arm64 打包产物：`pi-desktop/out/Pi Desktop-linux-arm64/`
   （在 arm64 构建机/CI 的 `ubuntu-24.04-arm` 上 `npm run make`，或解压 CI `dist-Linux-ARM64` / 发布页 arm64 zip）；
   也可用环境变量 `PI_DESKTOP_LINUX_ARM64_DIR` 指定产物目录。

## 用法

```bash
# 启动测试容器
docker compose up -d

# 查看日志
docker compose logs -f

# noVNC 可视化
# 浏览器打开 http://127.0.0.1:6081/vnc.html

# 运行探针（R1–R7）
./probe.sh --attach-timeout 180000

# 结束
docker compose down
```

## 与 linux-x64 的差异

| 项 | linux-x64 | linux-arm64 |
|---|---|---|
| 镜像 | `fellow99/ubuntu-novnc-cdp:20261229`（amd64） | `fellow99/ubuntu-novnc-cdp:20261229-arm64`（arm64） |
| compose `platform` | 默认（amd64） | `linux/arm64` |
| 容器名 | `pi-desktop-linux-x64` | `pi-desktop-linux-arm64` |
| 宿主 noVNC 端口 | `127.0.0.1:6080` | `127.0.0.1:6081`（容器内仍 6080） |
| 宿主 CDP 映射端口 | `127.0.0.1:9333`（映射实际无效，探针走共享网络） | `127.0.0.1:9334`（同上） |
| 挂载产物默认相对路径 | `../../pi-desktop/out/Pi Desktop-linux-x64` | `../../pi-desktop/out/Pi Desktop-linux-arm64` |
| 运行态 | 原生 amd64 | amd64 宿主上经 QEMU 模拟（较慢）；native arm64 宿主为原生 |

## 注意

- 端口只绑定宿主 `127.0.0.1`：noVNC 无密码、CDP 无鉴权，不要改为 `0.0.0.0`。
- `--no-sandbox` 仅用于隔离的测试容器。
- 本机 amd64 宿主上 arm64 容器由 QEMU 模拟，Electron/Xvfb 会比 x64 慢很多；`probe.sh --attach-timeout` 建议放宽（如 180000）。
- 首次启动 app 会解压 `pi-dist.tar.gz`（QEMU 下更慢）；`/home/tester` 用 named volume `linux-arm64_pi-desktop-home` 持久化后二次启动免解压。
- 实测 Electron 的 `--remote-debugging-address=0.0.0.0` 不生效（CDP 只监听容器 loopback），宿主 `127.0.0.1:9334` 连不上；`probe.sh` 通过 `node:24` 容器 `--network container:pi-desktop-linux-arm64` 共享网络命名空间运行探针。
- 全新 userData 下 UI 首屏为 Get Started 引导（无 composer），探针 R4 需先进项目页：先用 `?cwd=<工作区路径>` 选择工作区。
- 测试镜像为最小 GUI 镜像（无 git/node/npm/pnpm 等工具链）；依赖外部二进制的桌面能力在本容器内不可用或未验证。
- **arm64 应用测试必须在 native arm64 Docker 宿主上运行**：实测在 Windows Docker Desktop（amd64）上用 QEMU 跑 arm64 Electron，渲染进程会崩溃（`Renderer process launch-failed` / `qemu: uncaught target signal 5 (Trace/breakpoint trap)`，加 `--in-process-gpu`/`--single-process`/`--no-zygote` 均无效）；amd64 宿主上的 arm64 镜像只适合验证显示栈/noVNC 冒烟。
- 已在 native arm64 Docker 宿主上验证：`dist-Linux-ARM64` CI 产物解压部署 → 基本功能（DeepSeek Key/工作区/文本对话/图片分析）+ `probe.sh` **7 PASS / 0 FAIL**；容器内 `uname -m=aarch64`、重启后跳过解压并保留会话。
- compose 已显式置空 `http_proxy/https_proxy/HTTP_PROXY/HTTPS_PROXY` 并设置 loopback `NO_PROXY`，避免 Docker 宿主配置的失效代理被注入容器导致模型请求失败。
- `probe.sh` 在宿主 node < 22（或缺失）时自动回退到 `node:24` 容器内运行（共享测试容器网络命名空间）。
