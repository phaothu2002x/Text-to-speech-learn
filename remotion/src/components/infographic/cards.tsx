import { easeOutCubic, stage } from "../shapes/geometry";

export type CardColors = {
  /** Chữ chính. */
  text: string;
  /** Chữ phụ. */
  muted: string;
  /** Nền thẻ. */
  surface: string;
  border: string;
  /** Màu nhấn (số bước, thanh nhấn). */
  accent: string;
};

export const defaultCardColors: CardColors = {
  text: "#E6EAF0",
  muted: "#9fb0c8",
  surface: "rgba(37, 137, 216, 0.10)",
  border: "rgba(230, 234, 240, 0.28)",
  accent: "#F58220",
};

type CardBase = {
  /** Chiều rộng thẻ (px). Chữ tự xuống dòng, không tràn ngang. */
  width?: number;
  /** Lấy từ Theme (ví dụ theme.fonts.body); không hardcode. */
  fontFamily?: string;
  colors?: Partial<CardColors>;
  /** 0→1: thẻ hiện dần và trượt lên nhẹ. */
  progress?: number;
  style?: React.CSSProperties;
};

const wrap: React.CSSProperties = { overflowWrap: "anywhere", wordBreak: "normal" };

const cardShell = (c: CardColors, width: number, progress: number): React.CSSProperties => {
  const p = easeOutCubic(stage(progress, 0, 1));
  return {
    boxSizing: "border-box",
    width,
    padding: "28px 32px",
    borderRadius: 20,
    background: c.surface,
    border: `2px solid ${c.border}`,
    color: c.text,
    opacity: p,
    transform: `translateY(${(1 - p) * 24}px)`,
  };
};

export type ProcessStepProps = CardBase & {
  /** Số thứ tự bước (1, 2, 3...). */
  index: number;
  title: string;
  description?: string;
};

/** Một bước của quy trình: huy hiệu số + tiêu đề + mô tả. */
export const ProcessStep: React.FC<ProcessStepProps> = ({
  index,
  title,
  description,
  width = 520,
  fontFamily,
  colors,
  progress = 1,
  style,
}) => {
  const c = { ...defaultCardColors, ...colors };
  const badge = easeOutCubic(stage(progress, 0.15, 0.7));
  return (
    <div
      style={{
        ...cardShell(c, width, progress),
        display: "flex",
        gap: 24,
        alignItems: "flex-start",
        fontFamily,
        ...style,
      }}
    >
      <div
        style={{
          flex: "none",
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: c.accent,
          color: "#fff",
          fontSize: 34,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${badge})`,
        }}
      >
        {index}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.25, ...wrap }}>{title}</div>
        {description ? (
          <div style={{ marginTop: 8, fontSize: 26, lineHeight: 1.4, color: c.muted, ...wrap }}>
            {description}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export type StatisticCardProps = CardBase & {
  /** Giá trị đã định dạng sẵn (ví dụ "99,9%", "2,4 triệu"); dùng NumberCounter của A nếu cần đếm. */
  value: string;
  label: string;
};

/** Thẻ số liệu: con số lớn màu nhấn + nhãn. */
export const StatisticCard: React.FC<StatisticCardProps> = ({
  value,
  label,
  width = 380,
  fontFamily,
  colors,
  progress = 1,
  style,
}) => {
  const c = { ...defaultCardColors, ...colors };
  return (
    <div style={{ ...cardShell(c, width, progress), fontFamily, ...style }}>
      <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, color: c.accent, ...wrap }}>
        {value}
      </div>
      <div style={{ marginTop: 10, fontSize: 28, lineHeight: 1.35, color: c.muted, ...wrap }}>
        {label}
      </div>
    </div>
  );
};

export type CalloutProps = CardBase & {
  text: string;
};

/** Chú thích nhấn mạnh: thanh màu nhấn bên trái, thanh này vẽ dài ra theo progress. */
export const Callout: React.FC<CalloutProps> = ({
  text,
  width = 560,
  fontFamily,
  colors,
  progress = 1,
  style,
}) => {
  const c = { ...defaultCardColors, ...colors };
  const bar = easeOutCubic(stage(progress, 0, 0.6));
  return (
    <div
      style={{
        ...cardShell(c, width, progress),
        padding: "24px 32px 24px 36px",
        position: "relative",
        fontFamily,
        fontSize: 30,
        lineHeight: 1.4,
        ...wrap,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 8,
          borderRadius: "20px 0 0 20px",
          background: c.accent,
          transformOrigin: "top",
          transform: `scaleY(${bar})`,
        }}
      />
      {text}
    </div>
  );
};
