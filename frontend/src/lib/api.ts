export interface Language {
  code: string
  name: string
  voices: string[]
}

export interface VoicesResponse {
  device: string
  languages: Language[]
}

export interface TTSParams {
  text: string
  voice: string
  speed: number
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json()
    if (typeof body.detail === "string") return body.detail
  } catch {
    /* không phải JSON */
  }
  return res.statusText || `HTTP ${res.status}`
}

export async function fetchVoices(signal?: AbortSignal): Promise<VoicesResponse> {
  const res = await fetch("/api/tts/voices", { signal })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.json()
}

export async function synthesize(params: TTSParams): Promise<Blob> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.blob()
}

export interface CloneParams {
  text: string
  refText: string
  refAudio: File
}

export async function fetchCloneStatus(signal?: AbortSignal): Promise<{ available: boolean }> {
  const res = await fetch("/api/clone/status", { signal })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.json()
}

export async function cloneVoice({ text, refText, refAudio }: CloneParams): Promise<Blob> {
  const form = new FormData()
  form.append("text", text)
  form.append("ref_text", refText)
  form.append("ref_audio", refAudio)
  const res = await fetch("/api/clone", { method: "POST", body: form })
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.blob()
}
