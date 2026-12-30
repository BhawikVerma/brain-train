import { h, icon, starSvg, shuffle, migrateStars, seed, calm } from './util.js';
import { fx, music, toggle, on, initFx } from './fx.js';
import marbleView from './games/marble.js';
import chess from './games/chess.js';
import sudoku from './games/sudoku.js';
import nonogram from './games/nonogram.js';
import unblock from './games/unblock.js';
import sw from './games/switch.js';
import nback from './games/nback.js';
import trail from './games/trail.js';
import digits from './games/digits.js';
import rare from './games/rare.js';
import cats from './games/cats.js';

const GAMES = [chess, sudoku, nonogram, unblock, sw, nback, trail, digits, rare, cats];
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
  S.v = 2;
}
if (S.v === 2) { // v2 -> v3: easy levels removed from the front; level k is now old level k + dropped
  for (const g of GAMES) if (g.dropped && S.stars[g.id]) S.stars[g.id] = S.stars[g.id].slice(g.dropped);
  S.v = 3;
}
save();
const day = (d = new Date()) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD local
const stars = id => S.stars[id] ??= [];
const unlocked = (id, i) => i === 0 || (stars(id)[i - 1] || 0) > 0;
const current = g => { let i = 0; while (i < g.levels.length - 1 && unlocked(g.id, i + 1)) i++; return i; };
const total = id => stars(id).reduce((a, b) => a + (b || 0), 0);
const streak = () => {
  const y = day(new Date(Date.now() - 864e5));
  return S.streak.last === day() || S.streak.last === y ? S.streak.count : 0;
};

function record(id, lvl, n, practice) {
  const s = stars(id), prev = s[lvl] || 0; if (!practice) s[lvl] = Math.max(prev, n);
  const t = day();
  if (S.streak.last !== t) {
    S.streak.count = S.streak.last === day(new Date(Date.now() - 864e5)) ? S.streak.count + 1 : 1;
    S.streak.last = t;
  }
  save();
  return prev;
}

// ---------- ranks ----------
const RANKS = [[0, 'Spark'], [15, 'Signal'], [40, 'Circuit'], [80, 'Network'], [140, 'Cortex'], [220, 'Polymath'], [320, 'Luminary']];
function rank() {
  const all = GAMES.reduce((a, g) => a + total(g.id), 0);
  let i = 0; while (i + 1 < RANKS.length && all >= RANKS[i + 1][0]) i++;
  const next = RANKS[i + 1];
  return { all, name: RANKS[i][1], next: next?.[1], need: next ? next[0] - all : 0, frac: next ? (all - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 };
}

// ---------- workout ----------
let workout = null;
function newWorkout() {
  const cats = new Set(), list = [];
  for (const g of shuffle(GAMES.filter(g => !g.long))) if (!cats.has(g.category) && list.length < 3) { cats.add(g.category); list.push(g); }
  return list.map(g => ({ id: g.id, lvl: current(g) }));
}
let preview = newWorkout();

// ---------- views ----------
const stage = { cleanup: null };
const go = (hash, replace) => replace ? location.replace(hash) : (location.hash = hash);
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function starsRow(n, max = 3, cls = '') {
  return h('span', { class: 'stars ' + cls }, ...Array.from({ length: max }, (_, i) =>
    h('span', { class: 'star' + (i < n ? ' on' : ''), html: starSvg })));
}

function gameIcon(g, size) { return h('span', { class: 'gicon', style: { '--c': g.color } }, icon(g.id, size)); }

// Deterministic 0..1 hash so the sky looks the same every visit (and never touches the seeded RNG).
const hash = str => {
  let x = 2166136261; for (const ch of str) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; // avalanche, else similar keys line up
  return (x >>> 0) / 2 ** 32;
};

// The sky: each game is a spiral cluster, one point per level, lit by the stars you earned there.
function sky() {
  const W = 360, H = 236, NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sky', role: 'img', 'aria-label': 'Star map of your progress' });
  for (let i = 0; i < 70; i++) svg.append(el('circle', { cx: hash('x' + i) * W, cy: hash('y' + i) * H, r: .5 + hash('r' + i) * .7, class: 'dust' }));
  GAMES.forEach((g, gi) => {
    const col = gi % 3, row = Math.floor(gi / 3);
    const cx = 62 + col * 118 + (hash(g.id) - .5) * 24, cy = 40 + row * 74 + (hash(g.id + 'y') - .5) * 10;
    const rot = hash(g.id + 'r') * 6.28, s = stars(g.id);
    const pts = g.levels.map((_, k) => { const a = rot + k * 2.4, r = 3 + 4.4 * Math.sqrt(k); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8]; });
    const lit = pts.filter((_, k) => s[k] > 0);
    const grp = el('g', { class: 'cluster', style: `--c:${g.color}`, tabindex: 0, role: 'link', 'aria-label': `${g.name}: ${total(g.id)} stars` });
    grp.addEventListener('click', () => go('#/g/' + g.id));
    grp.addEventListener('keydown', e => e.key === 'Enter' && go('#/g/' + g.id));
    grp.append(el('circle', { cx, cy, r: 34, class: 'hit' }));
    if (lit.length > 1) grp.append(el('polyline', { points: lit.map(p => p.join(',')).join(' '), class: 'link' }));
    pts.forEach(([x, y], k) => {
      const n = s[k] || 0;
      grp.append(el('circle', { cx: x, cy: y, r: n ? 1.6 + n * .7 : 1.25, class: n ? `on s${n}` : 'off', style: n === 3 ? `animation-delay:${(hash(g.id + k) * 4).toFixed(2)}s` : '' }));
    });
    const label = el('text', { x: cx, y: cy + 34, class: 'sky-label' }); label.textContent = g.name;
    grp.append(label);
    svg.append(grp);
  });
  return svg;
}

