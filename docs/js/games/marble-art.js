// Looks of the marble maze: glass marbles, the courtyard board (painted once into layers) and its small moving parts.
// Units are cells unless a name ends in Px. Nothing here changes the game.
const TAU = Math.PI * 2;
const hash = (x, y, k = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + k * 2147483 | 0, 1274126177); n ^= n >>> 15; n = Math.imul(n, 2246822519); return ((n ^ n >>> 13) >>> 0) / 2 ** 32; };
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));

// ---------- marbles ----------
// glass: ribbons float inside tinted glass. solid: swirls on the surface.
export const MARBLES = [
  { id: 'kancha', name: 'Kancha', dark: '#07482F', light: '#3FCB86', ribbons: ['#D8FFE6', '#8DF0B8'], arms: 3, twist: 2.4, thin: .74, bubbles: 9 },
  { id: 'cat', name: "Cat's eye", dark: '#5E7F92', light: '#DDF3FA', ribbons: ['#F2B705', '#E4572E', '#1D7FD1'], arms: 3, twist: .9, thin: .6, bubbles: 2 },
  { id: 'doodh', name: 'Doodh', solid: ['#FBF6EA', '#E2572B', '#F6B23C'] },
  { id: 'cola', name: 'Cola', dark: '#431705', light: '#D9822B', ribbons: ['#FFE0A3', '#FFB84D'], arms: 2, twist: 3.2, thin: .8, bubbles: 14 },
  { id: 'raat', name: 'Raat', dark: '#0B1246', light: '#3D62E0', ribbons: ['#FFD97A', '#9FE7FF'], arms: 4, twist: 1.7, thin: .84, bubbles: 12 },
  { id: 'gulabi', name: 'Gulabi', solid: ['#F0458B', '#FFD3E4', '#7A1450'] },
].map((k, i) => ({
  ...k, dark: k.dark && rgb(k.dark), light: k.light && rgb(k.light), ribbons: k.ribbons?.map(rgb), solid: k.solid?.map(rgb), glow: rgb(k.light || k.solid[0]),
  dots: [...Array(k.bubbles || 0)].map((_, j) => [0, 1, 2].map(a => (hash(i, j, a) - .5) * 1.15).concat(.05 + hash(i, j, 3) * .06)),
}));

const N = 96, H = N / 2, LIGHT = [-.46, -.56, .69];
export class Ball {
  constructor(kind) {
    this.kind = kind; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.roll(.9, .5, 1);
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = N;
    this.ctx = this.cv.getContext('2d'); this.img = this.ctx.createImageData(N, N);
  }
  /** Rolls by (dx, dy) without slipping, for a marble of radius r. */
  roll(dx, dy, r) {
    const len = Math.hypot(dx, dy); if (len < 1e-6) return;
    const a = len / r, c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = -dy / len, y = dx / len, m = this.m;
    const q = [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c], o = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(q[i * 3] * m[j] + q[i * 3 + 1] * m[3 + j] + q[i * 3 + 2] * m[6 + j]);
    // Keep it a rotation: rounding errors would slowly squash the marble.
    const n = Math.hypot(o[0], o[1], o[2]); o[0] /= n; o[1] /= n; o[2] /= n;
    const d = o[0] * o[3] + o[1] * o[4] + o[2] * o[5]; for (let i = 0; i < 3; i++) o[3 + i] -= d * o[i];
    const k = Math.hypot(o[3], o[4], o[5]); o[3] /= k; o[4] /= k; o[5] /= k;
    o[6] = o[1] * o[5] - o[2] * o[4]; o[7] = o[2] * o[3] - o[0] * o[5]; o[8] = o[0] * o[4] - o[1] * o[3];
    this.m = o;
  }
  paint() {
    const { m, kind: K, img } = this, out = img.data;
    for (let py = 0, i = 0; py < N; py++) for (let px = 0; px < N; px++, i += 4) {
      const x = (px + .5 - H) / (H - 1), y = (py + .5 - H) / (H - 1), rr = x * x + y * y;
      if (rr > 1.04) { out[i + 3] = 0; continue; }
      const z = Math.sqrt(Math.max(0, 1 - rr)), lit = Math.max(0, x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]);
      let r, g, b;
      if (K.solid) {
        const ox = m[0] * x + m[3] * y + m[6] * z, oy = m[1] * x + m[4] * y + m[7] * z, oz = m[2] * x + m[5] * y + m[8] * z;
        const s = Math.sin(3.1 * oy + 2.2 * Math.sin(1.9 * ox + 1.3 * oz) + 1.2 * oz), a = Math.min(1, Math.max(0, (s - .35) * 7)), c = Math.min(1, Math.max(0, (-s - .72) * 9));
        const [A, B, C] = K.solid, sh = .5 + .55 * lit;
        r = (A[0] + (B[0] - A[0]) * a + (C[0] - A[0]) * c) * sh; g = (A[1] + (B[1] - A[1]) * a + (C[1] - A[1]) * c) * sh; b = (A[2] + (B[2] - A[2]) * a + (C[2] - A[2]) * c) * sh;
      } else {
        // Light enters top left and gathers bottom right, as in real glass.
        const through = Math.max(0, (x * .63 + y * .77) * .75 + .3), body = Math.min(1, .18 + through * through * 1.25 + lit * .2) * (.45 + .55 * z);
        r = K.dark[0] + (K.light[0] - K.dark[0]) * body; g = K.dark[1] + (K.light[1] - K.dark[1]) * body; b = K.dark[2] + (K.light[2] - K.dark[2]) * body;
        for (let s = 5; s >= 0; s--) { // six samples through the glass, back to front
          const vx = x * .9, vy = y * .9, vz = z * (s / 2.5 - 1) * -.9;
          const ox = m[0] * vx + m[3] * vy + m[6] * vz, oy = m[1] * vx + m[4] * vy + m[7] * vz, oz = m[2] * vx + m[5] * vy + m[8] * vz, rad = ox * ox + oy * oy;
          if (rad < .5) {
            const an = (Math.atan2(oy, ox) + K.twist * oz + 9.42) * K.arms / TAU, f = an - Math.floor(an), e = Math.abs(f - .5) * 2, d = (e - K.thin) / (1 - K.thin);
            if (d > 0) { const c = K.ribbons[Math.round(an) % K.ribbons.length], q = Math.min(.6, d * 1.1) * (1 - rad * 1.7), l = .72 + .28 * lit; r += (c[0] * l - r) * q; g += (c[1] * l - g) * q; b += (c[2] * l - b) * q; }
          }
          for (const [bx, by, bz, br] of K.dots) { const d = (ox - bx) ** 2 + (oy - by) ** 2 + (oz - bz) ** 2; if (d < br * br * 2) { const q = d > br * br * .8 ? .3 : .13; r += (255 - r) * q; g += (255 - g) * q; b += (255 - b) * q; } }
        }
      }
      const rim = (1 - z) ** 3, dark = 1 - rim * .55, spec = Math.max(0, x * -.33 + y * -.42 + z * .845) ** 70 * 1.1, soft = Math.max(0, lit) ** 9 * .16, back = Math.max(0, (x * .6 + y * .74) - .72) * rim * 1.6, w = Math.min(1, spec + soft + back);
      out[i] = r * dark + (255 - r * dark) * w; out[i + 1] = g * dark + (255 - g * dark) * w; out[i + 2] = b * dark + (255 - b * dark) * w;
      out[i + 3] = 255 * Math.min(1, Math.max(0, (1 - Math.sqrt(rr)) * H + .5));
    }
    this.ctx.putImageData(img, 0, 0);
    return this.cv;
  }
}

