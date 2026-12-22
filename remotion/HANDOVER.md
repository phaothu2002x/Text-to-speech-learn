# BÀN GIAO — Motion Graphic Engine (Remotion)

Cập nhật: 2026-12-22. Nhánh git: `feature/generate-img`. **Chưa commit gì** (mọi thứ nằm trong working tree: `remotion/`, `data/projects/`, `.gitignore`).
Người dùng là quản lý: chỉ cần đưa ra quyết định, muốn người làm kiểm chứng và báo cáo thẳng, có vấn đề thì báo. Trả lời bằng tiếng Việt.

## 1. Mục tiêu sản phẩm

Dựng **video giới thiệu sản phẩm/dịch vụ** theo phong cách video mẫu `samples/dbm_cloud_systems___infographic___d181102 (1080p).mp4` (42,45s, 1080p, 29,97fps, có audio).

Quy trình tổng thể:
1. **BE (FastAPI) + FE (React)** đã có: tạo ảnh qua ComfyUI, tạo voice (TTS Kokoro / clone), FE hiển thị để người dùng duyệt. Truyện "Ăn khế trả vàng" trong `data/stories/` chỉ là dữ liệu mẫu, không phải mục tiêu.
2. Ảnh + voice đã duyệt + kịch bản → `data/projects/<slug>/` → **Remotion engine** dựng video từ `project.json`.

Remotion nằm trong `remotion/` (độc lập, có `package.json` riêng). **Không sửa backend/frontend** trừ khi người dùng yêu cầu. Việc FE xuất `project.json` / nút "Dựng video" là bước SAU, ngoài phạm vi hiện tại.

## 2. Phong cách (rút từ xem 17 khung hình video mẫu)

- Hình trong video mẫu là **vector dựng từ hình cơ bản, KHÔNG phải ảnh AI**: mây xanh lá chứa hạt hình học (tròn/vuông/tam giác) ngẫu nhiên, máy chủ/tòa nhà cam–xanh dương, line-art trắng, đường mạch nối, hạt dữ liệu chạy theo cung, tia quét xanh, X đỏ, cờ lê.
- Nền là **gradient chéo** (tối góc dưới-trái → sáng hơn góc trên-phải), không phải màu phẳng. Cuối video chuyển sang **nền sáng** (slogan "trust is human"). Theme có hai biến thể nền: `dark` và `light`.
- Trong thân video **không có chữ**; chữ chỉ xuất hiện ở outro (logo, slogan).
- Bảng màu: navy `#152947`, xanh lá `#20C85A`, cam `#F58220`, xanh dương `#2589D8`, trắng `#E6EAF0`.
- Góc phải trên của video mẫu là watermark của studio làm video: **không đưa vào**. Demo dùng **thương hiệu giả định ("Nimbus")**, không copy logo thật (dbm, broadcast2world).
- Cảnh ảnh ComfyUI chỉ là MỘT loại scene (`image`, có Ken Burns); lõi phong cách do engine tự vẽ.

## 3. Quyết định đã chốt (người dùng duyệt)

- Hướng **A + cầu nối**: engine tổng quát cho video giới thiệu sản phẩm; nhận asset từ BE/FE qua `data/projects/<slug>/`.
- Phạm vi bản đầu: **6 scene** (title, text, process, infographic, image, outro), 1 theme (`tech-dark`), 1 tỷ lệ 16:9 (1920×1080).
- **30fps mặc định**, cấu hình được (`settings.fps`, ví dụ 60). Engine tính bằng frame nên đổi fps chỉ là đổi một số (đã có test 30/60).
- Cài thêm `@remotion/transitions` (đồng ý). Bỏ nhân vật người (line-art) khỏi bản đầu.
- Nền sáng + tối cả hai biến thể được giữ.
- Demo ~30–60 giây (ý định ~45s), thương hiệu giả định.
- Cắt khỏi bản đầu: Morph, path animation, theme thứ hai, 9:16 và 1:1, scene Character/DataViz/Timeline/Comparison/ProductShowcase, batch, tích hợp AI.
- Nguyên tắc: Composition over Inheritance, TypeScript chặt, animation chỉ dùng `useCurrentFrame/interpolate/spring/Sequence` (cấm CSS animation, `setTimeout`, `Math.random`; hạt dùng `random(seed)`), mọi thời gian bằng **frame** nguyên, không thêm dependency khi chưa hỏi, không over-engineer, không mock giả làm thật.

