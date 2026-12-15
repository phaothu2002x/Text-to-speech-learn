"""Lưu giọng clone trên đĩa: mỗi giọng một thư mục gồm ref.wav và meta.json."""
import json
import shutil
import uuid
from pathlib import Path

from app.core.config import settings

VOICES_DIR = settings.voices_dir


def _dir(voice_id: str) -> Path | None:
    # voice_id đến từ URL: chỉ chấp nhận hex để không thoát khỏi VOICES_DIR
    if not voice_id.isalnum():
        return None
    d = VOICES_DIR / voice_id
    return d if (d / "meta.json").exists() else None


def ref_path(voice_id: str) -> Path | None:
    d = _dir(voice_id)
    return d / "ref.wav" if d else None


def get(voice_id: str) -> dict | None:
    d = _dir(voice_id)
    if not d:
        return None
    meta = json.loads((d / "meta.json").read_text(encoding="utf-8"))
    # Giọng lưu trước khi có VieNeu không ghi engine: đó đều là giọng Qwen
    return {"id": voice_id, "engine": "qwen", **meta}


def list_all() -> list[dict]:
    if not VOICES_DIR.exists():
        return []
    voices = [v for d in VOICES_DIR.iterdir() if (v := get(d.name))]
    return sorted(voices, key=lambda v: v["created"])


def save(name: str, ref_text: str, engine: str, wav: bytes, created: float) -> dict:
    voice_id = uuid.uuid4().hex[:12]
    d = VOICES_DIR / voice_id
    d.mkdir(parents=True)
    (d / "ref.wav").write_bytes(wav)
    meta = {"name": name, "ref_text": ref_text, "engine": engine, "created": created}
    (d / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    return {"id": voice_id, **meta}


def delete(voice_id: str) -> bool:
    d = _dir(voice_id)
    if not d:
        return False
    shutil.rmtree(d)
    return True
