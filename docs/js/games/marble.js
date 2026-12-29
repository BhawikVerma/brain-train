import { h, icon, fmtTime } from '../util.js';
import { fx, clink, roll } from '../fx.js';
import { TEST, VIEW, R, HOLE, BLAST, FUSE, SHIELD, DEFAULTS, down, slope, world, respawn, step } from './marble-physics.js';

// Test board: one maze plus sliders, to find the numbers every later level is built on.
const KEY = 'bt-marble', DT = 1 / 240, PREVIEW = 2.4;
const SLIDERS = [
  ['board', 'Board size', 30, 200, 5, v => `${v} cm`, 'Bigger board: slower, easier to steer'],
  ['friction', 'Friction', 0, 60, 1, v => String(v), 'Higher: stops sooner'],
  ['bounce', 'Bounce', 0, 90, 5, v => `${v}%`, 'Speed kept after hitting a wall'],
];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export default function marbleView(exit, stage) {
  const saved = load(), cfg = { ...DEFAULTS, ...saved.cfg };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  let w = world(TEST, saved.flag), used = saved.used || 0, base = saved.falls || 0;
  let phase = 'wait', since = 0, last = 0, acc = 0, raf = 0, lock = null, seen = false, booms = [];
  let raw = null, d = null, flat = null, tilt = [0, 0];
  const keys = new Set();
  // Points on the glass, turned as it rolls, so you can see the roll.
  const spots = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [.6, .6, .5], [-.6, .6, -.5], [.6, -.6, -.5], [-.6, -.6, .5]];

  const cv = h('canvas', { class: 'mb', role: 'img', 'aria-label': 'Marble maze' }), ctx = cv.getContext('2d');
  const read = h('div', { class: 'small muted mb-read' }, ' ');
  const status = h('div', { class: 'status' });
  const cover = h('div', { class: 'mb-cover' });
  const outs = {};
  const panel = h('div', { class: 'mb-panel', hidden: true }, ...SLIDERS.map(([k, name, min, max, st, fmt, tip]) => h('label', {},
    h('span', {}, h('b', {}, name), outs[k] = h('b', {}, fmt(cfg[k]))),
    h('input', { type: 'range', min, max, step: st, value: cfg[k], oninput: e => { cfg[k] = +e.target.value; outs[k].textContent = fmt(cfg[k]); saved.cfg = cfg; save(); } }),
    h('span', { class: 'small muted' }, tip))));
  const tool = (ic, name, f) => h('button', { class: 'tool', onclick: f }, icon(ic, 20), name);

  const onTilt = e => { if (e.beta == null) return; seen = true; raw = [e.beta, e.gamma]; };
  function sense(dt) {
    if (raw) { // light smoothing (40 ms) takes the sensor's jitter out without feeling late
      const now = down(...raw), k = 1 - Math.exp(-dt / .04);
      d = d ? d.map((v, i) => v + (now[i] - v) * k) : now;
      const s = flat ? slope(d, flat) : [0, 0], a = (screen.orientation?.angle || 0) * Math.PI / 180;
      tilt = [s[0] * Math.cos(a) + s[1] * Math.sin(a), s[1] * Math.cos(a) - s[0] * Math.sin(a)];
    } else { const p = (a, b) => ((keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0)) * Math.sin(Math.PI / 12); tilt = [p('ArrowRight', 'ArrowLeft'), p('ArrowDown', 'ArrowUp')]; }
  }
  const setFlat = () => { flat = d; };

  function say(title, text, button, act) {
    cover.replaceChildren(h('div', { class: 'sheet-title' }, title), h('p', {}, text), h('button', { class: 'btn accent', onclick: act }, button));
    cover.hidden = false;
  }
  async function begin() {
    // iPhones ask first; it only works from a tap.
    try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch {}
    addEventListener('deviceorientation', onTilt);
    awake(); cover.hidden = true; phase = 'preview'; since = 0; fx('tap');
  }
  // Nobody touches the screen while tilting, so it would switch itself off.
  async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }
  const onVisible = () => { last = 0; if (document.hidden) roll(0); else if (phase !== 'wait') awake(); };

  function restart() {
    saved.flag = null; saved.used = saved.falls = used = base = 0; save();
    w = world(TEST); phase = 'preview'; since = 0; cover.hidden = true;
  }
  function on(what, v) {
    if (what === 'hit') return clink(v);
    if (what === 'boom') { booms.push({ ...v, t: 0 }); return fx('boom'); }
    fx({ fuse: 'tap', fall: 'bad', respawn: 'tap', flag: 'great', shield: 'great', goal: 'win' }[what]);
    if (what === 'flag') { saved.flag = w.flag; }
    if (what === 'flag' || what === 'fall') { saved.used = used + w.time; saved.falls = base + w.falls + (what === 'fall' ? 1 : 0); save(); }
    if (what === 'goal') {
      const t = used + w.time, best = saved.best && saved.best < t ? saved.best : t;
      saved.best = best; saved.flag = null; saved.used = saved.falls = 0; save(); phase = 'done'; roll(0);
      say('Out!', `${fmtTime(t)} with ${base + w.falls} falls. Your best is ${fmtTime(best)}. Did it feel right? If not, change the sliders and go again.`, 'Play again', restart);
    }
  }

  function draw(t) {
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    // Preview: the whole maze for a moment, then down to the marble.
    const fit = Math.min(W / w.w, H / w.h), near = W / VIEW;
    const z = phase === 'wait' ? 0 : phase === 'preview' ? Math.max(0, Math.min(1, (since - 1.6) / (PREVIEW - 1.6))) : 1, e = z * z * (3 - 2 * z);
    const s = fit + (near - fit) * e, vw = W / s, vh = H / s;
    const cam = (p, size, view) => size <= view ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, p));
    const cx = cam(w.x, w.w, vw), cy = cam(w.y, w.h, vh);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W / 2 - cx * s), dpr * (H / 2 - cy * s));
    ctx.fillStyle = '#4A2F22'; ctx.fillRect(cx - vw, cy - vh, vw * 2, vh * 2);
    const x0 = Math.max(0, Math.floor(cx - vw / 2)), x1 = Math.min(w.w - 1, Math.floor(cx + vw / 2)), y0 = Math.max(0, Math.floor(cy - vh / 2)), y1 = Math.min(w.h - 1, Math.floor(cy + vh / 2));
    const disc = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    const text = (str, x, y, size, c) => { ctx.fillStyle = c; ctx.font = `800 ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = w.t[y][x], mx = x + .5, my = y + .5;
      if (c !== '#') { ctx.fillStyle = '#F1E4CB'; ctx.fillRect(x, y, 1.01, 1.01); }
      if (c === '#') { ctx.fillStyle = '#8A5A3C'; ctx.fillRect(x, y, 1.01, 1.01); ctx.fillStyle = '#A87450'; ctx.fillRect(x, y, 1.01, .14); }
      else if (c === 'X') { ctx.fillStyle = '#B98A68'; ctx.fillRect(x, y, 1.01, 1.01); ctx.strokeStyle = '#4A2F22'; ctx.lineWidth = .06; ctx.beginPath(); ctx.moveTo(x + .2, y); ctx.lineTo(x + .5, y + .4); ctx.lineTo(x + .3, y + .7); ctx.lineTo(x + .6, y + 1); ctx.moveTo(x + .5, y + .4); ctx.lineTo(x + 1, y + .3); ctx.stroke(); }
      else if (c === 'o') { disc(mx, my, HOLE + .04, '#CDB891'); disc(mx, my, HOLE, '#17120F'); }
      else if (c === 'T') { const f = w.fuses.find(q => q.x === x && q.y === y), lit = f && Math.floor(f.left * (3 + (FUSE - f.left) * 5)) % 2; ctx.fillStyle = lit ? '#fff' : '#D63A2F'; ctx.fillRect(x + .06, y + .06, .88, .88); text('TNT', mx, my, .36, lit ? '#D63A2F' : '#fff'); }
      else if (c === 'F') { const got = w.flag?.[0] === x && w.flag?.[1] === y; ctx.fillStyle = '#4A2F22'; ctx.fillRect(x + .3, y + .15, .07, .7); ctx.fillStyle = got ? '#1FA34A' : '#9A8F80'; ctx.beginPath(); ctx.moveTo(x + .37, y + .15); ctx.lineTo(x + .82, y + .32); ctx.lineTo(x + .37, y + .5); ctx.fill(); }
      else if (c === '*') { disc(mx, my, .3 + Math.sin(t * 4) * .03, '#FFC62E'); text('★', mx, my + .02, .4, '#5A3B00'); }
      else if (c === 'G') { disc(mx, my, .46, '#1FA34A'); disc(mx, my, .34, '#F1E4CB'); disc(mx, my, .2, '#1FA34A'); }
      else if ('<>^v'.includes(c)) {
        const [dx, dy] = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] }[c];
        ctx.fillStyle = '#C9D3E6'; ctx.fillRect(x, y, 1.01, 1.01); ctx.save(); ctx.beginPath(); ctx.rect(x, y, 1, 1); ctx.clip(); ctx.strokeStyle = '#5B74A8'; ctx.lineWidth = .1;
        for (const k of [-1, 0, 1]) { const o = k + (t * 1.5) % 1, ax = mx + dx * o, ay = my + dy * o; ctx.beginPath(); ctx.moveTo(ax - dx * .15 - dy * .25, ay - dy * .15 - dx * .25); ctx.lineTo(ax + dx * .1, ay + dy * .1); ctx.lineTo(ax - dx * .15 + dy * .25, ay - dy * .15 + dx * .25); ctx.stroke(); }
        ctx.restore();
      }
    }
    for (const b of booms) disc(b.x + .5, b.y + .5, BLAST * Math.min(1, b.t * 5), `rgba(255,140,40,${Math.max(0, .75 - b.t * 1.6)})`);
    ball(Math.max(1, .3 / (R * s / 16)) * (phase === 'preview' && e < .5 ? 1.6 : 1), disc);
  }
  function ball(grow, disc) {
    let x = w.x, y = w.y, r = R * Math.min(grow, 1.6);
    if (w.falling) { const k = Math.min(1, w.falling / .35); if (w.hole) { x += (w.hole[0] - x) * k; y += (w.hole[1] - y) * k; } r *= 1 - k; if (r < .01) return; }
    disc(x + .05, y + .08, r, 'rgba(40,20,10,.35)');
    const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, '#9BE1FF'); g.addColorStop(.5, '#1E7FE0'); g.addColorStop(1, '#0A3A86'); disc(x, y, r, g);
    for (const [a, b, c] of spots) if (c > 0) disc(x + a * r * .86, y + b * r * .86, r * .2 * (.4 + c * .6), 'rgba(255,255,255,.8)');
    disc(x - r * .35, y - r * .4, r * .16, '#fff');
    if (w.shield) { ctx.strokeStyle = '#E89B00'; ctx.lineWidth = .08; ctx.beginPath(); ctx.arc(x, y, r + .12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.shield / SHIELD); ctx.stroke(); }
  }
  function turn(dx, dy) {
    const [ca, sa, cb, sb] = [Math.cos(dx / R), Math.sin(dx / R), Math.cos(dy / R), Math.sin(dy / R)];
    for (const p of spots) { const [x, y, z] = p, x1 = x * ca + z * sa, z1 = z * ca - x * sa; p[0] = x1; p[1] = y * cb + z1 * sb; p[2] = z1 * cb - y * sb; }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    sense(dt);
    if (phase === 'preview' && (since += dt) >= PREVIEW) { phase = 'play'; setFlat(); acc = 0; if (!seen && matchMedia('(pointer: coarse)').matches) read.textContent = 'No tilt sensor found on this device.'; }
    if (phase === 'play') {
      const x = w.x, y = w.y, fell = w.falls;
      for (acc += dt; acc >= DT && !w.done; acc -= DT) step(w, tilt, DT, cfg, on);
      if (w.falls === fell) turn(w.x - x, w.y - y);
      const speed = Math.hypot(w.vx, w.vy) * cfg.board / 100 / VIEW;
      roll(w.falling || w.done ? 0 : speed);
      if (seen || !matchMedia('(pointer: coarse)').matches) read.textContent = `Tilt ${Math.round(Math.asin(Math.min(1, Math.hypot(...tilt))) * 180 / Math.PI)}° · ${speed.toFixed(1)} m/s${w.shield ? ` · nothing can hurt you: ${Math.ceil(w.shield)} s` : ''}`;
      status.textContent = fmtTime(used + w.time);
    }
    booms = booms.filter(b => (b.t += dt) < .5);
    draw(now / 1000);
  }
  const onKey = e => { if (!e.key.startsWith('Arrow') || e.target.type === 'range') return; e.preventDefault(); e.type === 'keydown' ? keys.add(e.key) : keys.delete(e.key); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); document.addEventListener('visibilitychange', onVisible);
  stage.cleanup = () => {
    cancelAnimationFrame(raf); roll(0); lock?.release?.();
    removeEventListener('deviceorientation', onTilt); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onVisible);
  };
  say(w.flag ? 'Back at your flag' : 'Tilt to roll', 'Hold the phone the way that feels comfortable. That becomes flat. Then tilt it to roll the marble to the green ring.', w.flag ? 'Continue' : 'Start', begin);
  raf = requestAnimationFrame(frame);
  return h('div', { class: 'view play', style: { '--c': '#FFC62E' } },
    h('header', { class: 'bar' }, h('button', { class: 'iconbtn', 'aria-label': 'Close', onclick: exit }, icon('close')),
      h('div', { class: 'bar-title' }, h('div', {}, 'Marble maze'), h('div', { class: 'small muted' }, 'Test board')), status),
    h('div', { class: 'mb-wrap' }, cv, cover), read, panel,
    h('div', { class: 'tools' }, tool('check', 'Set flat', setFlat), tool('sliders', 'Tune', () => { panel.hidden = !panel.hidden; }), tool('reset', 'Start over', restart)));
}
