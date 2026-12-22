import { AbsoluteFill, useCurrentFrame } from "remotion";
import { progress } from "../engine/animation/primitives";
import { getTheme } from "../engine/theme/registry";
import { Building, Cloud, CrossMark, DataPacket, Database, Laptop, NetworkNode, Server, Smartphone, Wrench } from "../components/icons";
import { Callout, ProcessStep, StatisticCard } from "../components/infographic";
import { Circle, Connector, Line, RoundedRect } from "../components/shapes";

/** Xem thử hình cơ bản, icon tech, hạt, infographic (Phase 2, mảng B). */

const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <div style={{ position: "absolute", left: x, top: y }}>{children}</div>
);

const Label: React.FC<{ x: number; y: number; w: number; text: string; font: string; color: string }> = ({
  x,
  y,
  w,
  text,
  font,
  color,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      textAlign: "center",
      fontFamily: font,
      fontSize: 20,
      color,
    }}
  >
    {text}
  </div>
);

export const ShapesPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const theme = getTheme("tech-dark");
  const bg = theme.backgrounds.dark;
  const font = theme.fonts.body;

  const icons: Array<{ name: string; x: number; w: number; node: (p: number) => React.ReactNode }> = [
    { name: "Cloud", x: 70, w: 200, node: (p) => <Cloud size={200} progress={p} fillParticles={{ seed: 2, progress: p }} /> },
    { name: "Server (rack)", x: 330, w: 90, node: (p) => <Server size={90} progress={p} /> },
    { name: "Server (tower)", x: 480, w: 90, node: (p) => <Server size={90} variant="tower" signal progress={p} fillParticles={{ seed: 1, progress: p }} /> },
    { name: "Database", x: 630, w: 90, node: (p) => <Database size={90} progress={p} /> },
    { name: "Laptop", x: 770, w: 150, node: (p) => <Laptop size={150} progress={p} /> },
    { name: "Smartphone", x: 980, w: 70, node: (p) => <Smartphone size={70} progress={p} /> },
    { name: "NetworkNode", x: 1110, w: 100, node: (p) => <NetworkNode size={100} progress={p} /> },
    { name: "Building", x: 1270, w: 240, node: (p) => <Building size={240} progress={p} /> },
    { name: "DataPacket", x: 1580, w: 70, node: (p) => <DataPacket size={70} progress={p} trail /> },
    { name: "Circle / Rect", x: 1700, w: 120, node: (p) => (
      <div style={{ position: "relative", width: 120, height: 80 }}>
        <Circle cx={30} cy={40} r={26} stroke={theme.colors.primary} fill={theme.colors.primary} progress={p} />
        <RoundedRect x={64} y={14} width={52} height={52} radius={12} stroke={theme.colors.accent} fill={theme.colors.accent} progress={p} />
      </div>
    ) },
  ];

  const cloudP = progress(frame, 20, 50);
  const towerP = progress(frame, 40, 40);
  const rackP = progress(frame, 48, 40);
  const conn1 = progress(frame, 70, 30);
  const conn2 = progress(frame, 80, 30);
  const buildingP = progress(frame, 100, 50);
  const arrowP = progress(frame, 130, 25);
  const stepsP = [0, 1, 2].map((i) => progress(frame, 70 + i * 12, 30));
  const statP = [progress(frame, 110, 30), progress(frame, 122, 30)];
  const calloutP = progress(frame, 134, 30);

  return (
    <AbsoluteFill style={{ background: bg.css, fontFamily: font }}>
      {/* Hàng 1: lưới icon */}
      {icons.map((icon, i) => (
        <div key={icon.name}>
          <At x={icon.x} y={60}>
            <div style={{ height: 130, display: "flex", alignItems: "center" }}>
              {icon.node(progress(frame, i * 5, 40))}
            </div>
          </At>
          <Label x={icon.x - 20} y={205} w={icon.w + 40} text={icon.name} font={font} color={bg.mutedText} />
        </div>
      ))}
      <Line from={{ x: 70, y: 260 }} to={{ x: 1850, y: 260 }} color="rgba(230,234,240,0.2)" strokeWidth={2} progress={progress(frame, 0, 30)} />

      {/* Hàng 2: cụm Cloud + Server nối bằng Connector có hạt chạy */}
      <At x={110} y={380}>
        <Cloud size={420} progress={cloudP} fillParticles={{ seed: 3, progress: progress(frame, 20, 60) }} />
      </At>
      <At x={760} y={350}>
        <Server size={130} variant="tower" progress={towerP} fillParticles={{ seed: 5, progress: progress(frame, 40, 50) }} />
      </At>
      <At x={760} y={590}>
        <Server size={130} progress={rackP} />
      </At>
      <Connector
        points={[{ x: 540, y: 490 }, { x: 650, y: 490 }, { x: 650, y: 428 }, { x: 750, y: 428 }]}
        color={theme.colors.secondary}
        strokeWidth={3}
        progress={conn1}
        arrowHead
        frame={frame}
        packets={{ count: 3, periodFrames: 60, size: 14 }}
      />
      <Connector
        points={[{ x: 540, y: 530 }, { x: 650, y: 530 }, { x: 650, y: 665 }, { x: 750, y: 665 }]}
        color="#E6EAF0"
        strokeWidth={2}
        progress={conn2}
        arrowHead
        frame={frame}
        packets={{ count: 2, periodFrames: 75, size: 14, shape: "triangle" }}
      />

      {/* Hàng 3: skyline + mũi tên */}
      <At x={110} y={800}>
        <Building size={420} progress={buildingP} />
      </At>
      <Connector from={{ x: 265, y: 670 }} to={{ x: 265, y: 895 }} color={theme.colors.primary} progress={arrowP} arrowHead glow />

      {/* Dấu X, cờ lê, mây rỗng */}
      <At x={430} y={350}>
        <CrossMark size={70} progress={progress(frame, 120, 20)} />
      </At>
      <At x={360} y={700}>
        <Wrench size={300} progress={progress(frame, 110, 40)} />
      </At>
      <At x={880} y={300}>
        <Cloud size={150} outline progress={progress(frame, 100, 40)} />
      </At>

      {/* Infographic */}
      {[
        { t: "Tạo máy chủ", d: "Chọn cấu hình và khu vực chỉ trong vài cú nhấp chuột." },
        { t: "Kết nối dữ liệu", d: "Đồng bộ cơ sở dữ liệu hiện có lên đám mây an toàn." },
        { t: "Vận hành tự động", d: "Hệ thống tự mở rộng khi lượng truy cập tăng đột biến." },
      ].map((s, i) => (
        <At key={s.t} x={1080} y={285 + i * 180}>
          <ProcessStep index={i + 1} title={s.t} description={s.d} width={740} fontFamily={font} progress={stepsP[i]!} />
        </At>
      ))}
      <At x={600} y={830}>
        <StatisticCard value="99,9%" label="Thời gian hoạt động" width={350} fontFamily={font} progress={statP[0]!} />
      </At>
      <At x={980} y={830}>
        <StatisticCard value="2,4 triệu" label="Yêu cầu mỗi ngày" width={390} fontFamily={font} progress={statP[1]!} />
      </At>
      <At x={1400} y={830}>
        <Callout text="Triển khai trong vài phút, không cần đầu tư hạ tầng riêng." width={420} fontFamily={font} progress={calloutP} />
      </At>
    </AbsoluteFill>
  );
};
