/* Sculpts Maiya, the lion and the driver from smooth distance fields and writes public/murti.bin.
   Run: node tools/bake.mjs */
import { clamp, smin, smax, sph, ell, cap, chain, sculpt } from './sdf.mjs';
import { driver } from './driver.mjs';
const { sqrt, min, max, abs, sin, cos, atan2, exp, hypot } = Math;
/* ================= Maiya, seated. y=0 is the seat ================= */
// arms: [side, elbow, wrist, kind]
export const ARMS = [];
for (const s of [-1, 1]) {
  ARMS.push([s, [s * .34, .60, -.06], [s * .56, .80, -.03]], [s, [s * .37, .52, -.05], [s * .63, .56, .02]], [s, [s * .31, .68, -.09], [s * .44, 1.0, -.08]], [s, [s * .33, .43, .0], [s * .52, .30, .13]]);
}
ARMS.push([-1, [-.29, .45, .09], [-.24, .62, .27], 'open'], [1, [.29, .43, .08], [.27, .32, .30], 'rest']);
const SH = (s) => [s * .185, .705, -.02];

function skin(x, y, z) {
  let d = 1e9;
  d = smin(d, cap(x, y, z, [0, .70, -.01], [0, .90, .012], .056, .05), .04);
  d = smin(d, ell(x, y, z, [0, .66, -.005], [.195, .10, .095]), .05);
  for (const [s, e, w, kind] of ARMS) {
    const a = SH(s); let q = smin(cap(x, y, z, a, e, .052, .038), cap(x, y, z, e, w, .04, .024), .025);
    const dx = w[0] - e[0], dy = w[1] - e[1], dz = w[2] - e[2], l = hypot(dx, dy, dz), u = [dx / l, dy / l, dz / l], P = (t) => [w[0] + u[0] * t, w[1] + u[1] * t, w[2] + u[2] * t];
    if (kind === 'open') { // abhaya: palm towards the devotee
      const c = [w[0], w[1] + .055, w[2] + .012]; q = smin(q, ell(x, y, z, c, [.034, .042, .015]), .02);
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * .0165, len = [.058, .07, .066, .05][i]; q = smin(q, chain(x, y, z, [[c[0] + o, c[1] + .03, c[2], .0085], [c[0] + o * 1.15, c[1] + .03 + len * .55, c[2] + .001, .008], [c[0] + o * 1.2, c[1] + .03 + len, c[2] + .006, .0062]], .006), .008); }
      q = smin(q, cap(x, y, z, [c[0] + .026, c[1] - .012, c[2] + .006], [c[0] + .05, c[1] + .03, c[2] + .016], .0105, .0075), .012);
    } else if (kind === 'rest') {
      const c = P(.045); q = smin(q, ell(x, y, z, c, [.032, .017, .04]), .02);
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * .016; q = smin(q, cap(x, y, z, [c[0] + o, c[1] - .002, c[2] + .03], [c[0] + o * 1.2, c[1] - .035, c[2] + .075], .0088, .0062), .008); }
      q = smin(q, cap(x, y, z, [c[0] - .025, c[1], c[2]], [c[0] - .045, c[1] - .008, c[2] + .04], .010, .007), .01);
    } else { // closed around a weapon
      const c = P(.036); q = smin(q, ell(x, y, z, c, [.031, .034, .03]), .02);
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * .0155; q = smin(q, chain(x, y, z, [[c[0] - s * .02, c[1] + o, c[2] + .014, .0088], [c[0] + s * .008, c[1] + o, c[2] + .036, .0088], [c[0] + s * .027, c[1] + o, c[2] + .016, .0078]], .005), .006); }
    }
    d = smin(d, q, .035);
  }
  // feet
  for (const s of [-1, 1]) { const f = s < 0 ? [[-.10, .035, .36], [-.02, .028, .47]] : [[.10, -.30, .38], [.10, -.36, .50]]; d = min(d, smin(cap(x, y, z, f[0], f[1], .035, .026), ell(x, y, z, f[1], [.036, .018, .035]), .03)); }
  return d;
}
function torso(x, y, z) {
  let d = smin(ell(x, y, z, [0, .58, 0], [.172, .15, .105]), ell(x, y, z, [0, .36, 0], [.125, .16, .092]), .09);
  for (const s of [-1, 1]) d = smin(d, sph(x, y, z, [s * .072, .565, .072], .066), .035);
  return smin(d, ell(x, y, z, [0, .15, -.02], [.21, .15, .16]), .08);
}
const LEGS = [[[-.12, .12, .0, .115], [-.36, .10, .22, .092], [-.09, .05, .37, .055]], [[.12, .12, .0, .115], [.33, .11, .27, .095], [.17, -.12, .35, .07], [.105, -.28, .37, .055]]];
function sari(x, y, z) {
  let d = 1e9; for (const L of LEGS) d = smin(d, chain(x, y, z, L, .05), .07);
  d = smin(d, ell(x, y, z, [0, .13, .0], [.235, .14, .17]), .08);
  // cloth stretched across the lap
  d = smin(d, ell(x, y, z, [0, .07, .17], [.26, .055, .17]), .07);
  const a = atan2(x - .0, z + .12), r = hypot(x, z + .12);
  d += (.0055 * sin(a * 26 + r * 22 + y * 9) + .0035 * sin(a * 47 - y * 30)) * clamp(r * 5, 0, 1);
  // blouse and sleeves
  let b = torso(x, y, z) - .009; for (const [s, e] of ARMS) { const p = SH(s), m = [p[0] + (e[0] - p[0]) * .55, p[1] + (e[1] - p[1]) * .55, p[2] + (e[2] - p[2]) * .55]; b = smin(b, cap(x, y, z, p, m, .061, .052), .02); }
  b = smax(b, -ell(x, y, z, [0, .79, .06], [.105, .135, .14]), .012); b = smax(b, y - .735, .02);
  const waist = max(y - .45, .26 - y); b = smax(b, -max(waist, -10) - 10, .01);
  b += .0022 * sin(y * 95 + x * 28) * clamp((.62 - y) * 6, 0, 1);
  return smin(d, b, .03);
}
function pallu(x, y, z) { // the drape over the left shoulder, falling behind
  const P = [[-.17, .27, .09, .05], [-.05, .42, .125, .05], [.06, .56, .145, .047], [.145, .70, .075, .043], [.17, .735, -.03, .042], [.17, .62, -.125, .05], [.19, .38, -.16, .06], [.23, .12, -.17, .07]];
  let d = 1e9, best = 0; for (let i = 0; i < P.length - 1; i++) { const q = cap(x, y, z, P[i], P[i + 1], P[i][3], P[i + 1][3]); if (q < d) best = i; d = smin(d, q, .03); }
  d = smax(d, -(torso(x, y, z) + .001) , .01); d = smax(d, torso(x, y, z) - .034, .012);
  const across = (x + y * .85) * 1.0; return d + .0055 * sin((x * .8 - y * .62) * 210) * .8 + 0 * across * best;
}
function head(x, y, z) {
  let d = ell(x, y, z, [0, 1.055, -.005], [.122, .150, .135]);
  d = smin(d, ell(x, y, z, [0, .965, .03], [.090, .092, .096]), .06);
  d = smin(d, ell(x, y, z, [0, .896, .096], [.030, .024, .026]), .045);
  for (const s of [-1, 1]) d = smin(d, sph(x, y, z, [s * .058, .975, .076], .044), .045);
  // eyes: shallow sockets with full lids
  for (const s of [-1, 1]) { d = smax(d, -ell(x, y, z, [s * .050, 1.026, .152], [.040, .020, .024]), .018); d = smin(d, ell(x, y, z, [s * .050, 1.023, .106], [.038, .0195, .025]), .006); d = smin(d, chain(x, y, z, [[s * .014, 1.056, .131, .004], [s * .05, 1.07, .124, .0055], [s * .09, 1.058, .094, .004]], .01), .02); }
  // nose
  d = smin(d, chain(x, y, z, [[0, 1.062, .124, .009], [0, 1.02, .137, .0095], [0, .984, .155, .0135]], .01), .018);
  for (const s of [-1, 1]) d = smin(d, ell(x, y, z, [s * .0135, .978, .143], [.0105, .0085, .012]), .009);
  // lips
  for (const s of [-1, 1]) d = smin(d, chain(x, y, z, [[s * .003, .9455, .1335, .0062], [s * .015, .9465, .1295, .0058], [s * .033, .9455, .114, .003]], .004), .006);
  d = smin(d, chain(x, y, z, [[-.027, .940, .1175, .003], [-.010, .9335, .1285, .0066], [.010, .9335, .1285, .0066], [.027, .940, .1175, .003]], .006), .006);
  // ears
  for (const s of [-1, 1]) d = smin(d, ell(x, y, z, [s * .122, 1.005, -.01], [.012, .036, .022]), .012);
  return smin(d, cap(x, y, z, [0, .80, .0], [0, .92, .015], .052, .055), .035);
}
function hair(x, y, z) {
  let d = ell(x, y, z, [0, 1.085, -.028], [.137, .152, .142]);
  d = smax(d, -ell(x, y, z, [0, .995, .13], [.108, .150, .125]), .02);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const o = i * .028, w = (t) => .012 * sin(t * 9 + i * 1.7); d = smin(d, chain(x, y, z, [[s * (.115), 1.05, -.03 - o, .034], [s * (.15 + o * .25 + w(1)), .90, -.03 - o, .035], [s * (.175 + o * .5 + w(2)), .74, -.045 - o, .033], [s * (.20 + o * .7 + w(3)), .56, -.05 - o, .029], [s * (.215 + o * .9 + w(4)), .38, -.05 - o, .018]], .02), .02); }
  return d + .0042 * sin(atan2(x, z) * 38 + y * 26 * Math.sign(x)) + .002 * sin(x * 260 + y * 50);
}

