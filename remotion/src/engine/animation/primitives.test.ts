import { describe, expect, it } from "vitest";
import { progress, secondsToFrames } from "./primitives";

describe("progress", () => {
  it("kẹp 0 trước khi bắt đầu và 1 sau khi kết thúc", () => {
    expect(progress(0, 10, 20)).toBe(0);
    expect(progress(10, 10, 20)).toBe(0);
    expect(progress(20, 10, 20)).toBe(0.5);
    expect(progress(30, 10, 20)).toBe(1);
    expect(progress(999, 10, 20)).toBe(1);
  });

  it("duration 0 là bước nhảy tức thời", () => {
    expect(progress(4, 5, 0)).toBe(0);
    expect(progress(5, 5, 0)).toBe(1);
  });

  it("xác định: cùng frame luôn cho cùng kết quả", () => {
    const a = Array.from({ length: 60 }, (_, f) => progress(f, 5, 30));
    const b = Array.from({ length: 60 }, (_, f) => progress(f, 5, 30));
    expect(a).toEqual(b);
  });

  it("đơn điệu không giảm", () => {
    let prev = -1;
    for (let f = 0; f < 80; f++) {
      const p = progress(f, 10, 40);
      expect(p).toBeGreaterThanOrEqual(prev);
      prev = p;
    }
  });
});

describe("secondsToFrames", () => {
  it("đổi theo fps", () => {
    expect(secondsToFrames(2, 30)).toBe(60);
    expect(secondsToFrames(2, 60)).toBe(120);
    expect(secondsToFrames(0.5, 30)).toBe(15);
  });
});
