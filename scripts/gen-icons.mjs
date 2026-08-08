// Generates maskable PWA icons (192 & 512) with no external deps.
// Draws an emerald square with three ascending white bars (a "runway to growth"
// motif), keeping content inside the maskable safe zone (center ~80%).
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function png(size) {
  const bg = [5, 150, 105]; // emerald-600
  const white = [255, 255, 255];
  const px = Buffer.alloc(size * size * 4);
  const set = (x, y, [r, g, b], a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
  };

  // Fill background.
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(x, y, bg);

  // Three ascending bars within the safe zone.
  const s = size;
  const barW = Math.round(s * 0.13);
  const gap = Math.round(s * 0.07);
  const baseY = Math.round(s * 0.72);
  const startX = Math.round(s * 0.26);
  const heights = [0.18, 0.30, 0.42].map((h) => Math.round(s * h));
  heights.forEach((h, idx) => {
    const x0 = startX + idx * (barW + gap);
    for (let y = baseY - h; y < baseY; y++) for (let x = x0; x < x0 + barW; x++) set(x, y, white);
  });
  // Ground line under the bars.
  for (let y = baseY; y < baseY + Math.round(s * 0.03); y++)
    for (let x = startX; x < startX + 3 * barW + 2 * gap; x++) set(x, y, white);

  // Encode raw scanlines (filter byte 0 per row).
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public/icons', { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(`public/icons/icon-${size}.png`, png(size));
  console.log(`wrote public/icons/icon-${size}.png`);
}
// Apple touch icon (180) reuses the 192 art at 180.
writeFileSync('public/icons/apple-touch-icon.png', png(180));
console.log('wrote public/icons/apple-touch-icon.png');
