import { useCurrentFrame, useVideoConfig } from "remotion";
import { CrossMark } from "../components/icons";
import { animationProgress } from "../engine/animation/presets";
import { failedIndices, gridCells } from "./layout";
import { iconPalette } from "./palette";
import { SceneIcon } from "./SceneIcon";
import type { SceneProps } from "./types";

const X_SIZE = 130;

/** Dàn máy chủ hiện dần, sau đó một số máy bị gạch X đỏ và mờ đi. */
export const ServersView: React.FC<SceneProps<"infographic">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const perRow = scene.count <= 4 ? scene.count : Math.min(6, Math.ceil(scene.count / 2));
  const cells = gridCells(scene.count, perRow, { x: width / 2, y: height / 2 + 50 }, 260, 250);
  const failed = failedIndices(scene.count, scene.failed);
  const at = (delaySec: number, durationSec: number) =>
    animationProgress(frame, fps, { delaySec, durationSec, easing: "ease-in-out" });

  return (
    <>
      {cells.map(({ cx, cy }, i) => {
        const order = failed.indexOf(i);
        const cross = order < 0 ? 0 : at(1.6 + order * 0.18, 0.35);
        return (
          <div key={i} style={{ opacity: 1 - 0.55 * cross }}>
            <SceneIcon
              name="server"
              cx={cx}
              cy={cy}
              boxW={170}
              boxH={204}
              progress={at(0.1 + i * 0.07, 0.8)}
              colors={iconPalette(theme, scene.background)}
            />
          </div>
        );
      })}
      {failed.map((cell, order) => {
        const { cx, cy } = cells[cell]!;
        return (
          <CrossMark
            key={cell}
            size={X_SIZE}
            progress={at(1.6 + order * 0.18, 0.35)}
            colors={{ red: theme.colors.danger }}
            glow
            style={{ position: "absolute", left: cx - X_SIZE / 2, top: cy - X_SIZE / 2 }}
          />
        );
      })}
    </>
  );
};
