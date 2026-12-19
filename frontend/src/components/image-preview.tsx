import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Brush,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  LoaderCircle,
  Scaling,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { MaskCanvas, type MaskHandle } from "@/components/mask-canvas";
import {
  inpaintScene,
  undoScene,
  upscaleScene,
  type StoryScene,
} from "@/lib/api";

export interface PreviewItem {
  slug: string;
  storyTitle: string;
  scene: StoryScene;
}

export interface PreviewJob {
  status: "idle" | "queued" | "running" | "error";
  url?: string;
  error?: string;
}

type Op = "upscale" | "inpaint" | "undo" | null;
type Notice = { kind: "ok" | "error"; text: string } | null;

interface Props {
  items: PreviewItem[];
  index: number;
  getJob: (item: PreviewItem) => PreviewJob;
  imageAvailable: boolean | null; // null = đang kiểm tra
  onClose: () => void;
  onNavigate: (index: number) => void;
  onGenerate: (item: PreviewItem) => void;
  /** Cập nhật cảnh sau khi sửa ảnh (url ảnh chính mới, bản HD, undo) */
  onPatch: (
    item: PreviewItem,
    patch: Partial<Pick<StoryScene, "generated_url" | "upscaled_url" | "can_undo">>,
  ) => void;
}

const FOCUSABLE =
  'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])';

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-b p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <span className="text-muted-foreground">{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

export function ImagePreview({
  items,
  index,
  getJob,
  imageAvailable,
  onClose,
  onNavigate,
  onGenerate,
  onPatch,
}: Props) {
  const item = items[index];
  const { scene, slug } = item;
  const job = getJob(item);
  const rootRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<MaskHandle>(null);

  const [op, setOp] = useState<Op>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [scale, setScale] = useState<2 | 4>(2);
  const [editing, setEditing] = useState(false);
  const [erase, setErase] = useState(false);
  const [brush, setBrush] = useState(40);
  const [strokeCount, setStrokeCount] = useState(0);
  const [showHD, setShowHD] = useState(false);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const hasRaster = Boolean(job.url ?? scene.generated_url);
  const mainUrl = job.url ?? scene.generated_url ?? scene.url;
  const hd = scene.upscaled_url;
  const shownUrl = showHD && hd && !editing ? hd : mainUrl;
  const queueBusy = job.status === "queued" || job.status === "running";
  const busy = op !== null || queueBusy;
  const toolsOff = !hasRaster || imageAvailable !== true;

  // Đổi cảnh: đặt lại trạng thái chỉnh sửa
  useEffect(() => {
    setEditing(false);
    setStrokeCount(0);
    setNotice(null);
    setShowHD(false);
    setNat(null);
    maskRef.current?.clear();
  }, [slug, scene.index]);

  // Khóa scroll nền + trả focus khi đóng
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    rootRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, []);

  // Phím tắt: Esc đóng, ←/→ chuyển cảnh, Tab giữ trong dialog
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const t = e.target as HTMLElement;
      const typing = t.closest('[role="slider"], input, textarea');
      if (!typing && e.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
      if (!typing && e.key === "ArrowRight" && index < items.length - 1)
        onNavigate(index + 1);
      if (e.key === "Tab" && rootRef.current) {
        const els = [...rootRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
        if (els.length === 0) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (!rootRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onNavigate]);

  async function run(kind: Exclude<Op, null>, fn: () => Promise<string>) {
    setOp(kind);
    setNotice(null);
    try {
      setNotice({ kind: "ok", text: await fn() });
    } catch (e) {
      setNotice({
        kind: "error",
        text: e instanceof Error ? e.message : "Thao tác thất bại",
      });
    } finally {
      setOp(null);
    }
  }

  const doUpscale = () =>
    run("upscale", async () => {
      const url = await upscaleScene(slug, scene.index, scale);
      onPatch(item, { upscaled_url: url });
      setShowHD(true);
      return `Đã phóng to x${scale}. Bản HD sẵn sàng để tải.`;
    });

  const doInpaint = () =>
    run("inpaint", async () => {
      const mask = await maskRef.current?.exportMask();
      if (!mask) throw new Error("Không xuất được mask");
      const r = await inpaintScene(slug, scene.index, mask);
      onPatch(item, {
        generated_url: r.url,
        upscaled_url: null,
        can_undo: r.can_undo,
      });
      maskRef.current?.clear();
      setShowHD(false);
      return "Đã xóa vùng đã tô. Bản HD cũ (nếu có) đã bị xóa, hãy phóng to lại.";
    });

  const doUndo = () =>
    run("undo", async () => {
      const r = await undoScene(slug, scene.index);
      onPatch(item, {
        generated_url: r.url,
        upscaled_url: null,
        can_undo: r.can_undo,
      });
      setShowHD(false);
      return "Đã hoàn tác lần xóa gần nhất.";
    });

  async function copyPrompt() {
    await navigator.clipboard.writeText(scene.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const downloadName = `${slug}-canh-${scene.index}${showHD && hd ? "-hd" : ""}.png`;
  const label = `Cảnh ${scene.index}: ${scene.title}`;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none animate-in fade-in-0 duration-150"
    >
      {/* Thanh tiêu đề */}
      <header className="flex items-center gap-2 border-b px-3 py-2 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">
            {item.storyTitle} · {index + 1}/{items.length}
          </p>
          <h2 className="truncate text-sm font-semibold sm:text-base">{label}</h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cảnh trước"
          title="Cảnh trước (←)"
          disabled={index === 0}
          onClick={() => onNavigate(index - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cảnh sau"
          title="Cảnh sau (→)"
          disabled={index === items.length - 1}
          onClick={() => onNavigate(index + 1)}
        >
          <ChevronRight />
        </Button>
        <a
          href={shownUrl}
          download={downloadName}
          title="Tải ảnh về"
          aria-label="Tải ảnh về"
          className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-muted"
        >
          <Download className="size-4" />
        </a>
        <a
          href={shownUrl}
          target="_blank"
          rel="noreferrer"
          title="Mở ảnh gốc trong tab mới"
          aria-label="Mở ảnh gốc trong tab mới"
          className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-muted"
        >
          <ExternalLink className="size-4" />
        </a>
        <Button variant="ghost" size="icon" aria-label="Đóng" onClick={onClose}>
          <X />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Khung ảnh: bấm nền tối để đóng */}
        <div
          className="relative flex min-h-[50dvh] flex-1 items-center justify-center bg-[radial-gradient(circle_at_center,var(--muted),transparent_80%)] bg-muted/40 p-4 lg:min-h-0"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="relative inline-block">
            <img
              key={shownUrl}
              src={shownUrl}
              alt={label}
              draggable={false}
              onLoad={(e) =>
                setNat({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                })
              }
              className="block max-h-[60dvh] max-w-[calc(100vw-2rem)] rounded-lg object-contain shadow-2xl ring-1 ring-border select-none lg:max-h-[calc(100dvh-8rem)] lg:max-w-[calc(100vw-26rem)]"
            />
            {editing && nat && (
              <MaskCanvas
                ref={maskRef}
                width={nat.w}
                height={nat.h}
                brush={brush}
                erase={erase}
                disabled={busy}
                onStrokesChange={setStrokeCount}
              />
            )}
            {op && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-black/55 text-sm font-medium text-white backdrop-blur-[2px]">
                <LoaderCircle className="size-6 animate-spin" />
                {op === "upscale"
                  ? "Đang phóng to ảnh (5–30 giây)..."
                  : op === "inpaint"
                    ? "Đang xóa vùng đã tô..."
                    : "Đang hoàn tác..."}
              </div>
            )}
          </div>
          {hd && !editing && (
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-full border bg-background/90 p-1 text-xs shadow-lg backdrop-blur">
              {[
                { v: false, t: "Gốc" },
                { v: true, t: "HD" },
              ].map((o) => (
                <button
                  key={o.t}
                  type="button"
                  onClick={() => setShowHD(o.v)}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    showHD === o.v
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {o.t}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Panel công cụ bên phải */}
        <aside className="w-full shrink-0 border-t bg-card lg:w-[360px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          {(imageAvailable === false || (!hasRaster && imageAvailable)) && (
            <div className="border-b bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
              {imageAvailable === false
                ? "Chưa cài môi trường xử lý ảnh."
                : "Hãy tạo ảnh bằng ComfyUI trước khi phóng to hoặc xóa vùng."}
            </div>
          )}

          <Section icon={<Scaling className="size-4" />} title="Phóng to ảnh (Upscale)">
            <div className="grid grid-cols-2 gap-2">
              {([2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={toolsOff || busy}
                  onClick={() => setScale(s)}
                  aria-pressed={scale === s}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                    scale === s
                      ? "border-primary bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  x{s}
                </button>
              ))}
            </div>
            <Button className="w-full" disabled={toolsOff || busy} onClick={doUpscale}>
              {op === "upscale" ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Scaling />
              )}
              {op === "upscale" ? "Đang phóng to..." : `Phóng to x${scale}`}
            </Button>
            {hd && (
              <a
                href={hd}
                download={`${slug}-canh-${scene.index}-hd.png`}
                className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                <Download className="size-4" />
                Tải bản HD
              </a>
            )}
          </Section>

          <Section icon={<Eraser className="size-4" />} title="Xóa vùng không muốn (Inpaint)">
            {!editing ? (
              <Button
                variant="outline"
                className="w-full"
                disabled={toolsOff || busy}
                onClick={() => setEditing(true)}
              >
                <Brush />
                Bật chế độ tô vùng cần xóa
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Tô lên vùng cần xóa (màu đỏ) rồi bấm &quot;Xóa vùng đã tô&quot;.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={erase ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => setErase(false)}
                    aria-pressed={!erase}
                  >
                    <Brush /> Vẽ
                  </Button>
                  <Button
                    variant={erase ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => setErase(true)}
                    aria-pressed={erase}
                  >
                    <Eraser /> Tẩy
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Cỡ cọ</span>
                    <span>{brush}px</span>
                  </div>
                  <Slider
                    min={5}
                    max={150}
                    value={[brush]}
                    aria-label="Cỡ cọ"
                    onValueChange={(v) => setBrush(Array.isArray(v) ? v[0] : v)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={strokeCount === 0 || busy}
                    onClick={() => maskRef.current?.undo()}
                  >
                    <Undo2 /> Hoàn tác nét
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={strokeCount === 0 || busy}
                    onClick={() => maskRef.current?.clear()}
                  >
                    <Trash2 /> Xóa hết nét
                  </Button>
                </div>
                <Button
                  className="w-full"
                  disabled={strokeCount === 0 || busy}
                  onClick={doInpaint}
                >
                  {op === "inpaint" ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Wand2 />
                  )}
                  {op === "inpaint" ? "Đang xử lý..." : "Xóa vùng đã tô"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  disabled={busy}
                  onClick={() => {
                    maskRef.current?.clear();
                    setEditing(false);
                  }}
                >
                  Thoát chế độ tô
                </Button>
              </div>
            )}
            {scene.can_undo && (
              <Button
                variant="outline"
                className="w-full"
                disabled={busy || imageAvailable !== true}
                onClick={doUndo}
              >
                {op === "undo" ? <LoaderCircle className="animate-spin" /> : <Undo2 />}
                Hoàn tác lần xóa gần nhất
              </Button>
            )}
          </Section>

          {notice && (
            <div
              role="status"
              className={`mx-4 mt-4 rounded-lg border px-3 py-2 text-xs ${
                notice.kind === "error"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {notice.text}
            </div>
          )}

          <Section icon={<Sparkles className="size-4" />} title="Tạo ảnh bằng ComfyUI">
            <p className="max-h-40 overflow-y-auto rounded-md bg-muted p-2 text-xs leading-relaxed text-muted-foreground">
              {scene.prompt}
            </p>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                size="sm"
                disabled={busy}
                onClick={() => onGenerate(item)}
              >
                {job.status === "running"
                  ? "Đang tạo..."
                  : job.status === "queued"
                    ? "Đang chờ..."
                    : hasRaster
                      ? "Tạo lại ảnh"
                      : "Tạo ảnh"}
              </Button>
              <Button variant="outline" size="sm" onClick={copyPrompt}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Đã chép" : "Chép prompt"}
              </Button>
            </div>
            {job.status === "error" && (
              <p className="text-xs text-destructive">{job.error}</p>
            )}
          </Section>
        </aside>
      </div>
    </div>
  );
}
