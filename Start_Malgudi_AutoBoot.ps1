param(
    [string]$HubPath,
    [switch]$Install
)

$ErrorActionPreference = 'Stop'
$erpRoot = $PSScriptRoot
if (-not $HubPath) { $HubPath = $env:MALGUDI_HUB_DIR }
if (-not $HubPath) {
    $HubPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'malgudi-hub'
}
$hubRoot = (Resolve-Path -LiteralPath $HubPath).ProviderPath
$hubBackend = Join-Path $hubRoot 'backend'
$erpBackend = Join-Path $erpRoot 'backend'
$erpFrontend = Join-Path $erpRoot 'frontend'
$logDirectory = Join-Path $env:LOCALAPPDATA 'Malgudi\Startup'
New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null

foreach ($required in @((Join-Path $hubBackend 'server.js'), (Join-Path $erpFrontend 'package.json'), (Join-Path $erpBackend 'pom.xml'))) {
    if (-not (Test-Path -LiteralPath $required -PathType Leaf)) { throw "Missing application file: $required" }
}

if ($Install) {
    $startup = [Environment]::GetFolderPath('Startup')
    $shortcutPath = Join-Path $startup 'Malgudi Hub and ERP.lnk'
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = Join-Path $PSHOME 'powershell.exe'
    $shortcut.Arguments = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "{0}" -HubPath "{1}"' -f $PSCommandPath, $hubRoot
    $shortcut.WorkingDirectory = $erpRoot
    $shortcut.Save()

    # Back up the old shortcuts so the demo checkout cannot take port 5173.
    foreach ($name in @('MalgudiBIHub_AutoStart.vbs', 'Malgudi_BI_and_ERP_AutoStart.vbs')) {
        $old = Join-Path $startup $name
        if (Test-Path -LiteralPath $old -PathType Leaf) {
            $backup = Join-Path $logDirectory ($name + '.' + [guid]::NewGuid().ToString('N') + '.bak')
            Move-Item -LiteralPath $old -Destination $backup
        }
    }
    Write-Host 'Hub and ERP registered for Windows sign-in.'
}

function Write-StartupLog([string]$Message) {
    $line = '[{0}] {1}' -f (Get-Date -Format s), $Message
    Add-Content -LiteralPath (Join-Path $logDirectory 'startup.log') -Value $line
    Write-Host $line
}

function Test-Listening([int]$Port) {
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}

function Start-LocalService([string]$Name, [int]$Port, [string]$Directory, [string]$Command) {
    if (Test-Listening $Port) {
        Write-StartupLog "$Name is already listening on port $Port."
        return
    }
    $stdout = Join-Path $logDirectory ($Name + '.out.log')
    $stderr = Join-Path $logDirectory ($Name + '.err.log')
    Start-Process -FilePath $env:ComSpec -ArgumentList "/d /c $Command" -WorkingDirectory $Directory -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    Write-StartupLog "Started $Name on port $Port. See $stdout and $stderr for service output."
}

$lock = New-Object System.Threading.Mutex($false, 'Local\MalgudiHubErpStartup')
$ownsLock = $false
try {
    try { $ownsLock = $lock.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $ownsLock = $true }
    if (-not $ownsLock) { return }

    # Auto-install JS dependencies on first run on a clean PC2 checkout
    if (-not (Test-Path -LiteralPath (Join-Path $hubBackend 'node_modules\express'))) {
        Write-StartupLog 'Installing BI Hub backend dependencies (first run)...'
        $p1 = Start-Process -FilePath 'npm.cmd' -ArgumentList 'install' -WorkingDirectory $hubBackend -Wait -PassThru -WindowStyle Hidden
        if ($p1.ExitCode -ne 0) { throw 'BI Hub npm install failed.' }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $erpFrontend 'node_modules\vite'))) {
        Write-StartupLog 'Installing ERP frontend dependencies (first run)...'
        $p2 = Start-Process -FilePath 'npm.cmd' -ArgumentList 'install' -WorkingDirectory $erpFrontend -Wait -PassThru -WindowStyle Hidden
        if ($p2.ExitCode -ne 0) { throw 'ERP frontend npm install failed.' }
    }

    Start-LocalService 'hub' 3000 $hubBackend 'node.exe server.js'
    Start-LocalService 'erp-frontend' 5173 $erpFrontend 'npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort'

    $useMysql = $false
    $appProps = Join-Path $erpBackend 'src\main\resources\application.properties'
    $hasDbConfig = (Test-Path -LiteralPath $appProps -PathType Leaf) -or [bool]$env:SPRING_DATASOURCE_URL
    if (-not (Test-Listening 8080)) {
        $mysql = Get-Service -Name MySQL80 -ErrorAction SilentlyContinue
        if ($mysql -and $mysql.Status -ne 'Running' -and $hasDbConfig) {
            try { $mysql.WaitForStatus('Running', [TimeSpan]::FromSeconds(45)) }
            catch { Write-StartupLog 'MySQL80 was still starting when the ERP backend was launched.' }
        }
        $useMysql = $hasDbConfig -and ((Test-Listening 3306) -or ($mysql -and $mysql.Status -eq 'Running'))
    }
    if ($useMysql) {
        Write-StartupLog 'Launching ERP backend with configured MySQL datasource.'
        Start-LocalService 'erp-backend' 8080 $erpBackend 'mvn.cmd spring-boot:run'
    } else {
        Write-StartupLog 'MySQL / application.properties not active — launching ERP backend with persistent local H2 database profile (-Dspring-boot.run.profiles=local).'
        Start-LocalService 'erp-backend' 8080 $erpBackend 'mvn.cmd spring-boot:run -Dspring-boot.run.profiles=local'
    }

    $deadline = (Get-Date).AddSeconds(120)
    do {
        $missing = @(3000, 5173, 8080 | Where-Object { -not (Test-Listening $_) })
        if ($missing.Count -eq 0) {
            Write-StartupLog 'Hub and ERP listeners are ready.'
            return
        }
        Start-Sleep -Seconds 2
    } while ((Get-Date) -lt $deadline)
    throw ('Ports not ready: ' + ($missing -join ', ') + '. Check the startup logs.')
} catch {
    Write-StartupLog $_.Exception.Message
    exit 1
} finally {
    if ($ownsLock) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
