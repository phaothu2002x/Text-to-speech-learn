import type { CSSProperties } from "react";
import type { Theme } from "../../engine/theme/types";

/** Props chung của các component chữ: màu/font luôn lấy từ Theme, có thể ghi đè từng giá trị. */
export type TextBaseProps = {
  theme: Theme;
  /** Biến thể nền đang hiển thị, quyết định màu chữ. Mặc định "dark". */
  background?: "dark" | "light";
  /** Ghi đè màu chữ (mặc định lấy từ theme theo `background`). */
  color?: string;
  fontSize?: number;
  /** Ghi đè độ đậm chữ (mặc định: weight tiêu đề của theme). */
  weight?: number;
  align?: "left" | "center" | "right";
  style?: CSSProperties;
};

export const resolveTextColor = (props: Pick<TextBaseProps, "theme" | "background" | "color">): string =>
  props.color ?? props.theme.backgrounds[props.background ?? "dark"].text;

export const baseTextStyle = (props: TextBaseProps): CSSProperties => ({
  margin: 0,
  fontFamily: props.theme.fonts.heading,
  fontWeight: props.weight ?? props.theme.fontWeights.heading,
  fontSize: props.fontSize ?? 96,
  color: resolveTextColor(props),
  textAlign: props.align ?? "center",
  lineHeight: 1.2,
});
