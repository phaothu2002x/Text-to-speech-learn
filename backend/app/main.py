"""Điểm vào của backend. Mỗi module tính năng đăng ký router tại đây."""
from fastapi import APIRouter, FastAPI

from app.core.config import FRONTEND_DIST
from app.core.spa import mount_frontend
from app.modules import clone, tts

# Thêm module mới: import router rồi include vào api_router bên dưới.
api_router = APIRouter(prefix="/api")
api_router.include_router(tts.router)
api_router.include_router(clone.router)

app = FastAPI(title="Project01 API")
app.include_router(api_router)
mount_frontend(app, FRONTEND_DIST)  # luôn đặt sau cùng
