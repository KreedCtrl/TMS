param(
    [switch]$Docker
)

$ErrorActionPreference = "Continue"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

if ($Docker) {
    Write-Host "Stopping Docker Compose TMS stack..." -ForegroundColor Cyan
    Set-Location $projectRoot
    docker compose down
    Write-Host "Docker stack stopped." -ForegroundColor Green
    exit 0
}

Write-Host "Stopping local TMS Backend & Frontend processes..." -ForegroundColor Cyan

Get-CimInstance Win32_Process | Where-Object {
    $_.CommandLine -match [regex]::Escape($projectRoot) -and
    ($_.Name -match 'python|node')
} | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    Write-Host "Stopped PID $($_.ProcessId) ($($_.Name))" -ForegroundColor Yellow
}

Write-Host "Local TMS services stopped." -ForegroundColor Green
