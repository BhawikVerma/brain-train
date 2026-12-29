import { h, rnd, rand } from '../util.js';
import { fx } from '../fx.js';

const COLORS = ['#FF6B6B', '#38C6F4', '#4ADE80', '#FDE047', '#E879F9', '#8B5CF6'];
const SHAPES = [
  '<circle cx="20" cy="20" r="14"/>', '<rect x="7" y="7" width="26" height="26" rx="3"/>',
  '<path d="M20 5 35 33H5z"/>', '<path d="M20 4 36 20 20 36 4 20z"/>',
];
const NAMES = { pos: 'Position', color: 'Color', shape: 'Shape' };
const SIZES = { pos: 9, color: COLORS.length, shape: SHAPES.length };
const P = ['pos'], PC = ['pos', 'color'], PCS = ['pos', 'color', 'shape'];
// [n, streams, ms per step, guided]. Guided levels outline where the square was n steps ago.
const LEVELS = [
  [1, P, 3000, 1], [1, P, 2500], [1, P, 2000], [2, P, 3000, 1], [2, P, 2500], [2, P, 2000],
  [1, PC, 3000, 1], [1, PC, 2500], [3, P, 3000, 1], [3, P, 2500], [2, PC, 3000, 1], [2, PC, 2500],
  [3, P, 2000], [2, PCS, 3000], [3, PC, 2500], [4, P, 2500], [3, PCS, 2800], [4, PC, 2500],
].map(([n, streams, ms, guided]) => ({
  n, streams, ms, guided: !!guided,
  name: `${streams.length === 1 ? '' : streams.length === 2 ? 'Dual ' : 'Triple '}${n}-back${guided ? ' · guided' : ms <= 2000 ? ' · fast' : ''}`,
  desc: `Match ${streams.map(s => NAMES[s].toLowerCase()).join(' + ')} from ${n} step${n > 1 ? 's' : ''} ago`,
})).slice(9); // hard only: from 3-back up (app.js shifts saved stars by `dropped`)

// Sequence where ~30% of items (after the first n) repeat the item n steps back.
export function sequence(len, n, size) {
  const s = [];
  for (let i = 0; i < len; i++) {
    if (i >= n && rand() < .3) s.push(s[i - n]);
    else { let v; do v = rnd(size); while (i >= n && v === s[i - n]); s.push(v); }
  }
  return s;
}

const steps = n => `${n} step${n > 1 ? 's' : ''}`;

// Worked example: n+2 tiny grids; the last lights the same square as the one n steps before it.
function example(n) {
  const seq = [0, 4, 8, 2, 6].slice(0, n + 1); seq.push(seq[1]);
  return h('div', { class: 'nb-ex' }, ...seq.map((p, k) => h('div', { class: 'nb-ex-step' },
    h('div', { class: 'nb-mini' }, ...[...Array(9)].map((_, j) => h('i', { class: j === p ? 'on' : '' }))),
    h('span', { class: 'small ' + (k === seq.length - 1 ? 'good' : k === 1 ? 'strong' : 'muted') },
      k === seq.length - 1 ? `${k + 1} · Tap!` : String(k + 1)))));
}

// Turns the round's mistakes into advice. log: [{ s, i, ok }] wrong taps (ok false) and misses (ok null) per stream.
export function coach(n, seq, log) {
  const out = [], fa = log.filter(x => x.ok === false), miss = log.filter(x => x.ok === null);
  const near = fa.filter(({ s, i }) => [n - 1, n + 1].some(k => k > 0 && i >= k && seq[s][i] === seq[s][i - k]));
  if (near.length && near.length * 2 >= fa.length) out.push(`${near.length} of your ${fa.length} wrong taps matched ${n - 1} or ${n + 1} steps back instead of ${n}. You remembered the square but lost the count. Let the beat dots do the counting.`);
  else if (fa.length > miss.length) out.push('Most mistakes were taps on a feeling of "seen it". If you can\'t say which dot it was on, don\'t tap.');
  if (miss.length > fa.length) out.push(`You let ${miss.length} matches go by. When a dot lights up, recall that dot's last square before you look at the new one.`);
  const by = Object.keys(seq).map(s => [s, log.filter(x => x.s === s).length]).sort((a, b) => b[1] - a[1]);
  if (by.length > 1 && by[0][1] > by[1][1]) out.push(`${NAMES[by[0][0]]} cost you the most. Say it in your head and only look at the rest.`);
  out.push(`The trick: don't hold a chain. Each of the ${n} dots owns one square. On dot 2, compare with the last dot 2, then replace it.`);
  out.push('Still foggy? Start it again and tap "Practice with help".');
  return out;
}

