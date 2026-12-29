import { h, stopwatch, fmtTime, rnd, shuffle, pulse, hinter } from '../util.js';
import { fx } from '../fx.js';

// Puzzles come from data/cats.json, built offline by tools/build-cats.mjs (too slow to make on a phone).

// Rules: one cat per row, column and colored cushion, and no two cats touch, not even diagonally.
const touch = (r1, c1, r2, c2) => Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;

// Up to `cap` solutions, each as the cat's column per row. reg[r][c] is the cushion index of each cell.
export function solutions(reg, cap = 2) {
  const n = reg.length, colUsed = new Array(n).fill(false), regUsed = new Array(n).fill(false), p = [], out = [];
  (function row(r, prev) {
    if (r === n) { out.push(p.slice()); return; }
    for (let c = 0; c < n && out.length < cap; c++) {
      if (colUsed[c] || regUsed[reg[r][c]] || Math.abs(c - prev) <= 1) continue;
      colUsed[c] = regUsed[reg[r][c]] = true; p[r] = c;
      row(r + 1, c);
      colUsed[c] = regUsed[reg[r][c]] = false;
    }
  })(0, -9);
  return out;
}
export const countSolutions = (reg, cap) => solutions(reg, cap).length;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Would cushion k stay in one piece without cell (r0, c0)?
function connectedWithout(reg, k, r0, c0) {
  const n = reg.length, cells = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (reg[r][c] === k && (r !== r0 || c !== c0)) cells.push([r, c]);
  const seen = new Set([cells[0] + '']), todo = [cells[0]];
  while (todo.length) {
    const [r, c] = todo.pop();
    for (const [dr, dc] of DIRS) {
      const key = [r + dr, c + dc] + '';
      if (reg[r + dr]?.[c + dc] === k && (r + dr !== r0 || c + dc !== c0) && !seen.has(key)) { seen.add(key); todo.push([r + dr, c + dc]); }
    }
  }
  return seen.size === cells.length;
}

// One cat per row whose column never sits next to the previous row's.
function placeCats(n) {
  const p = [], used = new Array(n).fill(false);
  return (function go(r) {
    if (r === n) return true;
    for (const c of shuffle([...Array(n).keys()])) {
      if (used[c] || (r && Math.abs(c - p[r - 1]) <= 1)) continue;
      used[c] = true; p[r] = c;
      if (go(r + 1)) return true;
      used[c] = false;
    }
    return false;
  })(0) && p;
}

// Solves with human deductions only, never a guess. Returns { done, cand, hard } where cand[r][c] is
// still-possible. Every step only rules out impossible squares, so `done` also proves the answer is unique.
//  1. Single: a row, column or cushion with one possible square gets its cat.
//  2. Confinement: if k cushions fit entirely inside k rows (or columns), nothing else in those rows can hold a cat.
//  3. One-step test: a square is ruled out if a cat there would leave some row, column or cushion with no room.
// `hard` counts the deeper steps (confinement of 2+ cushions, one-step tests) and grades difficulty.
export function logicSolve(reg) {
  const n = reg.length, cand = reg.map(row => row.map(() => true)), cat = reg.map(row => row.map(() => false));
  const units = [];
  for (let i = 0; i < n; i++) units.push([...Array(n)].map((_, k) => [i, k]), [...Array(n)].map((_, k) => [k, i]));
  for (let k = 0; k < n; k++) units.push([]);
  reg.forEach((row, r) => row.forEach((k, c) => units[2 * n + k].push([r, c])));
  const HIT = reg.map((row, r) => row.map((k, c) => { // squares a cat at (r, c) rules out
    const out = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
      if ((y !== r || x !== c) && (y === r || x === c || reg[y][x] === k || touch(y, x, r, c))) out.push([y, x]);
    return out;
  }));
  const hit = (r, c) => HIT[r][c];
  const open = u => u.filter(([r, c]) => cand[r][c] && !cat[r][c]);
  const solved = u => u.some(([r, c]) => cat[r][c]);
  let placed = 0, hard = 0;
  for (let changed = true; changed && placed < n;) {
    changed = false;
    for (const u of units) {
      if (solved(u)) continue;
      const o = open(u);
      if (o.length === 1) { const [r, c] = o[0]; cat[r][c] = true; placed++; for (const [y, x] of hit(r, c)) cand[y][x] = false; changed = true; }
    }
    if (changed) continue;
    for (const axis of [0, 1]) { // 0: rows, 1: columns
      const masks = [];
      for (let k = 0; k < n; k++) { let m = 0; for (const p of open(units[2 * n + k])) m |= 1 << p[axis]; if (m) masks.push([k, m]); }
      for (let S = 1; S < (1 << n) - 1; S++) {
        const inside = masks.filter(([, m]) => (m & ~S) === 0);
        if (inside.length !== popcount(S)) continue;
        const keep = new Set(inside.map(([k]) => k));
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
          if (cand[r][c] && !cat[r][c] && S >> (axis ? c : r) & 1 && !keep.has(reg[r][c])) { cand[r][c] = false; changed = true; if (inside.length > 1) hard++; }
      }
    }
    if (changed) continue;
    for (let r = 0; r < n && !changed; r++) for (let c = 0; c < n && !changed; c++) {
      if (!cand[r][c] || cat[r][c]) continue;
      const gone = new Set(hit(r, c).map(p => p + ''));
      if (units.some(u => !solved(u) && !u.some(([y, x]) => y === r && x === c) && open(u).every(p => gone.has(p + '')))) { cand[r][c] = false; changed = true; hard++; }
    }
  }
  return { done: placed === n, cand, hard };
}
const popcount = m => { let k = 0; while (m) { m &= m - 1; k++; } return k; };

