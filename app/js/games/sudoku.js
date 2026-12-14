import { h, icon, shuffle, stopwatch, fmtTime } from '../util.js';

const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };

// Count solutions up to `limit` (0 = empty cell). Uses most-constrained-cell backtracking.
export function countSolutions(grid, n, limit = 2) {
  const [br, bc] = BOX[n], g = grid.slice();
  let count = 0;
  const cands = i => {
    const r = Math.floor(i / n), c = i % n, r0 = r - r % br, c0 = c - c % bc;
    let used = 0;
    for (let k = 0; k < n; k++) used |= 1 << g[r * n + k] | 1 << g[k * n + c];
    for (let y = r0; y < r0 + br; y++) for (let x = c0; x < c0 + bc; x++) used |= 1 << g[y * n + x];
    return ~used & ((1 << (n + 1)) - 2);
  };
  (function rec() {
    let best = -1, bestM = 0, bestCnt = 99;
    for (let i = 0; i < n * n; i++) if (!g[i]) {
      const m = cands(i), cnt = popcount(m);
      if (cnt < bestCnt) { best = i; bestM = m; bestCnt = cnt; if (!cnt) return; }
    }
    if (best < 0) { count++; return; }
    for (let d = 1; d <= n && count < limit; d++) if (bestM >> d & 1) { g[best] = d; rec(); }
    g[best] = 0;
  })();
  return count;
}
const popcount = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

export function generate(n, givens) {
  const [br, bc] = BOX[n], sol = new Array(n * n).fill(0);
  const ok = (i, d) => {
    const r = Math.floor(i / n), c = i % n, r0 = r - r % br, c0 = c - c % bc;
    for (let k = 0; k < n; k++) if (sol[r * n + k] === d || sol[k * n + c] === d) return false;
    for (let y = r0; y < r0 + br; y++) for (let x = c0; x < c0 + bc; x++) if (sol[y * n + x] === d) return false;
    return true;
  };
  (function fill(i) {
    if (i === n * n) return true;
    for (const d of shuffle([...Array(n)].map((_, k) => k + 1))) if (ok(i, d)) { sol[i] = d; if (fill(i + 1)) return true; }
    sol[i] = 0; return false;
  })(0);
  const puz = sol.slice();
  let left = n * n;
  for (const i of shuffle([...puz.keys()])) {
    if (left <= givens) break;
    const v = puz[i]; puz[i] = 0;
    if (countSolutions(puz, n) !== 1) puz[i] = v; else left--;
  }
  return { puz, sol };
}

const LEVELS = [
  { name: '4×4 Warm-up', desc: 'Fill rows, columns and boxes with 1–4', n: 4, givens: 8 },
  { name: '4×4', desc: 'Fewer clues', n: 4, givens: 6 },
  { name: '4×4 Sparse', desc: 'Almost empty', n: 4, givens: 5 },
  { name: '6×6 Starter', desc: 'Numbers 1–6, 2×3 boxes', n: 6, givens: 20 },
  { name: '6×6 Easy', desc: 'Scan each box for the gap', n: 6, givens: 17 },
  { name: '6×6', desc: 'Fewer clues', n: 6, givens: 14 },
  { name: '6×6 Hard', desc: 'Cross-check rows and columns', n: 6, givens: 12 },
  { name: '9×9 Starter', desc: 'The classic grid, lots of help', n: 9, givens: 45 },
  { name: '9×9 Easy', desc: 'Find the obvious singles', n: 9, givens: 40 },
  { name: '9×9 Steady', desc: 'Use notes to track options', n: 9, givens: 36 },
  { name: '9×9 Medium', desc: 'Notes start to matter', n: 9, givens: 32 },
  { name: '9×9 Tricky', desc: 'Look for hidden singles', n: 9, givens: 29 },
  { name: '9×9 Hard', desc: 'Look for pairs', n: 9, givens: 27 },
  { name: '9×9 Very hard', desc: 'Long chains of logic', n: 9, givens: 25 },
  { name: '9×9 Expert', desc: 'As few clues as it gets', n: 9, givens: 22 },
];

