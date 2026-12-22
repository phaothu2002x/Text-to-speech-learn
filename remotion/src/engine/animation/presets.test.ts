import { describe, expect, it } from "vitest";
import {
  animationProgress,
  applyPreset,
  drawLine,
  fadeIn,
  fadeOut,
  float,
  isPresetName,
  loopValue,
  popIn,
  presetNames,
  resolveTiming,
  scaleIn,
  slideIn,
  staggerDelay,
  withStagger,
  wipeReveal,
  type AnimOptions,
  type EasingName,
} from "./presets";

const opts: AnimOptions = { delay: 10, duration: 30 };
const num = (v: unknown): number => v as number;

describe("resolveTiming", () => {
  it("mặc định nửa giây theo fps", () => {
    expect(resolveTiming(30)).toEqual({ delay: 0, duration: 15 });
    expect(resolveTiming(60)).toEqual({ delay: 0, duration: 30 });
  });
  it("giây ghi đè frame", () => {
    expect(resolveTiming(30, { duration: 99, durationSec: 1, delay: 99, delaySec: 0.5 })).toEqual({
      delay: 15,
      duration: 30,
    });
  });
});

describe("animationProgress", () => {
  it("0 trước delay, 1 sau khi xong, kẹp ngoài biên", () => {
    expect(animationProgress(0, 30, opts)).toBe(0);
    expect(animationProgress(10, 30, opts)).toBe(0);
    expect(animationProgress(40, 30, opts)).toBe(1);
    expect(animationProgress(500, 30, opts)).toBe(1);
  });

  it.each<EasingName>(["linear", "ease-in", "ease-out", "ease-in-out"])(
    "easing %s: đơn điệu không giảm và chạm 0 và 1 ở hai đầu",
    (easing) => {
      let prev = -1;
      for (let f = 0; f <= 50; f++) {
        const p = animationProgress(f, 30, { ...opts, easing });
        expect(p).toBeGreaterThanOrEqual(prev);
        prev = p;
      }
      expect(animationProgress(10, 30, { ...opts, easing })).toBe(0);
      expect(animationProgress(40, 30, { ...opts, easing })).toBe(1);
    },
  );

  it("ease-out nhanh hơn linear ở giữa đoạn", () => {
    const lin = animationProgress(25, 30, { ...opts, easing: "linear" });
    const out = animationProgress(25, 30, { ...opts, easing: "ease-out" });
    expect(out).toBeGreaterThan(lin);
  });
});

describe("fade / slide / scale", () => {
  it("fade-in: 0 → 1; fade-out: 1 → 0", () => {
    expect(fadeIn(0, 30, opts).opacity).toBe(0);
    expect(fadeIn(40, 30, opts).opacity).toBe(1);
    expect(fadeOut(0, 30, opts).opacity).toBe(1);
    expect(fadeOut(40, 30, opts).opacity).toBe(0);
  });

  it("opacity luôn trong [0, 1] kể cả easing back-out vọt quá", () => {
    for (let f = 0; f <= 50; f++) {
      const o = num(fadeIn(f, 30, { ...opts, easing: "back-out" }).opacity);
      expect(o).toBeGreaterThanOrEqual(0);
      expect(o).toBeLessThanOrEqual(1);
    }
  });

  it("slide: lệch ban đầu theo hướng di chuyển, về 0 khi xong", () => {
    expect(slideIn(0, 30, { ...opts, direction: "up" }).transform).toBe("translate(0px, 60px)");
    expect(slideIn(0, 30, { ...opts, direction: "down" }).transform).toBe("translate(0px, -60px)");
    expect(slideIn(0, 30, { ...opts, direction: "left" }).transform).toBe("translate(60px, 0px)");
    expect(slideIn(0, 30, { ...opts, direction: "right" }).transform).toBe("translate(-60px, 0px)");
    expect(slideIn(40, 30, { ...opts, direction: "up" }).transform).toBe("translate(0px, 0px)");
  });

  it("intensity nhân quãng đường trượt", () => {
    expect(slideIn(0, 30, { ...opts, intensity: 2 }).transform).toBe("translate(0px, 120px)");
    expect(slideIn(0, 30, { ...opts, intensity: 0.5 }).transform).toBe("translate(0px, 30px)");
  });

  it("scale-in: nhỏ rồi về đúng 1", () => {
    expect(scaleIn(0, 30, opts).transform).toBe("scale(0.6)");
    expect(scaleIn(40, 30, opts).transform).toBe("scale(1)");
  });
});

