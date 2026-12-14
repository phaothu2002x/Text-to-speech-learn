from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response

from .schemas import TTSRequest, VoicesResponse
from .service import EmptyAudioError, InvalidVoiceError, TTSError, TTSService, get_tts_service

router = APIRouter(prefix="/tts", tags=["tts"])

Service = Annotated[TTSService, Depends(get_tts_service)]


@router.get("/voices", response_model=VoicesResponse)
def voices(service: Service):
    return {"device": service.device, "languages": service.list_languages()}


@router.post("", response_class=Response, responses={200: {"content": {"audio/wav": {}}}})
def synthesize(req: TTSRequest, service: Service):
    if not req.text.strip():
        raise HTTPException(400, "Văn bản trống")
    try:
        wav = service.synthesize(req.text, req.voice, req.speed)
    except InvalidVoiceError as e:
        raise HTTPException(400, str(e)) from e
    except EmptyAudioError as e:
        raise HTTPException(422, str(e)) from e
    except TTSError as e:
        raise HTTPException(500, str(e)) from e
    except Exception as e:  # noqa: BLE001
        raise HTTPException(500, f"Lỗi tạo giọng nói: {e}") from e
    return Response(wav, media_type="audio/wav")
