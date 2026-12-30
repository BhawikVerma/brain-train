// Marble physics, no drawing. Positions are in cells (x right, y down); cfg.board is the size of 8 cells in cm.
export const VIEW = 8;      // cells that cfg.board measures
export const R = .28, HOLE = .38, BLAST = 2.5, FUSE = 2, SHIELD = 10, SPRING = 8, LIFT = 1.1, GATE = 5, OPEN = 2.7, CRACK = .55, FREEZE = 4.5, ICE = .55;
export const GHOST = { speed: 1.4, sees: 5, chase: 9, rest: 6 }; // tiles per second, tiles, seconds, seconds
export const JET = 4, BURN = 1.2, WARN = .9, RIM = .12; // a fire jet's round, fire and warning in seconds; how far over the edge of lava is still safe
// Tiles that change the marble for a while: seconds, and how strongly it reacts to tilt.
export const EFFECTS = { D: { name: 'dizzy', time: 7, pull: -1 }, H: { name: 'heavy', time: 8, pull: .4 }, L: { name: 'light', time: 8, pull: 1.7 }, C: { name: 'smoke', time: 8, pull: 1 } };
export const DEFAULTS = { board: 120, friction: 27, bounce: 35 };
const G = 9.81, BELT = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] }, BELT_SPEED = .4, BELT_GRIP = 2;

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

export function world(map, flag, rand = Math.random) {
  const t = map.map(r => [...r]);
  const w = { t, w: t[0].length, h: t.length, x: 0, y: 0, vx: 0, vy: 0, flag: null, shield: 0, fuses: [], undo: [], thin: [], doors: {}, door: null, ghosts: [], jets: [], twisters: [], gates: [], effect: null, lift: 0, rand, falling: 0, done: false, time: 0, falls: 0, taken: [] };
  t.forEach((row, y) => row.forEach((c, x) => { if (c === 'S') w.start = [x, y]; if (c === 't') w.thin.push({ x, y, age: 0 }); if (c === 'V') w.jets.push({ x, y, hot: false, soon: false, heat: 0, off: (Math.floor(x / 3) * 7 + Math.floor(y / 3) * 3) % JET }); if (c === 'Z') w.ghosts.push({ hx: x + .5, hy: y + .5, x: x + .5, y: y + .5, awake: 0, rest: 0 });
    if ('123'.includes(c)) t.forEach((r2, b) => r2.forEach((d, a) => { if (d === c && (a !== x || b !== y)) w.doors[[x, y]] = [a, b]; })); if (c === '@' || c === '%') w.twisters.push({ hx: x + .5, hy: y + .5, down: c === '@', x: x + .5, y: y + .5 }); }));
  t.forEach((row, y) => row.forEach((c, x) => { // neighbouring gate tiles are one gate
    if (c !== 'M' || row[x - 1] === 'M' || t[y - 1]?.[x] === 'M') return;
    let a = 1, b = 1; while (row[x + a] === 'M') a++; while (t[y + b]?.[x] === 'M') b++;
    w.gates.push({ x, y, a, b, shut: false, k: 1, soon: false, off: (x * 7 + y * 3) % GATE });
  }));
  // Steps to the goal from every tile, walls and cracked walls closed.
  const goal = t.flatMap((row, y) => row.flatMap((c, x) => c === 'G' ? [[x, y]] : []));
  w.far = t.map(row => row.map(() => 0));
  for (const q = goal, seen = new Set(goal.map(String)); q.length;) { const [x, y] = q.shift(); for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], ...(w.doors[[x, y]] ? [w.doors[[x, y]]] : [])]) if (!solid(t[n[1]]?.[n[0]]) && !seen.has(String(n))) { seen.add(String(n)); w.far[n[1]][n[0]] = w.far[y][x] + 1; q.push(n); } }
  if (flag && t[flag[1]]?.[flag[0]] === 'F') w.flag = flag;
  respawn(w);
  return w;
}
export function respawn(w) {
  const [x, y] = w.flag || w.start;
  Object.assign(w, { x: x + .5, y: y + .5, vx: 0, vy: 0, falling: 0, shield: 0, effect: null, lift: 0 });
  for (const [a, b, c] of [...w.taken, ...w.undo]) w.t[b][a] = c; // what you picked up or blew up since the last flag is back
  w.taken = []; w.undo = []; w.fuses = []; for (const t of w.twisters) t.gone = false; for (const t of w.thin) t.age = 0;
  for (const g of w.ghosts) Object.assign(g, { x: g.hx, y: g.hy, awake: 0, rest: 0 });
  w.door = null;
}
// Where a tornado may drop the marble: open floor, some way off, with no hole next to it. Never a free ride:
// at least 40% of the way is left, and it gains at most 20%.
function landing(w) {
  const all = w.far[w.start[1]][w.start[0]], least = Math.max(all * .4, w.far[Math.floor(w.y)][Math.floor(w.x)] - all * .2), free = [];
  w.t.forEach((row, y) => row.forEach((c, x) => { if (c === '.' && w.far[y][x] >= least && Math.hypot(x - w.x, y - w.y) > 6 && w.twisters.every(t => Math.hypot(t.hx - x, t.hy - y) > 3) && [-1, 0, 1].every(a => [-1, 0, 1].every(b => !'o~V'.includes(w.t[y + a]?.[x + b])))) free.push([x, y]); }));
  return free[Math.floor(w.rand() * free.length)] || w.flag || w.start;
}
const solid = c => c === '#' || c === 'B' || c === 'X' || c === 'T' || c === undefined;

