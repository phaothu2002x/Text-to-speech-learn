import type { Theme } from "../engine/theme/types";
import beVietnamBold from "../engine/theme/fonts/BeVietnamPro-Bold.ttf";
import beVietnamLight from "../engine/theme/fonts/BeVietnamPro-Light.ttf";

const FAMILY = "Be Vietnam Pro";

/** Phong cách mặc định, rút ra từ video mẫu: nền navy gradient, xanh lá / cam / xanh dương. */
export const techDark: Theme = {
  name: "tech-dark",
  colors: {
    primary: "#20C85A",
    accent: "#F58220",
    secondary: "#2589D8",
    danger: "#E5484D",
  },
  backgrounds: {
    dark: {
      css: "linear-gradient(135deg, #060e1c 0%, #152947 55%, #1c3358 100%)",
      text: "#E6EAF0",
      mutedText: "#9fb0c8",
      base: "#152947",
      surface: "rgba(37, 137, 216, 0.10)",
      border: "rgba(230, 234, 240, 0.28)",
    },
    light: {
      css: "#fdfdfd",
      text: "#3d3d3d",
      mutedText: "#7a7a7a",
      base: "#fdfdfd",
      surface: "rgba(37, 137, 216, 0.06)",
      border: "rgba(61, 61, 61, 0.18)",
    },
  },
  // Be Vietnam Pro (SIL OFL) đi kèm repo; Segoe UI/Arial chỉ là dự phòng nếu font lỗi.
  fonts: {
    heading: `'${FAMILY}', 'Segoe UI', Arial, sans-serif`,
    body: `'${FAMILY}', 'Segoe UI', Arial, sans-serif`,
  },
  fontWeights: { heading: 700, body: 300 },
  fontFaces: [
    { family: FAMILY, weight: 700, src: beVietnamBold },
    { family: FAMILY, weight: 300, src: beVietnamLight },
  ],
};
