// Self-checks for the puzzle logic: node tools/test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { generate as sudoku, countSolutions } from '../docs/js/games/sudoku.js';
import { generate as nono, clueOf, lineSolvable } from '../docs/js/games/nonogram.js';
import { solve } from '../docs/js/games/unblock.js';
import { parseFen, applyMove, sq } from '../docs/js/games/chess.js';
import { sequence } from '../docs/js/games/nback.js';

for (const [n, g] of [[4, 5], [6, 12], [9, 24]]) {
  const t = Date.now(), { puz, sol } = sudoku(n, g);
  assert.equal(countSolutions(puz, n), 1); assert.ok(puz.every((v, i) => !v || v === sol[i]));
  console.log(`sudoku ${n}x${n}: ${puz.filter(Boolean).length} givens, ${Date.now() - t}ms`);
}
assert.deepEqual(clueOf([1, 1, 0, 1, 0]), [2, 1]); assert.deepEqual(clueOf([0, 0]), [0]);
assert.equal(lineSolvable([[1], [1]], [[1], [1]]), false); // two diagonal solutions -> ambiguous
for (const s of [5, 10, 15]) { const t = Date.now(); const { sol, rows } = nono(s, .56); assert.deepEqual(sol.map(clueOf), rows); console.log(`nonogram ${s}: ${Date.now() - t}ms`); }

const bank = JSON.parse(fs.readFileSync(new URL('../docs/data/unblock.json', import.meta.url)));
bank.forEach((b, i) => { assert.ok(b.length, `unblock bucket ${i} empty`); for (const p of b.slice(0, 5)) assert.equal(solve(p.cars), p.opt); });
console.log('unblock bank:', bank.map(b => b.length).join(' '));

let b = parseFen('r3k2r/8/8/3pP3/8/8/8/R3K2R w KQkq d6 0 1').b;
applyMove(b, 'e5d6'); assert.equal(b[sq('d5')], ''); assert.equal(b[sq('d6')], 'P');       // en passant
applyMove(b, 'e1g1'); assert.equal(b[sq('f1')], 'R'); assert.equal(b[sq('h1')], '');        // castle short
applyMove(b, 'e8c8'); assert.equal(b[sq('d8')], 'r');                                       // castle long
b = parseFen('8/P7/8/8/8/8/8/k6K w - - 0 1').b; applyMove(b, 'a7a8q'); assert.equal(b[sq('a8')], 'Q');
const chess = JSON.parse(fs.readFileSync(new URL('../docs/data/chess.json', import.meta.url)));
let n = 0;
for (const ch of chess) for (const [fen, moves] of ch.puzzles) {
  const { b, turn } = parseFen(fen); let white = turn === 'w';
  for (const m of moves.split(' ')) { const p = b[sq(m)]; assert.ok(p && (p === p.toUpperCase()) === white, `bad move ${m} in ${fen}`); applyMove(b, m); white = !white; }
  n++;
}
console.log(`chess: ${n} puzzles replay cleanly`);
const seq = sequence(1000, 2, 9), rate = seq.filter((v, i) => i >= 2 && v === seq[i - 2]).length / 998;
assert.ok(rate > .22 && rate < .38, `n-back match rate ${rate}`);