function intro({ n, streams, guided }, start) {
  return h('div', { class: 'nb-intro' },
    h('div', { class: 'sheet-title' }, 'How to play'),
    h('p', {}, 'A square lights up in the grid, one at a time. Keep the last few in your head.'),
    h('p', {}, 'Tap ', h('b', {}, 'Position'), ' when the square is in the ', h('b', {}, 'same spot'),
      ` as the one ${steps(n)} before. If it isn't, do nothing.`),
    example(n),
    h('p', { class: 'small muted' }, n === 1
      ? 'Step 3 is in the same spot as step 2, so you tap. In 1-back you only check: same square as the last one?'
      : `Step ${n + 2} is in the same spot as step 2, ${steps(n)} before it, so you tap. Compare with ${steps(n)} back, not just the last square.`),
    streams.includes('color') ? h('p', {}, 'Tap ', h('b', {}, 'Color'), ` when the color matches ${steps(n)} back. Position and color are judged separately, so sometimes you tap both.`) : null,
    streams.includes('shape') ? h('p', {}, 'Tap ', h('b', {}, 'Shape'), ` when the shape inside matches ${steps(n)} back.`) : null,
    guided ? h('p', { class: 'small' }, `Guided level: a dashed outline shows where the square was ${steps(n)} ago. If the new square lands on it, tap.`) : null,
    h('p', { class: 'small muted' }, `About 1 in 3 steps is a match. ${20 + n} steps per round.`),
    h('p', {}, h('b', {}, 'How to keep track: '), `the ${n} dots above the grid count the beat, 1 to ${n}, over and over. Each dot only has to remember its own last square. Same dot, same square: tap.`),
    h('button', { class: 'btn accent', onclick: () => start(false) }, 'Start'),
    h('button', { class: 'btn ghost', onclick: () => start(true) }, 'Practice with help'),
    h('p', { class: 'small muted' }, `Practice is slower and shows the last ${n} squares. It earns no stars.`));
}

