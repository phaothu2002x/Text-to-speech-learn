export interface Language {
  code: string;
  name: string;
  voices: string[];
}

export interface VoicesResponse {
  device: string;
  languages: Language[];
}

export interface TTSParams {
  text: string;
  voice: string;
  speed: number;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return body.detail;
  } catch {
    /* không phải JSON */
  }
  return res.statusText || `HTTP ${res.status}`;
}

export async function fetchVoices(
  signal?: AbortSignal,
): Promise<VoicesResponse> {
  const res = await fetch("/api/tts/voices", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function synthesize(params: TTSParams): Promise<Blob> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.blob();
}

export interface CloneParams {
  text: string;
  refText: string;
  refAudio: File;
}

export async function fetchCloneStatus(
  signal?: AbortSignal,
): Promise<{ available: boolean }> {
  const res = await fetch("/api/clone/status", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function cloneVoice({
  text,
  refText,
  refAudio,
}: CloneParams): Promise<Blob> {
  const form = new FormData();
  form.append("text", text);
  form.append("ref_text", refText);
  form.append("ref_audio", refAudio);
  const res = await fetch("/api/clone", { method: "POST", body: form });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.blob();
}

export interface ClonedVoice {
  id: string;
  name: string;
  ref_text: string;
}

export async function fetchClonedVoices(
  signal?: AbortSignal,
): Promise<ClonedVoice[]> {
  const res = await fetch("/api/clone/voices", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()).voices;
}

export async function saveClonedVoice(params: {
  name: string;
  refText: string;
  refAudio: File;
}): Promise<ClonedVoice> {
  const form = new FormData();
  form.append("name", params.name);
  form.append("ref_text", params.refText);
  form.append("ref_audio", params.refAudio);
  const res = await fetch("/api/clone/voices", { method: "POST", body: form });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function deleteClonedVoice(id: string): Promise<void> {
  const res = await fetch(`/api/clone/voices/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(await errorMessage(res));
}

export async function speakWithClonedVoice(
  id: string,
  text: string,
): Promise<Blob> {
  const res = await fetch(`/api/clone/voices/${encodeURIComponent(id)}/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.blob();
}

export interface AppConfig {
  tts: {
    max_chars: number;
    speed_min: number;
    speed_max: number;
    default_voice: string;
  };
  clone: {
    max_text_chars: number;
    max_ref_text_chars: number;
    max_name_chars: number;
    max_upload_mb: number;
    min_ref_seconds: number;
    max_ref_seconds: number;
  };
}

export async function fetchConfig(signal?: AbortSignal): Promise<AppConfig> {
  const res = await fetch("/api/config", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}