## 4. Trạng thái các phase

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 0 | Xem video mẫu, đề xuất kiến trúc | Xong, đã duyệt |
| 1 | Schema, timeline, composition động, scene title, test, README | **Xong, đã duyệt** |
| 2 | Theme/font, animation preset, thư viện component | **Xong, chờ người dùng duyệt** (đã kiểm chứng, xem mục 6) |
| 3 | 6 scene, transition, dựng lại phong cách video mẫu bằng JSON | Chưa làm (lớn nhất) |
| 4 | Audio (voice+nhạc nền, fade), nạp asset thật từ `data/projects`, thử ảnh/voice từ BE | Chưa làm |
| 5 | Render demo ~45s, kiểm tra ảnh frame nhiều mốc, dọn dẹp, sửa lỗi | Chưa làm |

Quy trình làm việc đã dùng: **main agent là quản lý**, giao việc cho subagent (fork, kế thừa ngữ cảnh), mỗi subagent sở hữu một nhóm file riêng để không xung đột; main agent **tự kiểm chứng** (tsc, vitest, xem ảnh frame) rồi báo người dùng, không chuyển nguyên văn báo cáo subagent. Sau mỗi phase dừng chờ duyệt.

## 5. Kiến trúc và vị trí code

```
remotion/
  package.json  remotion.config.ts (publicDir -> ../data/projects)  tsconfig.json
  README.md (hướng dẫn dùng + mở rộng)   HANDOVER.md (file này)
  scripts/make-test-tone.mjs   tạo wav thử (fixture, không phải voice thật)
  src/
    Root.tsx                registers: Video, PreviewMotion, PreviewShapes, HelloWorld
    engine/
      schema/project.ts     Zod: VideoProject, SceneSchema (discriminated union), parseProject
      timeline/timeline.ts  computeTimeline, resolveSceneDuration (hàm thuần)
      load.ts               calculateVideoMetadata: đọc project.json, đo voice, tính timeline
      VideoComposition.tsx  TransitionSeries; mỗi cảnh = SceneView (nền theme + scene + <Audio>)
      assets/assets.ts      projectAssetUrl(projectId, ref) = staticFile(`${id}/${ref}`)
      animation/            primitives.ts (progress), presets.ts (14 preset + applyPreset)
      theme/                types.ts, registry.ts (getTheme tự nạp font), fonts.ts, fonts/ (Be Vietnam Pro .ttf + OFL)
    themes/tech-dark.ts
    scenes/                 TitleScene (duy nhất), registry.ts, types.ts
    components/
      typography/  AnimatedHeading, WordReveal, NumberCounter
      shapes/      Circle, Rect/RoundedRect, Line, Arrow, Connector (hạt chạy dọc đường)
      icons/       Cloud, Server(rack|tower), Database, Laptop, Smartphone, NetworkNode, DataPacket, Building
      particles/   ParticleField (+ scatter.ts thuần)
      infographic/ ProcessStep, StatisticCard, Callout
    preview/       MotionPreview.tsx, ShapesPreview.tsx
data/projects/demo/project.json + voice/intro.wav   (chỉ thư mục `demo` được commit; còn lại .gitignore)
```

Cơ chế chính:
- Video = `data/projects/<slug>/project.json`. Composition `Video` nhận `projectId`; `calculateMetadata` đọc file, validate, đo voice (`getAudioDurationInSeconds`), tính timeline → quyết định fps/kích thước/tổng frame.
- Thời lượng cảnh: có `duration` thì dùng (voice dài hơn → báo lỗi); chỉ có `voice` thì = ceil(voice×fps)+`padding`(15). `transition` đặt ở cảnh TRƯỚC, làm hai cảnh chồng nhau (tổng bị trừ). Cảnh cuối không có transition.
- Thêm scene mới = schema + component + registry (thiếu registry thì `tsc` báo lỗi). Xem README.
- Component hình/icon (mảng B) **thuần trình bày**: nhận `progress` 0→1 và `frame`; **chưa nối** với preset animation (mảng A) — nối ở Phase 3 trong các scene.

Lệnh (trong `remotion/`): `npm start` (Studio), `npm test` (vitest), `npm run build` (tsc), `npm run render` (→ `out/demo.mp4`), `npx remotion still <Comp> out/x.png --frame=N`. **Chạy từng lệnh remotion một; không chạy vitest hai nơi song song** (gây lỗi giả).
Lưu ý môi trường: máy không có ffmpeg/ffprobe ở PATH; dùng `npx remotion ffmpeg` / `npx remotion ffprobe` (build của Remotion không có filter `fps`, tách khung bằng `-ss` từng lần).

## 6. Kết quả kiểm chứng gần nhất (main agent tự chạy)

