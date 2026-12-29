import { h, rnd, pick, rand } from '../util.js';
import { fx } from '../fx.js';

const COLORS = ['#4CC9F0', '#FF9F43']; // blue (left), orange (right)
const RULES = {
  color: { cue: 'Color', tint: '#7C9BFF', labels: ['Blue', 'Orange'], side: s => s.color },
  shape: { cue: 'Shape', tint: '#E879F9', labels: ['Circle', 'Square'], side: s => s.shape },
  count: { cue: 'Count', tint: '#4ADE80', labels: ['Odd', 'Even'], side: s => (s.count % 2 === 0 ? 1 : 0) },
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
].slice(5); // hard only: from Quick switch up (app.js shifts saved stars by `dropped`)
const TRIALS = 40;

// log: one entry per card, { ok, late, switched, flip, rule }. Names the situation where most mistakes happened.
export function coach(log) {
  const wrong = log.filter(x => !x.ok), out = [], rate = f => { const a = log.filter(f); return a.length ? a.filter(x => !x.ok).length / a.length : 0; };
  if (!wrong.length) return out;
  const late = wrong.filter(x => x.late).length;
  if (late * 2 > wrong.length) out.push(`${late} of ${wrong.length} mistakes were cards that ran out of time. A quick guess is right half the time, a late card never is.`);
  if (rate(x => x.flip) > rate(x => !x.flip)) out.push(`Flips tripped you: ${Math.round(rate(x => x.flip) * 100)}% wrong on ⇄ cards. Find the normal answer first, then press the other side.`);
  if (rate(x => x.switched) > rate(x => !x.switched)) out.push(`Right after a rule change you were wrong ${Math.round(rate(x => x.switched) * 100)}% of the time. Read the label before the card, every time.`);
  const rules = [...new Set(log.map(x => x.rule))].sort((a, b) => rate(x => x.rule === b) - rate(x => x.rule === a));
  if (rules.length > 1 && rate(x => x.rule === rules[0]) > rate(x => x.rule === rules[1])) out.push(`Weakest rule: ${RULES[rules[0]].cue}. ${RULES[rules[0]].labels[0]} is left, ${RULES[rules[0]].labels[1]} is right.`);
  out.push('Say the rule under your breath when it changes. It keeps the old one from answering for you.');
  return out.slice(0, 3);
}

function shapeSvg(s, color) {
  return s ? `<svg width="44" height="44" viewBox="0 0 44 44"><rect x="4" y="4" width="36" height="36" rx="6" fill="${color}"/></svg>`
    : `<svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="${color}"/></svg>`;
}

export default {
  id: 'switch', name: 'Switch', category: 'Attention', color: '#FF6B6B',
  about: 'Sort each card left or right by the current rule. Rules switch, stack and flip as you level up. Trains focus and mental flexibility.',
  levels: LEVELS, dropped: 5,
  play(stage, lvl, api) {
    const cfg = LEVELS[lvl];
    const cue = h('div', { class: 'sw-cue' });
    const shapes = h('div', { class: 'sw-shapes' });
    const timer = h('div', { class: 'sw-timer' });
    const card = h('div', { class: 'sw-card' }, shapes, timer);
    const btns = [0, 1].map(side => h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); answer(side); } }));
    const dots = h('div', { class: 'prompt' }), combo = h('div', { class: 'sw-combo' });
    stage.classList.add('sw-stage');
    stage.append(h('div', { class: 'sw-head' }, dots, combo), cue, card, h('div', { class: 'sw-btns' }, ...btns));

    let rule = cfg.rules[0], flip = false, stim = null, t0 = 0, trial = 0, correct = 0, rts = [], log = [], switched = false, open = false, run = 0, best = 0;
    const startIn = cfg.labels ? (cfg.rules.length > 1 ? 1400 : 900) : 3500;
    setCue();
    const sides = i => cfg.rules.map(r => RULES[r].labels[i]).join(' · ');
    shapes.innerHTML = cfg.labels ? '<div class="muted">Get ready…</div>'
      : `<div class="muted" style="text-align:center;line-height:2">Remember<br><b>◀ ${sides(0)}</b><br><b>${sides(1)} ▶</b>${cfg.flip ? '<br>⇄ = swap sides' : ''}</div>`;
    api.timeout(next, startIn);

    function setCue() {
      const R = RULES[rule];
      cue.textContent = R.cue + (flip ? ' ⇄' : '');
      cue.style.background = R.tint; card.style.borderColor = R.tint; stage.style.setProperty('--rule', R.tint);
      btns.forEach((b, i) => { b.textContent = cfg.labels ? R.labels[i] : i ? '▶' : '◀'; });
    }
    function next() {
      if (trial === TRIALS) {
        const acc = correct / TRIALS, rt = rts.length ? Math.round(rts.reduce((a, b) => a + b) / rts.length) : 0;
        return api.finish({ stars: acc >= .96 ? 3 : acc >= .9 ? 2 : acc >= .8 ? 1 : 0, lines: [['Accuracy', `${Math.round(acc * 100)}%`], ['Avg. reaction', `${rt} ms`], ['Longest streak', best]], hint: 'You need 80% to pass.', coach: coach(log) });
      }
      switched = trial > 0 && cfg.rules.length > 1 && rand() < cfg.sw;
      if (switched) rule = pick(cfg.rules.filter(r => r !== rule));
      flip = rand() < cfg.flip;
      setCue();
      stim = { color: rnd(2), shape: rnd(2), count: 1 + rnd(4) };
      shapes.innerHTML = shapeSvg(stim.shape, COLORS[stim.color]).repeat(stim.count);
      shapes.classList.remove('deal'); void shapes.offsetWidth; shapes.classList.add('deal');
      timer.style.animation = 'none'; void timer.offsetWidth; timer.style.animation = `drain ${cfg.ms}ms linear both`;
      dots.textContent = `${trial + 1} / ${TRIALS}`;
      t0 = performance.now(); open = true;
      const my = trial;
      api.timeout(() => { if (open && trial === my) answer(-1); }, cfg.ms);
    }
    function answer(side) {
      if (!open) return; open = false;
      const want = RULES[rule].side(stim) ^ (flip ? 1 : 0), ok = side === want;
      if (ok) { correct++; rts.push(performance.now() - t0); run++; best = Math.max(best, run); fx(run % 10 ? 'tap' : 'great'); } else { run = 0; fx('bad'); }
      log.push({ ok, late: side < 0, switched, flip, rule });
      timer.style.animationPlayState = 'paused';
      combo.textContent = run >= 3 ? `${run} in a row` : '';
      combo.classList.toggle('hot', run >= 10);
      if (run >= 3) { combo.classList.remove('bump'); void combo.offsetWidth; combo.classList.add('bump'); }
      card.classList.remove('flash-good', 'flash-bad'); void card.offsetWidth; card.classList.add(ok ? 'flash-good' : 'flash-bad');
      trial++;
      api.timeout(() => { shapes.innerHTML = ''; api.timeout(next, 200); }, 250);
    }
    const onKey = e => { if (e.key === 'ArrowLeft') answer(0); if (e.key === 'ArrowRight') answer(1); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  },
};
