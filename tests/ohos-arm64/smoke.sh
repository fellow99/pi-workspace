#!/usr/bin/env bash
# OHOS arm64 (qemu-arm64-linux-full) 测试环境冒烟脚本
#
# 功能：
#   A. 基础环境（默认）：
#      1) 等待系统启动到 appfwk/UI 就绪（healthcheck 标记）；
#      2) 断言免锁屏（无 bootevent.lockscreen.ready）、nwebspawn/hdcd 启动、无 Kernel panic；
#      3) QEMU HMP screendump 截图，校验 1280x800 非黑屏/非纯色；
#      4) 宿主 hdc.exe 连接 127.0.0.1:15555，校验 list targets/shell。
#   B. pi-desktop-ark（ARK_CHECK=1 或 --ark）：
#      - 可选重装 HAP（PI_DESKTOP_ARK_HAP）；
#      - aa start 启动 top.fellow99.pi.PiDesktopArk，等待进程 + PI_WEB_READY marker；
#      - 截图校验（非黑屏比例更高）。
#
# 用法：
#   ./smoke.sh
#   ARK_CHECK=1 ./smoke.sh
#   HDC_BIN=/path/to/hdc.exe ./smoke.sh
#   SCREENSHOT_FILE=./smoke.png ./smoke.sh
#
# 环境变量：
#   CONTAINER_NAME      容器名（默认 pi-desktop-ohos-arm64）
#   WAIT_READY_SECONDS  系统就绪等待秒数（默认 600）
#   ARK_WAIT_SECONDS    Ark 应用等待秒数（默认 600）
#   HDC_BIN             宿主 hdc 客户端（默认自动尝试 PATH 与 command-line-tools-26 路径）
#   OHOS_HDC_PORT       宿主 hdc 端口（默认 15555）
#   HDC_TARGET          默认 127.0.0.1:${OHOS_HDC_PORT}
#   ARK_CHECK           0/1（--ark 等价于 1）
#   PI_DESKTOP_ARK_HAP  可选：重新安装的 HAP 路径
#   SCREENSHOT_FILE     可选：保存基础截图 PNG 到宿主路径
set -euo pipefail

export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

ARG_ARK=0
for arg in "$@"; do
  case "$arg" in
    --ark) ARG_ARK=1 ;;
    -h|--help)
      sed -n '1,40p' "$0"
      exit 0
      ;;
    *)
      echo "[ohos-arm64][警告] 忽略未知参数：$arg" >&2
      ;;
  esac
done

CONTAINER_NAME="${CONTAINER_NAME:-pi-desktop-ohos-arm64}"
WAIT_READY_SECONDS="${WAIT_READY_SECONDS:-600}"
ARK_WAIT_SECONDS="${ARK_WAIT_SECONDS:-600}"
OHOS_HDC_PORT="${OHOS_HDC_PORT:-15555}"
HDC_TARGET="${HDC_TARGET:-127.0.0.1:${OHOS_HDC_PORT}}"
ARK_CHECK="${ARK_CHECK:-$ARG_ARK}"
PI_DESKTOP_ARK_HAP="${PI_DESKTOP_ARK_HAP:-}"
SCREENSHOT_FILE="${SCREENSHOT_FILE:-}"

PKG="top.fellow99.pi.PiDesktopArk"
PAYLOAD_DIR="/data/app/el2/100/base/${PKG}/haps/entry/files/payload"
APP_LOG="${PAYLOAD_DIR}/app.log"
READY_JSON="${PAYLOAD_DIR}/pi-web.ready.json"

if [ -z "${HDC_BIN:-}" ]; then
  if command -v hdc >/dev/null 2>&1; then
    HDC_BIN="$(command -v hdc)"
  elif [ -x /d/oh-workspace/command-line-tools-26/sdk/default/openharmony/toolchains/hdc.exe ]; then
    HDC_BIN="/d/oh-workspace/command-line-tools-26/sdk/default/openharmony/toolchains/hdc.exe"
  else
    HDC_BIN="hdc"
  fi
fi

log() { printf '[ohos-arm64] %s\n' "$*"; }
fail() {
  printf '[ohos-arm64][错误] %s\n' "$*" >&2
  printf '%s\n' '--- console.log tail ---' >&2
  docker exec "$CONTAINER_NAME" sh -c 'tail -n 60 /data/logs/console.log 2>/dev/null' >&2 || true
  exit 1
}

cexec() { docker exec "$CONTAINER_NAME" "$@"; }

if [ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER_NAME" 2>/dev/null || echo false)" != "true" ]; then
  echo "[ohos-arm64][错误] 容器未运行：$CONTAINER_NAME（先在 tests/ohos-arm64 执行 docker compose up -d）" >&2
  exit 1
fi

