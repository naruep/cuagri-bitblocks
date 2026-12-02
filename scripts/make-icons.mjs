// Generates public/icon-192.png and icon-512.png (5x5 "LED" sprout motif) with no dependencies.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

const PATTERN = ['10001', '01010', '00100', '00100', '00100'];
const BG = [0x2e, 0x7d, 0x32];
const OFF = [0x1f, 0x5a, 0x24];
const ON = [0xff, 0xff, 0xff];

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cell = size * 0.12; // spacing of LED dots (keeps everything inside the maskable safe zone)
  const r = size * 0.05;
  const origin = size / 2 - cell * 2;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let col = BG;
      for (let j = 0; j < 5; j++) {
        for (let i = 0; i < 5; i++) {
          const d = Math.hypot(x - (origin + i * cell), y - (origin + j * cell));
          const a = Math.max(0, Math.min(1, r + 0.5 - d));
          if (a > 0) {
            const target = PATTERN[j][i] === '1' ? ON : OFF;
            col = col.map((c, k) => Math.round(c * (1 - a) + target[k] * a));
          }
        }
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const s of [192, 512]) writeFileSync(new URL(`../public/icon-${s}.png`, import.meta.url), png(s));
console.log('icons written');
