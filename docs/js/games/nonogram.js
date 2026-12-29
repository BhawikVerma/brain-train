import { h, icon, stopwatch, fmtTime, rand, pulse, hinter } from '../util.js';
import { fx } from '../fx.js';

export const clueOf = line => { const c = []; let run = 0; for (const v of line) { if (v === 1) run++; else if (run) { c.push(run); run = 0; } } if (run) c.push(run); return c.length ? c : [0]; };

// Line solver: cells are -1 unknown, 0 empty, 1 filled. Returns refined line or null on contradiction.
export function solveLine(clue, line) {
  const n = line.length, blocks = clue[0] === 0 ? [] : clue;
  const canFill = new Array(n).fill(false), canEmpty = new Array(n).fill(false);
  let any = false;
  const cur = new Array(n);
  (function place(b, pos) {
    if (b === blocks.length) {
      for (let i = pos; i < n; i++) { if (line[i] === 1) return; cur[i] = 0; }
      any = true; for (let i = 0; i < n; i++) cur[i] ? canFill[i] = true : canEmpty[i] = true;
      return;
    }
    const len = blocks[b], rest = blocks.slice(b + 1).reduce((a, x) => a + x + 1, 0);
    for (let s = pos; s + len + rest <= n; s++) {
      if (s > pos && line[s - 1] === 1) break; // a filled cell would be left uncovered
      let ok = true;
      for (let i = s; i < s + len; i++) if (line[i] === 0) { ok = false; break; }
      if (!ok || line[s + len] === 1) continue;
      for (let i = pos; i < s; i++) cur[i] = 0;
      for (let i = s; i < s + len; i++) cur[i] = 1;
      if (s + len < n) cur[s + len] = 0;
      place(b + 1, s + len + 1);
    }
  })(0, 0);
  if (!any) return null;
  return line.map((v, i) => canFill[i] && canEmpty[i] ? v : canFill[i] ? 1 : 0);
}

// True when row/column clues alone determine the whole grid (so it's unique and needs no guessing).
export function lineSolvable(rows, cols) {
  const R = rows.length, C = cols.length, g = Array.from({ length: R }, () => new Array(C).fill(-1));
  for (let changed = true; changed;) {
    changed = false;
    for (let r = 0; r < R; r++) {
      const res = solveLine(rows[r], g[r]); if (!res) return false;
      res.forEach((v, c) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } });
    }
    for (let c = 0; c < C; c++) {
      const res = solveLine(cols[c], g.map(row => row[c])); if (!res) return false;
      res.forEach((v, r) => { if (v !== g[r][c]) { g[r][c] = v; changed = true; } });
    }
  }
  return g.every(row => row.every(v => v !== -1));
}

// The most useful line right now (st: 0 blank, 1 filled, 2 crossed). Returns { text, from: the line, cells: what is certain, v: 1 fill / 2 cross }.
export function hint(rows, cols, st, sol) {
  const n = st.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (st[r][c] && (st[r][c] === 1) !== (sol[r][c] === 1))
    return { wrong: true, cells: [[r, c]], from: [], text: st[r][c] === 1 ? "This square shouldn't be filled. Clear it, then recheck its row and column." : 'This square was crossed out by mistake. Clear it, then recheck its row and column.' };
  let best = null;
  const look = (name, clue, cells) => {
    const line = cells.map(([r, c]) => [-1, 1, 0][st[r][c]]), res = solveLine(clue, line);
    for (const v of [1, 0]) {
      const news = cells.filter((_, i) => line[i] < 0 && res[i] === v), score = news.length + (v ? 100 : 0);
      if (news.length && (!best || score > best.score)) best = { score, v: v || 2, cells: news, from: cells.filter(p => !news.includes(p)), text: v
        ? `${name}, clue ${clue.join(' ')}: ${news.length === 1 ? 'one square is' : `${news.length} squares are`} already certain (gold). Push the blocks as far to one end as they go, then to the other. What the same block covers both times must be filled.`
        : `${name}, clue ${clue.join(' ')}: no block can reach the gold squares any more. Mark them empty, it helps the lines that cross here.` };
    }
  };
  rows.forEach((clue, r) => look(`Row ${r + 1}`, clue, st.map((_, c) => [r, c])));
  cols.forEach((clue, c) => look(`Column ${c + 1}`, clue, st.map((_, r) => [r, c])));
  return best;
}

export function generate(size, density) {
  for (;;) {
    const sol = Array.from({ length: size }, () => Array.from({ length: size }, () => rand() < density ? 1 : 0));
    const rows = sol.map(clueOf), cols = sol[0].map((_, c) => clueOf(sol.map(r => r[c])));
    if (lineSolvable(rows, cols)) return { sol, rows, cols };
  }
}

// Hard only: v2's 5×5 to 9×9 levels were dropped; app.js shifts saved stars by `dropped`.
const LEVELS = [
  { name: '10×10', desc: 'Work rows and columns together', size: 10, d: .58, par: 210 },
  { name: '10×10 Sparse', desc: 'Fewer filled squares', size: 10, d: .52, par: 240 },
  { name: '11×11', desc: 'Long-run logic', size: 11, d: .57, par: 260 },
  { name: '12×12', desc: 'Keep your crosses tidy', size: 12, d: .56, par: 300 },
  { name: '13×13', desc: 'Patience pays', size: 13, d: .56, par: 360 },
  { name: '14×14', desc: 'Almost the big one', size: 14, d: .56, par: 420 },
  { name: '15×15', desc: 'The big one', size: 15, d: .56, par: 480 },
  { name: '15×15 Sparse', desc: 'Small clues, big grid', size: 15, d: .52, par: 560 },
];

