"""Danh sách ngôn ngữ / giọng của Kokoro-82M."""

# lang_code (ký tự đầu của voice id) -> tên ngôn ngữ
LANGS = {
    "a": "English (US)",
    "b": "English (UK)",
    "e": "Español",
    "f": "Français",
    "h": "हिन्दी",
    "i": "Italiano",
    "j": "日本語",
    "p": "Português (BR)",
    "z": "中文",
}

VOICES = {
    "a": ["af_heart", "af_bella", "af_nicole", "af_sarah", "af_sky", "am_adam", "am_michael", "am_fenrir", "am_puck"],
    "b": ["bf_emma", "bf_isabella", "bf_alice", "bf_lily", "bm_george", "bm_fable", "bm_lewis", "bm_daniel"],
    "e": ["ef_dora", "em_alex", "em_santa"],
    "f": ["ff_siwis"],
    "h": ["hf_alpha", "hf_beta", "hm_omega", "hm_psi"],
    "i": ["if_sara", "im_nicola"],
    "j": ["jf_alpha", "jf_gongitsune", "jm_kumo"],
    "p": ["pf_dora", "pm_alex", "pm_santa"],
    "z": ["zf_xiaobei", "zf_xiaoni", "zm_yunjian", "zm_yunxi"],
}

ALL_VOICES = frozenset(v for vs in VOICES.values() for v in vs)
