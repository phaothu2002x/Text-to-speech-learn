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
  const n = particleCount(opts);
  const r = (i: number, key: string): number => random(`${seed}|${i}|${key}`);

  return Array.from({ length: n }, (_, i) => {
    let x: number;
    let y: number;
    if (region.kind === "rect") {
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
      size: lerp(minSize, maxSize, r(i, "s") ** 2),
      shape: shapes[Math.floor(r(i, "sh") * shapes.length) % shapes.length]!,
      colorIndex: Math.floor(r(i, "c") * Math.max(1, colorCount)) % Math.max(1, colorCount),
      rotation: Math.round(r(i, "rot") * 360),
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
