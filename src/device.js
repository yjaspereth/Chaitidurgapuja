/* How much 3D work each device is given. 0 is for the weakest phones, 4 for strong computers.
   px: most pixels drawn (millions), pr: most pixels per screen point, aa: edge smoothing, sh: shadow size, every: redraw the shadow
   every n pictures, leaf: share of wheat, grass and leaves, shells: fireworks in the air, petals: loose petals. */
export const LEVELS = [
  { px: .55, pr: 1.3, aa: 2, sh: 512, every: 4, leaf: .5, shells: 3, petals: 12 },
  { px: .85, pr: 1.5, aa: 2, sh: 1024, every: 3, leaf: .7, shells: 4, petals: 20 },
  { px: 1.15, pr: 1.6, aa: 4, sh: 1024, every: 2, leaf: .85, shells: 5, petals: 28 },
  { px: 1.55, pr: 1.75, aa: 4, sh: 2048, every: 2, leaf: 1, shells: 8, petals: 44 },
  { px: 2.6, pr: 2, aa: 4, sh: 2048, every: 1, leaf: 1, shells: 8, petals: 44 },
];
/* time one picture takes at each level, compared with level 3 */
const COST = [.33, .5, .72, 1, 1.7];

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

/* While the page runs: a slow stretch gives up a level, a long easy stretch tries one more, and a level that failed is not tried again.
   What even the lowest level cannot draw at 60 is shown at a steady 30, which looks smoother than an uneven 40. */
export function createGovernor(start, set) {
  let level = start, cap = 60, most = Math.min(4, start + 1), n = 0, sum = 0, easy = 0, from = null;
  const go = (l) => { level = l; easy = 0; set(l); };
  return {
    get level() { return level; }, get cap() { return cap; },
    reset() { n = sum = 0; },
    tick(ms) {
      if (ms > 250) { n = sum = 0; return; } // a hidden tab or a page change, not slowness
      sum += ms; if (++n < (sum > 1500 ? 20 : 60)) return;
      const avg = sum / n; n = sum = 0;
      if (cap === 30) { if (avg > 42 && level > 0) { most = level - 1; go(level - 1); } return; }
      if (avg < 19) { from = null; if (++easy >= 6 && level < most) go(level + 1); return; }
      easy = 0; if (avg < 21) return;
      from ??= { level, avg }; most = Math.max(0, level - 1);
      // two levels less changed nothing: the screen itself runs at 30 (a phone saving battery), so give the picture back
      if (from.level - level >= 2 && avg > from.avg * .92 && avg < 36) { cap = 30; most = from.level; go(from.level); return; }
      if (level > 0) go(Math.max(0, level - (avg > 45 ? 2 : 1))); else cap = 30;
    },
  };
}
