import type { CalculateMetadataFunction } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { projectAssetUrl, projectJsonUrl } from "./assets/assets";
import { parseProject, type VideoProject } from "./schema/project";
import { themeNames } from "./theme/registry";
import { computeTimeline, resolveSceneDuration, type Timeline } from "./timeline/timeline";

/**
 * Props của composition "Video".
 * - `projectId`: tên thư mục trong data/projects/. Engine tự đọc project.json trong đó.
 * - `project`: (tùy chọn) truyền thẳng dữ liệu thay vì đọc file.
 * - `timeline`: do calculateMetadata điền vào, không tự đặt.
 */
export type VideoProps = {
  projectId: string;
  project?: unknown;
  timeline?: Timeline;
};

const loadRawProject = async (projectId: string, signal: AbortSignal): Promise<unknown> => {
  const url = projectJsonUrl(projectId);
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Không đọc được data/projects/${projectId}/project.json (HTTP ${res.status})`);
  }
  return res.json();
};

const voiceSeconds = async (project: VideoProject, voice: string): Promise<number> => {
  try {
    return await getAudioDurationInSeconds(projectAssetUrl(project.id, voice));
  } catch (cause) {
    throw new Error(
      `Thiếu hoặc không đọc được file voice "${voice}" trong data/projects/${project.id}/`,
      { cause },
    );
  }
};

/** Đọc project, kiểm tra, đo voice rồi tính timeline → quyết định kích thước/thời lượng video. */
export const calculateVideoMetadata: CalculateMetadataFunction<VideoProps> = async ({
  props,
  abortSignal,
}) => {
  const raw = props.project ?? (await loadRawProject(props.projectId, abortSignal));
  const project = parseProject(raw, themeNames());
  if (project.id !== props.projectId) {
    throw new Error(
      `project.json có id "${project.id}" nhưng nằm trong thư mục "${props.projectId}"`,
    );
  }

  const { fps, width, height } = project.settings;
  const durations = await Promise.all(
    project.scenes.map(async (scene) => {
      const seconds = scene.voice ? await voiceSeconds(project, scene.voice) : undefined;
      return resolveSceneDuration(scene, seconds, fps);
    }),
  );

  const timeline = computeTimeline(
    project.scenes.map((scene, i) => ({
      id: scene.id,
      duration: durations[i]!,
      transition: scene.transition?.duration,
    })),
  );

  return {
    durationInFrames: timeline.totalFrames,
    fps,
    width,
    height,
    props: { ...props, project, timeline },
  };
};
