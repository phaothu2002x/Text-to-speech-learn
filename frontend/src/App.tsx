import { useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import { ClonePanel } from "@/components/clone-panel";
import { KokoroPanel } from "@/components/kokoro-panel";
import { useAppConfig } from "@/hooks/use-app-config";
import type { ClonedVoice } from "@/lib/api";
import { useClonedVoices } from "@/hooks/use-cloned-voices";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const tabClass =
  "flex-1 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors data-active:bg-background data-active:text-foreground data-active:shadow-sm";

export default function App() {
  const { voices, reload } = useClonedVoices();
  const { config, error } = useAppConfig();
  const [tab, setTab] = useState("kokoro");
  // Giọng vừa tạo: tab "Giọng có sẵn" tự chọn đúng model và giọng này
  const [newVoice, setNewVoice] = useState<ClonedVoice | null>(null);

  async function onVoiceSaved(voice: ClonedVoice) {
    await reload();
    setNewVoice(voice);
    setTab("kokoro");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center p-4">
      <Card className="w-full">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1.5">
            <CardTitle className="text-2xl">🎙️ Text to Speech</CardTitle>
            <CardDescription>Chuyển văn bản thành giọng nói</CardDescription>
          </div>
          <ThemeToggle />
        </CardHeader>

        <CardContent>
          {!config ? (
            <p
              className={
                error
                  ? "text-sm text-destructive"
                  : "text-sm text-muted-foreground"
              }
            >
              {error
                ? `Không tải được cấu hình từ backend: ${error}`
                : "Đang tải cấu hình..."}
            </p>
          ) : (
            <Tabs.Root
              value={tab}
              onValueChange={(v) => setTab(String(v))}
              className="space-y-5"
            >
              <Tabs.List className="flex gap-1 rounded-lg bg-muted p-1">
                <Tabs.Tab value="kokoro" className={tabClass}>
                  Giọng có sẵn
                </Tabs.Tab>
                <Tabs.Tab value="clone" className={tabClass}>
                  Clone giọng
                </Tabs.Tab>
              </Tabs.List>
              {/* keepMounted: chuyển tab không làm mất nội dung đang nhập hay audio đã tạo */}
              <Tabs.Panel value="kokoro" keepMounted>
                <KokoroPanel
                  config={config.tts}
                  cloneMaxChars={config.clone.max_text_chars}
                  clonedVoices={voices}
                  onVoicesChanged={reload}
                  newVoice={newVoice}
                />
              </Tabs.Panel>
              <Tabs.Panel value="clone" keepMounted>
                <ClonePanel config={config.clone} onVoiceSaved={onVoiceSaved} />
              </Tabs.Panel>
            </Tabs.Root>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