- `npx tsc --noEmit`: exit 0. `npx vitest run`: **7 file, 99/99 test đạt**, chạy 3 lần liên tiếp đều ổn.
- Phase 1: render `out/demo.mp4` 162 frame (5,42s), 1920×1080, 30fps, có audio AAC. Lỗi lúc đầu là do em đặt id demo `_demo` (sai quy ước id), đã đổi thành `demo`.
- Phase 2: đã xem ảnh `PreviewMotion` (12 preset + chữ tiếng Việt có dấu + số vi-VN, font Be Vietnam Pro hiển thị đúng) và `PreviewShapes` (bản `g*.png` sau khi sửa: thẻ infographic nằm trong khung; bản `f*.png` là TRƯỚC khi sửa, bị tràn — đừng nhầm). Hạt không nhấp nháy giữa frame 60 và 61.
- Quét code: không có `Math.random`/`setTimeout`/CSS animation trong engine và components; không hardcode tên font trong components.

## 7. Vấn đề và rủi ro đã biết (cần xử lý hoặc quyết định)

1. **Icon chưa đẹp bằng video mẫu** (B tự nhận): Cloud hơi lệch, hạt lấp còn thưa và to hơn mẫu; Server tower nghèo chi tiết; DataPacket nhỏ; Arrow nhỏ; Circle/Rect tô màu hơi đục. Cần người dùng duyệt bằng mắt trước khi Phase 3 phụ thuộc vào chúng.
2. **Hex màu mặc định nằm trong components** (icons/common.tsx, Server, cards, Connector, Shapes) dưới dạng giá trị mặc định của props. Phase 3 phải truyền màu từ theme xuống, tránh dùng mặc định.
3. **Video đang ở dải màu `yuvj420p`** (do `Config.setVideoImageFormat("jpeg")`): vài trình phát có thể lệch màu. Phase 5: đổi sang pixel format `yuv420p`/ảnh PNG và so lại màu.
4. **Voice demo là sóng 440Hz** tạo bằng script, chỉ kiểm thử đo thời lượng/audio. Cần thử voice TTS thật ở Phase 4.
5. **Chưa có preset thoát** (slide-out, zoom-out), chưa có `initialState/finalState`, chưa có Polygon/Grid/DottedPattern/HighlightedText/TypewriterText/CharacterReveal, chưa có icon wifi. Làm khi cần.
6. `drawLine` bắt buộc `pathLength={1}` trên phần tử SVG. Độ trễ `stagger` mặc định 0,12s làm tròn khác nhau ở 30fps (4 frame) và 60fps (7 frame).
7. `VideoComposition` parse project lần hai (vô hại, idempotent, để lấy kiểu chặt).
8. `npm audit`: 1 lỗ hổng mức vừa (ReDoS ở `semver` trong `@remotion/cli`), chỉ ảnh hưởng công cụ dev. Cách sửa phá ràng buộc ghim phiên bản; để nguyên.
9. TypeScript 7.1.2 chạy ổn; nếu có lỗi lạ liên quan công cụ thì cân nhắc hạ về bản ổn định.
10. `HelloWorld` + `out/hello-world.mp4` + `out/frame.png` là rác cũ — dọn ở Phase 5. `remotion/out/` bị .gitignore.
11. Chưa render video đầy đủ cho `PreviewMotion`/`PreviewShapes` (mới ảnh tĩnh) nên độ mượt chuyển động chưa kiểm.

## 8. Việc kế tiếp (Phase 3) và câu hỏi cần người dùng

Phase 3 đề xuất:
- Viết 5 scene còn lại (text, process, infographic, image, outro) theo quy trình "đăng ký" trong README; mỗi scene truyền màu/font từ theme và nối preset animation với component.
- Thêm transition `slide`, `wipe`, `zoom` (ánh xạ sang presentation của `@remotion/transitions`; hiện chỉ có `fade`), mở rộng `TransitionSchema.type`.
- Scene `image`: ảnh từ `data/projects/<slug>/images/` + Ken Burns (zoom/pan chậm theo frame).
- Viết các cảnh demo bằng JSON mô phỏng nhịp video mẫu: tiêu đề → vấn đề (nhiều máy chủ, X đỏ) → giải pháp (hạt tụ thành đám mây) → quy trình 3–4 bước nối bằng Connector → số liệu → 1–2 cảnh ảnh ComfyUI → outro nền sáng + slogan.
- Tiếp tục giao việc cho subagent theo nhóm file tách biệt (ví dụ: A = scene + transition; B = tinh chỉnh icon + cảnh demo), main agent kiểm chứng.

Việc cần người dùng quyết:
- Duyệt Phase 2 (xem `PreviewMotion`/`PreviewShapes` trong Studio) và chỉ ra icon nào cần làm lại.
- **Commit**: chưa commit gì. Hỏi người dùng commit vào `feature/generate-img` hay tạo nhánh riêng cho phần Remotion.
- Nếu có sản phẩm/dịch vụ thật để làm demo (tên, vài ý chính), đưa vào demo thay thương hiệu giả định "Nimbus".
- Slogan/nội dung chữ tiếng Việt cho demo.
