import { random } from "remotion";
import { clamp01, easeOutCubic, lerp } from "../shapes/geometry";

/**
 * Rải hạt hình học XÁC ĐỊNH: mọi giá trị ngẫu nhiên lấy từ random(seed) của Remotion
 * (không Math.random), nên cùng seed + tham số luôn cho cùng kết quả ở mọi frame/lần render.
 */

export type ParticleShape = "circle" | "square" | "triangle";

export type Region =
  | { kind: "rect"; x: number; y: number; width: number; height: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number };

export type Particle = {
  /** Vị trí cuối (tâm hạt). */
  x: number;
  y: number;
  /** Vị trí xuất phát khi chưa tụ lại. */
  fromX: number;
  fromY: number;
  size: number;
  shape: ParticleShape;
  colorIndex: number;
  rotation: number;
  /** Độ trễ 0→PARTICLE_MAX_DELAY, rải đều để hạt không hiện cùng lúc. */
  delay: number;
};

export type ScatterOptions = {
  seed: number | string;
  region: Region;
  /** Số hạt trên 1000 đơn vị diện tích. Bỏ qua nếu có `count`. */
  density?: number;
  count?: number;
  shapes?: readonly ParticleShape[];
  minSize?: number;
  maxSize?: number;
  colorCount?: number;
  /** Khoảng hạt bay từ xa vào khi tụ lại (đơn vị vùng). */
  scatterDistance?: number;
  /** "random" (mặc định) hoặc "grid": lưới lệch nhẹ, phủ đều, hình đứng thẳng như video mẫu. */
  layout?: "random" | "grid";
  /** Chỉ cho "grid": giữ lại hạt có tâm nằm trong một trong các vùng này. */
  mask?: readonly Region[];
};

export const PARTICLE_MAX_DELAY = 0.4;
const PARTICLE_SPAN = 1 - PARTICLE_MAX_DELAY;

export const regionArea = (r: Region): number =>
  r.kind === "rect" ? r.width * r.height : Math.PI * r.rx * r.ry;

export const insideRegion = (r: Region, x: number, y: number): boolean => {
  if (r.kind === "rect") {
    return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
  }
  const nx = (x - r.cx) / r.rx;
  const ny = (y - r.cy) / r.ry;
  return nx * nx + ny * ny <= 1 + 1e-9;
};

export const particleCount = (opts: Pick<ScatterOptions, "region" | "density" | "count">): number => {
  if (opts.count !== undefined) return Math.max(0, Math.floor(opts.count));
  const density = opts.density ?? 1.6;
  return Math.max(0, Math.round((regionArea(opts.region) / 1000) * density));
};

const ALL_SHAPES: readonly ParticleShape[] = ["circle", "square", "triangle"];

/** Tâm các ô lưới (hàng so le nhẹ) nằm trong vùng và mask; bước lưới suy từ count/density. */
const gridCells = (opts: ScatterOptions) => {
  const { region, mask } = opts;
  const target = particleCount(opts);
  if (target <= 0) return { step: 1, cells: [] as { x: number; y: number }[] };
  const step =
    opts.count !== undefined
      ? Math.sqrt(regionArea(region) / target)
      : Math.sqrt(1000 / (opts.density ?? 1.6));
  const box =
    region.kind === "rect"
      ? region
      : { x: region.cx - region.rx, y: region.cy - region.ry, width: region.rx * 2, height: region.ry * 2 };
  const cols = Math.max(1, Math.floor(box.width / step));
  const rows = Math.max(1, Math.floor(box.height / step));
  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = box.x + ((col + (row % 2 ? 0.68 : 0.32)) * box.width) / cols;
      const y = box.y + ((row + 0.5) * box.height) / rows;
      if (!insideRegion(region, x, y)) continue;
      if (mask && !mask.some((m) => insideRegion(m, x, y))) continue;
      cells.push({ x, y });
    }
  }
  return { step, cells };
};

export const generateParticles = (opts: ScatterOptions): Particle[] => {
  const {
    seed,
    region,
    shapes = ALL_SHAPES,
    minSize = 4,
    maxSize = 12,
    colorCount = 1,
    scatterDistance = 60,
  } = opts;
  const r = (i: number, key: string): number => random(`${seed}|${i}|${key}`);

  const grid = opts.layout === "grid" ? gridCells(opts) : undefined;
  const n = grid ? grid.cells.length : particleCount(opts);
  const sizeCap = grid ? Math.min(maxSize, grid.step * 0.8) : maxSize;

  return Array.from({ length: n }, (_, i) => {
    let x: number;
    let y: number;
    if (grid) {
      x = grid.cells[i]!.x + (r(i, "x") - 0.5) * grid.step * 0.22;
      y = grid.cells[i]!.y + (r(i, "y") - 0.5) * grid.step * 0.22;
    } else if (region.kind === "rect") {
      x = region.x + r(i, "x") * region.width;
      y = region.y + r(i, "y") * region.height;
    } else {
      const angle = r(i, "a") * Math.PI * 2;
      const radius = Math.sqrt(r(i, "r"));
      x = region.cx + Math.cos(angle) * radius * region.rx;
      y = region.cy + Math.sin(angle) * radius * region.ry;
    }
    const fromAngle = r(i, "fa") * Math.PI * 2;
    const fromDist = (0.4 + 0.6 * r(i, "fd")) * scatterDistance;

    return {
      x,
      y,
      fromX: x + Math.cos(fromAngle) * fromDist,
      fromY: y + Math.sin(fromAngle) * fromDist,
      size: lerp(Math.min(minSize, sizeCap), sizeCap, r(i, "s") ** 2),
      shape: shapes[Math.floor(r(i, "sh") * shapes.length) % shapes.length]!,
      colorIndex: Math.floor(r(i, "c") * Math.max(1, colorCount)) % Math.max(1, colorCount),
      rotation: grid ? 0 : Math.round(r(i, "rot") * 360),
      delay: r(i, "d") * PARTICLE_MAX_DELAY,
    };
  });
};

export type ParticleState = { x: number; y: number; scale: number; opacity: number };

/** Trạng thái một hạt tại `progress` (0 = tan hết, 1 = đã tụ đủ). */
export const particleAt = (p: Particle, progress: number): ParticleState => {
  const local = clamp01((progress - p.delay) / PARTICLE_SPAN);
  const e = easeOutCubic(local);
  return {
    x: lerp(p.fromX, p.x, e),
    y: lerp(p.fromY, p.y, e),
    scale: e,
    opacity: clamp01(local * 3),
  };
};
