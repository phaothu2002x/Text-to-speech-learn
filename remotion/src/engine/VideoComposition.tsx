import { AbsoluteFill, Audio, useVideoConfig } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { Fragment } from "react";
import { sceneRegistry } from "../scenes/registry";
import type { SceneProps } from "../scenes/types";
import { musicVolume } from "./audio/music";
import { projectAssetUrl } from "./assets/assets";
import type { VideoProps } from "./load";
import { parseProject, type Scene } from "./schema/project";
import { getTheme, themeNames } from "./theme/registry";
import type { Theme } from "./theme/types";
import { presentationFor } from "./transitions/presentations";

const SceneView: React.FC<{ scene: Scene; theme: Theme; projectId: string }> = ({
  scene,
  theme,
  projectId,
}) => {
  // Registry được kiểm tra kiểu theo từng loại scene; ở đây loại đã được thu hẹp bởi scene.type.
  const Component = sceneRegistry[scene.type] as React.FC<SceneProps<typeof scene.type>>;
  return (
    <AbsoluteFill style={{ background: theme.backgrounds[scene.background].css }}>
      <Component scene={scene} theme={theme} projectId={projectId} />
      {scene.voice ? <Audio src={projectAssetUrl(projectId, scene.voice)} /> : null}
    </AbsoluteFill>
  );
};

/** Dựng video từ project: các cảnh nối tiếp, transition làm hai cảnh chồng lên nhau. */
export const VideoComposition: React.FC<VideoProps> = ({
  project: rawProject,
  timeline,
  voiceSpans = [],
}) => {
  const { width, height } = useVideoConfig();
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
                  presentation={presentationFor(scene.transition, width, height)}
                  timing={linearTiming({ durationInFrames: scene.transition.duration })}
                />
              ) : null}
            </Fragment>
          );
        })}
      </TransitionSeries>
      {project.music ? (
        <Audio
          loop
          src={projectAssetUrl(project.id, project.music.src)}
          // "extend": frame đưa vào volume là frame của video, không đếm lại mỗi vòng lặp.
          loopVolumeCurveBehavior="extend"
          volume={(f) => musicVolume(f, timeline.totalFrames, voiceSpans, project.music!)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
