import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { applyPreset, staggerDelay, type AnimOptions, type PresetName } from "../engine/animation/presets";
import { getTheme } from "../engine/theme/registry";
import { AnimatedHeading, NumberCounter, WordReveal } from "../components/typography";

/** Xem thử animation preset + component chữ (Phase 2). Mở composition "PreviewMotion" trong Studio. */

const theme = getTheme("tech-dark");
const bg = theme.backgrounds.dark;

const CELL_OPTS: AnimOptions = { delay: 10, duration: 30 };

const Cell: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      border: "1px solid rgba(230,234,240,0.18)",
      borderRadius: 14,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {children}
    </div>
    <div
      style={{
        padding: "8px 0",
        textAlign: "center",
        fontFamily: theme.fonts.body,
        fontWeight: theme.fontWeights.body,
        fontSize: 22,
        color: bg.mutedText,
        borderTop: "1px solid rgba(230,234,240,0.12)",
      }}
    >
      {label}
    </div>
  </div>
);

const Chip: React.FC<{ style?: React.CSSProperties; color?: string }> = ({ style, color }) => (
  <div
    style={{
      width: 120,
      height: 80,
      borderRadius: 14,
      background: color ?? theme.colors.primary,
      ...style,
    }}
  />
);

const PresetCell: React.FC<{ name: PresetName; options?: AnimOptions; color?: string }> = ({
  name,
  options = CELL_OPTS,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Cell label={name}>
      <Chip color={color} style={applyPreset(name, frame, fps, options)} />
    </Cell>
  );
};

const DrawCell: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const style = applyPreset("draw-line", frame, fps, { delay: 10, duration: 60, easing: "ease-in-out" });
  return (
    <Cell label="draw-line">
      <svg width={220} height={110} viewBox="0 0 220 110">
        <path
          d="M10 90 C 60 10, 110 10, 140 60 S 200 100, 210 20"
          pathLength={1}
          fill="none"
          stroke={theme.colors.secondary}
          strokeWidth={6}
          strokeLinecap="round"
          style={style}
        />
      </svg>
    </Cell>
  );
};

const StaggerCell: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Cell label="stagger (pop-in)">
      <div style={{ display: "flex", gap: 14 }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              background: theme.colors.accent,
              ...applyPreset("pop-in", frame, fps, {
                delay: 10 + staggerDelay(i, fps, { interval: 6 }),
                duration: 24,
              }),
            }}
          />
        ))}
      </div>
    </Cell>
  );
};

const FloatCell: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Cell label="float (lặp)">
      <div style={{ display: "flex", gap: 18 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              background: theme.colors.primary,
              ...applyPreset("float", frame, fps, { periodSec: 2, phase: i * 1.2, intensity: 1.2 }),
            }}
          />
        ))}
      </div>
    </Cell>
  );
};

export const MotionPreview: React.FC = () => (
  <AbsoluteFill style={{ background: bg.css, padding: 40 }}>
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(6, 1fr)",
        gridTemplateRows: "repeat(2, 250px)",
        gap: 18,
      }}
    >
      <PresetCell name="fade-in" />
      <PresetCell name="fade-out" options={{ delay: 100, duration: 40 }} color={theme.colors.accent} />
      <PresetCell name="slide-up" />
      <PresetCell name="slide-left" color={theme.colors.secondary} />
      <PresetCell name="scale-in" />
      <PresetCell name="pop-in" options={{ delay: 10, duration: 40 }} color={theme.colors.accent} />
      <PresetCell name="wipe-right" options={{ delay: 10, duration: 40 }} color={theme.colors.secondary} />
      <PresetCell name="slide-down" />
      <PresetCell name="wipe-up" options={{ delay: 10, duration: 40 }} />
      <DrawCell />
      <StaggerCell />
      <FloatCell />
    </div>

    <div
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        top: 620,
        bottom: 40,
        display: "grid",
        gridTemplateColumns: "1.3fr 1.3fr 1fr",
        gap: 18,
      }}
    >
      <Cell label="AnimatedHeading (slide-up)">
        <AnimatedHeading
          theme={theme}
          text="Hạ tầng đơn giản"
          fontSize={64}
          options={{ delay: 10, durationSec: 0.8 }}
        />
      </Cell>
      <Cell label="WordReveal (stagger)">
        <WordReveal
          theme={theme}
          text="Triển khai nhanh chóng và tin cậy"
          fontSize={52}
          maxWidth={520}
          options={{ delay: 10, durationSec: 0.5 }}
          stagger={{ intervalSec: 0.2 }}
        />
      </Cell>
      <Cell label="NumberCounter (vi-VN)">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <NumberCounter
            theme={theme}
            value={1234567}
            fontSize={72}
            color={theme.colors.primary}
            options={{ delay: 10, durationSec: 2 }}
          />
          <NumberCounter
            theme={theme}
            value={99.9}
            decimals={1}
            suffix="%"
            fontSize={48}
            weight={300}
            color={theme.colors.accent}
            options={{ delay: 10, durationSec: 2 }}
          />
        </div>
      </Cell>
    </div>
  </AbsoluteFill>
);
