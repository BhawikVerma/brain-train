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

export const rnd = n => Math.floor(Math.random() * n);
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
  back: '<path d="M15 18l-6-6 6-6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  flame: '<path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-4 2-6 1.5 1 2.5 2.5 2.5 2.5S13 7 12 3z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  erase: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="m18 9-6 6M12 9l6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
export const icon = (name, size = 24) =>
  h('span', { class: 'icon', html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${P}>${ICONS[name]}</svg>` });
export const starSvg = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>';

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
