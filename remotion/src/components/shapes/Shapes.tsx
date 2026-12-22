import { stage, type Point } from "./geometry";
import { Connector, type ConnectorProps } from "./Connector";

/** Thuộc tính vẽ nét dần bằng pathLength chuẩn hóa (dùng chung cho mọi hình). */
export const drawStroke = (progress: number, start = 0, end = 1) => {
  const p = stage(progress, start, end);
  return {
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: 1 - p,
    opacity: p > 0 ? 1 : 0,
  };
};

const overlay: React.CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  overflow: "visible",
};

type FillStroke = {
  /** Nên dùng màu đặc; màu trong suốt (#RRGGBBAA) trên nền navy sẽ bị đục. */
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** 0→1: viền được vẽ dần trong 70% đầu, phần tô hiện dần ở phần sau. */
  progress?: number;
  glow?: boolean;
  opacity?: number;
};

export type CircleProps = FillStroke & { cx: number; cy: number; r: number };

/** Hình tròn; tọa độ tuyệt đối trong khung cha. */
export const Circle: React.FC<CircleProps> = ({
  cx,
  cy,
  r,
  fill,
  stroke = "#E6EAF0",
  strokeWidth = 3,
  progress = 1,
  glow = false,
  opacity = 1,
}) => (
  <svg
    width={1}
    height={1}
    style={{ ...overlay, opacity, filter: glow ? `drop-shadow(0 0 8px ${stroke})` : undefined }}
  >
    {fill ? <circle cx={cx} cy={cy} r={r} fill={fill} opacity={stage(progress, 0.4, 1)} /> : null}
    {strokeWidth > 0 ? (
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        {...drawStroke(progress, 0, 0.7)}
      />
    ) : null}
  </svg>
);

export type RectProps = FillStroke & {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Bo góc (px); > 0 là RoundedRectangle. */
  radius?: number;
};

/** Hình chữ nhật (bo góc nếu có `radius`); tọa độ tuyệt đối trong khung cha. */
export const Rect: React.FC<RectProps> = ({
  x,
  y,
  width,
  height,
  radius = 0,
  fill,
  stroke = "#E6EAF0",
  strokeWidth = 3,
  progress = 1,
  glow = false,
  opacity = 1,
}) => (
  <svg
    width={1}
    height={1}
    style={{ ...overlay, opacity, filter: glow ? `drop-shadow(0 0 8px ${stroke})` : undefined }}
  >
    {fill ? (
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={fill} opacity={stage(progress, 0.4, 1)} />
    ) : null}
    {strokeWidth > 0 ? (
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={radius}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        {...drawStroke(progress, 0, 0.7)}
      />
    ) : null}
  </svg>
);

export const RoundedRect: React.FC<Omit<RectProps, "radius"> & { radius?: number }> = ({
  radius = 16,
  ...rest
}) => <Rect radius={radius} {...rest} />;

type LineLikeProps = Omit<ConnectorProps, "points" | "arrowHead" | "elbow" | "from" | "to"> & {
  from: Point;
  to: Point;
};

/** Đoạn thẳng vẽ dần theo `progress`. */
export const Line: React.FC<LineLikeProps> = (props) => <Connector {...props} elbow="straight" />;

/** Đoạn thẳng có mũi tên ở đầu mút, vẽ dần theo `progress`. */
export const Arrow: React.FC<LineLikeProps> = (props) => (
  <Connector strokeWidth={5} {...props} elbow="straight" arrowHead />
);
