import { h, icon, shuffle, stopwatch, fmtTime, pulse, hinter } from '../util.js';
import { fx } from '../fx.js';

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

// The easiest next cell and how to see it. `val` is the player's grid, wrong numbers included.
export function hint(val, sol, n) {
  const [br, bc] = BOX[n], all = [...Array(n).keys()], wrong = val.findIndex((v, i) => v && v !== sol[i]);
  if (wrong >= 0) return { cell: wrong, from: [], text: `This ${val[wrong]} is wrong. Erase it first, or it will spoil everything you build on it.` };
  const units = [], perRow = n / bc, V = ['top', 'middle', 'bottom'], H = ['left', 'center', 'right'];
  for (const k of all) {
    const r0 = Math.floor(k / perRow) * br, c0 = k % perRow * bc;
    units.push([n === 9 ? `the ${V[r0 / 3]} ${H[c0 / 3]} box` : 'this box', all.map(j => (r0 + Math.floor(j / bc)) * n + c0 + j % bc)]);
  }
  const boxOf = i => units.slice(0, n).find(([, u]) => u.includes(i))[1];
  for (const k of all) units.push([`row ${k + 1}`, all.map(j => k * n + j)], [`column ${k + 1}`, all.map(j => j * n + k)]);
  const cands = val.map((v, i) => {
    if (v) return [];
    const used = new Set(boxOf(i).map(j => val[j])); for (const k of all) { used.add(val[Math.floor(i / n) * n + k]); used.add(val[k * n + i % n]); }
    return all.map(k => k + 1).filter(d => !used.has(d));
  });
  for (const [name, u] of units) for (const d of all.map(k => k + 1)) {
    const spots = u.filter(i => cands[i].includes(d));
    if (spots.length === 1) return { cell: spots[0], from: u.filter(i => !val[i] && i !== spots[0]), text: `Where can the ${d} go in ${name}? Every white cell already sees a ${d} in its row, column or box. Only the gold one is left.` };
  }
  const best = val.map((_, i) => i).filter(i => !val[i]).sort((a, b) => cands[a].length - cands[b].length)[0];
  if (best == null) return null;
  return { cell: best, from: [], text: cands[best].length === 1 ? 'Go through 1 to 9 for the gold cell. Cross off everything in its row, column and box. One number survives.'
    : `No simple step right now. The gold cell is down to ${cands[best].join(' or ')}. Note both, and look for a twin cell with the same pair. This one's on me: it's ${sol[best]}.` };
}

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

// Hard only: the easier v2 levels (4×4 to 9×9 Medium) were dropped; app.js shifts saved stars by `dropped`.
const DROPPED = 11;
const LEVELS = [
  { name: 'Tricky', desc: 'Look for hidden singles', n: 9, givens: 29 },
  { name: 'Hard', desc: 'Look for pairs', n: 9, givens: 27 },
  { name: 'Very hard', desc: 'Long chains of logic', n: 9, givens: 25 },
  { name: 'Expert', desc: 'As few clues as it gets', n: 9, givens: 22 },
  { name: 'Master', desc: 'Expert grid · 3 stars only without mistakes in under 15 min', n: 9, givens: 22, par: 900 },
];

export default {
  id: 'sudoku', long: true, name: 'Sudoku', category: 'Logic', color: '#4ADE80',
  about: 'Every row, column and box holds each number once. Full 9×9 grids only, from tricky to master.',
  levels: LEVELS, dropped: DROPPED,
  play(stage, lvl, api) {
    const COLOR = this.color;
    const { n, givens, par } = LEVELS[lvl], [br, bc] = BOX[n];
    const { puz, sol } = generate(n, givens);
    const val = puz.slice(), notes = new Array(n * n).fill(0), err = new Set();
    let sel = puz.indexOf(0), noteMode = false, mistakes = 0;
    const elapsed = stopwatch(api);

    const grid = h('div', { class: 'sudoku board', style: { gridTemplateColumns: `repeat(${n},minmax(0,1fr))`, gridTemplateRows: `repeat(${n},minmax(0,1fr))`, fontSize: `min(${n === 9 ? 6 : 9}vw, ${n === 9 ? 28 : 40}px)` } });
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
    const hints = hinter(() => { const r = hint(val, sol, n); if (!r) return; sel = r.cell; draw(); return { text: r.text, els: [cells[r.cell]], from: r.from.map(i => cells[i]) }; });
    stage.append(mistakeEl, grid, hints.box,
      h('div', { class: 'tools' }, hints.btn, noteBtn, h('button', { class: 'tool', onclick: () => input(0) }, icon('erase', 20), 'Erase')),
      pad);

    function input(d) {
      if (sel < 0 || puz[sel] || (val[sel] && val[sel] === sol[sel])) return;
      if (d === 0) { val[sel] = 0; notes[sel] = 0; err.delete(sel); }
      else if (noteMode) { if (!val[sel]) notes[sel] ^= 1 << d; }
      else {
        val[sel] = d; notes[sel] = 0;
        if (d !== sol[sel]) { err.add(sel); mistakes++; fx('bad'); grid.classList.remove('flash-bad'); void grid.offsetWidth; grid.classList.add('flash-bad'); }
        else { err.delete(sel); for (let i = 0; i < n * n; i++) if (peers(i, sel)) notes[i] &= ~(1 << d); celebrate(sel, d); }
      }
      draw();
      if (val.every((v, i) => v === sol[i])) {
        const t = elapsed(), slow = par && t > par;
        pulse([...cells.keys()].sort((a, b) => dist(a, sel) - dist(b, sel)).map(i => cells[i]), COLOR, 6);
        api.timeout(() => api.finish({ stars: hints.cap(mistakes === 0 && !slow ? 3 : mistakes <= 2 ? 2 : 1), lines: [['Time', fmtTime(t)], ['Mistakes', mistakes], ...(par ? [['3-star time', fmtTime(par)]] : []), ...hints.lines()],
          coach: [mistakes ? 'A number is only safe when you can say why nothing else fits. If you can\'t, write it as a note.' : 'To get faster, scan by number, not by cell: take the digit that is already placed most often and finish it.', 'Fullest row, column or box first. Fewer gaps, fewer questions.'] }), 900);
      }
    }
    const dist = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n);
    // A finished row, column or box ripples outward from the cell you just filled.
    function celebrate(i, d) {
      const r = Math.floor(i / n), c = i % n, r0 = r - r % br, c0 = c - c % bc, ks = [...Array(n).keys()];
      const units = [ks.map(k => r * n + k), ks.map(k => k * n + c), ks.map(k => (r0 + Math.floor(k / bc)) * n + c0 + k % bc)];
      let any = false;
      for (const u of units) if (u.every(j => val[j] === sol[j])) { any = true; pulse(u.sort((a, b) => dist(a, i) - dist(b, i)).map(j => cells[j]), COLOR); }
      if (val.filter((v, j) => v === d && v === sol[j]).length === n) { any = true; pulse(cells.filter((_, j) => val[j] === d), COLOR, 15); }
      fx(any ? 'great' : 'good');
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
