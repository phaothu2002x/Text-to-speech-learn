import { IconSvg, fillOpacity, lineProps, resolvePalette, type IconProps } from "./common";

export const DATABASE_VIEWBOX: [number, number] = [100, 120];

/** Cơ sở dữ liệu: hình trụ ba tầng, viền trắng, thân xanh dương, đèn cam. */
export const Database: React.FC<IconProps> = ({
  size = 100,
  progress = 1,
  color,
  colors,
  glow = false,
  style,
}) => {
  const c = resolvePalette(colors, color);
  const body = "M10 20 V100 A40 14 0 0 0 90 100 V20";
  return (
    <IconSvg size={size} viewBox={DATABASE_VIEWBOX} glowColor={glow ? c.blue : undefined} style={style}>
      <path d={`${body} A40 14 0 0 0 10 20 Z`} fill={c.blue} opacity={fillOpacity(progress, 0.2)} />
      <ellipse cx="50" cy="20" rx="40" ry="14" fill={c.blue} opacity={fillOpacity(progress, 0.35)} />
      <path d={body} {...lineProps(progress, c.line, 2.5)} />
      <ellipse cx="50" cy="20" rx="40" ry="14" {...lineProps(progress, c.line, 2.5)} />
      <path d="M10 53 A40 14 0 0 0 90 53" {...lineProps(progress, c.line, 2.5, 0.2, 0.8)} />
      <path d="M10 77 A40 14 0 0 0 90 77" {...lineProps(progress, c.line, 2.5, 0.3, 0.9)} />
      <circle cx="78" cy="42" r="3" fill={c.orange} opacity={fillOpacity(progress, 1, 0.7, 0.9)} />
      <circle cx="78" cy="66" r="3" fill={c.orange} opacity={fillOpacity(progress, 1, 0.75, 0.95)} />
      <circle cx="78" cy="90" r="3" fill={c.orange} opacity={fillOpacity(progress, 1, 0.8, 1)} />
    </IconSvg>
  );
};
