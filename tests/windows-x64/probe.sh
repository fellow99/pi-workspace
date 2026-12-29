#!/usr/bin/env bash
# pi-desktop Windows x64 测试环境探针（dockur/windows Windows 11 VM）
#
# 功能：
#   1) 确认测试容器在运行
#   2) 等待 Windows 内 Pi Desktop 的 CDP 端口（默认 127.0.0.1:9333）就绪
#   3) 运行 pi-desktop/scripts/probe-renderer.mjs（R1–R7）
#
# 前置：
#   - 宿主 Docker Desktop（WSL2）已启用 KVM 并挂载 /dev/kvm、/dev/net/tun（见 README）
#   - 容器已启动且 Windows 自动安装完成、OEM 安装的 Pi Desktop 已带
#     --remote-debugging-port=9333 --remote-debugging-address=0.0.0.0 启动
#   - 宿主 Node >= 22（提供 fetch/WebSocket）
#
# 用法：
#   ./probe.sh
#   DEBUG_PORT=9333 WAIT_CDP_SECONDS=1200 ./probe.sh --attach-timeout 60000
#   PROBE_CWD=C:/Windows/Temp ./probe.sh    # Windows 内可写目录（探针 R7 PTY 用）
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# pi-workspace/tests/windows-x64 → pi-workspace/pi-desktop
ROOT="$(cd "$HERE/../../pi-desktop" && pwd)"

export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

DEBUG_PORT="${DEBUG_PORT:-9333}"
CONTAINER_NAME="${CONTAINER_NAME:-pi-desktop-windows-x64}"
WAIT_CDP_SECONDS="${WAIT_CDP_SECONDS:-1800}"
PROBE_CWD="${PROBE_CWD:-C:/Windows/Temp}"

if command -v docker >/dev/null 2>&1; then
  if ! docker inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
    echo "[windows-x64][错误] 容器 '$CONTAINER_NAME' 不存在（先在 tests/windows-x64 执行 docker compose up -d）" >&2
    exit 1
  fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER_NAME")" != "true" ]; then
    echo "[windows-x64][错误] 容器 '$CONTAINER_NAME' 未运行" >&2
    exit 1
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[windows-x64][错误] 宿主缺少 node（探针需要 Node >= 22）" >&2
  exit 1
fi
NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [ "${NODE_MAJOR:-0}" -lt 22 ]; then
  echo "[windows-x64][错误] 宿主 node $(node -v) 过旧（探针需要 Node >= 22）" >&2
  exit 1
fi

echo "[windows-x64] 等待 Windows 内 Pi Desktop CDP 就绪（127.0.0.1:${DEBUG_PORT}，最多 ${WAIT_CDP_SECONDS}s）..."
READY=0
ELAPSED=0
while [ "$ELAPSED" -lt "$WAIT_CDP_SECONDS" ]; do
  if curl -fsS --max-time 3 "http://127.0.0.1:${DEBUG_PORT}/json/version" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 5
  ELAPSED=$((ELAPSED + 5))
done
if [ "$READY" != "1" ]; then
  echo "[windows-x64][错误] CDP 端口 ${DEBUG_PORT} 在 ${WAIT_CDP_SECONDS}s 内未就绪" >&2
  echo "  - 可打开 http://127.0.0.1:8006/ 查看 Windows 安装/桌面进度" >&2
  echo "  - 或查看容器日志：docker logs ${CONTAINER_NAME}" >&2
  exit 1
fi
echo "[windows-x64] CDP 就绪。"

cd "${ROOT}"
exec node scripts/probe-renderer.mjs --debug-port "${DEBUG_PORT}" --cwd "${PROBE_CWD}" "$@"
