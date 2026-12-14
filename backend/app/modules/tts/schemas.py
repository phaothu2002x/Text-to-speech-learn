from pydantic import BaseModel, Field

MAX_CHARS = 5000


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_CHARS)
    voice: str = "af_heart"
    speed: float = Field(1.0, ge=0.5, le=2.0)


class LanguageInfo(BaseModel):
    code: str
    name: str
    voices: list[str]


class VoicesResponse(BaseModel):
    device: str
    languages: list[LanguageInfo]
