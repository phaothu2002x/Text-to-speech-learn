from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile

from pydantic import BaseModel, Field

from app.core.config import settings

from . import store
from .service import (
    CloneError,
    CloneService,
    CloneUnavailableError,
    DEFAULT_ENGINE,
    InvalidReferenceError,
    UnknownEngineError,
    VoiceNotFoundError,
    get_clone_service,
)

MAX_TEXT_CHARS = settings.clone_max_text_chars
MAX_REF_TEXT_CHARS = settings.clone_max_ref_text_chars
MAX_NAME_CHARS = settings.clone_max_name_chars
MAX_UPLOAD_BYTES = settings.clone_max_upload_bytes

router = APIRouter(prefix="/clone", tags=["clone"])

Service = Annotated[CloneService, Depends(get_clone_service)]


@router.get("/status")
def status(service: Service):
    return {"engines": service.status()}


@router.post("", response_class=Response, responses={200: {"content": {"audio/wav": {}}}})
def clone(
    service: Service,
    ref_audio: Annotated[UploadFile, File()],
    text: Annotated[str, Form(max_length=MAX_TEXT_CHARS)],
    ref_text: Annotated[str, Form(max_length=MAX_REF_TEXT_CHARS)] = "",
    engine: Annotated[str, Form()] = DEFAULT_ENGINE,
):
    if not text.strip():
        raise HTTPException(400, "Văn bản trống")
    data = ref_audio.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File mẫu lớn hơn {settings.clone_max_upload_mb} MB")
    try:
        wav = service.clone(engine, text.strip(), data, ref_text.strip())
    except (InvalidReferenceError, UnknownEngineError) as e:
        raise HTTPException(400, str(e)) from e
    except CloneUnavailableError as e:
        raise HTTPException(503, str(e)) from e
    except CloneError as e:
        raise HTTPException(500, str(e)) from e
    return Response(wav, media_type="audio/wav")


class SpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_TEXT_CHARS)


@router.get("/voices")
def list_voices():
    return {"voices": store.list_all()}


@router.post("/voices", status_code=201)
def save_voice(
    service: Service,
    ref_audio: Annotated[UploadFile, File()],
    name: Annotated[str, Form(max_length=MAX_NAME_CHARS)],
    ref_text: Annotated[str, Form(max_length=MAX_REF_TEXT_CHARS)] = "",
    engine: Annotated[str, Form()] = DEFAULT_ENGINE,
):
    if not name.strip():
        raise HTTPException(400, "Tên giọng trống")
    data = ref_audio.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File mẫu lớn hơn {settings.clone_max_upload_mb} MB")
    try:
        return service.save_voice(engine, name.strip(), data, ref_text.strip())
    except (InvalidReferenceError, UnknownEngineError) as e:
        raise HTTPException(400, str(e)) from e


@router.delete("/voices/{voice_id}", status_code=204)
def delete_voice(voice_id: str):
    if not store.delete(voice_id):
        raise HTTPException(404, "Không tìm thấy giọng clone này")


@router.post("/voices/{voice_id}/speak", response_class=Response, responses={200: {"content": {"audio/wav": {}}}})
def speak(voice_id: str, req: SpeakRequest, service: Service):
    if not req.text.strip():
        raise HTTPException(400, "Văn bản trống")
    try:
        wav = service.speak(voice_id, req.text.strip())
    except VoiceNotFoundError as e:
        raise HTTPException(404, str(e)) from e
    except CloneUnavailableError as e:
        raise HTTPException(503, str(e)) from e
    except CloneError as e:
        raise HTTPException(500, str(e)) from e
    return Response(wav, media_type="audio/wav")
