import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { applyPreset } from "../engine/animation/presets";
import { projectAssetUrl } from "../engine/assets/assets";
import { kenBurns } from "./layout";
import type { SceneProps } from "./types";

/** Ảnh phủ kín khung, Ken Burns suốt thời lượng cảnh, chú thích tùy chọn. */
export const ImageScene: React.FC<SceneProps<"image">> = ({ scene, theme, projectId }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { scale, x, y } = kenBurns(
    scene.kenBurns.motion,
    scene.kenBurns.scale,
    frame / Math.max(1, durationInFrames - 1),
  );
  const bg = theme.backgrounds[scene.background];

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={projectAssetUrl(projectId, scene.image)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translate(${x}%, ${y}%) scale(${scale})` }}
      />
      {scene.caption ? (
        <div style={{ position: "absolute", left: 100, bottom: 90, maxWidth: "70%" }}>
          <div
            style={{
              padding: "22px 36px",
              background: bg.base,
              borderLeft: `8px solid ${theme.colors.accent}`,
              borderRadius: 12,
              color: bg.text,
              fontFamily: theme.fonts.heading,
              fontWeight: theme.fontWeights.heading,
              fontSize: 44,
              lineHeight: 1.35,
              ...applyPreset("slide-up", frame, fps, { delaySec: 0.6 }),
            }}
          >
            {scene.caption}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
