import { describe, expect, it } from "vitest";
import { columnCenters, failedIndices, gridCells, kenBurns, type KenBurnsMotion } from "./layout";

describe("columnCenters", () => {
  it("chia đều và đối xứng", () => {
    expect(columnCenters(2, 1000, 0)).toEqual([250, 750]);
    const c = columnCenters(4, 1920);
    expect(c[0]! + c[3]!).toBe(1920);
  });
});

describe("gridCells", () => {
  it("hàng cuối được canh giữa", () => {
    const cells = gridCells(5, 3, { x: 0, y: 0 }, 100, 100);
    expect(cells.map((c) => c.cx)).toEqual([-100, 0, 100, -50, 50]);
    expect(cells.map((c) => c.cy)).toEqual([-50, -50, -50, 50, 50]);
  });
});

describe("failedIndices", () => {
  it("đúng số lượng, không trùng, xác định", () => {
    for (const [n, k] of [[12, 5], [8, 0], [6, 6], [1, 1]] as const) {
      const ids = failedIndices(n, k);
      expect(new Set(ids).size).toBe(k);
      expect(ids.every((i) => i >= 0 && i < n)).toBe(true);
      expect(failedIndices(n, k)).toEqual(ids);
    }
  });
});

describe("kenBurns", () => {
  const motions: KenBurnsMotion[] = ["zoom-in", "zoom-out", "pan-left", "pan-right", "pan-up", "pan-down"];
  it("không bao giờ lộ mép ảnh", () => {
    for (const m of motions) {
      for (let t = 0; t <= 1; t += 0.05) {
        const { scale, x, y } = kenBurns(m, 1.2, t);
        const reach = ((scale - 1) / 2) * 100 + 1e-9;
        expect(Math.abs(x)).toBeLessThanOrEqual(reach);
        expect(Math.abs(y)).toBeLessThanOrEqual(reach);
      }
    }
  });
  it("zoom-in đi từ 1 tới maxScale", () => {
    expect(kenBurns("zoom-in", 1.2, 0).scale).toBe(1);
    expect(kenBurns("zoom-in", 1.2, 1).scale).toBeCloseTo(1.2);
    expect(kenBurns("zoom-out", 1.2, 1).scale).toBeCloseTo(1);
  });
});
