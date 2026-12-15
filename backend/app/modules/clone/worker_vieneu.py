"""Tiến trình phụ chạy VieNeu-TTS (v3 Turbo, Apache-2.0), dùng Python của .venv-vieneu.

Cùng giao thức với worker.py: mỗi dòng stdin là một yêu cầu JSON, mỗi dòng stdout là một phản hồi JSON.
Không import gì từ app.* vì venv này không cài FastAPI. Chạy được trên CPU (ONNX), tự dùng GPU nếu có.
"""
import json
import os
import sys

MODE = os.environ.get("VIENEU_MODE") or "v3turbo"


def main() -> None:
    # Giữ stdout gốc cho giao thức; mọi print/log của thư viện bị đẩy sang stderr
    protocol = os.fdopen(os.dup(1), "w", encoding="utf-8")
    os.dup2(2, 1)

    import soundfile as sf
    from vieneu import Vieneu

    tts = None
    for line in sys.stdin:
        req = json.loads(line)
        try:
            if tts is None:
                tts = Vieneu(mode=MODE)
            # VieNeu tự trích đặc trưng giọng từ file mẫu, không cần lời thoại mẫu (ref_text bị bỏ qua)
            audio = tts.infer(req["text"], ref_audio=req["ref_audio"])
            sf.write(req["out"], audio, tts.sample_rate, format="WAV", subtype="PCM_16")
            res = {"ok": True}
        except Exception as e:  # noqa: BLE001
            res = {"ok": False, "error": str(e)}
        protocol.write(json.dumps(res) + "\n")
        protocol.flush()


if __name__ == "__main__":
    main()
