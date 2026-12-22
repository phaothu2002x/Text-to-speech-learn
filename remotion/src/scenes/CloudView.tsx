import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cloud } from "../components/icons";
import { CLOUD_VIEWBOX } from "../components/icons/Cloud";
import { generateParticles, particleAt } from "../components/particles";
import { Connector } from "../components/shapes";
import { animationProgress, float } from "../engine/animation/presets";
import { columnCenters } from "./layout";
import { iconPalette } from "./palette";
import { SceneIcon } from "./SceneIcon";
import type { SceneProps } from "./types";

const CLOUD_W = 620;
const CLOUD_H = (CLOUD_W * CLOUD_VIEWBOX[1]) / CLOUD_VIEWBOX[0];
const CLOUD_TOP = 190;
const DEVICE_Y = 880;

/** Hạt bay từ khắp khung vào đám mây, mây hiện ra rồi nối xuống các thiết bị. */
export const CloudView: React.FC<SceneProps<"infographic">> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const at = (delaySec: number, durationSec: number) =>
    animationProgress(frame, fps, { delaySec, durationSec, easing: "ease-in-out" });

  const swarm = useMemo(
    () =>
      generateParticles({
        seed: scene.id,
        region: { kind: "ellipse", cx: width / 2, cy: CLOUD_TOP + CLOUD_H * 0.6, rx: CLOUD_W * 0.34, ry: CLOUD_H * 0.24 },
        count: 110,
        minSize: 8,
        maxSize: 22,
        colorCount: 3,
        scatterDistance: 900,
      }),
    [scene.id, width],
  );
  const gather = animationProgress(frame, fps, { durationSec: 1.8, easing: "linear" });
  const cloud = at(1.2, 1.2);
  const swarmFade = 1 - at(1.8, 0.8);
  const swarmColors = [theme.colors.primary, theme.colors.secondary, theme.backgrounds[scene.background].text];

  const centers = columnCenters(scene.devices.length, width, 200);
  const bottom = CLOUD_TOP + CLOUD_H * 0.86;
  const busY = bottom + 90;

  return (
    <>
      {centers.map((x, i) => {
        // Xuất phát rải dưới đáy mây, đi xuống thanh ngang rồi tới thiết bị.
        const startX = width / 2 + (i - (centers.length - 1) / 2) * 70;
        return (
          <Connector
            key={i}
            points={[
              { x: startX, y: bottom },
              { x: startX, y: busY + Math.abs(i - (centers.length - 1) / 2) * 22 },
              { x, y: busY + Math.abs(i - (centers.length - 1) / 2) * 22 },
              { x, y: DEVICE_Y - 100 },
            ]}
            color={theme.backgrounds[scene.background].border}
            strokeWidth={4}
            progress={at(2.2 + i * 0.12, 0.8)}
            frame={frame}
            packets={{ count: 2, periodFrames: Math.round(2 * fps), color: theme.colors.primary, size: 13 }}
          />
        );
      })}
      {scene.devices.map((name, i) => (
        <SceneIcon
          key={i}
          name={name}
          cx={centers[i]!}
          cy={DEVICE_Y}
          boxW={200}
          boxH={170}
          progress={at(2.6 + i * 0.12, 0.9)}
          colors={iconPalette(theme, scene.background)}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: (width - CLOUD_W) / 2,
          top: CLOUD_TOP,
          lineHeight: 0,
          ...float(frame, fps, { intensity: 0.6, periodSec: 4 }),
        }}
      >
        <Cloud
          size={CLOUD_W}
          progress={cloud}
          colors={iconPalette(theme, scene.background)}
          fillParticles={{ seed: `${scene.id}-fill`, density: 7, progress: at(1.4, 1.2), minSize: 3, maxSize: 8 }}
        />
      </div>
      {swarmFade > 0 ? (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: swarmFade }}>
          {swarm.map((p, i) => {
            const s = particleAt(p, gather);
            const size = p.size * s.scale;
            const color = swarmColors[p.colorIndex]!;
            return p.shape === "circle" ? (
              <circle key={i} cx={s.x} cy={s.y} r={size / 2} fill={color} opacity={s.opacity} />
            ) : p.shape === "square" ? (
              <rect key={i} x={s.x - size / 2} y={s.y - size / 2} width={size} height={size} fill={color} opacity={s.opacity} />
            ) : (
              <polygon
                key={i}
                points={`${s.x},${s.y - size / 2} ${s.x + size / 2},${s.y + size / 2} ${s.x - size / 2},${s.y + size / 2}`}
                fill={color}
                opacity={s.opacity}
              />
            );
          })}
        </svg>
      ) : null}
    </>
  );
};
