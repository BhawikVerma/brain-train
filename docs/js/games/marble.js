import { h, icon, fmtTime, calm } from '../util.js';
import { fx, clink, roll } from '../fx.js';
import { VIEW, R, HOLE, BLAST, FUSE, SHIELD, LIFT, CRACK, FREEZE, EFFECTS, DEFAULTS, down, slope, world, step } from './marble-physics.js';
import { LEVELS, WORLDS, PER } from './marble-levels.js';
import { MARBLES, Ball, paintBoard, brickTop, belt, hole, rangoli, flag, star, crate, pot, butterfly, beam, cloud, flash, chunk, scorch, springSide, springTop, gate, thinIce, crystal, portal, PORTALS, ghost, lantern, LAMPS, glow, lava, vent, fire, brazier, thinCrust, token, twister, TONES } from './marble-art.js';

const KEY = 'bt-marble', DT = 1 / 240, PREVIEW = 2.6, TALL = 10.5; // TALL: cells from top to bottom of the screen
const WALL = 9, LEAN = .026; // walls are a stack of WALL slices; LEAN is how much the top one grows with perspective
const SLIDERS = [
  ['board', 'Board size', 30, 200, 5, v => `${v} cm`, 'Bigger is slower'],
  ['friction', 'Friction', 0, 60, 1, v => String(v), 'Higher stops sooner'],
  ['bounce', 'Bounce', 0, 90, 5, v => `${v}%`, 'Speed kept off walls'],
];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), any = a => a[Math.floor(Math.random() * a.length)];

