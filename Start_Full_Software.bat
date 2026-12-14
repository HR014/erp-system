@echo off
setlocal
title Malgudi ERP + BI Hub — Full Software Launcher (PC2 / Local)
echo ============================================================
echo   Malgudi ERP (5173 / 8080) + BI Hub (3000)
echo   Full Real Software (Non-Demo) · Auto H2/MySQL Support
echo ============================================================
echo.

call "%~dp0Start_Malgudi_AutoBoot.bat" "%~1"
if errorlevel 1 (
    echo [ERROR] Startup failed. Check logs in "%LOCALAPPDATA%\Malgudi\Startup".
    pause
    exit /b 1
)

start "" "http://localhost:3000"
start "" "http://localhost:5173"
echo.
echo [OK] Full software ready!
echo      BI Hub : http://localhost:3000
echo      ERP    : http://localhost:5173  (Default PC2 local login: admin / admin123)
exit /b 0
