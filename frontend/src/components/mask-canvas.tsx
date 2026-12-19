import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";

interface Stroke {
  erase: boolean;
  size: number; // px theo hệ toạ độ ảnh gốc
  points: { x: number; y: number }[];
}

export interface MaskHandle {
  undo: () => void;
  clear: () => void;
  /** Xuất mask PNG: vùng tô = trắng, còn lại = đen */
  exportMask: () => Promise<Blob | null>;
}

interface Props {
  /** Kích thước gốc của ảnh (canvas dùng đúng độ phân giải này) */
  width: number;
  height: number;
  brush: number; // cỡ cọ hiển thị (px màn hình)
  erase: boolean;
  disabled?: boolean;
  onStrokesChange: (count: number) => void;
  ref?: Ref<MaskHandle>;
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  s: Stroke,
  color: string,
  eraseMode: "composite" | "black",
) {
  ctx.save();
  if (s.erase) {
    if (eraseMode === "composite") ctx.globalCompositeOperation = "destination-out";
    else color = "#000";
  }
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = s.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const [first, ...rest] = s.points;
  if (rest.length === 0) {
    ctx.beginPath();
    ctx.arc(first.x, first.y, s.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const p of rest) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Canvas tô mask phủ đúng lên ảnh (cùng kích thước hiển thị). */
export function MaskCanvas({
  width,
  height,
  brush,
  erase,
  disabled,
  onStrokesChange,
  ref,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  const redraw = useCallback(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes.current) drawStroke(ctx, s, "#ef4444", "composite");
  }, []);

  useImperativeHandle(ref, () => ({
    undo() {
      strokes.current.pop();
      redraw();
      onStrokesChange(strokes.current.length);
    },
    clear() {
      strokes.current = [];
      redraw();
      onStrokesChange(0);
    },
    exportMask() {
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d")!;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, width, height);
      for (const s of strokes.current) drawStroke(ctx, s, "#fff", "black");
      return new Promise((resolve) => out.toBlob(resolve, "image/png"));
    },
  }));

  // Đổi kích thước ảnh => xóa nét cũ
  useEffect(() => {
    strokes.current = [];
    onStrokesChange(0);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  // Quy đổi toạ độ con trỏ (màn hình) sang toạ độ ảnh gốc
  function toImage(e: ReactPointerEvent) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height,
      scale: width / rect.width,
      sx: e.clientX - rect.left,
      sy: e.clientY - rect.top,
    };
  }

  function onDown(e: ReactPointerEvent) {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toImage(e);
    current.current = {
      erase,
      size: brush * p.scale,
      points: [{ x: p.x, y: p.y }],
    };
    strokes.current.push(current.current);
    redraw();
  }

  function onMove(e: ReactPointerEvent) {
    const p = toImage(e);
    setCursor({ x: p.sx, y: p.sy });
    if (!current.current) return;
    current.current.points.push({ x: p.x, y: p.y });
    redraw();
  }

  function onUp() {
    if (!current.current) return;
    current.current = null;
    onStrokesChange(strokes.current.length);
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => setCursor(null)}
        className="absolute inset-0 size-full touch-none opacity-60"
        style={{ cursor: "none" }}
      />
      {cursor && !disabled && (
        <span
          className={`pointer-events-none absolute rounded-full border-2 ${
            erase ? "border-sky-400" : "border-white"
          } shadow-[0_0_0_1px_rgba(0,0,0,0.6)]`}
          style={{
            width: brush,
            height: brush,
            left: cursor.x - brush / 2,
            top: cursor.y - brush / 2,
          }}
        />
      )}
    </>
  );
}