// The next deduction from the player's own board (st: 0 blank, 1 ruled out, 2 cat), with the reason.
// Returns { text, from, and one of: wrong (clear it), place (a cat), out (rule out) }. Same rules as logicSolve.
export function hint(reg, st) {
  const n = reg.length, sol = solutions(reg, 1)[0], all = reg.flatMap((row, r) => row.map((_, c) => [r, c]));
  const bad = all.find(([r, c]) => st[r][c] === 2 && sol[r] !== c) || all.find(([r, c]) => st[r][c] === 1 && sol[r] === c);
  if (bad) return { wrong: bad, from: [], text: st[bad[0]][bad[1]] === 2 ? "This cat can't stay here. Take it out before you build on it." : 'This square was ruled out too early. Clear it and look again.' };
  const clash = ([y, x], [r, c]) => y === r || x === c || reg[y][x] === reg[r][c] || touch(y, x, r, c);
  const cats = all.filter(([r, c]) => st[r][c] === 2), cand = all.filter(p => st[p[0]][p[1]] === 0 && !cats.some(q => clash(p, q)));
  const units = ks => ks.map(k => [[`row ${k + 1}`, p => p[0] === k], [`column ${k + 1}`, p => p[1] === k], ['this cushion', p => reg[p[0]][p[1]] === k]]).flat();
  const live = units([...Array(n).keys()]).filter(([, f]) => !cats.some(f)).map(([name, f]) => [name, cand.filter(f)]);
  for (const [name, o] of live) if (o.length === 1)
    return { place: o[0], from: [], text: `Only one square is left in ${name}. Rule out everything the placed cats touch and you'll see it. This is a cat.` };
  for (let size = 1; size < n; size++) for (const axis of [0, 1]) {
    const masks = [...Array(n).keys()].map(k => [k, cand.reduce((m, p) => reg[p[0]][p[1]] === k ? m | 1 << p[axis] : m, 0)]).filter(x => x[1]);
    for (let S = 1; S < 1 << n; S++) {
      if (popcount(S) !== size) continue;
      const inside = masks.filter(([, m]) => !(m & ~S)).map(x => x[0]); if (inside.length !== size) continue;
      const out = cand.filter(p => S >> p[axis] & 1 && !inside.includes(reg[p[0]][p[1]])); if (!out.length) continue;
      const lines = [...Array(n).keys()].filter(k => S >> k & 1).map(k => k + 1).join(' and ').replace(/ and (?=.* and )/g, ', '), word = axis ? 'column' : 'row';
      return { out, from: cand.filter(p => inside.includes(reg[p[0]][p[1]])), text: size === 1
        ? `The white squares are all this cushion has left, and they share ${word} ${lines}. So its cat uses up that ${word}: rule out the gold squares.`
        : `${size} cushions (white) only have room in ${word}s ${lines}. ${size} cats for ${size} ${word}s, so nobody else fits there: rule out the gold squares.` };
    }
  }
  for (const p of cand) {
    const hit = live.find(([, o]) => !o.some(q => q + '' === p + '') && o.every(q => clash(p, q)));
    if (hit) return { out: [p], from: hit[1], text: `Imagine a cat on the gold square. It would block every white square, and ${hit[0] === 'this cushion' ? 'that cushion' : hit[0]} would have no room left. So rule it out.` };
  }
  return null;
}

// Moves square (r, c) to a neighbouring cushion if its own stays connected and above 2 squares.
function nudge(reg, r, c) {
  const k = reg[r][c], to = DIRS.map(([dr, dc]) => reg[r + dr]?.[c + dc]).filter(j => j !== undefined && j !== k);
  if (!to.length || reg.flat().filter(j => j === k).length <= 2 || !connectedWithout(reg, k, r, c)) return false;
  reg[r][c] = to[rnd(to.length)];
  return true;
}