export default {
  id: 'nonogram', long: true, name: 'Nonograms', category: 'Logic', color: '#B794F6',
  about: 'Paint the grid so every row and column matches its number clues. Pure deduction, no guessing.',
  levels: LEVELS, dropped: 8,
  play(stage, lvl, api) {
    const { size: n, d, par } = LEVELS[lvl], COLOR = this.color;
    const { sol, rows, cols } = generate(n, d);
    const st = Array.from({ length: n }, () => new Array(n).fill(0)); // 0 blank, 1 fill, 2 cross
    let mode = 1, paint = null;
    const elapsed = stopwatch(api);
    const maxRow = Math.max(...rows.map(r => r.length)), maxCol = Math.max(...cols.map(c => c.length));
    const clueW = maxRow * 12 + 10, clueH = maxCol * 13 + 6;
    const cellPx = `min(calc((min(100vw, 480px) - 32px - ${clueW}px) / ${n}), 44px)`;
    const board = h('div', { class: 'nono', style: { gridTemplateColumns: `${clueW}px repeat(${n}, ${cellPx})`, gridTemplateRows: `${clueH}px repeat(${n}, ${cellPx})` } });
    board.append(h('div'));
    const colEls = cols.map(c => h('div', { class: 'clue col' }, ...c.map(x => h('span', {}, x))));
    board.append(...colEls);
    const rowEls = [], cells = [];
    for (let r = 0; r < n; r++) {
      rowEls.push(h('div', { class: 'clue row' }, ...rows[r].map(x => h('span', {}, x))));
      board.append(rowEls[r]);
      cells.push(st[r].map((_, c) => {
        const el = h('div', { class: 'nc' + (c % 5 === 4 && c < n - 1 ? ' b5r' : '') + (r % 5 === 4 && r < n - 1 ? ' b5b' : ''), 'data-rc': `${r},${c}`,
          style: { borderTop: r ? '' : '1px solid var(--line)', borderLeft: c ? '' : '1px solid var(--line)' } });
        board.append(el); return el;
      }));
    }

    const apply = (r, c) => { if (st[r][c] !== paint) { st[r][c] = paint; fx('tap'); draw(r, c); } };
    const cellAt = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t?.dataset?.rc?.split(',').map(Number); };
    board.addEventListener('pointerdown', e => {
      const rc = cellAt(e); if (!rc) return;
      const [r, c] = rc; paint = st[r][c] === mode ? 0 : mode; apply(r, c);
    });
    const move = e => { if (paint == null) return; const rc = cellAt(e); if (rc) apply(...rc); };
    const up = () => { if (paint == null) return; paint = null; check(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);

    function draw(r, c) {
      cells[r][c].classList.toggle('f', st[r][c] === 1);
      cells[r][c].classList.toggle('x', st[r][c] === 2);
      const rowOk = clueOf(st[r]).join() === rows[r].join(), colOk = clueOf(st.map(x => x[c])).join() === cols[c].join();
      // A line whose clue just became satisfied sweeps a pulse along its cells.
      if (rowOk && !rowEls[r].classList.contains('ok')) { pulse(cells[r], COLOR, 20); fx('good'); }
      if (colOk && !colEls[c].classList.contains('ok')) { pulse(cells.map(x => x[c]), COLOR, 20); fx('good'); }
      rowEls[r].classList.toggle('ok', rowOk); colEls[c].classList.toggle('ok', colOk);
    }
    function check() {
      if (!st.every((row, r) => row.every((v, c) => (v === 1) === (sol[r][c] === 1)))) return;
      const t = elapsed();
      api.finish({ stars: hints.cap(t <= par ? 3 : t <= par * 2 ? 2 : 1), lines: [['Time', fmtTime(t)], ['3-star time', fmtTime(par)], ...hints.lines()],
        coach: ['Add up a clue plus the gaps between its blocks. The closer that is to the line length, the more squares are certain at once. Start there.', 'Mark empty squares as soon as you know them. Half the answers come from what is not there.'] });
    }
    const fillBtn = h('button', { class: 'tool on', onclick: () => setMode(1) }, h('span', { style: { width: '20px', height: '20px', borderRadius: '5px', background: 'var(--c)' } }), 'Fill');
    const xBtn = h('button', { class: 'tool', onclick: () => setMode(2) }, icon('close', 20), 'Mark empty');
    const hints = hinter(() => { const r = hint(rows, cols, st, sol), at = ([y, x]) => cells[y][x]; return r && { text: r.text, els: r.cells.map(at), from: r.from.map(at) }; });
    const setMode = m => { mode = m; fillBtn.classList.toggle('on', m === 1); xBtn.classList.toggle('on', m === 2); };
    stage.append(h('div', { class: 'prompt' }, 'Tap or drag to paint'), board, hints.box, h('div', { class: 'tools' }, fillBtn, xBtn, hints.btn));
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  },
};
