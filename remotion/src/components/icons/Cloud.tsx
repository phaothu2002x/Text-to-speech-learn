import { ParticleField, type ParticleFieldProps, type Region } from "../particles";
import { IconSvg, fillOpacity, lineProps, resolvePalette, type IconProps } from "./common";

/** Đường viền đám mây trong viewBox 200×130: đáy phẳng, ba mảng tròn, cân giữa khung. */
export const CLOUD_PATH =
  "M50 118 A33 33 0 0 1 48.17 52.06 A44 44 0 0 1 134.21 43.56 A38 38 0 1 1 145 118 Z";
export const CLOUD_VIEWBOX: [number, number] = [200, 130];

/** Vùng đặt tâm hạt: thu vào trong viền để hạt không bị cắt nửa. */
const CLOUD_MASK: readonly Region[] = [
  { kind: "ellipse", cx: 50, cy: 85, rx: 27, ry: 27 },
  { kind: "ellipse", cx: 92, cy: 56, rx: 38, ry: 38 },
  { kind: "ellipse", cx: 145, cy: 80, rx: 32, ry: 32 },
  { kind: "rect", x: 50, y: 66, width: 95, height: 46 },
];

export type CloudProps = IconProps & {
  /** Rải hạt xanh lá lấp đầy mây (như video mẫu). */
  fillParticles?: Pick<ParticleFieldProps, "seed" | "density" | "progress" | "minSize" | "maxSize">;
  /** Chỉ vẽ viền (mây rỗng ở hậu cảnh). */
  outline?: boolean;
};

/** Đám mây: viền sáng, nền xanh lá trong mờ, tùy chọn lấp đầy bằng hạt hình học. */
export const Cloud: React.FC<CloudProps> = ({
  size = 200,
  progress = 1,
  color,
  colors,
  glow = true,
  style,
  fillParticles,
  outline = false,
}) => {
  const c = resolvePalette(colors, color);
  return (
    <IconSvg
      size={size}
      viewBox={CLOUD_VIEWBOX}
      glowColor={glow && !outline ? c.green : undefined}
      style={style}
    >
      {outline ? null : <path d={CLOUD_PATH} fill={c.green} opacity={fillOpacity(progress, 0.3)} />}
      {fillParticles && !outline ? (
        <ParticleField
          {...fillParticles}
          density={fillParticles.density ?? 7}
          layout="grid"
          mask={CLOUD_MASK}
          region={{ kind: "rect", x: 17, y: 14, width: 166, height: 102 }}
          colors={[c.green]}
          minSize={fillParticles.minSize ?? 3.5}
          maxSize={fillParticles.maxSize ?? 9}
        />
      ) : null}
      <path d={CLOUD_PATH} {...lineProps(progress, c.line, 2)} />
    </IconSvg>
  );
};
