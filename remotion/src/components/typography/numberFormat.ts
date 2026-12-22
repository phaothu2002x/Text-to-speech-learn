import { animationProgress, type AnimOptions } from "../../engine/animation/presets";

/** Định dạng số theo locale (mặc định vi-VN: 1.234.567,8). */
export const formatNumber = (value: number, decimals = 0, locale = "vi-VN"): string =>
  new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);

/**
 * Giá trị đang hiển thị của bộ đếm tại `frame`: chạy từ `from` tới `to`, làm tròn theo `decimals`,
 * và bằng đúng `to` khi hoạt ảnh kết thúc.
 */
export const counterValue = (
  frame: number,
  fps: number,
  from: number,
  to: number,
  decimals = 0,
  options: AnimOptions = {},
): number => {
  const p = Math.min(1, Math.max(0, animationProgress(frame, fps, options)));
  if (p >= 1) return to;
  const factor = 10 ** decimals;
  return Math.round((from + (to - from) * p) * factor) / factor;
};
