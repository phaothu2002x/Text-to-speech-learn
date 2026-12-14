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
