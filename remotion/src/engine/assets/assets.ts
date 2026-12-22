import { staticFile } from "remotion";

/**
 * Asset của một video nằm ở data/projects/<projectId>/ (publicDir của Remotion trỏ vào data/projects).
 * Mọi nơi trong engine phải dùng hàm này để đổi tham chiếu asset thành URL.
 */
export const projectAssetUrl = (projectId: string, ref: string): string =>
  staticFile(`${projectId}/${ref}`);

export const projectJsonUrl = (projectId: string): string => projectAssetUrl(projectId, "project.json");
