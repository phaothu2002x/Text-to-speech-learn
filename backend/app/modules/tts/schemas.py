from pydantic import BaseModel, Field

from app.core.config import settings

MAX_CHARS = settings.tts_max_chars


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_CHARS)
    voice: str = settings.tts_default_voice
    speed: float = Field(1.0, ge=settings.tts_speed_min, le=settings.tts_speed_max)


class LanguageInfo(BaseModel):
    code: str
    name: str
    voices: list[str]


class VoicesResponse(BaseModel):
    device: str
    languages: list[LanguageInfo]
