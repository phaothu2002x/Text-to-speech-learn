import { describe, expect, it } from "vitest";
import {
  PARTICLE_MAX_DELAY,
  generateParticles,
  insideRegion,
  particleAt,
  particleCount,
  regionArea,
  type Region,
} from "./scatter";

const rect: Region = { kind: "rect", x: 10, y: 20, width: 200, height: 100 };
const ellipse: Region = { kind: "ellipse", cx: 100, cy: 60, rx: 80, ry: 40 };

describe("generateParticles", () => {
  it("xác định: cùng seed → kết quả y hệt", () => {
    const a = generateParticles({ seed: 7, region: rect, density: 2 });
    const b = generateParticles({ seed: 7, region: rect, density: 2 });
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(10);
  });

  it("khác seed → khác vị trí", () => {
    const a = generateParticles({ seed: 1, region: rect, count: 20 });
    const b = generateParticles({ seed: 2, region: rect, count: 20 });
    expect(a).not.toEqual(b);
  });

  it("seed chuỗi và số đều dùng được", () => {
    expect(generateParticles({ seed: "cloud-a", region: rect, count: 5 })).toHaveLength(5);
  });

  it("tâm hạt luôn nằm trong vùng (rect và ellipse)", () => {
    for (const region of [rect, ellipse]) {
      for (const p of generateParticles({ seed: "in", region, count: 300 })) {
        expect(insideRegion(region, p.x, p.y)).toBe(true);
      }
    }
  });

  it("kích thước, delay và chỉ số màu nằm trong giới hạn", () => {
    const ps = generateParticles({
      seed: 3,
      region: rect,
      count: 200,
      minSize: 5,
      maxSize: 9,
      colorCount: 3,
    });
    for (const p of ps) {
      expect(p.size).toBeGreaterThanOrEqual(5);
      expect(p.size).toBeLessThanOrEqual(9);
      expect(p.delay).toBeGreaterThanOrEqual(0);
      expect(p.delay).toBeLessThanOrEqual(PARTICLE_MAX_DELAY);
      expect([0, 1, 2]).toContain(p.colorIndex);
    }
  });

  it("chỉ dùng các hình được yêu cầu", () => {
    const ps = generateParticles({ seed: 4, region: rect, count: 80, shapes: ["circle"] });
    expect(new Set(ps.map((p) => p.shape))).toEqual(new Set(["circle"]));
  });

  it("dùng đủ cả ba hình khi mặc định", () => {
    const ps = generateParticles({ seed: 5, region: rect, count: 200 });
    expect(new Set(ps.map((p) => p.shape)).size).toBe(3);
  });

  it("thêm hạt không làm đổi các hạt đã có (ổn định theo chỉ số)", () => {
    const few = generateParticles({ seed: 9, region: rect, count: 10 });
    const many = generateParticles({ seed: 9, region: rect, count: 30 });
    expect(many.slice(0, 10)).toEqual(few);
  });
});

describe("particleCount / density", () => {
  it("tỉ lệ thuận với diện tích và density", () => {
    expect(regionArea(rect)).toBe(20000);
    expect(particleCount({ region: rect, density: 1 })).toBe(20);
    expect(particleCount({ region: rect, density: 2 })).toBe(40);
  });
  it("count ghi đè density; không âm", () => {
    expect(particleCount({ region: rect, density: 5, count: 7 })).toBe(7);
    expect(particleCount({ region: rect, count: -4 })).toBe(0);
  });
});

describe("particleAt (tụ lại / tan ra)", () => {
  const p = generateParticles({ seed: 11, region: rect, count: 1 })[0]!;

  it("progress 0: chưa hiện; progress 1: về đúng vị trí cuối", () => {
    const start = particleAt(p, 0);
    expect(start.scale).toBe(0);
    expect(start.opacity).toBe(0);
    const end = particleAt(p, 1);
    expect(end.x).toBeCloseTo(p.x);
    expect(end.y).toBeCloseTo(p.y);
    expect(end.scale).toBe(1);
    expect(end.opacity).toBe(1);
  });

  it("mọi hạt đều hoàn tất ở progress = 1", () => {
    for (const q of generateParticles({ seed: 12, region: ellipse, count: 100 })) {
      expect(particleAt(q, 1).scale).toBe(1);
    }
  });

  it("scale đơn điệu không giảm theo progress", () => {
    let prev = -1;
    for (let i = 0; i <= 40; i++) {
      const s = particleAt(p, i / 40).scale;
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("progress ngoài khoảng được kẹp", () => {
    expect(particleAt(p, -2).scale).toBe(0);
    expect(particleAt(p, 5).scale).toBe(1);
  });
});
