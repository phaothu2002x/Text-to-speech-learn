import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  applyPreset,
  withStagger,
  type AnimOptions,
  type PresetName,
  type StaggerOptions,
} from "../../engine/animation/presets";
import { baseTextStyle, type TextBaseProps } from "./common";

export type WordRevealProps = TextBaseProps & {
  text: string;
  /** Preset áp cho từng từ (mặc định "slide-up"). */
  preset?: PresetName;
  options?: AnimOptions;
  /** Khoảng cách xuất hiện giữa các từ (mặc định 0,12 giây). */
  stagger?: StaggerOptions;
  maxWidth?: number;
};

/** Các từ hiện lần lượt. Tách theo khoảng trắng nên mỗi âm tiết tiếng Việt là một từ. */
export const WordReveal: React.FC<WordRevealProps> = ({
  text,
  preset = "slide-up",
  options = {},
  stagger,
  maxWidth,
  ...base
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const justify = { left: "flex-start", center: "center", right: "flex-end" }[base.align ?? "center"];

  return (
    <div
      style={{
        ...baseTextStyle(base),
        display: "flex",
        flexWrap: "wrap",
        justifyContent: justify,
        columnGap: "0.28em",
        maxWidth,
        ...base.style,
      }}
    >
      {words.map((word, i) => (
        <span
          key={`${i}-${word}`}
          style={{
            display: "inline-block",
            ...applyPreset(preset, frame, fps, withStagger(options, i, fps, stagger)),
          }}
        >
          {word}
        </span>
      ))}
    </div>
  );
};
