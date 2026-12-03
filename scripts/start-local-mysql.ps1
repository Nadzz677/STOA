$mysqlBin = Join-Path $PSScriptRoot "..\.local\mysql-8.0.40-winx64\bin\mysqld.exe"
$dataDir = Join-Path $PSScriptRoot "..\.local\mysql-data"

if (-not (Test-Path $mysqlBin)) {
    Write-Error "Portable MySQL binary not found at $mysqlBin"
    exit 1
}

& $mysqlBin `
    --datadir="$dataDir" `
    --port=3306 `
    --bind-address=127.0.0.1 `
    --character-set-server=utf8mb4 `
    --collation-server=utf8mb4_unicode_ci `
    --console