describe("pop-in", () => {
  it("bắt đầu nhỏ, có vọt quá 1, và lắng đúng về 1 khi hết duration", () => {
    const scaleAt = (f: number) =>
      Number(/scale\(([\d.]+)\)/.exec(String(popIn(f, 30, opts).transform))![1]);
    expect(scaleAt(0)).toBeCloseTo(0.3, 5);
    const peak = Math.max(...Array.from({ length: 31 }, (_, i) => scaleAt(10 + i)));
    expect(peak).toBeGreaterThan(1);
    expect(scaleAt(40)).toBeCloseTo(1, 1);
    expect(scaleAt(200)).toBeCloseTo(1, 2);
  });
  it("hiện hoàn toàn trước khi hết animation", () => {
    expect(popIn(0, 30, opts).opacity).toBe(0);
    expect(popIn(40, 30, opts).opacity).toBe(1);
  });
});

describe("wipe-reveal", () => {
  it("mở theo từng hướng, kẹp trong 0–100%", () => {
    expect(wipeReveal(0, 30, { ...opts, direction: "right" }).clipPath).toBe("inset(0 100% 0 0)");
    expect(wipeReveal(0, 30, { ...opts, direction: "left" }).clipPath).toBe("inset(0 0 0 100%)");
    expect(wipeReveal(0, 30, { ...opts, direction: "down" }).clipPath).toBe("inset(0 0 100% 0)");
    expect(wipeReveal(0, 30, { ...opts, direction: "up" }).clipPath).toBe("inset(100% 0 0 0)");
    expect(wipeReveal(40, 30, opts).clipPath).toBe("inset(0 0% 0 0)");
    for (let f = 0; f <= 50; f++) {
      const clip = String(wipeReveal(f, 30, { ...opts, easing: "back-out" }).clipPath);
      const pct = Number(/([\d.]+)%/.exec(clip)![1]);
      expect(pct).toBeGreaterThanOrEqual(0);
      expect(pct).toBeLessThanOrEqual(100);
    }
  });
});

describe("draw-line", () => {
  it("ẩn trước khi vẽ, vẽ dần offset 1 → 0", () => {
    const before = drawLine(0, 30, opts);
    expect(before.strokeDashoffset).toBe(1);
    expect(before.opacity).toBe(0);
    const mid = drawLine(25, 30, { ...opts, easing: "linear" });
    expect(mid.strokeDashoffset).toBeCloseTo(0.5, 5);
    expect(mid.opacity).toBe(1);
    expect(drawLine(40, 30, opts).strokeDashoffset).toBe(0);
    expect(drawLine(40, 30, opts).strokeDasharray).toBe(1);
  });
});

