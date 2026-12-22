# BÀN GIAO — Motion Graphic Engine (Remotion)

Cập nhật: 2026-12-22. Nhánh git: `feature/remotion-engine`. Phase 0–2 đã commit; phần Phase 3–5 và nút dựng video đã commit, trừ `data/projects/demo/` mới (có giọng clone, repo công khai).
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

## 4. Trạng thái

Phase 0–5 đã làm xong, **chờ người dùng xem video và góp ý**. Người dùng yêu cầu (22/12): một mình main agent làm, không chia subagent; ưu tiên đưa kết quả để xem, sai thì sửa sau.

- Pipeline một lệnh và luồng tổng: xem PIPELINE.md. Cấu trúc và JSON từng cảnh: README.md, src/engine/schema/project.ts.
- Kết quả: `out/demo.mp4` (45s, voice clone + nhạc), `out/an-khe.mp4` (20,5s, ảnh ComfyUI có sẵn). `data/projects/an-khe` không được commit.

## 5. Đã kiểm và chưa kiểm

- tsc sạch, vitest 114/114; hai video h264 yuv420p + aac; đã xem một số khung hình.
- Chưa kiểm: nghe giọng/nhạc (phát âm "Nimbus" viết là "Nim bớt"), độ mượt khi phát, tạo ảnh mới qua ComfyUI (đang tắt).
- vitest fail cả 11 file nếu cwd có ổ đĩa viết thường (`d:\`); chạy từ `D:\`.

## 6. Còn lại

- Web app đã có nút "Dựng video" (trang Ảnh minh họa, backend/app/modules/video); chỉ dựng video ảnh + lời đọc.
- Hỏi trước khi commit: voice demo là giọng clone của người dùng, commit và push sẽ đưa giọng lên repo.
- Icon yếu hơn mẫu: Building chưa có hạt; xanh lá đậm hơn mẫu.
