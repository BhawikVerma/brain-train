import { h, rnd } from '../util.js';

const COLORS = ['#E07A5F', '#4F8FA6', '#4F9A76', '#D9A441', '#9A6FA6', '#5D6B98'];
const SHAPES = [
  '<circle cx="20" cy="20" r="14"/>', '<rect x="7" y="7" width="26" height="26" rx="3"/>',
  '<path d="M20 5 35 33H5z"/>', '<path d="M20 4 36 20 20 36 4 20z"/>',
];
const NAMES = { pos: 'Position', color: 'Color', shape: 'Shape' };
const SIZES = { pos: 9, color: COLORS.length, shape: SHAPES.length };
const LEVELS = [
  [1, ['pos']], [2, ['pos']], [1, ['pos', 'color']], [2, ['pos', 'color']], [3, ['pos']],
  [3, ['pos', 'color']], [2, ['pos', 'color', 'shape']], [4, ['pos', 'color']], [3, ['pos', 'color', 'shape']],
].map(([n, streams]) => ({
  n, streams,
  name: `${streams.length === 1 ? '' : streams.length === 2 ? 'Dual ' : 'Triple '}${n}-back`,
  desc: `Match ${streams.map(s => NAMES[s].toLowerCase()).join(' + ')} from ${n} step${n > 1 ? 's' : ''} ago`,
}));

// Sequence where ~30% of items (after the first n) repeat the item n steps back.
export function sequence(len, n, size) {
  const s = [];
  for (let i = 0; i < len; i++) {
    if (i >= n && Math.random() < .3) s.push(s[i - n]);
    else { let v; do v = rnd(size); while (i >= n && v === s[i - n]); s.push(v); }
  }
  return s;
}

export default {
  id: 'nback', name: 'N-back', category: 'Memory', color: '#4F8FA6',
  about: 'Tap when the current square matches the one from N steps back. Adds colors and shapes as you go. The classic working-memory trainer.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { n, streams } = LEVELS[lvl], len = 20 + n, STEP = 2500, SHOW = 1000;
    const seq = Object.fromEntries(streams.map(s => [s, sequence(len, n, SIZES[s])]));
    const tiles = [...Array(9)].map(() => h('div'));
    const press = {}, tally = { hit: 0, miss: 0, fa: 0 };
    const btns = Object.fromEntries(streams.map(s => [s, h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); hit(s); } }, NAMES[s])]));
    const info = h('div', { class: 'prompt' }, `Remember. Matches start after ${n} step${n > 1 ? 's' : ''}`);
    stage.append(info, h('div', { class: 'nb' }, ...tiles), h('div', { class: 'nb-btns' }, ...Object.values(btns)));
    let i = -1;
    const match = (s, k) => k >= n && seq[s][k] === seq[s][k - n];

    function hit(s) {
      if (i < n || press[s]) return;
      press[s] = true;
      const ok = match(s, i); ok ? tally.hit++ : tally.fa++;
      btns[s].classList.add(ok ? 'hit' : 'fa');
    }
    function step() {
      if (i >= 0) for (const s of streams) if (match(s, i) && !press[s]) { tally.miss++; btns[s].classList.add('miss'); }
      i++;
      if (i === len) {
        const total = tally.hit + tally.miss + tally.fa, score = total ? tally.hit / total : 0;
        return api.timeout(() => api.finish({
          stars: score >= .9 ? 3 : score >= .75 ? 2 : score >= .6 ? 1 : 0,
          lines: [['Score', `${Math.round(score * 100)}%`], ['Matches caught', `${tally.hit}/${tally.hit + tally.miss}`], ['False taps', tally.fa]],
          hint: 'You need 60%. Try saying the last few items quietly in your head.',
        }), 400);
      }
      for (const s of streams) press[s] = false;
      api.timeout(() => Object.values(btns).forEach(b => b.classList.remove('hit', 'fa', 'miss')), 350);
      info.textContent = `${i + 1} / ${len}`;
      const t = tiles[seq.pos[i]];
      t.style.background = streams.includes('color') ? COLORS[seq.color[i]] : 'var(--c)';
      t.innerHTML = streams.includes('shape') ? `<svg width="60%" viewBox="0 0 40 40" fill="rgba(255,255,255,.9)">${SHAPES[seq.shape[i]]}</svg>` : '';
      api.timeout(() => { t.style.background = ''; t.innerHTML = ''; }, SHOW);
      api.timeout(step, STEP);
    }
    api.timeout(step, 1200);
    const keys = { a: 'pos', l: 'color', k: 'shape' };
    const onKey = e => keys[e.key] && streams.includes(keys[e.key]) && hit(keys[e.key]);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  },
};
