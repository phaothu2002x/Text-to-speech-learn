// Tổng hợp một đoạn nhạc nền êm (hợp âm pad + nhịp arpeggio), tự tạo nên không vướng bản quyền.
// Cách dùng: node scripts/make-music.mjs <slug>  →  data/projects/<slug>/music/bed.wav
import fs from "node:fs";
import path from "node:path";

const slug = process.argv[2] ?? "demo";
const RATE = 22050;
const BAR = 4; // giây mỗi hợp âm
const CHORDS = [
  [220, 261.63, 329.63], // Am
  [174.61, 220, 261.63], // F
  [196, 261.63, 329.63], // C
  [196, 246.94, 293.66], // G
];
const total = RATE * BAR * CHORDS.length;
const out = Buffer.alloc(44 + total * 2);
const sine = (hz, t) => Math.sin(2 * Math.PI * hz * t);

for (let i = 0; i < total; i++) {
  const t = i / RATE;
  const chord = CHORDS[Math.floor(t / BAR)];
  const inBar = t % BAR;
  const env = Math.min(1, inBar / 0.6, (BAR - inBar) / 0.6); // tránh tiếng "cụp" khi đổi hợp âm
  const pad = chord.reduce((sum, hz) => sum + sine(hz, t) + 0.3 * sine(hz * 2.005, t), 0) / 4;
  const beat = inBar % 0.5;
  const note = chord[Math.floor(inBar / 0.5) % 3] * 2;
  const pluck = sine(note, t) * Math.exp(-beat * 9) * Math.min(1, beat / 0.008);
  out.writeInt16LE(Math.round((pad * 0.55 + pluck * 0.25) * env * 22000), 44 + i * 2);
}

out.write("RIFF", 0);
out.writeUInt32LE(36 + total * 2, 4);
out.write("WAVEfmt ", 8);
out.writeUInt32LE(16, 16);
out.writeUInt16LE(1, 20);
out.writeUInt16LE(1, 22);
out.writeUInt32LE(RATE, 24);
out.writeUInt32LE(RATE * 2, 28);
out.writeUInt16LE(2, 32);
out.writeUInt16LE(16, 34);
out.write("data", 36);
out.writeUInt32LE(total * 2, 40);

const file = path.resolve(import.meta.dirname, "../../data/projects", slug, "music/bed.wav");
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, out);
console.log(file);
