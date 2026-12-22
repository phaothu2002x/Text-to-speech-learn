from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.modules.clone import store
from app.modules.stories.router import SLUG, _load

from . import service

router = APIRouter(prefix="/video", tags=["video"])


class RenderRequest(BaseModel):
    story: str
    voice_id: str | None = None  # None: video không có lời đọc
    narration: dict[int, str] = Field(default_factory=dict)  # số cảnh -> lời đọc


def _check_slug(slug: str) -> None:
    if not SLUG.match(slug):
        raise HTTPException(404, "Không tìm thấy câu chuyện")


@router.post("/render", status_code=202)
def render(req: RenderRequest):
    story = _load(req.story)  # tự báo 404 nếu slug sai
    if req.voice_id and store.get(req.voice_id) is None:
        raise HTTPException(404, "Không tìm thấy giọng clone này")
    if any(len(text) > settings.clone_max_text_chars for text in req.narration.values()):
        raise HTTPException(400, f"Lời đọc mỗi cảnh tối đa {settings.clone_max_text_chars} ký tự")
    try:
        service.start(story, req.voice_id, req.narration)
    except service.BusyError as e:
        raise HTTPException(409, str(e)) from e
    return service.status(req.story)


@router.get("/{slug}")
def get_status(slug: str):
    _check_slug(slug)
    return service.status(slug)


@router.get("/{slug}/file")
def get_file(slug: str):
    _check_slug(slug)
    path = service.output_path(slug)
    if not path.is_file():
        raise HTTPException(404, "Chưa có video")
    return FileResponse(path, media_type="video/mp4", filename=f"{slug}.mp4", content_disposition_type="inline")
