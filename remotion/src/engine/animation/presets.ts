import type { CSSProperties } from "react";
import { Easing, spring } from "remotion";
import { progress } from "./primitives";

/**
 * Animation preset: hàm thuần `(frame, fps, options) => số | CSSProperties`.
 * - Xác định: cùng (frame, fps, options) luôn cho cùng kết quả; không dùng Math.random, CSS animation hay setTimeout.
 * - Thời gian cấu hình bằng frame (`duration`, `delay`) HOẶC bằng giây (`durationSec`, `delaySec`).
 *   Giây ghi đè frame và cho cùng thời gian thực ở mọi fps; mặc định cũng tính theo giây.
 * - `frame` là frame CỤC BỘ của phần tử (thường từ useCurrentFrame() trong Sequence của cảnh).
 */

export type EasingName = "linear" | "ease-in" | "ease-out" | "ease-in-out" | "back-out";
export type Direction = "up" | "down" | "left" | "right";

export type AnimOptions = {
  /** Thời lượng (frame). */
  duration?: number;
  /** Thời lượng (giây); ghi đè `duration`. */
  durationSec?: number;
  /** Trễ trước khi bắt đầu (frame). */
  delay?: number;
  /** Trễ (giây); ghi đè `delay`. */
  delaySec?: number;
  easing?: EasingName;
  /** Hệ số cường độ (mặc định 1): nhân quãng đường trượt, độ co của scale, biên độ float. */
  intensity?: number;
  direction?: Direction;
  /** Chỉ dùng cho `float`: chu kỳ dao động (giây). */
  periodSec?: number;
  /** Chỉ dùng cho `float`: pha ban đầu (radian), để nhiều phần tử không dao động đồng bộ. */
  phase?: number;
};

const DEFAULT_DURATION_SEC = 0.5;
const SLIDE_DISTANCE_PX = 60;
const FLOAT_AMPLITUDE_PX = 12;

const EASINGS: Record<EasingName, (t: number) => number> = {
  linear: Easing.linear,
  "ease-in": Easing.in(Easing.cubic),
  "ease-out": Easing.out(Easing.cubic),
  "ease-in-out": Easing.inOut(Easing.cubic),
  "back-out": Easing.out(Easing.back(1.7)),
};

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Đổi cấu hình thời gian (frame hoặc giây) thành frame nguyên. */
export const resolveTiming = (
  fps: number,
  options: Pick<AnimOptions, "duration" | "durationSec" | "delay" | "delaySec"> = {},
): { delay: number; duration: number } => {
  const duration =
    options.durationSec !== undefined
      ? options.durationSec * fps
      : (options.duration ?? DEFAULT_DURATION_SEC * fps);
  const delay = options.delaySec !== undefined ? options.delaySec * fps : (options.delay ?? 0);
  return { delay: Math.round(delay), duration: Math.max(0, Math.round(duration)) };
};

/** Tiến độ 0→1 (đã áp easing). Với "back-out" có thể vượt 1 một chút ở giữa chừng. */
export const animationProgress = (frame: number, fps: number, options: AnimOptions = {}): number => {
  const { delay, duration } = resolveTiming(fps, options);
  return EASINGS[options.easing ?? "ease-out"](progress(frame, delay, duration));
};

/* ----------------------------- Fade ----------------------------- */

export const fadeIn = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => ({
  opacity: clamp01(animationProgress(frame, fps, options)),
});

export const fadeOut = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => ({
  opacity: 1 - clamp01(animationProgress(frame, fps, options)),
});

/* ----------------------------- Slide ---------------------------- */

/**
 * Trượt vào kèm fade. `direction` là hướng DI CHUYỂN của phần tử:
 * "up" = bay lên (xuất phát từ bên dưới), "left" = bay sang trái (xuất phát từ bên phải)...
 */
export const slideIn = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const p = animationProgress(frame, fps, options);
  const remaining = (1 - p) * SLIDE_DISTANCE_PX * (options.intensity ?? 1);
  const [x, y] = {
    up: [0, remaining],
    down: [0, -remaining],
    left: [remaining, 0],
    right: [-remaining, 0],
  }[options.direction ?? "up"];
  return { opacity: clamp01(p), transform: `translate(${x}px, ${y}px)` };
};

/* ----------------------------- Scale ---------------------------- */

const startScale = (intensity: number | undefined): number =>
  Math.max(0, 1 - 0.4 * (intensity ?? 1));

/** Phóng từ nhỏ lên kích thước thật, kèm fade (không nảy). */
export const scaleIn = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const p = animationProgress(frame, fps, options);
  const from = startScale(options.intensity);
  return { opacity: clamp01(p), transform: `scale(${from + (1 - from) * p})` };
};

/** Nảy vào bằng spring (vọt quá 1 rồi lắng lại đúng 1 khi hết `duration`). */
export const popIn = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const { delay, duration } = resolveTiming(fps, options);
  const local = Math.max(0, frame - delay);
  const s = spring({
    frame: local,
    fps,
    durationInFrames: Math.max(1, duration),
    config: { damping: 9, stiffness: 140, mass: 0.7 },
  });
  const from = Math.max(0, 1 - 0.7 * (options.intensity ?? 1));
  const fadeFrames = Math.max(1, Math.round(duration / 3));
  return {
    opacity: progress(frame, delay, fadeFrames),
    transform: `scale(${from + (1 - from) * s})`,
  };
};

