import type { Route } from "@/hooks/use-hash-route";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES: {
  route: Route;
  icon: string;
  title: string;
  description: string;
  tags: string[];
}[] = [
  {
    route: "tts",
    icon: "🗣️",
    title: "Text to Speech",
    description:
      "Chuyển văn bản thành giọng nói bằng giọng có sẵn của Kokoro hoặc giọng bạn đã clone.",
    tags: ["Kokoro-82M", "Clone giọng", "Tiếng Việt & Anh"],
  },
  {
    route: "stt",
    icon: "📝",
    title: "Audio to Text",
    description:
      "Tải file âm thanh lên và nhận lại văn bản kèm mốc thời gian, tự nhận diện ngôn ngữ.",
    tags: ["faster-whisper", "Nhiều ngôn ngữ", "Tải .txt / .srt"],
  },
  {
    route: "stories",
    icon: "🖼️",
    title: "Ảnh minh họa truyện",
    description:
      "Xem các cảnh nền minh họa cho video truyện (không có nhân vật) cùng prompt tạo ảnh của từng cảnh.",
    tags: ["Ăn khế trả vàng", "9 cảnh", "Prompt tạo ảnh"],
  },
];

export function HomePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 p-4 pt-10">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold">🎙️ Voice Studio</h1>
        <p className="text-muted-foreground">
          Bộ công cụ giọng nói chạy trên máy của bạn. Chọn một tính năng để bắt
          đầu.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <a
            key={f.route}
            href={`#/${f.route}`}
            className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <CardHeader className="space-y-3">
                <div className="text-3xl">{f.icon}</div>
                <CardTitle className="text-xl">{f.title}</CardTitle>
                <CardDescription>{f.description}</CardDescription>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {f.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </CardHeader>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
