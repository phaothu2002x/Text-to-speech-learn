import { AbsoluteFill, Audio } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Fragment } from "react";
import { sceneRegistry } from "../scenes/registry";
import type { SceneProps } from "../scenes/types";
import { projectAssetUrl } from "./assets/assets";
import type { VideoProps } from "./load";
import { parseProject, type Scene } from "./schema/project";
import { getTheme, themeNames } from "./theme/registry";
import type { Theme } from "./theme/types";

const SceneView: React.FC<{ scene: Scene; theme: Theme; projectId: string }> = ({
  scene,
  theme,
  projectId,
}) => {
  // Registry được kiểm tra kiểu theo từng loại scene; ở đây loại đã được thu hẹp bởi scene.type.
  const Component = sceneRegistry[scene.type] as React.FC<SceneProps<typeof scene.type>>;
  return (
    <AbsoluteFill style={{ background: theme.backgrounds[scene.background].css }}>
      <Component scene={scene} theme={theme} />
      {scene.voice ? <Audio src={projectAssetUrl(projectId, scene.voice)} /> : null}
    </AbsoluteFill>
  );
};

/** Dựng video từ project: các cảnh nối tiếp, transition làm hai cảnh chồng lên nhau. */
export const VideoComposition: React.FC<VideoProps> = ({ project: rawProject, timeline }) => {
  if (!rawProject || !timeline) {
    throw new Error("Thiếu project/timeline: composition phải chạy qua calculateMetadata");
  }
  const project = parseProject(rawProject, themeNames());
  const theme = getTheme(project.theme);

  return (
    <AbsoluteFill>
      <TransitionSeries>
        {project.scenes.map((scene, i) => {
          const timing = timeline.scenes[i]!;
          return (
            <Fragment key={scene.id}>
              <TransitionSeries.Sequence durationInFrames={timing.duration} name={scene.id}>
                <SceneView scene={scene} theme={theme} projectId={project.id} />
              </TransitionSeries.Sequence>
              {scene.transition ? (
                <TransitionSeries.Transition
                  presentation={fade()}
                  timing={linearTiming({ durationInFrames: scene.transition.duration })}
                />
              ) : null}
            </Fragment>
          );
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