/** One step of `dt` seconds. slope = [sin of tilt right, sin of tilt down]. on(event, value) reports what happened. */
export function step(w, [sx, sy], dt, cfg, on = () => {}) {
  if (w.done) return;
  w.time += dt;
  for (const f of w.fuses) f.left -= dt;
  for (const f of w.fuses.filter(f => f.left <= 0)) explode(w, f, on);
  w.fuses = w.fuses.filter(f => f.left > 0);
  if (w.falling) { w.falling += dt; if (w.falling > .6) { w.falls++; respawn(w); on('respawn'); } return; }
  for (const g of w.gates) { // never closes on the marble
    const p = (w.time + g.off) % GATE, inside = w.x > g.x - R && w.x < g.x + g.a + R && w.y > g.y - R && w.y < g.y + g.b + R;
    g.shut = p > OPEN && (g.shut || !inside); g.soon = p > OPEN - .8 && p <= OPEN; g.k += ((g.shut ? 0 : 1) - g.k) * Math.min(1, dt * 14);
  }
  for (const j of w.jets) { // same moment for both halves of a lane
    const p = (w.time + j.off) % JET; j.hot = p > JET - BURN; j.soon = !j.hot && p > JET - BURN - WARN; j.heat += ((j.hot ? 1 : 0) - j.heat) * Math.min(1, dt * 16);
  }
  for (const t of w.twisters) { const k = .5 - .5 * Math.cos(w.time * 1.7); t[t.down ? 'y' : 'x'] = t[t.down ? 'hy' : 'hx'] + k; } // sweeps over both halves of the lane
  if (w.lift) { w.lift += dt; if (w.lift > LIFT) { const [x, y] = landing(w); Object.assign(w, { x: x + .5, y: y + .5, vx: 0, vy: 0, lift: 0 }); on('drop'); } return; }
  if (w.shield) w.shield = Math.max(0, w.shield - dt);
  for (const g of w.ghosts) haunt(w, g, dt, on);
  if (w.falling) return;
  if (w.effect && (w.effect.left -= dt) <= 0) w.effect = null;

  const m = cfg.board / 100 / VIEW, cell = w.t[Math.floor(w.y)]?.[Math.floor(w.x)]; // metres per cell
  // A solid ball rolling without slipping: 5/7 · g · sin(tilt). Its weight cancels out.
  // Thin floor: cracks at the first touch, breaks after CRACK seconds, is frozen over again after FREEZE.
  for (const t of w.thin) if (t.age && (t.age += dt) > FREEZE) t.age = 0;
  const pull = (w.effect?.pull ?? 1) * (cell === 'i' ? ICE : 1); // ice: weak steering and nothing slows you down
  let ax = 5 / 7 * G * sx * pull / m, ay = 5 / 7 * G * sy * pull / m;
  const belt = !w.shield && BELT[cell];
  if (belt) { ax += (belt[0] * BELT_SPEED / m - w.vx) * BELT_GRIP * Math.abs(belt[0]); ay += (belt[1] * BELT_SPEED / m - w.vy) * BELT_GRIP * Math.abs(belt[1]); }
  w.vx += ax * dt; w.vy += ay * dt;
  const v = Math.hypot(w.vx, w.vy), drag = cell === 'i' ? 0 : cfg.friction / 1000 * G / m * dt; // rolling resistance: constant, and can hold a still marble
  if (v <= drag) w.vx = w.vy = 0; else { const k = Math.min(1 - drag / v, 45 / v); w.vx *= k; w.vy *= k; } // 45 cells/s: never more than R per step
  w.x += w.vx * dt; w.y += w.vy * dt;

  // Push out of the deepest wall first; otherwise the seams between wall tiles would trip the marble.
  for (let n = 0; n < 4; n++) {
    let best = null;
    for (let y = Math.floor(w.y - R); y <= Math.floor(w.y + R); y++) for (let x = Math.floor(w.x - R); x <= Math.floor(w.x + R); x++) {
      const c = w.t[y]?.[x]; if (!solid(c) && !(c === 'M' && w.gates.some(g => g.shut && x >= g.x && x < g.x + g.a && y >= g.y && y < g.y + g.b))) continue;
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
      if (w.t[best.y][best.x] === 'B' && hit > .05) { const out = w.vx * best.nx + w.vy * best.ny; w.vx += (SPRING - out) * best.nx; w.vy += (SPRING - out) * best.ny; on('spring', [best.x, best.y]); }
    }
    if (w.t[best.y][best.x] === 'T' && !w.fuses.some(f => f.x === best.x && f.y === best.y)) { w.fuses.push({ x: best.x, y: best.y, left: FUSE }); on('fuse'); }
  }

  // A flag counts anywhere in its lane, not only on its own tile.
  for (let y = Math.floor(w.y) - 1; y < w.y + 1; y++) for (let x = Math.floor(w.x) - 1; x < w.x + 1; x++)
    if (w.t[y]?.[x] === 'F' && Math.hypot(w.x - x - .5, w.y - y - .5) < 1.1 && (w.flag?.[0] !== x || w.flag?.[1] !== y)) { w.flag = [x, y]; w.undo = []; for (const g of w.ghosts) { g.awake = 0; g.rest = GHOST.rest; } on('flag'); }
  const cx = Math.floor(w.x), cy = Math.floor(w.y), c = w.t[cy][cx], off = Math.hypot(w.x - cx - .5, w.y - cy - .5);
  // Portals: same colour, other side, same speed. The one you came out of works again once you have left it.
  if (w.door && w.door !== `${cx},${cy}`) w.door = null;
  const out = w.doors[[cx, cy]];
  if (out && !w.door && off < .42) { w.door = String(out); w.x = out[0] + .5; w.y = out[1] + .5; on('portal', c); return; }
  const thin = c === 't' && w.thin.find(t => t.x === cx && t.y === cy);
  if (thin && !thin.age && !w.shield) { thin.age = dt; on('crack'); }
  if (thin && thin.age > CRACK && !w.shield) { w.falling = dt; w.hole = [w.x, w.y]; on('fall'); }
  else if (!w.shield && (c === '~' ? [-RIM, RIM].every(a => [-RIM, RIM].every(b => w.t[Math.floor(w.y + a)]?.[Math.floor(w.x + b)] === '~')) : c === 'V' && w.jets.some(j => j.hot && j.x === cx && j.y === cy))) { w.falling = dt; w.hole = c === '~' ? [w.x, w.y] : null; on('fall'); on('burn', c); }
  else if (c === 'o' && off < HOLE && !w.shield) { w.falling = dt; w.hole = [cx + .5, cy + .5]; on('fall'); }
  else if (c === '*') { w.t[cy][cx] = '.'; w.taken.push([cx, cy, c]); w.shield = SHIELD; if (w.effect?.name !== 'light') w.effect = null; on('shield'); }
  else if (EFFECTS[c] && !(w.shield && c !== 'L')) { w.t[cy][cx] = '.'; w.taken.push([cx, cy, c]); w.effect = { ...EFFECTS[c], left: EFFECTS[c].time }; on(w.effect.name); }
  else if (c === 'G' && off < .45) { w.done = true; on('goal'); }
  const caught = !w.shield && !w.falling && !w.done && w.twisters.find(t => !t.gone && Math.hypot(t.x - w.x, t.y - w.y) < .62);
  if (caught) { caught.gone = true; w.lift = dt; w.effect = null; on('lift'); } // one catch per life, then it has blown itself out
}
// Sleeps at home until you come near, then floats after you through walls. Tires, goes home, rests.
function haunt(w, g, dt, on) {
  const to = (x, y, v) => { const d = Math.hypot(x - g.x, y - g.y); if (d > 1e-6) { const k = v < 0 ? v * dt / d : Math.min(1, v * dt / d); g.x += (x - g.x) * k; g.y += (y - g.y) * k; } return d; };
  if (g.awake) {
    const d = to(w.x, w.y, w.shield ? -GHOST.speed : GHOST.speed); // runs from the star
    g.awake = Math.max(0, g.awake - dt); if (!g.awake) g.rest = GHOST.rest;
    if (d < .6 && !w.shield) { w.falling = dt; w.hole = null; on('fall'); on('caught'); }
  } else if (to(g.hx, g.hy, 2.4) < .05) { g.rest = Math.max(0, g.rest - dt); if (!g.rest && !w.shield && Math.hypot(w.x - g.x, w.y - g.y) < GHOST.sees) { g.awake = GHOST.chase; on('ghost'); } }
}
function explode(w, f, on) {
  w.t[f.y][f.x] = '.'; w.undo.push([f.x, f.y, 'T']);
  const broke = [];
  w.t.forEach((row, y) => row.forEach((c, x) => { if (c === 'X' && Math.hypot(x - f.x, y - f.y) <= BLAST) { row[x] = '.'; broke.push([x, y]); w.undo.push([x, y, 'X']); } }));
  on('boom', { ...f, broke });
  if (!w.shield && !w.falling && Math.hypot(w.x - f.x - .5, w.y - f.y - .5) < BLAST) { w.falling = .01; w.hole = null; on('fall'); }
}
