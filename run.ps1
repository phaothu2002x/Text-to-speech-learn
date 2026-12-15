# Chạy backend theo HOST/PORT trong .env. Đổi tạm cổng: $env:PORT=8001; .\run.ps1   |   Tự reload: .\run.ps1 --reload
Set-Location "$PSScriptRoot\backend"
..\.venv\Scripts\python.exe -m app.serve @args
