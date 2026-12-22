import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { progress } from "../engine/animation/primitives";
import type { SceneProps } from "./types";

/** Cảnh tiêu đề: tiêu đề nảy vào bằng spring, phụ đề hiện dần, một đường nhấn kéo dài ra. */
export const TitleScene: React.FC<SceneProps<"title">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const bg = theme.backgrounds[scene.background];

  const pop = spring({ frame, fps, config: { damping: 14 } });
  const subtitle = progress(frame, 24, 20);
  const line = progress(frame, 12, 24);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
        fontFamily: theme.fonts.heading,
        color: bg.text,
      }}
    >
      <h1
        style={{
          margin: 0,
          fontSize: 120,
          fontWeight: theme.fontWeights.heading,
          letterSpacing: 2,
          textAlign: "center",
          maxWidth: width * 0.85,
          opacity: pop,
          transform: `scale(${0.85 + 0.15 * pop})`,
        }}
      >
        {scene.title}
      </h1>
      <div
        style={{
          height: 6,
          width: 360 * line,
          borderRadius: 3,
          background: theme.colors.accent,
        }}
      />
      {scene.subtitle ? (
        <p
          style={{
            margin: 0,
            fontSize: 48,
            fontWeight: theme.fontWeights.body,
            color: bg.mutedText,
            opacity: subtitle,
            transform: `translateY(${(1 - subtitle) * 16}px)`,
          }}
        >
          {scene.subtitle}
        </p>
      ) : null}
    </div>
  );
};
