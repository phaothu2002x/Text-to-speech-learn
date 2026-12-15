"""Endpoint cấu hình công khai: frontend lấy giới hạn nhập liệu từ đây thay vì ghi cứng."""
from fastapi import APIRouter

from app.core.config import settings

router = APIRouter(tags=["config"])


@router.get("/config")
def get_config():
    return settings.public()