// v2: every level of every game must produce a playable round.
const { default: sudokuGame } = await import('../docs/js/games/sudoku.js');
for (const l of sudokuGame.levels) { const t = Date.now(), { puz } = sudoku(l.n, l.givens); assert.equal(countSolutions(puz, l.n), 1); assert.ok(Date.now() - t < 3000, `${l.name} slow`); }
const { default: nonoGame } = await import('../docs/js/games/nonogram.js');
for (const l of nonoGame.levels) { const t = Date.now(); nono(l.size, l.d); assert.ok(Date.now() - t < 3000, `${l.name} slow: ${Date.now() - t}ms`); }
const { default: ubGame, puzzlesFor } = await import('../docs/js/games/unblock.js');
for (const l of ubGame.levels) assert.ok(puzzlesFor(bank, l).length >= 10, l.name);
const { default: chessGame } = await import('../docs/js/games/chess.js');
const chessData = JSON.parse(fs.readFileSync(new URL('../docs/data/chess.json', import.meta.url)));
for (const l of chessGame.levels) assert.ok(chessData[l.chapter].puzzles.length / 3 >= 5, l.name);
const { default: nbGame } = await import('../docs/js/games/nback.js');
const { default: swGame } = await import('../docs/js/games/switch.js');
const { migrateStars } = await import('../docs/js/util.js');
assert.deepEqual(migrateStars([3, 1], [2, 5]), [3, 3, 3, 1, 1, 1]);
assert.deepEqual(migrateStars([2, 0], [1, 3]), [2, 2]); // unpassed old level stays locked
console.log('levels:', [chessGame, sudokuGame, nonoGame, ubGame, swGame, nbGame].map(g => `${g.id} ${g.levels.length}`).join(', '));

// v3: seeded replays, mirrored unblock boards, rare-finds data.
const { seed, rand } = await import('../docs/js/util.js');
seed(42); const g1 = sudoku(9, 25).puz.join(); seed(42); const g2 = sudoku(9, 25).puz.join();
assert.equal(g1, g2, 'same seed must give the same sudoku');
seed(7); const r1 = rand(); seed(7); assert.equal(rand(), r1);
const { mirror } = await import('../docs/js/games/unblock.js');
for (const p of bank[3].slice(0, 5)) assert.equal(solve(mirror(p.cars)), p.opt, 'mirrored board keeps its optimum');
const { default: CATS } = await import('../docs/js/games/rare-data.js');
const { parse, find, norm } = await import('../docs/js/games/rare.js');
for (const c of CATS) {
  const items = parse(c), keys = items.flatMap(i => i.keys);
  assert.equal(new Set(keys).size, keys.length, `duplicate answer in ${c.q}: ${keys.filter((k, i) => keys.indexOf(k) !== i)}`);
  assert.ok(items.every(i => i.keys.every(Boolean)), `empty answer in ${c.q}`);
}
const el = parse(CATS.find(c => c.q === 'Chemical elements'));
assert.equal(el.length, 118, `elements: ${el.length}`);
assert.equal(find(el, 'Aluminum').show, 'Aluminium'); assert.equal(find(el, 'tungstem').show, 'Tungsten'); assert.equal(find(el, 'xyz'), null);
const pl = parse(CATS.find(c => c.q === 'Programming languages'));
assert.equal(find(pl, 'C++').show, 'C++'); assert.equal(find(pl, 'c#').show, 'C#'); assert.equal(find(pl, 'c').show, 'C');
assert.equal(norm("Côte d'Ivoire"), 'cotedivoire');
assert.equal(parse(CATS.find(c => c.q.startsWith('Indian'))).length, 36);
assert.equal(parse(CATS.find(c => c.q === 'Countries in Africa')).length, 54);
const { default: trailGame } = await import('../docs/js/games/trail.js');
const { default: digitsGame } = await import('../docs/js/games/digits.js');
assert.ok(digitsGame.levels.every(l => l.n % 2 === 0), 'digit counts must be even (shown in pairs)');
assert.ok(trailGame.levels.every(l => l.k <= 35));
console.log('rare categories:', CATS.length, '· trail', trailGame.levels.length, '· digits', digitsGame.levels.length);
console.log('all checks passed');

// Workout uses only quick games and still needs 3 distinct categories among them.
const quick = [sudokuGame, nonoGame, ubGame, chessGame, nbGame, swGame, trailGame, digitsGame].filter(g => !g.long);
assert.ok(sudokuGame.long && nonoGame.long); assert.ok(new Set(quick.map(g => g.category)).size >= 3);
console.log('workout pool:', quick.map(g => g.id).join(', '));

