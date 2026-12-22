import { describe, expect, it } from "vitest";
import { computeTimeline, resolveSceneDuration, TimelineError } from "./timeline";

const scene = (over: Partial<Parameters<typeof resolveSceneDuration>[0]> = {}) => ({
  id: "s",
  duration: undefined,
  voice: undefined,
  padding: 15,
  ...over,
});

describe("resolveSceneDuration", () => {
  it("dùng duration khai báo khi không có voice", () => {
    expect(resolveSceneDuration(scene({ duration: 90 }), undefined, 30)).toBe(90);
  });

  it("voice → làm tròn lên rồi cộng padding", () => {
    // 2.4s * 30 = 72 frame, + 15 padding
    expect(resolveSceneDuration(scene({ voice: "v.wav" }), 2.4, 30)).toBe(87);
    // 2.41s * 30 = 72.3 → 73
    expect(resolveSceneDuration(scene({ voice: "v.wav" }), 2.41, 30)).toBe(88);
  });

  it("duration tường minh thắng, miễn voice không dài hơn", () => {
    expect(resolveSceneDuration(scene({ duration: 100, voice: "v.wav" }), 2, 30)).toBe(100);
  });

  it("báo lỗi khi voice dài hơn cảnh (sẽ bị cắt)", () => {
    expect(() => resolveSceneDuration(scene({ duration: 60, voice: "v.wav" }), 2.4, 30)).toThrow(
      TimelineError,
    );
  });

  it("báo lỗi khi không có duration lẫn voice", () => {
    expect(() => resolveSceneDuration(scene(), undefined, 30)).toThrow(TimelineError);
  });

  it("cùng độ dài thực ở 30fps và 60fps", () => {
    const at30 = resolveSceneDuration(scene({ voice: "v.wav", padding: 0 }), 2.4, 30);
    const at60 = resolveSceneDuration(scene({ voice: "v.wav", padding: 0 }), 2.4, 60);
    expect(at30 / 30).toBeCloseTo(2.4, 1);
    expect(at60 / 60).toBeCloseTo(2.4, 1);
    expect(at60).toBe(at30 * 2);
  });
});

describe("computeTimeline", () => {
  it("nối tiếp các cảnh khi không có transition", () => {
    const t = computeTimeline([
      { id: "a", duration: 90 },
      { id: "b", duration: 60 },
      { id: "c", duration: 30 },
    ]);
    expect(t.scenes.map((s) => s.from)).toEqual([0, 90, 150]);
    expect(t.totalFrames).toBe(180);
  });

  it("transition làm hai cảnh chồng nhau và trừ khỏi tổng", () => {
    const t = computeTimeline([
      { id: "a", duration: 87, transition: 15 },
      { id: "b", duration: 90 },
    ]);
    expect(t.scenes[1]!.from).toBe(72);
    expect(t.scenes[0]!.overlapWithNext).toBe(15);
    expect(t.totalFrames).toBe(162);
  });

  it("nhiều transition liên tiếp", () => {
    const t = computeTimeline([
      { id: "a", duration: 60, transition: 10 },
      { id: "b", duration: 60, transition: 20 },
      { id: "c", duration: 60 },
    ]);
    expect(t.scenes.map((s) => s.from)).toEqual([0, 50, 90]);
    expect(t.totalFrames).toBe(150);
  });

  it("bỏ qua transition của cảnh cuối", () => {
    const t = computeTimeline([
      { id: "a", duration: 60 },
      { id: "b", duration: 60, transition: 30 },
    ]);
    expect(t.totalFrames).toBe(120);
  });

  it("báo lỗi khi transition dài bằng hoặc hơn cảnh", () => {
    expect(() =>
      computeTimeline([
        { id: "a", duration: 30, transition: 30 },
        { id: "b", duration: 90 },
      ]),
    ).toThrow(TimelineError);
    expect(() =>
      computeTimeline([
        { id: "a", duration: 90, transition: 40 },
        { id: "b", duration: 30 },
      ]),
    ).toThrow(TimelineError);
  });

  it("báo lỗi khi cảnh giữa quá ngắn cho cả transition vào và ra", () => {
    expect(() =>
      computeTimeline([
        { id: "a", duration: 60, transition: 20 },
        { id: "b", duration: 30, transition: 15 },
        { id: "c", duration: 60 },
      ]),
    ).toThrow(/quá ngắn/);
  });

  it("báo lỗi với thời lượng không hợp lệ hoặc timeline rỗng", () => {
    expect(() => computeTimeline([])).toThrow(TimelineError);
    expect(() => computeTimeline([{ id: "a", duration: 0 }])).toThrow(TimelineError);
    expect(() => computeTimeline([{ id: "a", duration: 10.5 }])).toThrow(TimelineError);
  });

  it("các cảnh không bao giờ có frame bắt đầu âm hoặc vượt tổng", () => {
    const t = computeTimeline([
      { id: "a", duration: 50, transition: 10 },
      { id: "b", duration: 50, transition: 10 },
      { id: "c", duration: 50 },
    ]);
    for (const s of t.scenes) {
      expect(s.from).toBeGreaterThanOrEqual(0);
      expect(s.from + s.duration).toBeLessThanOrEqual(t.totalFrames);
    }
  });
});
