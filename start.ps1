# PetGroom Log — Arranca backend e frontend em paralelo
Write-Host "A iniciar PetGroom Log..." -ForegroundColor Cyan

# Backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; Write-Host '[BACKEND] A iniciar Django...' -ForegroundColor Green; python manage.py runserver" -WindowStyle Normal

# Pequena pausa para o Django iniciar antes do Vite
Start-Sleep -Seconds 2

# Frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; Write-Host '[FRONTEND] A iniciar Vite...' -ForegroundColor Yellow; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Servidores a correr:" -ForegroundColor Cyan
Write-Host "  Backend  -> http://localhost:8000" -ForegroundColor Green
Write-Host "  Frontend -> http://localhost:5173" -ForegroundColor Yellow
Write-Host ""
Write-Host "Abre http://localhost:5173 no browser." -ForegroundColor White

# Abre automaticamente no browser
Start-Process "http://localhost:5173"
