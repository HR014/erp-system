@echo off
setlocal
call "%~dp0Start_Malgudi_AutoBoot.bat" "%~1"
if errorlevel 1 (
    echo Check the logs in "%LOCALAPPDATA%\Malgudi\Startup".
    exit /b 1
)
start "" "http://localhost:3000"
start "" "http://localhost:5173"
