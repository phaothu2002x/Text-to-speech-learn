import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { AbsoluteFill } from "remotion";
import type { Scene } from "../schema/project";
import { fromSide, zoomStyle } from "./math";

type NoProps = Record<string, unknown>;

/** Zoom: cảnh cũ phóng to dần, cảnh mới thu từ to về đúng cỡ và hiện đè lên (không lộ viền). */
const Zoom: React.FC<TransitionPresentationComponentProps<NoProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => (
  <AbsoluteFill style={zoomStyle(presentationDirection, presentationProgress)}>{children}</AbsoluteFill>
);

/** Ánh xạ `transition` trong JSON sang presentation của @remotion/transitions. */
export const presentationFor = (
  transition: NonNullable<Scene["transition"]>,
  width: number,
  height: number,
): TransitionPresentation<NoProps> => {
  switch (transition.type) {
    case "fade":
      return fade() as TransitionPresentation<NoProps>;
    case "slide":
      return slide({ direction: fromSide(transition.direction ?? "left") }) as TransitionPresentation<NoProps>;
    case "wipe":
      return wipe({ direction: fromSide(transition.direction ?? "left") }) as unknown as TransitionPresentation<NoProps>;
    case "zoom":
      return { component: Zoom, props: { width, height } };
  }
};