export default function marbleView(exit, stage) {
  const saved = load();
  if (saved.map !== 5) { if (!(saved.map > 1)) saved.cfg = null; for (const k of ['flag', 'used', 'falls', 'best']) delete saved[k]; saved.map = 5; saved.level = 0; saved.runs = {}; } // new mazes: old flags and times no longer fit
  const cfg = { ...DEFAULTS, ...saved.cfg };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  let level, run, w, used, base; // run: what is saved for this level {flag, used, falls, best}
  function load1(i) { level = LEVELS[i] ? i : 0; saved.level = level; run = saved.runs[level] ||= {}; w = world(LEVELS[level].map, run.flag); used = run.used || 0; base = run.falls || 0; }
  load1(saved.level);
  let phase = 'wait', since = 0, last = 0, acc = 0, raf = 0, lock = null, seen = false, clock = 0;
  let raw = null, d = null, flat = null, still = 0, tilt = [0, 0], lean = [0, 0], shake = 0, born = 0, raised = w.flag ? 1 : 0, sunk = 0;
  let sprung = {}, mini = null, scars = [], flashed = 0, layers = null, layerQ = 0, sharp = 2.5, slow = 0, cam = null, bits = [];
  let kind = MARBLES.find(m => m.id === saved.marble) || MARBLES[0], ball = new Ball(kind);
  const keys = new Set();

  // ---------- screen ----------
  const cv = h('canvas', { class: 'mz-cv', role: 'img', 'aria-label': 'Marble maze' }), ctx = cv.getContext('2d', { alpha: false });
  const time = h('div', { class: 'mz-time' }, fmtTime(used)), toast = h('div', { class: 'mz-toast', 'aria-live': 'polite' });
  const card = h('div', { class: 'mz-card' });
  const root = h('div', { class: 'mz' }, cv, h('button', { class: 'mz-pause', 'aria-label': 'Pause', onclick: () => pause() }, h('i'), h('i')), time, toast, card);
  const previews = MARBLES.map(k => new Ball(k)); previews.forEach(p => p.paint());
  const picker = h('div', { class: 'mz-pick', role: 'group', 'aria-label': 'Your marble' }, ...MARBLES.map((k, i) => {
    previews[i].cv.setAttribute('aria-hidden', 'true');
    return h('button', { 'aria-pressed': String(k === kind), onclick: e => {
      kind = k; ball = new Ball(k); saved.marble = k.id; save(); clink(.6);
      [...picker.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    } }, previews[i].cv, h('span', {}, k.name));
  }));
  const tune = h('div', { class: 'mz-tune', hidden: true }, ...SLIDERS.map(([k, name, min, max, st, fmt, tip]) => {
    const out = h('b', {}, fmt(cfg[k]));
    return h('label', {}, h('span', {}, h('b', {}, name), out), h('input', { type: 'range', min, max, step: st, value: cfg[k], oninput: e => { cfg[k] = +e.target.value; out.textContent = fmt(cfg[k]); saved.cfg = cfg; save(); } }), h('small', {}, tip));
  }));
  const levels = h('div', { class: 'mz-levels', role: 'group', 'aria-label': 'Level' });
  function show(title, text, ...buttons) {
    tune.hidden = true; picker.hidden = false;
    const at = Math.floor(level / PER), next = (at + 1) % WORLDS.length;
    levels.replaceChildren(h('button', { class: 'world', 'aria-label': `World ${at + 1}, ${WORLDS[at]}. Go to ${WORLDS[next]}`, onclick: () => { const all = LEVELS.map((l, i) => i).slice(next * PER, next * PER + PER); open(all.find(i => !saved.runs[i]?.best) ?? all[0]); } }, h('b', {}, WORLDS[at] + ' ›'), h('small', {}, `World ${at + 1} of ${WORLDS.length}`)), ...LEVELS.map((l, i) => {
      if (Math.floor(i / PER) !== at) return ''; const best = saved.runs[i]?.best; return h('button', { 'aria-pressed': String(i === level), 'aria-label': `Level ${i % PER + 1}, ${l.name}${best ? ', best ' + fmtTime(best) : ''}`, onclick: () => open(i) }, h('b', {}, String(i % PER + 1)), h('small', {}, best ? fmtTime(best) : 'new')); }));
    card.replaceChildren(h('h1', {}, title), h('p', {}, text), levels, picker, tune, h('div', { class: 'mz-btns' }, ...buttons));
    card.hidden = false; roll(0);
  }
  const btn = (name, f, main) => h('button', { class: main ? 'main' : '', onclick: f }, name);
  const tuneBtn = () => btn('Tune', () => { tune.hidden = !tune.hidden; picker.hidden = !tune.hidden; });
  function hint(text) { toast.textContent = text; toast.classList.remove('on'); void toast.offsetWidth; toast.classList.add('on'); }

  // ---------- tilt ----------
  const turned = () => root.classList.contains('turn'); // upright window: the page itself is rotated instead
  const onTilt = e => { if (e.beta == null) return; seen = true; raw = [e.beta, e.gamma]; };
  function sense(dt) {
    if (raw) { // light smoothing (40 ms) takes the sensor's jitter out without feeling late
      const now = down(...raw), k = 1 - Math.exp(-dt / .04);
      still = d && Math.hypot(...now.map((v, i) => v - d[i])) < .012 ? still + dt : 0; // seconds without turning faster than about 15 degrees per second
      d = d ? d.map((v, i) => v + (now[i] - v) * k) : now;
      if (!flat && phase === 'play') setFlat(); // the sensor woke up late
      const s = flat ? slope(d, flat) : [0, 0], a = ((screen.orientation?.angle || 0) + (turned() ? 90 : 0)) * Math.PI / 180;
      tilt = [s[0] * Math.cos(a) + s[1] * Math.sin(a), s[1] * Math.cos(a) - s[0] * Math.sin(a)];
    } else { const p = (a, b) => ((keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0)) * Math.sin(Math.PI / 12); tilt = [p('ArrowRight', 'ArrowLeft'), p('ArrowDown', 'ArrowUp')]; }
    const k = 1 - Math.exp(-dt / .09); lean = lean.map((v, i) => v + (clamp(tilt[i], -.5, .5) - v) * k);
  }
  const setFlat = () => { flat = d; };
  // Shows the tilt the game feels, so a wrong "flat" is visible, and sets it right with one tap.
  const dot = h('i'), bubble = h('button', { class: 'mz-level', 'aria-label': 'Set flat: how you hold the phone now', onclick: () => { setFlat(); fx('tap'); hint('This is flat now'); } }, dot);
  // Small map in the corner: the lanes, you and the goal.
  const map = h('canvas', { class: 'mz-map', role: 'img', 'aria-label': 'Map of the maze' }), mc = map.getContext('2d');
  const mapBtn = h('button', { class: 'mz-mapbtn', 'aria-label': 'Map', 'aria-pressed': String(!saved.noMap), onclick: () => { saved.noMap = !saved.noMap; save(); map.hidden = saved.noMap; mapBtn.setAttribute('aria-pressed', String(!saved.noMap)); fx('tap'); }, html: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg>' });
  map.hidden = !!saved.noMap; root.append(bubble, mapBtn, map);
  function drawMap() {
    map.classList.toggle('on', phase === 'play'); // the overview at the start needs the whole screen
    if (saved.noMap || phase !== 'play') return;
    const p = 3, q = Math.min(230 / w.w, 124 / w.h) * p; // 3 pixels per point keeps it sharp
    if (!mini) {
      map.width = Math.round(w.w * q); map.height = Math.round(w.h * q); map.style.width = map.width / p + 'px'; map.style.height = map.height / p + 'px';
      mini = document.createElement('canvas'); mini.width = map.width; mini.height = map.height; const g = mini.getContext('2d'); g.scale(q, q);
      g.fillStyle = '#17524E'; g.fillRect(0, 0, w.w, w.h); g.fillStyle = '#F8E7C3';
      w.t.forEach((row, y) => row.forEach((c, x) => { if (!'#BX'.includes(c)) g.fillRect(x - .02, y - .02, 1.04, 1.04); }));
      g.fillStyle = '#F0803C'; w.t.forEach((row, y) => row.forEach((c, x) => { if (c === '~') g.fillRect(x, y, 1, 1); }));
      w.t.forEach((row, y) => row.forEach((c, x) => { if (c === 'G') mini.goal = [x + .5, y + .5]; if (PORTALS[c]) { g.fillStyle = `rgb(${PORTALS[c][0]})`; g.strokeStyle = PORTALS[c][1]; g.lineWidth = .4; g.beginPath(); g.arc(x + .5, y + .5, .85, 0, 7); g.fill(); g.stroke(); } }));
    }
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.drawImage(mini, 0, 0); mc.scale(q, q);
    const dot2 = (x, y, r, c, line) => { mc.fillStyle = c; mc.strokeStyle = line; mc.lineWidth = r * .4; mc.beginPath(); mc.arc(x, y, r, 0, 7); mc.fill(); mc.stroke(); }, u = 4.6 * p / q, [gx, gy] = mini.goal;
    mc.globalAlpha = 1 - clock % 1.4 / 1.4; mc.strokeStyle = '#E2452B'; mc.lineWidth = u * .35; mc.beginPath(); mc.arc(gx, gy, u * (1 + clock % 1.4), 0, 7); mc.stroke(); mc.globalAlpha = 1;
    dot2(gx, gy, u, '#FFB52E', '#B3321A'); for (const g of w.ghosts) if (g.awake) dot2(g.x, g.y, u * .9, '#FFFFFF', '#6A4BC4'); dot2(w.x, w.y, u, '#1B9A5B', '#FFFFFF');
  }

  // Once, when the game opens: the screen turns and Android shows its "swipe to exit" note before play, not during it.
  async function full() {
    if (document.fullscreenElement) return;
    try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch {}
    if (phase === 'gone') { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); return; }
    try { await screen.orientation?.lock?.('landscape'); } catch {}
  }
  async function begin() {
    // iPhones ask first; it only works from a tap.
    try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch {}
    addEventListener('deviceorientation', onTilt);
    await full(); if (phase === 'gone') return;
    awake(); card.hidden = true; root.classList.add('live'); phase = 'preview'; since = 0; fx('tap');
  }
  // Nobody touches the screen while tilting, so it would switch itself off.
  async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }
  function pause() {
    if (phase !== 'play' && phase !== 'preview') return;
    phase = 'pause'; root.classList.remove('live');
    show('Paused', 'How you hold the phone when you continue counts as flat. The round button at the top right resets it any time.', btn('Continue', begin2, true), tuneBtn(), btn('Start over', restart), btn('Leave', exit));
  }
  const begin2 = () => { flat = null; begin().then(() => { since = PREVIEW - .8; }); };
  const onVisible = () => { last = 0; if (document.hidden) pause(); };
  const onFull = () => { if (!document.fullscreenElement) pause(); };
  function restart() {
    run.flag = null; run.used = run.falls = 0; open(level); begin();
  }
  // Puts a level on the table and shows its start card.
  function open(i) {
    load1(i); save(); root.classList.remove('live'); phase = 'wait'; since = 0; layers = cam = null; mini = null; bits = []; scars = []; sprung = {}; sunk = 0; raised = run.flag ? 1 : 0; time.textContent = fmtTime(used);
    show(LEVELS[level].name, run.flag ? 'Your marble is waiting at the last flag.' : 'Hold the phone the way you like to play. That counts as flat.', btn(run.flag ? 'Continue' : 'Start', begin, true), ...(run.flag ? [btn('Start over', restart)] : []), tuneBtn(), btn('Leave', exit));
  }

  // ---------- events and particles ----------
  const bit = (x, y, o) => bits.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 6, size: .08, life: .6, age: 0, spin: Math.random() * 6, color: '#fff', ...o });
  function spray(x, y, n, v, o) { if (calm()) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random() * .7), q = typeof o === 'function' ? o(i) : o; bit(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, ...q }); } }
  const dust = () => ({ color: isHot() ? '#6B5A57' : isNight() ? '#CFC4E8' : isCold() ? '#FFFFFF' : '#D9B27C', size: .1 + Math.random() * .12, life: .45, g: 0, soft: true, low: true });
  function on(what, v) {
    if (what === 'hit') { clink(v); if (v > .35) { spray(w.x, w.y, 4, 1.2, dust); shake = Math.max(shake, Math.min(.05, v * .03)); } return; }
    if (what === 'boom') {
      fx('boom'); mini = null; shake = .45; flashed = .12;
      const x = v.x + .5, y = v.y + .5, few = calm() ? .4 : 1, r = Math.random, ring = (n, f) => { for (let i = 0; i < n * few; i++) { const a = (i + r()) / (n * few) * 6.283; f(Math.cos(a), Math.sin(a)); } };
      scars.push({ x, y, at: clock });
      bit(x, y, { type: 'flash', life: .13 });
      bit(x, y, { ring: BLAST, life: .4, color: '#FFF3D0' });
      // Fire in the middle, smoke rolling out and up after it, dust hugging the floor.
      ring(13, (a, b) => bit(x + a * .2, y + b * .2, { type: 'puff', vx: a * (1.5 + r() * 3), vy: b * (1.5 + r() * 3), size: .5 + r() * .4, life: .75 + r() * .45, cool: 1, g: 0, vz: .5 }));
      ring(16, (a, b) => bit(x + a * r() * .5, y + b * r() * .5, { type: 'puff', vx: a * (.6 + r() * 1.6), vy: b * (.6 + r() * 1.6), size: .34 + r() * .36, life: .8 + r() * .8, cool: .95, g: 0, vz: .9 }));
      ring(18, (a, b) => bit(x + a * .5, y + b * .5, { type: 'puff', vx: a * (6 + r() * 2), vy: b * (6 + r() * 2), size: .16 + r() * .16, life: .5 + r() * .35, cool: .2, from: .8, g: 0, low: true }));
      ring(26, (a, b) => bit(x, y, { type: 'spark', vx: a * (6 + r() * 9), vy: b * (6 + r() * 9), life: .25 + r() * .4, g: 0 }));
      const lump = (cx, cy, n, tone, long) => { for (let i = 0; i < n * few; i++) { const px = cx + (r() - .5) * .8, py = cy + (r() - .5) * .8, d = Math.hypot(px - x, py - y) || 1, q = 2 + r() * 4; bit(px, py, { type: 'chunk', vx: (px - x) / d * q, vy: (py - y) / d * q, vz: 2 + r() * 3.5, size: .16 + r() * .24, life: 1.6 + r() * 1.4, tone, long, seed: Math.floor(r() * 99), turn: (r() - .5) * 16 }); } };
      lump(x, y, 9, ['#5E3517', '#A86B34', '#D69A5C'], 1.9);
      for (const [bx, by] of v.broke) lump(bx + .5, by + .5, 11, ['#7A3A22', '#C96F48', '#EBA57F'], 1.2);
      return;
    }
    if (what === 'portal') { born = 0; fx('good'); spray(w.x, w.y, 22, 3, () => ({ color: any([`rgb(${PORTALS[v][0]})`, '#FFFFFF']), size: .1, life: .5, g: 0, soft: true })); return; }
    if (what === 'ghost') { fx('bad'); hint('A ghost is after you!'); return; }
    if (what === 'burn') { spray(w.x, w.y, 20, 2.4, () => ({ color: any(['#FFF3C4', '#FFC53D', '#F2762B']), size: .11, life: .7, vz: 2 + Math.random() * 2, g: 3, soft: true })); hint(v === '~' ? 'Too hot!' : 'Burnt by a fire jet'); return; }
    if (what === 'caught') { hint('The ghost got you'); return; }
    if (what === 'crack') { clink(.5); spray(w.x, w.y, 4, 1.6, () => ({ color: '#E8F7FF', size: .06, life: .3, g: 0, soft: true, low: true })); return; }
    if (what === 'spring') { sprung[v] = clock; clink(1); fx('good'); shake = Math.max(shake, .12); spray(w.x, w.y, 10, 3, () => ({ color: any(['#FFF3D0', '#FF7A55', '#FFC53D']), size: .09, life: .35, g: 0, soft: true })); return; }
    fx({ lift: 'bad', drop: 'tap', dizzy: 'bad', heavy: 'bad', smoke: 'bad', light: 'great', fuse: 'tap', fall: 'bad', respawn: 'tap', flag: 'great', shield: 'great', goal: 'win' }[what]);
    const party = (x, y, n) => spray(x, y, n, 3.6, () => ({ color: any(['#E8452F', '#FFC53D', '#2FA097', '#E8468A', '#FFF3D0']), size: .1 + Math.random() * .08, vz: 3 + Math.random() * 3, g: 7, life: 1 + Math.random() * .6 }));
    if (what === 'flag') { run.flag = w.flag; raised = 0; party(w.flag[0] + .5, w.flag[1] - .3, 26); hint('Checkpoint saved'); }
    if (what === 'fuse') hint('Run!');
    if (what === 'shield') { party(w.x, w.y, 16); hint(`Nothing can hurt you for ${SHIELD} seconds`); }
    if (what === 'lift') hint('Caught by the tornado');
    if (what === 'drop') { born = 0; hint('Where are you now?'); spray(w.x, w.y, 14, 2, dust); }
    if (TONES[what]) { spray(w.x, w.y, 18, 2.6, () => ({ color: any(TONES[what]), size: .12, life: .6, g: 0, soft: true })); hint({ dizzy: 'Dizzy! Your tilt is reversed', heavy: 'Heavy! The marble is slow to get going', light: 'Light! The marble speeds up fast', smoke: 'Smoke! Roll carefully' }[what]); }
    if (what === 'respawn') { born = 0; mini = null; scars = scars.filter(c => w.t[Math.floor(c.y)][Math.floor(c.x)] !== 'T'); }
    if (what === 'flag' || what === 'fall') { run.used = used + w.time; run.falls = base + w.falls + (what === 'fall' ? 1 : 0); save(); }
    if (what === 'goal') {
      const t = used + w.time, best = run.best && run.best < t ? run.best : t, more = LEVELS[level + 1], falls = base + w.falls;
      run.best = best; run.flag = null; run.used = run.falls = 0; save(); phase = 'done'; sunk = .001; roll(0); party(w.x, w.y, 70);
      setTimeout(() => { if (phase !== 'done') return; root.classList.remove('live'); show(more ? 'You made it out' : 'You beat the volcano', `${fmtTime(t)} with ${falls} ${falls === 1 ? 'fall' : 'falls'}. Best: ${fmtTime(best)}.`, ...(more ? [btn('Next level', () => { open(level + 1); begin(); }, true)] : []), btn('Play again', restart, !more), btn('Leave', exit)); }, 1500);
    }
  }

  // ---------- drawing ----------
  const place = () => WORLDS[Math.floor(level / PER)], isCold = () => place() === 'Ice palace', isNight = () => place() === 'Night bazaar', isHot = () => place() === 'Volcano temple';
  const spot = glow(), lamps = LAMPS.map(glow), dark = document.createElement('canvas'), dx = dark.getContext('2d');
  // A dark sheet with holes of light in it, drawn small because it is soft anyway. lights: [x, y, radius, strength].
  function gloom(s, cx, cy, W, H, fill, lights) {
    const f = .25;
    if (dark.width !== Math.ceil(W * f) || dark.height !== Math.ceil(H * f)) { dark.width = Math.ceil(W * f); dark.height = Math.ceil(H * f); }
    dx.setTransform(1, 0, 0, 1, 0, 0); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, dark.width, dark.height); dx.fillStyle = fill; dx.fillRect(0, 0, dark.width, dark.height); dx.globalCompositeOperation = 'destination-out';
    for (const [x, y, r, a] of lights) { const X = (W / 2 + (x - cx) * s) * f, Y = (H / 2 + (y - cy) * s) * f, q = r * s * f; if (X < -q || Y < -q || X > dark.width + q || Y > dark.height + q) continue; dx.globalAlpha = a; dx.drawImage(spot, X - q, Y - q, q * 2, q * 2); }
    dx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(dark, 0, 0, cv.width, cv.height);
  }
  function nightfall(s, cx, cy, W, H) {
    const k = phase === 'play' || phase === 'pause' || phase === 'done' ? 1 : clamp((since - 1.5) / (PREVIEW - 1.5), 0, 1);
    const [mx, my] = pose(), lights = [[mx, my, 5.2, 1]];
    for (const [x, y] of layers.pots) lights.push([x, y, 2.6 + Math.sin(clock * 3 + x * 5) * .1, .8]);
    cells2((c, x, y) => { if (c === 'G') lights.push([x + .5, y, 2.8, .9]); else if (PORTALS[c]) lights.push([x + .5, y + .5, 2, .8]); else if (c === 'F') lights.push([x + .5, y + .5, w.flag?.[0] === x && w.flag?.[1] === y ? 2.6 : 1.2, .7]); else if (c === '*' || EFFECTS[c]) lights.push([x + .5, y + .5, 1.3, .7]); });
    for (const g of w.ghosts) lights.push([g.x, g.y, 1.7, .7]); for (const u of w.fuses) lights.push([u.x + .5, u.y + .5, 3, .8]); for (const b of scars) if (clock - b.at < .8) lights.push([b.x, b.y, 7 * (1 - (clock - b.at)), 1]);
    gloom(s, cx, cy, W, H, `rgba(11,5,40,${.3 + .5 * k})`, lights);
    ctx.globalCompositeOperation = 'lighter'; const m = cv.width / W; // coloured light around every lantern
    for (const [x, y, n] of layers.pots) { const X = (W / 2 + (x - cx) * s) * m, Y = (H / 2 + (y - cy) * s) * m, q = (1.9 + Math.sin(clock * 3 + x * 5) * .08) * s * m; if (X < -q || Y < -q || X > cv.width + q || Y > cv.height + q) continue; ctx.globalAlpha = .34; ctx.drawImage(lamps[n], X - q, Y - q, q * 2, q * 2); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function cells2(f) { w.t.forEach((row, y) => row.forEach((c, x) => f(c, x, y))); }
  function draw(dt) {
    const cold = isCold(), night = isNight(), hot = isHot(), ink = hot ? '20,8,10' : night ? '12,6,40' : cold ? '28,58,104' : '82,42,14';
    const W = root.clientWidth, H = root.clientHeight, dpr = Math.min(devicePixelRatio || 1, sharp);
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const near = H / TALL, q = Math.min(96, Math.ceil(near * dpr), Math.floor(Math.sqrt(13e6 / ((w.w + 10) * (w.h + 10))))); // big mazes get coarser tiles, or the phone runs out of memory
    if (!layers || q !== layerQ) { layers = paintBoard(w, q, WORLDS[Math.floor(level / PER)]); layerQ = q; }
    // Preview: the whole maze for a moment, then down to the marble.
    const fit = Math.min(W / (w.w + .6), H / (w.h + .6));
    const z = phase === 'wait' ? 0 : phase === 'preview' ? clamp((since - 1.5) / (PREVIEW - 1.5), 0, 1) : 1, e = z * z * (3 - 2 * z);
    const s = fit * (near / fit) ** e, vw = W / s, vh = H / s, edge = (p, size, view) => size + 1.6 <= view ? size / 2 : clamp(p, view / 2 - .8, size - view / 2 + .8);
    // Lean towards a lit crate or a fresh blast close by, so you run from something you can see.
    const blast = [...w.fuses.map(f => [f.x + .5, f.y + .5]), ...scars.filter(c => clock - c.at < 1.3).map(c => [c.x, c.y])].find(([x, y]) => Math.hypot(x - w.x, y - w.y) < 6);
    const pull = a => blast ? clamp((blast[a] - [w.x, w.y][a]) * .45, -1.9, 1.9) : 0;
    const goal = [edge(w.x + pull(0) + clamp(w.vx * .16, -1.4, 1.4), w.w, vw), edge(w.y + pull(1) + clamp(w.vy * .16, -.8, .8), w.h, vh)];
    const k = phase === 'play' && cam ? 1 - Math.exp(-dt / .16) : 1; // the camera glides after the marble and looks a little ahead
    cam = cam ? { x: mix(cam.x, goal[0], k), y: mix(cam.y, goal[1], k) } : { x: goal[0], y: goal[1] };
    shake *= Math.exp(-dt * 9);
    const jx = calm() ? 0 : (Math.random() - .5) * shake, jy = calm() ? 0 : (Math.random() - .5) * shake, cx = cam.x + jx, cy = cam.y + jy;
    // Height above the floor (0..1 = wall height) moves things outward from the screen's middle and along the tilt.
    const at = z1 => { const m = s * dpr * (1 + LEAN * z1); ctx.setTransform(m, 0, 0, m, W * dpr / 2 - cx * m + lean[0] * .24 * z1 * s * dpr, H * dpr / 2 - cy * m + (lean[1] * .24 - .07) * z1 * s * dpr); };
    const put = ({ c, m, q: own }, z1) => { at(z1); ctx.drawImage(c, -m, -m, c.width / own, c.height / own); };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = hot ? '#D9480F' : night ? '#3F3570' : cold ? '#E6F0F7' : '#245A3F'; ctx.fillRect(0, 0, cv.width, cv.height);
    put(layers.floor, 0);

    const x0 = Math.floor(cx - vw / 2) - 1, x1 = Math.ceil(cx + vw / 2) + 1, y0 = Math.floor(cy - vh / 2) - 1, y1 = Math.ceil(cy + vh / 2) + 2;
    const cells = f => { for (let y = Math.max(0, y0); y < Math.min(w.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w.w, x1); x++) f(w.t[y][x], x, y); };
    for (const c of scars) scorch(ctx, c.x, c.y, clock - c.at);
    const crates = [], flags = [], bricks = [], springs = [];
    cells((c, x, y) => {
      if (c === 'o') hole(ctx, x + .5, y + .5, HOLE, lean[0] + (cx - x) * -.02, lean[1] + (cy - y) * -.02 - .1, hot ? 'hot' : cold || night);
      else if (c === '~') lava(ctx, x, y, clock);
      else if (c === 'V') vent(ctx, x, y, clock, w.jets.find(j => j.x === x && j.y === y));
      else if (PORTALS[c]) portal(ctx, x + .5, y + .5, clock, c);
      else if ('<>^v'.includes(c)) belt(ctx, w, x, y, c, clock);
      else if (c === 'G') rangoli(ctx, x + .5, y + .5, clock);
      else if (c === '*') star(ctx, x + .5, y + .5, clock);
      else if (c === 't') (hot ? thinCrust : thinIce)(ctx, x, y, w.thin.find(t => t.x === x && t.y === y)?.age || 0, CRACK, FREEZE, clock);
      else if (EFFECTS[c]) token(ctx, x + .5, y + .5, clock, EFFECTS[c].name);
      else if (c === 'B') springs.push([x, y]);
      else if (c === 'T') crates.push([x, y]); else if (c === 'X') bricks.push([x, y]); else if (c === 'F') flags.push([x, y]);
    });
    for (const [x, y] of crates) {
      const f = w.fuses.find(a => a.x === x && a.y === y);
      if (f) { const u = (clock * 3) % 1; ctx.fillStyle = `rgba(226,69,43,${.1 + .08 * Math.sin(clock * 18)})`; ctx.beginPath(); ctx.arc(x + .5, y + .5, BLAST, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(226,69,43,.8)'; ctx.lineWidth = .06; ctx.setLineDash([.3, .2]); ctx.lineDashOffset = -u; ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = `rgba(${ink},.32)`; ctx.beginPath(); ctx.roundRect(x + .2, y + .24, .9, .88, .12); ctx.fill();
    }
    // Neighbouring spring tiles are one cushion. Looked up in the maze, so it stays whole at the edge of the screen.
    const cushions = springs.filter(([x, y]) => w.t[y][x - 1] !== 'B' && w.t[y - 1][x] !== 'B' || x === x0 || y === y0).map(([x, y]) => { let a = 1, b = 1; while (w.t[y][x + a] === 'B') a++; while (w.t[y + b]?.[x] === 'B') b++; return [x, y, a, b]; });
    for (const [x, y, a, b] of cushions) { ctx.fillStyle = `rgba(${ink},.34)`; ctx.beginPath(); ctx.roundRect(x + .14, y + .18, a, b, .2); ctx.fill(); }
    for (const [x, y] of bricks) { ctx.fillStyle = `rgba(${ink},.34)`; ctx.fillRect(x + .12, y + .16, 1.06, 1.02); }
    shadow();
    for (let i = 0; i < WALL; i++) put(i < WALL * .55 ? layers.low : layers.high, i / WALL);
    for (const [x, y] of crates) {
      for (let i = 0; i < 6; i++) { at(i / 7); ctx.fillStyle = i < 3 ? '#5E3517' : '#7A4620'; ctx.beginPath(); ctx.roundRect(x + .05, y + .05, .9, .9, .08); ctx.fill(); }
    }
    for (let i = 0; i < WALL; i++) { at(i / WALL); ctx.fillStyle = i < WALL * .55 ? '#6A311C' : '#97502F'; for (const [x, y] of bricks) ctx.fillRect(x, y, 1, 1); }
    for (let i = 0; i < WALL; i++) { at(i / WALL); for (const c of cushions) springSide(ctx, c, i / WALL); }
    for (const g of w.gates) if (g.x + g.a > x0 && g.x < x1 && g.y + g.b > y0 && g.y < y1) for (let i = 0; i < 6; i++) { at(i / 6); gate(ctx, g, i / 6, clock); }
    put(layers.top, 1);
    for (const g of w.gates) if (g.x + g.a > x0 && g.x < x1 && g.y + g.b > y0 && g.y < y1) gate(ctx, g, 1, clock);
    for (const c of cushions) { let k = 0; for (let y = c[1]; y < c[1] + c[3]; y++) for (let x = c[0]; x < c[0] + c[2]; x++) k = Math.max(k, 1 - (clock - (sprung[[x, y]] ?? -9)) / .5); springTop(ctx, c, k, clock); }
    for (const [x, y] of bricks) ctx.drawImage(layers.bricks[x + ',' + y] ||= brickTop(x, y, layerQ), x, y, 1.01, 1.01);
    for (const [x, y, n] of layers.pots) if (x > x0 && x < x1 && y > y0 && y < y1) { at(1); ctx.fillStyle = 'rgba(4,40,42,.4)'; ctx.beginPath(); ctx.arc(x + .1, y + .13, .42, 0, 7); ctx.fill(); at(1.5); hot ? brazier(ctx, x, y, clock) : night ? lantern(ctx, x, y, n, clock) : cold ? crystal(ctx, x, y, clock) : pot(ctx, x, y, n, clock); }
    for (const [x, y] of crates) {
      const f = w.fuses.find(a => a.x === x && a.y === y); at(.9);
      const [sx, sy] = crate(ctx, x, y, clock, f ? 1 - f.left / FUSE : 0);
      if (f) for (let i = 0; i < 2; i++) bit(sx, sy, { vx: (Math.random() - .5) * 3, vy: (Math.random() - .8) * 3, color: any(['#FFF3C4', '#FFC53D', '#F2762B']), size: .07, life: .3, g: 0, soft: true });
    }
    at(0); particles(true); if (!w.lift) marble();
    for (const t of w.twisters) if ((!t.gone || (w.lift && Math.hypot(t.x - w.x, t.y - w.y) < 1.5)) && t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1 + 1) twister(ctx, t.x, t.y, clock, cold, hot);
    for (const j of w.jets) if (j.x > x0 && j.x < x1 && j.y > y0 && j.y < y1) fire(ctx, j.x + .5, j.y + .62, clock + j.x, j.heat);
    if (w.lift) marble();
    for (const [x, y] of flags) flag(ctx, x + .5, y + .5, clock, w.flag?.[0] === x && w.flag?.[1] === y ? 1 - Math.pow(1 - raised, 3) * Math.cos(raised * 9) : 0);
    cells((c, x, y) => { if (c === 'G') beam(ctx, x + .5, y + .5, clock); });
    particles(false);
    at(.6); for (const g of w.ghosts) if (g.x > x0 && g.x < x1 && g.y > y0 && g.y < y1) ghost(ctx, g, clock, w.x, w.y, hot);
    if (night) nightfall(s, cx, cy, W, H);
    if (w.effect?.name === 'smoke') { const { left, time: all } = w.effect, k = Math.min(1, (all - left) / .5, left / .8), [mx, my] = pose(); gloom(s, cx, cy, W, H, `rgba(38,30,33,${.96 * k})`, [[mx, my, 4.2 + Math.sin(clock * 2) * .15, 1]]); }
    if (!calm() && hot) { // embers rise
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = 'rgba(255,176,60,.9)'; ctx.beginPath();
      for (let i = 0; i < 30; i++) { const n = 1 + i % 3, x = (((i * 173.3 + Math.sin(clock + i) * 18 - cx * s * n * .06) % W) + W) % W, y = (((i * 97.7 - clock * 22 * n - cy * s * n * .06) % H) + H) % H; ctx.moveTo(x + n, y); ctx.arc(x, y, .6 + n * .4, 0, 7); }
      ctx.fill();
    }
    if (!calm() && !cold && !night && !hot) { at(2); for (let i = 0; i < 3; i++) butterfly(ctx, i, clock, w.w, w.h); }
    if (!calm() && cold) { // snowflakes drift over the screen, nearer ones bigger and faster
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath();
      for (let i = 0; i < 46; i++) { const n = 1 + i % 3, x = (((i * 173.3 + Math.sin(clock * .7 + i) * 14 - cx * s * n * .06) % W) + W) % W, y = (((i * 97.7 + clock * 16 * n - cy * s * n * .06) % H) + H) % H; ctx.moveTo(x + n, y); ctx.arc(x, y, .7 + n * .55, 0, 7); }
      ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = ctx.createRadialGradient(cv.width * .45, cv.height * .4, cv.height * .45, cv.width / 2, cv.height / 2, cv.width * .62); v.addColorStop(0, 'rgba(255,236,190,.05)'); v.addColorStop(1, 'rgba(30,14,30,.42)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, cv.width, cv.height);
    if (flashed > 0 && !calm()) { ctx.fillStyle = `rgba(255,236,190,${flashed * 3.5})`; ctx.fillRect(0, 0, cv.width, cv.height); flashed -= dt; }
  }
  function particles(low) {
    const mine = bits.filter(b => !!b.low === low); mine.forEach(b => { b.u = b.age / b.life; });
    for (const b of mine) if (b.type === 'chunk') chunk(ctx, b);
    cloud(ctx, mine.filter(b => b.type === 'puff'));
    for (const b of mine) {
      if (b.type === 'puff' || b.type === 'chunk') continue;
      if (b.type === 'flash') { flash(ctx, b.x, b.y, BLAST * .75, b.u); continue; }
      if (b.type === 'spark') { const k = 1 - b.u; ctx.lineCap = 'round'; for (const [c, l] of [['#FF8A1F', .09], ['#FFF6CF', .045]]) { ctx.strokeStyle = c; ctx.lineWidth = l * k; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * .05 * k, b.y - b.vy * .05 * k); ctx.stroke(); } continue; }
      const u = b.age / b.life, x = b.x, y = b.y - b.z;
      if (b.ring) { ctx.strokeStyle = b.color; ctx.globalAlpha = 1 - u; ctx.lineWidth = .35 * (1 - u); ctx.beginPath(); ctx.arc(x, y, b.ring * (1 - (1 - u) ** 3), 0, 7); ctx.stroke(); }
      else if (b.soft) { ctx.globalAlpha = (1 - u) * .8; ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x, y, b.size * (.6 + u * .8), 0, 7); ctx.fill(); }
      else { ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 3); ctx.translate(x, y); ctx.rotate(b.spin + b.age * 9); ctx.scale(1, Math.cos(b.age * 11 + b.spin) * .4 + .6); ctx.fillStyle = b.color; ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * .8); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }
  // Where and how big the marble is right now: drops into holes, sinks into the cup, pops in at a flag.
  function pose() {
    let { x, y } = w, r = R;
    if (w.falling) { const k = Math.min(1, w.falling / .38); if (w.hole) { x = mix(x, w.hole[0], k); y = mix(y, w.hole[1], k); } r *= 1 - k * k; }
    else if (w.lift) { const k = w.lift / LIFT, a = k * 16; x += Math.cos(a) * .4 * (1 - k); y += Math.sin(a) * .2 - k * 1.1; r *= (1 + k * .5) * (k < .75 ? 1 : (1 - k) * 4); }
    else if (sunk) { const k = Math.min(1, sunk / .5); x = mix(x, Math.floor(x) + .5, k); y = mix(y, Math.floor(y) + .5, k); r *= 1 - k * k; }
    else if (born < .4) { const k = born / .4; r *= 1 + Math.sin(k * 9) * (1 - k) * .3 - (1 - k) ** 4; }
    if (phase === 'wait' || phase === 'preview') r *= 1 + .5 * (1 - clamp((since - 1.5) / (PREVIEW - 1.5), 0, 1));
    return [x, y, Math.max(0, r)];
  }
  function shadow() {
    const ink = isHot() ? '20,8,10' : isNight() ? '12,6,40' : isCold() ? '28,58,104' : '70,35,12', [x, y, r] = pose(); if (r < .02 || w.falling || w.lift) return;
    const g = ctx.createRadialGradient(x + r * .45, y + r * .55, r * .3, x + r * .45, y + r * .55, r * 1.25); g.addColorStop(0, `rgba(${ink},.6)`); g.addColorStop(1, `rgba(${ink},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + r * .45, y + r * .55, r * 1.25, 0, 7); ctx.fill();
    if (kind.solid) return;
    const c = kind.glow, l = ctx.createRadialGradient(x + r * .8, y + r * .95, 0, x + r * .8, y + r * .95, r * .75); l.addColorStop(0, `rgba(${c},.75)`); l.addColorStop(1, `rgba(${c},0)`); // light the glass throws on the floor
    ctx.fillStyle = l; ctx.beginPath(); ctx.arc(x + r * .8, y + r * .95, r * .75, 0, 7); ctx.fill();
  }
  function marble() {
    const [x, y, r] = pose(); if (r < .01) return;
    // Seen from above it stands on the floor, so its middle sits half a wall up.
    const ox = lean[0] * .1, oy = lean[1] * .1 - .02;
    if (w.shield) { const g = ctx.createRadialGradient(x, y, r, x, y, r * 2.1); g.addColorStop(0, 'rgba(255,205,80,.85)'); g.addColorStop(1, 'rgba(255,205,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 7); ctx.fill(); }
    ctx.drawImage(ball.paint(), x - r + ox, y - r + oy, r * 2, r * 2);
    const ring = (c, part, r2) => { ctx.strokeStyle = c; ctx.lineWidth = .07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + ox, y + oy, r2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); ctx.stroke(); };
    if (w.effect) {
      const { name, left, time: all } = w.effect, [dark, mid, pale] = TONES[name];
      ctx.globalAlpha = .35; ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ring(left < 2 && Math.sin(clock * 16) > 0 ? pale : mid, left / all, r + .1);
      if (name === 'dizzy') for (let i = 0; i < 3; i++) { const a = clock * 5 + i * 2.1; ctx.fillStyle = i % 2 ? pale : '#FFD35A'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * .46, y - .3 + Math.sin(a) * .16, .06, 0, 7); ctx.fill(); }
    }
    if (w.shield) { ctx.strokeStyle = w.shield < 3 && Math.sin(clock * 16) > 0 ? '#E8452F' : '#FFF3D0'; ctx.lineWidth = .07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + ox, y + oy, r + .1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.shield / SHIELD); ctx.stroke(); }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; clock += dt; born += dt; raised = Math.min(1, raised + dt * 1.6); if (sunk) sunk += dt;
    root.classList.toggle('turn', innerHeight > innerWidth);
    // Too slow for this phone? Draw fewer pixels rather than stutter.
    slow = phase === 'play' && dt > .022 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && sharp > 1.25) { sharp = Math.min(sharp, devicePixelRatio || 1) * .75; slow = 0; }
    sense(dt);
    dot.style.transform = `translate(${clamp(tilt[0] / .5, -1, 1) * 15}px, ${clamp(tilt[1] / .5, -1, 1) * 15}px)`;
    if (phase === 'preview' && (since += dt) >= PREVIEW && raw && !flat && still < .35 && since < PREVIEW + 3) { if (since - dt < PREVIEW) hint('Hold it still for a moment'); }
    else if (phase === 'preview' && since >= PREVIEW) { phase = 'play'; if (!flat) setFlat(); acc = 0; hint(seen || !matchMedia('(pointer: coarse)').matches ? 'Tilt to roll' : 'No tilt sensor found on this device'); }
    if (phase === 'play') {
      const x = w.x, y = w.y, fell = w.falls;
      for (acc += dt; acc >= DT && !w.done; acc -= DT) step(w, tilt, DT, cfg, on);
      if (w.falls === fell && Math.hypot(w.x - x, w.y - y) < 2) ball.roll(w.x - x, w.y - y, R);
      const cells = Math.hypot(w.vx, w.vy);
      roll(w.falling || w.lift || w.done ? 0 : cells * cfg.board / 100 / VIEW);
      if (cells > 5 && !w.falling && Math.random() < dt * cells * 2.5) spray(w.x, w.y + .15, 1, .5, dust);
      time.textContent = fmtTime(used + w.time);
    }
    for (const b of bits) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; const f = Math.exp(-dt * (b.g ? 1.2 : 3)); b.vx *= f; b.vy *= f; if (b.g) { b.vz -= b.g * dt * 2; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz *= -.35; b.vx *= .6; b.vy *= .6; } } }
    bits = bits.filter(b => b.age < b.life);
    draw(dt); drawMap();
    if (!card.hidden && !picker.hidden) previews.forEach((p, i) => { if ((Math.floor(clock * 60) + i) % 3 === 0) { p.roll(.05, .02 * Math.sin(clock + i), 1); p.paint(); } });
  }
  const onKey = e => { if (e.key === 'Escape') return pause(); if (!e.key.startsWith('Arrow') || e.target.type === 'range') return; e.preventDefault(); e.type === 'keydown' ? keys.add(e.key) : keys.delete(e.key); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); document.addEventListener('visibilitychange', onVisible); document.addEventListener('fullscreenchange', onFull);
  stage.cleanup = () => {
    cancelAnimationFrame(raf); roll(0); lock?.release?.(); phase = 'gone';
    removeEventListener('deviceorientation', onTilt); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onVisible); document.removeEventListener('fullscreenchange', onFull);
    try { screen.orientation?.unlock?.(); } catch {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  open(level); full();
  raf = requestAnimationFrame(frame);
  return root;
}
