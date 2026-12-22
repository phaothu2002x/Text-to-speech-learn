// Tạo voice cho các cảnh bằng giọng clone của backend, rồi ghi "voice" và "duration" vào project.json.
// Cách dùng: node scripts/make-voice.mjs <slug> <tên-giọng>
// Cần backend đang chạy và data/projects/<slug>/narration.json dạng { "<id cảnh>": "lời đọc" }.
import fs from "node:fs";
import path from "node:path";

const [slug, voiceName] = process.argv.slice(2);
if (!slug || !voiceName) throw new Error("Cách dùng: node scripts/make-voice.mjs <slug> <tên-giọng>");

const api = process.env.API_URL ?? "http://127.0.0.1:8000/api";
const dir = path.resolve(import.meta.dirname, "../../data/projects", slug);
const read = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const project = read("project.json");
const narration = read("narration.json");

const { voices } = await (await fetch(`${api}/clone/voices`)).json();
const voice = voices.find((v) => v.name === voiceName);
if (!voice) throw new Error(`Không có giọng "${voiceName}". Hiện có: ${voices.map((v) => v.name).join(", ")}`);

/** Độ dài (giây) của wav PCM: kích thước khối data / số byte mỗi giây. */
const wavSeconds = (buf) => {
  let byteRate = 0;
  for (let at = 12; at + 8 <= buf.length; at += 8 + buf.readUInt32LE(at + 4) + (buf.readUInt32LE(at + 4) % 2)) {
    const id = buf.toString("ascii", at, at + 4);
    if (id === "fmt ") byteRate = buf.readUInt32LE(at + 16);
    if (id === "data") return Math.min(buf.readUInt32LE(at + 4), buf.length - at - 8) / byteRate;
  }
  throw new Error("File wav không có khối data");
};

fs.mkdirSync(path.join(dir, "voice"), { recursive: true });
const fps = project.settings.fps;
for (const scene of project.scenes) {
  const text = narration[scene.id];
  if (!text) continue;
  const res = await fetch(`${api}/clone/voices/${voice.id}/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`Cảnh "${scene.id}": HTTP ${res.status} ${await res.text()}`);
  const wav = Buffer.from(await res.arrayBuffer());
  scene.voice = `voice/${scene.id}.wav`;
  fs.writeFileSync(path.join(dir, scene.voice), wav);
  const seconds = wavSeconds(wav);
  // Giữ thời lượng đã đặt nếu đủ dài; nếu không thì nới theo voice + 1 giây.
  scene.duration = Math.max(scene.duration ?? 0, Math.ceil(seconds * fps) + fps);
  console.log(scene.id, seconds.toFixed(2) + "s", "->", scene.duration, "frame");
}
fs.writeFileSync(path.join(dir, "project.json"), JSON.stringify(project, null, 2) + "\n");
