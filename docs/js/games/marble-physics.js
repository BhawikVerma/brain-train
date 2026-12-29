// Marble physics, no drawing. Positions are in cells (x right, y down); cfg.board says how many cm the screen width stands for.
export const VIEW = 8;      // cells across the screen
export const R = .28, HOLE = .38, BLAST = 2.5, FUSE = 2, SHIELD = 10;
export const DEFAULTS = { board: 90, friction: 12, bounce: 45 };
const G = 9.81, BELT = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] }, BELT_SPEED = .4, BELT_GRIP = 2;

// # wall, X cracked wall, o hole, T TNT, F flag, * shield, S start, G goal, arrows: belts
export const TEST = [
  '##############',
  '#S.....#.....#',
  '#......#.....#',
  '#####..#..#..#',
  '#......#..#..#',
  '#..o...#..#..#',
  '#..#####..#..#',
  '#.........#..#',
  '#....o....#..#',
  '###########..#',
  '#..........F.#',
  '#......T.....#',
  '#..##XX#######',
  '#..##..#######',
  '#..##..#######',
  '#^^##.*....o.#',
  '#^^##........#',
  '#^^##.....o..#',
  '#..########..#',
  '#F.########oo#',
  '#..########..#',
  '#..>>>>.o....#',
  '#....o.>>>>.G#',
  '##############',
];

// Which way is down, seen from the phone: x right, y toward the bottom edge, z into the screen (from deviceorientation, degrees).
export function down(beta, gamma) {
  const b = beta * Math.PI / 180, g = gamma * Math.PI / 180;
  return [Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)];
}
// Slope felt by the marble when `d0` counts as flat: turns the world so d0 points straight into the screen. Length = sin(tilt).
export function slope(d, d0) {
  const v = [d0[1], -d0[0], 0], c = d0[2], k = (v[0] * d[0] + v[1] * d[1]) / (1 + Math.max(c, -.99)); // axis d0 × z
  return [d[0] * c + v[1] * d[2] + v[0] * k, d[1] * c - v[0] * d[2] + v[1] * k];
}

export function world(map, flag) {
  const t = map.map(r => [...r]);
  const w = { t, w: t[0].length, h: t.length, x: 0, y: 0, vx: 0, vy: 0, flag: null, shield: 0, fuses: [], falling: 0, done: false, time: 0, falls: 0, taken: [] };
  t.forEach((row, y) => row.forEach((c, x) => { if (c === 'S') w.start = [x, y]; }));
  if (flag && t[flag[1]]?.[flag[0]] === 'F') w.flag = flag;
  respawn(w);
  return w;
}
export function respawn(w) {
  const [x, y] = w.flag || w.start;
  Object.assign(w, { x: x + .5, y: y + .5, vx: 0, vy: 0, falling: 0, shield: 0 });
  for (const [a, b] of w.taken) w.t[b][a] = '*'; // the shield is back for the next try
  w.taken = [];
}
const solid = c => c === '#' || c === 'X' || c === 'T' || c === undefined;

/** One step of `dt` seconds. slope = [sin of tilt right, sin of tilt down]. on(event, value) reports what happened. */
export function step(w, [sx, sy], dt, cfg, on = () => {}) {
  if (w.done) return;
  w.time += dt;
  for (const f of w.fuses) f.left -= dt;
  for (const f of w.fuses.filter(f => f.left <= 0)) explode(w, f, on);
  w.fuses = w.fuses.filter(f => f.left > 0);
  if (w.falling) { w.falling += dt; if (w.falling > .6) { w.falls++; respawn(w); on('respawn'); } return; }
  if (w.shield) w.shield = Math.max(0, w.shield - dt);

  const m = cfg.board / 100 / VIEW, cell = w.t[Math.floor(w.y)]?.[Math.floor(w.x)]; // metres per cell
  // A solid ball rolling without slipping: 5/7 · g · sin(tilt). Its weight cancels out.
  let ax = 5 / 7 * G * sx / m, ay = 5 / 7 * G * sy / m;
  const belt = !w.shield && BELT[cell];
  if (belt) { ax += (belt[0] * BELT_SPEED / m - w.vx) * BELT_GRIP * Math.abs(belt[0]); ay += (belt[1] * BELT_SPEED / m - w.vy) * BELT_GRIP * Math.abs(belt[1]); }
  w.vx += ax * dt; w.vy += ay * dt;
  const v = Math.hypot(w.vx, w.vy), drag = cfg.friction / 1000 * G / m * dt; // rolling resistance: constant, and can hold a still marble
  if (v <= drag) w.vx = w.vy = 0; else { const k = Math.min(1 - drag / v, 45 / v); w.vx *= k; w.vy *= k; } // 45 cells/s: never more than R per step
  w.x += w.vx * dt; w.y += w.vy * dt;

  // Push out of the deepest wall first; otherwise the seams between wall tiles would trip the marble.
  for (let n = 0; n < 4; n++) {
    let best = null;
    for (let y = Math.floor(w.y - R); y <= Math.floor(w.y + R); y++) for (let x = Math.floor(w.x - R); x <= Math.floor(w.x + R); x++) {
      if (!solid(w.t[y]?.[x])) continue;
      const dx = w.x - Math.max(x, Math.min(w.x, x + 1)), dy = w.y - Math.max(y, Math.min(w.y, y + 1)), d = Math.hypot(dx, dy);
      if (d < R && d > 0 && (!best || d < best.d)) best = { d, x, y, nx: dx / d, ny: dy / d };
    }
    if (!best) break;
    w.x += best.nx * (R - best.d); w.y += best.ny * (R - best.d);
    const into = w.vx * best.nx + w.vy * best.ny;
    if (into < 0) {
      const hit = -into * m, e = hit < .05 ? 0 : cfg.bounce / 100; // tiny bumps don't bounce, so it can roll along a wall
      w.vx -= (1 + e) * into * best.nx; w.vy -= (1 + e) * into * best.ny;
      if (hit > .05) on('hit', hit);
    }
    if (w.t[best.y][best.x] === 'T' && !w.fuses.some(f => f.x === best.x && f.y === best.y)) { w.fuses.push({ x: best.x, y: best.y, left: FUSE }); on('fuse'); }
  }

  const cx = Math.floor(w.x), cy = Math.floor(w.y), c = w.t[cy][cx], off = Math.hypot(w.x - cx - .5, w.y - cy - .5);
  if (c === 'o' && off < HOLE && !w.shield) { w.falling = dt; w.hole = [cx + .5, cy + .5]; on('fall'); }
  else if (c === 'F' && (w.flag?.[0] !== cx || w.flag?.[1] !== cy)) { w.flag = [cx, cy]; on('flag'); }
  else if (c === '*') { w.t[cy][cx] = '.'; w.taken.push([cx, cy]); w.shield = SHIELD; on('shield'); }
  else if (c === 'G' && off < .45) { w.done = true; on('goal'); }
}
function explode(w, f, on) {
  w.t[f.y][f.x] = '.';
  w.t.forEach((row, y) => row.forEach((c, x) => { if (c === 'X' && Math.hypot(x - f.x, y - f.y) <= BLAST) row[x] = '.'; }));
  on('boom', f);
  if (!w.shield && !w.falling && Math.hypot(w.x - f.x - .5, w.y - f.y - .5) < BLAST) { w.falling = .01; w.hole = null; on('fall'); }
}