// ---------- the board, painted once ----------
const LAWN = 5; // cells of garden around the courtyard, enough to fill a wide screen in the overview
// Outline of all cells where f is true, as one path with rounded corners.
export function outline(f, w, h, r) {
  const next = new Map(), add = (a, b, c, d) => { const k = a + ',' + b; if (!next.has(k)) next.set(k, []); next.get(k).push([c, d]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) {
    if (!f(x, y - 1)) add(x, y, x + 1, y); if (!f(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!f(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!f(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  while (next.size) {
    const [k0] = next.keys(), loop = []; let p = k0.split(',').map(Number), dir = [0, 0];
    for (;;) {
      const k = p + '', opts = next.get(k); if (!opts) break;
      // Where two blocks touch at a corner, turn right: stay on the same block.
      let i = opts.findIndex(q => q[0] - p[0] === -dir[1] && q[1] - p[1] === dir[0]); if (i < 0) i = 0;
      const [q] = opts.splice(i, 1); if (!opts.length) next.delete(k);
      const d = [q[0] - p[0], q[1] - p[1]]; if (d + '' !== dir + '') loop.push(p);
      dir = d; p = q;
    }
    const [a, b, c] = [loop[0], loop[1], loop.at(-1)]; // the start may lie in the middle of a straight side
    if ((a[0] === b[0] && a[0] === c[0]) || (a[1] === b[1] && a[1] === c[1])) loop.shift();
    loops.push(loop);
  }
  return Object.assign(loops, { trace(ctx) {
    ctx.beginPath();
    for (const l of loops) {
      const n = l.length, mid = [(l[0][0] + l[n - 1][0]) / 2, (l[0][1] + l[n - 1][1]) / 2];
      ctx.moveTo(...mid); l.forEach((p, i) => ctx.arcTo(...p, ...l[(i + 1) % n], r)); ctx.closePath();
    }
  } });
}

function flower(ctx, x, y, r, c1, c2) {
  for (const [n, k, c] of [[9, 1, c1], [7, .68, c2], [5, .36, c1]]) { ctx.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * TAU + k; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * k * .62, y + Math.sin(a) * r * k * .62, r * .36, 0, TAU); ctx.fill(); } }
}
const BLOOMS = [['#F59A1B', '#FFC53D'], ['#E2572B', '#FF8A4C'], ['#F2B705', '#FFE07A'], ['#E8468A', '#FF9CC2']];
const leaf = (ctx, x, y, a, l, c) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * .5, -l * .34, l, 0); ctx.quadraticCurveTo(l * .5, l * .34, 0, 0); ctx.fill(); ctx.restore(); };

// Old brick, cracked through: the top of one cell.
export function brickTop(x, y, q) {
  const c = document.createElement('canvas'); c.width = c.height = q; const g = c.getContext('2d'); g.scale(q, q); g.translate(-x, -y);
  g.save(); g.beginPath(); g.rect(x + .02, y + .02, .96, .96); g.clip();
  g.fillStyle = '#8F4A2E'; g.fillRect(x, y, 1, 1);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const bx = x + k * .5 + (r % 2) * .25, by = y + r * .25; g.fillStyle = ['#D9825A', '#C96F48', '#E3936B', '#BF6540'][Math.floor(hash(x * 9 + k, y * 9 + r, 90) * 4)]; g.beginPath(); g.roundRect(bx + .02, by + .02, .46, .21, .04); g.fill(); g.fillStyle = 'rgba(255,235,210,.35)'; g.fillRect(bx + .05, by + .035, .38, .025); }
  for (let k = 0; k < 3; k++) {
    let a = hash(x, y, 95 + k) * TAU, cx = x + .5, cy = y + .5; const pts = [[cx, cy]];
    for (let j = 0; j < 5; j++) { a += (hash(x + k, y + j, 97) - .5) * 1.7; cx += Math.cos(a) * .15; cy += Math.sin(a) * .15; pts.push([cx, cy]); }
    for (const [c2, lw, o] of [['rgba(255,226,190,.6)', .05, .025], ['#3A1709', .06, 0]]) { g.strokeStyle = c2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a1, b1], j) => { g.lineWidth = lw; g.lineTo(a1 + o, b1 + o); }); g.stroke(); }
  }
  g.fillStyle = '#3A1709'; g.beginPath(); g.moveTo(x + .4, y + .42); g.lineTo(x + .6, y + .4); g.lineTo(x + .64, y + .56); g.lineTo(x + .48, y + .64); g.fill();
  g.restore();
  return c;
}

