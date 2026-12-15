"""Tiến trình phụ chạy Qwen3-TTS, dùng Python của .venv-clone.

Giao thức: mỗi dòng stdin là một yêu cầu JSON, mỗi dòng stdout là một phản hồi JSON.
Không import gì từ app.* vì venv này không cài FastAPI.
"""
import json
import os
import sys

# Cấu hình lấy từ biến môi trường (backend nạp .env rồi truyền xuống qua os.environ)
MODEL_ID = os.environ.get("CLONE_MODEL_ID") or "Qwen/Qwen3-TTS-12Hz-0.6B-Base"
DEVICE = os.environ.get("CLONE_DEVICE") or "cuda:0"
DTYPE = os.environ.get("CLONE_DTYPE") or "bfloat16"
ATTN = os.environ.get("CLONE_ATTN") or "sdpa"
LANGUAGE = os.environ.get("CLONE_LANGUAGE") or "English"


def main() -> None:
    # Giữ stdout gốc cho giao thức; mọi print/log của thư viện bị đẩy sang stderr
    protocol = os.fdopen(os.dup(1), "w", encoding="utf-8")
    os.dup2(2, 1)

    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel

    model = None
    for line in sys.stdin:
        req = json.loads(line)
        try:
            if model is None:
                if not torch.cuda.is_available():
                    raise RuntimeError("Không tìm thấy GPU CUDA trong .venv-clone")
                model = Qwen3TTSModel.from_pretrained(
                    MODEL_ID, device_map=DEVICE, dtype=getattr(torch, DTYPE), attn_implementation=ATTN
                )
            wavs, sr = model.generate_voice_clone(
                text=req["text"],
                language=LANGUAGE,
                ref_audio=req["ref_audio"],
                ref_text=req["ref_text"] or None,
                # Không có lời thoại mẫu thì chỉ dùng đặc trưng giọng (chất lượng thấp hơn)
                x_vector_only_mode=not req["ref_text"],
            )
            sf.write(req["out"], wavs[0], sr, format="WAV", subtype="PCM_16")
            res = {"ok": True}
        except torch.cuda.OutOfMemoryError:
            res = {"ok": False, "error": "GPU hết bộ nhớ. Hãy đóng bớt ứng dụng dùng GPU hoặc rút ngắn văn bản."}
        except Exception as e:  # noqa: BLE001
            res = {"ok": False, "error": str(e)}
        finally:
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
        protocol.write(json.dumps(res) + "\n")
        protocol.flush()


if __name__ == "__main__":
    main()
