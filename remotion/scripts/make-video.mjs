// Pipeline một lệnh: kịch bản → voice → nhạc nền → video.
// Cách dùng: npm run video -- <slug> [tên-giọng]
//   - Có tên giọng: tạo voice từ narration.json (cần backend đang chạy).
//   - Không có tên giọng: dùng voice đã có sẵn trong project.json.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [slug, voiceName] = process.argv.slice(2);
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  throw new Error("Cách dùng: npm run video -- <slug> [tên-giọng]");
}

const root = path.resolve(import.meta.dirname, "..");
const dir = path.resolve(root, "../data/projects", slug);
const projectFile = path.join(dir, "project.json");
if (!fs.existsSync(projectFile)) throw new Error(`Không thấy ${projectFile}`);

const run = (step, args) => {
  console.log(`\n=== ${step} ===`);
  execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });
};

if (voiceName) run("Tạo voice", ["scripts/make-voice.mjs", slug, voiceName]);

// Chỉ tự tổng hợp nhạc khi project trỏ tới file mặc định mà chưa có; không ghi đè nhạc của bạn.
const { music } = JSON.parse(fs.readFileSync(projectFile, "utf8"));
if (music?.src === "music/bed.wav" && !fs.existsSync(path.join(dir, music.src))) {
  run("Tạo nhạc nền", ["scripts/make-music.mjs", slug]);
}

const cli = path.join(root, "node_modules/@remotion/cli/remotion-cli.js");
run("Dựng video", [cli, "render", "Video", `out/${slug}.mp4`, `--props=${JSON.stringify({ projectId: slug })}`]);
console.log(`\nXong: ${path.join(root, "out", `${slug}.mp4`)}`);
