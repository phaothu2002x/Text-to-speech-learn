import { useCurrentFrame, useVideoConfig } from "remotion";
import { applyPreset, type AnimOptions, type PresetName } from "../../engine/animation/presets";
import { baseTextStyle, type TextBaseProps } from "./common";

export type AnimatedHeadingProps = TextBaseProps & {
  text: string;
  /** Preset hoạt ảnh (mặc định "slide-up"). */
  preset?: PresetName;
  options?: AnimOptions;
  maxWidth?: number;
};

/** Tiêu đề xuất hiện bằng một animation preset. Frame lấy từ Sequence/cảnh chứa nó. */
export const AnimatedHeading: React.FC<AnimatedHeadingProps> = ({
  text,
  preset = "slide-up",
  options,
  maxWidth,
  ...base
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <h1
      style={{
        ...baseTextStyle(base),
        maxWidth,
        ...applyPreset(preset, frame, fps, options),
        ...base.style,
      }}
    >
      {text}
    </h1>
  );
};
