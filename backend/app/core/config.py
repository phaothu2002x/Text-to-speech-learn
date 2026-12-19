"""Cấu hình toàn app, đọc từ biến môi trường và file .env ở thư mục gốc dự án.

Thứ tự ưu tiên: biến môi trường thật > file .env > giá trị mặc định dưới đây.
Danh sách đầy đủ các biến: xem .env.example.
"""
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[3]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"

# Nạp .env vào os.environ (không ghi đè biến đã có). Tiến trình worker clone giọng
# kế thừa os.environ nên cũng nhận được các biến CLONE_* mà không cần cài thêm gì.
load_dotenv(PROJECT_ROOT / ".env")

# Model clone giọng chạy bằng Python của venv riêng (xung đột phiên bản transformers với Kokoro)
_VENV_BIN = "Scripts/python.exe" if os.name == "nt" else "bin/python"


def _str(name: str, default: str) -> str:
    return os.environ.get(name, "").strip() or default


def _int(name: str, default: int) -> int:
    return int(_str(name, str(default)))


def _float(name: str, default: float) -> float:
    return float(_str(name, str(default)))


def _path(name: str, default: Path) -> Path:
    p = Path(_str(name, str(default)))
    return p if p.is_absolute() else PROJECT_ROOT / p


def _list(name: str) -> list[str]:
    return [s.strip() for s in os.environ.get(name, "").split(",") if s.strip()]


@dataclass(frozen=True)
class Settings:
    # Máy chủ
    host: str
    port: int
    cors_origins: list[str]

    # Đường dẫn
    clone_python: Path  # venv Qwen3-TTS (clone tiếng Anh)
    vieneu_python: Path  # venv VieNeu-TTS (clone tiếng Việt)
    voices_dir: Path
    stories_dir: Path  # câu chuyện minh họa (story.json + ảnh nền)

    # Kokoro (giọng có sẵn)
    kokoro_repo_id: str
    kokoro_device: str
    kokoro_sample_rate: int
    tts_default_voice: str
    tts_max_chars: int
    tts_speed_min: float
    tts_speed_max: float

    # Clone giọng (Qwen3-TTS, VieNeu-TTS). Các biến CLONE_MODEL_ID, CLONE_DEVICE, CLONE_DTYPE,
    # CLONE_ATTN, CLONE_LANGUAGE do worker tự đọc từ os.environ (xem worker.py).
    clone_max_text_chars: int
    clone_max_ref_text_chars: int
    clone_max_name_chars: int
    clone_max_upload_mb: int
    clone_min_ref_seconds: int
    clone_max_ref_seconds: int

    # Nhận dạng giọng nói (faster-whisper)
    whisper_model: str
    whisper_device: str
    whisper_compute_type: str
    stt_max_upload_mb: int

    # ComfyUI (tạo ảnh)
    comfyui_url: str
    comfyui_checkpoint: str
    comfyui_workflow: Path | None
    comfyui_negative: str
    comfyui_width: int
    comfyui_height: int
    comfyui_steps: int
    comfyui_cfg: float
    comfyui_timeout: int

    # Xử lý ảnh (Real-ESRGAN upscale, LaMa xóa vùng) chạy ở venv riêng
    image_python: Path
    image_models_dir: Path
    image_tile: int
    image_mask_grow: int
    image_max_mask_mb: int

    @property
    def stt_max_upload_bytes(self) -> int:
        return self.stt_max_upload_mb * 1024 * 1024

    @property
    def clone_max_upload_bytes(self) -> int:
        return self.clone_max_upload_mb * 1024 * 1024

    def public(self) -> dict:
        """Phần cấu hình frontend cần biết (giới hạn nhập liệu)."""
        return {
            "tts": {
                "max_chars": self.tts_max_chars,
                "speed_min": self.tts_speed_min,
                "speed_max": self.tts_speed_max,
                "default_voice": self.tts_default_voice,
            },
            "clone": {
                "max_text_chars": self.clone_max_text_chars,
                "max_ref_text_chars": self.clone_max_ref_text_chars,
                "max_name_chars": self.clone_max_name_chars,
                "max_upload_mb": self.clone_max_upload_mb,
                "min_ref_seconds": self.clone_min_ref_seconds,
                "max_ref_seconds": self.clone_max_ref_seconds,
            },
            "stt": {
                "max_upload_mb": self.stt_max_upload_mb,
                "model": self.whisper_model,
                "device": self.whisper_device,
            },
        }


