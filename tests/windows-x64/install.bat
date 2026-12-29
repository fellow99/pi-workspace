@echo off
rem Pi Desktop Windows x64 OEM install script (run by dockur/windows at first logon).
rem Place next to Pi.Desktop-*.Setup.exe in the shared folder (mounted to /shared and /oem).
setlocal
set "LOG=C:\OEM\install.log"
echo [%DATE% %TIME%] OEM install start > "%LOG%"

rem Exclude Pi Desktop directories from Windows Defender realtime scanning (speeds up first dist extraction)
powershell -NoProfile -Command "Add-MpPreference -ExclusionPath '%APPDATA%\Pi Desktop'" >> "%LOG%" 2>&1
powershell -NoProfile -Command "Add-MpPreference -ExclusionPath '%LOCALAPPDATA%\pi_desktop'" >> "%LOG%" 2>&1

set "SETUP="
for %%F in ("C:\OEM\Pi.Desktop-*.Setup.exe" "Z:\Shared\Pi.Desktop-*.Setup.exe") do (
  if not defined SETUP set "SETUP=%%~fF"
)

if exist "%LOCALAPPDATA%\pi_desktop\Update.exe" goto launch
if not defined SETUP (
  echo [%DATE% %TIME%] Setup.exe not found >> "%LOG%"
  goto launch
)

echo [%DATE% %TIME%] Installing "%SETUP%" >> "%LOG%"
start /wait "" "%SETUP%" --silent
echo [%DATE% %TIME%] Setup process returned %ERRORLEVEL% >> "%LOG%"

rem Squirrel Setup may return before Update.exe finishes; wait up to 180s for install to land
set /a tries=0
:waitinstall
if exist "%LOCALAPPDATA%\pi_desktop\Update.exe" goto launch
set /a tries+=1
if %tries% geq 90 goto launch
ping -n 3 127.0.0.1 >nul
goto waitinstall

:launch
if exist "%LOCALAPPDATA%\pi_desktop\Update.exe" (
  echo [%DATE% %TIME%] Update.exe present >> "%LOG%"
) else (
  echo [%DATE% %TIME%] Update.exe missing >> "%LOG%"
)

rem Electron CDP binds guest loopback only on Windows; expose it on guest NIC via portproxy
rem so dockur DNAT (container 9333 -> guest eth0:9333) can reach Electron CDP.
netsh interface portproxy delete v4tov4 listenport=9333 listenaddress=0.0.0.0 >nul 2>&1
netsh interface portproxy add v4tov4 listenport=9333 listenaddress=0.0.0.0 connectport=9333 connectaddress=127.0.0.1 >> "%LOG%" 2>&1
netsh advfirewall firewall add rule name="PiDesktopCDP" dir=in action=allow protocol=TCP localport=9333 >> "%LOG%" 2>&1

taskkill /IM pi-desktop.exe /F >> "%LOG%" 2>&1
for /d %%D in ("%LOCALAPPDATA%\pi_desktop\app-*") do (
  if exist "%%D\pi-desktop.exe" (
    echo [%DATE% %TIME%] Launching "%%D\pi-desktop.exe" >> "%LOG%"
    start "" "%%D\pi-desktop.exe" --remote-debugging-port=9333 --remote-debugging-address=0.0.0.0
  )
)
endlocal
exit /b 0
