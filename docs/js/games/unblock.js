import { h, icon, rnd, shuffle, fmtTime, stopwatch, hinter } from '../util.js';
import { fx } from '../fx.js';

// Board is 6×6; car = [row, col, len, horiz]; car 0 is the target (row 2, horizontal) exiting right.
const N = 6;
const key = cars => cars.map(c => c[3] ? c[1] : c[0]).join('');

export function neighbours(cars) {
  const occ = new Array(N * N).fill(-1);
  cars.forEach(([r, c, l, hz], i) => { for (let k = 0; k < l; k++) occ[(r + (hz ? 0 : k)) * N + c + (hz ? k : 0)] = i; });
  const out = [];
  cars.forEach(([r, c, l, hz], i) => {
    for (const dir of [-1, 1]) {
      for (let s = 1; ; s++) {
        const nr = r + (hz ? 0 : dir * s), nc = c + (hz ? dir * s : 0);
        const er = dir > 0 && !hz ? nr + l - 1 : nr, ec = dir > 0 && hz ? nc + l - 1 : nc;
        if (er < 0 || ec < 0 || er >= N || ec >= N || occ[er * N + ec] !== -1) break;
        const next = cars.map(x => x.slice()); next[i][0] = nr; next[i][1] = nc; out.push(next);
      }
    }
  });
  return out;
}
const solved = cars => cars[0][1] === N - 2;

// Shortest solution as a list of boards, starting with `cars` itself; null if unsolvable.
export function route(cars) {
  const from = new Map([[key(cars), null]]); let frontier = [cars];
  while (frontier.length) {
    const next = [];
    for (const s of frontier) {
      if (solved(s)) { const path = []; for (let b = s; b; b = from.get(key(b))) path.unshift(b); return path; }
      for (const t of neighbours(s)) { const k = key(t); if (!from.has(k)) { from.set(k, s); next.push(t); } }
    }
    frontier = next;
  }
  return null;
}
// Minimum number of moves (one move = slide one car any distance); -1 if unsolvable.
export const solve = cars => (route(cars)?.length ?? 0) - 1;

export function hint(cars) {
  const path = route(cars), i = path[1].findIndex((c, k) => c + '' !== cars[k] + '');
  const [r, c, l, hz] = cars[i], [r2, c2] = path[1][i], d = hz ? c2 - c : r2 - r;
  const [R, C] = cars[0], block = cars.filter(([y, x, len, h]) => !h && x > C && y <= R && y + len > R).length;
  const way = hz ? (d > 0 ? 'right' : 'left') : d > 0 ? 'down' : 'up', left = path.length - 1;
  return { car: i, left, text: (i === 0 && left === 1 ? 'The road is clear. Drive the red car out.' : `Slide the marked car ${way} ${Math.abs(d)}. From here it takes ${left} moves at best.`)
    + (block ? ` Think backwards: ${block === 1 ? 'one car blocks' : `${block} cars block`} the red one. Where could ${block === 1 ? 'it' : 'the nearest'} go, and what is in its way there?` : '') };
}

export const BUCKETS = [[2, 4], [5, 7], [8, 11], [12, 15], [16, 20], [21, 26], [27, 99]];
const LEVELS = [
  { name: 'First moves', desc: 'Slide the cars to free the red one' },
  { name: 'Traffic', desc: 'Some cars must move twice' },
  { name: 'Rush', desc: 'Plan a few steps ahead' },
  { name: 'Jam', desc: 'Long chains of moves' },
  { name: 'Gridlock', desc: 'Think before you slide' },
  { name: 'Deadlock', desc: 'Very deep puzzles' },
  { name: 'Grandmaster', desc: 'The hardest the solver found' },
].flatMap((l, i) => ['I', 'II'].map((t, half) => ({ ...l, name: `${l.name} ${t}`, bucket: i, half, desc: `${l.desc} · ${BUCKETS[i][0]}+ moves` })))
  .slice(4); // hard only: drop the 2–7 move buckets (app.js shifts saved stars by `dropped`)
// Each bucket feeds two levels: the easier half, then the harder half (by optimal move count).
export const puzzlesFor = (b, { bucket, half }) => {
  const s = b[bucket].slice().sort((x, y) => x.opt - y.opt), mid = s.length >> 1;
  return half ? s.slice(mid) : s.slice(0, mid);
};

let bank;
const PALETTE = ['#7C9BFF', '#4ADE80', '#B794F6', '#38C6F4', '#2DD4BF', '#A3E635', '#F9A8D4', '#C4B5FD', '#FDE68A', '#93C5FD'];
// Upside-down copy of a board: same puzzle, new look. Target row 2 becomes row 3.
export const mirror = cars => cars.map(([r, c, l, hz]) => [hz ? N - 1 - r : N - r - l, c, l, hz]);