def load_settings() -> Settings:
    return Settings(
        host=_str("HOST", "127.0.0.1"),
        port=_int("PORT", 8000),
        cors_origins=_list("CORS_ORIGINS"),
        clone_python=_path("CLONE_PYTHON", PROJECT_ROOT / ".venv-clone" / _VENV_BIN),
        vieneu_python=_path("VIENEU_PYTHON", PROJECT_ROOT / ".venv-vieneu" / _VENV_BIN),
        voices_dir=_path("VOICES_DIR", PROJECT_ROOT / "data" / "voices"),
        stories_dir=_path("STORIES_DIR", PROJECT_ROOT / "data" / "stories"),
        kokoro_repo_id=_str("KOKORO_REPO_ID", "hexgrad/Kokoro-82M"),
        kokoro_device=_str("KOKORO_DEVICE", "cpu"),
        kokoro_sample_rate=_int("KOKORO_SAMPLE_RATE", 24000),
        tts_default_voice=_str("TTS_DEFAULT_VOICE", "af_heart"),
        tts_max_chars=_int("TTS_MAX_CHARS", 5000),
        tts_speed_min=_float("TTS_SPEED_MIN", 0.5),
        tts_speed_max=_float("TTS_SPEED_MAX", 2.0),
        clone_max_text_chars=_int("CLONE_MAX_TEXT_CHARS", 1000),
        clone_max_ref_text_chars=_int("CLONE_MAX_REF_TEXT_CHARS", 500),
        clone_max_name_chars=_int("CLONE_MAX_NAME_CHARS", 40),
        clone_max_upload_mb=_int("CLONE_MAX_UPLOAD_MB", 10),
        clone_min_ref_seconds=_int("CLONE_MIN_REF_SECONDS", 3),
        clone_max_ref_seconds=_int("CLONE_MAX_REF_SECONDS", 30),
        whisper_model=_str("WHISPER_MODEL", "small"),
        whisper_device=_str("WHISPER_DEVICE", "cpu"),
        whisper_compute_type=_str("WHISPER_COMPUTE_TYPE", "int8"),
        stt_max_upload_mb=_int("STT_MAX_UPLOAD_MB", 50),
        comfyui_url=_str("COMFYUI_URL", "http://127.0.0.1:8188"),
        comfyui_checkpoint=_str("COMFYUI_CHECKPOINT", ""),
        comfyui_workflow=_path("COMFYUI_WORKFLOW", Path()) if _str("COMFYUI_WORKFLOW", "") else None,
        comfyui_negative=_str("COMFYUI_NEGATIVE", "people, person, human, character, animal, text, watermark, blurry, low quality"),
        comfyui_width=_int("COMFYUI_WIDTH", 1024),
        comfyui_height=_int("COMFYUI_HEIGHT", 576),
        comfyui_steps=_int("COMFYUI_STEPS", 25),
        comfyui_cfg=_float("COMFYUI_CFG", 7.0),
        comfyui_timeout=_int("COMFYUI_TIMEOUT", 600),
        image_python=_path("IMAGE_PYTHON", PROJECT_ROOT / ".venv-image" / _VENV_BIN),
        image_models_dir=_path("IMAGE_MODELS_DIR", PROJECT_ROOT / "data" / "models"),
        image_tile=_int("IMAGE_TILE", 256),
        image_mask_grow=_int("IMAGE_MASK_GROW", 8),
        image_max_mask_mb=_int("IMAGE_MAX_MASK_MB", 10),
    )


settings = load_settings()