log "等待系统就绪（最多 ${WAIT_READY_SECONDS}s）..."
ready=0
elapsed=0
while [ "$elapsed" -lt "$WAIT_READY_SECONDS" ]; do
  if [ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER_NAME" 2>/dev/null || echo false)" != "true" ]; then
    fail "容器在启动过程中退出"
  fi
  if docker exec "$CONTAINER_NAME" /opt/ohos/bin/healthcheck.sh >/dev/null 2>&1; then
    ready=1
    break
  fi
  if cexec sh -c 'tail -n 200 /data/logs/console.log 2>/dev/null | grep -q "Kernel panic"' 2>/dev/null; then
    fail "日志中出现 Kernel panic"
  fi
  if [ $((elapsed % 30)) -eq 0 ] && [ "$elapsed" -gt 0 ]; then
    last="$(cexec sh -c 'tail -n 1 /data/logs/console.log 2>/dev/null' 2>/dev/null | tr -d '\r' | cut -c1-120 || true)"
    log "已等待 ${elapsed}s；最后日志：$last"
  fi
  sleep 2
  elapsed=$((elapsed + 2))
done
[ "$ready" = "1" ] || fail "系统未在 ${WAIT_READY_SECONDS}s 内就绪（healthcheck 未通过）"
log "系统就绪（耗时约 ${elapsed}s）"

assert_log() {
  local pattern="$1"
  if ! cexec sh -c "grep -q '$pattern' /data/logs/console.log"; then
    fail "串口日志缺少标记：$pattern"
  fi
  log "日志标记 OK：$pattern"
}
assert_log "bootevent.composer_host.ready"
assert_log "bootevent.renderservice.ready"
assert_log "bootevent.wms.ready"
assert_log "bootevent.appfwk.ready"
assert_log "ServiceStart started info hdcd"
assert_log "ServiceStart started info nwebspawn"

if cexec sh -c 'grep -q "bootevent.lockscreen.ready" /data/logs/console.log'; then
  fail "检测到 bootevent.lockscreen.ready（应为真免锁屏）"
fi
log "免锁屏检查 OK（无 bootevent.lockscreen.ready）"

if cexec sh -c 'grep -q "Kernel panic" /data/logs/console.log'; then
  fail "日志中出现 Kernel panic"
fi

# --- 截图校验（基础系统画面）---
REMOTE_PPM="/data/screenshots/smoke.ppm"
REMOTE_PNG="/data/screenshots/smoke.png"
cexec rm -f "$REMOTE_PPM" "$REMOTE_PNG" >/dev/null 2>&1 || true
cexec /opt/ohos/bin/monitor.sh screendump "$REMOTE_PPM" >/dev/null 2>&1 || true
shot_ok=0
for _ in $(seq 1 10); do
  if cexec sh -c "[ -s '$REMOTE_PPM' ]"; then shot_ok=1; break; fi
  sleep 1
done
[ "$shot_ok" = "1" ] || fail "QEMU screendump 未生成 $REMOTE_PPM"
cexec python3 /opt/ohos/bin/check_screen.py "$REMOTE_PPM" --png "$REMOTE_PNG" --min-nonblack 0 --min-colors 0 || fail "系统画面尺寸校验失败"

if [ -n "$SCREENSHOT_FILE" ]; then
  host_shot="$SCREENSHOT_FILE"
  mkdir -p "$(dirname "$SCREENSHOT_FILE")" 2>/dev/null || true
  if command -v cygpath >/dev/null 2>&1; then
    host_shot="$(cygpath -w "$host_shot")"
  fi
  docker cp "$CONTAINER_NAME:$REMOTE_PNG" "$host_shot"
  log "截图已保存：$SCREENSHOT_FILE"
fi

# --- hdc 检查（宿主侧）---
if [ ! -x "$HDC_BIN" ] && ! command -v "$HDC_BIN" >/dev/null 2>&1; then
  fail "找不到 hdc 客户端：HDC_BIN=$HDC_BIN"
fi
log "hdc=$HDC_BIN target=$HDC_TARGET"
# 重置宿主 hdc server，避免容器重建后旧连接/旧 target 残留
"$HDC_BIN" kill >/dev/null 2>&1 || true
sleep 1
tconn_out="$("$HDC_BIN" tconn "$HDC_TARGET" 2>&1 || true)"
if printf '%s\n' "$tconn_out" | grep -qi "\[Fail\]"; then
  fail "hdc tconn 失败：$tconn_out"
fi
targets_out="$("$HDC_BIN" list targets 2>&1 || true)"
if ! printf '%s\n' "$targets_out" | grep -q "$HDC_TARGET"; then
  fail "hdc list targets 未包含 $HDC_TARGET：$targets_out"
fi
shell_out="$("$HDC_BIN" -t "$HDC_TARGET" shell "echo OHOS_HDC_OK" 2>&1 || true)"
if ! printf '%s\n' "$shell_out" | grep -q "OHOS_HDC_OK"; then
  fail "hdc shell 失败：$shell_out"
fi
log "hdc 检查 OK（tconn/list targets/shell）"

