# pi-desktop Linux x64 测试环境配置

本目录（**父工程 `pi-workspace/tests/linux-x64`**）是 `pi-desktop` **Linux x64 容器测试环境**的配置目录，
消费通用测试镜像 `fellow99/ubuntu-novnc-cdp:20261229`（源码：`d:\docker-workspace\ubuntu-novnc-cdp\`）。

## 文件

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | 测试容器定义：挂载 `pi-desktop/out/Pi Desktop-linux-x64` 只读到 `/opt/pi-desktop`；发布 `127.0.0.1:6080`（noVNC）与 `127.0.0.1:9333`（CDP）；持久化 `/home/tester` 卷 |
| `probe.sh` | 宿主侧运行 `pi-desktop/scripts/probe-renderer.mjs`（R1–R7）；Windows 宿主自动改在 node 容器内执行（解决 `--cwd` 跨 OS 问题） |

## 前置

1. 本机已有镜像：`docker images | grep ubuntu-novnc-cdp`
   （如需重建：在 `d:\docker-workspace\ubuntu-novnc-cdp\` 执行
   `docker build -t ubuntu-novnc-cdp:latest -t fellow99/ubuntu-novnc-cdp:20261229 .`）
2. 已产出 Linux x64 打包产物：`pi-desktop/out/Pi Desktop-linux-x64/`（`pi-desktop` 工程根 `npm run make`，或 CI 的
   `dist-ubuntu-24.04-x64` zip 解压）；也可用环境变量 `PI_DESKTOP_LINUX_X64_DIR` 指定。

## 用法

```bash
# 启动测试容器
docker compose up -d

# 查看日志
docker compose logs -f

# noVNC 可视化
# 浏览器打开 http://127.0.0.1:6080/vnc.html

# 运行探针（R1–R7）
./probe.sh

# 结束
docker compose down
```

## 注意

- 端口只绑定宿主 `127.0.0.1`：noVNC 无密码、CDP 无鉴权，不要改为 `0.0.0.0`。
- `--no-sandbox` 仅用于隔离的测试容器。
- 首次启动 app 会解压 `pi-dist.tar.gz`（约 2 分钟）；`/home/tester` 用 named volume `pi-desktop-home` 持久化后二次启动免解压。
- 实测 Electron 的 `--remote-debugging-address=0.0.0.0` 不生效（CDP 只监听容器 loopback），宿主 `127.0.0.1:9333` 连不上；`probe.sh` 通过 `node:24` 容器 `--network container:<测试容器>` 共享网络命名空间运行探针（已验证 7 PASS / 0 FAIL）。
- 全新 userData 下 UI 首屏为 Get Started 引导（无 composer），探针 R4 需先进项目页：先用 `?cwd=<工作区路径>` 选择工作区。
- 测试镜像为最小 GUI 镜像（无 git/node/npm/pnpm 等工具链）；依赖外部二进制的桌面能力在本容器内不可用或未验证。
- `probe.sh` 在宿主 node < 22（或缺失）时自动回退到 `node:24` 容器内运行（共享测试容器网络命名空间）。
