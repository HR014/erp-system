@echo off
setlocal
title Malgudi ERP + BI Hub — PC2 Demo Mode Launcher
echo ============================================================
echo   Malgudi ERP (4311) + BI Hub (4310) — DEMO MODE
echo   Fictional Data Only · Zero MySQL / Java / Y:\ Needed
echo ============================================================
echo.

set "ERP_DIR=%~dp0."
set "HUB_DIR=%~dp0..\malgudi-hub"

if not exist "%ERP_DIR%\frontend\node_modules\vite" (
    echo [1/3] Installing ERP frontend packages for first-time PC2 setup...
    call npm install --prefix "%ERP_DIR%\frontend"
    if errorlevel 1 exit /b 1
)

if exist "%HUB_DIR%\backend\package.json" (
    if not exist "%HUB_DIR%\backend\node_modules\express" (
        echo [2/3] Installing BI Hub backend packages for first-time PC2 setup...
        call npm install --prefix "%HUB_DIR%\backend"
        if errorlevel 1 exit /b 1
    )
)

echo [3/3] Starting Demo Servers on 127.0.0.1...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$erp = (Resolve-Path '%ERP_DIR%').Path; $hubPath = '%HUB_DIR%'; $q = [char]34; if (-not (Get-NetTCPConnection -LocalPort 4311 -State Listen -ErrorAction SilentlyContinue)) { $sErp = Join-Path $erp 'docs\demo\run-demo.js'; Start-Process -FilePath node.exe -ArgumentList ($q + $sErp + $q) -WorkingDirectory $erp -WindowStyle Minimized }; if (Test-Path (Join-Path $hubPath 'docs\demo\run-demo.js')) { $hub = (Resolve-Path $hubPath).Path; if (-not (Get-NetTCPConnection -LocalPort 4310 -State Listen -ErrorAction SilentlyContinue)) { $sHub = Join-Path $hub 'docs\demo\run-demo.js'; Start-Process -FilePath node.exe -ArgumentList ($q + $sHub + $q) -WorkingDirectory $hub -WindowStyle Minimized } }; for ($i = 0; $i -lt 30; $i++) { $eUp = [bool](Get-NetTCPConnection -LocalPort 4311 -State Listen -ErrorAction SilentlyContinue); $hUp = (-not (Test-Path (Join-Path $hubPath 'docs\demo\run-demo.js'))) -or [bool](Get-NetTCPConnection -LocalPort 4310 -State Listen -ErrorAction SilentlyContinue); if ($eUp -and $hUp) { break }; Start-Sleep -Milliseconds 500 }"

start "" "http://127.0.0.1:4311/?companyCode=DEMO-CRANES"
if exist "%HUB_DIR%\docs\demo\run-demo.js" (
    start "" "http://127.0.0.1:4310/login.html"
)
echo.
echo [OK] Demo Mode ready!
echo      ERP Demo    : http://127.0.0.1:4311/?companyCode=DEMO-CRANES  (admin / demo123)
echo      BI Hub Demo : http://127.0.0.1:4310/login.html  (admin / demo123)
exit /b 0