/* ------------------------- Wipe (clip-path) ---------------------- */

/** Mở dần bằng clip-path. `direction` là hướng quét: "right" = mở từ trái sang phải. */
export const wipeReveal = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const hidden = (1 - clamp01(animationProgress(frame, fps, options))) * 100;
  const inset = {
    right: `0 ${hidden}% 0 0`,
    left: `0 0 0 ${hidden}%`,
    down: `0 0 ${hidden}% 0`,
    up: `${hidden}% 0 0 0`,
  }[options.direction ?? "right"];
  return { clipPath: `inset(${inset})` };
};

/* ---------------------------- Draw line -------------------------- */

/**
 * Vẽ nét SVG dần dần. Quy ước: phần tử SVG phải đặt `pathLength={1}` để không phải đo độ dài path.
 * Dùng: `<path pathLength={1} style={drawLine(frame, fps, opts)} ... />`
 */
export const drawLine = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const p = clamp01(animationProgress(frame, fps, options));
  return {
    strokeDasharray: 1,
    strokeDashoffset: 1 - p,
    // Nét tròn đầu có thể để lại chấm khi dash = 0; ẩn hẳn trước khi bắt đầu vẽ.
    opacity: p > 0 ? 1 : 0,
  };
};

/* ----------------------------- Stagger --------------------------- */

export type StaggerOptions = {
  /** Khoảng cách giữa hai phần tử liên tiếp (frame). */
  interval?: number;
  /** Khoảng cách (giây); ghi đè `interval`. Mặc định 0,12 giây. */
  intervalSec?: number;
  /** Trễ bắt đầu cả nhóm (frame). */
  start?: number;
};

/** Độ trễ (frame) của phần tử thứ `index` trong một nhóm xuất hiện lần lượt. */
export const staggerDelay = (index: number, fps: number, stagger: StaggerOptions = {}): number => {
  const interval =
    stagger.intervalSec !== undefined ? stagger.intervalSec * fps : (stagger.interval ?? 0.12 * fps);
  return Math.round((stagger.start ?? 0) + index * interval);
};

/** Cộng độ trễ stagger vào cấu hình animation của phần tử thứ `index` (bỏ delaySec để khỏi ghi đè). */
export const withStagger = (
  options: AnimOptions,
  index: number,
  fps: number,
  stagger: StaggerOptions = {},
): AnimOptions => {
  const { delay } = resolveTiming(fps, options);
  const { delaySec: _ignored, ...rest } = options;
  return { ...rest, delay: delay + staggerDelay(index, fps, stagger) };
};

/* -------------------------- Float / loop ------------------------- */

/** Giá trị dao động tuần hoàn trong [-1, 1] theo thời gian thực (chu kỳ `periodSec`). */
export const loopValue = (frame: number, fps: number, periodSec = 3, phase = 0): number =>
  Math.sin((2 * Math.PI * frame) / (periodSec * fps) + phase);

/** Trôi lơ lửng lặp vô hạn: "up"/"down" dao động dọc, "left"/"right" dao động ngang. */
export const float = (frame: number, fps: number, options: AnimOptions = {}): CSSProperties => {
  const amplitude = FLOAT_AMPLITUDE_PX * (options.intensity ?? 1);
  const offset = loopValue(frame, fps, options.periodSec, options.phase) * amplitude;
  const horizontal = options.direction === "left" || options.direction === "right";
  return { transform: horizontal ? `translate(${offset}px, 0px)` : `translate(0px, ${offset}px)` };
};

/* ----------------------------- Registry -------------------------- */

/** Tên preset để schema/JSON tham chiếu bằng chuỗi. Thêm preset mới: thêm tên vào đây và vào `applyPreset`. */
export const presetNames = [
  "fade-in",
  "fade-out",
  "slide-up",
  "slide-down",
  "slide-left",
  "slide-right",
  "scale-in",
  "pop-in",
  "wipe-right",
  "wipe-left",
  "wipe-up",
  "wipe-down",
  "draw-line",
  "float",
] as const;

export type PresetName = (typeof presetNames)[number];

export const isPresetName = (name: string): name is PresetName =>
  (presetNames as readonly string[]).includes(name);

/** Áp một preset theo tên. Hướng trong tên ("slide-up") thắng `options.direction`. */
export const applyPreset = (
  name: PresetName,
  frame: number,
  fps: number,
  options: AnimOptions = {},
): CSSProperties => {
  switch (name) {
    case "fade-in":
      return fadeIn(frame, fps, options);
    case "fade-out":
      return fadeOut(frame, fps, options);
    case "slide-up":
    case "slide-down":
    case "slide-left":
    case "slide-right":
      return slideIn(frame, fps, { ...options, direction: name.slice(6) as Direction });
    case "scale-in":
      return scaleIn(frame, fps, options);
    case "pop-in":
      return popIn(frame, fps, options);
    case "wipe-right":
    case "wipe-left":
    case "wipe-up":
    case "wipe-down":
      return wipeReveal(frame, fps, { ...options, direction: name.slice(5) as Direction });
    case "draw-line":
      return drawLine(frame, fps, options);
    case "float":
      return float(frame, fps, options);
  }
};
