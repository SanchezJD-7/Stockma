$ErrorActionPreference = "Stop"
& "$PSScriptRoot/pipe-backend.ps1"
& "$PSScriptRoot/pipe-frontend.ps1"
& "$PSScriptRoot/pipe-copy-neutral.ps1"
Write-Host "Pipe local OK" -ForegroundColor Green
