import type { SceneOf, SceneType } from "../engine/schema/project";
import type { Theme } from "../engine/theme/types";

/** Props chung của mọi scene component. */
export type SceneProps<T extends SceneType> = {
  scene: SceneOf<T>;
  theme: Theme;
  /** Để đổi tham chiếu asset thành URL (projectAssetUrl). */
  projectId: string;
};
