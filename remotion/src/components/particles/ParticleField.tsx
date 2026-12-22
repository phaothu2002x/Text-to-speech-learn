import { useMemo } from "react";
import {
  generateParticles,
  particleAt,
  type Particle,
  type ParticleShape,
  type Region,
} from "./scatter";

export type ParticleFieldProps = {
  seed: number | string;
  /** Vùng rải hạt, theo hệ tọa độ của <svg> cha. */
  region: Region;
  /** Số hạt trên 1000 đơn vị diện tích (mặc định 1.6). */
  density?: number;
  count?: number;
  /** Danh sách màu; mỗi hạt chọn một màu theo seed. */
  colors: readonly string[];
  shapes?: readonly ParticleShape[];
  minSize?: number;
  maxSize?: number;
  /** 0 = tan hết, 1 = đã tụ đủ. */
  progress?: number;
  /** id của <clipPath> (đã định nghĩa trong cùng <svg>) để giới hạn hạt. */
  clipPathId?: string;
  opacity?: number;
  /** "grid": phủ đều, hình đứng thẳng. Mặc định "random". */
  layout?: "random" | "grid";
  mask?: readonly Region[];
};

const ParticleShapeView: React.FC<{ shape: ParticleShape; size: number; color: string }> = ({
  shape,
  size,
  color,
}) => {
  if (shape === "circle") return <circle r={size / 2} fill={color} />;
  if (shape === "square") {
    const s = size * 0.85;
    return <rect x={-s / 2} y={-s / 2} width={s} height={s} fill={color} />;
  }
  const r = size * 0.62;
  return <polygon points={`0,${-r} ${r * 0.9},${r * 0.7} ${-r * 0.9},${r * 0.7}`} fill={color} />;
};

/**
 * Trường hạt hình học xác định (tròn/vuông/tam giác). Trả về <g> để đặt BÊN TRONG một <svg>,
 * ví dụ lấp đầy Cloud hay Server như video mẫu. Chuyển động chỉ phụ thuộc `progress`.
 */
export const ParticleField: React.FC<ParticleFieldProps> = ({
  seed,
  region,
  density,
  count,
  colors,
  shapes,
  minSize,
  maxSize,
  progress = 1,
  clipPathId,
  opacity = 1,
  layout,
  mask,
}) => {
  const particles: Particle[] = useMemo(
    () =>
      generateParticles({
        seed,
        region,
        density,
        count,
        shapes,
        minSize,
        maxSize,
        colorCount: colors.length,
        layout,
        mask,
      }),
    // `region` và `shapes` thường là literal mới mỗi lần render nên khóa theo nội dung.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, JSON.stringify(region), density, count, JSON.stringify(shapes), minSize, maxSize, colors.length, layout, JSON.stringify(mask)],
  );

  if (progress <= 0) return null;

  return (
    <g clipPath={clipPathId ? `url(#${clipPathId})` : undefined} opacity={opacity}>
      {particles.map((p, i) => {
        const s = particleAt(p, progress);
        if (s.scale <= 0) return null;
        return (
          <g
            key={i}
            transform={`translate(${s.x.toFixed(2)} ${s.y.toFixed(2)}) rotate(${p.rotation}) scale(${s.scale.toFixed(3)})`}
            opacity={s.opacity}
          >
            <ParticleShapeView
              shape={p.shape}
              size={p.size}
              color={colors[p.colorIndex] ?? colors[0] ?? "#fff"}
            />
          </g>
        );
      })}
    </g>
  );
};
