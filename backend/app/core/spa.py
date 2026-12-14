"""Phục vụ bản build của frontend (React) từ FastAPI."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


def mount_frontend(app: FastAPI, dist: Path) -> None:
    """Gắn frontend/dist vào app. Bỏ qua nếu chưa build (lúc dev dùng `npm run dev`).

    Phải gọi SAU khi đã include tất cả router API để route catch-all không nuốt /api/*.
    """
    if not dist.exists():
        return
    root = dist.resolve()
    app.mount("/assets", StaticFiles(directory=root / "assets"), name="assets")

    @app.get("/", include_in_schema=False)
    def index():
        return FileResponse(root / "index.html")

    @app.get("/{filename:path}", include_in_schema=False)
    def public_file(filename: str):
        f = (root / filename).resolve()
        if f.is_file() and root in f.parents:
            return FileResponse(f)
        raise HTTPException(404)
