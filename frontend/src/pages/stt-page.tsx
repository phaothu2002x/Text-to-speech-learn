import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  transcribeAudio,
  type AppConfig,
  type TranscribeResult,
} from "@/lib/api";

const LANGUAGES = [
  { value: "auto", label: "Tự nhận diện" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "en", label: "Tiếng Anh" },
  { value: "zh", label: "Tiếng Trung" },
  { value: "ja", label: "Tiếng Nhật" },
  { value: "ko", label: "Tiếng Hàn" },
  { value: "fr", label: "Tiếng Pháp" },
  { value: "de", label: "Tiếng Đức" },
  { value: "es", label: "Tiếng Tây Ban Nha" },
  { value: "ru", label: "Tiếng Nga" },
  { value: "th", label: "Tiếng Thái" },
];

function pad(n: number, w = 2) {
  return String(n).padStart(w, "0");
}

function clock(sec: number, sep = ".") {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`;
}

function toSrt(r: TranscribeResult) {
  return r.segments
    .map(
      (s, i) =>
        `${i + 1}\n${clock(s.start, ",")} --> ${clock(s.end, ",")}\n${s.text}\n`,
    )
    .join("\n");
}

function download(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SttPage({ config }: { config: AppConfig["stt"] }) {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscribeResult | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const tooBig = !!file && file.size > config.max_upload_mb * 1024 * 1024;

  async function onTranscribe() {
    if (!file || tooBig) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      setResult(await transcribeAudio(file, language, ctrl.signal));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function onCopy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const baseName = file?.name.replace(/\.[^.]+$/, "") || "transcript";

  return (
    <div className="mx-auto max-w-2xl p-4">
      <Card className="w-full">
        <CardHeader>
          <div className="space-y-1.5">
            <CardTitle className="text-2xl">📝 Audio to Text</CardTitle>
            <CardDescription>
              Chuyển file âm thanh thành văn bản · model {config.model} ·
              thiết bị: {config.device}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="stt-audio">File âm thanh / video</Label>
            <input
              id="stt-audio"
              type="file"
              accept="audio/*,video/*,.mp3,.wav,.m4a,.flac,.ogg,.opus,.webm,.mp4"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
                setError(null);
              }}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-transparent file:px-3 file:py-1.5 file:text-foreground"
            />
            <p
              className={
                tooBig
                  ? "text-xs text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {tooBig
                ? `File lớn hơn ${config.max_upload_mb} MB`
                : `Tối đa ${config.max_upload_mb} MB`}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Ngôn ngữ trong file</Label>
            <Select
              value={language}
              items={LANGUAGES}
              onValueChange={(v) => v && setLanguage(v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={onTranscribe} disabled={loading || !file || tooBig}>
              {loading ? "Đang nhận dạng..." : "Chuyển thành văn bản"}
            </Button>
            {loading && (
              <Button variant="outline" onClick={() => abortRef.current?.abort()}>
                Hủy
              </Button>
            )}
          </div>
          {loading && (
            <p className="text-xs text-muted-foreground">
              Lần đầu dùng, model sẽ được tải về nên có thể mất vài phút.
            </p>
          )}

          {error && <p className="text-sm text-destructive">Lỗi: {error}</p>}

          {result && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Ngôn ngữ: {result.language} (
                {Math.round(result.language_probability * 100)}%) · Thời lượng:{" "}
                {clock(result.duration).slice(0, 8)}
              </p>
              <Textarea
                readOnly
                value={result.text}
                className="min-h-44"
                placeholder="(Không nhận được lời nói nào trong file này)"
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={onCopy}>
                  {copied ? "Đã chép ✓" : "Sao chép"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => download(result.text, `${baseName}.txt`)}
                >
                  ⬇ .txt
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!result.segments.length}
                  onClick={() => download(toSrt(result), `${baseName}.srt`)}
                >
                  ⬇ .srt
                </Button>
              </div>

              {result.segments.length > 0 && (
                <details className="rounded-md border p-3 text-sm">
                  <summary className="cursor-pointer font-medium">
                    Chi tiết theo thời gian ({result.segments.length} đoạn)
                  </summary>
                  <ul className="mt-2 space-y-1.5">
                    {result.segments.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {clock(s.start).slice(0, 8)}
                        </span>
                        <span>{s.text}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
