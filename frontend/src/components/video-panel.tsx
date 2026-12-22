import { useEffect, useState } from "react";
import { Clapperboard, Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useClonedVoices } from "@/hooks/use-cloned-voices";
import { fetchVideoStatus, renderVideo, type Story, type VideoStatus } from "@/lib/api";

const POLL_MS = 2000;

/** Nút "Dựng video" của một truyện: chọn giọng, sửa lời đọc, theo dõi tiến độ và xem kết quả. */
export function VideoPanel({ story }: { story: Story }) {
  const [open, setOpen] = useState(false);
  const { voices, reload } = useClonedVoices();
  const [voiceId, setVoiceId] = useState<string | null>(null); // null = chưa chọn, "" = không đọc
  const [narration, setNarration] = useState<Record<number, string>>({});
  const [status, setStatus] = useState<VideoStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const running = status?.state === "running";
  // Mặc định chọn giọng tiếng Việt đầu tiên
  const voice = voiceId ?? voices.find((v) => v.engine === "vieneu")?.id ?? "";

  useEffect(() => {
    const ctrl = new AbortController();
    fetchVideoStatus(story.slug, ctrl.signal)
      .then(setStatus)
      .catch(() => {
        /* backend chưa có tính năng này hoặc chưa sẵn sàng */
      });
    return () => ctrl.abort();
  }, [story.slug]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      fetchVideoStatus(story.slug)
        .then(setStatus)
        .catch((e: Error) => setError(e.message));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [running, story.slug]);

  function toggle() {
    if (!open) void reload();
    setOpen(!open);
  }

  async function start() {
    setError(null);
    try {
      setStatus(await renderVideo(story.slug, voice || null, narration));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không bắt đầu dựng được");
    }
  }

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Ghép ảnh của truyện thành video 1080p có lời đọc và nhạc nền.
        </p>
        <Button onClick={toggle} variant={open ? "outline" : "default"}>
          <Clapperboard className="size-4" />
          {open ? "Thu gọn" : "Dựng video"}
        </Button>
      </div>

      {open && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor={`voice-${story.slug}`}>Giọng đọc (giọng clone đã lưu)</Label>
            <select
              id={`voice-${story.slug}`}
              value={voice}
              onChange={(e) => setVoiceId(e.target.value)}
              disabled={running}
              className="h-9 w-full max-w-xs rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Không đọc (chỉ nhạc)</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.engine === "vieneu" ? "tiếng Việt" : "tiếng Anh"})
                </option>
              ))}
            </select>
          </div>
          {voice && (
            <div className="grid gap-2 sm:grid-cols-2">
              {story.scenes.map((s) => (
                <div key={s.index} className="space-y-1">
                  <Label htmlFor={`line-${story.slug}-${s.index}`} className="text-xs">
                    Lời đọc cảnh {s.index}
                  </Label>
                  <Input
                    id={`line-${story.slug}-${s.index}`}
                    value={narration[s.index] ?? s.title}
                    onChange={(e) => setNarration({ ...narration, [s.index]: e.target.value })}
                    disabled={running}
                  />
                </div>
              ))}
            </div>
          )}
          <Button onClick={start} disabled={running}>
            {running ? "Đang dựng..." : "Bắt đầu dựng"}
          </Button>
        </div>
      )}

      {running && (
        <div className="space-y-1" role="status">
          <p className="flex items-center gap-2 text-sm">
            <LoaderCircle className="size-4 animate-spin" />
            {status.message} ({status.progress}%)
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${status.progress}%` }} />
          </div>
        </div>
      )}
      {status?.state === "error" && <p className="text-sm text-destructive">{status.message}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {status?.url && (
        <div className="space-y-2">
          <video key={status.url} src={status.url} controls className="aspect-video w-full max-w-2xl rounded-lg bg-black" />
          <a href={status.url} download={`${story.slug}.mp4`} className="inline-flex items-center gap-1.5 text-sm font-medium underline">
            <Download className="size-4" />
            Tải video
          </a>
        </div>
      )}
    </div>
  );
}