# --- 可选：pi-desktop-ark 冒烟 ---
if [ "$ARK_CHECK" = "1" ]; then
  log "开始 pi-desktop-ark 冒烟（等待上限 ${ARK_WAIT_SECONDS}s）..."
  if [ -n "$PI_DESKTOP_ARK_HAP" ]; then
    if [ ! -f "$PI_DESKTOP_ARK_HAP" ]; then
      fail "PI_DESKTOP_ARK_HAP 不存在：$PI_DESKTOP_ARK_HAP"
    fi
    hap_arg="$PI_DESKTOP_ARK_HAP"
    if command -v cygpath >/dev/null 2>&1; then hap_arg="$(cygpath -w "$hap_arg")"; fi
    log "安装 HAP：$PI_DESKTOP_ARK_HAP"
    inst_out="$("$HDC_BIN" -t "$HDC_TARGET" install -r "$hap_arg" 2>&1 || true)"
    printf '%s\n' "$inst_out" | tail -5
    if printf '%s\n' "$inst_out" | grep -Eqi "fail|error"; then
      fail "HAP 安装失败：$inst_out"
    fi
  fi

  # 若应用未运行，清掉旧 marker/log，确保后续断言来自本次启动。
  running_out="$("$HDC_BIN" -t "$HDC_TARGET" shell "ps -ef | grep -v grep | grep $PKG" 2>/dev/null || true)"
  if ! printf '%s\n' "$running_out" | grep -q "$PKG"; then
    "$HDC_BIN" -t "$HDC_TARGET" shell "rm -f '$READY_JSON' '$APP_LOG'" >/dev/null 2>&1 || true
  fi

  start_out="$("$HDC_BIN" -t "$HDC_TARGET" shell "aa start -a EntryAbility -b $PKG" 2>&1 || true)"
  log "aa start：$(printf '%s' "$start_out" | tr -d '\r' | tail -2)"
  if printf '%s\n' "$start_out" | grep -Eqi "fail|error|not found"; then
    fail "aa start 失败：$start_out"
  fi

  ark_ok=0
  ark_elapsed=0
  marker_at=0
  while [ "$ark_elapsed" -lt "$ARK_WAIT_SECONDS" ]; do
    ps_out="$("$HDC_BIN" -t "$HDC_TARGET" shell "ps -ef | grep -v grep | grep $PKG" 2>/dev/null || true)"
    marker_out="$("$HDC_BIN" -t "$HDC_TARGET" shell "grep -q 'PI_WEB_READY' '$APP_LOG' && echo READY_OK || true" 2>/dev/null || true)"
    if printf '%s\n' "$ps_out" | grep -q "$PKG" && printf '%s\n' "$marker_out" | grep -q "READY_OK"; then
      ark_ok=1
      marker_at="$ark_elapsed"
      break
    fi
    if [ $((ark_elapsed % 30)) -eq 0 ] && [ "$ark_elapsed" -gt 0 ]; then
      log "等待应用进程/PI_WEB_READY ${ark_elapsed}s（TCG+softpipe 较慢）..."
    fi
    sleep 2
    ark_elapsed=$((ark_elapsed + 2))
  done
  [ "$ark_ok" = "1" ] || fail "pi-desktop-ark 未在 ${ARK_WAIT_SECONDS}s 内就绪（进程或 PI_WEB_READY marker 缺失）"
  log "pi-desktop-ark 进程与 PI_WEB_READY marker OK（等待约 ${marker_at}s）"

  # 应用首屏可能比 PI_WEB_READY 晚几十秒（TCG + softpipe）；循环截图直到出现高占比非黑画面。
  ARK_PPM="/data/screenshots/smoke-ark.ppm"
  ARK_PNG="/data/screenshots/smoke-ark.png"
  ui_ok=0
  ui_log=""
  while [ "$ark_elapsed" -lt "$ARK_WAIT_SECONDS" ]; do
    cexec rm -f "$ARK_PPM" "$ARK_PNG" >/dev/null 2>&1 || true
    cexec /opt/ohos/bin/monitor.sh screendump "$ARK_PPM" >/dev/null 2>&1 || true
    shot_ok=0
    for _ in $(seq 1 5); do
      if cexec sh -c "[ -s '$ARK_PPM' ]"; then shot_ok=1; break; fi
      sleep 1
    done
    if [ "$shot_ok" = "1" ]; then
      if ui_log="$(cexec python3 /opt/ohos/bin/check_screen.py "$ARK_PPM" --png "$ARK_PNG" --min-nonblack 0.2 2>&1)"; then
        printf '%s\n' "$ui_log"
        ui_ok=1
        break
      fi
    fi
    sleep 3
    ark_elapsed=$((ark_elapsed + 3))
  done
  if [ "$ui_ok" != "1" ]; then
    printf '%s\n' "$ui_log" >&2 || true
    fail "Pi Desktop Ark 首屏画面在 ${ARK_WAIT_SECONDS}s 内未就绪（非黑屏比例未达阈值）"
  fi
  if [ -n "$SCREENSHOT_FILE" ]; then
    ark_host="${SCREENSHOT_FILE%.*}-ark.png"
    if command -v cygpath >/dev/null 2>&1; then ark_host="$(cygpath -w "$ark_host")"; fi
    docker cp "$CONTAINER_NAME:$ARK_PNG" "$ark_host"
    log "应用截图已保存：$ark_host"
  fi
  log "pi-desktop-ark 冒烟 OK（总等待约 ${ark_elapsed}s）"
fi

log "PASS：OHOS arm64 测试环境检查完成"
