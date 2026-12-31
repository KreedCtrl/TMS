param(
    [switch]$Docker
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendPath = Join-Path $projectRoot "frontend"
$backendPath = Join-Path $projectRoot "backend"

if ($Docker) {
    Write-Host "Starting TMS stack in Docker Compose..." -ForegroundColor Cyan
    Set-Location $projectRoot
    docker compose up -d --build
    Write-Host "Docker stack is live:" -ForegroundColor Green
    Write-Host "  Frontend UI : http://localhost:3000" -ForegroundColor Yellow
    Write-Host "  Backend Docs: http://localhost:8000/docs" -ForegroundColor Yellow
    exit 0
}

if (-not (Test-Path $frontendPath)) {
    throw "Frontend folder not found: $frontendPath"
}
if (-not (Test-Path $backendPath)) {
    throw "Backend folder not found: $backendPath"
}

$pythonExe = "python"
foreach ($candidate in @(
    (Join-Path $backendPath ".venv\Scripts\python.exe"),
    (Join-Path $backendPath "venv\Scripts\python.exe")
)) {
    if (Test-Path $candidate) {
        $pythonExe = "`"$candidate`""
        break
    }
}

Write-Host "Starting Backend (FastAPI) and Frontend (Vite) locally..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'TMS-Backend'; Set-Location '$backendPath'; $pythonExe -m uvicorn main:app --reload --port 8000"
)

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'TMS-Frontend'; Set-Location '$frontendPath'; npm run dev"
)

Write-Host "Power On complete:" -ForegroundColor Green
Write-Host "  Frontend Dev: http://localhost:5173" -ForegroundColor Yellow
Write-Host "  Backend Docs: http://127.0.0.1:8000/docs" -ForegroundColor Yellow
