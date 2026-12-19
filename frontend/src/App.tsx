import { HomePage } from "@/pages/home-page";
import { StoriesPage } from "@/pages/stories-page";
import { SttPage } from "@/pages/stt-page";
import { TtsPage } from "@/pages/tts-page";
import { Navbar } from "@/components/navbar";
import { useAppConfig } from "@/hooks/use-app-config";
import { useHashRoute } from "@/hooks/use-hash-route";

export default function App() {
  const route = useHashRoute();
  const { config, error } = useAppConfig();

  // Các trang luôn được mount, chỉ ẩn/hiện: chuyển trang không làm mất nội dung đang nhập hay audio đã tạo
  return (
    <div className="min-h-screen">
      <Navbar current={route} />
      <main>
        <div hidden={route !== "home"}>
          <HomePage />
        </div>
        <div hidden={route !== "tts"}>
          <TtsPage />
        </div>
        <div hidden={route !== "stories"}>
          <StoriesPage />
        </div>
        <div hidden={route !== "stt"}>
          {config ? (
            <SttPage config={config.stt} />
          ) : (
            <p
              className={`mx-auto max-w-2xl p-4 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}
            >
              {error
                ? `Không tải được cấu hình từ backend: ${error}`
                : "Đang tải cấu hình..."}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
