from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.core.config import settings

from .service import InvalidAudioError, STTError, STTService, get_stt_service

router = APIRouter(prefix="/stt", tags=["stt"])

Service = Annotated[STTService, Depends(get_stt_service)]


@router.post("")
def transcribe(
    service: Service,
    audio: Annotated[UploadFile, File()],
    language: Annotated[str, Form()] = "auto",
):
    data = audio.file.read(settings.stt_max_upload_bytes + 1)
    if len(data) > settings.stt_max_upload_bytes:
        raise HTTPException(413, f"File lớn hơn {settings.stt_max_upload_mb} MB")
    if not data:
        raise HTTPException(400, "File âm thanh trống")
    lang = None if language in ("", "auto") else language
    suffix = Path(audio.filename or "").suffix[:10] or ".audio"
    try:
        return service.transcribe(data, suffix, lang)
    except InvalidAudioError as e:
        raise HTTPException(400, str(e)) from e
    except ValueError as e:  # ví dụ mã ngôn ngữ không được hỗ trợ
        raise HTTPException(400, str(e)) from e
    except STTError as e:
        raise HTTPException(500, str(e)) from e
