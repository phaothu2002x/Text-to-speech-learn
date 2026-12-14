import { Button } from "@/components/ui/button"
import { useTheme, type Theme } from "@/hooks/use-theme"

const ORDER: Theme[] = ["light", "dark", "system"]
const ICON: Record<Theme, string> = { light: "☀️", dark: "🌙", system: "💻" }
const LABEL: Record<Theme, string> = { light: "Sáng", dark: "Tối", system: "Theo hệ thống" }

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setTheme(next)}
      title={`Giao diện: ${LABEL[theme]} (bấm để đổi sang ${LABEL[next]})`}
      aria-label={`Giao diện: ${LABEL[theme]}`}
    >
      {ICON[theme]} {LABEL[theme]}
    </Button>
  )
}
