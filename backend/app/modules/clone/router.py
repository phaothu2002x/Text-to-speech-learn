from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile

from .service import (
    CloneError,
    CloneService,
    CloneUnavailableError,
    InvalidReferenceError,
    get_clone_service,
)

MAX_TEXT_CHARS = 1000
MAX_REF_TEXT_CHARS = 500
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

router = APIRouter(prefix="/clone", tags=["clone"])

Service = Annotated[CloneService, Depends(get_clone_service)]


@router.get("/status")
def status(service: Service):
    return {"available": service.available}


@router.post("", response_class=Response, responses={200: {"content": {"audio/wav": {}}}})
def clone(
    service: Service,
    ref_audio: Annotated[UploadFile, File()],
    text: Annotated[str, Form(max_length=MAX_TEXT_CHARS)],
    ref_text: Annotated[str, Form(max_length=MAX_REF_TEXT_CHARS)] = "",
):
    if not text.strip():
        raise HTTPException(400, "Văn bản trống")
    data = ref_audio.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File mẫu lớn hơn 10 MB")
    try:
        wav = service.clone(text.strip(), data, ref_text.strip())
    except InvalidReferenceError as e:
        raise HTTPException(400, str(e)) from e
    except CloneUnavailableError as e:
        raise HTTPException(503, str(e)) from e
    except CloneError as e:
        raise HTTPException(500, str(e)) from e
    return Response(wav, media_type="audio/wav")
