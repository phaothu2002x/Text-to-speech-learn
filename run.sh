#!/usr/bin/env bash
# Chạy backend. Đổi cổng: PORT=8001 ./run.sh   |   Tự reload khi sửa code: ./run.sh --reload
cd "$(dirname "$0")/backend"
exec ../.venv/Scripts/python.exe -m uvicorn app.main:app --host "${HOST:-127.0.0.1}" --port "${PORT:-8000}" "$@"
