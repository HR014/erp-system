[CmdletBinding()]
param(
    [string]$HubPath = $env:MALGUDI_HUB_DIR,
    [string]$BackupRoot = (Join-Path $env:LOCALAPPDATA 'Malgudi\Backups'),
    [string]$MysqlDump
)

$ErrorActionPreference = 'Stop'
if (-not $HubPath) {
    $HubPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'malgudi-hub'
}
$hubRoot = (Resolve-Path -LiteralPath $HubPath).ProviderPath
$hubData = Join-Path $hubRoot 'backend\data'
$hubUploads = Join-Path $hubRoot 'frontend\shared\uploads'
if (-not (Test-Path -LiteralPath (Join-Path $hubData 'lead_tracker_db.json') -PathType Leaf)) {
    throw 'The selected BI Hub folder does not contain its lead database.'
}

if (-not $MysqlDump) {
    $MysqlDump = (Get-Command mysqldump.exe -ErrorAction SilentlyContinue | Select-Object -First 1).Source
    if (-not $MysqlDump) {
        $MysqlDump = Join-Path $env:ProgramFiles 'MySQL\MySQL Server 8.0\bin\mysqldump.exe'
    }
}
if (-not (Test-Path -LiteralPath $MysqlDump -PathType Leaf)) {
    throw 'mysqldump.exe was not found. Supply -MysqlDump with the MySQL tools path.'
}

$properties = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'backend\src\main\resources\application.properties') -Raw
function Get-DataSourceSetting([string]$Property, [string]$EnvironmentVariable) {
    $value = [Environment]::GetEnvironmentVariable($EnvironmentVariable)
    if ($null -ne $value) { return $value }
    $match = [regex]::Match($properties, '(?m)^\s*' + [regex]::Escape($Property) + '\s*=([^\r\n]*)')
    if ($match.Success) { return $match.Groups[1].Value.Trim() }
}
$url = Get-DataSourceSetting 'spring.datasource.url' 'SPRING_DATASOURCE_URL'
if ($url -notmatch '^jdbc:mysql://(?<server>[^/:?]+)(?::(?<port>\d+))?/(?<schema>[a-zA-Z0-9_]+)(?:\?.*)?$') {
    throw 'Set SPRING_DATASOURCE_URL to the ERP MySQL database URL before taking a backup.'
}
$dbHost = $Matches.server
$dbPort = if ($Matches.port) { $Matches.port } else { '3306' }
$dbName = $Matches.schema
$dbUser = Get-DataSourceSetting 'spring.datasource.username' 'SPRING_DATASOURCE_USERNAME'
if (-not $dbUser) { throw 'The ERP database user is missing.' }

$backupPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($BackupRoot).TrimEnd('\')
foreach ($appRoot in @($hubRoot, $PSScriptRoot)) {
    if ($backupPath -eq $appRoot -or $backupPath.StartsWith($appRoot + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Choose a backup folder outside the application folders.'
    }
}
New-Item -ItemType Directory -Path $backupPath -Force | Out-Null
$name = 'Malgudi-{0}-{1}' -f (Get-Date -Format 'yyyyMMdd-HHmmss'), [guid]::NewGuid().ToString('N').Substring(0, 8)
$stage = Join-Path $backupPath ($name + '.partial')
New-Item -ItemType Directory -Path $stage | Out-Null

function Get-FileManifest([string]$Root) {
    if (-not (Test-Path -LiteralPath $Root -PathType Container)) { return }
    Get-ChildItem -LiteralPath $Root -Force -File -Recurse -ErrorAction Stop |
        Sort-Object FullName | ForEach-Object {
            $relative = $_.FullName.Substring($Root.Length + 1)
            if ($relative -notlike 'backups\*') {
                [pscustomobject]@{ Path = $relative; SHA256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }
            }
        }
}

function Copy-VerifiedTree([string]$Source, [string]$Destination) {
    $before = @(Get-FileManifest $Source)
    foreach ($file in $before) {
        $target = Join-Path $Destination $file.Path
        New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
        Copy-Item -LiteralPath (Join-Path $Source $file.Path) -Destination $target
    }
    $expected = ConvertTo-Json -InputObject $before -Compress
    if ($expected -cne (ConvertTo-Json -InputObject @(Get-FileManifest $Destination) -Compress) -or
        $expected -cne (ConvertTo-Json -InputObject @(Get-FileManifest $Source) -Compress)) {
        throw 'BI Hub files changed during backup. Pause edits and retry.'
    }
}

$dumpFile = Join-Path $stage 'erp.sql'
$oldPassword = $env:MYSQL_PWD
try {
    $env:MYSQL_PWD = Get-DataSourceSetting 'spring.datasource.password' 'SPRING_DATASOURCE_PASSWORD'
    & $MysqlDump --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF --column-statistics=0 `
        "--host=$dbHost" "--port=$dbPort" "--user=$dbUser" "--result-file=$dumpFile" $dbName
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $dumpFile -PathType Leaf) -or
        (Get-Item -LiteralPath $dumpFile).Length -eq 0) {
        throw 'The ERP MySQL dump failed.'
    }
} finally {
    $env:MYSQL_PWD = $oldPassword
}

Copy-VerifiedTree $hubData (Join-Path $stage 'hub-data')
Copy-VerifiedTree $hubUploads (Join-Path $stage 'hub-uploads')
ConvertTo-Json -InputObject @(Get-FileManifest $stage) -Depth 3 |
    Set-Content -LiteralPath (Join-Path $stage 'manifest.json') -Encoding UTF8

Rename-Item -LiteralPath $stage -NewName $name
Write-Output (Join-Path $backupPath $name)
