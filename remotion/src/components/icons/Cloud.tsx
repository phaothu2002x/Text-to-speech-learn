import { ParticleField, type ParticleFieldProps } from "../particles";
import { IconSvg, fillOpacity, lineProps, resolvePalette, useSvgId, type IconProps } from "./common";

/** Đường viền đám mây trong viewBox 200×130 (đáy phẳng, bốn mảng tròn). */
export const CLOUD_PATH =
  "M48 112 A30 30 0 0 1 44 53 A38 38 0 0 1 112 38 A30 30 0 0 1 150 70 A26 26 0 0 1 148 112 Z";
export const CLOUD_VIEWBOX: [number, number] = [200, 130];

export type CloudProps = IconProps & {
  /** Rải hạt xanh lá lấp đầy mây (như video mẫu). */
  fillParticles?: Pick<ParticleFieldProps, "seed" | "density" | "progress" | "minSize" | "maxSize">;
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
}) => {
  const c = resolvePalette(colors, color);
  const clipId = useSvgId("cloud-clip");
  return (
    <IconSvg size={size} viewBox={CLOUD_VIEWBOX} glowColor={glow ? c.green : undefined} style={style}>
      <defs>
        <clipPath id={clipId}>
          <path d={CLOUD_PATH} />
        </clipPath>
      </defs>
      <path d={CLOUD_PATH} fill={c.green} opacity={fillOpacity(progress, 0.25)} />
      {fillParticles ? (
        <ParticleField
          {...fillParticles}
          region={{ kind: "rect", x: 16, y: 18, width: 168, height: 98 }}
          colors={[c.green]}
          clipPathId={clipId}
          minSize={fillParticles.minSize ?? 4}
          maxSize={fillParticles.maxSize ?? 10}
        />
      ) : null}
      <path d={CLOUD_PATH} {...lineProps(progress, c.line, 2.5)} />
    </IconSvg>
  );
};
