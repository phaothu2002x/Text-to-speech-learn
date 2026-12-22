import { stage } from "../shapes/geometry";
import { IconSvg, lineProps, resolvePalette, type IconProps } from "./common";

export const BUILDING_VIEWBOX: [number, number] = [200, 90];

/** Đường viền skyline một nét liền (mặt đất + hai cụm tòa nhà), kiểu video mẫu. */
const SKYLINE = "M0 86 H22 V16 H62 V52 H84 V86 H122 V30 H138 V60 H160 V86 H200";

// Cửa sổ: [x, y] góc trên-trái, kích thước 6×6.
const WINDOWS: Array<[number, number]> = [];
for (let row = 0; row < 6; row++) for (let col = 0; col < 3; col++) WINDOWS.push([29 + col * 11, 24 + row * 10]);
for (let row = 0; row < 2; row++) WINDOWS.push([68, 58 + row * 10]);
for (let row = 0; row < 3; row++) WINDOWS.push([126, 38 + row * 10]);
WINDOWS.push([144, 68]);

/** Skyline tòa nhà: viền xanh dương, cửa sổ cam (một số mờ hơn để có nhịp). */
export const Building: React.FC<IconProps> = ({
  size = 200,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
}) => {
  const c = resolvePalette(colors, color);
  const edge = color ?? c.blue;
  return (
    <IconSvg size={size} viewBox={BUILDING_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
      <path d={SKYLINE} {...lineProps(progress, edge, 2.5, 0, 0.75)} />
      {WINDOWS.map(([x, y], i) => {
        const p = stage(progress, 0.45 + (i % 7) * 0.05, 0.75 + (i % 7) * 0.05);
        const dim = (i * 7) % 3 === 0;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="6"
            height="6"
            fill={c.orange}
            opacity={p * (dim ? 0.4 : 1)}
          />
        );
      })}
    </IconSvg>
  );
};