/** Paints floor and walls at q pixels per cell. Returns the layers and the spots for flower pots on wide walls. */
const GARDEN = ['#2E7D3A', '#3F9A48', '#58B35A', '#7CCB6B', '#256B37'];
const FROST = ['#8FD0F0', '#6BB9E4', '#B9E6F8', '#4C9FD0', '#E4F6FD'];
// A flat ice facet: an irregular shard.
function shard(g, x, y, r, a, c) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 4; k++) { const b = a + k * 1.57 + (k % 2) * .4, d = r * (k % 2 ? .55 : 1); g.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d); } g.closePath(); g.fill(); }
export function paintBoard(w, q, theme) {
  const garden = theme === 'Hedge garden', ice = theme === 'Ice palace', night = theme === 'Night bazaar', hot = theme === 'Volcano temple', ink = hot ? '20,8,10' : night ? '12,6,40' : ice ? '28,58,104' : '82,42,14';
  const at = (x, y) => w.t[y]?.[x];
  const layer = (f, m = 0, part = 1) => { const full = q; { const q = full * part; const c = document.createElement('canvas'); c.width = (w.w + m * 2) * q; c.height = (w.h + m * 2) * q; const g = c.getContext('2d'); g.scale(q, q); g.translate(m, m); f(g); return { c, m, q }; } };
  const wall = outline((x, y) => at(x, y) === '#', w.w, w.h, .2), bricks = {};
  const inside = (x, y) => x >= 0 && y >= 0 && x < w.w && y < w.h;

  const floor = layer(g => {
    g.fillStyle = hot ? '#D9480F' : night ? '#3F3570' : ice ? '#E6F0F7' : garden ? '#4C9848' : '#2C6A4A'; g.fillRect(-LAWN, -LAWN, w.w + LAWN * 2, w.h + LAWN * 2); // lawn around the courtyard
    for (let y = -LAWN; y < w.h + LAWN; y++) for (let x = -LAWN; x < w.w + LAWN; x++) if (!inside(x, y)) {
      for (let k = 0; k < 7; k++) leaf(g, x + hash(x, y, k), y + hash(x, y, k + 9), hash(x, y, k + 20) * TAU, .22 + hash(x, y, k + 30) * .3, (hot ? ['#F2701D', '#FFA62B', '#B93208'] : night ? ['#4A3F78', '#3A3166', '#544888'] : ice ? ['#F7FBFE', '#D3E4F0', '#FFFFFF'] : garden ? ['#5FA84E', '#3F8A45', '#7DBE5C'] : ['#37805A', '#245A3F', '#458F63'])[k % 3]);
      if (hot) { if (hash(x, y, 50) < .5) rock(g, x + .5, y + .5, .35 + hash(x, y, 51) * .4, x * 31 + y); } else if (night) { if (hash(x, y, 50) < .16) rug(g, x + .5, y + .5, hash(x, y, 51)); } else if (ice) { if (hash(x, y, 50) < .2) pine(g, x + .5, y + .5, .5 + hash(x, y, 51) * .25); } else if (hash(x, y, 50) < .22) flower(g, x + .5, y + .5, .2 + hash(x, y, 51) * .12, ...BLOOMS[Math.floor(hash(x, y, 52) * 4)]);
    }
    // A clipped hedge with coral flowers runs around the courtyard.
    const ring = []; for (let k = -1; k <= w.w; k += .3) ring.push([k, -.75], [k, w.h + .8]); for (let k = -1; k <= w.h; k += .3) ring.push([-.75, k], [w.w + .75, k]);
    for (const [r, c, o] of hot ? [[.55, '#FFB53A', 0], [.48, '#1C1417', .03], [.38, '#33272B', -.05], [.2, '#4B3B3F', -.12]] : night ? [[.4, 'rgba(12,6,40,.5)', .12], [.34, '#5A4A94', 0], [.22, '#7563B5', -.05]] : ice ? [[.52, 'rgba(40,80,130,.3)', .14], [.46, '#B4CDE0', 0], [.36, '#DDEAF4', -.07], [.2, '#FFFFFF', -.14]] : [[.52, 'rgba(8,40,26,.45)', .14], [.46, '#1F5E3C', 0], [.36, '#2F7F4C', -.07], [.2, '#4FA564', -.14]]) { g.fillStyle = c; ring.forEach(([x, y], i) => { const n = hash(i, 7) - .5; g.beginPath(); g.arc(x + o + n * .12, y + o + n * .1, r * (.9 + hash(i, 8) * .25), 0, TAU); g.fill(); }); }
    if (night) ring.forEach(([x, y], i) => { if (i % 6 < 2) { g.fillStyle = ['#FFD35A', '#FF6FA8', '#5CE0E8'][Math.floor(i / 6) % 3]; g.beginPath(); g.arc(x, y, .1, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x - .02, y - .02, .045, 0, TAU); g.fill(); } }); // string lights
    if (!ice && !night && !hot) ring.forEach(([x, y], i) => { if (hash(i, 9) < .3) flower(g, x + hash(i, 10) * .5 - .25, y + hash(i, 11) * .5 - .25, .13, ...(garden ? ['#9A6BE0', '#D9C2FF'] : ['#FF6F4E', '#FFA98A'])); });
    g.fillStyle = hot ? '#6E5F5C' : night ? '#6F6496' : ice ? '#DCE8F1' : garden ? '#EFE3CB' : '#EED9B2'; g.fillRect(.2, .2, w.w - .4, w.h - .4);
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
      const c = at(x, y); if (c === '#') continue;
      const glass = hot && !'~Vt'.includes(c) && (c === 'i' || c !== '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => at(x + a, y + b) === 'i').length > 1); // what lies in the glass is set into it
      if (hot) { // big worn temple slabs, sun signs, polished black glass, lava
        if (c === '~') {
          g.fillStyle = '#F0641A'; g.fillRect(x - .005, y - .005, 1.01, 1.01);
          for (let k = 0; k < 6; k++) { g.fillStyle = ['rgba(255,196,60,.55)', 'rgba(190,40,8,.45)', 'rgba(255,140,40,.6)'][k % 3]; g.beginPath(); g.ellipse(x + .2 + hash(x, y, k) * .6, y + .2 + hash(x, y, k + 9) * .6, .2, .12, hash(x, y, k + 18) * 3, 0, TAU); g.fill(); }
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!'~#BX'.includes(at(x + a, y + b))) for (let k = 0; k < 8; k++) { const u = k / 7; g.fillStyle = k % 2 ? '#2A1D1F' : '#3E2C2D'; g.beginPath(); g.arc(x + (a ? (a > 0 ? 1 : 0) : u), y + (b ? (b > 0 ? 1 : 0) : u), .06 + hash(x + a, y + b, k + 80) * .06, 0, TAU); g.fill(); } // burnt rim
        } else if (glass) {
          g.fillStyle = '#2B2436'; g.fillRect(x - .005, y - .005, 1.01, 1.01);
          for (let k = 0; k < 4; k++) shard(g, x + hash(x, y, k + 40), y + hash(x, y, k + 43), .5, hash(x, y, k + 46) * 3, ['rgba(150,120,200,.2)', 'rgba(10,6,18,.4)'][k % 2]);
          g.save(); g.beginPath(); g.rect(x, y, 1, 1); g.clip(); g.strokeStyle = 'rgba(222,205,255,.5)'; for (const [o, lw] of [[.1, .1], [.34, .035]]) { g.lineWidth = lw; const u = ((x + y) % 3) * .33 + o; g.beginPath(); g.moveTo(x + u - .6, y + 1.1); g.lineTo(x + u + .5, y - .1); g.stroke(); } g.restore();
        } else {
          const t = hash(x, y, 5); g.fillStyle = ['#A08E86', '#97857E', '#AA988E', '#9E8A84'][Math.floor(t * 4)]; g.fillRect(x, y, 1, 1);
          for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? 'rgba(50,30,30,.2)' : 'rgba(255,236,220,.2)'; g.beginPath(); g.ellipse(x + hash(x, y, k + 60), y + hash(x, y, k + 70), .06, .03, hash(x, y, k) * 3, 0, TAU); g.fill(); }
          g.strokeStyle = 'rgba(45,26,26,.5)'; g.lineWidth = .035; g.strokeRect(x, y, 1, 1); g.strokeStyle = 'rgba(255,238,220,.35)'; g.lineWidth = .02; g.beginPath(); g.moveTo(x + .04, y + .95); g.lineTo(x + .04, y + .04); g.lineTo(x + .95, y + .04); g.stroke();
          if (c === '.' && (x * 2 + y * 3) % 11 === 0) { g.strokeStyle = 'rgba(92,40,28,.5)'; g.lineWidth = .045; g.beginPath(); g.arc(x + .5, y + .5, .15, 0, TAU); g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.moveTo(x + .5 + Math.cos(a) * .22, y + .5 + Math.sin(a) * .22); g.lineTo(x + .5 + Math.cos(a) * .33, y + .5 + Math.sin(a) * .33); g.stroke(); } }
        }
      } else if (night) { // round cobbles
        for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const n = a + b * 3, v = hash(x, y, n + 20); g.fillStyle = ['#A99BCB', '#9A8CC0', '#B7A9D4', '#A394BC'][Math.floor(v * 4)]; g.beginPath(); g.roundRect(x + (a + (b % 2) * .5 - .22) / 3 + .02, y + b / 3 + .02, .29, .29, .1); g.fill(); g.fillStyle = 'rgba(255,240,255,.2)'; g.beginPath(); g.ellipse(x + (a + (b % 2) * .5 - .22) / 3 + .12, y + b / 3 + .09, .08, .035, 0, 0, TAU); g.fill(); }
      } else if (ice) { // trodden snow, and sheets of polished ice with a snowy rim
        if (c !== 'i') {
          for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.6)' : 'rgba(150,180,208,.2)'; g.beginPath(); g.ellipse(x + hash(x, y, k + 60), y + hash(x, y, k + 90), .16, .06, hash(x, y, k) * 3, 0, TAU); g.fill(); }
          for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(120,160,200,.45)'; g.fillRect(x + hash(x, y, k + 20), y + hash(x, y, k + 30), .03, .03); }
        } else {
          g.fillStyle = '#8CCDEB'; g.fillRect(x - .005, y - .005, 1.01, 1.01);
          for (let k = 0; k < 3; k++) shard(g, x + hash(x, y, k + 40), y + hash(x, y, k + 43), .5, hash(x, y, k + 46) * 3, k % 2 ? 'rgba(255,255,255,.12)' : 'rgba(40,120,180,.1)');
          g.save(); g.beginPath(); g.rect(x, y, 1, 1); g.clip(); g.strokeStyle = 'rgba(255,255,255,.55)'; for (const [o, lw] of [[.1, .12], [.34, .04]]) { g.lineWidth = lw; const u = ((x + y) % 3) * .33 + o; g.beginPath(); g.moveTo(x + u - .6, y + 1.1); g.lineTo(x + u + .5, y - .1); g.stroke(); } g.restore(); // reflections
          g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .018; g.beginPath(); g.arc(x + hash(x, y, 70), y + hash(x, y, 71) + .5, .5, 4, 5.1); g.stroke(); // skate marks
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!'i#Bo'.includes(at(x + a, y + b))) for (let k = 0; k < 7; k++) { const u = k / 6; g.fillStyle = '#EEF5FA'; g.beginPath(); g.arc(x + (a ? (a > 0 ? 1 : 0) : u), y + (b ? (b > 0 ? 1 : 0) : u), .07 + hash(x, y, k + 80) * .06, 0, TAU); g.fill(); }
        }
      } else if (garden) { // raked gravel, a stepping stone here and there
        for (let k = 0; k < 26; k++) { g.fillStyle = ['rgba(150,122,86,.3)', 'rgba(255,255,255,.65)', 'rgba(190,165,128,.45)'][k % 3]; g.beginPath(); g.ellipse(x + hash(x, y, k + 60), y + hash(x, y, k + 90), .035, .024, hash(x, y, k) * 3, 0, TAU); g.fill(); }
        if (c === '.' && (x * 2 + y * 3) % 7 === 0) for (const [o, col] of [[.03, 'rgba(120,92,58,.28)'], [0, '#DDD3C0'], [-.015, '#E8DFCE']]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, d = .3 + hash(x, y, k + 40) * .07 + Math.min(0, o); g.lineTo(x + .5 + o + Math.cos(a) * d, y + .5 + o + Math.sin(a) * d * .85); } g.closePath(); g.fill(); }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + a, y + b) === '#') for (let k = 0; k < 5; k++) { const u = hash(x, y, k + a * 3 + b * 5 + 20); leaf(g, x + (a ? (a > 0 ? 1 : 0) : u), y + (b ? (b > 0 ? 1 : 0) : u), Math.atan2(-b, -a) + (hash(x, y, k + 31) - .5) * 1.4, .13 + hash(x, y, k + 33) * .1, GARDEN[k % 4]); } // grass along the hedge
      } else {
      const t = hash(x, y); // hand-cut sandstone: every slab a little different
      g.fillStyle = `rgba(${t < .5 ? '255,246,222' : '201,150,92'},${.05 + Math.abs(t - .5) * .34})`; g.fillRect(x, y, 1, 1);
      for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? 'rgba(150,100,55,.16)' : 'rgba(255,255,255,.3)'; g.fillRect(x + hash(x, y, k + 60), y + hash(x, y, k + 70), .03, .03); }
      g.strokeStyle = 'rgba(160,112,64,.38)'; g.lineWidth = .025; g.strokeRect(x, y, 1, 1);
      g.strokeStyle = 'rgba(255,250,235,.55)'; g.lineWidth = .02; g.beginPath(); g.moveTo(x + .03, y + .97); g.lineTo(x + .03, y + .03); g.lineTo(x + .97, y + .03); g.stroke();
      if (c === '.' && (x + y * 2) % 5 === 0) { // painted inlay
        g.save(); g.translate(x + .5, y + .5); g.globalAlpha = .34;
        for (let k = 0; k < 8; k++) leaf(g, 0, 0, k / 8 * TAU, .36, k % 2 ? '#C9603C' : '#2F8F88');
        g.fillStyle = '#EED9B2'; g.beginPath(); g.arc(0, 0, .07, 0, TAU); g.fill(); g.restore();
      }
      }
      if (c === 'o' && !glass) { const s = g.createRadialGradient(x + .5, y + .5, .36, x + .5, y + .5, .52); for (const [k, col] of hot ? [[0, '#3A2626'], [.5, '#6B5552'], [1, 'rgba(107,85,82,0)']] : night ? [[0, '#3A3060'], [.5, '#6D6096'], [1, 'rgba(109,96,150,0)']] : ice ? [[0, '#5B93BE'], [.5, '#9CC4DF'], [1, 'rgba(156,196,223,0)']] : [[0, '#A9743F'], [.5, '#C99B62'], [1, 'rgba(201,155,98,0)']]) s.addColorStop(k, col); g.fillStyle = s; g.fillRect(x, y, 1, 1); }
    }
    // Shadow the walls throw to the lower right, then a soft dark seam where wall meets floor. shadowOffset is in pixels.
    g.save(); g.beginPath(); g.rect(.2, .2, w.w - .4, w.h - .4); g.clip();
    for (const [o, b, a] of [[.2, .1, .34], [.02, .16, .42]]) { g.shadowColor = `rgba(${ink},${a})`; g.shadowBlur = b * q; g.shadowOffsetX = o * q; g.shadowOffsetY = o * 1.15 * q; g.fillStyle = '#1B6B68'; wall.trace(g); g.fill(); }
    g.restore();
  }, LAWN);
  const side = a => layer(g => { g.fillStyle = a; wall.trace(g); g.fill(); }, 0, .5); // plain colour: half the pixels will do
  const pots = [];
  const top = layer(g => {
    g.save(); wall.trace(g); g.clip();
    if (hot) { // black stone with glowing veins and a gold edge
      g.fillStyle = '#2B2226'; g.fillRect(0, 0, w.w, w.h);
      for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (at(x, y) === '#') {
        for (let k = 0; k < 6; k++) shard(g, x + hash(x, y, k), y + hash(x, y, k + 10), .2 + hash(x, y, k + 20) * .25, hash(x, y, k + 30) * TAU, ['#3A2F34AA', '#1D1619AA', '#4A3D42AA'][k % 3]);
        if (hash(x, y, 60) < .45) for (const [c, lw] of [['rgba(255,90,20,.35)', .13], ['#FF7A1F', .05], ['#FFD466', .02]]) { let a = hash(x, y, 61) * TAU, px = x + .5, py = y + .5; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 4; j++) { a += (hash(x, y, j + 62) - .5) * 1.6; px += Math.cos(a) * .2; py += Math.sin(a) * .2; g.lineTo(px, py); } g.stroke(); }
      }
      wall.trace(g); g.strokeStyle = '#120C0E'; g.lineWidth = .3; g.stroke(); wall.trace(g); g.strokeStyle = '#C98A2B'; g.lineWidth = .13; g.stroke();
    } else if (night) { // striped cloth roofs of the market stalls, one colour per stretch of wall
      g.fillStyle = '#5B2E63'; g.fillRect(0, 0, w.w, w.h);
      for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (at(x, y) === '#') {
        const [c1, c2] = [['#D8425F', '#F8E8D0'], ['#2E9C9C', '#F8E8D0'], ['#E59A2F', '#8E2F4E'], ['#6C4BC4', '#F2C6E6']][Math.floor(hash(Math.floor(x / 3), Math.floor(y / 3), 90) * 4)], flat = y % 3 === 0;
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? c2 : c1; flat ? g.fillRect(x + k / 4, y, .255, 1.005) : g.fillRect(x, y + k / 4, 1.005, .255); }
        const s = flat ? g.createLinearGradient(0, y, 0, y + 1) : g.createLinearGradient(x, 0, x + 1, 0); s.addColorStop(0, 'rgba(20,6,50,.42)'); s.addColorStop(.5, 'rgba(255,255,255,.12)'); s.addColorStop(1, 'rgba(20,6,50,.42)'); g.fillStyle = s; g.fillRect(x, y, 1.005, 1.005); // sagging cloth
      }
      wall.trace(g); g.strokeStyle = '#3A1C4E'; g.lineWidth = .16; g.stroke();
    } else if (ice) { // blocks of blue ice with a cap of snow
      g.fillStyle = '#6BB9E4'; g.fillRect(0, 0, w.w, w.h);
      for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (at(x, y) === '#') for (let k = 0; k < 9; k++) shard(g, x + hash(x, y, k), y + hash(x, y, k + 10), .2 + hash(x, y, k + 20) * .3, hash(x, y, k + 30) * TAU, FROST[k % 5] + (k % 5 === 4 ? '88' : 'AA'));
      wall.trace(g); g.strokeStyle = 'rgba(30,96,150,.55)'; g.lineWidth = .3; g.stroke(); wall.trace(g); g.strokeStyle = '#F4FAFE'; g.lineWidth = .15; g.stroke();
      for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (at(x, y) === '#' && hash(x, y, 95) < .6) { g.fillStyle = 'rgba(248,252,255,.92)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + .3 + hash(x, y, k + 96) * .4, y + .3 + hash(x, y, k + 99) * .4, .2, .13, 0, 0, TAU); g.fill(); } }
    } else if (garden) { // clipped hedge: dark at the rim, leaves catching the light in the middle
      g.fillStyle = '#2E7D3A'; g.fillRect(0, 0, w.w, w.h);
      for (let n = 0; n < 3; n++) for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (at(x, y) === '#') for (let k = 0; k < 13; k++) leaf(g, x + hash(x, y, k + n * 40), y + hash(x, y, k + n * 40 + 15), hash(x, y, k + n * 40 + 30) * TAU, .15 + hash(x, y, k + n * 9) * .12, GARDEN[[4, 0, 1, 1, 2, 2, 3][(k + n * 2) % 7]]);
      wall.trace(g); g.strokeStyle = 'rgba(14,60,30,.4)'; g.lineWidth = .34; g.stroke(); wall.trace(g); g.strokeStyle = 'rgba(14,60,30,.35)'; g.lineWidth = .16; g.stroke();
    } else {
    g.fillStyle = '#2FA097'; g.fillRect(0, 0, w.w, w.h);
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(5,50,55,.06)'; g.beginPath(); g.ellipse(x + hash(x, y, k), y + hash(x, y, k + 5), .3, .12, hash(x, y, k + 8) * 3, 0, TAU); g.fill(); }
    wall.trace(g); g.strokeStyle = '#157A74'; g.lineWidth = .36; g.stroke(); // painted border: dark band, cream line, bright lip
    wall.trace(g); g.strokeStyle = '#F6E7C4'; g.lineWidth = .2; g.stroke();
    wall.trace(g); g.strokeStyle = '#1E8A83'; g.lineWidth = .13; g.stroke();
    }
    g.restore();
    wall.trace(g); g.strokeStyle = hot ? '#FFE08A' : night ? '#FFC96B' : ice ? '#FFFFFF' : garden ? 'rgba(205,255,150,.6)' : 'rgba(190,255,240,.55)'; g.lineWidth = .03; g.stroke();
    for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
      const c = at(x, y);
      if (c === '#' && hot) { if (x % 3 === 0 && y % 3 === 0 && hash(x, y, 81) < .2) pots.push([x + .5, y + .5, 9]); }
      else if (c === '#' && night) { if (x % 3 === 0 && y % 3 === 0 && hash(x, y, 81) < .3) pots.push([x + .5, y + .5, Math.floor(hash(x, y, 80) * 3)]); }
      else if (c === '#' && ice) { if (x % 3 === 0 && y % 3 === 0 && hash(x, y, 81) < .2) pots.push([x + .5, y + .5, 9]); }
      else if (c === '#' && garden) {
        if (x % 3 === 0 && y % 3 === 0 && hash(x, y, 81) < .2) pots.push([x + .5, y + .5, Math.floor(hash(x, y, 80) * 4)]);
        else if (hash(x, y, 82) < .4) flower(g, x + .3 + hash(x, y, 83) * .4, y + .3 + hash(x, y, 84) * .4, .1, ...(hash(x, y, 85) < .5 ? ['#FFFFFF', '#FFE9A8'] : ['#FF8FB8', '#FFD9E6']));
      } else if (c === '#') {
        let all = true; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) all &&= at(x + a, y + b) === '#';
        if (all) pots.push([x + .5, y + .5, Math.floor(hash(x, y, 80) * 4)]);
        else if ((x + y) % 2 === 0) { g.fillStyle = 'rgba(246,231,196,.75)'; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; g.beginPath(); g.arc(x + .5 + Math.cos(a) * .1, y + .5 + Math.sin(a) * .1, .055, 0, TAU); g.fill(); } g.fillStyle = '#F2A33A'; g.beginPath(); g.arc(x + .5, y + .5, .05, 0, TAU); g.fill(); }
      }
    }
  });
  return { floor, low: side(hot ? '#0E090B' : night ? '#241040' : ice ? '#1D5C8C' : garden ? '#123D22' : '#0D3F42'), high: side(hot ? '#3A2A2C' : night ? '#4B2560' : ice ? '#3E93C6' : garden ? '#256B37' : '#166460'), top, pots, bricks };
}

