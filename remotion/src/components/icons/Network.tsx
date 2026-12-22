import { stage } from "../shapes/geometry";
import { IconSvg, lineProps, resolvePalette, type IconProps } from "./common";

export const NETWORK_VIEWBOX: [number, number] = [100, 100];
export const PACKET_VIEWBOX: [number, number] = [40, 40];

/** Nút mạng: ba điểm nối nhau (kiểu biểu tượng chia sẻ trong video mẫu). */
export const NetworkNode: React.FC<IconProps> = ({
  size = 90,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
}) => {
  const c = resolvePalette(colors, color);
  const nodes = [
    { x: 18, y: 50, fill: c.orange },
    { x: 78, y: 20, fill: c.bg },
    { x: 78, y: 80, fill: c.bg },
  ];
  return (
    <IconSvg size={size} viewBox={NETWORK_VIEWBOX} glowColor={glow ? c.line : undefined} style={style}>
      <path d="M18 50 L78 20 M18 50 L78 80" {...lineProps(progress, c.line, 3, 0, 0.6)} />
      {nodes.map((n, i) => {
        const p = stage(progress, 0.35 + i * 0.1, 0.8 + i * 0.1);
        return (
          <circle
            key={i}
            cx={n.x}
            cy={n.y}
            r={11 * p}
            fill={n.fill}
            stroke={c.line}
            strokeWidth="3"
            opacity={p > 0 ? 1 : 0}
          />
        );
      })}
    </IconSvg>
  );
};

export type DataPacketProps = Omit<IconProps, "progress"> & {
  shape?: "square" | "circle" | "triangle";
  /** Vệt đuôi phía sau gói (gợi chuyển động sang phải). */
  trail?: boolean;
  /** 0→1: phóng to hiện ra. */
  progress?: number;
};

/** Gói dữ liệu nhỏ: hình vuông/tròn/tam giác trắng, có thể kèm vệt đuôi. */
export const DataPacket: React.FC<DataPacketProps> = ({
  size = 56,
  progress = 1,
  color,
  colors,
  glow = true,
  style,
  shape = "square",
  trail = false,
}) => {
  const c = resolvePalette(colors, color);
  const s = stage(progress, 0, 1);
  return (
    <IconSvg size={size} viewBox={PACKET_VIEWBOX} glowColor={glow ? c.line : undefined} style={style}>
      {trail ? (
        <g stroke={c.line} strokeWidth="2" strokeLinecap="round" opacity={0.5 * s}>
          <path d="M-4 12 H8 M-10 20 H8 M-4 28 H8" />
        </g>
      ) : null}
      <g transform={`translate(24 20) scale(${s * 1.5})`} fill={c.line}>
        {shape === "circle" ? (
          <circle r="8" />
        ) : shape === "triangle" ? (
          <polygon points="9,0 -7,-9 -7,9" />
        ) : (
          <rect x="-8" y="-8" width="16" height="16" />
        )}
      </g>
    </IconSvg>
  );
};
