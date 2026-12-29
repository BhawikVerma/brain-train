import { h, shuffle, pulse } from '../util.js';
import { fx } from '../fx.js';

// Numbers flash on a grid; once hidden, tap their spots in order. A line traces your path.
const COLS = 5, ROWS = 7, ROUNDS = 5;
const L = (k, flash, name, desc) => ({ k, flash, name, desc });
const LEVELS = [
  L(7, 0, '7 numbers', 'They hide when you tap 1'),
  L(8, 0, '8 numbers', 'They hide when you tap 1'),
  L(9, 0, '9 numbers', 'They hide when you tap 1'),
  L(8, 1600, '8 · flash', 'Gone after 1.6 seconds'),
  L(10, 0, '10 numbers', 'They hide when you tap 1'),
  L(9, 1400, '9 · flash', 'Gone after 1.4 seconds'),
  L(11, 0, '11 numbers', 'They hide when you tap 1'),
  L(10, 1200, '10 · flash', 'Gone after 1.2 seconds'),
  L(12, 0, '12 numbers', 'They hide when you tap 1'),
  L(12, 1200, '12 · flash', 'Gone after 1.2 seconds'),
  L(14, 1400, '14 · flash', 'The summit'),
];

// lost: for each failed round, the number you were looking for and whether the tapped cell held another number.
export function coach(k, flash, lost) {
  if (!lost.length) return [];
  const avg = Math.round(lost.reduce((a, x) => a + x.at, 0) / lost.length), mixed = lost.filter(x => x.other).length, out = [];
  out.push(avg <= k / 2 ? `You usually lost it around ${avg}, so the start wasn't solid. Lock in 1 to ${Math.max(3, Math.ceil(k / 2))} first and trust your eyes for the rest.`
    : `You usually lost it around ${avg}, so your start is good. Give your last look to ${avg} to ${k}.`);
  if (mixed) out.push(`${mixed} time${mixed > 1 ? 's' : ''} you tapped the right place at the wrong moment. You had the spots, not the order. Trace the path with your eyes, 1 to ${k}, instead of looking at numbers one by one.`);
  out.push(flash ? "Don't read every number, there's no time. Take in the shape of 1 to 4, then the shape of the rest." : 'No timer until you tap 1. Run the whole path in your head twice before you start.');
  out.push('Split the path into shapes of 3 or 4: a triangle, a hook, a line. Three shapes are easier to hold than ten spots.');
  return out.slice(0, 3);
}

export default {
  id: 'trail', name: 'Number trail', category: 'Memory', color: '#A3E635',
  about: 'Numbers appear scattered on a grid, then vanish. Tap where they were, in order: 1, 2, 3… Five rounds per level. Trains visual working memory.',
  levels: LEVELS,
  play(stage, lvl, api) {
    const { k, flash } = LEVELS[lvl], COLOR = this.color;
    const dots = h('div', { class: 'dots' }, ...[...Array(ROUNDS)].map(() => h('i')));
    const prompt = h('div', { class: 'prompt' });
    const grid = h('div', { class: 'trail board', style: { gridTemplateColumns: `repeat(${COLS},minmax(0,1fr))` } });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${COLS} ${ROWS}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('trail-line');
    const line = document.createElementNS(svg.namespaceURI, 'polyline'); svg.append(line);
    const cells = [...Array(COLS * ROWS)].map((_, i) => h('button', { class: 'tc', 'aria-label': `Cell ${i + 1}`, onpointerdown: e => { e.preventDefault(); tap(i); } }));
    grid.append(...cells, svg);
    stage.append(dots, grid, prompt);
    const rounds = [...Array(ROUNDS)].map(() => shuffle([...cells.keys()]).slice(0, k)); // seeded: Replay repeats the layouts
    const lost = [];
    let round = 0, wins = 0, pos = [], next = 0, hidden = false, open = false;
    start();

    function start() {
      pos = rounds[round]; next = 0; hidden = false; open = true;
      dots.children[round].className = 'cur';
      line.setAttribute('points', '');
      cells.forEach(c => { c.className = 'tc'; c.textContent = ''; });
      pos.forEach((p, n) => { cells[p].className = 'tc num'; cells[p].textContent = n + 1; });
      pulse(pos.map(p => cells[p]), COLOR, 25);
      prompt.textContent = flash ? 'Memorize. They vanish soon.' : 'Memorize, then tap 1 to begin';
      if (flash) { const r = round; api.timeout(() => { if (round === r && open && !hidden) hide(); }, flash); }
    }
    function hide() {
      hidden = true;
      pos.forEach((p, n) => { if (n >= next) { cells[p].textContent = ''; cells[p].className = 'tc hid'; } });
      prompt.textContent = 'Tap them in order';
    }
    function tap(i) {
      if (!open) return;
      if (!hidden) { if (flash || i !== pos[0]) return; hide(); }
      if (i === pos[next]) {
        cells[i].className = 'tc done'; cells[i].textContent = next + 1; next++; fx('tap');
        line.setAttribute('points', pos.slice(0, next).map(p => `${p % COLS + .5},${Math.floor(p / COLS) + .5}`).join(' '));
        if (next === k) end(true);
      } else if (!cells[i].classList.contains('done')) end(false, i);
    }
    function end(ok, wrong) {
      open = false; if (ok) { wins++; fx('great'); } else { fx('bad'); lost.push({ at: next + 1, other: pos.includes(wrong) }); }
      dots.children[round].className = ok ? 'ok' : 'no';
      if (!ok) {
        pos.forEach((p, n) => { if (n >= next) { cells[p].className = 'tc miss'; cells[p].textContent = n + 1; } });
        cells[wrong].classList.add('bad');
        prompt.textContent = `That was not ${next + 1}. Here is where everything was.`;
      } else { prompt.textContent = 'Perfect round'; pulse(pos.map(p => cells[p]), COLOR, 20); }
      round++;
      api.timeout(() => {
        if (round < ROUNDS) return start();
        api.finish({
          stars: wins >= 5 ? 3 : wins >= 4 ? 2 : wins >= 3 ? 1 : 0, lines: [['Perfect rounds', `${wins}/${ROUNDS}`], ['Numbers', k]],
          hint: 'You need 3 of 5.', coach: coach(k, flash, lost),
        });
      }, ok ? 700 : 1800);
    }
  },
};