// ---------- moving parts; ctx is in cells ----------
export function belt(ctx, w, x, y, c, t) {
  const [dx, dy] = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] }[c], same = (a, b) => w.t[y + b]?.[x + a] === c;
  ctx.save(); ctx.translate(x + .5, y + .5); ctx.rotate(Math.atan2(dy, dx)); // from here on the belt runs to the right
  ctx.beginPath(); ctx.rect(-.505, -.505, 1.01, 1.01); ctx.clip();
  ctx.fillStyle = '#3A3D49'; ctx.fillRect(-.51, -.51, 1.02, 1.02);
  const o = t * .9 % .25;
  for (let k = -3; k < 3; k++) { ctx.fillStyle = '#4A4E5D'; ctx.fillRect(k * .25 + o, -.5, .11, 1); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(k * .25 + o, -.5, .02, 1); }
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const k of [-1, 0, 1]) { const a = k + t * .9 % 1; for (const [col, lw, s] of [['rgba(0,0,0,.35)', .13, .03], ['#FFC53D', .1, 0]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a - .12, -.2 + s); ctx.lineTo(a + .08, s); ctx.lineTo(a - .12, .2 + s); ctx.stroke(); } }
  for (const s of [-1, 1]) if (!same(-dy * s, dx * s)) { // steel rail with bolts along the open side
    ctx.fillStyle = '#7F8CA0'; ctx.fillRect(-.51, s > 0 ? .4 : -.5, 1.02, .1); ctx.fillStyle = '#D7DEE8'; ctx.fillRect(-.51, s > 0 ? .4 : -.5, 1.02, .03);
    ctx.fillStyle = '#4C5667'; for (const b of [-.3, .2]) { ctx.beginPath(); ctx.arc(b, s * .45, .025, 0, TAU); ctx.fill(); }
  }
  for (const s of [-1, 1]) if (!same(dx * s, dy * s)) { // turning roller at each end
    const g = ctx.createLinearGradient(s * .5, 0, s * .34, 0); g.addColorStop(0, '#59657A'); g.addColorStop(.45, '#E6ECF4'); g.addColorStop(1, '#6C788D'); ctx.fillStyle = g; ctx.fillRect(s > 0 ? .36 : -.5, -.5, .14, 1);
    ctx.fillStyle = 'rgba(40,48,62,.6)'; for (let k = 0; k < 5; k++) ctx.fillRect(s > 0 ? .36 : -.5, -.5 + (k * .2 + t * .5) % 1, .14, .025);
  }
  ctx.restore();
}
export function hole(ctx, x, y, r, sx, sy, cold) { // sx, sy: which way the depth leans
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  (cold === 'hot' ? ['#6E5048', '#4A302C', '#2E1A1A', '#3A100A', '#160606'] : cold ? ['#5E9CC6', '#3A749F', '#1F4B70', '#0F2A44', '#050F1C'] : ['#8A5930', '#6A4122', '#452814', '#26140A', '#0C0604']).forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - sx * k * .28 + .02 * k, y - sy * k * .28 + .025 * k, r * (1.02 - k * .05), 0, TAU); ctx.fill(); });
  ctx.restore();
  ctx.lineWidth = .035; ctx.strokeStyle = 'rgba(255,240,205,.9)'; ctx.beginPath(); ctx.arc(x, y, r + .01, .35, 2.2); ctx.stroke();
  ctx.strokeStyle = cold ? 'rgba(28,58,104,.6)' : 'rgba(90,50,20,.55)'; ctx.beginPath(); ctx.arc(x, y, r + .01, 3.4, 5.6); ctx.stroke();
}
export function rangoli(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  const p = t * .7 % 1; ctx.strokeStyle = `rgba(226,87,43,${.6 * (1 - p)})`; ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(0, 0, .5 + p * .45, 0, TAU); ctx.stroke();
  for (const [n, l, c, c2, s] of [[12, .8, '#E2572B', '#F59A1B', .25], [12, .62, '#E8468A', '#FFC53D', -.35], [8, .47, '#2F8F88', '#F6E7C4', .5]]) for (let i = 0; i < n; i++) leaf(ctx, 0, 0, i / n * TAU + t * s, l, i % 2 ? c : c2);
  const g = ctx.createRadialGradient(-.08, -.1, .02, 0, 0, .34); g.addColorStop(0, '#FFF0B8'); g.addColorStop(.6, '#E3A92F'); g.addColorStop(1, '#8F5F10'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .37, 0, TAU); ctx.fill(); // brass cup
  // Lit from inside, so nobody takes it for a hole.
  const l = ctx.createRadialGradient(.05, .1, 0, .03, .05, .33); l.addColorStop(0, '#FFF6C9'); l.addColorStop(.35 + .08 * Math.sin(t * 3), '#FFC443'); l.addColorStop(.75, '#A85E0C'); l.addColorStop(1, '#4E2606'); ctx.fillStyle = l; ctx.beginPath(); ctx.arc(0, 0, .29, 0, TAU); ctx.fill();
  ctx.restore();
}
/** Light rising from the goal, so you can find it from afar. */
export function beam(ctx, x, y, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[.46, .22], [.24, .3], [.08, .5]]) { const g = ctx.createLinearGradient(0, y, 0, y - 3.4); g.addColorStop(0, `rgba(255,190,70,${a * (.85 + .15 * Math.sin(t * 4))})`); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - w, y - 3.4, w * 2, 3.4); }
  for (let i = 0; i < 9; i++) { const k = (t * .35 + i / 9) % 1; ctx.fillStyle = `rgba(255,240,190,${(1 - k) * .9})`; ctx.beginPath(); ctx.arc(x + Math.sin(i * 5 + t) * .36, y - k * 3, .035, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ---------- explosion ----------
// Colours of a puff from birth to end: [shade, body, light]. Fire cools down into smoke.
const HEAT = [['#FF9A1F', '#FFD640', '#FFFDEB'], ['#E2451C', '#FF9322', '#FFE36A'], ['#8E3322', '#D85A22', '#FFA63A'], ['#6B5148', '#84695D', '#957A6B'], ['#A08C7C', '#B09D8C', '#BBAA99'], ['#CDB794', '#D6C19F', '#DDCAA9']].map(r => r.map(rgb));
/** Draws all puffs in three passes (shade, body, light), so they melt into one round cloud. b.u is 0..1 of its life. */
export function cloud(ctx, puffs) {
  // Smoke thins out as it ages, back to the colour of the floor.
  for (let pass = 0; pass < 3; pass++) for (const b of puffs) {
    const h = Math.min(.999, (b.from || 0) + b.u * b.cool) * (HEAT.length - 1), i = Math.floor(h), k = h - i, c = HEAT[i][pass].map((v, j) => Math.round(v + (HEAT[i + 1][pass][j] - v) * k));
    const grow = 1 - (1 - Math.min(1, b.u / .22)) ** 3, r = b.size * grow * (b.u < .5 ? 1 : 1 - ((b.u - .5) / .5) ** 1.6), o = [0, .14, .3][pass];
    if (r <= .01) continue;
    ctx.fillStyle = `rgba(${c},${Math.min(1, (1 - b.u) * 2.4) * (b.from ? .7 : 1)})`; ctx.beginPath(); ctx.arc(b.x - r * o * .8, b.y - b.z - r * o, r * [1, .8, .45][pass], 0, TAU); ctx.fill();
  }
}
/** The first instant: a white, jagged star. k: 0..1. */
export function flash(ctx, x, y, r, k) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 1 - k * k;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2); g.addColorStop(0, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, TAU); ctx.fill();
  for (const [q, c] of [[1, '#FFB52E'], [.8, '#FFF0A8'], [.58, '#FFFFFF']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, l = r * q * (.75 + k * .5) * (i % 2 ? .52 : .85 + hash(i, 3) * .5); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); } ctx.fill(); }
  ctx.restore();
}
/** A tumbling lump of brick or wood with its own shadow. */
export function chunk(ctx, b) {
  const s = b.size, a = b.spin + b.turn * b.age, end = Math.min(1, (1 - b.u) * 5);
  ctx.fillStyle = `rgba(60,28,8,${.32 * end / (1 + b.z)})`; ctx.beginPath(); ctx.ellipse(b.x + .05 + b.z * .25, b.y + .07 + b.z * .25, s * .62, s * .42, 0, 0, TAU); ctx.fill();
  const shape = (o, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 5; i++) { const t = a + i / 5 * TAU, r = s * (.42 + hash(i, b.seed) * .24) * end; ctx.lineTo(b.x + Math.cos(t) * r * b.long, b.y - b.z + o + Math.sin(t) * r); } ctx.closePath(); ctx.fill(); };
  shape(s * .22, b.tone[0]); shape(0, b.tone[1]); ctx.save(); ctx.globalAlpha = .55; shape(-s * .05, b.tone[2]); ctx.restore();
}
/** What stays on the floor: soot, a cracked slab and embers that die down. age in seconds. */
export function scorch(ctx, x, y, age) {
  const k = Math.min(1, age * 6), g = ctx.createRadialGradient(x, y, .1, x, y, 1.35 * k + .01); g.addColorStop(0, 'rgba(38,20,10,.8)'); g.addColorStop(.45, 'rgba(56,30,14,.5)'); g.addColorStop(1, 'rgba(70,40,18,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 1.35, 0, TAU); ctx.fill();
  ctx.lineCap = 'round'; const hot = Math.max(0, 1 - age / 4);
  for (let i = 0; i < 9; i++) {
    let a = i / 9 * TAU + hash(i, 21) * .5, px = x + Math.cos(a) * .12, py = y + Math.sin(a) * .12; ctx.beginPath(); ctx.moveTo(px, py);
    for (let j = 0; j < 3; j++) { a += (hash(i, j, 22) - .5) * 1.1; px += Math.cos(a) * (.1 + hash(i, j, 23) * .1); py += Math.sin(a) * (.1 + hash(i, j, 23) * .1); ctx.lineTo(px, py); }
    ctx.strokeStyle = 'rgba(28,13,6,.5)'; ctx.lineWidth = .028; ctx.stroke(); if (hot) { ctx.strokeStyle = `rgba(255,${Math.round(90 + 90 * hot)},30,${hot * (.7 + .3 * Math.sin(age * 9 + i))})`; ctx.lineWidth = .022; ctx.stroke(); }
  }
}
// ---------- springs, power-ups, tornado ----------
/** Side slices of a spring wall: seg = [x, y, width, height] in tiles. */
export function springSide(ctx, [x, y, w, h], i) { ctx.fillStyle = i < .5 ? '#6E1F22' : i < .8 ? '#E9E2D0' : '#A8322E'; ctx.beginPath(); ctx.roundRect(x + .04, y + .04, w - .08, h - .08, .22); ctx.fill(); }
/** Its padded top. k: 1 just hit, 0 at rest. */
export function springTop(ctx, [x, y, w, h], k, t) {
  const long = Math.max(w, h), wob = k * Math.sin(t * 42) * .1;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); if (h > w) ctx.rotate(Math.PI / 2); ctx.scale(1 + wob, 1 - wob * 1.6);
  const l = long / 2 - .04, box = (m, r) => { ctx.beginPath(); ctx.roundRect(-l + m, -.46 + m, (l - m) * 2, .92 - m * 2, r); };
  ctx.fillStyle = '#C93A32'; box(0, .24); ctx.fill(); ctx.fillStyle = k > .05 ? '#FF7A55' : '#E8564A'; box(.07, .18); ctx.fill();
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [c, lw, o] of [['rgba(90,14,20,.45)', .11, .04], ['#FFF3D0', .1, 0]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); const n = Math.round(long * 4); for (let i = 0; i <= n; i++) ctx.lineTo(-l + .22 + (l * 2 - .44) * i / n, (i % 2 ? .19 : -.19) + o); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.roundRect(-l + .14, -.38, l * 2 - .28, .08, .04); ctx.fill(); ctx.restore();
}
export const TONES = { dizzy: ['#6B2FA0', '#A65BE0', '#F0D9FF'], heavy: ['#2E3440', '#69748A', '#E3E9F2'], light: ['#2B86B8', '#7CD0F2', '#FFFFFF'], smoke: ['#1E1A1C', '#5B5256', '#E9E1DC'] };
function rug(g, x, y, v) {
  g.save(); g.translate(x, y); g.rotate(v * 3); const [a, b] = [['#C23B5A', '#F2C14E'], ['#2C8C94', '#F6E3C0'], ['#8A4BC0', '#F2A6D0']][Math.floor(v * 3)];
  g.fillStyle = a; g.fillRect(-.55, -.36, 1.1, .72); g.strokeStyle = b; g.lineWidth = .05; g.strokeRect(-.47, -.28, .94, .56); g.fillStyle = b; g.beginPath(); g.moveTo(-.25, 0); g.lineTo(0, -.18); g.lineTo(.25, 0); g.lineTo(0, .18); g.fill(); g.restore();
}
export const LAMPS = ['255,190,90', '255,120,170', '100,225,235'];
/** Paper lantern from above. */
export function lantern(ctx, x, y, n, t) {
  const c = LAMPS[n], g = ctx.createRadialGradient(x - .05, y - .06, .02, x, y, .34); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.45, `rgb(${c})`); g.addColorStop(1, `rgba(${c},.85)`);
  ctx.fillStyle = 'rgba(20,6,50,.5)'; ctx.beginPath(); ctx.arc(x + .05, y + .07, .35, 0, TAU); ctx.fill(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, .32, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,40,.45)'; ctx.lineWidth = .025; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.sin(t + x) * .1; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * .09, y + Math.sin(a) * .09); ctx.lineTo(x + Math.cos(a) * .31, y + Math.sin(a) * .31); ctx.stroke(); } ctx.fillStyle = '#7A2E3E'; ctx.beginPath(); ctx.arc(x, y, .08, 0, TAU); ctx.fill();
}
export const PORTALS = { 1: ['70,225,255', '#0B3E63'], 2: ['255,170,50', '#5E2A06'], 3: ['255,95,190', '#5A0E48'] };
export function portal(ctx, x, y, t, n) {
  const [c, deep] = PORTALS[n]; ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, .2, 0, 0, .85); g.addColorStop(0, `rgba(${c},.6)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .85, 0, TAU); ctx.fill();
  ctx.fillStyle = deep; ctx.beginPath(); ctx.arc(0, 0, .44, 0, TAU); ctx.fill(); ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? '#FFFFFF' : `rgb(${c})`; ctx.globalAlpha = .85; ctx.beginPath(); for (let k = 0; k <= 10; k++) { const r = .42 * (1 - k / 11), a = i / 5 * TAU + t * 2.6 + k * .32; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.lineWidth = i % 2 ? .025 : .06; ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.strokeStyle = `rgb(${c})`; ctx.lineWidth = .08; ctx.beginPath(); ctx.arc(0, 0, .45, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = .025; ctx.beginPath(); ctx.arc(0, 0, .45, t * 3, t * 3 + 4); ctx.stroke(); ctx.restore();
}
/** g: position and awake; [mx, my]: where it looks. */
export function ghost(ctx, g, t, mx, my, hot) {
  const up = g.awake > 0, a = Math.atan2(my - g.y, mx - g.x), bob = Math.sin(t * (up ? 5 : 1.6) + g.hx) * .05; ctx.save(); ctx.translate(g.x, g.y - .12 + bob); ctx.globalAlpha = up ? .94 : .6;
  const l = ctx.createRadialGradient(0, 0, .2, 0, 0, 1); l.addColorStop(0, hot ? `rgba(255,140,40,${up ? .65 : .3})` : up ? 'rgba(190,255,235,.5)' : 'rgba(170,190,255,.3)'); l.addColorStop(1, hot ? 'rgba(255,90,20,0)' : 'rgba(170,220,255,0)'); ctx.fillStyle = l; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
  const b = ctx.createLinearGradient(0, -.4, 0, .5); b.addColorStop(0, '#FFFFFF'); b.addColorStop(1, hot ? (up ? '#FF7A1F' : '#E9A06A') : up ? '#A9F0DC' : '#A9B8F0'); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, -.04, .37, Math.PI, 0); ctx.lineTo(.37, .36);
  for (let i = 0; i < 4; i++) { const x1 = .37 - (i + 1) * .185; ctx.quadraticCurveTo(x1 + .0925, .36 + (i % 2 ? -.14 : .16) + Math.sin(t * 6 + i) * .05, x1, .36); } ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  const ex = up ? Math.cos(a) * .06 : 0, ey = up ? Math.sin(a) * .05 : 0; ctx.fillStyle = ctx.strokeStyle = '#2A1B4E'; ctx.lineWidth = .04; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); if (up) { ctx.ellipse(s * .13 + ex, -.06 + ey, .06, .09, 0, 0, TAU); ctx.fill(); } else { ctx.arc(s * .13, -.08, .05, .2, Math.PI - .2); ctx.stroke(); } }
  if (up) { ctx.beginPath(); ctx.ellipse(ex, .15 + ey, .07, .05 + Math.abs(Math.sin(t * 5)) * .04, 0, 0, TAU); ctx.fill(); } else { ctx.fillStyle = '#E6E9FF'; ctx.font = '700 .3px sans-serif'; const z = t * .5 % 1; ctx.globalAlpha = 1 - z; ctx.fillText('z', .3 + z * .2, -.3 - z * .4); }
  ctx.restore();
}
/** Soft round light to be scaled. */
export function glow(c0 = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, `rgba(${c0},1)`); l.addColorStop(.45, `rgba(${c0},.6)`); l.addColorStop(1, `rgba(${c0},0)`); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return c; }
/** Thin floor over dark water. age 0 whole, up to CRACK cracking, then open until it freezes again (part = how far frozen over). */
export function thinIce(ctx, x, y, age, crack, freeze) {
  const broken = age > crack, h = (k, l = 0) => hash(x, y, k + 300, l);
  ctx.fillStyle = '#0E3B5C'; ctx.fillRect(x, y, 1.005, 1.005);
  if (broken) {
    const g = ctx.createRadialGradient(x + .5, y + .5, .1, x + .5, y + .5, .75); g.addColorStop(0, '#062238'); g.addColorStop(1, '#1B5C85'); ctx.fillStyle = g; ctx.fillRect(x, y, 1.005, 1.005);
    const back = Math.max(0, (age - freeze + 1) / 1); // the last second closes it again
    for (let k = 0; k < 5; k++) shard(ctx, x + .15 + h(k) * .7, y + .15 + h(k, 1) * .7 + Math.sin(age * 2 + k) * .03, .13 + h(k, 2) * .1 + back * .35, h(k, 3) * 6 + age * .2, k % 2 ? '#BCE4F5' : '#93CDE8');
    if (back) { ctx.fillStyle = `rgba(150,208,232,${back * .8})`; ctx.fillRect(x, y, 1.005, 1.005); }
    return;
  }
  ctx.fillStyle = 'rgba(110,184,216,.8)'; ctx.fillRect(x, y, 1.005, 1.005);
  for (let k = 0; k < 4; k++) { ctx.strokeStyle = 'rgba(230,248,255,.5)'; ctx.lineWidth = .02; ctx.beginPath(); ctx.arc(x + h(k), y + h(k, 1), .05 + h(k, 2) * .07, 0, TAU); ctx.stroke(); } // trapped bubbles
  const k1 = age / crack, n = 4 + Math.floor(k1 * 5); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { // fine cracks show it is thin; they shoot out when it gives way
    let a = i / n * TAU + h(i, 4), px = x + .5, py = y + .5; ctx.strokeStyle = k1 ? '#FFFFFF' : 'rgba(240,250,255,.75)'; ctx.lineWidth = .02 + k1 * .035; ctx.beginPath(); ctx.moveTo(px, py);
    for (let j = 0; j < 3; j++) { a += (h(i, j + 5) - .5) * 1.2; px = Math.max(x, Math.min(x + 1, px + Math.cos(a) * (.1 + k1 * .1))); py = Math.max(y, Math.min(y + 1, py + Math.sin(a) * (.1 + k1 * .1))); ctx.lineTo(px, py); } ctx.stroke();
  }
}
/** Snowy fir from above. */
export function pine(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(40,80,130,.28)'; ctx.beginPath(); ctx.arc(x + r * .3, y + r * .35, r * .9, 0, TAU); ctx.fill();
  for (const [k, c] of [[1, '#2B6B62'], [.74, '#3C8878'], [.5, '#CFE6EC'], [.28, '#FFFFFF']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + k * 3, d = r * k * (i % 2 ? .68 : 1); ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.closePath(); ctx.fill(); }
}
/** Cluster of ice crystals that glints now and then. */
export function crystal(ctx, x, y, t) {
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + hash(x, y, i) * .5, l = .32 + hash(x, y, i + 9) * .2, cx = Math.cos(a), cy = Math.sin(a), tip = [x + cx * l, y + cy * l];
    for (const [s, c] of [[1, '#4CA6DA'], [-1, '#D5F1FC']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cx * l * .6 - cy * .1 * s, y + cy * l * .6 + cx * .1 * s); ctx.lineTo(...tip); ctx.closePath(); ctx.fill(); }
  }
  const g = Math.max(0, Math.sin(t * 1.3 + x * 3)) ** 12; if (g > .05) { ctx.strokeStyle = `rgba(255,255,255,${g})`; ctx.lineWidth = .04; ctx.beginPath(); ctx.moveTo(x - .3 * g, y); ctx.lineTo(x + .3 * g, y); ctx.moveTo(x, y - .3 * g); ctx.lineTo(x, y + .3 * g); ctx.stroke(); }
}
/** One height slice of a sliding garden gate; z = 1 is the top. g.k: 0 shut, 1 open. */
export function gate(ctx, g, z, t) {
  const up = g.b > g.a, long = Math.max(g.a, g.b), len = long / 2 * (1 - g.k * .86);
  ctx.save(); ctx.translate(g.x + g.a / 2, g.y + g.b / 2); if (up) ctx.rotate(Math.PI / 2);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -long / 2 : long / 2 - len;
    ctx.fillStyle = z < .5 ? '#7A6A55' : z < 1 ? '#C9BBA2' : '#FFFBF0'; ctx.beginPath(); ctx.roundRect(x0, -.2, len, .4, .07); ctx.fill();
    if (z < 1) continue;
    ctx.fillStyle = 'rgba(120,98,70,.5)'; for (let k = 1; k < 5; k++) ctx.fillRect(x0 + len * k / 5 - .012, -.2, .024, .4);
    ctx.fillStyle = '#D9CDB6'; ctx.fillRect(x0, -.03, len, .06);
    const lamp = s * (long / 2 - .12), c = g.shut ? '#E2452B' : g.soon ? (Math.sin(t * 20) > 0 ? '#FFC53D' : '#8A6A1E') : '#48C268'; // red shut, amber about to close, green open
    const l = ctx.createRadialGradient(lamp, 0, 0, lamp, 0, .34); l.addColorStop(0, c); l.addColorStop(1, c + '00'); ctx.fillStyle = l; ctx.beginPath(); ctx.arc(lamp, 0, .34, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3B4048'; ctx.beginPath(); ctx.arc(lamp, 0, .13, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lamp, 0, .095, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(lamp - .03, -.03, .025, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
/** A floating token for something that changes the marble: spiral, weight or feather. */
export function token(ctx, x, y, t, name) {
  const [dark, mid, pale] = TONES[name], up = .1 + .05 * Math.sin(t * 2.6 + x);
  ctx.fillStyle = 'rgba(70,35,12,.35)'; ctx.beginPath(); ctx.ellipse(x + .1, y + .16, .32, .26, 0, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x, y, .2, x, y, .62); g.addColorStop(0, mid + '88'); g.addColorStop(1, mid + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, .62, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y - up); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, .05, .36, 0, TAU); ctx.fill(); ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(0, 0, .36, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = .035; ctx.beginPath(); ctx.arc(0, 0, .31, 0, TAU); ctx.stroke();
  ctx.strokeStyle = ctx.fillStyle = pale; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = .06;
  if (name === 'dizzy') { ctx.rotate(-t * 2.2); ctx.beginPath(); for (let a = 0; a < 13; a += .3) ctx.lineTo(Math.cos(a) * a * .018, Math.sin(a) * a * .018); ctx.stroke(); }
  else if (name === 'heavy') { ctx.beginPath(); ctx.moveTo(-.12, -.07); ctx.lineTo(.12, -.07); ctx.lineTo(.2, .18); ctx.lineTo(-.2, .18); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, -.13, .075, 0, TAU); ctx.stroke(); }
  else if (name === 'smoke') for (const [a, b, r] of [[-.12, .06, .1], [.02, -.05, .14], [.14, .06, .1]]) { ctx.beginPath(); ctx.arc(a + Math.sin(t * 2 + a * 9) * .02, b, r, 0, TAU); ctx.fill(); }
  else { ctx.rotate(.6 + Math.sin(t * 2) * .15); ctx.beginPath(); ctx.moveTo(0, .22); ctx.quadraticCurveTo(-.2, -.02, 0, -.25); ctx.quadraticCurveTo(.2, -.02, 0, .22); ctx.fill(); ctx.strokeStyle = mid; ctx.lineWidth = .03; ctx.beginPath(); ctx.moveTo(0, .24); ctx.lineTo(0, -.15); ctx.moveTo(0, .06); ctx.lineTo(.08, -.01); ctx.moveTo(0, .01); ctx.lineTo(-.08, -.06); ctx.stroke(); }
  ctx.restore();
}
/** Moving light and bubbles on a tile of lava; its base is painted into the floor. */
export function lava(ctx, x, y, t) {
  for (let k = 0; k < 3; k++) { const u = t * .35 + hash(x, y, k) * 9; ctx.fillStyle = k ? 'rgba(255,214,90,.5)' : 'rgba(255,120,30,.6)'; ctx.beginPath(); ctx.ellipse(x + .5 + Math.sin(u + k * 2) * .24, y + .5 + Math.cos(u * 1.3 + k) * .24, .2, .1, u * .4, 0, TAU); ctx.fill(); }
  const b = (t * .6 + hash(x, y, 7) * 3) % 2.2; if (b < 1) { const X = x + .25 + hash(x, y, 8) * .5, Y = y + .25 + hash(x, y, 9) * .5; ctx.fillStyle = b < .8 ? '#FFC23F' : 'rgba(255,240,170,.5)'; ctx.beginPath(); ctx.arc(X, Y, b < .8 ? b * .15 : .2, 0, TAU); ctx.fill(); if (b < .8) { ctx.fillStyle = '#FFF2B8'; ctx.beginPath(); ctx.arc(X - b * .04, Y - b * .05, b * .05, 0, TAU); ctx.fill(); } }
}
/** Vent of a fire jet in the floor: dark while quiet, glowing before it goes off. */
export function vent(ctx, x, y, t, j) {
  const k = j.hot ? 1 : j.soon ? .55 + .45 * Math.sin(t * 22) : 0; ctx.fillStyle = '#2A1E20'; ctx.beginPath(); ctx.roundRect(x + .1, y + .1, .8, .8, .16); ctx.fill(); ctx.strokeStyle = '#C98A2B'; ctx.lineWidth = .05; ctx.stroke();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = k ? `rgb(255,${Math.round(90 + 120 * k)},${Math.round(30 + 60 * k)})` : '#74301A'; ctx.beginPath(); ctx.roundRect(x + .22, y + .24 + i * .2, .56, .1, .05); ctx.fill(); }
  if (k > 0) { const g = ctx.createRadialGradient(x + .5, y + .5, .1, x + .5, y + .5, .85); g.addColorStop(0, `rgba(255,150,40,${.55 * k})`); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + .5, y + .5, .85, 0, TAU); ctx.fill(); }
}
// Drawn once as a short loop of pictures: many fires burn at the same time.
let flames = null, warmth = null; const FRAMES = 16, FPX = 80;
function flame(ctx, t) { // t runs from 0 to 1 and starts again
  for (const [c, r, n] of [['rgba(226,69,28,.8)', .36, 9], ['rgba(255,150,40,.85)', .26, 8], ['rgba(255,236,150,.9)', .15, 7]]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < n; i++) { const u = (t + i / n + r) % 1, X = Math.sin(i * 4 + t * TAU) * .13 * (1 - u), R = r * (1.05 - u * .9); ctx.moveTo(X + R, -u * 1.35); ctx.arc(X, -u * 1.35, R, 0, TAU); } ctx.fill(); }
}
export function fire(ctx, x, y, t, k) { // k: how high it burns, 0 to 1
  if (k < .05) return;
  flames ||= [...Array(FRAMES)].map((_, f) => { const c = document.createElement('canvas'); c.width = FPX * 1.1; c.height = FPX * 2; const g = c.getContext('2d'); g.scale(FPX, FPX); g.translate(.55, 1.55); flame(g, f / FRAMES); return c; });
  ctx.drawImage(flames[Math.floor((t * 2.6 % 1) * FRAMES)], x - .55 * k, y - 1.55 * k, 1.1 * k, 2 * k);
}
/** Bronze fire bowl on a wall. */
export function brazier(ctx, x, y, t) {
  warmth ||= glow('255,140,40'); ctx.globalAlpha = .4 + .06 * Math.sin(t * 7 + x); ctx.drawImage(warmth, x - 1.1, y - 1.1, 2.2, 2.2); ctx.globalAlpha = 1;
  for (const [r, c] of [[.36, '#7A4A16'], [.31, '#D99A3A'], [.25, '#3A1A0C']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  fire(ctx, x, y, t * .6 + x, .52);
}
/** Crust over lava: the volcano's thin floor. Same clock as thinIce. */
export function thinCrust(ctx, x, y, age, crack, freeze, t) {
  const broken = age > crack, back = Math.max(0, age - freeze + 1), h = (k, l = 0) => hash(x, y, k + 300 + l * 40);
  ctx.fillStyle = '#F0641A'; ctx.fillRect(x, y, 1.005, 1.005); lava(ctx, x, y, t);
  if (broken && !back) { for (let k = 0; k < 3; k++) shard(ctx, x + .2 + h(k) * .6, y + .2 + h(k, 1) * .6, .1 + h(k, 2) * .06, h(k, 3) * 6 + age * .3, '#3A2628'); return; }
  const k1 = broken ? 1 - back : age / crack; ctx.globalAlpha = broken ? back : 1; ctx.fillStyle = '#5A4444'; ctx.fillRect(x + .02, y + .02, .965, .965); ctx.globalAlpha = 1; ctx.lineCap = 'round';
  for (const [c, lw] of [['rgba(255,110,30,.5)', .07 + k1 * .1], ['#FFC04A', .022 + k1 * .05]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i < 5; i++) { let a = i / 5 * TAU + h(i, 4), px = x + .5, py = y + .5; ctx.moveTo(px, py); for (let j = 0; j < 3; j++) { a += (h(i, j + 5) - .5) * 1.2; px = Math.max(x + .03, Math.min(x + .97, px + Math.cos(a) * .17)); py = Math.max(y + .03, Math.min(y + .97, py + Math.sin(a) * .17)); ctx.lineTo(px, py); } } ctx.stroke(); }
}
function rock(g, x, y, r, n) {
  for (const [k, c, o] of [[1.12, '#FFB53A', 0], [1, '#1C1417', 0], [.78, '#33272B', -.06], [.45, '#4B3B3F', -.12]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = r * k * (.75 + hash(n, i, 4) * .35); g.lineTo(x + o * r + Math.cos(a) * d, y + o * r + Math.sin(a) * d); } g.closePath(); g.fill(); }
}
/** Funnel of dust: wider rings the higher they are, each lagging a little behind. */
export function twister(ctx, x, y, t, snow, hot) {
  const s = ctx.createRadialGradient(x, y, .1, x, y, .85); const ink = hot ? '110,24,6' : snow ? '28,58,104' : '90,55,25'; s.addColorStop(0, `rgba(${ink},.5)`); s.addColorStop(1, `rgba(${ink},0)`); ctx.fillStyle = s; ctx.beginPath(); ctx.ellipse(x, y + .06, .85, .6, 0, 0, TAU); ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const k = i / 10, r = .16 + k * .56, cx = x + Math.sin(t * 2.4 - k * 2.4) * .16 * k, cy = y - k * 1.15;
    ctx.fillStyle = hot ? `rgba(255,${Math.round(90 + k * 110)},${Math.round(20 + k * 50)},.42)` : snow ? `rgba(${Math.round(150 + k * 70)},${Math.round(190 + k * 50)},235,.42)` : `rgba(${Math.round(196 + k * 40)},${Math.round(160 + k * 58)},${Math.round(116 + k * 80)},.34)`; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .42, 0, 0, TAU); ctx.fill();
    for (let j = 0; j < 2; j++) { const a = t * (9 - k * 3) + i * 1.3 + j * Math.PI; ctx.strokeStyle = j ? 'rgba(255,250,235,.95)' : hot ? 'rgba(190,40,8,.8)' : snow ? 'rgba(70,130,190,.75)' : 'rgba(142,100,62,.75)'; ctx.lineWidth = .05 + k * .02; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .42, 0, a, a + 1.7); ctx.stroke(); }
  }
  for (let i = 0; i < 6; i++) { const a = t * 6 + i * 1.05, k = (t * .7 + i / 6) % 1, r = .3 + k * .5; ctx.fillStyle = hot ? '#FFD466' : snow ? '#FFFFFF' : ['#7FA35A', '#B9824C', '#E0A24A'][i % 3]; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r, y - k * 1.1 + Math.sin(a) * r * .4, .07, .035, a, 0, TAU); ctx.fill(); }
}
/** up: 0 folded and grey, 1 raised and flying. */
export function flag(ctx, x, y, t, up) {
  ctx.strokeStyle = up > .5 ? `rgba(255,122,60,${.75 + .2 * Math.sin(t * 3)})` : 'rgba(255,255,255,.75)'; ctx.lineWidth = .05; ctx.beginPath(); ctx.ellipse(x, y + .2, .72, .6, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(82,42,14,.28)'; ctx.beginPath(); ctx.ellipse(x + .22, y + .34, .4, .1, .25, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - .06, y + .2, .02, x, y + .26, .24); g.addColorStop(0, '#F6E7C4'); g.addColorStop(1, '#B98B52'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + .26, .22, .13, 0, 0, TAU); ctx.fill();
  const top = y - 1.02, p = ctx.createLinearGradient(x - .035, 0, x + .04, 0); p.addColorStop(0, '#FFF3D0'); p.addColorStop(.5, '#D9A441'); p.addColorStop(1, '#8F5F10'); ctx.fillStyle = p; ctx.fillRect(x - .035, top, .07, 1.28);
  ctx.beginPath(); ctx.arc(x, top, .075, 0, TAU); ctx.fill();
  const f = top + .1 + (1 - up) * .55, len = .3 + .5 * up, hgt = .44, wave = k => Math.sin(t * 6 - k * 5) * .07 * k * up;
  const edge = (from, to, off) => { for (let i = 0; i <= 8; i++) { const k = from + (to - from) * i / 8; ctx.lineTo(x + .03 + k * len, f + off(k) + wave(k)); } };
  ctx.beginPath(); edge(0, 1, k => k * hgt * .28); ctx.lineTo(x + .03 + len * .74, f + hgt / 2 + wave(.74)); edge(1, 0, k => hgt - k * hgt * .28); ctx.closePath();
  ctx.fillStyle = up > .5 ? '#E8452F' : '#B9AD98'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = up > .5 ? '#FFC53D' : '#D6CBB6'; ctx.beginPath(); ctx.arc(x + .03 + len * .33, f + hgt / 2 + wave(.33), .095, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) { const k = i / 6; ctx.fillStyle = `rgba(${Math.sin(t * 6 - k * 5) > 0 ? '255,255,255' : '60,10,0'},${.16 * up})`; ctx.fillRect(x + .03 + k * len, f - .2, len / 6 + .01, 1); }
  ctx.restore();
}
export function star(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(82,42,14,.25)'; ctx.beginPath(); ctx.ellipse(.1, .24, .24, .1, 0, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(0, 0, .1, 0, 0, .75); g.addColorStop(0, 'rgba(255,214,90,.85)'); g.addColorStop(1, 'rgba(255,214,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .75, 0, TAU); ctx.fill();
  ctx.save(); ctx.rotate(t * .6); ctx.fillStyle = 'rgba(255,240,180,.55)'; for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(-.04, 0); ctx.lineTo(0, -.7); ctx.lineTo(.04, 0); ctx.fill(); } ctx.restore();
  ctx.translate(0, Math.sin(t * 3) * .05 - .05); ctx.scale(Math.cos(t * 1.6) * .25 + .85, 1);
  const pts = r => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * .52 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); };
  ctx.lineJoin = 'round'; pts(.34); ctx.strokeStyle = '#A8660A'; ctx.lineWidth = .1; ctx.stroke(); ctx.fillStyle = '#FFC53D'; ctx.fill(); pts(.2); ctx.fillStyle = '#FFF0B0'; ctx.fill(); ctx.restore();
}
/** Lid of the TNT crate; the caller stacks the sides below it. lit: 0..1 how far the fuse has burnt. */
export function crate(ctx, x, y, t, lit) {
  const hot = lit > 0 && Math.sin(lit * lit * 60) > 0;
  ctx.save(); ctx.translate(x + .5, y + .5); if (lit) ctx.scale(1 + Math.sin(t * 30) * .03 * lit, 1 + Math.cos(t * 27) * .03 * lit);
  ctx.fillStyle = hot ? '#FFF3D0' : '#C98A4B'; ctx.beginPath(); ctx.roundRect(-.45, -.45, .9, .9, .08); ctx.fill();
  if (!hot) { ctx.strokeStyle = 'rgba(96,52,18,.55)'; ctx.lineWidth = .025; for (const k of [-.22, 0, .22]) { ctx.beginPath(); ctx.moveTo(-.44, k); ctx.lineTo(.44, k); ctx.stroke(); } }
  ctx.strokeStyle = '#7A4620'; ctx.lineWidth = .09; ctx.strokeRect(-.4, -.4, .8, .8);
  ctx.fillStyle = '#4A2A12'; for (const a of [-1, 1]) for (const b of [-1, 1]) { ctx.beginPath(); ctx.arc(a * .4, b * .4, .035, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#D8342A'; ctx.beginPath(); ctx.roundRect(-.36, -.17, .72, .34, .05); ctx.fill();
  ctx.fillStyle = '#FFF3D0'; ctx.font = '900 .29px "Arial Black", Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TNT', 0, .015);
  const end = [.12 + .2 * (1 - lit), -.5 - .16 * (1 - lit)]; ctx.strokeStyle = '#3A2A1C'; ctx.lineWidth = .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(.08, -.36); ctx.quadraticCurveTo(.1, -.56, ...end); ctx.stroke();
  ctx.restore();
  return [x + .5 + end[0], y + .5 + end[1]];
}
export function pot(ctx, x, y, k, t) {
  const g = ctx.createRadialGradient(x - .1, y - .1, .05, x, y, .4); g.addColorStop(0, '#E08A5C'); g.addColorStop(1, '#A34E2A'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, .4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4A2A18'; ctx.beginPath(); ctx.arc(x, y, .32, 0, TAU); ctx.fill();
  const s = Math.sin(t * 1.3 + x * 1.7 + y) * .05;
  for (let i = 0; i < 8; i++) leaf(ctx, x, y, i / 8 * TAU + s * 2, .5, i % 2 ? '#3E9A5C' : '#2C7D49');
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + k; flower(ctx, x + Math.cos(a) * .2 + s, y + Math.sin(a) * .2 + s * .6, .19, ...BLOOMS[(k + (i === 2 ? 1 : 0)) % 4]); }
}
export function butterfly(ctx, k, t, w, h) {
  const x = w * (.5 + .46 * Math.sin(t * .11 + k * 2.1)) + Math.sin(t * 1.3 + k) * .5, y = h * (.5 + .46 * Math.sin(t * .17 + k * 4.2)) + Math.cos(t * 1.7 + k) * .4, flap = .35 + .65 * Math.abs(Math.sin(t * 9 + k));
  const a = Math.sin(t * .7 + k) * 1.2;
  for (const [ox, oy, sh] of [[.35, .5, 1], [0, 0, 0]]) { ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(a); for (const s of [-1, 1]) { ctx.fillStyle = sh ? 'rgba(60,30,10,.18)' : ['#FF9A3C', '#7CC8FF', '#FFD84D'][k % 3]; ctx.beginPath(); ctx.ellipse(s * .11 * flap, -.05, .12 * flap, .13, s * .5, 0, TAU); ctx.ellipse(s * .08 * flap, .09, .08 * flap, .09, 0, 0, TAU); ctx.fill(); } if (!sh) { ctx.fillStyle = '#3A2418'; ctx.fillRect(-.015, -.12, .03, .26); } ctx.restore(); }
}
