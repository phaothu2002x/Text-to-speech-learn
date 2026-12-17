"""Nhận dạng giọng nói (audio -> văn bản) bằng faster-whisper. Không phụ thuộc FastAPI."""
import os
import tempfile
import threading
from functools import lru_cache

from app.core.config import settings


class STTError(Exception):
    """Lỗi chung của module STT."""


class InvalidAudioError(STTError):
    pass


class STTService:
    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()  # model không thread-safe -> suy luận tuần tự

    def _load(self):
        if self._model is None:
            from faster_whisper import WhisperModel  # import trễ: khởi động backend không bị chậm

            self._model = WhisperModel(
                settings.whisper_model,
                device=settings.whisper_device,
                compute_type=settings.whisper_compute_type,
            )
        return self._model

    def transcribe(self, data: bytes, suffix: str, language: str | None) -> dict:
        # faster-whisper (PyAV) đọc từ đường dẫn file; giữ đuôi file để dễ nhận dạng định dạng
        fd, path = tempfile.mkstemp(suffix=suffix)
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            with self._lock:
                model = self._load()
                try:
                    segments, info = model.transcribe(
                        path, language=language, beam_size=5, vad_filter=True
                    )
                    segs = [
                        {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
                        for s in segments  # generator: giải mã thật sự diễn ra ở đây
                    ]
                except ValueError as e:  # tham số sai (vd. mã ngôn ngữ) hoặc file hỏng: router trả 400
                    if "Invalid data" in str(e):
                        raise InvalidAudioError("Không đọc được file âm thanh này") from e
                    raise
                except Exception as e:  # noqa: BLE001
                    if "av" in type(e).__module__ or "Invalid data" in str(e):
                        raise InvalidAudioError("Không đọc được file âm thanh này") from e
                    raise STTError(f"Lỗi nhận dạng giọng nói: {e}") from e
        finally:
            try:
                os.remove(path)
            except OSError:
                pass
        return {
            "text": " ".join(s["text"] for s in segs if s["text"]),
            "language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration": round(info.duration, 2),
            "segments": segs,
        }


@lru_cache(maxsize=1)
def get_stt_service() -> STTService:
    return STTService()
