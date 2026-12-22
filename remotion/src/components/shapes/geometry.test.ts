import { describe, expect, it } from "vitest";
import {
  elbowPoints,
  packetFractions,
  partialPolyline,
  pointAtFraction,
  polylineLength,
  stage,
  type Point,
} from "./geometry";

const L: Point[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 50 },
]; // dài 150, gấp khúc tại (100,0)

describe("polylineLength", () => {
  it("cộng độ dài các đoạn", () => {
    expect(polylineLength(L)).toBe(150);
    expect(polylineLength([{ x: 0, y: 0 }, { x: 3, y: 4 }])).toBe(5);
  });
  it("rỗng hoặc một điểm → 0", () => {
    expect(polylineLength([])).toBe(0);
    expect(polylineLength([{ x: 5, y: 5 }])).toBe(0);
  });
});

describe("partialPolyline (progress → độ dài nét)", () => {
  it("độ dài hiển thị = progress × tổng", () => {
    for (const t of [0, 0.1, 0.25, 0.5, 0.75, 0.99, 1]) {
      expect(polylineLength(partialPolyline(L, t))).toBeCloseTo(150 * t, 6);
    }
  });
  it("cắt đúng chỗ trong đoạn thứ hai", () => {
    const p = partialPolyline(L, 0.8); // 120 → đã đi 100 + 20 xuống
    expect(p).toHaveLength(3);
    expect(p[2]).toEqual({ x: 100, y: 20 });
  });
  it("progress ngoài [0,1] được kẹp", () => {
    expect(partialPolyline(L, -3)).toEqual([L[0]]);
    expect(partialPolyline(L, 9)).toEqual(L);
  });
  it("không sửa mảng đầu vào", () => {
    const copy = L.map((p) => ({ ...p }));
    partialPolyline(L, 0.5);
    expect(L).toEqual(copy);
  });
});

describe("pointAtFraction", () => {
  it("đầu, giữa, cuối", () => {
    expect(pointAtFraction(L, 0)).toMatchObject({ x: 0, y: 0, angle: 0 });
    const mid = pointAtFraction(L, 1 / 3); // 50 → trên đoạn ngang
    expect(mid.x).toBeCloseTo(50);
    expect(mid.y).toBeCloseTo(0);
    const end = pointAtFraction(L, 1);
    expect(end).toMatchObject({ x: 100, y: 50 });
    expect(end.angle).toBeCloseTo(Math.PI / 2); // đoạn cuối đi xuống
  });
  it("bỏ qua đoạn có độ dài 0", () => {
    const pts = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }];
    expect(pointAtFraction(pts, 0.5).x).toBeCloseTo(5);
  });
});

describe("elbowPoints", () => {
  const a = { x: 0, y: 0 };
  const b = { x: 100, y: 60 };
  it("straight → hai điểm", () => {
    expect(elbowPoints(a, b)).toEqual([a, b]);
  });
  it("hv đi ngang rồi dọc; vh ngược lại", () => {
    expect(elbowPoints(a, b, "hv")[1]).toEqual({ x: 100, y: 0 });
    expect(elbowPoints(a, b, "vh")[1]).toEqual({ x: 0, y: 60 });
  });
  it("thẳng hàng thì không tạo góc thừa", () => {
    expect(elbowPoints(a, { x: 50, y: 0 }, "hv")).toHaveLength(2);
  });
});

describe("packetFractions", () => {
  it("xác định theo frame và cách đều", () => {
    expect(packetFractions(0, 4, 60)).toEqual([0, 0.25, 0.5, 0.75]);
    expect(packetFractions(30, 1, 60)).toEqual([0.5]);
    expect(packetFractions(30, 4, 60)).toEqual(packetFractions(30, 4, 60));
  });
  it("lặp lại sau mỗi chu kỳ và luôn trong [0,1)", () => {
    expect(packetFractions(60, 2, 60)).toEqual(packetFractions(0, 2, 60));
    for (const f of [-10, 0, 7, 59, 61, 1000]) {
      for (const t of packetFractions(f, 3, 45)) {
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThan(1);
      }
    }
  });
  it("tham số không hợp lệ → không có gói", () => {
    expect(packetFractions(10, 0, 60)).toEqual([]);
    expect(packetFractions(10, 3, 0)).toEqual([]);
  });
});

describe("stage", () => {
  it("chia nhỏ progress thành đoạn", () => {
    expect(stage(0.2, 0.4, 0.8)).toBe(0);
    expect(stage(0.6, 0.4, 0.8)).toBeCloseTo(0.5);
    expect(stage(1, 0.4, 0.8)).toBe(1);
  });
  it("đoạn rỗng là bước nhảy", () => {
    expect(stage(0.4, 0.5, 0.5)).toBe(0);
    expect(stage(0.5, 0.5, 0.5)).toBe(1);
  });
});
