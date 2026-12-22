import type { SceneType } from "../engine/schema/project";
import { ImageScene } from "./ImageScene";
import { InfographicScene } from "./InfographicScene";
import { OutroScene } from "./OutroScene";
import { ProcessScene } from "./ProcessScene";
import { TextScene } from "./TextScene";
import { TitleScene } from "./TitleScene";
import type { SceneProps } from "./types";

/**
 * Đăng ký scene: mỗi loại scene trong schema BẮT BUỘC có component ở đây
 * (thiếu sẽ báo lỗi biên dịch).
 */
export const sceneRegistry: { [T in SceneType]: React.FC<SceneProps<T>> } = {
  title: TitleScene,
  text: TextScene,
  process: ProcessScene,
  infographic: InfographicScene,
  image: ImageScene,
  outro: OutroScene,
};
