"""Điểm vào của backend. Mỗi module tính năng đăng ký router tại đây."""
from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core import public
from app.core.config import FRONTEND_DIST, settings
from app.core.spa import mount_frontend
from app.modules import clone, comfy, imagetools, stories, stt, tts, video

# Thêm module mới: import router rồi include vào api_router bên dưới.
api_router = APIRouter(prefix="/api")
api_router.include_router(public.router)
api_router.include_router(tts.router)
api_router.include_router(clone.router)
api_router.include_router(stt.router)
api_router.include_router(stories.router)
api_router.include_router(comfy.router)
api_router.include_router(imagetools.router)
api_router.include_router(video.router)

app = FastAPI(title="Project01 API")
if settings.cors_origins:
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(api_router)
mount_frontend(app, FRONTEND_DIST)  # luôn đặt sau cùng
