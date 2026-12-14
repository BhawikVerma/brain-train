import { h, icon, starSvg, shuffle, migrateStars } from './util.js';
import chess from './games/chess.js';
import sudoku from './games/sudoku.js';
import nonogram from './games/nonogram.js';
import unblock from './games/unblock.js';
import sw from './games/switch.js';
import nback from './games/nback.js';

const GAMES = [chess, sudoku, nonogram, unblock, sw, nback];
const byId = Object.fromEntries(GAMES.map(g => [g.id, g]));
const app = document.getElementById('app');

// ---------- storage ----------
const KEY = 'bt';
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { S = {}; }
S.stars ??= {}; S.streak ??= { last: '', count: 0 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
if (!S.v) { // v1 -> v2: every game got more levels; keep earned progress on the matching new levels
  const LAST = {
    chess: [...Array(12)].map((_, c) => 3 * c + 2), unblock: [...Array(7)].map((_, b) => 2 * b + 1),
    sudoku: [0, 2, 4, 6, 8, 10, 12, 14], nonogram: [0, 1, 4, 6, 8, 11, 14],
    switch: [0, 2, 4, 5, 7, 9, 11, 14, 15], nback: [2, 5, 7, 11, 12, 14, 14, 16, 17],
  };
  for (const [id, last] of Object.entries(LAST)) if (S.stars[id]) S.stars[id] = migrateStars(S.stars[id], last);
  S.v = 2; save();
}
const day = (d = new Date()) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD local
const stars = id => S.stars[id] ??= [];
const unlocked = (id, i) => i === 0 || (stars(id)[i - 1] || 0) > 0;
const current = g => { let i = 0; while (i < g.levels.length - 1 && unlocked(g.id, i + 1)) i++; return i; };
const total = id => stars(id).reduce((a, b) => a + (b || 0), 0);
const streak = () => {
  const y = day(new Date(Date.now() - 864e5));
  return S.streak.last === day() || S.streak.last === y ? S.streak.count : 0;
};

function record(id, lvl, n) {
  const s = stars(id); s[lvl] = Math.max(s[lvl] || 0, n);
  const t = day();
  if (S.streak.last !== t) {
    S.streak.count = S.streak.last === day(new Date(Date.now() - 864e5)) ? S.streak.count + 1 : 1;
    S.streak.last = t;
  }
  save();
}

// ---------- workout ----------
let workout = null;
function newWorkout() {
  const cats = new Set(), list = [];
  for (const g of shuffle([...GAMES])) if (!cats.has(g.category) && list.length < 3) { cats.add(g.category); list.push(g); }
  return list.map(g => ({ id: g.id, lvl: current(g) }));
}
let preview = newWorkout();

// ---------- views ----------
const stage = { cleanup: null };
const go = (hash, replace) => replace ? location.replace(hash) : (location.hash = hash);

function starsRow(n, max = 3, cls = '') {
  return h('span', { class: 'stars ' + cls }, ...Array.from({ length: max }, (_, i) =>
    h('span', { class: 'star' + (i < n ? ' on' : ''), html: starSvg })));
}

function gameIcon(g, size) { return h('span', { class: 'gicon', style: { '--c': g.color } }, icon(g.id, size)); }

function home() {
  const done = S.workoutDate === day();
  const s = streak();
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return h('div', { class: 'view home' },
    h('header', { class: 'top' },
      h('div', {}, h('div', { class: 'muted small' }, date), h('h1', {}, 'Brain train')),
      h('div', { class: 'chip' + (s ? ' hot' : ''), title: 'Day streak' }, icon('flame', 18), String(s))),
    h('section', { class: 'hero' },
      h('div', { class: 'hero-label' }, done ? 'Workout done today' : "Today's workout"),
      h('div', { class: 'hero-title' }, done ? 'Nice. Come back tomorrow.' : '3 games · about 5 minutes'),
      h('div', { class: 'hero-games' }, ...preview.map(w => {
        const g = byId[w.id];
        return h('div', { class: 'hero-game' }, gameIcon(g, 18), h('div', {}, h('div', {}, g.name), h('div', { class: 'small faint' }, g.levels[w.lvl].name)));
      })),
      h('button', { class: 'btn accent', onclick: () => { workout = preview; preview = newWorkout(); go('#/w/0'); } }, done ? 'Play another' : 'Start workout')),
    h('h2', {}, 'All games'),
    h('div', { class: 'grid' }, ...GAMES.map(g =>
      h('button', { class: 'card', style: { '--c': g.color }, onclick: () => go('#/g/' + g.id) },
        gameIcon(g, 22),
        h('div', { class: 'card-name' }, g.name),
        h('div', { class: 'small muted' }, g.category),
        h('div', { class: 'card-meta' },
          h('span', { class: 'small' }, `Level ${current(g) + 1}/${g.levels.length}`),
          h('span', { class: 'small starcount', html: starSvg + total(g.id) })))))
  );
}

function levels(g) {
  const cur = current(g);
  return h('div', { class: 'view', style: { '--c': g.color } },
    h('header', { class: 'bar' }, h('button', { class: 'iconbtn', 'aria-label': 'Back', onclick: () => go('#/') }, icon('back'))),
    h('div', { class: 'ghead' }, gameIcon(g, 28),
      h('h1', {}, g.name), h('p', { class: 'muted' }, g.about),
      h('button', { class: 'btn', onclick: () => go(`#/p/${g.id}/${cur}`) }, total(g.id) ? `Continue · Level ${cur + 1}` : 'Start')),
    h('div', { class: 'levels' }, ...g.levels.map((l, i) => {
      const open = unlocked(g.id, i);
      return h('button', { class: 'level' + (open ? '' : ' locked'), disabled: !open, onclick: () => go(`#/p/${g.id}/${i}`) },
        h('span', { class: 'lnum' }, open ? String(i + 1) : icon('lock', 16)),
        h('span', { class: 'ltext' }, h('span', {}, l.name), h('span', { class: 'small muted' }, l.desc)),
        open ? starsRow(stars(g.id)[i] || 0, 3, 'sm') : null);
    }))
  );
}

function play(g, lvl, wstep) {
  const timers = [];
  const status = h('div', { class: 'status' });
  const body = h('div', { class: 'stage' });
  const exit = () => go(wstep != null ? '#/' : `#/g/${g.id}`);
  const view = h('div', { class: 'view play', style: { '--c': g.color } },
    h('header', { class: 'bar' },
      h('button', { class: 'iconbtn', 'aria-label': 'Close', onclick: exit }, icon('close')),
      h('div', { class: 'bar-title' }, h('div', {}, g.name), h('div', { class: 'small muted' },
        wstep != null ? `Workout ${wstep + 1}/3 · ${g.levels[lvl].name}` : `Level ${lvl + 1} · ${g.levels[lvl].name}`)),
      status),
    body);
  let finished = false;
  const api = {
    status: t => { status.textContent = t; },
    timeout: (f, ms) => timers.push(setTimeout(f, ms)),
    interval: (f, ms) => timers.push(setInterval(f, ms)),
    finish: res => {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout); timers.forEach(clearInterval);
      record(g.id, lvl, res.stars);
      view.append(result(g, lvl, res, wstep));
    },
  };
  const gameCleanup = g.play(body, lvl, api);
  stage.cleanup = () => { timers.forEach(clearTimeout); timers.forEach(clearInterval); gameCleanup?.(); };
  return view;
}

