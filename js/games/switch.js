import { h, rnd, pick } from '../util.js';

const COLORS = ['#4F8FA6', '#E07A5F']; // blue (left), orange (right)
const RULES = {
  color: { cue: 'COLOR', tint: '#5D6B98', labels: ['Blue', 'Orange'], side: s => s.color },
  shape: { cue: 'SHAPE', tint: '#9A6FA6', labels: ['Circle', 'Square'], side: s => s.shape },
  count: { cue: 'COUNT', tint: '#4F9A76', labels: ['Odd', 'Even'], side: s => (s.count % 2 === 0 ? 1 : 0) },
};
const L = (name, desc, rules, o = {}) => ({ name, desc, rules, labels: true, sw: 0.3, flip: 0, ms: 2200, ...o });
const LEVELS = [
  L('Colors', 'Sort by color', ['color'], { ms: 2500 }),
  L('Shapes', 'Sort by shape', ['shape'], { ms: 2500 }),
  L('Counts', 'Sort by odd or even count', ['count'], { ms: 2500 }),
  L('Switch', 'The rule changes. Watch the label', ['color', 'shape'], { sw: .2, ms: 2500 }),
  L('Switch faster', 'Less time per card', ['color', 'shape'], { sw: .25, ms: 2000 }),
  L('Quick switch', 'Rules change more often', ['color', 'shape'], { sw: .4, ms: 2000 }),
  L('Count in', 'A third rule: odd or even count', ['color', 'shape', 'count']),
  L('Count in, faster', 'Three rules, less time', ['color', 'shape', 'count'], { sw: .35, ms: 1800 }),
  L('From memory', 'Button labels hidden', ['color', 'shape'], { labels: false, ms: 2200 }),
  L('Memory sprint', 'No labels, less time', ['color', 'shape'], { labels: false, sw: .4, ms: 1700 }),
  L('Three from memory', 'Three rules, no labels', ['color', 'shape', 'count'], { labels: false, ms: 2000 }),
  L('First flip', '⇄ means swap sides', ['color', 'shape'], { flip: .2, ms: 2400 }),
  L('Flip', 'Swap sides, no labels', ['color', 'shape', 'count'], { labels: false, flip: .2, ms: 2200 }),
  L('Flip often', 'Swaps come more often', ['color', 'shape', 'count'], { labels: false, flip: .35, ms: 2200 }),
  L('Storm', 'Rules and flips, fast', ['color', 'shape', 'count'], { labels: false, flip: .25, sw: .4, ms: 1800 }),
  L('Lightning', 'Everything, fast', ['color', 'shape', 'count'], { labels: false, flip: .25, sw: .4, ms: 1500 }),
  L('Thunder', 'Everything, faster', ['color', 'shape', 'count'], { labels: false, flip: .3, sw: .5, ms: 1300 }),
];
const TRIALS = 40;

function shapeSvg(s, color) {
  return s ? `<svg width="44" height="44" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="6" fill="${color}"/></svg>`
    : `<svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="${color}"/></svg>`;
}

export default {
  id: 'switch', name: 'Switch', category: 'Attention', color: '#E07A5F',
  about: 'Sort each card left or right by the current rule. Rules switch, stack and flip as you level up. Trains focus and mental flexibility.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const cfg = LEVELS[lvl];
    const cue = h('div', { class: 'sw-cue' });
    const shapes = h('div', { class: 'sw-shapes' });
    const card = h('div', { class: 'sw-card' }, shapes);
    const btns = [0, 1].map(side => h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); answer(side); } }));
    const dots = h('div', { class: 'prompt' });
    stage.append(dots, cue, card, h('div', { class: 'sw-btns' }, ...btns));

    let rule = cfg.rules[0], flip = false, stim = null, t0 = 0, trial = 0, correct = 0, rts = [], open = false;
    const startIn = cfg.labels ? (cfg.rules.length > 1 ? 1400 : 900) : 3500;
    setCue();
    const sides = i => cfg.rules.map(r => RULES[r].labels[i]).join(' · ');
    shapes.innerHTML = cfg.labels ? '<div class="muted">Get ready…</div>'
      : `<div class="muted" style="text-align:center;line-height:2">Remember<br><b>◀ ${sides(0)}</b><br><b>${sides(1)} ▶</b>${cfg.flip ? '<br>⇄ = swap sides' : ''}</div>`;
    api.timeout(next, startIn);

    function setCue() {
      const R = RULES[rule];
      cue.textContent = R.cue + (flip ? ' ⇄' : '');
      cue.style.background = R.tint; card.style.borderColor = R.tint;
      btns.forEach((b, i) => { b.textContent = cfg.labels ? R.labels[i] : i ? '▶' : '◀'; });
    }
    function next() {
      if (trial === TRIALS) {
        const acc = correct / TRIALS, rt = rts.length ? Math.round(rts.reduce((a, b) => a + b) / rts.length) : 0;
        return api.finish({ stars: acc >= .96 ? 3 : acc >= .9 ? 2 : acc >= .8 ? 1 : 0, lines: [['Accuracy', `${Math.round(acc * 100)}%`], ['Avg. reaction', `${rt} ms`]], hint: 'You need 80% to pass. Slow down a little. Accuracy matters more than speed.' });
      }
      if (trial > 0 && cfg.rules.length > 1 && Math.random() < cfg.sw) rule = pick(cfg.rules.filter(r => r !== rule));
      flip = Math.random() < cfg.flip;
      setCue();
      stim = { color: rnd(2), shape: rnd(2), count: 1 + rnd(4) };
      shapes.innerHTML = shapeSvg(stim.shape, COLORS[stim.color]).repeat(stim.count);
      dots.textContent = `${trial + 1} / ${TRIALS}`;
      t0 = performance.now(); open = true;
      const my = trial;
      api.timeout(() => { if (open && trial === my) answer(-1); }, cfg.ms);
    }
    function answer(side) {
      if (!open) return; open = false;
      const want = RULES[rule].side(stim) ^ (flip ? 1 : 0), ok = side === want;
      if (ok) { correct++; rts.push(performance.now() - t0); }
      card.classList.remove('flash-good', 'flash-bad'); void card.offsetWidth; card.classList.add(ok ? 'flash-good' : 'flash-bad');
      trial++;
      api.timeout(() => { shapes.innerHTML = ''; api.timeout(next, 200); }, 250);
    }
    const onKey = e => { if (e.key === 'ArrowLeft') answer(0); if (e.key === 'ArrowRight') answer(1); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  },
};
