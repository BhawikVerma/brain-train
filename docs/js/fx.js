// Sound, music and vibration, all generated on the phone (no audio files). Each has its own switch on the home screen.
const KEY = 'bt-fx';
export const on = { music: true, sound: true, vibration: true };
try { Object.assign(on, JSON.parse(localStorage.getItem(KEY))); } catch {}

let ac, out, noise, track = 'home', timer = null, at = 0, step = 0, tune;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function tone(freq, t, len, vol, type = 'sine', to = freq) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function hiss(t, len, vol, cut) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
}

// ---------- effects ----------
const FX = {
  tap: [12, t => tone(620, t, .05, .1, 'triangle')],
  good: [22, t => { tone(660, t, .1, .14, 'triangle'); tone(990, t + .06, .14, .12, 'triangle'); }],
  great: [[20, 40, 35], t => [660, 830, 1245].forEach((f, k) => tone(f, t + k * .06, .2, .13, 'triangle'))],
  bad: [[45, 40, 45], t => tone(200, t, .22, .2, 'sawtooth', 90)],
  boom: [[160, 30, 60], t => { tone(130, t, .6, .5, 'sine', 28); hiss(t, .45, .35, 300); }],
  win: [[25, 50, 25, 50, 90], t => [523, 659, 784, 1047].forEach((f, k) => tone(f, t + k * .1, .4, .15, 'triangle'))],
  lose: [[80], t => [392, 330].forEach((f, k) => tone(f, t + k * .16, .3, .12, 'triangle'))],
};
export function vibrate(p) { if (on.vibration) try { navigator.vibrate?.(p); } catch {} }
export function fx(kind) {
  const [v, play] = FX[kind];
  vibrate(v);
  if (on.sound && ac) play(ac.currentTime);
}
/** Glass on wood; `v` is the impact speed in m/s. */
export function clink(v) {
  const k = Math.min(1, v / 1.2);
  if (k > .12) vibrate(Math.round(8 + k * 32));
  if (on.sound && ac) { const t = ac.currentTime; tone(2100 + Math.random() * 300, t, .05, .02 + k * .14, 'sine', 1700); tone(240, t, .07, .02 + k * .22, 'triangle', 120); }
}
let rolling = null;
/** Rolling noise that follows the speed (m/s); 0 = silent. */
export function roll(v) {
  if (!ac) return;
  if (!rolling) {
    if (!v) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = 'lowpass'; g.gain.value = 0;
    s.connect(f).connect(g).connect(out); s.start(); rolling = { f, g };
  }
  rolling.g.gain.setTargetAtTime(on.sound ? Math.min(.16, v * .11) : 0, ac.currentTime, .05);
  rolling.f.frequency.setTargetAtTime(180 + Math.min(2, v) * 420, ac.currentTime, .05);
}

// ---------- music: a small groove per game; the melody is made up again every two bars ----------
const CHORDS = [[0, 5, 3, 4], [0, 3, 4, 0], [0, 2, 5, 4], [0, 4, 5, 3]];
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const note = d => SCALE[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7);
function newTune(name) {
  let x = 7; for (const c of name) x = x * 31 + c.charCodeAt(0) >>> 0;
  const bpm = 84 + x % 28;
  return { six: 60 / bpm / 4, root: 45 + x % 7, chords: CHORDS[(x >>> 4) % 4], kick: [[0, 8], [0, 6, 10], [0, 10], [0, 3, 8]][(x >>> 6) % 4], wave: ['triangle', 'sine', 'square'][(x >>> 8) % 3], riff: [] };
}
function playStep(t) {
  const s = step % 16, bar = Math.floor(step / 16), c = tune.chords[bar % 4];
  if (step % 32 === 0) tune.riff = [...Array(16)].map((_, k) => Math.random() < (k % 4 ? .3 : .6) ? Math.floor(Math.random() * 5) : -1);
  if (tune.kick.includes(s)) tone(110, t, .16, .22, 'sine', 42);
  if (s === 4 || s === 12) hiss(t, .09, .05, 1800);
  if (s % 2 === 0) hiss(t, .025, s % 4 ? .025 : .014, 7000);
  if (s === 0 || s === 7 || s === 10) tone(hz(tune.root - 12 + note(c)), t, tune.six * 2.5, .12, 'triangle');
  if (s === 0) for (const d of [0, 2, 4]) tone(hz(tune.root + 12 + note(c + d)), t, tune.six * 14, .022, 'triangle');
  const r = tune.riff[s]; // stays on chord tones, so any random riff fits
  if (r >= 0) tone(hz(tune.root + 24 + note(c + r * 2)), t, tune.six * 1.8, tune.wave === 'square' ? .012 : .035, tune.wave);
  step++;
}
function pump() {
  if (at < ac.currentTime) at = ac.currentTime + .05; // after a pause, don't play the missed notes at once
  while (at < ac.currentTime + .25) { playStep(at); at += tune.six; }
}
function sync() {
  if (!ac) return;
  const want = on.music && !document.hidden;
  if (want && !timer) timer = setInterval(pump, 60);
  if (!want && timer) { clearInterval(timer); timer = null; }
  document.hidden ? ac.suspend() : ac.resume();
}
/** Switches the groove, e.g. to the game being opened. */
export function music(name) { if (name === track && tune) return; track = name; tune = newTune(name); step = 0; }

export function toggle(what) {
  on[what] = !on[what];
  try { localStorage.setItem(KEY, JSON.stringify(on)); } catch {}
  sync(); if (on[what]) fx('good');
}
/** Browsers only allow sound after a touch, so everything starts with the first one. */
export function initFx() {
  const start = () => {
    if (ac) return;
    const AC = window.AudioContext; if (!AC) return;
    ac = new AC(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate / 5, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    tune ??= newTune(track); sync();
  };
  addEventListener('pointerup', start, true); addEventListener('keydown', start, true);
  document.addEventListener('visibilitychange', sync);
}
