import { h, icon, rnd, buzz, pulse } from '../util.js';

// Memorize a long number shown in pairs, then type it back. Teaches chunking / the Major system.
const LEVELS = [[12, 12], [14, 13], [16, 14], [18, 15], [20, 16], [22, 17], [24, 18], [28, 20], [32, 22], [40, 26]]
  .map(([n, s]) => ({ n, s, name: `${n} digits`, desc: `${s} seconds to memorize` }));

export default {
  id: 'digits', name: 'Digits', category: 'Memory', color: '#2DD4BF',
  about: 'A long number appears in pairs. Memorize it before time runs out, then type it back. Tip: turn each pair into a picture (07 = a spy, 23 = a basketball jersey) and link the pictures into a story.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { n, s } = LEVELS[lvl], COLOR = this.color;
    const digits = [...Array(n)].map(() => rnd(10));
    const pairs = [...Array(n / 2)].map((_, i) => digits.slice(i * 2, i * 2 + 2).join(''));
    const bar = h('div', { class: 'dg-bar' }, h('i', { style: { animationDuration: `${s}s` } }));
    const show = h('div', { class: 'dg-pairs' }, ...pairs.map(p => h('span', {}, p)));
    const ready = h('button', { class: 'btn', onclick: recall }, "I've got it");
    stage.append(h('div', { class: 'prompt' }, 'Memorize the number'), bar, show, ready);
    pulse([...show.children], COLOR, 40);
    const t0 = Date.now();
    api.timeout(recall, s * 1000);
    let typed = [], recalling = false, done = false;

    function recall() {
      if (recalling) return; recalling = true;
      const studied = Math.min(s, (Date.now() - t0) / 1000);
      const slots = pairs.map(() => h('span', {}, h('b'), h('b')));
      const flat = slots.flatMap(x => [...x.children]);
      const draw = () => flat.forEach((b, i) => { b.textContent = typed[i] ?? ''; b.classList.toggle('cur', i === typed.length); });
      const press = d => {
        if (done) return;
        if (d < 0) typed.pop(); else if (typed.length < n) { typed.push(d); buzz(6); }
        draw();
        if (typed.length === n) { done = true; api.timeout(check, 250); }
      };
      const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0].map(d => h('button', { class: 'key', 'aria-label': d < 0 ? 'Erase' : String(d), onclick: () => press(d) }, d < 0 ? icon('erase', 22) : String(d)));
      stage.replaceChildren(h('div', { class: 'prompt' }, 'Type the number'), h('div', { class: 'dg-pairs dg-in' }, ...slots), h('div', { class: 'pad dg-pad' }, ...keys));
      draw();
      onKey = e => { if (/^\d$/.test(e.key)) press(+e.key); else if (e.key === 'Backspace') press(-1); };
      addEventListener('keydown', onKey);

      function check() {
        removeEventListener('keydown', onKey);
        const right = digits.filter((d, i) => typed[i] === d).length, acc = right / n;
        flat.forEach((b, i) => { b.className = typed[i] === digits[i] ? 'ok' : 'no'; if (typed[i] !== digits[i]) b.dataset.want = digits[i]; });
        acc === 1 ? pulse(flat, COLOR, 15) : buzz([30, 40, 30]);
        api.timeout(() => api.finish({
          stars: acc === 1 ? 3 : acc >= .9 ? 2 : acc >= .75 ? 1 : 0,
          lines: [['Correct digits', `${right}/${n}`], ['Study time', `${studied.toFixed(1)} s`]],
          hint: 'You need 75% in the right places. Say each pair as a word or picture, not as two digits.',
        }), 900);
      }
    }
    let onKey = null;
    return () => onKey && removeEventListener('keydown', onKey);
  },
};
