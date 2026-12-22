import { techDark } from "../../themes/tech-dark";
import { loadThemeFonts } from "./fonts";
import type { Theme } from "./types";

/** Đăng ký theme mới tại đây (một dòng), không cần sửa engine. */
const themes: Record<string, Theme> = {
  [techDark.name]: techDark,
};

export const themeNames = (): string[] => Object.keys(themes);

/** Lấy theme theo tên và bảo đảm font của nó đã/đang được nạp. */
export const getTheme = (name: string): Theme => {
  const theme = themes[name];
  if (!theme) {
    throw new Error(`Theme "${name}" không tồn tại. Theme hiện có: ${themeNames().join(", ")}`);
  }
  loadThemeFonts(theme);
  return theme;
};
