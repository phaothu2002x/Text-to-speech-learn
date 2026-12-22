/** Hình học bố cục thuần cho các scene (đơn vị px, khung 1920×1080 làm chuẩn). */

/** Tâm của `count` cột chia đều bề rộng `width`, chừa lề `margin` hai bên. */
export const columnCenters = (count: number, width: number, margin = 80): number[] => {
  const cell = (width - margin * 2) / count;
  return Array.from({ length: count }, (_, i) => margin + cell * (i + 0.5));
};

export type Cell = { cx: number; cy: number };

/** Lưới tối đa `perRow` ô mỗi hàng, hàng cuối được canh giữa. */
export const gridCells = (
  count: number,
  perRow: number,
  center: { x: number; y: number },
  cellW: number,
  cellH: number,
): Cell[] => {
  const rows = Math.ceil(count / perRow);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? count - row * perRow : perRow;
    return {
      cx: center.x + ((i % perRow) - (inRow - 1) / 2) * cellW,
      cy: center.y + (row - (rows - 1) / 2) * cellH,
    };
  });
};

/** Chỉ số các máy hỏng: rải xác định, không dồn một góc. */
export const failedIndices = (count: number, failed: number): number[] => {
  // Sắp theo phần lẻ của bội số tỉ lệ vàng → phân bố đều mà không thẳng hàng.
  const order = Array.from({ length: count }, (_, i) => i).sort(
    (a, b) => ((a * 0.618034) % 1) - ((b * 0.618034) % 1),
  );
  return order.slice(1, failed + 1).concat(failed >= count ? order.slice(0, 1) : []);
};

export type KenBurnsMotion = "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "pan-up" | "pan-down";

/**
 * Ken Burns: `t` 0→1. Trả về scale và độ dịch (% kích thước khung), bảo đảm không lộ mép ảnh.
 * "pan-left" = khung hình trôi sang trái trên ảnh.
 */
export const kenBurns = (
  motion: KenBurnsMotion,
  maxScale: number,
  t: number,
): { scale: number; x: number; y: number } => {
  const p = Math.min(1, Math.max(0, t));
  if (motion === "zoom-in") return { scale: 1 + (maxScale - 1) * p, x: 0, y: 0 };
  if (motion === "zoom-out") return { scale: maxScale - (maxScale - 1) * p, x: 0, y: 0 };
  const reach = ((maxScale - 1) / 2) * 100;
  const offset = reach * (2 * p - 1);
  const x = motion === "pan-left" ? offset : motion === "pan-right" ? -offset : 0;
  const y = motion === "pan-up" ? offset : motion === "pan-down" ? -offset : 0;
  return { scale: maxScale, x, y };
};