// Grow one cushion from each cat, then shuffle the borders so a cat doesn't mark its cushion's middle.
// While pure logic gets stuck, nudge a square it couldn't decide, keeping the nudge only if logic
// then decides at least as many squares as before (greedy climb toward a fully logical puzzle).
const progress = cand => cand.flat().filter(v => !v).length;
export function generate(n) {
  for (;;) {
    const cats = placeCats(n), reg = Array.from({ length: n }, () => new Array(n).fill(-1));
    const edge = [], isCat = (r, c) => cats[r] === c;
    const add = (r, c, k) => { reg[r][c] = k; for (const [dr, dc] of DIRS) edge.push([r + dr, c + dc, k]); };
    cats.forEach((c, r) => add(r, c, r));
    while (edge.length) {
      const [r, c, k] = edge.splice(rnd(edge.length), 1)[0];
      if (r >= 0 && c >= 0 && r < n && c < n && reg[r][c] < 0) add(r, c, k);
    }
    for (let i = 0; i < n * n * 3; i++) { const r = rnd(n), c = rnd(n); if (!isCat(r, c)) nudge(reg, r, c); }
    let { done, cand } = logicSolve(reg), best = progress(cand);
    for (let fix = 0; fix < n * n * 4 && !done; fix++) {
      let r, c, was;
      do { r = rnd(n); c = rnd(n); was = reg[r][c]; } while (isCat(r, c) || !nudge(reg, r, c));
      const res = logicSolve(reg), p = progress(res.cand);
      if (res.done || p >= best) ({ done, cand } = res), best = p;
      else reg[r][c] = was;
    }
    if (done) return { reg, cats };
  }
}

// Ten clearly different hues that stay readable on the night-sky background.
const CUSHIONS = ['#6D5BD0', '#3E7BD6', '#2E9C8A', '#5E9B35', '#C9A63A', '#C0702E', '#B8433F', '#C4508E', '#3FA6C4', '#8A8FA8']; // one per cushion, up to 10×10

// half: 0 = the easier half of the bank for that size, 1 = the harder half (most deep deductions).
const LEVELS = [
  { name: '7×7', desc: 'Seven cats, seven cushions', n: 7, half: 0, par: 90 },
  { name: '7×7 Tough', desc: 'Needs deeper deductions', n: 7, half: 1, par: 120 },
  { name: '8×8', desc: 'The classic size', n: 8, half: 0, par: 150 },
  { name: '8×8 Tough', desc: 'Needs deeper deductions', n: 8, half: 1, par: 190 },
  { name: '9×9', desc: 'More room to hide', n: 9, half: 0, par: 210 },
  { name: '9×9 Tough', desc: 'Needs deeper deductions', n: 9, half: 1, par: 260 },
  { name: '10×10', desc: 'Ten sleepy cats', n: 10, half: 0, par: 300 },
  { name: '10×10 Tough', desc: 'The whole litter', n: 10, half: 1, par: 360 },
];
export const puzzlesFor = (bank, { n, half }) => {
  const s = bank[n].slice().sort((a, b) => a[1] - b[1]), mid = s.length >> 1;
  return half ? s.slice(mid) : s.slice(0, mid);
};
export const decode = str => { const n = Math.sqrt(str.length); return [...Array(n)].map((_, r) => [...str.slice(r * n, r * n + n)].map(ch => parseInt(ch, 36))); };
export const encode = reg => reg.flat().map(k => k.toString(36)).join('');
// One of 8 rotations/mirrors: the rules don't care, so each stored puzzle gives 8 different-looking boards.
export const transform = (reg, t) => {
  const n = reg.length;
  return [...Array(n)].map((_, r) => [...Array(n)].map((_, c) => {
    let y = t & 1 ? n - 1 - r : r, x = t & 2 ? n - 1 - c : c;
    return t & 4 ? reg[x][y] : reg[y][x];
  }));
};
let bank;

const CAT = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 3.5 8.5 8h7L20 3.5V13a8 7.5 0 0 1-16 0z"/><circle cx="9" cy="12.5" r="1.3" fill="#1B1848"/><circle cx="15" cy="12.5" r="1.3" fill="#1B1848"/><path d="M10.8 15.3h2.4L12 16.6z" fill="#1B1848"/></svg>';

