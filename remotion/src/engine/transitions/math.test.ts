import { describe, expect, it } from "vitest";
import { fromSide, zoomStyle } from "./math";

describe("transition math", () => {
  it("hướng di chuyển → phía đi vào", () => {
    expect(fromSide("left")).toBe("from-right");
    expect(fromSide("down")).toBe("from-top");
  });
  it("zoom: hai đầu đúng, không bao giờ nhỏ hơn khung", () => {
    expect(zoomStyle("entering", 0).opacity).toBe(0);
    expect(zoomStyle("entering", 1)).toEqual({ opacity: 1, transform: "scale(1)" });
    expect(zoomStyle("exiting", 0)).toEqual({ opacity: 1, transform: "scale(1)" });
    for (let p = 0; p <= 1; p += 0.1) {
      for (const side of ["entering", "exiting"] as const) {
        expect(Number(/scale\(([\d.]+)\)/.exec(zoomStyle(side, p).transform)![1])).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
