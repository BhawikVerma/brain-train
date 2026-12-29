import { h, icon, rnd, pulse } from '../util.js';
import { fx } from '../fx.js';

// Memorize a long number shown in pairs, then type it back. Teaches chunking / the Major system.
const LEVELS = [[12, 12], [14, 13], [16, 14], [18, 15], [20, 16], [22, 17], [24, 18], [28, 20], [32, 22], [40, 26]]
  .map(([n, s]) => ({ n, s, name: `${n} digits`, desc: `${s} seconds to memorize` }));

// A picture for every pair, by the Major system: 0 s/z, 1 t/d, 2 n, 3 m, 4 r, 5 l, 6 sh/ch/j, 7 k/g, 8 f/v, 9 p/b (sounds, vowels are free).
export const PEGS = ('sauce suit sun sumo sari sail sash sock sofa soap toes toad tin dam tire towel dish duck dove tub ' +
  'nose net nun gnome winner nail notch neck knife knob mouse mud moon mummy hammer mule match mug movie map ' +
  'rose rat rain ram warrior rail arch rock roof rope lasso light lion lime lawyer lily leash lake leaf lip ' +
  'cheese jet chain jam chair jail judge jug chef ship goose cat coin game car coal cage cake cave cup ' +
  'vase foot fan foam fire fly fish fog fife fob bus boat bone beam bear ball bush book beef pipe').split(' ');
export function coach(pairs, typed) {
  const lost = pairs.map((p, i) => [p, i]).filter(([p, i]) => p !== typed.slice(i * 2, i * 2 + 2).join(''));
  if (!lost.length) return [];
  const out = [], third = pairs.length / 3, mid = lost.filter(([, i]) => i >= third && i < 2 * third).length;
  const moved = lost.filter(([p]) => pairs.some((_, j) => typed.slice(j * 2, j * 2 + 2).join('') === p)).length;
  out.push(`Pictures stick, digits don't. The pairs you lost: ${lost.slice(0, 3).map(([p]) => `${p} = ${PEGS[+p]}`).join(', ')}.`);
  if (moved) out.push(`${moved} of them you did remember, but in the wrong place. Chain them: each picture must do something to the next one.`);
  else if (mid * 2 > lost.length) out.push('The middle went missing, as it does for everyone. Go back to the middle once more in your last seconds.');
  out.push('Where the pictures come from: each digit is a sound. 0 s, 1 t, 2 n, 3 m, 4 r, 5 l, 6 sh, 7 k, 8 f, 9 p. So 42 is r + n: rain.');
  return out;
}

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
        if (d < 0) typed.pop(); else if (typed.length < n) { typed.push(d); fx('tap'); }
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
        if (acc === 1) pulse(flat, COLOR, 15); else fx('bad');
        api.timeout(() => api.finish({
          stars: acc === 1 ? 3 : acc >= .9 ? 2 : acc >= .75 ? 1 : 0,
          lines: [['Correct digits', `${right}/${n}`], ['Study time', `${studied.toFixed(1)} s`]],
          hint: 'You need 75% in the right places.', coach: coach(pairs, typed),
        }), 900);
      }
    }
    let onKey = null;
    return () => onKey && removeEventListener('keydown', onKey);
  },
};
