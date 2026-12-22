/**
 * Hình học thuần (không React) dùng chung cho shapes, icons và particles.
 * Tất cả là hàm xác định, đơn vị tùy ý (thường là px hoặc đơn vị viewBox).
 */

export type Point = { x: number; y: number };

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Tiến độ 0→1 của riêng đoạn [start, end] trong progress tổng (đã kẹp). */
export const stage = (progress: number, start: number, end: number): number =>
  end <= start ? (progress >= end ? 1 : 0) : clamp01((progress - start) / (end - start));

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

const dist = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

export const polylineLength = (points: readonly Point[]): number => {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1]!, points[i]!);
  return total;
};

/** Các điểm của đường gấp khúc đến hết `fraction` (0→1) tổng chiều dài; đoạn cuối bị cắt đúng chỗ. */
export const partialPolyline = (points: readonly Point[], fraction: number): Point[] => {
  if (points.length === 0) return [];
  const t = clamp01(fraction);
  if (t >= 1) return points.slice();
  if (t <= 0) return [points[0]!];

  const target = polylineLength(points) * t;
  const out: Point[] = [points[0]!];
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const seg = dist(a, b);
    if (walked + seg >= target) {
      const local = seg === 0 ? 0 : (target - walked) / seg;
      out.push({ x: lerp(a.x, b.x, local), y: lerp(a.y, b.y, local) });
      return out;
    }
    out.push(b);
    walked += seg;
  }
  return out;
};

/** Điểm tại `fraction` của chiều dài đường gấp khúc, kèm góc (radian) của đoạn tại đó. */
export const pointAtFraction = (
  points: readonly Point[],
  fraction: number,
): Point & { angle: number } => {
  const first = points[0] ?? { x: 0, y: 0 };
  if (points.length < 2) return { ...first, angle: 0 };

  const target = polylineLength(points) * clamp01(fraction);
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const seg = dist(a, b);
    if (seg === 0) continue;
    if (walked + seg >= target || i === points.length - 1) {
      const local = clamp01((target - walked) / seg);
      return {
        x: lerp(a.x, b.x, local),
        y: lerp(a.y, b.y, local),
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    walked += seg;
  }
  return { ...first, angle: 0 };
};

export type ElbowMode = "straight" | "hv" | "vh";

/** Đường nối từ `from` đến `to`: thẳng, hoặc gấp một góc vuông (ngang trước / dọc trước). */
export const elbowPoints = (from: Point, to: Point, mode: ElbowMode = "straight"): Point[] => {
  if (mode === "straight" || from.x === to.x || from.y === to.y) return [from, to];
  const corner: Point = mode === "hv" ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
  return [from, corner, to];
};

/**
 * Vị trí (0→1 dọc đường) của các gói dữ liệu chạy lặp. Xác định theo frame:
 * mỗi `periodFrames` frame một gói đi hết đường, `count` gói cách đều nhau.
 */
export const packetFractions = (frame: number, count: number, periodFrames: number): number[] => {
  if (count <= 0 || periodFrames <= 0) return [];
  return Array.from({ length: count }, (_, i) => {
    const raw = frame / periodFrames + i / count;
    return ((raw % 1) + 1) % 1;
  });
};

export const pointsAttr = (points: readonly Point[]): string =>
  points.map((p) => `${round(p.x)},${round(p.y)}`).join(" ");

const round = (v: number): number => Math.round(v * 100) / 100;
