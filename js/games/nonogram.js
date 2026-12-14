import { h, icon, stopwatch, fmtTime } from '../util.js';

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

export function generate(size, density) {
  for (;;) {
    const sol = Array.from({ length: size }, () => Array.from({ length: size }, () => Math.random() < density ? 1 : 0));
    const rows = sol.map(clueOf), cols = sol[0].map((_, c) => clueOf(sol.map(r => r[c])));
    if (lineSolvable(rows, cols)) return { sol, rows, cols };
  }
}

const LEVELS = [
  { name: '5×5 Warm-up', desc: 'Numbers show runs of filled squares', size: 5, d: .65, par: 40 },
  { name: '5×5', desc: 'Sparser grids', size: 5, d: .5, par: 50 },
  { name: '6×6', desc: 'A little bigger', size: 6, d: .62, par: 65 },
  { name: '6×6 Sparse', desc: 'More empty squares', size: 6, d: .52, par: 75 },
  { name: '7×7', desc: 'Start from the biggest clues', size: 7, d: .6, par: 90 },
  { name: '7×7 Sparse', desc: 'Small clues need care', size: 7, d: .52, par: 105 },
  { name: '8×8', desc: 'Mark empty squares with ×', size: 8, d: .55, par: 130 },
  { name: '9×9', desc: 'Overlap the long runs', size: 9, d: .58, par: 170 },
  { name: '10×10', desc: 'Work rows and columns together', size: 10, d: .58, par: 210 },
  { name: '10×10 Sparse', desc: 'Fewer filled squares', size: 10, d: .52, par: 240 },
  { name: '11×11', desc: 'Long-run logic', size: 11, d: .57, par: 260 },
  { name: '12×12', desc: 'Keep your crosses tidy', size: 12, d: .56, par: 300 },
  { name: '13×13', desc: 'Patience pays', size: 13, d: .56, par: 360 },
  { name: '14×14', desc: 'Almost the big one', size: 14, d: .56, par: 420 },
  { name: '15×15', desc: 'The big one', size: 15, d: .56, par: 480 },
];

export default {
  id: 'nonogram', name: 'Nonograms', category: 'Logic', color: '#9A6FA6',
  about: 'Paint the grid so every row and column matches its number clues. Pure deduction, no guessing.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { size: n, d, par } = LEVELS[lvl];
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

    const apply = (r, c) => { if (st[r][c] !== paint) { st[r][c] = paint; draw(r, c); } };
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
      rowEls[r].classList.toggle('ok', clueOf(st[r]).join() === rows[r].join());
      colEls[c].classList.toggle('ok', clueOf(st.map(x => x[c])).join() === cols[c].join());
    }
    function check() {
      if (!st.every((row, r) => row.every((v, c) => (v === 1) === (sol[r][c] === 1)))) return;
      const t = elapsed();
      api.finish({ stars: t <= par ? 3 : t <= par * 2 ? 2 : 1, lines: [['Time', fmtTime(t)], ['3-star time', fmtTime(par)]] });
    }
    const fillBtn = h('button', { class: 'tool on', onclick: () => setMode(1) }, h('span', { style: { width: '20px', height: '20px', borderRadius: '5px', background: 'var(--c)' } }), 'Fill');
    const xBtn = h('button', { class: 'tool', onclick: () => setMode(2) }, icon('close', 20), 'Mark empty');
    const setMode = m => { mode = m; fillBtn.classList.toggle('on', m === 1); xBtn.classList.toggle('on', m === 2); };
    stage.append(h('div', { class: 'prompt' }, 'Tap or drag to paint'), board, h('div', { class: 'tools' }, fillBtn, xBtn));
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  },
};
