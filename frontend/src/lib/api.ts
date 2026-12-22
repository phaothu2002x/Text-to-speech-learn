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

/** Engine clone giọng: mỗi engine một model, một ngôn ngữ. */
export type CloneEngine = "qwen" | "vieneu";

export const CLONE_ENGINES: {
  value: CloneEngine;
  label: string;
  language: string;
}[] = [
  { value: "vieneu", label: "VieNeu-TTS (tiếng Việt)", language: "tiếng Việt" },
  { value: "qwen", label: "Qwen3-TTS 0.6B (tiếng Anh)", language: "tiếng Anh" },
];

export interface CloneParams {
  text: string;
  refText: string;
  refAudio: File;
  engine: CloneEngine;
}

export async function fetchCloneStatus(
  signal?: AbortSignal,
): Promise<{ engines: Record<CloneEngine, boolean> }> {
  const res = await fetch("/api/clone/status", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function cloneVoice({
  text,
  refText,
  refAudio,
  engine,
}: CloneParams): Promise<Blob> {
  const form = new FormData();
  form.append("engine", engine);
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
  engine: CloneEngine;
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
  engine: CloneEngine;
}): Promise<ClonedVoice> {
  const form = new FormData();
  form.append("engine", params.engine);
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
  stt: {
    max_upload_mb: number;
    model: string;
    device: string;
  };
}

export async function fetchConfig(signal?: AbortSignal): Promise<AppConfig> {
  const res = await fetch("/api/config", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export interface TranscribeSegment {
  start: number;
  end: number;
  text: string;
}

export interface TranscribeResult {
  text: string;
  language: string;
  language_probability: number;
  duration: number;
  segments: TranscribeSegment[];
}

export async function transcribeAudio(
  audio: File,
  language: string,
  signal?: AbortSignal,
): Promise<TranscribeResult> {
  const form = new FormData();
  form.append("audio", audio);
  form.append("language", language);
  const res = await fetch("/api/stt", { method: "POST", body: form, signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export interface StoryScene {
  index: number;
  title: string;
  image: string;
  url: string;
  prompt: string;
  generated_url: string | null;
  upscaled_url: string | null; // bản HD (null nếu chưa phóng to)
  can_undo: boolean;
}

export interface Story {
  slug: string;
  title: string;
  scenes: StoryScene[];
}

export async function fetchStories(signal?: AbortSignal): Promise<Story[]> {
  const res = await fetch("/api/stories", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()).stories;
}

export async function generateSceneImage(
  story: string,
  scene: number,
  prompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch("/api/comfy/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ story, scene, prompt }),
    signal,
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return (await res.json()).url;
}

export async function fetchImageStatus(signal?: AbortSignal): Promise<boolean> {
  const res = await fetch("/api/image/status", { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return Boolean((await res.json()).available);
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function upscaleScene(
  story: string,
  scene: number,
  scale: 2 | 4,
): Promise<string> {
  const r = await postJson<{ upscaled_url: string }>("/api/image/upscale", {
    story,
    scene,
    scale,
  });
  return r.upscaled_url;
}

export async function inpaintScene(
  story: string,
  scene: number,
  mask: Blob,
): Promise<{ url: string; can_undo: boolean }> {
  const form = new FormData();
  form.append("story", story);
  form.append("scene", String(scene));
  form.append("mask", mask, "mask.png");
  const res = await fetch("/api/image/inpaint", { method: "POST", body: form });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export async function undoScene(
  story: string,
  scene: number,
): Promise<{ url: string; can_undo: boolean }> {
  return postJson("/api/image/undo", { story, scene });
}

export interface VideoStatus {
  state: "idle" | "running" | "done" | "error";
  message: string;
  progress: number; // 0–100
  url: string | null; // video đã dựng (nếu có)
}

export async function fetchVideoStatus(story: string, signal?: AbortSignal): Promise<VideoStatus> {
  const res = await fetch(`/api/video/${encodeURIComponent(story)}`, { signal });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json();
}

export function renderVideo(
  story: string,
  voiceId: string | null,
  narration: Record<number, string>,
): Promise<VideoStatus> {
  return postJson("/api/video/render", { story, voice_id: voiceId, narration });
}
