import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { StatisticCard } from "../components/infographic";
import { counterValue, formatNumber } from "../components/typography";
import { animationProgress } from "../engine/animation/presets";
import { cardColors } from "./palette";
import type { SceneProps } from "./types";

const CARD_ZOOM = 1.35;

/** Thẻ số liệu hiện lần lượt, số đếm lên. */
export const StatsView: React.FC<SceneProps<"infographic">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const stats = scene.stats ?? [];
  const cardWidth = Math.min(460, (width / CARD_ZOOM - 160 - 48 * (stats.length - 1)) / stats.length);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 48 }}>
      {stats.map((stat, i) => {
        const delaySec = 0.3 + i * 0.35;
        const value = counterValue(frame, fps, 0, stat.value, stat.decimals, {
          delaySec,
          durationSec: 1.4,
        });
        return (
          <StatisticCard
            key={i}
            value={`${stat.prefix}${formatNumber(value, stat.decimals)}${stat.suffix}`}
            label={stat.label}
            width={cardWidth}
            fontFamily={theme.fonts.body}
            colors={cardColors(theme, scene.background)}
            progress={animationProgress(frame, fps, { delaySec, durationSec: 0.6, easing: "linear" })}
            style={{ fontVariantNumeric: "tabular-nums", textAlign: "center", zoom: CARD_ZOOM }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