// Cat naps: every banked puzzle is solved by pure logic (which also proves it unique), in every rotation.
const { default: catsGame, countSolutions: catsCount, logicSolve, decode, encode, transform, puzzlesFor: catsFor } = await import('../docs/js/games/cats.js');
const catBank = JSON.parse(fs.readFileSync(new URL('../docs/data/cats.json', import.meta.url)));
for (const l of catsGame.levels) assert.ok(catsFor(catBank, l).length >= 15, `${l.name} bank too small`);
for (const [n, list] of Object.entries(catBank)) for (const [s] of list) {
  const reg = decode(s); assert.equal(reg.length, +n); assert.equal(encode(reg), s);
  assert.ok(logicSolve(reg).done, `cats ${n}: needs guessing`); assert.equal(catsCount(reg), 1);
}
const r0 = decode(catBank[8][0][0]);
for (let t = 0; t < 8; t++) assert.ok(logicSolve(transform(r0, t)).done, `rotation ${t} breaks logic`);
assert.equal(new Set([...Array(8)].map((_, t) => encode(transform(r0, t)))).size, 8);
assert.equal(catsCount([[0, 0, 0], [1, 1, 1], [2, 2, 2]]), 0); // 3x3: cats always touch
assert.equal(catsCount([[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 3]], 9), 2); // 4x4: exactly 2 layouts
assert.equal(logicSolve([[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 3]]).done, false); // two answers: logic must not "solve" it
console.log('cats bank:', Object.entries(catBank).map(([n, l]) => `${n}x${n} ${l.length}`).join(', '));

// Hints: following them, and nothing else, must solve the puzzle; wrong marks must be called out first.
const { hint: catHint, solutions } = await import('../docs/js/games/cats.js');
for (const [n, list] of Object.entries(catBank)) for (const [s] of [...list.slice(0, 4), ...list.slice(-4)]) {
  const reg = decode(s), sol = solutions(reg, 1)[0], st = reg.map(r => r.map(() => 0));
  for (let k = 0; st.flat().filter(v => v === 2).length < n; k++) {
    const x = catHint(reg, st); assert.ok(x && !x.wrong && k < 200, `cats ${n}: hint stuck`);
    if (x.place) { assert.equal(sol[x.place[0]], x.place[1]); st[x.place[0]][x.place[1]] = 2; }
    else for (const [r, c] of x.out) { assert.notEqual(sol[r], c); st[r][c] = 1; }
  }
}
const cr = decode(catBank[7][0][0]), cs = solutions(cr, 1)[0], cst = cr.map(r => r.map(() => 0)); cst[0][cs[0]] = 1;
assert.deepEqual(catHint(cr, cst).wrong, [0, cs[0]]);
const { hint: nonoHint } = await import('../docs/js/games/nonogram.js');
for (const l of nonoGame.levels) {
  const { sol, rows, cols } = nono(l.size, l.d), st = sol.map(r => r.map(() => 0));
  for (let x; (x = nonoHint(rows, cols, st, sol));) for (const [r, c] of x.cells) { assert.equal(x.v === 1, sol[r][c] === 1); st[r][c] = x.v; }
  assert.deepEqual(st.map(r => r.map(v => v === 1 ? 1 : 0)), sol);
}
const { hint: sudoHint } = await import('../docs/js/games/sudoku.js');
for (const l of sudokuGame.levels) {
  const { puz, sol } = sudoku(l.n, l.givens), v = puz.slice();
  for (let x; (x = sudoHint(v, sol, l.n));) { assert.equal(v[x.cell], 0); v[x.cell] = sol[x.cell]; }
  assert.deepEqual(v, sol);
}
const { route, hint: carHint } = await import('../docs/js/games/unblock.js');
for (const b of bank) { const p = b[b.length - 1], path = route(p.cars); path.slice(0, -1).forEach((s, k) => assert.equal(carHint(s).left, path.length - 1 - k)); }

