$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendPath = Join-Path $projectRoot "frontend"
$backendPath = Join-Path $projectRoot "backend"

if (-not (Test-Path $frontendPath)) {
    throw "Frontend folder not found: $frontendPath"
}

if (-not (Test-Path $backendPath)) {
    throw "Backend folder not found: $backendPath"
}

Write-Host "Starting Backend (FastAPI) and Frontend (Vite)..." -ForegroundColor Cyan

# Backend terminal
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$backendPath'; python -m uvicorn main:app --reload"
)

# Frontend terminal
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$frontendPath'; npm run dev"
)

Write-Host "Power On complete. Two terminals were opened." -ForegroundColor Green
