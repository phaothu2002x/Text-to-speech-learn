import { useCurrentFrame, useVideoConfig } from "remotion";
import type { AnimOptions } from "../../engine/animation/presets";
import { baseTextStyle, type TextBaseProps } from "./common";
import { counterValue, formatNumber } from "./numberFormat";

export type NumberCounterProps = TextBaseProps & {
  /** Giá trị cuối. */
  value: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Mặc định "vi-VN" (dấu chấm ngăn nghìn, dấu phẩy thập phân). */
  locale?: string;
  /** Thời gian đếm (mặc định 1 giây, easing ease-out). */
  options?: AnimOptions;
};

/** Số đếm tăng dần tới giá trị cuối. Dùng chữ số cùng độ rộng để số không "rung" khi đổi. */
export const NumberCounter: React.FC<NumberCounterProps> = ({
  value,
  from = 0,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "vi-VN",
  options = { durationSec: 1 },
  ...base
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shown = counterValue(frame, fps, from, value, decimals, options);

  return (
    <span
      style={{
        ...baseTextStyle(base),
        display: "inline-block",
        fontVariantNumeric: "tabular-nums",
        ...base.style,
      }}
    >
      {prefix}
      {formatNumber(shown, decimals, locale)}
      {suffix}
    </span>
  );
};
