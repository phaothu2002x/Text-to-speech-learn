import { describe, expect, it } from "vitest";
import { DUCK_RAMP, musicVolume } from "./music";

const levels = { volume: 0.5, duckVolume: 0.1, fadeIn: 30, fadeOut: 60 };
const voices = [{ from: 100, duration: 50 }];
const at = (f: number) => musicVolume(f, 600, voices, levels);

describe("musicVolume", () => {
  it("fade ở đầu và cuối", () => {
    expect(at(0)).toBe(0);
    expect(at(599)).toBe(0);
    expect(at(30)).toBeCloseTo(0.5);
  });
  it("nhỏ lại khi có voice, chuyển mượt", () => {
    expect(at(120)).toBeCloseTo(0.1);
    expect(at(100 - DUCK_RAMP / 2)).toBeCloseTo(0.3);
    expect(at(150 + DUCK_RAMP)).toBeCloseTo(0.5);
  });
  it("không có voice thì giữ mức thường", () => {
    expect(musicVolume(300, 600, [], levels)).toBeCloseTo(0.5);
  });
});
