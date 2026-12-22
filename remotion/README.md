# Motion Graphic Engine (Remotion)

Engine dựng video giới thiệu sản phẩm/dịch vụ từ dữ liệu JSON. Đổi nội dung video = đổi `project.json`, không sửa code engine.

## Chạy

Chạy trong thư mục `remotion/`:

| Lệnh | Việc |
|---|---|
| `npm start` | Mở Remotion Studio (xem trước, chọn composition **Video**) |
| `npm run video -- <slug> [giọng]` | Pipeline một lệnh: voice → nhạc → video (xem PIPELINE.md) |
| `npm test` | Chạy test (vitest) |
| `npm run build` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm run render` | Render video demo ra `out/demo.mp4` |
| `npx remotion render Video out/x.mp4 --props='{"projectId":"<slug>"}'` | Render video của dự án khác |

## Dữ liệu một video: `data/projects/<slug>/`

```
data/projects/<slug>/
  project.json        kịch bản (bắt buộc)
  voice/*.wav         voice từng cảnh
  images/*            ảnh đã duyệt
  music/*             nhạc nền (khai báo ở "music" trong project.json)
```

- `remotion.config.ts` trỏ `publicDir` vào `data/projects`, nên asset được tham chiếu bằng đường dẫn tương đối trong thư mục dự án (ví dụ `"voice/intro.wav"`), không copy file.
- Chỉ `data/projects/demo/` được commit; các dự án khác bị `.gitignore`.
- Mẫu đầy đủ: `data/projects/demo/project.json`.

## Quy ước

- **Đơn vị thời gian là FRAME** (số nguyên dương), không dùng giây thực. Mặc định **30 fps**, đổi ở `settings.fps` (ví dụ 60); độ dài voice được đổi sang frame theo fps.
- `id` (dự án và cảnh) chỉ gồm `a-z`, `0-9`, `-`, bắt đầu bằng chữ hoặc số. `project.id` phải trùng tên thư mục.
- Mỗi cảnh cần `duration` **hoặc** `voice`. Chỉ có voice: thời lượng = độ dài voice làm tròn lên + `padding` (mặc định 15 frame). Có cả hai: `duration` thắng, nhưng voice dài hơn sẽ báo lỗi (bị cắt).
- `transition` đặt ở cảnh TRƯỚC, nối sang cảnh kế tiếp; hai cảnh chồng nhau nên tổng thời lượng bị trừ. Cảnh cuối không có transition.
- Animation chỉ dùng `useCurrentFrame` / `interpolate` / `spring` (xem `engine/animation/primitives.ts`). Không dùng CSS animation/transition, `setTimeout`, `Math.random` (dùng `random(seed)` của Remotion).
- Không hardcode màu/font trong scene; lấy từ `theme`.

## Cấu trúc code

```
src/
  Root.tsx                 đăng ký composition "Video"
  engine/
    schema/project.ts      Zod schema (VideoProject, Scene...) + parseProject
    timeline/timeline.ts   tính vị trí cảnh, tổng thời lượng (hàm thuần)
    animation/primitives.ts  progress(), secondsToFrames()
    animation/presets.ts   preset chuyển động (fade, slide, pop, wipe, draw-line, float...) + registry theo tên
    theme/                 kiểu Theme, registry, nạp font (fonts.ts), file font (fonts/)
    assets/assets.ts       đổi tham chiếu asset → URL
    load.ts                calculateMetadata: đọc project, đo voice, tính timeline
    VideoComposition.tsx   dựng các cảnh + transition
  components/
    typography/            AnimatedHeading, WordReveal, NumberCounter
    shapes/                Circle, Rect, Line, Arrow, Connector (có hạt dữ liệu chạy)
    icons/                 Cloud, Server, Database, Laptop, Smartphone, NetworkNode, DataPacket, Building
    particles/             ParticleField (hạt hình học xác định theo seed)
    infographic/           ProcessStep, StatisticCard, Callout
  preview/                 composition xem thử thư viện (PreviewMotion, PreviewShapes)
  scenes/                  mỗi loại scene một component + registry
  themes/                  mỗi theme một file
```

## Các loại cảnh

Trường chung: `id`, `type`, `duration` và/hoặc `voice`, `padding`, `background` ("dark" | "light"), `transition`.

| `type` | Trường riêng |
|---|---|
| `title` | `title`, `subtitle?` |
| `text` | `heading`, `body?` |
| `process` | `heading?`, `steps`: 2–4 × `{ title, description?, icon? }` |
| `infographic` | `variant`, `heading?`; `"servers"`: `count` (12, tối đa 18), `failed` (5) · `"cloud"`: `devices` (1–6 icon) · `"stats"`: `stats`: 1–4 × `{ value, label, prefix?, suffix?, decimals? }` |
| `image` | `image` (png/jpg/webp trong thư mục dự án), `caption?`, `kenBurns?`: `{ motion, scale }` với `motion` = `zoom-in` \| `zoom-out` \| `pan-left` \| `pan-right` \| `pan-up` \| `pan-down`, `scale` 1–1.5 (1.15) |
| `outro` | `brand`, `slogan?`, `cta?` (mặc định nền sáng) |

Icon: `cloud`, `server`, `database`, `laptop`, `smartphone`, `network`, `building`, `packet`.

`transition`: `{ "type": "fade" | "slide" | "wipe" | "zoom", "duration": 15, "direction": "left" | "right" | "up" | "down" }`; `direction` là hướng di chuyển, chỉ dùng cho slide/wipe (mặc định `left`).

Cảnh đồ họa cần khoảng 3–5 giây để chạy hết hoạt ảnh (`cloud` lâu nhất, khoảng 4 giây).

## Mở rộng: đăng ký, không sửa lõi

**Thêm scene mới** (ví dụ `quote`):
1. `engine/schema/project.ts`: tạo `QuoteSceneSchema = SceneBase.extend({ type: z.literal("quote"), ... })` và thêm vào mảng `SceneSchema`.
2. `scenes/QuoteScene.tsx`: component nhận `SceneProps<"quote">`.
3. `scenes/registry.ts`: thêm `quote: QuoteScene`. Thiếu bước này `npm run build` sẽ báo lỗi.
4. Thêm test schema trong `project.test.ts`.

**Thêm theme mới**: tạo `themes/<ten>.ts` (kiểu `Theme`), thêm một dòng vào `engine/theme/registry.ts`. Project chọn bằng `"theme": "<ten>"`.

**Thêm animation mới**: viết hàm thuần `(frame, fps, options) => CSSProperties` trong `engine/animation/presets.ts`, thêm tên vào `presetNames`, thêm một nhánh `case` trong `applyPreset`, viết test theo frame (biên, đơn điệu, xác định, 30/60fps).

**Thêm transition mới**: thêm giá trị vào `TransitionSchema.type` và ánh xạ trong `engine/transitions/presentations.tsx`.

## Thư viện thành phần (Phase 2)

- **Animation** là hàm thuần: `applyPreset("slide-up", frame, fps, { durationSec: 0.6 })`. Cấu hình theo giây để cùng thời gian thực ở mọi fps. `draw-line` yêu cầu `pathLength={1}` trên path/line SVG.
- **Component hình/icon/infographic** chỉ trình bày: nhận `progress` (0→1) và `frame`, không tự tính animation; cảnh (Phase 3) nối với preset. Màu nhận qua props (`color`/`colors`), font qua `fontFamily`.
- **Hạt** dùng `random(seed)` nên cùng seed cho cùng kết quả ở mọi frame.
- **Thêm icon mới**: tạo file trong `components/icons/`, dùng `IconSvg` và `lineProps` ở `common.tsx`, export ở `icons/index.ts`.
- **Xem thử**: `npm start` rồi mở composition `PreviewMotion` hoặc `PreviewShapes`.

## Font

Theme khai báo `fontFaces`; `getTheme()` tự nạp bằng FontFace + `delayRender` nên khung hình không bị chụp khi font chưa sẵn sàng. Font mặc định **Be Vietnam Pro** (SIL OFL, đủ dấu tiếng Việt) nằm ở `src/engine/theme/fonts/` kèm giấy phép. Đổi font = thay file và `fontFaces` của theme.

## Lưu ý

- Phiên bản `remotion` và `@remotion/*` được ghim chính xác (không dùng `^`); nâng cấp thì nâng tất cả cùng lúc.
- Chạy `vitest` hai nơi cùng lúc có thể gây lỗi giả; chạy từng lần một.
