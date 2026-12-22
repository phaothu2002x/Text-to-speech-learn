// Tạo file wav âm thử (fixture kiểm thử, KHÔNG phải voice thật): node scripts/make-test-tone.mjs <đường dẫn> <số giây>
import { writeFileSync } from "node:fs";

const [out, secondsArg = "2.4"] = process.argv.slice(2);
if (!out) throw new Error("Thiếu đường dẫn file wav đầu ra");
const sampleRate = 24000;
const samples = Math.round(Number(secondsArg) * sampleRate);
const buf = Buffer.alloc(44 + samples * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) {
  buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 3000), 44 + i * 2);
}
writeFileSync(out, buf);
