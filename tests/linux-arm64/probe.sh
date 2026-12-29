#!/usr/bin/env bash
# 宿主侧运行 probe-renderer.mjs（R1–R7）—— Linux arm64 测试容器
#
# 说明：
#   - probe-renderer 会对 --cwd 做 path.resolve()，并把结果传给容器内 /api/terminal。
#     Linux/macOS 宿主可直接传容器内存在的路径（默认 /tmp）。
#     Windows 宿主 resolve 会得到盘符路径（D:\...），容器内不存在 → R7 会失败，
#     因此在 Windows（Git Bash/MSYS/Cygwin）上改为在 Linux node 容器内运行探针，
#     并通过 --network container:<测试容器> 共享网络命名空间（127.0.0.1:9333 即测试容器）。
#     （即使测试容器是 arm64 模拟运行，共享网络命名空间的 amd64 node 容器也可连通；
#       Windows 默认 NODE_IMAGE=node:24 为宿主 amd64，跑探针更快。）
#
# 用法：
#   ./probe.sh                 # 默认 CDP 端口 9333（容器内端口，不是宿主映射端口）
#   DEBUG_PORT=9333 ./probe.sh --attach-timeout 180000
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# pi-workspace/tests/linux-arm64 → pi-workspace/pi-desktop
ROOT="$(cd "$HERE/../../pi-desktop" && pwd)"

export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

DEBUG_PORT="${DEBUG_PORT:-9333}"
CONTAINER_NAME="${CONTAINER_NAME:-pi-desktop-linux-arm64}"
NODE_IMAGE="${NODE_IMAGE:-node:24}"

USE_NODE_CONTAINER=0
case "$(uname -s 2>/dev/null || echo unknown)" in
  MINGW*|MSYS*|CYGWIN*|Windows_NT*)
    # Windows 宿主：必须经 Linux node 容器跑探针（--cwd 盘符路径问题）
    USE_NODE_CONTAINER=1
    ;;
  *)
    # Linux/macOS：宿主 node >= 22 可直接跑；版本过低/缺失时回退到 node 容器
    if ! command -v node >/dev/null 2>&1; then
      USE_NODE_CONTAINER=1
    else
      NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
      [ "${NODE_MAJOR:-0}" -ge 22 ] || USE_NODE_CONTAINER=1
    fi
    ;;
esac

if [ "$USE_NODE_CONTAINER" = "1" ]; then
  # 在 Linux node 容器内跑探针（共享测试容器网络，cwd=/tmp 在容器内有效）
  exec docker run --rm \
    --network "container:${CONTAINER_NAME}" \
    -v "${ROOT}/scripts:/scripts:ro" \
    "${NODE_IMAGE}" \
    node /scripts/probe-renderer.mjs --debug-port "${DEBUG_PORT}" --cwd /tmp "$@"
fi

# 宿主 node >= 22：直接运行
exec node "${ROOT}/scripts/probe-renderer.mjs" --debug-port "${DEBUG_PORT}" --cwd /tmp "$@"
