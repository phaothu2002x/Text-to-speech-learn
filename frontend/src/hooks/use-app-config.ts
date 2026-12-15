import { useEffect, useState } from "react";
import { fetchConfig, type AppConfig } from "@/lib/api";

/** Giới hạn nhập liệu lấy từ backend (/api/config), nguồn duy nhất là file .env. */
export function useAppConfig() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchConfig(ctrl.signal)
      .then(setConfig)
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => ctrl.abort();
  }, []);

  return { config, error };
}
