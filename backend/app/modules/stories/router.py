"""Đọc các câu chuyện minh họa trong data/stories/<slug>/ (story.json + ảnh).

Ảnh tạo bằng ComfyUI và các bản chỉnh sửa nằm trong data/stories/<slug>/generated/:
  canh-NN.<ext>     ảnh chính (tạo bằng ComfyUI hoặc đã xóa vùng)
  canh-NN-hd.png    bản phóng to của ảnh chính
  history/          bản sao ảnh chính trước mỗi lần xóa vùng (để hoàn tác)
"""
import json
import re
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.core.config import settings

router = APIRouter(prefix="/stories", tags=["stories"])

SLUG = re.compile(r"^[a-z0-9][a-z0-9-]*$")
_IMAGE = re.compile(r"^[\w.-]+\.(svg|png|jpg|jpeg|webp)$", re.I)


def gen_dir(slug: str) -> Path:
    return settings.stories_dir / slug / "generated"


def find_main(slug: str, index: int) -> Path | None:
    """Ảnh chính đã tạo của một cảnh (không tính bản -hd)."""
    d = gen_dir(slug)
    return next(d.glob(f"canh-{index:02d}.*"), None) if d.is_dir() else None


def hd_path(slug: str, index: int) -> Path:
    return gen_dir(slug) / f"canh-{index:02d}-hd.png"


def history_files(slug: str, index: int) -> list[Path]:
    d = gen_dir(slug) / "history"
    return sorted(d.glob(f"canh-{index:02d}-*")) if d.is_dir() else []


def gen_url(slug: str, path: Path) -> str:
    """URL ảnh đã tạo, kèm thời điểm sửa để trình duyệt không dùng bản cũ."""
    return f"/api/stories/{slug}/generated/{path.name}?v={path.stat().st_mtime_ns}"


def scene_state(slug: str, index: int) -> dict:
    main, hd = find_main(slug, index), hd_path(slug, index)
    return {
        "generated_url": gen_url(slug, main) if main else None,
        "upscaled_url": gen_url(slug, hd) if hd.is_file() else None,
        "can_undo": bool(history_files(slug, index)),
    }


def _load(slug: str) -> dict:
    path = settings.stories_dir / slug / "story.json"
    if not SLUG.match(slug) or not path.is_file():
        raise HTTPException(404, "Không tìm thấy câu chuyện")
    story = json.loads(path.read_text(encoding="utf-8"))
    for s in story["scenes"]:
        s["url"] = f"/api/stories/{slug}/images/{s['image']}"
        s.update(scene_state(slug, s["index"]))
    return {"slug": slug, **story}


@router.get("")
def list_stories():
    if not settings.stories_dir.is_dir():
        return {"stories": []}
    slugs = sorted(p.parent.name for p in settings.stories_dir.glob("*/story.json"))
    return {"stories": [_load(s) for s in slugs]}


@router.get("/{slug}/images/{filename}")
def get_image(slug: str, filename: str):
    path = settings.stories_dir / slug / filename
    if not SLUG.match(slug) or not _IMAGE.match(filename) or not path.is_file():
        raise HTTPException(404, "Không tìm thấy ảnh")
    return FileResponse(path)


@router.get("/{slug}/generated/{filename}")
def get_generated(slug: str, filename: str):
    path = gen_dir(slug) / filename
    if not SLUG.match(slug) or not _IMAGE.match(filename) or not path.is_file():
        raise HTTPException(404, "Không tìm thấy ảnh")
    return FileResponse(path, headers={"Cache-Control": "no-cache"})
