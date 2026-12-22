import { describe, expect, it } from "vitest";
import { parseProject, SceneSchema, TransitionSchema } from "./project";

const scene = (extra: Record<string, unknown>) => SceneSchema.safeParse({ id: "a", duration: 90, ...extra });

describe("schema các scene mới", () => {
  it("nhận dữ liệu tối thiểu của từng loại", () => {
    const ok = [
      { type: "text", heading: "x" },
      { type: "process", steps: [{ title: "1" }, { title: "2" }] },
      { type: "infographic", variant: "servers" },
      { type: "infographic", variant: "cloud" },
      { type: "infographic", variant: "stats", stats: [{ value: 99.9, label: "uptime" }] },
      { type: "image", image: "images/a.png" },
      { type: "outro", brand: "nimbus" },
    ];
    for (const s of ok) expect(scene(s).success).toBe(true);
  });
  it("outro mặc định nền sáng, cảnh khác nền tối", () => {
    expect(scene({ type: "outro", brand: "n" }).data?.background).toBe("light");
    expect(scene({ type: "text", heading: "x" }).data?.background).toBe("dark");
  });
  it("từ chối dữ liệu sai", () => {
    expect(scene({ type: "process", steps: [{ title: "1" }] }).success).toBe(false);
    expect(scene({ type: "infographic", variant: "stats" }).success).toBe(false);
    expect(scene({ type: "infographic", variant: "servers", count: 3, failed: 4 }).success).toBe(false);
    expect(scene({ type: "image", image: "../a.png" }).success).toBe(false);
    expect(scene({ type: "image", image: "images/a.gif" }).success).toBe(false);
  });
  it("transition: bốn loại, hướng tùy chọn", () => {
    for (const type of ["fade", "slide", "wipe", "zoom"]) {
      expect(TransitionSchema.parse({ type })).toEqual({ type, duration: 15 });
    }
    expect(TransitionSchema.safeParse({ type: "morph" }).success).toBe(false);
  });
  it("lỗi của cảnh stats hiện trong thông báo project", () => {
    expect(() =>
      parseProject(
        { id: "p", title: "p", scenes: [{ id: "a", duration: 30, type: "infographic", variant: "stats" }] },
        ["tech-dark"],
      ),
    ).toThrow(/stats/);
  });
});
