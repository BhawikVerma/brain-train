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
