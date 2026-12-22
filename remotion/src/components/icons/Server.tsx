import { ParticleField, type ParticleFieldProps } from "../particles";
import { stage } from "../shapes/geometry";
import { IconSvg, fillOpacity, lineProps, resolvePalette, useSvgId, type IconProps } from "./common";

export const SERVER_VIEWBOX: [number, number] = [100, 120];

export type ServerProps = IconProps & {
  /** rack: các ngăn có đèn cam; tower: khối đứng xanh dương lấp đầy hạt cam như video mẫu. */
  variant?: "rack" | "tower";
  fillParticles?: Pick<ParticleFieldProps, "seed" | "density" | "progress" | "minSize" | "maxSize">;
  /** Chỉ "tower": sóng wifi phía trên như video mẫu. */
  signal?: boolean;
};

/** Máy chủ: viền xanh dương, chi tiết cam. */
export const Server: React.FC<ServerProps> = ({
  size = 100,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
  variant = "rack",
  fillParticles,
  signal = false,
}) => {
  const c = resolvePalette(colors, color);
  const clipId = useSvgId("server-clip");
  const edge = color ?? c.blue;

  if (variant === "tower") {
    return (
      <IconSvg size={size} viewBox={SERVER_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
        <defs>
          <clipPath id={clipId}>
            <rect x="14" y="4" width="72" height="104" />
          </clipPath>
        </defs>
        <rect x="14" y="4" width="72" height="104" fill={c.blue} opacity={fillOpacity(progress, 0.12)} />
        {fillParticles ? (
          <ParticleField
            {...fillParticles}
            density={fillParticles.density ?? 11}
            layout="grid"
            region={{ kind: "rect", x: 17, y: 7, width: 66, height: 98 }}
            colors={[c.orange, c.orange, "#ffb066", "#a85a22"]}
            clipPathId={clipId}
            minSize={fillParticles.minSize ?? 4}
            maxSize={fillParticles.maxSize ?? 7}
          />
        ) : null}
        <rect x="14" y="4" width="72" height="104" rx="2" {...lineProps(progress, edge, 2.5)} />
        <path d="M14 113 H86" {...lineProps(progress, edge, 2.5, 0.2, 0.9)} />
        <path d="M24 119 H76" {...lineProps(progress, c.line, 1.5, 0.3, 1)} opacity={progress > 0.3 ? 0.5 : 0} />
        {signal ? (
          <g opacity={fillOpacity(progress, 0.85, 0.6, 1)} fill="none" stroke={c.line} strokeWidth="2" strokeLinecap="round">
            <path d="M66 -6 A10 10 0 0 1 80 -6 M61 -11 A17 17 0 0 1 85 -11" />
            <circle cx="73" cy="-2" r="2" fill={c.line} />
          </g>
        ) : null}
      </IconSvg>
    );
  }

  const rows = [8, 38, 68];
  return (
    <IconSvg size={size} viewBox={SERVER_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
      <rect x="4" y="2" width="92" height="98" rx="5" fill={c.blue} opacity={fillOpacity(progress, 0.12)} />
      <rect x="4" y="2" width="92" height="98" rx="5" {...lineProps(progress, edge, 2.5)} />
      {rows.map((y, i) => {
        const p = stage(progress, 0.25 + i * 0.1, 0.8 + i * 0.07);
        return (
          <g key={y} opacity={p}>
            <rect x="12" y={y} width="76" height="24" rx="3" fill="none" stroke={edge} strokeWidth="2" />
            <circle cx="24" cy={y + 12} r="4.5" fill={c.orange} />
            <path d={`M40 ${y + 12} H78`} stroke={c.line} strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          </g>
        );
      })}
      <path d="M18 100 V112 M82 100 V112" {...lineProps(progress, c.line, 2.5, 0.2, 0.9)} />
    </IconSvg>
  );
};
