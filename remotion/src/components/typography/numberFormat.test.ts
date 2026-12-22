import { describe, expect, it } from "vitest";
import { counterValue, formatNumber } from "./numberFormat";

describe("formatNumber (vi-VN)", () => {
  it("dùng dấu chấm ngăn nghìn và dấu phẩy thập phân", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
    expect(formatNumber(1234567.8, 1)).toBe("1.234.567,8");
    expect(formatNumber(0.5, 2)).toBe("0,50");
    expect(formatNumber(999)).toBe("999");
  });
  it("hỗ trợ locale khác", () => {
    expect(formatNumber(1234.5, 1, "en-US")).toBe("1,234.5");
  });
});

describe("counterValue", () => {
  const opts = { delay: 10, duration: 30, easing: "linear" as const };
  it("bắt đầu ở from và kết thúc đúng bằng to", () => {
    expect(counterValue(0, 30, 0, 100, 0, opts)).toBe(0);
    expect(counterValue(10, 30, 0, 100, 0, opts)).toBe(0);
    expect(counterValue(40, 30, 0, 100, 0, opts)).toBe(100);
    expect(counterValue(999, 30, 0, 100, 0, opts)).toBe(100);
  });
  it("giữa chừng nằm giữa from và to, tăng dần", () => {
    let prev = -1;
    for (let f = 0; f <= 50; f++) {
      const v = counterValue(f, 30, 20, 120, 0, opts);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v).toBeGreaterThanOrEqual(20);
      expect(v).toBeLessThanOrEqual(120);
      prev = v;
    }
    expect(counterValue(25, 30, 0, 100, 0, opts)).toBe(50);
  });
  it("làm tròn theo số chữ số thập phân", () => {
    expect(counterValue(25, 30, 0, 1, 1, opts)).toBe(0.5);
    expect(counterValue(11, 30, 0, 1, 2, opts)).toBe(0.03);
  });
  it("đếm giảm (from > to) cũng đúng", () => {
    expect(counterValue(40, 30, 100, 0, 0, opts)).toBe(0);
    expect(counterValue(25, 30, 100, 0, 0, opts)).toBe(50);
  });
});
