/* The sound of the band at the gate. Every stroke is worked out in code, so there is no recording to download.
   The grid below is the one the drummers in people.js move to: the open hand lands on even steps, the stick on odd ones. */
import { shehnai } from './shehnai.js';

export const TEMPO = 1.02; // full swings of the drummers' arms a second
export const STEP = 1 / (4 * TEMPO); // seconds between a hand stroke and the stick stroke after it
const { sin, exp, PI, tanh, random, min, max } = Math;

/* ---------- single strokes ---------- */
/* a drum skin: a falling pitch, the overtones of a round skin, and the slap of the stick or palm */
function skin(sr, { dur, f, drop, fall, modes, slap, bright, dull, drive }) {
  const n = (dur * sr) | 0, out = new Float32Array(n); let ph = 0, lo = 0, hi = 0, peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; ph += (f + drop * exp(-t * fall)) / sr; let v = 0; for (const [r, a, d] of modes) v += a * exp(-t * d) * sin(2 * PI * ph * r);
    const w = random() * 2 - 1; hi += (w - hi) * bright; lo += (hi - lo) * dull; v += (hi - lo) * slap[0] * exp(-t * slap[1]);
    v = tanh(v * drive) * min(1, i / 24) * min(1, (n - i) / (sr * .03)); out[i] = v; peak = max(peak, Math.abs(v));
  }
  for (let i = 0; i < n; i++) out[i] /= peak; return out;
}
/* small brass cymbals */
function brass(sr) {
  const n = (.6 * sr) | 0, out = new Float32Array(n), P = [2130, 2890, 3570, 4410, 5230, 6890, 8120].map((f) => [f * (1 + random() * .01), .5 + random() * .5, 7 + f / 900]); let lo = 0, peak = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (const [f, a, d] of P) v += a * exp(-t * d) * sin(2 * PI * f * t); const w = random() * 2 - 1; lo += (w - lo) * .35; v += (w - lo) * 2.4 * exp(-t * 34); v *= min(1, i / 16) * min(1, (n - i) / (sr * .05)); out[i] = v; peak = max(peak, Math.abs(v)); }
  for (let i = 0; i < n; i++) out[i] /= peak; return out;
}
export const strokes = (sr) => ({
  dha: skin(sr, { dur: .62, f: 106, drop: 96, fall: 34, modes: [[1, .8, 8], [1.59, .62, 11], [2.3, .52, 15], [3.6, .34, 22], [5.1, .2, 32]], slap: [3.4, 75], bright: .32, dull: .04, drive: 2.1 }),
  tin: skin(sr, { dur: .26, f: 318, drop: 70, fall: 60, modes: [[1, .8, 21], [1.59, .55, 27], [2.14, .42, 34], [2.65, .30, 42], [3.5, .34, 48], [5.4, .26, 60]], slap: [5.2, 130], bright: .8, dull: .16, drive: 1.5 }),
  dum: skin(sr, { dur: .4, f: 159, drop: 60, fall: 45, modes: [[1, .9, 13], [1.59, .5, 19], [2.14, .3, 26], [2.9, .2, 36]], slap: [1.8, 130], bright: .5, dull: .06, drive: 1.3 }),
  jhan: brass(sr),
});

/* ---------- the groove: eight steps to a round, with a run of quick strokes closing every fourth round ---------- */
const HAND = [1, .62, .9, .72], STICK = [.66, .5, .72, .92], LIGHT = [0, .20, 0, .26, 0, .18, .24, .34];
/* what sounds on step k: [stroke, seconds after the step, loudness, left or right] */
export function strokesAt(k) {
  const s = ((k % 8) + 8) % 8, round = Math.floor(k / 8), odd = s & 1, fill = ((round % 4) + 4) % 4 === 3 && s > 3, out = [];
  if (!odd) { const v = HAND[s >> 1]; out.push(['dha', 0, v, -.35], ['dha', .011, v * .72, .30], ['dum', .004, .34 * v, .05]); if (s % 4 === 0) out.push(['jhan', 0, .15, -.6]); else out.push(['jhan', 0, .085, -.6]); }
  else { const v = STICK[s >> 1]; out.push(['tin', 0, v * .62, -.35], ['tin', .013, v * .44, .30], ['dum', .005, .30 * v, .05]); }
  if (fill) out.push(['tin', STEP / 2, .40, -.35], ['dum', STEP / 2, .34, .05], ['dum', STEP * .75, .22, .05]); else if (LIGHT[s]) out.push(['tin', STEP / 2, LIGHT[s], odd ? .30 : -.35]);
  return out;
}

