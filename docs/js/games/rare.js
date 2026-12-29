import { h, pick, fmtTime } from '../util.js';
import { fx } from '../fx.js';
import CATS from './rare-data.js';

// Name as many items in a category as you can. Rarer answers score more.
export const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9+#]/g, '');
export function parse(cat) {
  return cat.tiers.flatMap((t, tier) => t.split(/,\s*/).map(item => {
    const names = item.split('/').map(x => x.trim());
    return { show: names[0], keys: names.map(norm), pts: tier + 1 };
  }));
}
function lev1(a, b) { // true when a and b differ by at most one edit
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
// Exact match first; otherwise one typo is forgiven on words of 5+ letters if it points to exactly one item.
export function find(items, text) {
  const k = norm(text); if (!k) return null;
  const exact = items.find(it => it.keys.includes(k)); if (exact) return exact;
  if (k.length < 5) return null;
  const near = items.filter(it => it.keys.some(x => x.length >= 5 && lev1(x, k)));
  return near.length === 1 ? near[0] : null;
}

export function coach(items, found) {
  const missed = items.filter(x => !found.has(x)), easy = missed.filter(x => x.pts === 1), out = [], by = {};
  for (const x of missed) (by[x.show[0].toUpperCase()] ??= []).push(x);
  const hadLetter = L => [...found].some(x => x.show[0].toUpperCase() === L);
  const [L, list] = Object.entries(by).sort((a, b) => hadLetter(a[0]) - hadLetter(b[0]) || b[1].length - a[1].length)[0] || [];
  if (easy.length >= 3) out.push(`${easy.length} easy ones got away, like ${easy.slice(0, 3).map(x => x.show).join(', ')}. Empty your head of the obvious first, without stopping.`);
  if (L && list.length > 1) out.push(`${hadLetter(L) ? `More were waiting under ${L}` : `Nothing from you under ${L}`}: ${list.slice(0, 4).map(x => x.show).join(', ')}. When you're stuck, walk the alphabet.`);
  out.push("Stuck for 5 seconds? Change the angle: a place you've been, a film, a shop, a person. Each one opens a new drawer.");
  return out;
}

const TIME = 90, TIER = ['Common', 'Uncommon', 'Rare'];
// Target = share of the category's total points, so big and small categories are equally hard.
const LEVELS = [.08, .1, .12, .14, .16, .19, .22, .25, .29, .33].map((f, i) => ({ f, name: ['Scout', 'Seeker', 'Hunter', 'Tracker', 'Collector', 'Curator', 'Expert', 'Scholar', 'Sage', 'Oracle'][i], desc: `Score ${Math.round(f * 100)}% of the category's points in ${TIME} s` }));

export default {
  id: 'rare', name: 'Rare finds', category: 'Recall', color: '#FF5DA2',
  about: `A category appears. Type as many answers as you can in ${TIME} seconds. Common answers score 1, uncommon 2, rare 3. Afterwards you see the rare ones you missed.`,
  levels: LEVELS,
  play(stage, lvl, api) {
    const cat = pick(CATS), items = parse(cat), totalPts = items.reduce((a, x) => a + x.pts, 0);
    const target = Math.max(5, Math.round(totalPts * LEVELS[lvl].f));
    const found = new Set();
    let score = 0, over = false;
    stage.classList.add('top');
    const scoreEl = h('b', {}, '0'), bar = h('div', { class: 'rf-meter' }, h('i'));
    const toast = h('div', { class: 'rf-toast' });
    const input = h('input', { class: 'rf-input', type: 'text', placeholder: 'Type an answer, press Enter', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send' });
    const chips = h('div', { class: 'rf-chips' });
    const form = h('form', { class: 'rf-form', onsubmit: e => { e.preventDefault(); guess(); } }, input, h('button', { class: 'btn', type: 'submit' }, 'Add'));
    stage.append(
      h('div', { class: 'rf-cat' }, cat.q),
      h('div', { class: 'rf-score' }, scoreEl, h('span', { class: 'muted' }, ` / ${target} points to pass`)), bar,
      form, toast, chips,
      h('button', { class: 'btn ghost rf-done', onclick: end }, "I'm done"));
    input.focus();
    const t0 = Date.now();
    api.interval(() => { const left = TIME - (Date.now() - t0) / 1000; api.status(fmtTime(Math.max(0, left))); if (left <= 0) end(); }, 250);
    api.status(fmtTime(TIME));

    function say(text, cls) { toast.textContent = text; toast.className = 'rf-toast show ' + cls; }
    function guess() {
      if (over) return;
      const it = find(items, input.value);
      if (!input.value.trim()) return;
      input.value = '';
      if (!it) { say('Not on the list', 'bad'); fx('bad'); return; }
      if (found.has(it)) { say(`${it.show}: already found`, 'meh'); return; }
      found.add(it); score += it.pts; scoreEl.textContent = score;
      bar.firstChild.style.width = `${Math.min(100, score / (target * 2) * 100)}%`;
      bar.classList.toggle('pass', score >= target);
      chips.prepend(h('span', { class: `rf-chip t${it.pts}` }, it.show, h('small', {}, `+${it.pts}`)));
      say(it.pts === 3 ? `Rare find! ${it.show} +3` : `${it.show} +${it.pts}`, 't' + it.pts);
      fx(it.pts === 3 ? 'great' : 'good');
    }
    function end() {
      if (over) return; over = true; input.blur();
      const missed = items.filter(x => !found.has(x) && x.pts === 3).map(x => x.show);
      const shown = missed.slice(0, 8);
      api.finish({
        stars: score >= target * 1.8 ? 3 : score >= target * 1.4 ? 2 : score >= target ? 1 : 0,
        lines: [['Points', `${score} (needed ${target})`], ['Answers', found.size], ...TIER.map((t, i) => [t, [...found].filter(x => x.pts === i + 1).length])],
        note: shown.length ? `Rare ones you could add next time: ${shown.join(', ')}${missed.length > shown.length ? '…' : ''}` : 'You found every rare answer.',
        coach: coach(items, found),
      });
    }
  },
};
