import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Dùng chung file .env ở thư mục gốc dự án với backend
  const env = loadEnv(mode, path.resolve(__dirname, ".."), "");
  const apiTarget =
    env.VITE_API_PROXY || `http://127.0.0.1:${env.PORT || 8000}`;

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") },
    },
    server: {
      // Gọi /api/* sang backend FastAPI khi chạy `npm run dev`
      proxy: { "/api": apiTarget },
    },
  };
});
