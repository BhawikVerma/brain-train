// Writes docs/icon-192.png and docs/icon-512.png (3x3 tile motif) with a tiny PNG encoder.
import fs from 'node:fs'; import zlib from 'node:zlib';
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const BG = hex('#15133B'), TILE = hex('#2E2A72'), ACC = { 0: hex('#FF5DA2'), 4: hex('#FFD25E'), 8: hex('#38C6F4') };
function png(S) {
  const raw = Buffer.alloc(S * (S * 4 + 1));
  const g0 = S * .25, cell = S * .5 / 3, gap = cell * .14, rad = cell * .22;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let col = BG;
    const gx = (x - g0) / cell, gy = (y - g0) / cell;
    if (gx >= 0 && gy >= 0 && gx < 3 && gy < 3) {
      const cx = Math.floor(gx), cy = Math.floor(gy);
      const lx = (gx - cx) * cell, ly = (gy - cy) * cell, lo = gap / 2, hi = cell - gap / 2;
      const dx = Math.max(lo + rad - lx, 0, lx - (hi - rad)), dy = Math.max(lo + rad - ly, 0, ly - (hi - rad));
      if (lx > lo && lx < hi && ly > lo && ly < hi && dx * dx + dy * dy <= rad * rad) col = ACC[cy * 3 + cx] || TILE;
    }
    raw.set([...col, 255], y * (S * 4 + 1) + 1 + x * 4);
  }
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S); ihdr.writeUInt32BE(S, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [192, 512]) fs.writeFileSync(new URL(`../docs/icon-${s}.png`, import.meta.url), png(s));