// Coaches name the real cause.
const { coach: nbCoach } = await import('../docs/js/games/nback.js');
assert.match(nbCoach(3, { pos: [4, 1, 2, 5, 2] }, [{ s: 'pos', i: 4, ok: false }])[0], /^1 of your 1 wrong taps matched 2 or 4/);
const { coach: swCoach } = await import('../docs/js/games/switch.js');
assert.match(swCoach([{ ok: false, flip: true, rule: 'color' }, { ok: true, flip: false, rule: 'color' }])[0], /100% wrong on ⇄/);
assert.deepEqual(swCoach([{ ok: true }]), []);
const { coach: dgCoach, PEGS } = await import('../docs/js/games/digits.js');
assert.equal(PEGS.length, 100); assert.equal(PEGS[42], 'rain'); assert.equal(PEGS[99], 'pipe'); assert.equal(PEGS[50], 'lasso');
assert.match(dgCoach(['42', '97'], [4, 2, 7, 9])[0], /: 97 = book\.$/);
const { coach: trCoach } = await import('../docs/js/games/trail.js');
assert.match(trCoach(8, 0, [{ at: 3, other: true }])[0], /around 3/);
const { coach: rfCoach } = await import('../docs/js/games/rare.js');
assert.ok(rfCoach(el, new Set([el[0]])).length >= 2);
const { LOOK } = await import('../docs/js/games/chess.js');
assert.equal(LOOK.length, chessGame.levels.length / 3 + chessGame.dropped / 3);

// Offline: the service worker must cache every script.
const swText = fs.readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8');
for (const f of fs.readdirSync(new URL('../docs/js', import.meta.url), { recursive: true })) if (f.endsWith('.js')) assert.ok(swText.includes(`js/${f.replaceAll('\\', '/')}`), `${f} missing in sw.js`);
console.log('hints, coaching, offline list: ok');