export default {
  id: 'sudoku', name: 'Sudoku', category: 'Logic', color: '#4F9A76',
  about: 'Every row, column and box holds each number once. Grids grow from 4×4 to 9×9 expert.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { n, givens } = LEVELS[lvl], [br, bc] = BOX[n];
    const { puz, sol } = generate(n, givens);
    const val = puz.slice(), notes = new Array(n * n).fill(0), err = new Set();
    let sel = puz.indexOf(0), noteMode = false, mistakes = 0;
    const elapsed = stopwatch(api);

    const grid = h('div', { class: 'sudoku board', style: { gridTemplateColumns: `repeat(${n},1fr)`, fontSize: `min(${n === 9 ? 6 : 9}vw, ${n === 9 ? 28 : 40}px)` } });
    const cells = puz.map((_, i) => {
      const r = Math.floor(i / n), c = i % n;
      const el = h('div', { class: 'sc' + (puz[i] ? ' given' : ''), onpointerdown: () => { sel = i; draw(); } });
      // thicker box borders via margins on the 1px-gap grid
      el.style.marginRight = (c % bc === bc - 1 && c < n - 1) ? '1px' : '';
      el.style.marginBottom = (r % br === br - 1 && r < n - 1) ? '1px' : '';
      grid.append(el); return el;
    });
    const peers = (a, b) => {
      const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
      return ra === rb || ca === cb || (Math.floor(ra / br) === Math.floor(rb / br) && Math.floor(ca / bc) === Math.floor(cb / bc));
    };
    const keys = [...Array(n)].map((_, k) => h('button', { class: 'key', onclick: () => input(k + 1) }, String(k + 1)));
    const noteBtn = h('button', { class: 'tool', onclick: () => { noteMode = !noteMode; noteBtn.classList.toggle('on', noteMode); } }, icon('pencil', 20), 'Notes');
    const pad = h('div', { class: 'pad', style: { gridTemplateColumns: `repeat(${n},1fr)` } }, ...keys);
    const mistakeEl = h('div', { class: 'prompt' });
    stage.append(mistakeEl, grid,
      h('div', { class: 'tools' }, noteBtn, h('button', { class: 'tool', onclick: () => input(0) }, icon('erase', 20), 'Erase')),
      pad);

    function input(d) {
      if (sel < 0 || puz[sel] || (val[sel] && val[sel] === sol[sel])) return;
      if (d === 0) { val[sel] = 0; notes[sel] = 0; err.delete(sel); }
      else if (noteMode) { if (!val[sel]) notes[sel] ^= 1 << d; }
      else {
        val[sel] = d; notes[sel] = 0;
        if (d !== sol[sel]) { err.add(sel); mistakes++; grid.classList.remove('flash-bad'); void grid.offsetWidth; grid.classList.add('flash-bad'); }
        else { err.delete(sel); for (let i = 0; i < n * n; i++) if (peers(i, sel)) notes[i] &= ~(1 << d); }
      }
      draw();
      if (val.every((v, i) => v === sol[i])) {
        api.finish({ stars: mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, lines: [['Time', fmtTime(elapsed())], ['Mistakes', mistakes]] });
      }
    }
    function draw() {
      const sv = sel >= 0 ? val[sel] : 0;
      cells.forEach((el, i) => {
        el.className = 'sc' + (puz[i] ? ' given' : '') + (i === sel ? ' sel' : sv && val[i] === sv ? ' same' : sel >= 0 && peers(i, sel) ? ' peer' : '') + (err.has(i) ? ' err' : '');
        if (val[i]) el.textContent = val[i];
        else if (notes[i]) {
          el.replaceChildren(h('div', { class: 'notes', style: { gridTemplateColumns: `repeat(${bc},1fr)`, fontSize: n === 9 ? '9px' : '12px' } },
            ...[...Array(n)].map((_, k) => notes[i] >> (k + 1) & 1 ? k + 1 : '')));
        } else el.textContent = '';
      });
      keys.forEach((k, d) => k.classList.toggle('done', val.filter((v, i) => v === d + 1 && v === sol[i]).length === n));
      mistakeEl.textContent = mistakes ? `Mistakes: ${mistakes}` : 'Tap a cell, then a number';
    }
    draw();
    const onKey = e => { if (/^[1-9]$/.test(e.key) && +e.key <= n) input(+e.key); else if (e.key === 'Backspace') input(0); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  },
};
