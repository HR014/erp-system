@echo off
setlocal
set "ERP_BOOT_SCRIPT=%~dp0Start_Malgudi_AutoBoot.ps1"
if /i "%~1"=="--install" (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%ERP_BOOT_SCRIPT%" -Install -HubPath "%~2"
) else (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%ERP_BOOT_SCRIPT%" -HubPath "%~1"
)
exit /b %errorlevel%
