import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ProcessStep } from "../components/infographic";
import { Connector } from "../components/shapes";
import { animationProgress } from "../engine/animation/presets";
import { columnCenters } from "./layout";
import { cardColors, iconPalette } from "./palette";
import { SceneHeading } from "./SceneHeading";
import { SceneIcon } from "./SceneIcon";
import type { SceneProps } from "./types";

const ICON_Y = 430;
const ICON_BOX = 200;
const CARD_Y = 610;
const STEP_SEC = 0.7;

/** Các bước: icon nối nhau bằng đường dữ liệu, thẻ mô tả bên dưới, hiện lần lượt. */
export const ProcessScene: React.FC<SceneProps<"process">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const centers = columnCenters(scene.steps.length, width);
  const cardWidth = Math.min(440, (width - 160) / scene.steps.length - 36);
  const at = (delaySec: number, durationSec = 0.8) =>
    animationProgress(frame, fps, { delaySec, durationSec, easing: "ease-in-out" });

  return (
    <AbsoluteFill>
      <SceneHeading text={scene.heading} theme={theme} background={scene.background} />
      {centers.slice(1).map((x, i) => (
        <Connector
          key={x}
          from={{ x: centers[i]! + ICON_BOX / 2 + 16, y: ICON_Y }}
          to={{ x: x - ICON_BOX / 2 - 16, y: ICON_Y }}
          color={theme.backgrounds[scene.background].border}
          strokeWidth={4}
          progress={at(0.6 + i * STEP_SEC, 0.6)}
          arrowHead
          frame={frame}
          packets={{ count: 2, periodFrames: Math.round(1.6 * fps), color: theme.colors.primary, size: 14 }}
        />
      ))}
      {scene.steps.map((step, i) => (
        <SceneIcon
          key={i}
          name={step.icon}
          cx={centers[i]!}
          cy={ICON_Y}
          boxW={ICON_BOX}
          boxH={ICON_BOX}
          progress={at(0.2 + i * STEP_SEC, 1)}
          colors={iconPalette(theme, scene.background)}
        />
      ))}
      {scene.steps.map((step, i) => (
        <ProcessStep
          key={i}
          index={i + 1}
          title={step.title}
          description={step.description}
          width={cardWidth}
          fontFamily={theme.fonts.body}
          colors={cardColors(theme, scene.background)}
          progress={at(0.4 + i * STEP_SEC, 0.7)}
          style={{ position: "absolute", left: centers[i]! - cardWidth / 2, top: CARD_Y }}
        />
      ))}
    </AbsoluteFill>
  );
};
