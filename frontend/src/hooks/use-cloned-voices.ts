import { useCallback, useEffect, useState } from "react";
import { fetchClonedVoices, type ClonedVoice } from "@/lib/api";

/** Danh sách giọng clone đã lưu, dùng chung giữa tab Clone và tab Giọng có sẵn. */
export function useClonedVoices() {
  const [voices, setVoices] = useState<ClonedVoice[]>([]);

  const reload = useCallback(async (signal?: AbortSignal) => {
    try {
      setVoices(await fetchClonedVoices(signal));
    } catch {
      /* backend chưa sẵn sàng: giữ danh sách cũ */
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    reload(ctrl.signal);
    return () => ctrl.abort();
  }, [reload]);

  return { voices, reload };
}
