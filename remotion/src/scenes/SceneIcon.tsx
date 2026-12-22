import { Building, Cloud, Database, DataPacket, Laptop, NetworkNode, Server, Smartphone } from "../components/icons";
import type { IconProps } from "../components/icons";
import { BUILDING_VIEWBOX } from "../components/icons/Building";
import { CLOUD_VIEWBOX } from "../components/icons/Cloud";
import { DATABASE_VIEWBOX } from "../components/icons/Database";
import { LAPTOP_VIEWBOX, SMARTPHONE_VIEWBOX } from "../components/icons/Devices";
import { NETWORK_VIEWBOX, PACKET_VIEWBOX } from "../components/icons/Network";
import { SERVER_VIEWBOX } from "../components/icons/Server";
import type { iconNames } from "../engine/schema/project";

export type IconName = (typeof iconNames)[number];

const icons: Record<IconName, { Icon: React.FC<IconProps>; viewBox: [number, number] }> = {
  cloud: { Icon: Cloud, viewBox: CLOUD_VIEWBOX },
  server: { Icon: Server, viewBox: SERVER_VIEWBOX },
  database: { Icon: Database, viewBox: DATABASE_VIEWBOX },
  laptop: { Icon: Laptop, viewBox: LAPTOP_VIEWBOX },
  smartphone: { Icon: Smartphone, viewBox: SMARTPHONE_VIEWBOX },
  network: { Icon: NetworkNode, viewBox: NETWORK_VIEWBOX },
  building: { Icon: Building, viewBox: BUILDING_VIEWBOX },
  packet: { Icon: DataPacket, viewBox: PACKET_VIEWBOX },
};

/** Icon theo tên, co vừa khung `boxW × boxH`, tâm tại (cx, cy) của khung cha. */
export const SceneIcon: React.FC<
  Omit<IconProps, "size"> & { name: IconName; cx: number; cy: number; boxW: number; boxH: number }
> = ({ name, cx, cy, boxW, boxH, ...props }) => {
  const { Icon, viewBox } = icons[name];
  const ratio = viewBox[1] / viewBox[0];
  const width = Math.min(boxW, boxH / ratio);
  return (
    <div style={{ position: "absolute", left: cx - width / 2, top: cy - (width * ratio) / 2, lineHeight: 0 }}>
      <Icon {...props} size={width} />
    </div>
  );
};
