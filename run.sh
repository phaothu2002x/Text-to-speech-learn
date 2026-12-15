#!/usr/bin/env bash
# Chạy backend theo HOST/PORT trong .env. Đổi tạm cổng: PORT=8001 ./run.sh   |   Tự reload khi sửa code: ./run.sh --reload
cd "$(dirname "$0")/backend"
exec ../.venv/Scripts/python.exe -m app.serve "$@"
