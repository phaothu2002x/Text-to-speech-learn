"""Dựng video từ một truyện: chuẩn bị data/projects/<slug>/ rồi gọi Remotion.

Mỗi lần chỉ chạy một việc dựng (tốn GPU/CPU). Trạng thái giữ trong bộ nhớ: khởi động lại
backend thì mất trạng thái, còn file video đã dựng vẫn nằm trong remotion/out/.
"""
import json
import logging
import math
import re
import shutil
import struct
import subprocess
import threading
from pathlib import Path

from app.core.config import PROJECT_ROOT
from app.modules.clone.service import get_clone_service
from app.modules.stories.router import find_main, hd_path

log = logging.getLogger(__name__)

# Đường dẫn cố định vì remotion.config.ts trỏ publicDir vào ../data/projects
REMOTION_DIR = PROJECT_ROOT / "remotion"
PROJECTS_DIR = PROJECT_ROOT / "data" / "projects"
CLI = REMOTION_DIR / "node_modules" / "@remotion" / "cli" / "remotion-cli.js"

FPS = 30
MIN_FRAMES = 120  # mỗi cảnh ảnh tối thiểu 4 giây
MOTIONS = ["zoom-in", "pan-right", "zoom-out", "pan-left"]
TRANSITIONS = ["fade", "slide", "fade", "wipe"]
_PROGRESS = re.compile(r"(Rendered|Encoded) (\d+)/(\d+)")

_lock = threading.Lock()
_jobs: dict[str, dict] = {}


class BusyError(Exception):
    pass


def output_path(slug: str) -> Path:
    return REMOTION_DIR / "out" / f"{slug}.mp4"


def status(slug: str) -> dict:
    job = _jobs.get(slug, {"state": "idle", "message": "", "progress": 0})
    out = output_path(slug)
    url = None
    if job["state"] != "running" and out.is_file():
        url = f"/api/video/{slug}/file?v={out.stat().st_mtime_ns}"
    return {**job, "url": url}


def start(story: dict, voice_id: str | None, narration: dict[int, str]) -> None:
    slug = story["slug"]
    if not _lock.acquire(blocking=False):
        raise BusyError("Đang dựng một video khác, đợi xong rồi thử lại")
    _jobs[slug] = {"state": "running", "message": "Chuẩn bị", "progress": 0}
    threading.Thread(target=_run, args=(story, voice_id, narration), daemon=True).start()


def _run(story: dict, voice_id: str | None, narration: dict[int, str]) -> None:
    slug = story["slug"]
    job = _jobs[slug]
    try:
        _prepare(story, voice_id, narration, job)
        _render(slug, job)
        job.update(state="done", message="Đã dựng xong", progress=100)
    except Exception as e:  # noqa: BLE001 - mọi lỗi phải hiện lên giao diện
        log.exception("Dựng video %s thất bại", slug)
        job.update(state="error", message=str(e))
    finally:
        _lock.release()


def _wav_seconds(data: bytes) -> float:
    """Độ dài wav (PCM hoặc float): kích thước khối data / số byte mỗi giây."""
    at, byte_rate = 12, 0
    while at + 8 <= len(data):
        chunk, size = data[at : at + 4], struct.unpack_from("<I", data, at + 4)[0]
        if chunk == b"fmt ":
            byte_rate = struct.unpack_from("<I", data, at + 16)[0]
        if chunk == b"data" and byte_rate:
            return min(size, len(data) - at - 8) / byte_rate
        at += 8 + size + size % 2
    raise ValueError("File voice không phải wav hợp lệ")


def _image_source(slug: str, scene: dict) -> Path:
    """Ưu tiên bản HD, rồi ảnh đã tạo, cuối cùng là ảnh gốc của truyện."""
    hd = hd_path(slug, scene["index"])
    if hd.is_file():
        return hd
    return find_main(slug, scene["index"]) or PROJECT_ROOT / "data" / "stories" / slug / scene["image"]


def _prepare(story: dict, voice_id: str | None, narration: dict[int, str], job: dict) -> None:
    slug = story["slug"]
    target = PROJECTS_DIR / slug
    for sub in ("images", "voice"):
        shutil.rmtree(target / sub, ignore_errors=True)
        (target / sub).mkdir(parents=True)

    def speak(scene_id: str, text: str, scene: dict) -> None:
        if not voice_id or not text.strip():
            return
        wav = get_clone_service().speak(voice_id, text.strip())
        (target / "voice" / f"{scene_id}.wav").write_bytes(wav)
        scene["voice"] = f"voice/{scene_id}.wav"
        scene["duration"] = max(scene["duration"], math.ceil(_wav_seconds(wav) * FPS) + FPS)

    intro = {"id": "intro", "type": "title", "duration": 90, "title": story["title"], "transition": {"type": "fade"}}
    job["message"] = "Tạo giọng đọc"
    speak("intro", story["title"], intro)
    scenes = [intro]

    total = len(story["scenes"])
    for i, source in enumerate(story["scenes"]):
        job["message"] = f"Chuẩn bị cảnh {i + 1}/{total}"
        scene_id = f"canh-{source['index']:02d}"
        image = _image_source(slug, source)
        name = f"{scene_id}{image.suffix.lower()}"
        shutil.copyfile(image, target / "images" / name)
        scene = {
            "id": scene_id,
            "type": "image",
            "duration": MIN_FRAMES,
            "image": f"images/{name}",
            "caption": source["title"],
            "kenBurns": {"motion": MOTIONS[i % len(MOTIONS)], "scale": 1.15},
            "transition": {"type": TRANSITIONS[i % len(TRANSITIONS)]},
        }
        speak(scene_id, narration.get(source["index"], source["title"]), scene)
        scenes.append(scene)
    scenes[-1].pop("transition")

    project = {
        "id": slug,
        "title": story["title"],
        "settings": {"width": 1920, "height": 1080, "fps": FPS},
        "theme": "tech-dark",
        "music": {"src": "music/bed.wav"},
        "scenes": scenes,
    }
    (target / "project.json").write_text(json.dumps(project, ensure_ascii=False, indent=2), encoding="utf-8")


def _render(slug: str, job: dict) -> None:
    node = shutil.which("node")
    if not node or not CLI.is_file():
        raise RuntimeError("Chưa cài Node.js hoặc chưa chạy `npm install` trong thư mục remotion/")

    if not (PROJECTS_DIR / slug / "music" / "bed.wav").is_file():
        job["message"] = "Tạo nhạc nền"
        subprocess.run([node, "scripts/make-music.mjs", slug], cwd=REMOTION_DIR, check=True, capture_output=True)

    job["message"] = "Dựng video"
    cmd = [node, str(CLI), "render", "Video", f"out/{slug}.mp4", f"--props={json.dumps({'projectId': slug})}"]
    tail: list[str] = []
    with subprocess.Popen(
        cmd, cwd=REMOTION_DIR, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace"
    ) as proc:
        for line in proc.stdout:
            tail = [*tail[-30:], line.rstrip()]
            if m := _PROGRESS.search(line):
                done, total = int(m[2]), int(m[3])
                # Vẽ khung hình chiếm 0–90%, ghép video 90–99%
                job["progress"] = done * 90 // total if m[1] == "Rendered" else max(job["progress"], 90 + done * 9 // total)
    if proc.returncode != 0:
        log.error("Remotion:\n%s", "\n".join(tail))
        reason = next((line for line in tail if "Error" in line), tail[-1] if tail else "không rõ lỗi")
        raise RuntimeError(f"Remotion báo lỗi: {re.sub(r'\x1b\[[0-9;]*m', '', reason)}")
