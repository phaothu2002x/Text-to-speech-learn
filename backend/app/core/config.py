"""Cấu hình dùng chung toàn app (đọc từ biến môi trường nếu cần)."""
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"

# Model clone giọng chạy bằng Python của venv riêng (xung đột phiên bản transformers với Kokoro)
_VENV_BIN = "Scripts/python.exe" if os.name == "nt" else "bin/python"
CLONE_PYTHON = Path(os.environ.get("CLONE_PYTHON", PROJECT_ROOT / ".venv-clone" / _VENV_BIN))

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", 8000))