export default {
  id: 'cats', name: 'Cat naps', category: 'Logic', color: '#F59EC4',
  about: 'Every row, column and colored cushion holds exactly one sleeping cat, and no two cats may touch, not even at the corners. Tap once to rule a square out, twice for a cat. Drag to rule out many.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { n, par } = LEVELS[lvl], COLOR = this.color;
    // Draw every random choice now: the seeded RNG must not depend on when the fetch resolves.
    const pickN = rnd(1e9), t = rnd(8), colors = shuffle(CUSHIONS.slice());
    let reg, elapsed, cells, alive = true;
    const st = Array.from({ length: n }, () => new Array(n).fill(0)); // 0 blank, 1 ruled out, 2 cat
    const board = h('div', { class: 'cats', style: { gridTemplateColumns: `repeat(${n}, minmax(0,1fr))`, gridTemplateRows: `repeat(${n}, minmax(0,1fr))` } });
    (bank ??= fetch('data/cats.json').then(r => r.json())).then(b => {
      if (!alive) return;
      const list = puzzlesFor(b, LEVELS[lvl]);
      reg = transform(decode(list[pickN % list.length][0]), t);
      build(); draw(); elapsed = stopwatch(api);
    });
    const build = () => cells = reg.map((row, r) => row.map((k, c) => {
      const wall = (dr, dc) => reg[r + dr]?.[c + dc] !== undefined && reg[r + dr][c + dc] !== k ? '2px' : '';
      const el = h('div', { class: 'ct', 'data-rc': `${r},${c}`, style: {
        background: colors[k], borderTopWidth: wall(-1, 0), borderLeftWidth: wall(0, -1), borderBottomWidth: wall(1, 0), borderRightWidth: wall(0, 1) } });
      board.append(el); return el;
    }));

    let drag = false, done = false; // drag: sweeping crosses over blank squares
    const cellAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.ct')?.dataset.rc.split(',').map(Number);
    board.addEventListener('pointerdown', e => {
      const rc = cellAt(e); if (!rc || done || !cells) return;
      const [r, c] = rc;
      st[r][c] = (st[r][c] + 1) % 3; drag = st[r][c] === 1;
      draw(); fx(st[r][c] === 2 ? 'good' : 'tap');
      if (!drag) check();
    });
    const move = e => {
      if (!drag || done || !cells) return; const rc = cellAt(e); if (!rc) return;
      const [r, c] = rc;
      if (st[r][c] === 0) { st[r][c] = 1; draw(); }
    };
    const up = () => { drag = false; };
    addEventListener('pointermove', move); addEventListener('pointerup', up);

    function clashes() {
      const cats = []; st.forEach((row, r) => row.forEach((v, c) => v === 2 && cats.push([r, c])));
      const bad = new Set();
      for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) {
        const a = cats[i], b = cats[j];
        if (a[0] === b[0] || a[1] === b[1] || reg[a[0]][a[1]] === reg[b[0]][b[1]] || touch(...a, ...b)) bad.add(a + '').add(b + '');
      }
      return { cats, bad };
    }
    function draw() {
      const { cats, bad } = clashes();
      cells.forEach((row, r) => row.forEach((el, c) => {
        el.className = 'ct' + (st[r][c] === 1 ? ' x' : '') + (bad.has(r + ',' + c) ? ' bad' : '');
        el.innerHTML = st[r][c] === 2 ? CAT : '';
      }));
      prompt.textContent = bad.size ? 'Some cats break a rule' : `${cats.length} of ${n} cats placed`;
    }
    function check() {
      const { cats, bad } = clashes();
      if (cats.length !== n || bad.size) return;
      done = true;
      const secs = elapsed();
      pulse(cats.map(([r, c]) => cells[r][c]), COLOR, 60);
      api.timeout(() => api.finish({ stars: hints.cap(secs <= par ? 3 : secs <= par * 2 ? 2 : 1), lines: [['Time', fmtTime(secs)], ['3-star time', fmtTime(par)], ...hints.lines()],
        coach: ['Start with the smallest cushions, then any cushion that lies in a single row or column. It clears the rest of that line.', 'Look for a pair of cushions squeezed into the same two rows. Nobody else fits there.'] }), 700);
    }
    const prompt = h('div', { class: 'prompt' });
    const clear = h('button', { class: 'btn ghost', onclick: () => { if (done || !cells) return; st.forEach(row => row.fill(0)); draw(); } }, 'Clear board');
    const hints = hinter(() => {
      if (done || !cells) return;
      const r = hint(reg, st), at = p => cells[p[0]][p[1]];
      return r && { text: r.text, from: r.from.map(at), els: (r.out || [r.place || r.wrong]).map(at) };
    });
    stage.append(prompt, board, hints.box, h('div', { class: 'tools' }, hints.btn), clear);
    return () => { alive = false; removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  },
};
