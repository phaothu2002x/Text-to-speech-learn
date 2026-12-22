import { stage } from "../shapes/geometry";
import { IconSvg, fillOpacity, lineProps, resolvePalette, type IconProps } from "./common";

export const LAPTOP_VIEWBOX: [number, number] = [140, 100];
export const SMARTPHONE_VIEWBOX: [number, number] = [70, 120];

/** Máy tính xách tay: màn hình xanh dương bên trong, thân đế trắng, vài thanh nội dung cam/xanh lá. */
export const Laptop: React.FC<IconProps> = ({
  size = 140,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
}) => {
  const c = resolvePalette(colors, color);
  return (
    <IconSvg size={size} viewBox={LAPTOP_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
      <rect x="20" y="2" width="100" height="66" rx="6" fill={c.blue} opacity={fillOpacity(progress, 0.22)} />
      <rect x="20" y="2" width="100" height="66" rx="6" {...lineProps(progress, c.line, 2.5)} />
      <path d="M4 76 H136 L128 94 H12 Z" {...lineProps(progress, c.line, 2.5, 0.15, 0.85)} />
      <path d="M56 76 V80 H84 V76" {...lineProps(progress, c.line, 2, 0.4, 1)} />
      <g opacity={stage(progress, 0.6, 1)}>
        <rect x="32" y="14" width="40" height="6" rx="3" fill={c.orange} />
        <rect x="32" y="28" width="76" height="5" rx="2.5" fill={c.line} opacity="0.55" />
        <rect x="32" y="40" width="58" height="5" rx="2.5" fill={c.line} opacity="0.55" />
        <rect x="32" y="52" width="28" height="6" rx="3" fill={c.green} />
      </g>
    </IconSvg>
  );
};

/** Điện thoại: viền trắng bo tròn, màn hình xanh dương, loa và nút home. */
export const Smartphone: React.FC<IconProps> = ({
  size = 70,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
}) => {
  const c = resolvePalette(colors, color);
  return (
    <IconSvg size={size} viewBox={SMARTPHONE_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
      <rect x="3" y="3" width="64" height="114" rx="12" fill={c.blue} opacity={fillOpacity(progress, 0.18)} />
      <rect x="3" y="3" width="64" height="114" rx="12" {...lineProps(progress, c.line, 2.5)} />
      <path d="M28 12 H42" {...lineProps(progress, c.line, 2.5, 0.3, 0.8)} />
      <rect x="11" y="22" width="48" height="78" rx="4" {...lineProps(progress, c.line, 1.5, 0.3, 0.9)} opacity={0.6} />
      <circle cx="35" cy="109" r="3.5" fill="none" stroke={c.line} strokeWidth="2" opacity={stage(progress, 0.6, 1)} />
      <g opacity={stage(progress, 0.6, 1)}>
        <rect x="17" y="30" width="22" height="6" rx="3" fill={c.orange} />
        <rect x="17" y="44" width="36" height="5" rx="2.5" fill={c.line} opacity="0.55" />
        <rect x="17" y="56" width="30" height="5" rx="2.5" fill={c.line} opacity="0.55" />
        <rect x="17" y="80" width="26" height="8" rx="4" fill={c.green} />
      </g>
    </IconSvg>
  );
};
