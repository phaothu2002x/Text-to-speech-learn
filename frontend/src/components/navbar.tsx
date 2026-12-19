import { ThemeToggle } from "@/components/theme-toggle";
import type { Route } from "@/hooks/use-hash-route";
import { cn } from "@/lib/utils";

export const NAV_ITEMS: { route: Route; label: string }[] = [
  { route: "home", label: "Trang chủ" },
  { route: "tts", label: "Text to Speech" },
  { route: "stt", label: "Audio to Text" },
  { route: "stories", label: "Ảnh minh họa" },
];

export function Navbar({ current }: { current: Route }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-2">
        <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
          <a href="#/" className="mr-3 text-base font-semibold">
            🎙️ Voice Studio
          </a>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.route}
              href={`#/${item.route === "home" ? "" : item.route}`}
              aria-current={current === item.route ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                current === item.route && "bg-muted text-foreground",
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
