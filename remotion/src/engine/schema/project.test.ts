import { describe, expect, it } from "vitest";
import { ProjectValidationError, parseProject } from "./project";

const themes = ["tech-dark"];
const title = (over: Record<string, unknown> = {}) => ({
  id: "intro",
  type: "title",
  title: "Xin chào",
  duration: 90,
  ...over,
});
const project = (over: Record<string, unknown> = {}) => ({
  id: "demo",
  title: "Demo",
  scenes: [title()],
  ...over,
});

describe("parseProject", () => {
  it("điền giá trị mặc định", () => {
    const p = parseProject(project(), themes);
    expect(p.settings).toEqual({ width: 1920, height: 1080, fps: 30 });
    expect(p.theme).toBe("tech-dark");
    expect(p.scenes[0]!.background).toBe("dark");
    expect(p.scenes[0]!.padding).toBe(15);
  });

  it("giữ cấu hình fps tùy chỉnh (60fps)", () => {
    const p = parseProject(project({ settings: { fps: 60 } }), themes);
    expect(p.settings.fps).toBe(60);
    expect(p.settings.width).toBe(1920);
  });

  it("transition có duration mặc định", () => {
    const p = parseProject(
      project({ scenes: [title({ transition: { type: "fade" } }), title({ id: "b" })] }),
      themes,
    );
    expect(p.scenes[0]!.transition).toEqual({ type: "fade", duration: 15 });
  });

  it("từ chối loại scene không tồn tại", () => {
    expect(() => parseProject(project({ scenes: [title({ type: "hologram" })] }), themes)).toThrow(
      ProjectValidationError,
    );
  });

  it("từ chối danh sách cảnh rỗng", () => {
    expect(() => parseProject(project({ scenes: [] }), themes)).toThrow(/ít nhất một cảnh/);
  });

  it("từ chối id cảnh trùng", () => {
    expect(() => parseProject(project({ scenes: [title(), title()] }), themes)).toThrow(/trùng/);
  });

  it("từ chối cảnh không có duration lẫn voice", () => {
    expect(() =>
      parseProject(project({ scenes: [title({ duration: undefined })] }), themes),
    ).toThrow(/"duration" hoặc "voice"/);
  });

  it("chấp nhận cảnh chỉ có voice", () => {
    const p = parseProject(
      project({ scenes: [title({ duration: undefined, voice: "voice/a.wav" })] }),
      themes,
    );
    expect(p.scenes[0]!.voice).toBe("voice/a.wav");
  });

  it("từ chối transition ở cảnh cuối", () => {
    expect(() =>
      parseProject(project({ scenes: [title({ transition: { type: "fade" } })] }), themes),
    ).toThrow(/cảnh kế tiếp/);
  });

  it("từ chối đường dẫn asset nguy hiểm", () => {
    for (const bad of ["../secret.wav", "/abs/a.wav", "voice\\a.wav", "a/../../b.wav"]) {
      expect(() => parseProject(project({ scenes: [title({ voice: bad })] }), themes)).toThrow(
        ProjectValidationError,
      );
    }
  });

  it("từ chối số frame không hợp lệ", () => {
    for (const bad of [0, -5, 1.5]) {
      expect(() => parseProject(project({ scenes: [title({ duration: bad })] }), themes)).toThrow();
    }
  });

  it("từ chối theme không có trong registry và nêu theme hiện có", () => {
    expect(() => parseProject(project({ theme: "neon" }), themes)).toThrow(/tech-dark/);
  });

  it("từ chối id dự án sai định dạng", () => {
    expect(() => parseProject(project({ id: "Có Dấu" }), themes)).toThrow(ProjectValidationError);
  });

  it("thông báo lỗi nêu rõ vị trí", () => {
    try {
      parseProject(project({ scenes: [title({ title: "" })] }), themes);
      expect.unreachable();
    } catch (e) {
      expect((e as Error).message).toContain("scenes.0.title");
    }
  });
});
