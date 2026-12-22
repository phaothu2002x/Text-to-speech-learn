import { Composition } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { MotionPreview } from "./preview/MotionPreview";
import { ShapesPreview } from "./preview/ShapesPreview";
import { VideoComposition } from "./engine/VideoComposition";
import { calculateVideoMetadata, type VideoProps } from "./engine/load";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Engine: đọc data/projects/<projectId>/project.json. Đổi video bằng cách đổi projectId. */}
      <Composition
        id="Video"
        component={VideoComposition}
        calculateMetadata={calculateVideoMetadata}
        // Giá trị placeholder; calculateMetadata ghi đè bằng cấu hình thật trong project.json.
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ projectId: "demo" } satisfies VideoProps}
      />
      {/* Xem thử thư viện trong Studio; không thuộc video nào */}
      <Composition id="PreviewMotion" component={MotionPreview} durationInFrames={180} fps={30} width={1920} height={1080} />
      <Composition id="PreviewShapes" component={ShapesPreview} durationInFrames={180} fps={30} width={1920} height={1080} />
      <Composition
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150} // 5 giây ở 30 fps
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ title: "Hello World" }}
      />
    </>
  );
};
