import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VideoPanel } from "@/components/video-panel";
import { ImagePreview, type PreviewItem } from "@/components/image-preview";
import { LoaderCircle, Maximize2 } from "lucide-react";
import {
  fetchImageStatus,
  fetchStories,
  generateSceneImage,
  type Story,
  type StoryScene,
} from "@/lib/api";

type JobStatus = "idle" | "queued" | "running" | "error";

interface Job {
  status: JobStatus;
  url?: string; // ảnh vừa tạo (ưu tiên hơn ảnh có sẵn)
  error?: string;
}

const keyOf = (slug: string, index: number) => `${slug}:${index}`;

function SceneCard({
  scene,
  job,
  onGenerate,
  onOpen,
}: {
  scene: StoryScene;
  job: Job;
  onGenerate: () => void;
  onOpen: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const imageUrl = job.url ?? scene.generated_url ?? scene.url;
  const busy = job.status === "queued" || job.status === "running";
  const created = Boolean(job.url ?? scene.generated_url);

  async function copy() {
    await navigator.clipboard.writeText(scene.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card className="group/card gap-0 overflow-hidden py-0 transition-shadow hover:shadow-lg">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Xem và chỉnh sửa cảnh ${scene.index}: ${scene.title}`}
        className="relative block w-full overflow-hidden bg-muted text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <img
          src={imageUrl}
          alt={`Cảnh ${scene.index}: ${scene.title}`}
          loading="lazy"
          className="aspect-video w-full object-cover transition-transform duration-300 group-hover/card:scale-[1.03]"
        />
        <div className="absolute top-2 left-2 flex gap-1.5">
          {scene.upscaled_url && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
              HD
            </span>
          )}
          {busy ? (
            <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white">
              {job.status === "running" ? "Đang tạo" : "Đang chờ"}
            </span>
          ) : (
            created && (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-medium text-white shadow">
                Đã tạo
              </span>
            )
          )}
        </div>
        <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/0 text-sm font-medium text-white opacity-0 transition-all group-hover/card:bg-black/45 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
          <Maximize2 className="size-4" />
          Xem / Chỉnh sửa
        </span>
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 text-sm font-medium text-white">
            <LoaderCircle className="size-4 animate-spin" />
            {job.status === "running" ? "Đang tạo..." : "Đang chờ trong hàng đợi"}
          </span>
        )}
      </button>
      <CardHeader className="px-4 pt-3 pb-1">
        <CardTitle className="text-sm leading-snug">
          <span className="mr-1.5 text-muted-foreground">#{scene.index}</span>
          {scene.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 px-4 pt-1 pb-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {scene.prompt}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onGenerate} disabled={busy}>
            {job.status === "running"
              ? "Đang tạo qua ComfyUI..."
              : job.status === "queued"
                ? "Đang chờ..."
                : "Tạo ảnh"}
          </Button>
          <Button variant="outline" size="sm" onClick={copy}>
            {copied ? "Đã chép" : "Chép prompt"}
          </Button>
        </div>
        {job.status === "error" && (
          <p className="text-xs text-destructive">{job.error}</p>
        )}
      </CardContent>
    </Card>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border">
          <div className="aspect-video animate-pulse bg-muted" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StoriesPage() {
  const [stories, setStories] = useState<Story[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [imageAvailable, setImageAvailable] = useState<boolean | null>(null);

  // Hàng đợi tạo ảnh: chạy lần lượt từng cảnh (ComfyUI chỉ xử lý một ảnh một lúc)
  const queue = useRef<{ slug: string; scene: StoryScene }[]>([]);
  const pumping = useRef(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchStories(ctrl.signal)
      .then(setStories)
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchImageStatus(ctrl.signal)
      .then(setImageAvailable)
      .catch(() => setImageAvailable(false));
    return () => ctrl.abort();
  }, []);

  const setJob = useCallback((key: string, job: Job) => {
    setJobs((prev) => ({ ...prev, [key]: { ...prev[key], ...job } }));
  }, []);

  const pump = useCallback(async () => {
    if (pumping.current) return;
    pumping.current = true;
    try {
      while (queue.current.length > 0) {
        const { slug, scene } = queue.current.shift()!;
        const key = keyOf(slug, scene.index);
        setJob(key, { status: "running" });
        try {
          const url = await generateSceneImage(slug, scene.index, scene.prompt);
          setJob(key, { status: "idle", url: `${url}?v=${Date.now()}` });
        } catch (e) {
          setJob(key, {
            status: "error",
            error: e instanceof Error ? e.message : "Tạo ảnh thất bại",
          });
          // Lỗi (thường là ComfyUI chưa bật): dừng hàng đợi thay vì báo lỗi lặp lại cho từng cảnh
          for (const rest of queue.current) {
            setJob(keyOf(rest.slug, rest.scene.index), { status: "idle" });
          }
          queue.current = [];
        }
      }
    } finally {
      pumping.current = false;
    }
  }, [setJob]);

  const enqueue = useCallback(
    (items: { slug: string; scene: StoryScene }[]) => {
      const queued = new Set(
        queue.current.map((q) => keyOf(q.slug, q.scene.index)),
      );
      for (const item of items) {
        const key = keyOf(item.slug, item.scene.index);
        if (queued.has(key)) continue;
        queue.current.push(item);
        setJob(key, { status: "queued", error: undefined });
      }
      void pump();
    },
    [pump, setJob],
  );

  function cancelQueue() {
    for (const q of queue.current) {
      setJob(keyOf(q.slug, q.scene.index), { status: "idle" });
    }
    queue.current = [];
  }

  const allScenes =
    stories?.flatMap((s) => s.scenes.map((scene) => ({ slug: s.slug, scene }))) ??
    [];
  const previewItems: PreviewItem[] =
    stories?.flatMap((st) =>
      st.scenes.map((scene) => ({ slug: st.slug, storyTitle: st.title, scene })),
    ) ?? [];
  const openPreview = (slug: string, index: number) => {
    const i = previewItems.findIndex(
      (p) => p.slug === slug && p.scene.index === index,
    );
    if (i >= 0) setPreviewIndex(i);
  };
  const closePreview = useCallback(() => setPreviewIndex(null), []);

  // Cập nhật cảnh sau khi sửa ảnh trong cửa sổ preview
  const patchScene = useCallback(
    (
      item: PreviewItem,
      patch: Partial<Pick<StoryScene, "generated_url" | "upscaled_url" | "can_undo">>,
    ) => {
      setStories((prev) =>
        prev
          ? prev.map((st) =>
              st.slug !== item.slug
                ? st
                : {
                    ...st,
                    scenes: st.scenes.map((sc) =>
                      sc.index === item.scene.index ? { ...sc, ...patch } : sc,
                    ),
                  },
            )
          : prev,
      );
      // job.url đang được ưu tiên hơn ảnh có sẵn nên phải đồng bộ
      if (patch.generated_url) {
        setJob(keyOf(item.slug, item.scene.index), { status: "idle", url: patch.generated_url });
      }
    },
    [setJob],
  );

  const pending = Object.values(jobs).filter(
    (j) => j.status === "queued" || j.status === "running",
  ).length;
  const queuedOnly = Object.values(jobs).some((j) => j.status === "queued");

  return (
    <div className="mx-auto max-w-6xl space-y-10 p-4 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3 pt-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">🖼️ Ảnh minh họa truyện</h1>
          <p className="text-sm text-muted-foreground">
            Ảnh nền (không nhân vật) lưu trong thư mục data/stories, mỗi truyện
            một thư mục. Ảnh tạo bằng ComfyUI lưu trong thư mục generated của
            từng truyện.
          </p>
        </div>
        <div className="flex gap-2">
          {queuedOnly && (
            <Button variant="outline" onClick={cancelQueue}>
              Hủy hàng đợi
            </Button>
          )}
          <Button
            onClick={() => enqueue(allScenes)}
            disabled={allScenes.length === 0 || pending > 0}
          >
            {pending > 0
              ? `Đang tạo... (còn ${pending}/${allScenes.length})`
              : `Tạo tất cả ảnh (${allScenes.length})`}
          </Button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive">
          Không tải được danh sách truyện: {error}
        </p>
      )}
      {!stories && !error && <SkeletonGrid />}
      {stories?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Chưa có truyện nào trong data/stories.
        </p>
      )}

      {stories?.map((story) => (
        <section key={story.slug} className="space-y-4">
          <div className="flex items-baseline gap-3 border-b pb-2">
            <h2 className="text-xl font-semibold tracking-tight">{story.title}</h2>
            <span className="text-xs text-muted-foreground">
              {story.scenes.length} cảnh · data/stories/{story.slug}
            </span>
          </div>
          <VideoPanel story={story} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {story.scenes.map((s) => (
              <SceneCard
                key={s.index}
                scene={s}
                job={jobs[keyOf(story.slug, s.index)] ?? { status: "idle" }}
                onGenerate={() => enqueue([{ slug: story.slug, scene: s }])}
                onOpen={() => openPreview(story.slug, s.index)}
              />
            ))}
          </div>
        </section>
      ))}
      {previewIndex !== null && previewItems[previewIndex] && (
        <ImagePreview
          items={previewItems}
          index={previewIndex}
          getJob={(it) => jobs[keyOf(it.slug, it.scene.index)] ?? { status: "idle" }}
          imageAvailable={imageAvailable}
          onClose={closePreview}
          onNavigate={setPreviewIndex}
          onGenerate={(it) => enqueue([{ slug: it.slug, scene: it.scene }])}
          onPatch={patchScene}
        />
      )}
    </div>
  );
}
