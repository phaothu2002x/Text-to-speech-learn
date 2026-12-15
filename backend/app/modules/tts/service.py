"""Logic nghiệp vụ TTS: không phụ thuộc FastAPI, chỉ ném exception của module."""
import io
import threading
from functools import lru_cache

import numpy as np
import soundfile as sf
from kokoro import KPipeline

from app.core.config import settings

from .voices import ALL_VOICES, LANGS, VOICES

SAMPLE_RATE = settings.kokoro_sample_rate


class TTSError(Exception):
    """Lỗi chung của module TTS."""


class InvalidVoiceError(TTSError):
    pass


class EmptyAudioError(TTSError):
    pass


class TTSService:
    def __init__(self) -> None:
        self.device = settings.kokoro_device  # mặc định cpu: GPU dành cho model clone giọng
        self._pipelines: dict[str, KPipeline] = {}
        self._lock = threading.Lock()  # model không thread-safe -> suy luận tuần tự

    def _pipeline(self, lang: str) -> KPipeline:
        if lang not in self._pipelines:
            self._pipelines[lang] = KPipeline(
                lang_code=lang, repo_id=settings.kokoro_repo_id, device=self.device
            )
        return self._pipelines[lang]

    def list_languages(self) -> list[dict]:
        return [{"code": c, "name": LANGS[c], "voices": VOICES[c]} for c in LANGS]

    def synthesize(self, text: str, voice: str, speed: float) -> bytes:
        """Trả về nội dung file WAV 16-bit, 24kHz."""
        if voice not in ALL_VOICES:
            raise InvalidVoiceError(f"Voice không hợp lệ: {voice}")

        chunks: list[np.ndarray] = []
        with self._lock:
            pipeline = self._pipeline(voice[0])
            for _, _, audio in pipeline(text.strip(), voice=voice, speed=speed, split_pattern=r"\n+"):
                if audio is not None:
                    chunks.append(audio.cpu().numpy() if hasattr(audio, "cpu") else np.asarray(audio))
        if not chunks:
            raise EmptyAudioError("Không tạo được âm thanh từ văn bản này")

        buf = io.BytesIO()
        sf.write(buf, np.concatenate(chunks), SAMPLE_RATE, format="WAV", subtype="PCM_16")
        return buf.getvalue()


@lru_cache
def get_tts_service() -> TTSService:
    """Singleton, dùng làm FastAPI dependency."""
    return TTSService()
