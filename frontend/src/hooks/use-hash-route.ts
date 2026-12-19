import { useEffect, useState } from "react";

export type Route = "home" | "tts" | "stt" | "stories";

const ROUTES: Route[] = ["home", "tts", "stt", "stories"];

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, "") as Route;
  return ROUTES.includes(h) ? h : "home";
}

/** Điều hướng theo #hash: không cần cấu hình thêm ở backend (reload trang vẫn đúng mục). */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(read);

  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
