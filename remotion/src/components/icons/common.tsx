import { useId } from "react";
import { drawStroke } from "../shapes/Shapes";
import { stage } from "../shapes/geometry";

export type IconPalette = {
  /** Nét line-art chính (trắng). */
  line: string;
  green: string;
  orange: string;
  blue: string;
  /** Dấu lỗi (CrossMark). */
  red?: string;
  /** Màu nền cảnh, dùng để "đục" các chi tiết cần che nét phía sau. */
  bg: string;
};

/** Mặc định rút từ video mẫu; Theme có thể ghi đè qua prop `colors`. */
export const defaultPalette: IconPalette = {
  line: "#E6EAF0",
  green: "#20C85A",
  orange: "#F58220",
  blue: "#2589D8",
  red: "#E5383B",
  bg: "#152947",
};

export type IconProps = {
  /** Chiều rộng icon (px); chiều cao theo tỉ lệ riêng của từng icon. */
  size?: number;
  /** 0→1: viền được vẽ dần, phần tô hiện dần sau đó. */
  progress?: number;
  /** Màu nét chính (viết tắt cho colors.line). */
  color?: string;
  colors?: Partial<IconPalette>;
  /** Viền phát sáng nhẹ như video mẫu. */
  glow?: boolean;
  style?: React.CSSProperties;
};

export const resolvePalette = (colors?: Partial<IconPalette>, color?: string): IconPalette => ({
  ...defaultPalette,
  ...colors,
  ...(color ? { line: color } : {}),
});

/** Khung SVG chung: width = size, height theo tỉ lệ viewBox. */
export const IconSvg: React.FC<{
  size: number;
  viewBox: [number, number];
  glowColor?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ size, viewBox, glowColor, style, children }) => (
  <svg
    width={size}
    height={(size * viewBox[1]) / viewBox[0]}
    viewBox={`0 0 ${viewBox[0]} ${viewBox[1]}`}
    style={{
      overflow: "visible",
      filter: glowColor ? `drop-shadow(0 0 5px ${glowColor}99)` : undefined,
      ...style,
    }}
  >
    {children}
  </svg>
);

/** id duy nhất, an toàn để dùng trong url(#...) (bỏ dấu ':' của useId). */
export const useSvgId = (prefix: string): string => `${prefix}-${useId().replace(/:/g, "")}`;

/** Nét viền vẽ dần: gom các thuộc tính chung cho path/rect/circle của icon. */
export const lineProps = (
  progress: number,
  color: string,
  width = 3,
  start = 0,
  end = 0.7,
) => ({
  fill: "none",
  stroke: color,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...drawStroke(progress, start, end),
});

/** Độ mờ của phần tô, hiện dần ở nửa sau của progress. */
export const fillOpacity = (progress: number, max = 1, start = 0.4, end = 1): number =>
  stage(progress, start, end) * max;
