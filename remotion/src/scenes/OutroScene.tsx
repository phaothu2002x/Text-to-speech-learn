import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cloud } from "../components/icons";
import { animationProgress, applyPreset } from "../engine/animation/presets";
import { iconPalette } from "./palette";
import type { SceneProps } from "./types";

/** Cảnh kết: dấu logo đám mây, tên thương hiệu, slogan, lời kêu gọi. */
export const OutroScene: React.FC<SceneProps<"outro">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const bg = theme.backgrounds[scene.background];
  const text: React.CSSProperties = {
    margin: 0,
    maxWidth: width * 0.8,
    textAlign: "center",
    fontFamily: theme.fonts.body,
    fontWeight: theme.fontWeights.body,
  };

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 36 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, lineHeight: 1.2 }}>
        <Cloud
          size={220}
          glow={false}
          progress={animationProgress(frame, fps, { durationSec: 1, easing: "ease-in-out" })}
          fillParticles={{ seed: "outro-logo", density: 7, minSize: 4, maxSize: 9, progress: animationProgress(frame, fps, { delaySec: 0.3, durationSec: 1.2 }) }}
          colors={{ ...iconPalette(theme, scene.background), line: theme.colors.primary }}
        />
        <h1
          style={{
            margin: 0,
            fontFamily: theme.fonts.heading,
            fontWeight: theme.fontWeights.heading,
            fontSize: 140,
            color: bg.text,
            ...applyPreset("wipe-right", frame, fps, { delaySec: 0.5, durationSec: 0.7 }),
          }}
        >
          {scene.brand}
        </h1>
      </div>
      {scene.slogan ? (
        <p style={{ ...text, fontSize: 52, color: bg.mutedText, ...applyPreset("slide-up", frame, fps, { delaySec: 1.1 }) }}>
          {scene.slogan}
        </p>
      ) : null}
      {scene.cta ? (
        <div style={{ ...applyPreset("pop-in", frame, fps, { delaySec: 1.6 }) }}>
          <p
            style={{
              ...text,
              padding: "18px 44px",
              borderRadius: 999,
              background: theme.colors.accent,
              color: theme.backgrounds.light.base,
              fontWeight: theme.fontWeights.heading,
              fontSize: 36,
            }}
          >
            {scene.cta}
          </p>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
