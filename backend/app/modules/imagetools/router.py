"""Phóng to ảnh (Real-ESRGAN) và xóa vùng không muốn (LaMa) cho ảnh đã tạo của từng cảnh truyện."""
import shutil
import tempfile
import time
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.core.config import settings
from app.modules.imagetools.service import ImageToolsError, ImageToolsUnavailable, get_service
from app.modules.stories.router import SLUG, find_main, gen_dir, gen_url, hd_path, history_files

router = APIRouter(prefix="/image", tags=["image"])

MAX_HISTORY = 10


class SceneRef(BaseModel):
    story: str
    scene: int = Field(ge=1, le=999)


class UpscaleRequest(SceneRef):
    scale: Literal[2, 4] = 4


def _main(story: str, scene: int) -> Path:
    if not SLUG.match(story) or not (settings.stories_dir / story / "story.json").is_file():
        raise HTTPException(404, "Không tìm thấy câu chuyện")
    main = find_main(story, scene)
    if main is None:
        raise HTTPException(400, "Cảnh này chưa có ảnh tạo bằng ComfyUI. Hãy bấm Tạo ảnh trước.")
    return main


def _run(fn, *args) -> None:
    try:
        fn(*args)
    except ImageToolsUnavailable as e:
        raise HTTPException(503, str(e)) from e
    except ImageToolsError as e:
        raise HTTPException(500, str(e)) from e


@router.get("/status")
def status():
    return {"available": get_service().available()}


@router.post("/upscale")
def upscale(req: UpscaleRequest):
    main = _main(req.story, req.scene)
    out = hd_path(req.story, req.scene)
    tmp = out.with_name(out.stem + ".tmp.png")
    try:
        _run(get_service().upscale, main, tmp, req.scale)
        tmp.replace(out)
    finally:
        tmp.unlink(missing_ok=True)
    return {"upscaled_url": gen_url(req.story, out)}


@router.post("/inpaint")
def inpaint(story: str = Form(), scene: int = Form(ge=1, le=999), mask: UploadFile = File()):
    main = _main(story, scene)
    data = mask.file.read(settings.image_max_mask_mb * 1024 * 1024 + 1)
    if len(data) > settings.image_max_mask_mb * 1024 * 1024:
        raise HTTPException(413, f"Ảnh mask quá lớn (tối đa {settings.image_max_mask_mb} MB)")

    new_main = gen_dir(story) / f"canh-{scene:02d}.png"
    with tempfile.TemporaryDirectory() as tmp:
        mask_path, out = Path(tmp) / "mask.png", Path(tmp) / "out.png"
        mask_path.write_bytes(data)
        _run(get_service().inpaint, main, mask_path, out)
        # Lưu bản trước khi sửa để hoàn tác, rồi thay ảnh chính
        history = gen_dir(story) / "history"
        history.mkdir(exist_ok=True)
        shutil.copy2(main, history / f"canh-{scene:02d}-{time.time_ns()}{main.suffix}")
        for old in history_files(story, scene)[:-MAX_HISTORY]:
            old.unlink()
        if main != new_main:
            main.unlink()
        shutil.move(out, new_main)
    hd_path(story, scene).unlink(missing_ok=True)  # bản phóng to của ảnh cũ không còn đúng
    return {"url": gen_url(story, new_main), "can_undo": True}


@router.post("/undo")
def undo(req: SceneRef):
    main = _main(req.story, req.scene)
    history = history_files(req.story, req.scene)
    if not history:
        raise HTTPException(400, "Không có bản nào để hoàn tác")
    last = history[-1]
    main.unlink()
    restored = gen_dir(req.story) / f"canh-{req.scene:02d}{last.suffix}"
    shutil.move(last, restored)
    hd_path(req.story, req.scene).unlink(missing_ok=True)
    return {"url": gen_url(req.story, restored), "can_undo": bool(history[:-1])}
