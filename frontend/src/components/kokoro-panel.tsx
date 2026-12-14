import { useEffect, useState } from "react"
import { AudioResult } from "@/components/audio-result"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { fetchVoices, synthesize, type Language } from "@/lib/api"

const MAX_CHARS = 5000

export function KokoroPanel() {
  const [languages, setLanguages] = useState<Language[]>([])
  const [device, setDevice] = useState("")
  const [langCode, setLangCode] = useState("a")
  const [voice, setVoice] = useState("af_heart")
  const [speed, setSpeed] = useState(1)
  const [text, setText] = useState(
    "Hello! This is a text to speech demo powered by Kokoro, an 82 million parameter model.",
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchVoices(ctrl.signal)
      .then((d) => {
        setLanguages(d.languages)
        setDevice(d.device)
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(`Không kết nối được backend: ${e.message}`)
      })
    return () => ctrl.abort()
  }, [])

  const currentLang = languages.find((l) => l.code === langCode)

  function onLangChange(code: string) {
    setLangCode(code)
    const first = languages.find((l) => l.code === code)?.voices[0]
    if (first) setVoice(first)
  }

  async function onGenerate() {
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    try {
      const blob = await synthesize({ text, voice, speed })
      setAudioUrl(URL.createObjectURL(blob))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Giọng có sẵn của Kokoro-82M{device && ` · thiết bị: ${device}`}
      </p>

      <div className="space-y-2">
        <Label htmlFor="text">Văn bản</Label>
        <Textarea
          id="text"
          value={text}
          maxLength={MAX_CHARS}
          onChange={(e) => setText(e.target.value)}
          className="min-h-44"
          placeholder="Nhập văn bản (đúng ngôn ngữ của giọng đã chọn)..."
        />
        <p className="text-right text-xs text-muted-foreground">
          {text.length}/{MAX_CHARS}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Ngôn ngữ</Label>
          <Select
            value={langCode}
            items={languages.map((l) => ({ value: l.code, label: l.name }))}
            onValueChange={(v) => v && onLangChange(v)}
            disabled={!languages.length}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {languages.map((l) => (
                <SelectItem key={l.code} value={l.code}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Giọng</Label>
          <Select value={voice} onValueChange={(v) => v && setVoice(v)} disabled={!currentLang}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currentLang?.voices.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <Label>Tốc độ: {speed.toFixed(1)}x</Label>
          <Slider
            min={0.5}
            max={2}
            step={0.1}
            value={[speed]}
            onValueChange={(v) => setSpeed(Array.isArray(v) ? v[0] : v)}
          />
        </div>
      </div>

      <Button onClick={onGenerate} disabled={loading || !text.trim()}>
        {loading ? "Đang tạo..." : "Tạo giọng nói"}
      </Button>

      {error && <p className="text-sm text-destructive">Lỗi: {error}</p>}

      {audioUrl && <AudioResult url={audioUrl} filename="tts.wav" />}
    </div>
  )
}
