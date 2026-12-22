import { z } from "zod";

/**
 * Schema mô tả một video. Mọi thời gian tính bằng FRAME (số nguyên), không dùng giây.
 * Thêm loại scene mới: tạo schema scene rồi thêm vào `SceneSchema` (xem remotion/README.md).
 */

/** Đường dẫn asset tương đối trong data/projects/<project.id>/, ví dụ "voice/intro.wav". */
export const AssetRefSchema = z
  .string()
  .min(1)
  .refine(
    (p) => !p.startsWith("/") && !p.includes("\\") && !p.split("/").includes(".."),
    "Đường dẫn asset phải tương đối, dùng dấu '/', không chứa '..'",
  );

const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "id chỉ gồm a-z, 0-9 và '-'");
const Frames = z.number().int().positive();

export const TransitionSchema = z.object({
  type: z.enum(["fade"]),
  /** Số frame hai cảnh chồng lên nhau. */
  duration: Frames.default(15),
});

const SceneBase = z.object({
  id: Id,
  /** Thời lượng cảnh (frame). Bỏ trống nếu cảnh có voice: khi đó = độ dài voice + padding. */
  duration: Frames.optional(),
  /** File voice-over của cảnh. */
  voice: AssetRefSchema.optional(),
  /** Số frame lặng thêm sau voice. */
  padding: z.number().int().min(0).default(15),
  background: z.enum(["dark", "light"]).default("dark"),
  /** Chuyển cảnh từ cảnh này sang cảnh KẾ TIẾP (cảnh cuối không có). */
  transition: TransitionSchema.optional(),
});

export const TitleSceneSchema = SceneBase.extend({
  type: z.literal("title"),
  title: z.string().min(1),
  subtitle: z.string().optional(),
});

/** Thêm các loại scene khác vào mảng này. */
export const SceneSchema = z.discriminatedUnion("type", [TitleSceneSchema]);

export const SettingsSchema = z.object({
  width: Frames.default(1920),
  height: Frames.default(1080),
  fps: Frames.default(30),
});

export const VideoProjectSchema = z
  .object({
    /** Trùng tên thư mục data/projects/<id>/. */
    id: Id,
    title: z.string().min(1),
    settings: SettingsSchema.prefault({}),
    theme: z.string().default("tech-dark"),
    scenes: z.array(SceneSchema).min(1, "Cần ít nhất một cảnh"),
  })
  .superRefine((project, ctx) => {
    const seen = new Set<string>();
    project.scenes.forEach((scene, i) => {
      if (seen.has(scene.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i, "id"],
          message: `id cảnh bị trùng: "${scene.id}"`,
        });
      }
      seen.add(scene.id);
      if (scene.duration === undefined && scene.voice === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i],
          message: `Cảnh "${scene.id}" cần có "duration" hoặc "voice"`,
        });
      }
      if (scene.transition && i === project.scenes.length - 1) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i, "transition"],
          message: `Cảnh cuối "${scene.id}" không có cảnh kế tiếp nên không thể có transition`,
        });
      }
    });
  });

export type Scene = z.infer<typeof SceneSchema>;
export type SceneType = Scene["type"];
export type SceneOf<T extends SceneType> = Extract<Scene, { type: T }>;
export type VideoProject = z.infer<typeof VideoProjectSchema>;
export type VideoProjectInput = z.input<typeof VideoProjectSchema>;

export class ProjectValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectValidationError";
  }
}

/** Kiểm tra dữ liệu thô thành VideoProject; lỗi được gom thành thông báo tiếng Việt dễ đọc. */
export const parseProject = (raw: unknown, knownThemes: readonly string[]): VideoProject => {
  const result = VideoProjectSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `- ${issue.path.join(".") || "(gốc)"}: ${issue.message}`,
    );
    throw new ProjectValidationError(`project.json không hợp lệ:\n${lines.join("\n")}`);
  }
  if (!knownThemes.includes(result.data.theme)) {
    throw new ProjectValidationError(
      `Theme "${result.data.theme}" không tồn tại. Theme hiện có: ${knownThemes.join(", ")}`,
    );
  }
  return result.data;
};
