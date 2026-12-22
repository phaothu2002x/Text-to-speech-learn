import { AbsoluteFill } from "remotion";
import { CloudView } from "./CloudView";
import { SceneHeading } from "./SceneHeading";
import { ServersView } from "./ServersView";
import { StatsView } from "./StatsView";
import type { SceneProps } from "./types";

const views = { servers: ServersView, cloud: CloudView, stats: StatsView };

export const InfographicScene: React.FC<SceneProps<"infographic">> = (props) => {
  const View = views[props.scene.variant];
  return (
    <AbsoluteFill>
      <View {...props} />
      <SceneHeading text={props.scene.heading} theme={props.theme} background={props.scene.background} />
    </AbsoluteFill>
  );
};
