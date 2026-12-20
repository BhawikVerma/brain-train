// Generates docs/data/cats.json: Cat naps puzzles that pure logic solves, PER per size, each as
// [cushion string, hard] where hard counts deep deduction steps (the game splits by it into two levels).
// Run: node tools/build-cats.mjs   (takes a few minutes; 10×10 is the slow one)
import fs from 'node:fs';
import { generate, logicSolve, encode } from '../docs/js/games/cats.js';
const PER = 40, out = {};
for (const n of [7, 8, 9, 10]) {
  const t0 = Date.now(), seen = new Set(); out[n] = [];
  while (out[n].length < PER) {
    const { reg } = generate(n), s = encode(reg);
    if (seen.has(s)) continue;
    seen.add(s); out[n].push([s, logicSolve(reg).hard]);
  }
  const hs = out[n].map(p => p[1]).sort((a, b) => a - b);
  console.log(`${n}x${n}: ${PER} in ${((Date.now() - t0) / 1000).toFixed(0)}s, hard steps ${hs[0]}..${hs.at(-1)} (median ${hs[PER >> 1]})`);
}
fs.writeFileSync(new URL('../docs/data/cats.json', import.meta.url), JSON.stringify(out));
