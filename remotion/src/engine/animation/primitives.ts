import { interpolate } from "remotion";

/**
 * Hàm animation cơ bản, thuần theo frame (xác định: cùng frame → cùng kết quả).
 * Không dùng CSS transition/animation hay setTimeout.
 */

/** Tiến độ 0→1 của một đoạn [start, start+duration] tại `frame`, đã kẹp. */
export const progress = (frame: number, start: number, duration: number): number => {
  if (duration <= 0) return frame >= start ? 1 : 0;
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

/** Đổi giây sang frame (làm tròn), dùng khi viết hằng số thời gian trong component. */
export const secondsToFrames = (seconds: number, fps: number): number =>
  Math.round(seconds * fps);
