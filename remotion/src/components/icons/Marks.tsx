import { stage } from "../shapes/geometry";
import { IconSvg, fillOpacity, lineProps, resolvePalette, type IconProps } from "./common";

export const CROSS_VIEWBOX: [number, number] = [40, 40];
export const WRENCH_VIEWBOX: [number, number] = [200, 70];

/** Dấu X đỏ: hai nét vẽ lần lượt (đánh dấu lỗi/sự cố). Màu đổi qua `colors.red`. */
export const CrossMark: React.FC<IconProps> = ({ size = 56, progress = 1, color, colors, glow = false, style }) => {
  const c = resolvePalette(colors);
  const stroke = color ?? c.red ?? "#E5383B";
  return (
    <IconSvg size={size} viewBox={CROSS_VIEWBOX} glowColor={glow ? stroke : undefined} style={style}>
      {["M7 7 L33 33", "M33 7 L7 33"].map((d, i) => (
        <path
          key={d}
          d={d}
          {...lineProps(progress, stroke, 8, i * 0.4, 0.6 + i * 0.4)}
          strokeLinecap="butt"
          opacity={stage(progress, i * 0.4, i * 0.4 + 0.01)}
        />
      ))}
    </IconSvg>
  );
};

/** Cờ lê line-art nằm ngang, hàm mở hướng sang trái. */
export const Wrench: React.FC<IconProps> = ({ size = 240, progress = 1, color, colors, glow = false, style }) => {
  const c = resolvePalette(colors, color);
  return (
    <IconSvg size={size} viewBox={WRENCH_VIEWBOX} glowColor={glow ? c.line : undefined} style={style}>
      <path
        d="M14 10 C30 -2 56 6 62 25 L182 25 A10 10 0 0 1 182 45 L62 45 C56 64 30 72 14 60 L34 50 L42 35 L34 20 Z"
        {...lineProps(progress, c.line, 2.5, 0, 0.85)}
      />
      <path d="M78 35 H176" {...lineProps(progress, c.line, 6, 0.4, 1)} opacity={fillOpacity(progress, 0.35)} />
    </IconSvg>
  );
};
