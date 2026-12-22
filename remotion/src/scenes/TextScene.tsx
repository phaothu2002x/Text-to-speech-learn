import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { WordReveal } from "../components/typography";
import { applyPreset } from "../engine/animation/presets";
import type { SceneProps } from "./types";

export const TextScene: React.FC<SceneProps<"text">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const bg = theme.backgrounds[scene.background];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 40, padding: 120 }}>
      <WordReveal
        text={scene.heading}
        theme={theme}
        background={scene.background}
        fontSize={88}
        maxWidth={width * 0.84}
        options={{ delaySec: 0.2 }}
      />
      {scene.body ? (
        <p
          style={{
            margin: 0,
            maxWidth: width * 0.6,
            textAlign: "center",
            fontFamily: theme.fonts.body,
            fontWeight: theme.fontWeights.body,
            fontSize: 42,
            lineHeight: 1.5,
            color: bg.mutedText,
            ...applyPreset("fade-in", frame, fps, { delaySec: 1, durationSec: 0.6 }),
          }}
        >
          {scene.body}
        </p>
      ) : null}
    </AbsoluteFill>
  );
};
