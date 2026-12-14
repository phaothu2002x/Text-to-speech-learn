import { useCallback, useEffect, useState } from "react"

export type Theme = "light" | "dark" | "system"

const KEY = "theme"
const media = () => window.matchMedia("(prefers-color-scheme: dark)")

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && media().matches)
  document.documentElement.classList.toggle("dark", dark)
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(
    () => (localStorage.getItem(KEY) as Theme | null) ?? "system",
  )

  useEffect(() => {
    apply(theme)
    if (theme !== "system") return
    // Theo dõi khi hệ điều hành đổi sáng/tối
    const m = media()
    const onChange = () => apply("system")
    m.addEventListener("change", onChange)
    return () => m.removeEventListener("change", onChange)
  }, [theme])

  const setTheme = useCallback((t: Theme) => {
    localStorage.setItem(KEY, t)
    setThemeState(t)
  }, [])

  return { theme, setTheme }
}
