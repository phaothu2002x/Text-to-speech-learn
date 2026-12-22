import { cancelRender, continueRender, delayRender } from "remotion";
import type { Theme } from "./types";

const requested = new Set<string>();

/**
 * Nạp các font của theme bằng FontFace và giữ render lại (delayRender) cho tới khi nạp xong,
 * nên khung hình không bao giờ được chụp khi font còn chưa sẵn sàng.
 * Gọi nhiều lần an toàn: mỗi (family, weight) chỉ nạp một lần.
 * Ngoài trình duyệt (ví dụ chạy test bằng Node) hàm không làm gì.
 */
export const loadThemeFonts = (theme: Theme): void => {
  if (typeof document === "undefined" || typeof FontFace === "undefined") return;

  for (const spec of theme.fontFaces) {
    const key = `${spec.family}:${spec.weight}`;
    if (requested.has(key)) continue;
    requested.add(key);

    const handle = delayRender(`Nạp font ${key}`, { timeoutInMilliseconds: 30000 });
    new FontFace(spec.family, `url(${spec.src})`, { weight: String(spec.weight) })
      .load()
      .then((face) => {
        document.fonts.add(face);
        continueRender(handle);
      })
      .catch((error: unknown) => {
        cancelRender(new Error(`Không nạp được font ${key}: ${String(error)}`));
      });
  }
};