/* ---------- the band, heard through the open air ---------- */
export function band(ctx) {
  const sr = ctx.sampleRate, S = strokes(sr), B = {}; for (const k in S) { B[k] = ctx.createBuffer(1, S[k].length, sr); B[k].copyToChannel(S[k], 0); }
  const input = ctx.createGain(), air = ctx.createBiquadFilter(), level = ctx.createGain(), hold = ctx.createDynamicsCompressor(), echo = ctx.createConvolver(), wet = ctx.createGain(), guard = ctx.createDynamicsCompressor(), pipe = ctx.createGain(), pipeWet = ctx.createGain();
  air.type = 'lowpass'; air.Q.value = .4; hold.threshold.value = -14; hold.ratio.value = 4; hold.attack.value = .004; hold.release.value = .14; wet.gain.value = .22; input.gain.value = .44;
  guard.threshold.value = -4; guard.knee.value = 3; guard.ratio.value = 16; guard.attack.value = .002; guard.release.value = .1; pipeWet.gain.value = 1.5;
  const L = (.9 * sr) | 0, room = ctx.createBuffer(2, L, sr); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let lo = 0; for (let i = 0; i < L; i++) { lo += (random() * 2 - 1 - lo) * .35; d[i] = i < sr * .018 ? 0 : lo * exp(-i / sr * 6.5); } } echo.buffer = room;
  input.connect(hold); hold.connect(air); hold.connect(echo); echo.connect(wet); wet.connect(air); air.connect(level); level.connect(guard); guard.connect(ctx.destination);
  pipe.connect(air); pipe.connect(pipeWet); pipeWet.connect(echo); const tune = shehnai(ctx, pipe);
  return { air, level, pipe, input, rest: tune.rest, hit(k, at) {
    tune.play(k, at, STEP);
    for (const [name, off, v, pan] of strokesAt(k)) { const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = B[name]; s.playbackRate.value = 1 + (random() - .5) * .024; g.gain.value = v * (.93 + random() * .14); p.pan.value = pan; s.connect(g); g.connect(p); p.connect(input); s.start(max(ctx.currentTime, at + off)); }
  } };
}
/* near: 0 = far down the road, 1 = at the gate */
export const loudness = (near) => ({ gain: .26 + .64 * near * near, cut: 1500 * (15000 / 1500) ** near });

/* sceneTime() is the clock the drummers move to; near() says how close they are */
export function createDhol(sceneTime, near) {
  let ctx = null, b = null, timer = 0, on = false, shift = null, seen = null, next = null;
  const LOOK = .2, PAIR = STEP * 2, set = (p, v, slow) => p.setTargetAtTime(v, ctx.currentTime, slow);
  function run() {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime, st = sceneTime(), late = ctx.outputLatency || ctx.baseLatency || 0, want = now - st - late;
    // follow the picture's clock gently; if the picture is standing still, keep our own time
    if (shift === null) { shift = want; next = null; } else if (st !== seen) { let d = want - shift; d -= Math.round(d / PAIR) * PAIR; shift += d * .25; }
    seen = st; const k0 = Math.ceil((now + .01 - shift) / STEP); if (next === null || next < k0) next = k0;
    while (next * STEP + shift < now + LOOK) { b.hit(next, next * STEP + shift); next++; }
    const { gain, cut } = loudness(near()); set(b.level.gain, on ? gain : 0, on ? .25 : .06); set(b.air.frequency, cut, .25);
  }
  return {
    get on() { return on; },
    async toggle(v = !on) {
      if (v === on) return on; on = v;
      if (on) { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); b = band(ctx); b.level.gain.value = 0; } clearInterval(timer); shift = next = null; await ctx.resume(); b.rest(); if (on) { clearInterval(timer); run(); timer = setInterval(run, 50); } }
      else { set(b.level.gain, 0, .06); clearInterval(timer); setTimeout(() => { if (!on) ctx.suspend(); }, 400); }
      return on;
    },
    hush(hidden) { if (!ctx || !on) return; if (hidden) ctx.suspend(); else { shift = next = null; ctx.resume(); } }, // when the tab is put away
    get probe() { return { ctx, b, shift, next }; },
  };
}
