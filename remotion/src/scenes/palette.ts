import type { CardColors } from "../components/infographic";
import type { IconPalette } from "../components/icons";
import type { Theme } from "../engine/theme/types";

type Background = "dark" | "light";

/** Màu icon lấy từ theme theo biến thể nền. */
export const iconPalette = (theme: Theme, background: Background): IconPalette => ({
  line: theme.backgrounds[background].text,
  bg: theme.backgrounds[background].base,
  green: theme.colors.primary,
  orange: theme.colors.accent,
  blue: theme.colors.secondary,
});

export const cardColors = (theme: Theme, background: Background): CardColors => {
  const bg = theme.backgrounds[background];
  return {
    text: bg.text,
    muted: bg.mutedText,
    surface: bg.surface,
    border: bg.border,
    accent: theme.colors.accent,
  };
};
