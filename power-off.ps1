$ErrorActionPreference = "SilentlyContinue"

$backendPids = Get-CimInstance Win32_Process | Where-Object {
    $_.CommandLine -like "*uvicorn main:app --reload*"
} | Select-Object -ExpandProperty ProcessId

$frontendPids = Get-CimInstance Win32_Process | Where-Object {
    $_.CommandLine -like "*vite*"
} | Select-Object -ExpandProperty ProcessId

$allPids = @($backendPids + $frontendPids) | Sort-Object -Unique

if ($allPids.Count -eq 0) {
    Write-Host "No frontend/backend dev processes found." -ForegroundColor Yellow
    exit 0
}

foreach ($pid in $allPids) {
    Stop-Process -Id $pid -Force
}

Write-Host "Stopped processes: $($allPids -join ', ')" -ForegroundColor Green