describe("stagger", () => {
  it("độ trễ tăng đều theo index", () => {
    expect(staggerDelay(0, 30, { interval: 5 })).toBe(0);
    expect(staggerDelay(3, 30, { interval: 5 })).toBe(15);
    expect(staggerDelay(2, 30, { interval: 5, start: 10 })).toBe(20);
  });
  it("mặc định 0,12 giây", () => {
    expect(staggerDelay(1, 30)).toBe(4);
    expect(staggerDelay(1, 60)).toBe(7);
  });
  it("withStagger cộng vào delay sẵn có", () => {
    expect(withStagger({ delay: 10, duration: 20 }, 2, 30, { interval: 5 })).toEqual({
      delay: 20,
      duration: 20,
    });
    // delaySec bị chuyển thành frame, không còn ghi đè delay mới
    expect(withStagger({ delaySec: 1 }, 1, 30, { interval: 5 }).delay).toBe(35);
  });
  it("phần tử sau luôn bắt đầu muộn hơn phần tử trước", () => {
    const at = (i: number) => num(fadeIn(20, 30, withStagger({ duration: 30 }, i, 30, { interval: 6 })).opacity);
    expect(at(0)).toBeGreaterThan(at(1));
    expect(at(1)).toBeGreaterThan(at(2));
  });
});

describe("float / loop", () => {
  it("tuần hoàn đúng chu kỳ theo giây", () => {
    for (const fps of [30, 60]) {
      const period = 2 * fps;
      expect(loopValue(7, fps, 2)).toBeCloseTo(loopValue(7 + period, fps, 2), 9);
    }
  });
  it("biên độ giới hạn theo intensity", () => {
    for (let f = 0; f < 200; f++) {
      const m = /translate\(0px, (-?[\d.e-]+)px\)/.exec(String(float(f, 30, { intensity: 2 }).transform));
      expect(Math.abs(Number(m![1]))).toBeLessThanOrEqual(24 + 1e-9);
    }
  });
  it("direction left/right dao động ngang", () => {
    expect(String(float(10, 30, { direction: "left" }).transform)).toMatch(/^translate\(.+px, 0px\)$/);
  });
  it("pha khác nhau cho giá trị khác nhau", () => {
    expect(loopValue(10, 30, 3, 0)).not.toBeCloseTo(loopValue(10, 30, 3, 1.5), 3);
  });
});

describe("tính xác định và độc lập fps", () => {
  it("cùng đầu vào → cùng kết quả (mọi preset)", () => {
    for (const name of presetNames) {
      const a = Array.from({ length: 60 }, (_, f) => JSON.stringify(applyPreset(name, f, 30, opts)));
      const b = Array.from({ length: 60 }, (_, f) => JSON.stringify(applyPreset(name, f, 30, opts)));
      expect(a).toEqual(b);
    }
  });

  it("cấu hình theo giây cho cùng giá trị tại cùng thời điểm thực ở 30fps và 60fps", () => {
    const byTime: AnimOptions = { delaySec: 0.5, durationSec: 1, easing: "linear" };
    // Chỉ dùng mốc rơi đúng vào frame nguyên ở cả hai fps (bội của 0,1 giây).
    for (const t of [0, 0.1, 0.5, 0.7, 1, 1.3, 1.5, 2]) {
      const at30 = animationProgress(Math.round(t * 30), 30, byTime);
      const at60 = animationProgress(Math.round(t * 60), 60, byTime);
      expect(at30).toBeCloseTo(at60, 9);
    }
    const slide30 = slideIn(30, 30, byTime).transform;
    const slide60 = slideIn(60, 60, byTime).transform;
    expect(slide30).toBe(slide60);
  });
});

describe("registry", () => {
  it("mọi tên trong presetNames đều áp dụng được và trả về style", () => {
    for (const name of presetNames) {
      const style = applyPreset(name, 20, 30, opts);
      expect(Object.keys(style).length).toBeGreaterThan(0);
    }
  });
  it("hướng trong tên thắng options.direction", () => {
    expect(applyPreset("slide-left", 0, 30, { ...opts, direction: "up" }).transform).toBe(
      "translate(60px, 0px)",
    );
    expect(applyPreset("wipe-down", 0, 30, { ...opts, direction: "right" }).clipPath).toBe(
      "inset(0 0 100% 0)",
    );
  });
  it("isPresetName", () => {
    expect(isPresetName("fade-in")).toBe(true);
    expect(isPresetName("morph")).toBe(false);
  });
});
