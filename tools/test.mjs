// Self-checks for the puzzle logic: node tools/test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { generate as sudoku, countSolutions } from '../app/js/games/sudoku.js';
import { generate as nono, clueOf, lineSolvable } from '../app/js/games/nonogram.js';
import { solve } from '../app/js/games/unblock.js';
import { parseFen, applyMove, sq } from '../app/js/games/chess.js';
import { sequence } from '../app/js/games/nback.js';

for (const [n, g] of [[4, 5], [6, 12], [9, 24]]) {
  const t = Date.now(), { puz, sol } = sudoku(n, g);
  assert.equal(countSolutions(puz, n), 1); assert.ok(puz.every((v, i) => !v || v === sol[i]));
  console.log(`sudoku ${n}x${n}: ${puz.filter(Boolean).length} givens, ${Date.now() - t}ms`);
}
assert.deepEqual(clueOf([1, 1, 0, 1, 0]), [2, 1]); assert.deepEqual(clueOf([0, 0]), [0]);
assert.equal(lineSolvable([[1], [1]], [[1], [1]]), false); // two diagonal solutions -> ambiguous
for (const s of [5, 10, 15]) { const t = Date.now(); const { sol, rows } = nono(s, .56); assert.deepEqual(sol.map(clueOf), rows); console.log(`nonogram ${s}: ${Date.now() - t}ms`); }

const bank = JSON.parse(fs.readFileSync(new URL('../app/data/unblock.json', import.meta.url)));
bank.forEach((b, i) => { assert.ok(b.length, `unblock bucket ${i} empty`); for (const p of b.slice(0, 5)) assert.equal(solve(p.cars), p.opt); });
console.log('unblock bank:', bank.map(b => b.length).join(' '));

let b = parseFen('r3k2r/8/8/3pP3/8/8/8/R3K2R w KQkq d6 0 1').b;
applyMove(b, 'e5d6'); assert.equal(b[sq('d5')], ''); assert.equal(b[sq('d6')], 'P');       // en passant
applyMove(b, 'e1g1'); assert.equal(b[sq('f1')], 'R'); assert.equal(b[sq('h1')], '');        // castle short
applyMove(b, 'e8c8'); assert.equal(b[sq('d8')], 'r');                                       // castle long
b = parseFen('8/P7/8/8/8/8/8/k6K w - - 0 1').b; applyMove(b, 'a7a8q'); assert.equal(b[sq('a8')], 'Q');
const chess = JSON.parse(fs.readFileSync(new URL('../app/data/chess.json', import.meta.url)));
let n = 0;
for (const ch of chess) for (const [fen, moves] of ch.puzzles) {
  const { b, turn } = parseFen(fen); let white = turn === 'w';
  for (const m of moves.split(' ')) { const p = b[sq(m)]; assert.ok(p && (p === p.toUpperCase()) === white, `bad move ${m} in ${fen}`); applyMove(b, m); white = !white; }
  n++;
}
console.log(`chess: ${n} puzzles replay cleanly`);
const seq = sequence(1000, 2, 9), rate = seq.filter((v, i) => i >= 2 && v === seq[i - 2]).length / 998;
assert.ok(rate > .22 && rate < .38, `n-back match rate ${rate}`);
console.log('all checks passed');
