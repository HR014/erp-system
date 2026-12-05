@echo off
title Malgudi ERP System Launcher
color 0B

echo ============================================================
echo   MALGUDI CRANES ^& EQUIPMENTS - ERP + BI HUB LAUNCHER
echo ============================================================
echo.

set "ERP_DIR=%~dp0"
set "BI_HUB_DIR=%ERP_DIR%..\Dashboard\malgudi-hub\backend"

:: 1. Start Malgudi BI Hub (Port 3000)
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
    echo [OK] Malgudi BI Hub is already running on Port 3000.
) else (
    if exist "%BI_HUB_DIR%\server.js" (
        echo [1/3] Starting Malgudi BI Hub (Port 3000)...
        start "Malgudi BI Hub (Port 3000)" /D "%BI_HUB_DIR%" cmd /k node server.js
    ) else (
        echo [INFO] Malgudi BI Hub folder not found at %BI_HUB_DIR%
    )
)

:: 2. Start ERP Spring Boot Backend (Port 8080)
netstat -ano | findstr ":8080 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
    echo [OK] ERP Backend is already running on Port 8080.
) else (
    echo [2/3] Starting ERP Backend (Spring Boot - Port 8080)...
    start "Malgudi ERP Backend (Port 8080)" /D "%ERP_DIR%backend" cmd /k mvn spring-boot:run
)

:: 3. Start ERP React Frontend (Port 5173)
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
    echo [OK] ERP Frontend is already running on Port 5173.
) else (
    echo [3/3] Starting ERP Frontend (React Vite - Port 5173)...
    start "Malgudi ERP Frontend (Port 5173)" /D "%ERP_DIR%frontend" cmd /k npm run dev
)

echo.
echo Waiting for ERP Frontend (Port 5173) to become ready...
set /a tries=0
:wait_loop
timeout /t 2 /nobreak >nul
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if %errorlevel%==0 goto open_browser
set /a tries+=1
if %tries% LSS 15 goto wait_loop

:open_browser
echo Opening Malgudi ERP in your default browser...
start "" "http://localhost:5173"

echo.
echo ============================================================
echo   ERP Frontend : http://localhost:5173
echo   ERP Backend  : http://localhost:8080
echo   BI Hub       : http://localhost:3000
echo ============================================================
echo   (Close the opened terminal windows to stop the servers)
echo.
pause
