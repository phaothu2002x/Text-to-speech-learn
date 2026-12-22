import { AnimatedHeading } from "../components/typography";
import type { Theme } from "../engine/theme/types";

/** Tiêu đề ở đầu cảnh đồ họa; không vẽ gì nếu JSON không có. */
export const SceneHeading: React.FC<{ text?: string; theme: Theme; background: "dark" | "light" }> = ({
  text,
  theme,
  background,
}) =>
  text ? (
    <div style={{ position: "absolute", top: 80, left: 120, right: 120 }}>
      <AnimatedHeading text={text} theme={theme} background={background} fontSize={60} />
    </div>
  ) : null;
