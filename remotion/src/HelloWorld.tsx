import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const HelloWorld: React.FC<{ title: string }> = ({ title }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Chữ nảy vào bằng spring, cả cảnh mờ dần ở nửa giây cuối
  const scale = spring({ frame, fps, config: { damping: 12 } });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 15, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp" },
  );
  const subtitle = interpolate(frame, [30, 55], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #1e3a8a 0%, #7c3aed 100%)",
        justifyContent: "center",
        alignItems: "center",
        opacity: fadeOut,
        fontFamily: "system-ui, sans-serif",
        color: "white",
      }}
    >
      <h1 style={{ fontSize: 180, margin: 0, transform: `scale(${scale})` }}>
        {title}
      </h1>
      <p style={{ fontSize: 48, margin: 0, opacity: subtitle }}>
        Video đầu tiên làm bằng Remotion
      </p>
    </AbsoluteFill>
  );
};
