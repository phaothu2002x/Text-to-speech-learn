"""Tiến trình phụ xử lý ảnh, dùng Python của .venv-image: Real-ESRGAN (phóng to) và LaMa (xóa vùng).

Giao thức: mỗi dòng stdin là một yêu cầu JSON, mỗi dòng stdout là một phản hồi JSON.
Không import gì từ app.* vì venv này không cài FastAPI. Model nạp lười ở lần dùng đầu và giữ lại trong RAM.
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

MODELS_DIR = Path(os.environ.get("IMAGE_MODELS_DIR") or "data/models")
TILE = int(os.environ.get("IMAGE_TILE") or 256)
MASK_GROW = int(os.environ.get("IMAGE_MASK_GROW") or 8)
ESRGAN_URL = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth"
ESRGAN_FILE = "RealESRGAN_x4plus.pth"
PAD = 16  # viền chồng giữa các ô để không lộ đường nối


def _log(msg: str) -> None:
    print(f"[image-worker] {msg}", file=sys.stderr, flush=True)


def _download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    _log(f"Đang tải {url} (chỉ tải lần đầu)...")
    urllib.request.urlretrieve(url, tmp)
    tmp.replace(dest)


class Tools:
    def __init__(self) -> None:
        import torch

        self.torch = torch
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.esrgan = None
        self.lama = None

    # ---- Phóng to ----
    def _load_esrgan(self):
        if self.esrgan is None:
            from spandrel import ModelLoader

            path = MODELS_DIR / ESRGAN_FILE
            if not path.is_file():
                _download(ESRGAN_URL, path)
            model = ModelLoader().load_from_file(path)
            if self.device == "cuda" and model.supports_half:
                model.half()
            self.esrgan = model.to(self.device).eval()
        return self.esrgan

    def upscale(self, src: str, out: str, scale: int) -> None:
        import numpy as np
        from PIL import Image

        torch = self.torch
        model = self._load_esrgan()
        dtype = torch.float16 if self.device == "cuda" and model.supports_half else torch.float32
        img = Image.open(src).convert("RGB")
        arr = torch.from_numpy(np.asarray(img)).permute(2, 0, 1).unsqueeze(0).float() / 255.0
        _, _, h, w = arr.shape
        s = model.scale
        result = torch.zeros(1, 3, h * s, w * s)
        with torch.inference_mode():
            for y in range(0, h, TILE):
                for x in range(0, w, TILE):
                    y0, y1 = max(y - PAD, 0), min(y + TILE + PAD, h)
                    x0, x1 = max(x - PAD, 0), min(x + TILE + PAD, w)
                    tile = arr[:, :, y0:y1, x0:x1].to(self.device, dtype)
                    res = model(tile).float().cpu()
                    th, tw = min(TILE, h - y) * s, min(TILE, w - x) * s
                    cy, cx = (y - y0) * s, (x - x0) * s
                    result[:, :, y * s : y * s + th, x * s : x * s + tw] = res[:, :, cy : cy + th, cx : cx + tw]
        out_img = Image.fromarray(
            (result.clamp(0, 1).squeeze(0).permute(1, 2, 0).numpy() * 255.0).round().astype("uint8")
        )
        if scale != s:  # model luôn x4; muốn x2 thì thu nhỏ lại cho nét
            out_img = out_img.resize((w * scale, h * scale), Image.LANCZOS)
        out_img.save(out, format="PNG")

    # ---- Xóa vùng ----
    def inpaint(self, src: str, mask: str, out: str) -> None:
        import cv2
        import numpy as np
        from PIL import Image

        if self.lama is None:
            from simple_lama_inpainting import SimpleLama

            self.lama = SimpleLama()
        img = Image.open(src).convert("RGB")
        m = Image.open(mask).convert("L").resize(img.size, Image.LANCZOS)
        arr = (np.asarray(m) > 127).astype("uint8") * 255
        if not arr.any():
            raise ValueError("Chưa tô vùng nào để xóa")
        if MASK_GROW > 0:
            k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * MASK_GROW + 1, 2 * MASK_GROW + 1))
            arr = cv2.dilate(arr, k)
        self.lama(img, Image.fromarray(arr)).save(out, format="PNG")


def main() -> None:
    # Giữ stdout gốc cho giao thức; mọi print/log của thư viện bị đẩy sang stderr
    protocol = os.fdopen(os.dup(1), "w", encoding="utf-8")
    os.dup2(2, 1)

    tools = Tools()
    torch = tools.torch
    for line in sys.stdin:
        req = json.loads(line)
        try:
            if req["op"] == "upscale":
                tools.upscale(req["src"], req["out"], req["scale"])
            elif req["op"] == "inpaint":
                tools.inpaint(req["src"], req["mask"], req["out"])
            else:
                raise ValueError(f"Thao tác không hợp lệ: {req['op']}")
            res = {"ok": True}
        except torch.cuda.OutOfMemoryError:
            res = {"ok": False, "error": "GPU hết bộ nhớ. Hãy tắt bớt ứng dụng dùng GPU (ví dụ ComfyUI đang tạo ảnh) hoặc giảm IMAGE_TILE."}
        except Exception as e:  # noqa: BLE001
            res = {"ok": False, "error": str(e)}
        finally:
            if tools.device == "cuda":
                torch.cuda.empty_cache()
        protocol.write(json.dumps(res) + "\n")
        protocol.flush()


if __name__ == "__main__":
    main()
