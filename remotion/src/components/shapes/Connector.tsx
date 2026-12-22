import {
  elbowPoints,
  packetFractions,
  partialPolyline,
  pointAtFraction,
  pointsAttr,
  stage,
  type ElbowMode,
  type Point,
} from "./geometry";

export type PacketOptions = {
  /** Số gói dữ liệu chạy cùng lúc trên đường. */
  count?: number;
  /** Số frame để một gói đi hết đường. */
  periodFrames?: number;
  /** Cạnh gói (px). */
  size?: number;
  color?: string;
  shape?: "square" | "circle" | "triangle";
};

export type ConnectorProps = {
  /** Đường nối cụ thể (tọa độ tuyệt đối trong khung cha). Hoặc dùng from/to. */
  points?: Point[];
  from?: Point;
  to?: Point;
  /** Cách gấp khúc khi dùng from/to. */
  elbow?: ElbowMode;
  color?: string;
  strokeWidth?: number;
  /** 0→1: phần đường đã được vẽ. */
  progress?: number;
  arrowHead?: boolean;
  headSize?: number;
  glow?: boolean;
  /** Hạt dữ liệu chạy dọc đường; cần `frame` để chuyển động. */
  packets?: PacketOptions;
  frame?: number;
  opacity?: number;
};

const resolvePoints = ({ points, from, to, elbow }: ConnectorProps): Point[] => {
  if (points && points.length >= 2) return points;
  if (from && to) return elbowPoints(from, to, elbow ?? "straight");
  throw new Error("Connector cần `points` (≥ 2 điểm) hoặc cả `from` và `to`");
};

const Packet: React.FC<{
  x: number;
  y: number;
  angle: number;
  size: number;
  color: string;
  shape: NonNullable<PacketOptions["shape"]>;
  opacity: number;
}> = ({ x, y, angle, size, color, shape, opacity }) => {
  const h = size / 2;
  const common = { fill: color, opacity };
  return (
    <g transform={`translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`}>
      {shape === "circle" ? (
        <circle r={h} {...common} />
      ) : shape === "triangle" ? (
        <polygon points={`${h},0 ${-h},${-h} ${-h},${h}`} {...common} />
      ) : (
        <rect x={-h} y={-h} width={size} height={size} {...common} />
      )}
    </g>
  );
};

/**
 * Đường nối (thẳng hoặc gấp khúc) vẽ dần theo `progress`, có thể có mũi tên và gói dữ liệu chạy.
 * Tọa độ là tuyệt đối trong khung cha (đặt trong phần tử có position: relative/absolute).
 */
export const Connector: React.FC<ConnectorProps> = (props) => {
  const {
    color = "#E6EAF0",
    strokeWidth = 3,
    progress = 1,
    arrowHead = false,
    headSize = Math.max(18, strokeWidth * 6),
    glow = false,
    packets,
    frame = 0,
    opacity = 1,
  } = props;
  const points = resolvePoints(props);
  if (progress <= 0) return null;

  const drawn = partialPolyline(points, progress);
  const tip = pointAtFraction(points, progress);

  const count = packets?.count ?? 3;
  const packetSize = packets?.size ?? Math.max(13, strokeWidth * 4);
  const packetColor = packets?.color ?? "#FFFFFF";
  const shape = packets?.shape ?? "square";
  const fractions = packets
    ? packetFractions(frame, count, packets.periodFrames ?? 90).filter((t) => t <= progress)
    : [];

  return (
    <svg
      width={1}
      height={1}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        overflow: "visible",
        opacity,
        filter: glow ? `drop-shadow(0 0 6px ${color})` : undefined,
      }}
    >
      <polyline
        points={pointsAttr(drawn)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {arrowHead ? (
        <g transform={`translate(${tip.x} ${tip.y}) rotate(${(tip.angle * 180) / Math.PI})`}>
          <polygon
            points={`0,0 ${-headSize},${-headSize * 0.6} ${-headSize},${headSize * 0.6}`}
            fill={color}
            opacity={stage(progress, 0, 0.05)}
          />
        </g>
      ) : null}
      {fractions.map((t, i) => {
        // Đuôi mờ dần phía sau gói để gợi cảm giác dòng dữ liệu.
        const fade = Math.min(1, t / 0.06, (1 - t) / 0.06);
        return (
          <g key={i}>
            {[3, 2, 1].map((k) => {
              const back = pointAtFraction(points, Math.max(0, t - k * 0.018));
              return (
                <Packet
                  key={k}
                  {...back}
                  size={packetSize * (1 - k * 0.18)}
                  color={packetColor}
                  shape={shape}
                  opacity={fade * (0.5 - k * 0.1)}
                />
              );
            })}
            <Packet
              {...pointAtFraction(points, t)}
              size={packetSize}
              color={packetColor}
              shape={shape}
              opacity={fade}
            />
          </g>
        );
      })}
    </svg>
  );
};