// Marble: real rolling physics, and a bot that tilts at most 15 degrees can finish the test maze both ways.
const M = await import('../docs/js/games/marble-physics.js');
// # wall, X cracked wall, o hole, T TNT, F flag, * shield, S start, G goal, arrows: belts
const TEST = [
  '########################',
  '#S.#.....#.....<<<.F...#',
  '#..#.....#.....<<<.....#',
  '#..#.o#..#..#########v.#',
  '#..#..#..#..#########v.#',
  '#.....#.o#..X.....###vo#',
  '#.....#..#..X..*..###v.#',
  '#######..#.T###...###.v#',
  '#........#..###...###ov#',
  '#........#..###...###.v#',
  '#..#######..###..o###.v#',
  '#.........F.###o...o...#',
  '#...........###....o..G#',
  '########################',
];
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`), deg = Math.PI / 180;
assert.ok(TEST.every(r => r.length === TEST[0].length));
near(M.slope(M.down(0, 15), M.down(0, 0))[0], Math.sin(15 * deg)); near(M.slope(M.down(40, 0), M.down(40, 0))[1], 0);
near(M.slope(M.down(55, 0), M.down(40, 0))[1], Math.sin(15 * deg)); near(M.slope(M.down(25, 0), M.down(40, 0))[1], -Math.sin(15 * deg));
{ // 15 degrees for half a second on a frictionless open floor: v = 5/7 g sin(15) t
  const w = M.world(['#'.repeat(40), '#S' + '.'.repeat(37) + '#', '#'.repeat(40)]), c = { ...M.DEFAULTS, friction: 0 };
  for (let i = 0; i < 120; i++) M.step(w, [Math.sin(15 * deg), 0], 1 / 240, c);
  near(w.vx * c.board / 100 / M.VIEW, 5 / 7 * 9.81 * Math.sin(15 * deg) * .5, 1e-3);
}
let dice = 7; const seeded = () => (dice = dice * 16807 % 2147483647) / 2147483647;
function bot(points, flag, cfg = M.DEFAULTS, map = TEST, replan) {
  const w = M.world(map, flag, seeded); w.ghosts = []; w.jets = []; const log = [], max = Math.sin(15 * deg); let k = 0, stuck = 0;
  for (let i = 0; i < 240 * 400 && !w.done && !log.includes('respawn'); i++) {
    let [x, y, until] = points[k]; let ex = x + .5 - w.x, ey = y + .5 - w.y;
    if (until ? log.includes(until) : Math.hypot(ex, ey) < .3 && k < points.length - 1) { k++; continue; }
    const far = Math.max(1, Math.hypot(ex, ey) / 3); ex /= far; ey /= far; // no racing down long lanes
    stuck = Math.hypot(w.vx, w.vy) < .3 ? stuck + 1 / 240 : 0; // tilts more when it gets nowhere
    const lean = (w.fuses.length ? .3 : .12) + Math.min(.5, stuck * .4) + cfg.friction / 1000 / Math.max(.1, Math.hypot(ex, ey)), s = [ex * lean - w.vx * .08, ey * lean - w.vy * .08].map(v => v / (w.effect?.pull ?? 1)), // enough to overcome friction, and more with a lit fuse nearby
      n = Math.hypot(...s), q = n > max ? max / n : 1;
    M.step(w, [s[0] * q, s[1] * q], 1 / 240, cfg, e => { log.push(e); if ((e === 'drop' || e === 'portal') && replan) { points = replan(w); k = 0; } });
    const c = w.t[Math.floor(w.y)]?.[Math.floor(w.x)]; assert.ok(c && !'#XTB'.includes(c), `marble inside a wall at ${w.x},${w.y}`);
  }
  return { w, log };
}
const toFlag = [[1, 6], [4, 6], [4, 4], [4, 2], [5, 1], [7, 1], [7, 4], [7, 8], [2, 8], [1, 9], [1, 12], [9, 12], [10, 11]];
const long = bot([...toFlag, [10, 8], [10, 5], [11, 1], [14, 1], [19, 1], [21, 1], [21, 5], [22, 6], [22, 12]]);
assert.ok(long.w.done && !long.log.includes('fall') && !long.log.includes('shield'), 'long route: ' + long.log.filter(e => e !== 'hit'));
const short = bot([[10.4, 8], [11, 7, 'fuse'], [10, 12, 'boom'], [10, 7], [11, 6], [13, 6], [15, 6], [16, 9], [16, 12], [18, 12], [20, 12], [22, 12]], [10, 11]);
assert.ok(short.w.done && short.log.includes('shield') && !short.log.includes('fall'), 'TNT route: ' + short.log.filter(e => e !== 'hit'));
assert.deepEqual(M.world(TEST, [19, 1]).flag, [19, 1]); // resumes at a saved flag
{ const w = M.world(TEST, [10, 11]); w.x = 5.5; w.y = 3.5; const log = []; for (let i = 0; i < 200; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS, e => log.push(e)); assert.deepEqual(log, ['fall', 'respawn']); assert.equal(w.y, 11.5); }
// Wall outlines: closed loops, one per block plus one per courtyard, for any map.
const { outline } = await import('../docs/js/games/marble-art.js');
const boxes = (m) => outline((x, y) => m[y]?.[x] === '#', m[0].length, m.length, .2).map(l => l.length);
assert.deepEqual(boxes(['##', '##']), [4]); assert.deepEqual(boxes(['###', '#.#', '###']).sort(), [4, 4]); assert.deepEqual(boxes(['#.', '.#']), [4, 4]); assert.deepEqual(boxes(['##', '#.']), [6]);
console.log(`marble: long route ${long.w.time.toFixed(0)} s, TNT route ${short.w.time.toFixed(0)} s from the flag`);
// Springs throw back, dizzy reverses, heavy and light change the pull, a tornado drops you on safe floor far away.
{
  const go = (map, t, slope = [Math.sin(15 * deg), 0], cfg = M.DEFAULTS) => { const w = M.world(map, null, seeded), log = []; for (let i = 0; i < t * 240; i++) M.step(w, slope, 1 / 240, cfg, e => log.push(e)); return { w, log }; }, lane = s => ['#'.repeat(s.length), s, '#'.repeat(s.length)];
  assert.ok(go(lane('#....S..B#'), .72).log.includes('spring'));
  { const w = M.world(lane('#....S..B#')); let back = 0; for (let i = 0; i < 240; i++) M.step(w, [Math.sin(15 * deg), 0], 1 / 240, M.DEFAULTS, e => { if (e === 'spring') back = w.vx; }); near(back, -M.SPRING, 1e-9); }
  const run = c => go(lane('#S' + c + '.'.repeat(30) + '#'), 1).w, plain = run('.').vx;
  assert.ok(run('H').vx < plain * .7 && run('L').vx > plain * 1.2 && run('D').vx < 0, 'effects');
  const open = ['#'.repeat(30), '#S.%' + '.'.repeat(25) + '#', '#' + '.'.repeat(28) + '#', '#'.repeat(30)], { w, log } = go(open, 3, [Math.sin(6 * deg), 0]);
  assert.ok(log.includes('lift') && log.includes('drop') && w.x > 6, 'tornado: ' + log);
}
{ // Dying gives back the crate and the wall it broke, unless a flag was reached after the blast
  const map = ['############', '#S..T.X.F..#', '############'], blow = () => { const w = M.world(map); w.fuses.push({ x: 4, y: 1, left: .01 }); for (let i = 0; i < 10; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS); return w; };
  const a = blow(); assert.equal(a.t[1][6] + a.t[1][4], '..'); M.respawn(a); assert.equal(a.t[1].join(''), map[1]);
  const b = blow(); b.falling = 0; b.x = 8.5; M.step(b, [0, 0], 1 / 240, M.DEFAULTS); assert.deepEqual(b.flag, [8, 1]); M.respawn(b); assert.equal(b.t[1][6] + b.t[1][4], '..');
}
{ // A tornado is never a free ride: at least 40% of the way is left afterwards
  const { LEVELS } = await import('../docs/js/games/marble-levels.js');
  for (const { name, map } of LEVELS) { const w = M.world(map, null, seeded), all = w.far[w.start[1]][w.start[0]];
    for (const t of w.twisters) for (let i = 0; i < 40; i++) { Object.assign(w, { x: t.hx, y: t.hy, lift: M.LIFT }); M.step(w, [0, 0], 1 / 240, M.DEFAULTS); assert.ok(w.far[Math.floor(w.y)][Math.floor(w.x)] >= all * .4, name + ': dropped near the goal'); } }
}
{ // Ice keeps the speed and steers weakly; thin floor carries a rolling marble, drops a resting one, and freezes over again
  const roll = c => { const w = M.world(['#'.repeat(40), '#S' + c.repeat(37) + '#', '#'.repeat(40)]); w.x = 3.5; w.vx = 5; for (let i = 0; i < 240; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS); return w; };
  near(roll('i').vx, 5, 1e-9); assert.ok(roll('.').vx < 4);
  const map = ['##########', '#S..tt...#', '##########'], go = (vx, t, x = 3.5) => { const w = M.world(map), log = []; w.x = x; w.vx = vx; for (let i = 0; i < t * 240; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS, e => log.push(e)); return { w, log }; };
  assert.ok(!go(5, .8).log.includes('fall') && go(5, .8).log.includes('crack')); assert.ok(go(0, 1, 4.5).log.includes('fall'));
  const w = go(5, .8).w; assert.ok(w.thin[0].age > M.CRACK); for (let i = 0; i < 240 * 5; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS); assert.equal(w.thin[0].age, 0);
}
{ // Portals keep speed and don't bounce you back; a ghost wakes, catches a resting marble, sleeps on after a flag, and fears the star
  const p = M.world(['##########', '#S.1#1...#', '##########']), seen = []; for (let i = 0; i < 240 * 1.5; i++) M.step(p, [Math.sin(8 * deg), 0], 1 / 240, M.DEFAULTS, e => seen.push(e));
  assert.equal(seen.filter(e => e === 'portal').length, 1); assert.ok(p.x > 6);
  const map = ['############', '#S...Z..F..#', '############'], go = (t, set) => { const w = M.world(map), log = []; set?.(w); for (let i = 0; i < t * 240; i++) M.step(w, [0, 0], 1 / 240, M.DEFAULTS, e => log.push(e)); return { w, log }; };
  assert.deepEqual(go(3).log.slice(0, 3), ['ghost', 'fall', 'caught']); assert.ok(!go(3, w => { w.shield = 9; }).log.includes('fall'));
  assert.ok(!go(4, w => { w.x = 8.5; }).log.includes('fall'), 'ghost after a flag');
}
{ // Lava burns but its rim is safe, the star crosses it; a jet warns first and leaves time to pass; smoke only hides
  const map = ['##########', '#S.~~V...#', '##########'], go = (x, t, set) => { const w = M.world(map), log = []; w.x = x; set?.(w); let soon = false; for (let i = 0; i < t * 240; i++) { M.step(w, [0, 0], 1 / 240, M.DEFAULTS, e => log.push(e)); soon ||= w.jets[0].soon; if (log.length) break; } return { w, log, soon }; };
  assert.deepEqual(go(4, .1).log, ['fall', 'burn']); assert.deepEqual(go(3.1, 1).log, []); assert.deepEqual(go(4, 1, w => { w.shield = 9; }).log, []);
  const j = go(6.5 - 1, 5, w => { w.jets[0].off = 0; }); assert.deepEqual(j.log, ['fall', 'burn']); assert.ok(j.soon && j.w.time > 2.7, 'jet warns');
  const f = go(8, 1).w; f.effect = null; f.t[1][8] = 'C'; f.x = 8.5; M.step(f, [0, 0], 1 / 240, M.DEFAULTS); assert.equal(f.effect.name, 'smoke');
}
{ // Gates: hold the marble while shut, let it through when open, never close on it
  const map = ['#########', '#S..M...#', '#...M...#', '#########'], w = M.world(map); let held = 0;
  assert.equal(w.gates.length, 1); w.gates[0].off = M.OPEN; // starts shut
  for (let i = 0; i < 240 * 5; i++) { M.step(w, [Math.sin(12 * deg), 0], 1 / 240, M.DEFAULTS); if (w.gates[0].shut) { held++; assert.ok(w.x <= 4 - M.R + 1e-6 || w.x >= 5 + M.R - 1e-6, 'marble in a shut gate at ' + w.x); } }
  assert.ok(held > 200 && w.x > 5, 'gate');
  const v = M.world(map); v.gates[0].off = M.OPEN - .01; v.x = 4.5; for (let i = 0; i < 240; i++) M.step(v, [0, 0], 1 / 240, M.DEFAULTS); assert.ok(!v.gates[0].shut && v.x === 4.5);
}
// Every level: closed, finishable without TNT from the start and from each flag, and the blast opens a shorter way.
const { LEVELS, WORLDS, PER } = await import('../docs/js/games/marble-levels.js');
const spots = (m, ch) => m.flatMap((r, y) => [...r].flatMap((c, x) => c === ch ? [[x, y]] : []));
function way(m, from, to, open = '') { // cheapest walk over tile centres, keeping away from holes where it can
  const at = (x, y) => m[y]?.[x] ?? '#', id = (x, y) => y * 100 + x, ok = c => !'#XToB~'.includes(c) || open.includes(c), cost = { [id(...from)]: 0 }, prev = {}, todo = [from], done = new Set();
  while (todo.length) {
    todo.sort((a, b) => cost[id(...b)] - cost[id(...a)]); const [x, y] = todo.pop(), i = id(x, y); if (done.has(i)) continue; done.add(i);
    if (x === to[0] && y === to[1]) { const p = [[x, y]]; while (prev[id(...p[0])]) p.unshift(prev[id(...p[0])]); return p; }
    const door = '123'.includes(at(x, y)) && spots(m, at(x, y)).find(([a, b]) => a !== x || b !== y);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], ...(door ? [[door[0] - x, door[1] - y]] : [])]) { const X = x + a, Y = y + b, j = id(X, Y); if (!ok(at(X, Y))) continue;
      const c = cost[i] + 1 + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([p, q]) => 'o~'.includes(at(X + p, Y + q))).length * .6 + ('DHC'.includes(at(X, Y)) ? 4 : at(X, Y) === 't' ? 1 : at(X, Y) === '@' || at(X, Y - 1) === '@' || at(X, Y) === '%' || at(X - 1, Y) === '%' ? 6 : 0); if (!(cost[j] <= c)) { cost[j] = c; prev[j] = [x, y]; todo.push([X, Y]); } }
  }
}
// Only the corners of a walk: straight stretches are rolled in one go.
const corners = p => p.filter((c, i) => c[2] || !p[i - 1] || !p[i + 1] || p[i + 1][2] || p[i + 1][0] - c[0] !== c[0] - p[i - 1][0] || p[i + 1][1] - c[1] !== c[1] - p[i - 1][1]);
assert.equal(LEVELS.length, WORLDS.length * PER);
const times = LEVELS.map(({ name, map }) => {
  const [S] = spots(map, 'S'), [G] = spots(map, 'G'), wide = map[0].length;
  assert.ok(S && G && map.every(r => r.length === wide && r[0] === '#' && r.at(-1) === '#') && /^#+$/.test(map[0] + map.at(-1)), name + ': not closed');
  for (const f of [S, ...spots(map, 'F')]) assert.ok(way(map, f, G), `${name}: stuck at ${f}`);
  const safe = way(map, S, G), again = w => corners(way(w.t.map(r => r.join('')), [Math.floor(w.x), Math.floor(w.y)], G)), run = bot(corners(safe), null, M.DEFAULTS, map, again);
  // Rooms are 2x2 tiles, 3 apart. As many openings as rooms, minus one, means a single right way; the rest is dead ends.
  let rooms = 0, links = 0, used = 0; const shut = c => '#BX'.includes(c);
  for (let y = 1; y < map.length; y += 3) for (let x = 1; x < wide; x += 3) { rooms++; links += !shut(map[y][x + 2]) + !shut(map[y + 2][x]); used += safe.some(([a, b]) => a >= x && a < x + 2 && b >= y && b < y + 2); }
  const pairs = ['1', '2', '3'].map(d => spots(map, d).length); assert.ok(pairs.every(n => n === 0 || n === 2), name + ': portals come in pairs');
  assert.equal(links + pairs.filter(Boolean).length, rooms - 1, name + ': more than one way'); assert.ok(used / rooms < .6, `${name}: too few dead ends`);
  assert.ok(run.w.done && !run.log.includes('fall'), `${name}: ${run.log.filter(e => e !== 'hit')}, now at ${run.w.x.toFixed(1)},${run.w.y.toFixed(1)}`);
  let quick = 0;
  if (spots(map, 'T').length) {
    const all = way(map, S, G, 'XT'); assert.ok(all.length < safe.length, name + ': the TNT saves nothing');
    // Touch the first crate, run back, then take the new way.
    const T = spots(map, 'T').sort((a, b) => (way(map, S, [a[0], a[1]], 'T')?.length ?? 999) - (way(map, S, [b[0], b[1]], 'T')?.length ?? 999))[0];
    const to = way(map, S, T, 'T').slice(0, -1), away = to.filter(([x, y]) => Math.hypot(x - T[0], y - T[1]) > 3.4).at(-1), i = to.lastIndexOf(away);
    const blown = map.map((r, y) => [...r].map((c, x) => 'XT'.includes(c) && Math.hypot(x - T[0], y - T[1]) <= M.BLAST ? '.' : c).join('')), back = to.slice(i, -1).reverse(); // no need to stop at the crate's own lane first
    const b = bot(corners([...to, [...T, 'fuse'], ...back, [...away, 'boom'], ...way(blown, away, G)]), null, M.DEFAULTS, map, again);
    assert.ok(b.w.done && b.log.includes('boom') && !b.log.includes('fall'), `${name} with TNT: ${b.log.filter(e => e !== 'hit')}, now at ${b.w.x},${b.w.y}`); quick = b.w.time;
  }
  return `${name} ${run.w.time.toFixed(0)} s${quick ? `, TNT ${quick.toFixed(0)} s` : ''}`;
});
console.log('levels: ' + times.join('; '));
