import { ParticleField, type ParticleFieldProps } from "../particles";
import { stage } from "../shapes/geometry";
import { IconSvg, fillOpacity, lineProps, resolvePalette, useSvgId, type IconProps } from "./common";

export const SERVER_VIEWBOX: [number, number] = [100, 120];

export type ServerProps = IconProps & {
  /** rack: các ngăn có đèn cam; tower: khối đứng xanh dương lấp đầy hạt cam như video mẫu. */
  variant?: "rack" | "tower";
  fillParticles?: Pick<ParticleFieldProps, "seed" | "density" | "progress" | "minSize" | "maxSize">;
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
            region={{ kind: "rect", x: 14, y: 4, width: 72, height: 104 }}
            colors={[c.orange, c.orange, "#8a4a1c"]}
            clipPathId={clipId}
            minSize={fillParticles.minSize ?? 4}
            maxSize={fillParticles.maxSize ?? 9}
          />
        ) : null}
        <rect x="14" y="4" width="72" height="104" rx="2" {...lineProps(progress, edge, 2.5)} />
        <path d="M22 114 H78" {...lineProps(progress, c.line, 2, 0.2, 0.9)} opacity={0.5} />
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
