// Generates docs/data/unblock.json: for each difficulty bucket, puzzles with a known optimal move count.
// Method: random board -> explore its whole state graph -> BFS outward from solved states -> keep the farthest state.
import fs from 'node:fs';
import { neighbours, BUCKETS } from '../docs/js/games/unblock.js';
const N = 6, PER = 30, LIMIT_MS = 240_000;
const key = cars => cars.map(c => c[3] ? c[1] : c[0]).join('');
const rnd = n => Math.floor(Math.random() * n);

function randomBoard() {
  const cars = [[2, rnd(3), 2, 1]], occ = new Set([12 + cars[0][1], 13 + cars[0][1]]);
  const want = 7 + rnd(7);
  for (let tries = 0; cars.length < want && tries < 200; tries++) {
    const hz = rnd(2), l = Math.random() < .3 ? 3 : 2;
    const r = hz ? rnd(N) : rnd(N - l + 1), c = hz ? rnd(N - l + 1) : rnd(N);
    if (hz && r === 2) continue; // a horizontal car in the exit row could never clear it
    const cells = [...Array(l)].map((_, k) => (r + (hz ? 0 : k)) * N + c + (hz ? k : 0));
    if (cells.some(x => occ.has(x))) continue;
    cells.forEach(x => occ.add(x)); cars.push([r, c, l, hz]);
  }
  return cars;
}

function hardest(start) {
  const all = new Map([[key(start), start]]), adj = new Map(), q = [start];
  for (let i = 0; i < q.length; i++) {
    if (all.size > 60000) return null;
    const k = key(q[i]), ns = neighbours(q[i]); adj.set(k, ns.map(key));
    for (const t of ns) { const tk = key(t); if (!all.has(tk)) { all.set(tk, t); q.push(t); } }
  }
  const dist = new Map(); let front = [];
  for (const [k, s] of all) if (s[0][1] === N - 2) { dist.set(k, 0); front.push(k); }
  if (!front.length) return null;
  let d = 0;
  while (front.length) {
    const next = [];
    for (const k of front) for (const t of adj.get(k)) if (!dist.has(t)) { dist.set(t, d + 1); next.push(t); }
    if (!next.length) break; front = next; d++;
  }
  return { opt: d, cars: all.get(front[0]) };
}

// Mutation for hill-climbing: drop a random non-target car and/or add a random one.
function mutate(cars) {
  const next = cars.map(c => c.slice());
  if (next.length > 4 && Math.random() < .5) next.splice(1 + rnd(next.length - 1), 1);
  const occ = new Set(); next.forEach(([r, c, l, hz]) => { for (let k = 0; k < l; k++) occ.add((r + (hz ? 0 : k)) * N + c + (hz ? k : 0)); });
  for (let t = 0; t < 50; t++) {
    const hz = rnd(2), l = Math.random() < .3 ? 3 : 2, r = hz ? rnd(N) : rnd(N - l + 1), c = hz ? rnd(N - l + 1) : rnd(N);
    if (hz && r === 2) continue;
    const cells = [...Array(l)].map((_, k) => (r + (hz ? 0 : k)) * N + c + (hz ? k : 0));
    if (!cells.some(x => occ.has(x))) { next.push([r, c, l, hz]); break; }
  }
  return next;
}

const out = BUCKETS.map(() => []), seen = new Set(), t0 = Date.now();
const keep = p => {
  const b = BUCKETS.findIndex(([lo, hi]) => p.opt >= lo && p.opt <= hi), k = key(p.cars) + p.cars.length;
  if (b >= 0 && out[b].length < PER && !seen.has(k)) { seen.add(k); out[b].push(p); }
};
while (Date.now() - t0 < LIMIT_MS && out.some(b => b.length < PER)) {
  let cur = hardest(randomBoard()); if (!cur) continue;
  keep(cur);
  for (let step = 0, stale = 0; stale < 60 && Date.now() - t0 < LIMIT_MS; step++) {
    const p = hardest(mutate(cur.cars));
    if (!p) { stale++; continue; }
    keep(p);
    if (p.opt >= cur.opt) { stale = p.opt > cur.opt ? 0 : stale + 1; cur = p; } else stale++;
  }
}
console.log(out.map((b, i) => `${BUCKETS[i].join('-')}: ${b.length}`).join('\n'));
fs.writeFileSync(new URL('../docs/data/unblock.json', import.meta.url), JSON.stringify(out));
