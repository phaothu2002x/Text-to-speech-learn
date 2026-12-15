import { useEffect, useState } from "react";
import { AudioResult } from "@/components/audio-result";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteClonedVoice,
  fetchVoices,
  speakWithClonedVoice,
  synthesize,
  type AppConfig,
  type ClonedVoice,
  type Language,
} from "@/lib/api";

type Engine = "kokoro" | "clone";

const ENGINES = [
  { value: "kokoro", label: "Kokoro-82M (giọng dựng sẵn)" },
  { value: "clone", label: "Giọng clone (Qwen3-TTS)" },
];

interface Props {
  config: AppConfig["tts"];
  cloneMaxChars: number;
  clonedVoices: ClonedVoice[];
  onVoicesChanged: () => void;
}

export function KokoroPanel({
  config,
  cloneMaxChars,
  clonedVoices,
  onVoicesChanged,
}: Props) {
  const [engine, setEngine] = useState<Engine>("kokoro");
  const [cloneId, setCloneId] = useState("");
  const [languages, setLanguages] = useState<Language[]>([]);
  const [device, setDevice] = useState("");
  const [langCode, setLangCode] = useState(config.default_voice[0]);
  const [voice, setVoice] = useState(config.default_voice);
  const [speed, setSpeed] = useState(1);
  const [text, setText] = useState(
    "Hello! This is a text to speech demo powered by Kokoro, an 82 million parameter model.",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchVoices(ctrl.signal)
      .then((d) => {
        setLanguages(d.languages);
        setDevice(d.device);
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError")
          setError(`Không kết nối được backend: ${e.message}`);
      });
    return () => ctrl.abort();
  }, []);

  const isClone = engine === "clone";
  const maxChars = isClone ? cloneMaxChars : config.max_chars;
  const selectedClone =
    clonedVoices.find((v) => v.id === cloneId) ?? clonedVoices[0];
  const currentLang = languages.find((l) => l.code === langCode);
  const canGenerate = !!text.trim() && (!isClone || !!selectedClone);

  function onLangChange(code: string) {
    setLangCode(code);
    const first = languages.find((l) => l.code === code)?.voices[0];
    if (first) setVoice(first);
  }

  async function onGenerate() {
    if (!canGenerate) return;
    setLoading(true);
    setError(null);
    try {
      const blob = isClone
        ? await speakWithClonedVoice(selectedClone.id, text)
        : await synthesize({ text, voice, speed });
      setAudioUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function onDeleteClone() {
    if (!selectedClone) return;
    setError(null);
    try {
      await deleteClonedVoice(selectedClone.id);
      setCloneId("");
      onVoicesChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {isClone
          ? "Giọng đã clone và lưu, chạy bằng Qwen3-TTS 0.6B (GPU, tiếng Anh)"
          : `Giọng có sẵn của Kokoro-82M${device && ` · thiết bị: ${device}`}`}
      </p>

      <div className="space-y-2">
        <Label>Model</Label>
        <Select
          value={engine}
          items={ENGINES}
          onValueChange={(v) => v && setEngine(v as Engine)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ENGINES.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="text">Văn bản</Label>
        <Textarea
          id="text"
          value={text}
          maxLength={maxChars}
          onChange={(e) => setText(e.target.value)}
          className="min-h-44"
          placeholder="Nhập văn bản (đúng ngôn ngữ của giọng đã chọn)..."
        />
        <p className="text-right text-xs text-muted-foreground">
          {text.length}/{maxChars}
        </p>
      </div>

      {isClone ? (
        <div className="space-y-2">
          <Label>Giọng clone</Label>
          {clonedVoices.length ? (
            <div className="flex gap-2">
              <Select
                value={selectedClone.id}
                items={clonedVoices.map((v) => ({
                  value: v.id,
                  label: v.name,
                }))}
                onValueChange={(v) => v && setCloneId(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {clonedVoices.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={onDeleteClone}>
                Xóa
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Chưa có giọng clone nào. Sang tab "Clone giọng", tạo giọng rồi bấm
              "Lưu giọng".
            </p>
          )}
        </div>
      ) : (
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
            <Select
              value={voice}
              onValueChange={(v) => v && setVoice(v)}
              disabled={!currentLang}
            >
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
              min={config.speed_min}
              max={config.speed_max}
              step={0.1}
              value={[speed]}
              onValueChange={(v) => setSpeed(Array.isArray(v) ? v[0] : v)}
            />
          </div>
        </div>
      )}

      <Button onClick={onGenerate} disabled={loading || !canGenerate}>
        {loading ? "Đang tạo..." : "Tạo giọng nói"}
      </Button>

      {error && <p className="text-sm text-destructive">Lỗi: {error}</p>}

      {audioUrl && <AudioResult url={audioUrl} filename="tts.wav" />}
    </div>
  );
}