export default {
  id: 'unblock', name: 'Unblock', category: 'Planning', color: '#FF9F43',
  about: 'Slide cars along their lanes to clear a path for the red car. Fewer moves earn more stars.',
  levels: LEVELS, dropped: 4,
  play(stage, lvl, api) {
    const board = h('div', { class: 'rh board' });
    const movesEl = h('div', { class: 'prompt' });
    stage.append(movesEl, board);
    let alive = true;
    // Draw the puzzle choice now: the seeded RNG must not depend on when the fetch resolves.
    const k = rnd(1e9), flip = rnd(2), colors = shuffle(PALETTE.slice());
    (bank ??= fetch('data/unblock.json').then(r => r.json())).then(b => {
      if (!alive) return;
      const list = puzzlesFor(b, LEVELS[lvl]), p = list[k % list.length];
      start({ opt: p.opt, cars: flip ? mirror(p.cars) : p.cars });
    });

    function start({ opt, cars: init }) {
      let cars = init.map(c => c.slice()), moves = 0;
      const hist = [];
      const elapsed = stopwatch(api);
      board.append(h('div', { class: 'exit', style: { top: `${(cars[0][0] / N) * 100 + 2}%`, height: `${100 / N - 4}%` } }));
      const els = cars.map((c, i) => {
        const el = h('div', { class: 'car ' + (c[3] ? 'hz' : 'vt') + (i === 0 ? ' target' : ''), style: { '--car': colors[i % colors.length] } });
        board.append(el); return el;
      });
      const pad = 0.6; // % gap around cars
      const place = () => cars.forEach(([r, c, l, hz], i) => Object.assign(els[i].style, {
        left: `${c / N * 100 + pad}%`, top: `${r / N * 100 + pad}%`,
        width: `${(hz ? l : 1) / N * 100 - pad * 2}%`, height: `${(hz ? 1 : l) / N * 100 - pad * 2}%`, transform: '',
      }));
      const info = () => { movesEl.textContent = `Moves ${moves} · par ${opt}`; };
      place(); info();

      els.forEach((el, i) => el.addEventListener('pointerdown', e => {
        const [r, c, l, hz] = cars[i];
        // free range along the car's axis
        const occ = new Set(); cars.forEach(([R, C, L, H], j) => { if (j !== i) for (let k = 0; k < L; k++) occ.add((R + (H ? 0 : k)) * N + C + (H ? k : 0)); });
        const p0 = hz ? c : r; let lo = p0, hi = p0;
        while (lo > 0 && !occ.has(hz ? r * N + lo - 1 : (lo - 1) * N + c)) lo--;
        while (hi + l < N && !occ.has(hz ? r * N + hi + l : (hi + l) * N + c)) hi++;
        const cell = board.clientWidth / N, start = hz ? e.clientX : e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch {} // keeps the drag alive when the finger leaves the car
        el.classList.add('drag');
        let pos = p0;
        const mv = ev => {
          const d = Math.max(lo - p0, Math.min(hi - p0, ((hz ? ev.clientX : ev.clientY) - start) / cell));
          pos = Math.round(p0 + d);
          el.style.transform = hz ? `translateX(${d * cell}px)` : `translateY(${d * cell}px)`;
        };
        const end = () => {
          el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end);
          el.classList.remove('drag');
          if (pos !== p0) { hist.push(cars.map(x => x.slice())); cars[i][hz ? 1 : 0] = pos; moves++; fx('tap'); }
          place(); info();
          if (solved(cars)) {
            els[0].style.transform = `translateX(${board.clientWidth}px)`; els[0].style.transition = 'transform .4s ease-in';
            const t = elapsed();
            api.timeout(() => api.finish({ stars: hints.cap(moves <= opt ? 3 : moves <= Math.ceil(opt * 1.5) ? 2 : 1), lines: [['Moves', `${moves} (best ${opt})`], ['Time', fmtTime(t)], ...hints.lines()],
              coach: ['Start from the end: which car blocks the red one, where must it go, what blocks that? Only then touch something.', 'A car you moved twice usually went to the wrong side first. Slide it all the way before you move the next one.'] }), 400);
          }
        };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      }));
      const hints = hinter(() => { if (solved(cars)) return; const r = hint(cars); return { text: r.text, els: [els[r.car]] }; });
      stage.append(h('div', { class: 'tools' }, hints.btn,
        h('button', { class: 'tool', onclick: () => { if (hist.length) { cars = hist.pop(); moves--; place(); info(); } } }, icon('undo', 20), 'Undo'),
        h('button', { class: 'tool', onclick: () => { if (hist.length) { cars = init.map(c => c.slice()); hist.length = 0; moves = 0; place(); info(); } } }, icon('reset', 20), 'Restart')), hints.box);
    }
    return () => { alive = false; };
  },
};
