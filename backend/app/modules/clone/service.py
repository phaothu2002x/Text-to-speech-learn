"""Logic clone giọng: kiểm tra file mẫu và điều khiển tiến trình worker."""
import io
import json
import subprocess
import tempfile
import threading
from functools import lru_cache
from pathlib import Path

import soundfile as sf

from app.core.config import CLONE_PYTHON

WORKER = Path(__file__).with_name("worker.py")
MIN_REF_SECONDS = 3
MAX_REF_SECONDS = 30


class CloneError(Exception):
    """Lỗi khi tạo giọng clone."""


class InvalidReferenceError(CloneError):
    pass


class CloneUnavailableError(CloneError):
    pass


class CloneService:
    def __init__(self) -> None:
        self._proc: subprocess.Popen | None = None
        self._lock = threading.Lock()  # một GPU, một yêu cầu tại một thời điểm

    @property
    def available(self) -> bool:
        return CLONE_PYTHON.exists()

    def _worker(self) -> subprocess.Popen:
        if self._proc is None or self._proc.poll() is not None:
            self._proc = subprocess.Popen(
                [str(CLONE_PYTHON), str(WORKER)],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                encoding="utf-8",
            )
        return self._proc

    def _request(self, payload: dict) -> dict:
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
            raise CloneError("Tiến trình clone giọng đã dừng đột ngột, xem log của server")
        return json.loads(line)

    def clone(self, text: str, ref_audio: bytes, ref_text: str) -> bytes:
        """Trả về nội dung file WAV."""
        if not self.available:
            raise CloneUnavailableError("Chưa cài môi trường clone giọng (xem requirements-clone.txt)")
        try:
            data, sr = sf.read(io.BytesIO(ref_audio), dtype="float32", always_2d=True)
        except sf.LibsndfileError as e:
            raise InvalidReferenceError("Không đọc được file mẫu. Hỗ trợ WAV, MP3, FLAC, OGG.") from e
        seconds = len(data) / sr
        if not MIN_REF_SECONDS <= seconds <= MAX_REF_SECONDS:
            raise InvalidReferenceError(
                f"File mẫu dài {seconds:.1f} giây, cần từ {MIN_REF_SECONDS} đến {MAX_REF_SECONDS} giây"
            )

        with tempfile.TemporaryDirectory() as tmp, self._lock:
            ref_path = Path(tmp) / "ref.wav"
            out_path = Path(tmp) / "out.wav"
            sf.write(ref_path, data.mean(axis=1), sr)
            res = self._request(
                {"text": text, "ref_text": ref_text, "ref_audio": str(ref_path), "out": str(out_path)}
            )
            if not res["ok"]:
                raise CloneError(res["error"])
            return out_path.read_bytes()


@lru_cache
def get_clone_service() -> CloneService:
    """Singleton, dùng làm FastAPI dependency."""
    return CloneService()
