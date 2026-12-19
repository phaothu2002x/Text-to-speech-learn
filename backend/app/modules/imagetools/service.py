"""Điều khiển tiến trình worker xử lý ảnh (phóng to, xóa vùng) chạy trong .venv-image."""
import json
import os
import subprocess
import threading
from functools import lru_cache
from pathlib import Path

from app.core.config import settings

WORKER = Path(__file__).with_name("worker.py")


class ImageToolsError(Exception):
    """Lỗi người dùng đọc được."""


class ImageToolsUnavailable(ImageToolsError):
    pass


class ImageToolsService:
    def __init__(self) -> None:
        self._proc: subprocess.Popen | None = None
        self._lock = threading.Lock()  # một GPU, một yêu cầu tại một thời điểm

    def available(self) -> bool:
        return settings.image_python.exists()

    def _worker(self) -> subprocess.Popen:
        if self._proc is None or self._proc.poll() is not None:
            env = {
                **os.environ,
                "IMAGE_MODELS_DIR": str(settings.image_models_dir),
                "IMAGE_TILE": str(settings.image_tile),
                "IMAGE_MASK_GROW": str(settings.image_mask_grow),
            }
            self._proc = subprocess.Popen(
                [str(settings.image_python), str(WORKER)],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                encoding="utf-8",
                env=env,
            )
        return self._proc

    def _run(self, payload: dict) -> None:
        if not self.available():
            raise ImageToolsUnavailable("Chưa cài môi trường xử lý ảnh (xem requirements-image.txt)")
        with self._lock:
            proc = self._worker()
            try:
                proc.stdin.write(json.dumps(payload) + "\n")
                proc.stdin.flush()
                line = proc.stdout.readline()
            except OSError:
                line = ""
            if not line:
                proc.kill()
                self._proc = None
                raise ImageToolsError("Tiến trình xử lý ảnh đã dừng đột ngột, xem log của server")
        res = json.loads(line)
        if not res["ok"]:
            raise ImageToolsError(res["error"])

    def upscale(self, src: Path, out: Path, scale: int) -> None:
        self._run({"op": "upscale", "src": str(src), "out": str(out), "scale": scale})

    def inpaint(self, src: Path, mask: Path, out: Path) -> None:
        self._run({"op": "inpaint", "src": str(src), "mask": str(mask), "out": str(out)})


@lru_cache
def get_service() -> ImageToolsService:
    return ImageToolsService()
