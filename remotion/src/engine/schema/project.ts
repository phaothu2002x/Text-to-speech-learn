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
  type: z.enum(["fade", "slide", "wipe", "zoom"]),
  /** Hướng DI CHUYỂN của cảnh mới (chỉ dùng cho slide/wipe; mặc định "left"). */
  direction: z.enum(["left", "right", "up", "down"]).optional(),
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

/** Ảnh tĩnh trong data/projects/<id>/, ví dụ "images/kho.png". */
export const ImageRefSchema = AssetRefSchema.refine(
  (p) => /\.(png|jpe?g|webp)$/i.test(p),
  "Ảnh phải là .png, .jpg, .jpeg hoặc .webp",
);

export const iconNames = [
  "cloud",
  "server",
  "database",
  "laptop",
  "smartphone",
  "network",
  "building",
  "packet",
] as const;
const IconName = z.enum(iconNames);

/** Cảnh chữ: một câu lớn hiện từng từ, kèm đoạn phụ tùy chọn. */
export const TextSceneSchema = SceneBase.extend({
  type: z.literal("text"),
  heading: z.string().min(1),
  body: z.string().optional(),
});

/** Quy trình 2–4 bước nối nhau bằng đường dữ liệu. */
export const ProcessSceneSchema = SceneBase.extend({
  type: z.literal("process"),
  heading: z.string().optional(),
  steps: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        icon: IconName.default("network"),
      }),
    )
    .min(2)
    .max(4),
});

/**
 * Đồ họa thông tin, ba biến thể:
 * - "servers": dàn máy chủ, `failed` máy bị gạch X đỏ (vấn đề).
 * - "cloud": hạt tụ thành đám mây nối xuống các thiết bị (giải pháp).
 * - "stats": các thẻ số liệu đếm lên.
 */
export const InfographicSceneSchema = SceneBase.extend({
  type: z.literal("infographic"),
  variant: z.enum(["servers", "cloud", "stats"]),
  heading: z.string().optional(),
  /** servers: tổng số máy. */
  count: z.number().int().min(1).max(18).default(12),
  /** servers: số máy bị gạch X. */
  failed: z.number().int().min(0).default(5),
  /** cloud: thiết bị nối với đám mây. */
  devices: z.array(IconName).min(1).max(6).default(["laptop", "smartphone", "database", "building"]),
  /** stats: các số liệu. */
  stats: z
    .array(
      z.object({
        value: z.number(),
        label: z.string().min(1),
        prefix: z.string().default(""),
        suffix: z.string().default(""),
        decimals: z.number().int().min(0).max(3).default(0),
      }),
    )
    .min(1)
    .max(4)
    .optional(),
}).superRefine((scene, ctx) => {
  if (scene.variant === "stats" && !scene.stats) {
    ctx.addIssue({ code: "custom", path: ["stats"], message: 'variant "stats" cần "stats"' });
  }
  if (scene.variant === "servers" && scene.failed > scene.count) {
    ctx.addIssue({ code: "custom", path: ["failed"], message: '"failed" không được lớn hơn "count"' });
  }
});

/** Ảnh toàn khung với Ken Burns. */
export const ImageSceneSchema = SceneBase.extend({
  type: z.literal("image"),
  image: ImageRefSchema,
  caption: z.string().optional(),
  kenBurns: z
    .object({
      motion: z.enum(["zoom-in", "zoom-out", "pan-left", "pan-right", "pan-up", "pan-down"]).default("zoom-in"),
      /** Độ phóng lớn nhất. */
      scale: z.number().min(1).max(1.5).default(1.15),
    })
    .prefault({}),
});

/** Cảnh kết: logo chữ + slogan, mặc định nền sáng. */
export const OutroSceneSchema = SceneBase.extend({
  type: z.literal("outro"),
  background: z.enum(["dark", "light"]).default("light"),
  brand: z.string().min(1),
  slogan: z.string().optional(),
  cta: z.string().optional(),
});

/** Thêm các loại scene khác vào mảng này. */
export const SceneSchema = z.discriminatedUnion("type", [
  TitleSceneSchema,
  TextSceneSchema,
  ProcessSceneSchema,
  InfographicSceneSchema,
  ImageSceneSchema,
  OutroSceneSchema,
]);

export const SettingsSchema = z.object({
  width: Frames.default(1920),
  height: Frames.default(1080),
  fps: Frames.default(30),
});

/** Nhạc nền chạy suốt video (lặp nếu ngắn hơn). Thời gian fade tính bằng frame. */
export const MusicSchema = z.object({
  src: AssetRefSchema,
  volume: z.number().min(0).max(1).default(0.35),
  /** Âm lượng khi đang có voice. */
  duckVolume: z.number().min(0).max(1).default(0.12),
  fadeIn: z.number().int().min(0).default(30),
  fadeOut: z.number().int().min(0).default(60),
});

export const VideoProjectSchema = z
  .object({
    /** Trùng tên thư mục data/projects/<id>/. */
    id: Id,
    title: z.string().min(1),
    settings: SettingsSchema.prefault({}),
    theme: z.string().default("tech-dark"),
    music: MusicSchema.optional(),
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
