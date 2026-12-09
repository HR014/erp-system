@echo off
setlocal
cd /d "%~dp0backend"
start "ERP demo API" cmd /k mvn spring-boot:run
cd /d "%~dp0frontend"
if not exist node_modules (call npm ci || exit /b 1)
call npm run dev