/* ================= lion, reclining, facing +z. y=0 is the floor ================= */
function lion(x, y, z) {
  const ax = abs(x); let d = chain(x, y, z, [[0, .27, -.62, .19], [0, .29, -.3, .185], [0, .33, .02, .2], [0, .42, .16, .175]], .1);
  for (const s of [-1, 1]) {
    d = smin(d, ell(x, y, z, [s * .17, .2, -.62], [.12, .2, .22]), .07);
    d = smin(d, chain(x, y, z, [[s * .2, .1, -.5, .07], [s * .22, .055, -.3, .05], [s * .22, .05, -.18, .055]], .03), .05);
    d = smin(d, chain(x, y, z, [[s * .15, .3, .06, .09], [s * .16, .1, .14, .066], [s * .16, .06, .42, .056], [s * .16, .055, .5, .064]], .04), .06);
    for (let i = 0; i < 4; i++) d = smin(d, ell(x, y, z, [s * .16 + (i - 1.5) * .029, .045, .555], [.017, .028, .03]), .008);
  }
  d = smin(d, chain(x, y, z, [[0, .3, -.8, .035], [.22, .16, -.86, .028], [.38, .08, -.66, .024], [.42, .1, -.46, .022]], .03), .04);
  d = min(d, ell(x, y, z, [.43, .12, -.4], [.045, .045, .07]));
  // head
  let h = ell(x, y, z, [0, .70, .26], [.135, .14, .15]);
  h = smin(h, ell(x, y, z, [0, .655, .40], [.078, .062, .105]), .05);
  h = smin(h, ell(x, y, z, [ax * 0 + .034, .642, .435], [.042, .036, .045]), .015); h = smin(h, ell(x, y, z, [-.034, .642, .435], [.042, .036, .045]), .015);
  h = smin(h, ell(x, y, z, [0, .592, .39], [.05, .026, .066]), .015);
  h = smin(h, chain(x, y, z, [[0, .76, .37, .034], [0, .70, .455, .027]], .02), .035);
  for (const s of [-1, 1]) { h = smin(h, ell(x, y, z, [s * .060, .757, .378], [.040, .017, .030]), .018); h = smax(h, -sph(x, y, z, [s * .060, .727, .402], .015), .01); h = smin(h, ell(x, y, z, [s * .12, .83, .2], [.04, .045, .022]), .02); }
  h = smax(h, -ell(x, y, z, [0, .612, .46], [.045, .006, .06]), .008);
  return smin(d, h, .06);
}
function mane(x, y, z) {
  let d = ell(x, y, z, [0, .66, .15], [.255, .285, .17]); d = smin(d, ell(x, y, z, [0, .42, .2], [.2, .24, .19]), .08);
  const a = atan2(x, y - .67), r = hypot(x, y - .67); d += .013 * sin(a * 17 + r * 14 + sin(r * 22) * 1.6) + .010 * sin(a * 29 - r * 22 + z * 14) + .006 * sin(a * 53 + r * 30);
  return smax(d, -ell(x, y, z, [0, .69, .36], [.145, .155, .16]), .03);
}

const parts = {
  skin: [skin, [-.74, -.42, -.2], [.74, 1.12, .6], .0095],
  head: [head, [-.15, .82, -.16], [.15, 1.22, .19], .0042],
  hair: [hair, [-.42, .3, -.3], [.42, 1.27, .2], .0109],
  sari: [sari, [-.5, -.38, -.26], [.5, .8, .5], .0106],
  pallu: [pallu, [-.27, .03, -.27], [.33, .82, .23], .0075],
  lion: [lion, [-.4, -.02, -1.0], [.56, .94, .66], .0163],
  mane: [mane, [-.38, .14, -.12], [.38, 1.02, .4], .0163],
  ...driver,
};
await sculpt(parts, import.meta.url, '../public/murti.bin');
