param(
    [string]$HubPath
)

$ErrorActionPreference = 'Stop'
$erpRoot = $PSScriptRoot
if (-not $HubPath) { $HubPath = $env:MALGUDI_HUB_DIR }
if (-not $HubPath) {
    $candidate = Join-Path (Split-Path -Parent $erpRoot) 'malgudi-hub'
    if (Test-Path -LiteralPath $candidate) { $HubPath = $candidate }
}

Write-Host ''
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host '  Malgudi BI Hub + ERP System — PC2 Setup (MySQL Edition)' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ''

function Find-Tool([string]$CommandName, [string[]]$ExtraGlobs = @()) {
    $cmd = Get-Command $CommandName -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($g in $ExtraGlobs) {
        $hit = Get-ChildItem -Path $g -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($hit) { return $hit.FullName }
    }
    return $null
}

function Ensure-Tool([string]$Label, [string]$CommandName, [string]$WingetId, [string[]]$ExtraGlobs = @()) {
    $found = Find-Tool $CommandName $ExtraGlobs
    if ($found) {
        Write-Host "[OK] $Label found: $found" -ForegroundColor Green
        return $found
    }
    Write-Host "[MISSING] $Label ($CommandName) not found." -ForegroundColor Yellow
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if ($winget) {
        $ans = Read-Host "Install $Label via winget ($WingetId)? [Y/n]"
        if (-not $ans -or $ans -match '^[Yy]') {
            & $winget.Source install --id $WingetId --exact --accept-source-agreements --accept-package-agreements
            # Refresh PATH in current process
            $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
            $found = Find-Tool $CommandName $ExtraGlobs
            if ($found) {
                Write-Host "[OK] Installed ${Label}: $found" -ForegroundColor Green
                return $found
            }
        }
    }
    throw "$Label is required. Install $Label (e.g. winget install $WingetId), open a new terminal, and re-run Setup_PC2.bat."
}

$nodePath  = Ensure-Tool 'Node.js' 'node.exe' 'OpenJS.NodeJS.LTS' @("$env:ProgramFiles\nodejs\node.exe")
$javaPath  = Ensure-Tool 'Java JDK 17+' 'java.exe' 'EclipseAdoptium.Temurin.17.JDK' @("$env:ProgramFiles\Eclipse Adoptium\jdk*\bin\java.exe", "$env:ProgramFiles\Java\jdk*\bin\java.exe")
$mvnPath   = Ensure-Tool 'Apache Maven' 'mvn.cmd' 'Apache.Maven' @("$env:ProgramFiles\Apache\maven*\bin\mvn.cmd", "$env:LOCALAPPDATA\Programs\Maven\bin\mvn.cmd", 'C:\ProgramData\chocolatey\bin\mvn.cmd')
$mysqlPath = Ensure-Tool 'MySQL Client / Server' 'mysql.exe' 'Oracle.MySQL' @("$env:ProgramFiles\MySQL\MySQL Server *\bin\mysql.exe")

# Ensure MySQL service is running if installed locally
$mysqlSvc = Get-Service -Name 'MySQL*' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($mysqlSvc -and $mysqlSvc.Status -ne 'Running') {
    Write-Host "Starting Windows service $($mysqlSvc.Name)..." -ForegroundColor Yellow
    try {
        Start-Service -Name $mysqlSvc.Name
        $mysqlSvc.WaitForStatus('Running', [TimeSpan]::FromSeconds(30))
        Write-Host "[OK] $($mysqlSvc.Name) is running." -ForegroundColor Green
    } catch {
        Write-Host "[WARN] Could not auto-start $($mysqlSvc.Name). Start it manually if MySQL is local." -ForegroundColor Yellow
    }
}

Write-Host ''
Write-Host '--- Step 2: Configure MySQL Database (erp_db) ---' -ForegroundColor Cyan
$dbHost = Read-Host 'MySQL Host [localhost]'
if (-not $dbHost) { $dbHost = 'localhost' }
$dbPort = Read-Host 'MySQL Port [3306]'
if (-not $dbPort) { $dbPort = '3306' }
$dbUser = Read-Host 'MySQL Username [root]'
if (-not $dbUser) { $dbUser = 'root' }

$dbPass = ''
$connected = $false
for ($attempt = 1; $attempt -le 3; $attempt++) {
    $sec = Read-Host 'MySQL Password (input hidden)' -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try { $dbPass = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }

    $prevPwd = $env:MYSQL_PWD
    try {
        $env:MYSQL_PWD = $dbPass
        # A wrong password must lead to the next attempt, not stop the script.
        $ErrorActionPreference = 'Continue'
        & $mysqlPath -h $dbHost -P $dbPort -u $dbUser -e "SELECT 1;" > $null 2>&1
        if ($LASTEXITCODE -eq 0) {
            $connected = $true
            break
        }
    } finally {
        $ErrorActionPreference = 'Stop'
        $env:MYSQL_PWD = $prevPwd
    }
    Write-Host "[ERROR] Could not connect to MySQL with those credentials (attempt $attempt/3)." -ForegroundColor Red
}
if (-not $connected) {
    throw 'MySQL authentication failed. Verify MySQL is running and re-run Setup_PC2.bat.'
}

