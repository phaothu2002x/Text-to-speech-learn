/** Âm lượng nhạc nền theo frame: fade đầu/cuối và tự nhỏ lại (duck) khi có voice. Hàm thuần. */

export type VoiceSpan = { from: number; duration: number };

export type MusicLevels = {
  volume: number;
  /** Âm lượng khi đang có voice. */
  duckVolume: number;
  fadeIn: number;
  fadeOut: number;
};

/** Số frame để nhạc chuyển mượt giữa mức thường và mức duck. */
export const DUCK_RAMP = 12;

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

export const musicVolume = (
  frame: number,
  totalFrames: number,
  voices: readonly VoiceSpan[],
  levels: MusicLevels,
): number => {
  // 1 khi đang trong voice, giảm dần về 0 khi cách voice DUCK_RAMP frame.
  const duck = voices.reduce((max, v) => {
    const distance = Math.max(v.from - frame, frame - (v.from + v.duration), 0);
    return Math.max(max, clamp01(1 - distance / DUCK_RAMP));
  }, 0);
  const base = levels.volume + (Math.min(levels.duckVolume, levels.volume) - levels.volume) * duck;
  const fadeIn = levels.fadeIn > 0 ? clamp01(frame / levels.fadeIn) : 1;
  const fadeOut = levels.fadeOut > 0 ? clamp01((totalFrames - 1 - frame) / levels.fadeOut) : 1;
  return base * fadeIn * fadeOut;
};
