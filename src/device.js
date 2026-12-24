/* How much 3D work each device is given. 0 is for the weakest phones, 4 for strong computers.
   px: most pixels drawn (millions), pr: most pixels per screen point, aa: edge smoothing, sh: shadow size, every: redraw the shadow
   every n pictures, leaf: share of wheat, grass and leaves, shells: fireworks in the air, petals: loose petals. */
export const LEVELS = [
  { px: .55, pr: 1.3, aa: 2, sh: 512, every: 4, leaf: .5, shells: 3, petals: 12 },
  { px: .85, pr: 1.5, aa: 2, sh: 1024, every: 3, leaf: .7, shells: 4, petals: 20 },
  { px: 1.15, pr: 1.6, aa: 4, sh: 1024, every: 2, leaf: .85, shells: 5, petals: 28 },
  { px: 1.55, pr: 1.75, aa: 4, sh: 2048, every: 2, leaf: 1, shells: 8, petals: 44 },
  { px: 2.6, pr: 2.5, aa: 4, sh: 2048, every: 1, leaf: 1, shells: 8, petals: 44 },
];
/* the last step down, for devices that cannot hold even 30 at level 0 */
export const LEAN = { ...LEVELS[0], px: .3, every: 8, leaf: .3, shells: 2 };
/* time one picture takes at each level, compared with level 3 */
const COST = [.33, .5, .72, 1, 1.9];

/* first guess, from the name of the graphics chip */
export function guessLevel({ gpu = '', memory = 8, cores = 8, small = false, save = false }) {
  const g = gpu.toLowerCase(), n = (re) => +(g.match(re)?.[1] ?? NaN); let l = 2, m;
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) l = 0;
  else if ((m = n(/adreno\D*(\d{3})/))) l = m < 510 ? 0 : m < 630 || m === 702 || m === 710 ? 1 : m < 660 ? 2 : m < 700 ? 3 : m < 730 ? 2 : 3;
  else if (/immortalis|xclipse/.test(g)) l = 3;
  else if ((m = n(/mali-g(\d+)/))) l = m < 57 ? 0 : m < 68 ? 1 : m < 100 ? 2 : m < 615 ? 1 : m < 710 ? 2 : 3;
  else if (/mali|videocore|powervr.*(sgx|ge8|g6)/.test(g)) l = 0;
  else if (/powervr/.test(g)) l = 1;
  else if (/apple m\d|nvidia.*(rtx|gtx 1[0-9]{3})|radeon.*rx|intel.*arc/.test(g)) l = 3;
  else if (/intel/.test(g)) l = /iris/.test(g) ? 2 : 1;
  if (memory <= 2 || cores <= 2) l = Math.min(l, 0); else if (memory <= 3 || (small && cores <= 4 && !/apple/.test(g))) l = Math.min(l, 1);
  return save ? Math.min(l, 1) : l;
}
export function readDevice(gl, small) {
  let gpu = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* the browser hides it */ }
  return { gpu, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency, small, save: navigator.connection?.saveData };
}
/* then the truth, from the time a real picture took (ms) at level `from`: the best level that leaves room for 60 a second.
   Level 4 must be earned by a wide margin. */
export function fitLevel(ms, from) {
  for (let l = 4; l > 0; l--) if (ms * COST[l] / COST[from] < (l === 4 ? 7 : 12)) return l;
  return 0;
}

/* While the page runs: a slow stretch gives up a level and an easy stretch wins it back, so a short stutter never costs the picture for good.
   A level that turned out too heavy is tried again only after a wait, four times longer each time.
   What even the lowest level cannot draw at 60 is shown at a steady 30, which looks smoother than an uneven 40. */
export function createGovernor(start, set, max = 4) {
  // rungs: 0 to 4 are the levels at 60 pictures a second, -1 is level 0 at 30, -2 is the lean picture at 30
  let rung = start, locked = false, n = 0, sum = 0, easy = 0, trial = false, from = null, settle = 0, doubt = false;
  const go = (r) => { const was = rung; rung = r; easy = 0; settle = 20; doubt = false; if (Math.max(r, 0) !== Math.max(was, 0) || (r === -2) !== (was === -2)) set(Math.max(r, 0), r === -2); };
  const wait = {}, later = (r, first) => { wait[r] = wait[r] ? wait[r] * 4 : first; }; // easy time needed before a rung that failed is tried again
  return {
    get level() { return Math.max(rung, 0); }, get cap() { return rung < 0 || locked ? 30 : 60; },
    reset() { n = sum = 0; },
    tick(ms) {
      if (ms > 250) { n = sum = 0; return; } // a hidden tab or a page change, not slowness
      if (settle > 0) { settle--; return; } // changing a level costs a moment of its own
      sum += ms; if (++n < (sum > 1500 ? 20 : 60)) return;
      const avg = sum / n, took = sum, half = this.cap === 30; n = sum = 0;
      if (avg < (half ? 37 : 19)) {
        from = null; doubt = false; easy += took; if (trial && easy > 5000) trial = false;
        if (locked) { if (easy >= (wait.full ?? 60000)) { locked = false; trial = true; easy = 0; from = { rung, avg, unlock: true }; } return; }
        if (rung < max && easy >= (wait[rung + 1] ?? 6000)) { trial = true; go(rung + 1); }
        return;
      }
      easy = 0; if (avg < (half ? 37 : 21)) return;
      if (trial && !doubt && avg < 30) { doubt = true; return; } // one uneven second is not proof
      if (from?.unlock) { from = null; trial = false; locked = true; later('full', 240000); return; } // the screen still runs at 30
      if (trial) { trial = false; later(rung, 60000); go(rung - 1); return; } // tried too much: straight back
      if (locked) { locked = false; from = null; }
      if (!from) { from = { rung, avg }; later(rung, rung > 0 ? 15000 : 60000); }
      // two levels less changed nothing: the screen itself runs at 30 (a phone saving battery), so give the picture back
      if (rung >= 0 && from.rung - rung >= 2 && avg > from.avg * .92 && avg < 36) { locked = true; go(from.rung); from = null; return; }
      if (rung > 0) go(Math.max(0, rung - (avg > 45 ? 2 : 1)));
      else if (rung > -2) { wait[rung] ??= from.rung > 0 ? 15000 : 60000; go(rung - 1); }
    },
  };
}

/* Screens refresh 60, 90, 120 or 144 times a second, and a picture can only appear on one of those beats. This finds the beat of this
   screen and draws on every first, second or third one, whichever is evenly near the wanted pace: 60 on a 60 or 120 screen, 45 on a 90 one. */
export function createPacer() {
  const rates = [60, 75, 90, 120, 144, 165], seen = new Float32Array(48).fill(1000 / 60); let i = 0, at = 0, beat = 1000 / 60, drawn = 0;
  return {
    /* call on every beat; gives the time since the last picture when a new one is due, otherwise 0 */
    due(t, cap) {
      const d = t - at; at = t;
      if (d > 4 && d < 40) { seen[i++ % 48] = d; if (i % 24 === 0) beat = 1000 / (rates.find((r) => seen.filter((g) => Math.abs(g - Math.max(1, Math.round(g * r / 1000)) * 1000 / r) < 1.2).length > 34) ?? 60); } // slow pictures skip whole beats, so look for the rate that all gaps are multiples of
      const step = beat * Math.max(1, Math.ceil((1000 / cap - 3.6) / beat));
      if (t - drawn < step - beat * .4) return 0;
      const gap = t - drawn; drawn = t; this.scale = 1000 / cap / step; return gap;
    },
    scale: 1, // turns a gap into what it would be on a 60 screen, so that every screen is judged alike
  };
}