$prevPwd = $env:MYSQL_PWD
try {
    $env:MYSQL_PWD = $dbPass
    & $mysqlPath -h $dbHost -P $dbPort -u $dbUser -e "CREATE DATABASE IF NOT EXISTS erp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create erp_db database.' }
    Write-Host '[OK] Database erp_db verified/created.' -ForegroundColor Green

    $sqlBackup = Read-Host 'Optional: Path to erp.sql backup to restore (or press Enter for fresh DB)'
    if ($sqlBackup) {
        $cleanSql = $sqlBackup.Trim().Trim('"')
        if (-not (Test-Path -LiteralPath $cleanSql -PathType Leaf)) {
            throw "SQL backup file not found: $cleanSql"
        }
        Write-Host "Importing $cleanSql into erp_db..." -ForegroundColor Yellow
        # The file goes to MySQL byte for byte; a PowerShell pipe would turn the rupee sign and other special characters into "?".
        $import = Start-Process -FilePath $mysqlPath -NoNewWindow -Wait -PassThru -RedirectStandardInput $cleanSql `
            -ArgumentList "--default-character-set=utf8mb4 -h `"$dbHost`" -P $dbPort -u `"$dbUser`" erp_db"
        if ($import.ExitCode -ne 0) { throw 'SQL backup import failed.' }
        Write-Host '[OK] Backup imported into erp_db.' -ForegroundColor Green
    }
} finally {
    $env:MYSQL_PWD = $prevPwd
}

# Write local gitignored application.properties
$appPropsPath = Join-Path $erpRoot 'backend\src\main\resources\application.properties'
# In a .properties file a backslash must be doubled and other than plain letters written as \uXXXX.
$savedPass = [regex]::Replace($dbPass.Replace('\', '\\'), '[^\x20-\x7E]|^ ', { param($m) '\u{0:X4}' -f [int]$m.Value[0] })
$propsContent = @"
spring.datasource.url=jdbc:mysql://$($dbHost):$($dbPort)/erp_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true
spring.datasource.username=$dbUser
spring.datasource.password=$savedPass

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.format_sql=true
"@
# Without a byte order mark, which would become part of the first setting name.
[IO.File]::WriteAllText($appPropsPath, $propsContent, (New-Object Text.UTF8Encoding($false)))
Write-Host "[OK] Wrote local MySQL config to $appPropsPath (gitignored)." -ForegroundColor Green

Write-Host ''
Write-Host '--- Step 3: Install Packages & Warm Backend Cache ---' -ForegroundColor Cyan
if ($HubPath -and (Test-Path -LiteralPath (Join-Path $HubPath 'backend\package.json'))) {
    Write-Host 'Installing BI Hub backend packages...'
    Push-Location (Join-Path $HubPath 'backend')
    try {
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { throw 'BI Hub npm install failed.' }
    } finally { Pop-Location }
}

$erpFrontend = Join-Path $erpRoot 'frontend'
if (Test-Path -LiteralPath (Join-Path $erpFrontend 'package.json')) {
    Write-Host 'Installing ERP frontend packages...'
    Push-Location $erpFrontend
    try {
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { throw 'ERP frontend npm install failed.' }
    } finally { Pop-Location }
}

$erpBackend = Join-Path $erpRoot 'backend'
Write-Host 'Compiling ERP Java backend (downloads Maven dependencies if needed)...'
Push-Location $erpBackend
try {
    & $mvnPath test-compile -q
    if ($LASTEXITCODE -ne 0) { throw 'Maven backend compile failed.' }
} finally { Pop-Location }

Write-Host ''
Write-Host '============================================================' -ForegroundColor Green
Write-Host '  PC2 Setup Complete!' -ForegroundColor Green
Write-Host '============================================================' -ForegroundColor Green
Write-Host '  Run Full Software : Double-click Start_Full_Software.bat'
Write-Host '                      (BI Hub http://localhost:3000 + ERP http://localhost:5173)'
Write-Host '  Auto-Boot on Login: Double-click Start_Malgudi_ERP.bat / malgudi-hub\start.bat'
Write-Host '  Demo Mode         : Click "Demo Mode ↗" inside either live app (or run Start_Demo_Mode.bat)'
Write-Host ''
