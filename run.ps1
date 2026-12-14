# Chạy backend. Đổi cổng: $env:PORT=8001; .\run.ps1   |   Tự reload: .\run.ps1 --reload
Set-Location "$PSScriptRoot\backend"
$h = if ($env:HOST) { $env:HOST } else { "127.0.0.1" }
$p = if ($env:PORT) { $env:PORT } else { "8000" }
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host $h --port $p @args
