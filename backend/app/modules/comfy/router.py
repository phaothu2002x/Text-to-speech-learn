"""Tạo ảnh qua ComfyUI. Ảnh của truyện lưu ở data/stories/<slug>/generated/ (không đụng ảnh gốc)."""
import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.config import settings
from app.modules.comfy import service
from app.modules.stories.router import SLUG, gen_dir, hd_path, history_files

router = APIRouter(prefix="/comfy", tags=["comfy"])


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)
    negative: str = Field(default="", max_length=2000)
    width: int = Field(default=0, ge=0, le=2048)
    height: int = Field(default=0, ge=0, le=2048)
    seed: int | None = Field(default=None, ge=0, le=2**32 - 1)
    story: str  # slug truyện
    scene: int = Field(ge=1, le=999)


@router.get("/status")
def status():
    return {"online": service.is_online(), "url": settings.comfyui_url}


@router.post("/generate")
def generate(req: GenerateRequest):
    folder = settings.stories_dir / req.story
    if not SLUG.match(req.story) or not (folder / "story.json").is_file():
        raise HTTPException(404, "Không tìm thấy câu chuyện")
    try:
        data, ext = service.generate(
            req.prompt,
            req.negative or settings.comfyui_negative,
            req.width or settings.comfyui_width,
            req.height or settings.comfyui_height,
            req.seed,
        )
    except service.ComfyError as e:
        raise HTTPException(502, str(e)) from e
    ext = ext if re.fullmatch(r"png|jpg|jpeg|webp", ext) else "png"

    out = gen_dir(req.story)
    out.mkdir(exist_ok=True)
    for old in out.glob(f"canh-{req.scene:02d}.*"):
        old.unlink()
    hd_path(req.story, req.scene).unlink(missing_ok=True)  # bản phóng to và lịch sử của ảnh cũ không còn đúng
    for old in history_files(req.story, req.scene):
        old.unlink()
    name = f"canh-{req.scene:02d}.{ext}"
    (out / name).write_bytes(data)
    return {"url": f"/api/stories/{req.story}/generated/{name}"}
