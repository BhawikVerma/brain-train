// Builds docs/data/chess.json from a (partial) Lichess puzzle CSV .zst (CC0). Usage: node tools/build-chess.mjs <file.zst>
import fs from 'node:fs'; import zlib from 'node:zlib';
const CHAPTERS = [
  ['Mate in 1', t => t.has('mateIn1'), 400, 1300],
  ['Free material', t => t.has('hangingPiece'), 400, 1300],
  ['Forks', t => t.has('fork'), 600, 1500],
  ['Pins', t => t.has('pin'), 700, 1600],
  ['Skewers', t => t.has('skewer'), 800, 1700],
  ['Mate in 2', t => t.has('mateIn2'), 800, 1700],
  ['Discovered attacks', t => t.has('discoveredAttack'), 1000, 1800],
  ['Back-rank mates', t => t.has('backRankMate'), 900, 1900],
  ['Deflection', t => t.has('deflection') || t.has('attraction'), 1300, 2000],
  ['Sacrifices', t => t.has('sacrifice'), 1500, 2100],
  ['Mate in 3', t => t.has('mateIn3'), 1300, 2200],
  ['Master tactics', () => true, 2000, 2500],
];
const PER = 60;
let raw = ''; const d = zlib.createZstdDecompress();
d.on('data', c => raw += c); d.on('error', () => build()); d.on('end', build);
fs.createReadStream(process.argv[2]).pipe(d);
let built = false;
function build() {
  if (built) return; built = true;
  const rows = raw.split('\n').slice(1, -1).map(l => l.split(',')).filter(r => r.length >= 8)
    .filter(r => +r[4] < 90 && +r[5] >= 85 && +r[6] >= 500);
  const used = new Set();
  const out = CHAPTERS.map(([name, f, lo, hi]) => {
    const pool = rows.filter(r => !used.has(r[0]) && +r[3] >= lo && +r[3] <= hi && f(new Set(r[7].split(' '))))
      .sort((a, b) => a[3] - b[3]);
    const pick = [];
    for (let i = 0; i < PER && pool.length; i++) pick.push(pool[Math.floor(i * pool.length / PER)]);
    pick.forEach(r => used.add(r[0]));
    console.log(name, pool.length, '->', pick.length);
    return { name, puzzles: pick.map(r => [r[1], r[2], +r[3]]) };
  });
  fs.writeFileSync(new URL('../docs/data/chess.json', import.meta.url), JSON.stringify(out));
}