function result(g, lvl, res, wstep) {
  const ok = res.stars > 0;
  const hasNext = lvl + 1 < g.levels.length;
  let primary, secondary;
  if (wstep != null) {
    const last = wstep + 1 >= workout.length;
    if (last) S.workoutDate = day(), save();
    primary = h('button', { class: 'btn accent', onclick: () => go(last ? '#/' : `#/w/${wstep + 1}`, true) }, last ? 'Finish workout' : 'Next game');
  } else if (ok && hasNext) {
    primary = h('button', { class: 'btn', onclick: () => go(`#/p/${g.id}/${lvl + 1}`, true) }, 'Next level');
    secondary = h('button', { class: 'btn ghost', onclick: () => render() }, 'Replay');
  } else {
    primary = h('button', { class: 'btn', onclick: () => render() }, ok ? 'Play again' : 'Try again');
    secondary = h('button', { class: 'btn ghost', onclick: () => go(`#/g/${g.id}`) }, 'All levels');
  }
  return h('div', { class: 'sheet-wrap' }, h('div', { class: 'sheet' },
    h('div', { class: 'sheet-title' }, ok ? (res.stars === 3 ? 'Perfect!' : 'Level complete') : 'Not quite'),
    starsRow(res.stars, 3, 'big'),
    h('div', { class: 'stats' }, ...(res.lines || []).map(([k, v]) => h('div', {}, h('span', { class: 'muted' }, k), h('b', {}, v)))),
    !ok && res.hint ? h('p', { class: 'small muted' }, res.hint) : null,
    h('div', { class: 'sheet-btns' }, secondary, primary)));
}

// ---------- router ----------
function render() {
  stage.cleanup?.(); stage.cleanup = null;
  const [r, a, b] = location.hash.replace(/^#\/?/, '').split('/');
  let view;
  if (r === 'g' && byId[a]) view = levels(byId[a]);
  else if (r === 'p' && byId[a] && unlocked(a, +b)) view = play(byId[a], +b);
  else if (r === 'w' && workout?.[+a]) view = play(byId[workout[+a].id], workout[+a].lvl, +a);
  else view = home();
  app.replaceChildren(view);
  window.scrollTo(0, 0);
}
addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
