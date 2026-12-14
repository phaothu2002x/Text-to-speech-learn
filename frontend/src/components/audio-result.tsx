import { useEffect, useRef } from "react"

/** Trình phát và link tải cho audio vừa tạo. */
export function AudioResult({ url, filename }: { url: string; filename: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    // Tự phát, trừ khi người dùng đã chuyển sang tab khác trong lúc chờ
    if (audioRef.current?.offsetParent) audioRef.current.play().catch(() => {})
    // Giải phóng blob URL cũ khi có audio mới / khi unmount
    return () => URL.revokeObjectURL(url)
  }, [url])

  return (
    <div className="space-y-2">
      <audio ref={audioRef} src={url} controls className="w-full" />
      <a
        href={url}
        download={filename}
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        ⬇ Tải file WAV
      </a>
    </div>
  )
}
