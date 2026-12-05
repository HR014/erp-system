@echo off
set "ERP_DIR=C:\Users\Project Engineer\harsh\erp-system\"
set "BI_HUB_DIR=C:\Users\Project Engineer\harsh\Dashboard\malgudi-hub\backend"

:: 1. Start Malgudi BI Hub (Port 3000) if not running
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if not %errorlevel%==0 (
    if exist "%BI_HUB_DIR%\server.js" (
        start /min "Malgudi BI Hub" /D "%BI_HUB_DIR%" cmd /c node server.js
    )
)

:: 2. Start ERP Spring Boot Backend (Port 8080) if not running
netstat -ano | findstr ":8080 " | findstr "LISTENING" >nul
if not %errorlevel%==0 (
    start /min "Malgudi ERP Backend" /D "%ERP_DIR%backend" cmd /c mvn spring-boot:run
)

:: 3. Start ERP React Frontend (Port 5173) if not running
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if not %errorlevel%==0 (
    start /min "Malgudi ERP Frontend" /D "%ERP_DIR%frontend" cmd /c npm run dev
)