export default {
  id: 'nback', name: 'N-back', category: 'Memory', color: '#38C6F4',
  about: 'Squares light up one at a time on a 3×3 grid. Tap when the square is in the same spot as the one N steps back. Colors and shapes join in later. The classic working-memory trainer.',
  levels: LEVELS, dropped: 9,
  play(stage, lvl, api) {
    const cfg = LEVELS[lvl], { n, streams, guided } = cfg, len = 20 + n;
    let STEP = cfg.ms, practice = false;
    const seq = Object.fromEntries(streams.map(s => [s, sequence(len, n, SIZES[s])]));
    const tiles = [...Array(9)].map(() => h('div'));
    const press = {}, tally = { hit: 0, miss: 0, fa: 0 }, log = [];
    const beat = h('div', { class: 'dots' }, ...[...Array(n)].map(() => h('i'))), strip = h('div', { class: 'nb-ex nb-strip' });
    const btns = Object.fromEntries(streams.map(s => [s, h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); hit(s); } }, NAMES[s])]));
    const info = h('div', { class: 'prompt' }, `Remember. Matches start after ${steps(n)}`);
    const fb = h('div', { class: 'prompt nb-fb' });
    const game = [info, beat, h('div', { class: 'nb' }, ...tiles), fb, h('div', { class: 'nb-btns' }, ...Object.values(btns))];
    let i = -1, fbTok = 0, started = false;
    const match = (s, k) => k >= n && seq[s][k] === seq[s][k - n];
    const say = (text, cls) => {
      const t = ++fbTok; fb.textContent = text; fb.className = 'prompt nb-fb ' + cls;
      api.timeout(() => { if (t === fbTok) fb.textContent = ''; }, 1100);
    };

    function hit(s) {
      if (!started || i < n || i >= len || press[s]) return;
      press[s] = true;
      const ok = match(s, i); ok ? tally.hit++ : tally.fa++;
      fx(ok ? 'good' : 'bad'); if (!ok) log.push({ s, i, ok });
      btns[s].classList.add(ok ? 'hit' : 'fa');
      say(ok ? `✓ ${NAMES[s]} match` : `✗ Not a ${NAMES[s].toLowerCase()} match`, ok ? 'good' : 'bad');
    }
    function step() {
      if (i >= 0) {
        const missed = streams.filter(s => match(s, i) && !press[s]);
        missed.forEach(s => { tally.miss++; log.push({ s, i, ok: null }); btns[s].classList.add('miss'); });
        if (missed.length) say(`Missed: that was a ${missed.map(s => NAMES[s].toLowerCase()).join(' + ')} match`, 'warn');
      }
      tiles.forEach(t => t.classList.remove('ghost'));
      i++;
      if (i === len) {
        const total = tally.hit + tally.miss + tally.fa, score = total ? tally.hit / total : 0;
        return api.timeout(() => api.finish({
          practice, coach: coach(n, seq, log),
          stars: practice ? 0 : score >= .9 ? 3 : score >= .75 ? 2 : score >= .6 ? 1 : 0,
          lines: [['Score', `${Math.round(score * 100)}%`], ['Matches caught', `${tally.hit}/${tally.hit + tally.miss}`], ['Wrong taps', tally.fa]],
          hint: `You need 60%. Score = matches caught ÷ (matches + misses + wrong taps).`,
        }), 400);
      }
      for (const s of streams) press[s] = false;
      api.timeout(() => Object.values(btns).forEach(b => b.classList.remove('hit', 'fa', 'miss')), 350);
      info.textContent = `${i + 1} / ${len}`;
      [...beat.children].forEach((d, k) => { d.className = k === i % n ? 'cur' : ''; });
      if (practice) help();
      if (guided && i >= n) tiles[seq.pos[i - n]].classList.add('ghost');
      const t = tiles[seq.pos[i]];
      t.style.background = streams.includes('color') ? COLORS[seq.color[i]] : 'var(--c)';
      t.innerHTML = streams.includes('shape') ? `<svg width="60%" viewBox="0 0 40 40" fill="rgba(255,255,255,.9)">${SHAPES[seq.shape[i]]}</svg>` : '';
      api.timeout(() => { t.style.background = ''; t.innerHTML = ''; }, Math.min(1000, STEP * .45));
      api.timeout(step, STEP);
    }
    // Practice: the last n squares, oldest first. The oldest is the one to compare with.
    function help() {
      strip.replaceChildren(...[...Array(n)].map((_, k) => i - n + k).map((j, k) => h('div', { class: 'nb-ex-step' + (k || j < 0 ? '' : ' cmp') },
        h('div', { class: 'nb-mini' }, ...[...Array(9)].map((_, p) => j >= 0 && seq.pos[j] === p
          ? h('i', { style: { background: streams.includes('color') ? COLORS[seq.color[j]] : 'var(--c)' }, html: streams.includes('shape') ? `<svg viewBox="0 0 40 40" fill="#fff">${SHAPES[seq.shape[j]]}</svg>` : '' }) : h('i'))),
        h('span', { class: 'small muted' }, k ? '' : 'compare'))));
    }
    const box = intro(cfg, p => { practice = p; if (p) { STEP *= 1.3; game.splice(2, 0, strip); } box.replaceWith(...game); started = true; api.timeout(step, 1000); });
    stage.append(box);
    const keys = { a: 'pos', l: 'color', k: 'shape' };
    const onKey = e => keys[e.key] && streams.includes(keys[e.key]) && hit(keys[e.key]);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  },
};