const ELSEWHERE = [
  ['Memory Champions', 'Memory techniques with practice games', 'https://memory-training-game-plum.vercel.app/'],
  ['memoryOS', 'Memory palaces and memory tests', 'https://memoryos.com/'],
  ['Krillion', 'Daily guessing game with rare answers', 'https://krillion.io/'],
];

function card(g) {
  const cur = current(g);
  return h('button', { class: 'card', style: { '--c': g.color }, onclick: () => go('#/g/' + g.id) },
    gameIcon(g, 22),
    h('div', { class: 'card-name' }, g.name),
    h('div', { class: 'small muted' }, g.category),
    h('div', { class: 'card-meta' },
      h('span', { class: 'small' }, `Level ${cur + 1} of ${g.levels.length}`),
      h('span', { class: 'small starcount', html: starSvg + total(g.id) })),
    h('div', { class: 'meter thin' }, h('i', { style: { width: `${Math.round(total(g.id) / (g.levels.length * 3) * 100)}%` } })));
}

function home() {
  const done = S.workoutDate === day();
  const s = streak(), R = rank();
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return h('div', { class: 'view home' },
    h('header', { class: 'top' },
      h('div', {}, h('div', { class: 'muted small' }, date), h('h1', {}, 'Brain train')),
      h('div', { class: 'chip' + (s ? ' hot' : ''), title: 'Day streak' }, icon('flame', 18), String(s))),
    h('section', { class: 'sky-card' },
      sky(),
      h('div', { class: 'rank' },
        h('div', {}, h('div', { class: 'rank-name' }, R.name), h('div', { class: 'small muted' }, R.next ? `${R.need} stars to ${R.next}` : 'Top rank reached')),
        h('div', { class: 'rank-stars', html: starSvg + `<b>${R.all}</b>` })),
      h('div', { class: 'meter' }, h('i', { style: { width: `${Math.round(R.frac * 100)}%` } }))),
    h('section', { class: 'hero' },
      h('div', { class: 'hero-title' }, done ? 'Workout done. Another round?' : "Today's workout"),
      h('div', { class: 'small muted' }, '3 games · about 5 minutes'),
      h('div', { class: 'hero-games' }, ...preview.map(w => {
        const g = byId[w.id];
        return h('div', { class: 'hero-game' }, gameIcon(g, 18), h('div', {}, h('div', {}, g.name), h('div', { class: 'small muted' }, g.levels[w.lvl].name)));
      })),
      h('button', { class: 'btn accent', onclick: () => { workout = preview; preview = newWorkout(); go('#/w/0'); } }, done ? 'Play another' : 'Start workout')),
    h('button', { class: 'hero marble-card', onclick: () => go('#/marble') }, gameIcon({ id: 'marble', color: '#FFC62E' }, 22),
      h('span', {}, h('b', {}, 'Marble maze'), h('span', { class: 'small muted' }, 'Tilt the marble through three worlds'))),
    h('div', { class: 'tools fx-row' }, ...['music', 'sound', 'vibration'].map(k => {
      const b = h('button', { class: 'tool', 'aria-pressed': String(on[k]), onclick: () => { toggle(k); b.setAttribute('aria-pressed', String(on[k])); } }, icon(k, 20), k[0].toUpperCase() + k.slice(1));
      return b;
    })),
    h('h2', {}, 'Quick games'),
    h('div', { class: 'grid' }, ...GAMES.filter(g => !g.long).map(card)),
    h('h2', {}, 'Long puzzles'),
    h('div', { class: 'small muted', style: { margin: '-6px 4px 10px' } }, 'About 10 minutes each, so they stay out of the workout.'),
    h('div', { class: 'grid' }, ...GAMES.filter(g => g.long).map(card)),
    h('h2', {}, 'Also worth a visit'),
    h('div', { class: 'links' }, ...ELSEWHERE.map(([name, what, url]) =>
      h('a', { class: 'link-row', href: url, target: '_blank', rel: 'noopener' },
        h('span', {}, h('b', {}, name), h('span', { class: 'small muted' }, what)), icon('ext', 18)))),
    h('p', { class: 'version small muted' }),
  );
}

