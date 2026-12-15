"""Chạy server theo HOST/PORT trong .env:  python -m app.serve [--reload]"""
import sys

import uvicorn

from app.core.config import settings

if __name__ == "__main__":
    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload="--reload" in sys.argv)
