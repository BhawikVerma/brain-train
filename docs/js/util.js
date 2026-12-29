export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, x) : (el.style[p] = x);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
  return el;
}

// Seeded RNG (mulberry32): the router seeds it per round, so "Replay" rebuilds the exact same puzzle.
let st = Math.random() * 2 ** 32 >>> 0;
export const seed = v => { st = v >>> 0; };
export function rand() {
  st = st + 0x6D2B79F5 >>> 0;
  let t = Math.imul(st ^ st >>> 15, st | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
export const rnd = n => Math.floor(rand() * n);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Brief scale + tint pulse on cells (Web Animations, so it survives className rewrites).
export function pulse(els, color, step = 30) {
  if (calm()) return;
  els.forEach((el, k) => el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', boxShadow: `inset 0 0 0 60px ${color}66`, offset: .35 }, { transform: 'scale(1)' }],
    { duration: 520, delay: k * step, easing: 'ease-out' }));
}
export const pick = a => a[rnd(a.length)];
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  chess: '<path d="M4 19h16M5.5 19 4 8l4.5 3.5L12 5l3.5 6.5L20 8l-1.5 11"/>',
  sudoku: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  nonogram: '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="6.5" y="6.5" width="4" height="4" rx="1" fill="currentColor"/><rect x="13.5" y="13.5" width="4" height="4" rx="1" fill="currentColor"/><rect x="13.5" y="6.5" width="4" height="4" rx="1" fill="currentColor"/>',
  unblock: '<rect x="3" y="8.5" width="12" height="7" rx="2"/><path d="M18 12h3M19 9.5l2 2.5-2 2.5"/>',
  switch: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  nback: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  marble: '<circle cx="8" cy="8" r="4"/><path d="M3 16h12M15 16V9M9 21h12V5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  vibration: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 9v6M20 9v6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  flame: '<path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-4 2-6 1.5 1 2.5 2.5 2.5 2.5S13 7 12 3z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  erase: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="m18 9-6 6M12 9l6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trail: '<circle cx="5" cy="18" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="19" cy="15" r="2.5"/><path d="m6.5 15.8 4.2-7.4M13.6 8.2l3.9 4.6"/>',
  digits: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M6.5 10l1.5-1v6M11 9.5h2.5V12H11v3h2.5M16.5 9h2v6h-2M16.5 12h2"/>',
  rare: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M12 21 8.5 9 12 3l3.5 6L12 21"/>',
  cats: '<path d="M4 4l4 4h8l4-4v9a8 7 0 0 1-16 0z"/><path d="M9.5 13h.01M14.5 13h.01"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};
export const icon = (name, size = 24) =>
  h('span', { class: 'icon', html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${P}>${ICONS[name]}</svg>` });
export const starSvg = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';

// Hint button for puzzles you can't fail. `get` returns { text, els, from }: els glow gold (the answer), from glow white (the evidence).
export function hinter(get) {
  let used = 0;
  const box = h('div', { class: 'hint-box', 'aria-live': 'polite', hidden: true });
  const glow = (els, color) => els.forEach(el => el.animate(Array(2).fill({ outline: `3px solid ${color}`, outlineOffset: '-3px' }), 6000));
  const btn = h('button', { class: 'tool', onclick: () => {
    const r = get(); if (!r) return;
    used++; box.hidden = false; box.textContent = r.text;
    glow(r.from || [], '#fff'); glow(r.els, '#FFD25E');
  } }, icon('bulb', 20), 'Hint');
  return { btn, box, cap: n => used ? Math.min(n, 2) : n, lines: () => used ? [['Hints (3 stars need none)', used]] : [] };
}

// Stopwatch shown in the top bar; returns elapsed seconds getter.
export function stopwatch(api) {
  const t0 = Date.now();
  const tick = () => api.status(fmtTime((Date.now() - t0) / 1000));
  tick(); api.interval(tick, 1000);
  return () => (Date.now() - t0) / 1000;
}

// Level lists grew in v2. last[k] = new index of the last level equivalent to old level k.
// Old stars are copied to every new level up to that index, so the unlock chain stays intact.
export function migrateStars(old = [], last) {
  const s = [];
  old.forEach((n, k) => { if (n && last[k] != null) for (let j = 0; j <= last[k]; j++) s[j] = Math.max(s[j] || 0, n); });
  return s;
}