function levels(g) {
  const cur = current(g);
  return h('div', { class: 'view', style: { '--c': g.color } },
    h('header', { class: 'bar' }, h('button', { class: 'iconbtn', 'aria-label': 'Back', onclick: () => go('#/') }, icon('back'))),
    h('div', { class: 'ghead' }, gameIcon(g, 28),
      h('h1', {}, g.name), h('p', { class: 'muted' }, g.about),
      h('button', { class: 'btn', onclick: () => go(`#/p/${g.id}/${cur}`) }, total(g.id) ? `Continue: level ${cur + 1}` : 'Start')),
    h('div', { class: 'levels' }, ...g.levels.map((l, i) => {
      const open = unlocked(g.id, i);
      return h('button', { class: 'level' + (open ? '' : ' locked') + (i === cur ? ' cur' : ''), disabled: !open, onclick: () => go(`#/p/${g.id}/${i}`) },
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
        wstep != null ? `Workout ${wstep + 1} of 3 · ${g.levels[lvl].name}` : `Level ${lvl + 1} · ${g.levels[lvl].name}`)),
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
      const prev = record(g.id, lvl, res.stars, res.practice);
      if (res.stars) burst(g.color, res.stars);
      fx(res.stars || res.practice ? 'win' : 'lose');
      view.append(result(g, lvl, res, wstep, res.stars > prev && prev > 0));
    },
  };
  const gameCleanup = g.play(body, lvl, api);
  stage.cleanup = () => { timers.forEach(clearTimeout); timers.forEach(clearInterval); gameCleanup?.(); };
  return view;
}

function result(g, lvl, res, wstep, better) {
  const ok = res.stars > 0;
  const hasNext = lvl + 1 < g.levels.length;
  const replay = h('button', { class: 'btn ghost', onclick: () => render() }, ok ? 'Replay this one' : 'Try this one again');
  const fresh = h('button', { class: 'btn ghost', onclick: () => go(`#/p/${g.id}/${lvl}`, true) }, 'New puzzle');
  let primary, row;
  if (wstep != null) {
    const last = wstep + 1 >= workout.length;
    if (last) S.workoutDate = day(), save();
    primary = h('button', { class: 'btn accent', onclick: () => go(last ? '#/' : `#/w/${wstep + 1}`, true) }, last ? 'Finish workout' : 'Next game');
    row = [replay];
  } else if (ok && hasNext) {
    primary = h('button', { class: 'btn', onclick: () => go(`#/p/${g.id}/${lvl + 1}`, true) }, 'Next level');
    row = [replay, fresh];
  } else {
    primary = h('button', { class: 'btn', onclick: () => render() }, ok ? 'Replay this one' : 'Try this one again');
    row = [fresh, h('button', { class: 'btn ghost', onclick: () => go(`#/g/${g.id}`) }, 'All levels')];
  }
  return h('div', { class: 'sheet-wrap' }, h('div', { class: 'sheet', style: { '--c': g.color } },
    h('div', { class: 'sheet-title' }, res.practice ? 'Practice done' : ok ? (res.stars === 3 ? 'Perfect' : 'Level complete') : 'Not quite'),
    better ? h('div', { class: 'badge' }, 'New best') : null,
    res.practice ? null : starsRow(res.stars, 3, 'big'),
    h('div', { class: 'stats' }, ...(res.lines || []).map(([k, v]) => h('div', {}, h('span', { class: 'muted' }, k), h('b', {}, v)))),
    res.note ? h('p', { class: 'small note' }, res.note) : null,
    res.stars < 3 && res.coach?.length ? h('div', { class: 'coach' }, h('b', {}, ok ? 'For the next star' : 'How to get it next time'), h('ul', {}, ...res.coach.map(t => h('li', {}, t)))) : null,
    !ok && res.hint ? h('p', { class: 'small muted' }, res.hint) : null,
    h('div', { class: 'sheet-row' }, ...row),
    primary));
}

// Gold and game-colored sparks from the result sheet. Skipped for reduced motion.
function burst(color, n) {
  if (calm()) return;
  const c = h('canvas', { class: 'burst' }), dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.append(c);
  const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
  const ps = [...Array(30 + n * 25)].map(() => {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 5 + Math.random() * 9;
    return { x: innerWidth / 2, y: innerHeight * .55, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 3, col: Math.random() < .5 ? '#FFD25E' : color, spin: Math.random() * 6 };
  });
  const t0 = performance.now();
  (function frame(t) {
    const k = (t - t0) / 1400;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.vy += .28; p.vx *= .99;
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.fillStyle = p.col;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin + k * 8); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
    }
    if (k < 1) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

// ---------- router ----------
// Play routes carry a seed (#/p/game/level/seed, #/w/step/seed): same seed = same puzzle, so Replay is exact.
// A finished update is shown on the home page, never in the middle of a game.
let stale = false;
const atHome = () => !location.hash.replace(/^#\/?/, '');
const showVersion = async () => { const el = document.querySelector('.version'), k = (await window.caches?.keys?.().catch(() => []) || []).sort((a, b) => a.slice(3) - b.slice(3)).at(-1); if (el && k) el.textContent = 'Version ' + k.replace('bt-', ''); };
function render() {
  if (stale && atHome()) return location.reload();
  stage.cleanup?.(); stage.cleanup = null;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const [r, a, b] = parts, at = r === 'p' ? 3 : r === 'w' ? 2 : 0;
  if (at && !parts[at]) { parts[at] = String(newSeed()); history.replaceState(null, '', '#/' + parts.join('/')); }
  seed(at ? +parts[at] : newSeed());
  let view;
  music(r === 'p' || r === 'g' ? a : r === 'w' ? workout?.[+a]?.id || 'home' : r === 'marble' ? r : 'home');
  if (r === 'g' && byId[a]) view = levels(byId[a]);
  else if (r === 'p' && byId[a] && unlocked(a, +b) && byId[a].levels[+b]) view = play(byId[a], +b);
  else if (r === 'w' && workout?.[+a]) view = play(byId[workout[+a].id], workout[+a].lvl, +a);
  else if (r === 'marble') view = marbleView(() => go('#/'), stage);
  else view = home();
  app.replaceChildren(view); showVersion();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', render);
initFx();
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const sw = navigator.serviceWorker, had = sw.controller;
  sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  sw.addEventListener('controllerchange', () => { if (!had) return showVersion(); stale = true; if (atHome()) location.reload(); });
}
