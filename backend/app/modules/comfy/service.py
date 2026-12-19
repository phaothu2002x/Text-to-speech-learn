"""Gọi ComfyUI qua HTTP API: gửi workflow, đợi chạy xong, tải ảnh về."""
import copy
import json
import random
import time
import urllib.error
import urllib.parse
import urllib.request

from app.core.config import settings


class ComfyError(Exception):
    """Lỗi người dùng đọc được (ComfyUI chưa bật, workflow sai, hết thời gian...)."""


def _request(path: str, payload: dict | None = None, timeout: float = 15) -> bytes:
    url = settings.comfyui_url.rstrip("/") + path
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.read()
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:800]
        raise ComfyError(f"ComfyUI báo lỗi {e.code}: {detail}") from e
    except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
        raise ComfyError(
            f"Không kết nối được ComfyUI tại {settings.comfyui_url}. Hãy mở ComfyUI trước (hoặc sửa COMFYUI_URL trong .env)."
        ) from e


def _json(path: str, payload: dict | None = None) -> dict:
    return json.loads(_request(path, payload))


def is_online() -> bool:
    try:
        _request("/system_stats", timeout=3)
        return True
    except ComfyError:
        return False


def _options(node: str, field: str) -> list[str]:
    info = _json(f"/object_info/{node}")
    return info[node]["input"]["required"][field][0]


def _pick_checkpoint() -> str | None:
    """Checkpoint dùng cho workflow cơ bản; None nếu ComfyUI không có checkpoint nào."""
    if settings.comfyui_checkpoint:
        return settings.comfyui_checkpoint
    names = _options("CheckpointLoaderSimple", "ckpt_name")
    return names[0] if names else None


def _zimage_workflow() -> dict:
    """Workflow Z-Image Turbo (model nằm ở models/diffusion_models, không phải checkpoints)."""
    unets = [n for n in _options("UNETLoader", "unet_name") if "z_image" in n.lower()]
    if not unets:
        raise ComfyError(
            "ComfyUI không có checkpoint nào trong models/checkpoints và cũng không thấy model Z-Image. "
            "Hãy đặt COMFYUI_CHECKPOINT hoặc COMFYUI_WORKFLOW trong .env."
        )
    clips = [n for n in _options("CLIPLoader", "clip_name") if n.lower().startswith("qwen_3_4b")]
    vaes = [n for n in _options("VAELoader", "vae_name") if n.lower() in ("ae.safetensors", "ae.sft")]
    if not clips or not vaes:
        raise ComfyError("Thiếu qwen_3_4b (text_encoders) hoặc ae.safetensors (vae) cho Z-Image Turbo.")
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": unets[0], "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": clips[0], "type": "lumina2", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": vaes[0]}},
        "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"text": "{{prompt}}", "clip": ["2", 0]}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
        "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": "{{width}}", "height": "{{height}}", "batch_size": 1}},
        "8": {
            "class_type": "KSampler",
            "inputs": {
                "seed": "{{seed}}", "steps": 8, "cfg": 1, "sampler_name": "res_multistep", "scheduler": "simple",
                "denoise": 1, "model": ["4", 0], "positive": ["5", 0], "negative": ["6", 0], "latent_image": ["7", 0],
            },
        },
        "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
        "10": {"class_type": "SaveImage", "inputs": {"filename_prefix": "voice-studio", "images": ["9", 0]}},
    }


def _default_workflow() -> dict:
    """Workflow text-to-image cơ bản (định dạng API của ComfyUI)."""
    return {
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "{{checkpoint}}"}},
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": "{{width}}", "height": "{{height}}", "batch_size": 1}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": "{{prompt}}", "clip": ["4", 1]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"text": "{{negative}}", "clip": ["4", 1]}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": "{{seed}}", "steps": settings.comfyui_steps, "cfg": settings.comfyui_cfg,
                "sampler_name": "euler", "scheduler": "normal", "denoise": 1,
                "model": ["4", 0], "positive": ["6", 0], "negative": ["7", 0], "latent_image": ["5", 0],
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": "voice-studio", "images": ["8", 0]}},
    }


def _load_workflow() -> dict:
    path = settings.comfyui_workflow
    if path is None:
        return _default_workflow()
    if not path.is_file():
        raise ComfyError(f"Không thấy file workflow: {path}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise ComfyError(f"File workflow không phải JSON hợp lệ: {e}") from e


def _fill(node, values: dict):
    """Thay các chuỗi {{tên}} trong workflow. Nếu cả chuỗi chỉ là một {{tên}} thì giữ nguyên kiểu (số)."""
    if isinstance(node, dict):
        return {k: _fill(v, values) for k, v in node.items()}
    if isinstance(node, list):
        return [_fill(v, values) for v in node]
    if isinstance(node, str):
        if node.startswith("{{") and node.endswith("}}") and node[2:-2] in values:
            return values[node[2:-2]]
        for k, v in values.items():
            node = node.replace("{{" + k + "}}", str(v))
    return node


def generate(prompt: str, negative: str, width: int, height: int, seed: int | None) -> tuple[bytes, str]:
    """Chạy workflow, trả về (bytes ảnh, đuôi file)."""
    workflow = _load_workflow()
    checkpoint = None
    if "{{checkpoint}}" in json.dumps(workflow):
        checkpoint = _pick_checkpoint()
        if checkpoint is None and settings.comfyui_workflow is None:
            workflow = _zimage_workflow()  # không có checkpoint kiểu cũ: dùng Z-Image Turbo
        elif checkpoint is None:
            raise ComfyError("ComfyUI chưa có checkpoint nào trong models/checkpoints.")
    values = {
        "prompt": prompt,
        "negative": negative,
        "width": width,
        "height": height,
        "seed": seed if seed is not None else random.randint(0, 2**32 - 1),
    }
    if checkpoint:
        values["checkpoint"] = checkpoint
    workflow = _fill(copy.deepcopy(workflow), values)

    resp = _json("/prompt", {"prompt": workflow})
    prompt_id = resp["prompt_id"]

    deadline = time.monotonic() + settings.comfyui_timeout
    while time.monotonic() < deadline:
        entry = _json(f"/history/{prompt_id}").get(prompt_id)
        if entry:
            status = entry.get("status", {})
            if status.get("status_str") == "error":
                raise ComfyError("ComfyUI chạy workflow bị lỗi (xem cửa sổ ComfyUI để biết chi tiết).")
            for out in entry.get("outputs", {}).values():
                for img in out.get("images", []):
                    if img.get("type") != "output":
                        continue
                    q = urllib.parse.urlencode(
                        {"filename": img["filename"], "subfolder": img.get("subfolder", ""), "type": "output"}
                    )
                    ext = img["filename"].rsplit(".", 1)[-1].lower()
                    return _request(f"/view?{q}", timeout=60), ext
            if status.get("completed"):
                raise ComfyError("Workflow chạy xong nhưng không có node SaveImage nào xuất ảnh.")
        time.sleep(1)
    raise ComfyError(f"Quá thời gian chờ ComfyUI ({settings.comfyui_timeout}s).")
