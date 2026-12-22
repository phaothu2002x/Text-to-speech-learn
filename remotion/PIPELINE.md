# Pipeline: từ kịch bản đến video

```mermaid
flowchart LR
  A[Kịch bản<br/>project.json + narration.json] --> D
  B[Ảnh duyệt<br/>ComfyUI qua web app] -->|chép vào images/| D[data/projects/slug/]
  C[Giọng clone<br/>lưu trong web app] -->|make-voice| D
  M[Nhạc nền<br/>make-music hoặc file riêng] --> D
  D --> E[Remotion engine<br/>kiểm tra, đo voice, tính timeline] --> F[out/slug.mp4]
```

## Làm một video mới

| Bước | Việc | Tự động? |
|---|---|---|
| 1 | Tạo `data/projects/<slug>/project.json` (chép từ `demo` rồi sửa; các loại cảnh xem README) | Làm tay |
| 2 | Tạo `narration.json`: `{ "<id cảnh>": "lời đọc" }` | Làm tay |
| 3 | Nếu có cảnh ảnh: tạo và duyệt ảnh trên web app, chép vào `images/` | Làm tay |
| 4 | Bật backend, rồi trong `remotion/`: `npm run video -- <slug> <tên-giọng>` | Tự động: voice, nhạc, render |

- Sửa hình/chữ mà không đổi lời đọc: `npm run video -- <slug>` (không cần backend).
- Xem trước khi render: `npm start`, chọn composition **Video**.
- Đổi nhạc: đặt file vào `music/` và sửa `music.src` trong `project.json`.
- Số và tên riêng trong `narration.json` nên viết theo cách đọc ("chín mươi chín phẩy chín phần trăm").

## Dựng từ web app

Trang **Ảnh minh họa** → **Dựng video** ở mỗi truyện: chọn giọng clone, sửa lời đọc, bấm **Bắt đầu dựng**. Backend (`backend/app/modules/video`) tự tạo `data/projects/<slug>/` từ ảnh của truyện (ưu tiên bản HD), tạo voice, nhạc và render. Mỗi lần dựng chạy một video.

Cách này chỉ dựng video dạng ảnh có lời đọc. Video giới thiệu sản phẩm (infographic, quy trình...) vẫn soạn `project.json` tay như trên.
