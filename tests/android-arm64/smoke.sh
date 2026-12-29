#!/usr/bin/env bash
# Android 14 arm64 (Redroid) 测试环境冒烟脚本
#
# 功能：
#   1) 连接并等待 Android 设备启动完成
#   2) 校验 guest 架构 = arm64-v8a、Android 版本 = 14
#   3) 若提供 APK：adb install -r → 启动 MainActivity → 等待 pi-web 就绪 marker（PI_WEB_READY）
#   4) 校验应用进程存活；可选截图（SCREENSHOT_FILE 环境变量）
#
# 用法：
#   ./smoke.sh [apk 路径]
#   ADB_TARGET=127.0.0.1:5555 ./smoke.sh /path/to/pi-desktop-android.apk
#   ANDROID_ADB_PORT=15555 ADB_TARGET=<arm64-host>:15555 ./smoke.sh pi-desktop-android-v0.26.1.apk
#
# 环境变量：
#   ADB_BIN        adb 可执行文件（默认 adb；Windows 可设完整路径 adb.exe）
#   ADB_TARGET     设备地址（默认 127.0.0.1:${ANDROID_ADB_PORT:-5555}）
#   PI_ANDROID_APK 未传位置参数时的 APK 路径
#   SCREENSHOT_FILE 可选：拉取一张应用首屏截图到该本地路径
set -euo pipefail

export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

ADB_BIN="${ADB_BIN:-adb}"
ANDROID_ADB_PORT="${ANDROID_ADB_PORT:-5555}"
ADB_TARGET="${ADB_TARGET:-${ANDROID_ADB_TARGET:-127.0.0.1:${ANDROID_ADB_PORT}}}"
APK="${1:-${PI_ANDROID_APK:-}}"
PKG="top.fellow99.pi.PiDesktopAndroid"
ACTIVITY="$PKG/.MainActivity"

ADB=("$ADB_BIN" -s "$ADB_TARGET")

echo "[android-arm64] adb=$ADB_BIN target=$ADB_TARGET"

"$ADB_BIN" connect "$ADB_TARGET" >/dev/null 2>&1 || true

echo "[android-arm64] 等待设备启动完成（最多 120s）..."
BOOTED=0
for _ in $(seq 1 60); do
  STATE="$("$ADB_BIN" -s "$ADB_TARGET" get-state 2>/dev/null || true)"
  BOOT="$("${ADB[@]}" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
  if [ "$STATE" = "device" ] && [ "$BOOT" = "1" ]; then
    BOOTED=1
    break
  fi
  sleep 2
done
if [ "$BOOTED" != "1" ]; then
  echo "[android-arm64][错误] 设备未在 120s 内就绪（ADB_TARGET=$ADB_TARGET）" >&2
  exit 1
fi

ABI="$("${ADB[@]}" shell getprop ro.product.cpu.abi | tr -d '\r')"
RELEASE="$("${ADB[@]}" shell getprop ro.build.version.release | tr -d '\r')"
SDK="$("${ADB[@]}" shell getprop ro.build.version.sdk | tr -d '\r')"
echo "[android-arm64] 设备就绪：Android $RELEASE (API $SDK) / $ABI"

if [ "$ABI" != "arm64-v8a" ]; then
  echo "[android-arm64][错误] guest ABI 不是 arm64-v8a（实际：$ABI）" >&2
  exit 1
fi
if [ "$RELEASE" != "14" ]; then
  echo "[android-arm64][警告] Android 版本不是 14（实际：$RELEASE）" >&2
fi

if [ -z "$APK" ]; then
  echo "[android-arm64] 未提供 APK，仅完成设备检查（可传 APK 路径或 PI_ANDROID_APK 环境变量）"
  exit 0
fi

if [ ! -f "$APK" ]; then
  echo "[android-arm64][错误] APK 不存在：$APK" >&2
  exit 1
fi

echo "[android-arm64] 安装 APK：$APK"
"${ADB[@]}" install -r "$APK" | tail -3

"${ADB[@]}" logcat -c || true
"${ADB[@]}" shell am force-stop "$PKG" >/dev/null 2>&1 || true
echo "[android-arm64] 启动 $ACTIVITY"
"${ADB[@]}" shell am start -n "$ACTIVITY"

echo "[android-arm64] 等待 pi-web 就绪（日志出现 PI_WEB_READY，最多 90s）..."
READY=0
for _ in $(seq 1 45); do
  if "${ADB[@]}" logcat -d -t 600 2>/dev/null | grep -q "PI_WEB_READY"; then
    READY=1
    break
  fi
  sleep 2
done
if [ "$READY" != "1" ]; then
  echo "[android-arm64][错误] 未在日志中看到 PI_WEB_READY" >&2
  "${ADB[@]}" logcat -d -t 200 2>/dev/null | tail -40 >&2 || true
  exit 1
fi

PID="$("${ADB[@]}" shell pidof "$PKG" 2>/dev/null | tr -d '\r' | awk '{print $1}')"
if [ -z "$PID" ]; then
  echo "[android-arm64][错误] 应用进程未运行" >&2
  exit 1
fi
echo "[android-arm64] 应用已启动：pid=$PID"

if [ -n "${SCREENSHOT_FILE:-}" ]; then
  TMP_REMOTE="/sdcard/android-arm64-smoke.png"
  "${ADB[@]}" shell screencap -p "$TMP_REMOTE"
  "${ADB[@]}" pull "$TMP_REMOTE" "$SCREENSHOT_FILE" >/dev/null
  echo "[android-arm64] 截图已保存：$SCREENSHOT_FILE"
fi

echo "[android-arm64] PASS：设备 Android $RELEASE / $ABI，应用 $PKG 启动并就绪（pid=$PID）"
