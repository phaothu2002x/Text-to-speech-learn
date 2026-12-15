import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CLONE_ENGINES,
  fetchCloneStatus,
  saveClonedVoice,
  type AppConfig,
  type CloneEngine,
  type ClonedVoice,
} from "@/lib/api";

export function ClonePanel({
  config,
  onVoiceSaved,
}: {
  config: AppConfig["clone"];
  onVoiceSaved: (voice: ClonedVoice) => void;
}) {
  const [refAudio, setRefAudio] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0); // đổi key để xóa file đã chọn trong <input type="file">
  const [refText, setRefText] = useState("");
  const [voiceName, setVoiceName] = useState("");
  const [engine, setEngine] = useState<CloneEngine>("vieneu");
  const [engines, setEngines] = useState<Record<CloneEngine, boolean> | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchCloneStatus(ctrl.signal)
      .then((s) => setEngines(s.engines))
      .catch((e: Error) => {
        if (e.name !== "AbortError")
          setError(`Không kết nối được backend: ${e.message}`);
      });
    return () => ctrl.abort();
  }, []);

  async function onSave() {
    if (!refAudio || !voiceName.trim()) return;
    setSaving(true);
    setError(null);
    setSavedName(null);
    try {
      const saved = await saveClonedVoice({
        name: voiceName.trim(),
        refText,
        refAudio,
        engine,
      });
      setSavedName(saved.name);
      setRefAudio(null);
      setFileKey((k) => k + 1);
      setRefText("");
      setVoiceName("");
      onVoiceSaved(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Tạo giọng clone từ một file mẫu. Sau khi lưu, chọn model clone tương ứng
        ở tab "Giọng có sẵn" để đọc văn bản. Chỉ dùng giọng của bạn hoặc của
        người đã đồng ý cho phép.
      </p>

      <div className="space-y-2">
        <Label>Model clone</Label>
        <Select
          value={engine}
          items={CLONE_ENGINES}
          onValueChange={(v) => v && setEngine(v as CloneEngine)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CLONE_ENGINES.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {engines && !engines[engine] && (
        <p className="text-sm text-destructive">
          Chưa cài môi trường cho model này, xem file requirements-clone.txt.
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="ref-audio">
          File giọng mẫu ({config.min_ref_seconds}–{config.max_ref_seconds}{" "}
          giây, tối đa {config.max_upload_mb} MB, WAV / MP3 / FLAC / OGG)
        </Label>
        <input
          key={fileKey}
          id="ref-audio"
          type="file"
          accept=".wav,.mp3,.flac,.ogg"
          onChange={(e) => setRefAudio(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-transparent file:px-3 file:py-1.5 file:text-foreground"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ref-text">
          Lời thoại trong file mẫu (không bắt buộc)
          {engine === "vieneu" && " · VieNeu không dùng mục này"}
        </Label>
        <Textarea
          id="ref-text"
          value={refText}
          maxLength={config.max_ref_text_chars}
          onChange={(e) => setRefText(e.target.value)}
          placeholder="Chép đúng những gì được nói trong file mẫu. Để trống vẫn chạy được nhưng giọng kém giống hơn."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="voice-name">Tên giọng</Label>
        <Input
          id="voice-name"
          value={voiceName}
          maxLength={config.max_name_chars}
          onChange={(e) => setVoiceName(e.target.value)}
          placeholder="Ví dụ: Giọng của tôi"
        />
      </div>

      <Button
        onClick={onSave}
        disabled={saving || !refAudio || !voiceName.trim()}
      >
        {saving ? "Đang lưu..." : "Tạo giọng clone"}
      </Button>

      {error && <p className="text-sm text-destructive">Lỗi: {error}</p>}

      {savedName && (
        <p className="text-sm text-muted-foreground">
          Đã tạo giọng "{savedName}".
        </p>
      )}
    </div>
  );
}
