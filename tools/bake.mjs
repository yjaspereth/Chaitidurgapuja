/* Sculpts Maiya, the lion and the driver from smooth distance fields and writes public/murti.bin.
   Run: node tools/bake.mjs */
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
const { sqrt, min, max, abs, sin, cos, atan2, exp, hypot } = Math;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const sph = (x, y, z, [cx, cy, cz], r) => hypot(x - cx, y - cy, z - cz) - r;
const ell = (x, y, z, [cx, cy, cz], [a, b, c]) => { const px = x - cx, py = y - cy, pz = z - cz; const k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / (a * a), py / (b * b), pz / (c * c)); return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1; };
const cap = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
const chain = (x, y, z, pts, k = 0.03) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = smin(d, cap(x, y, z, pts[i], pts[i + 1], pts[i][3], pts[i + 1][3]), k); return d; };

/* ---------- naive surface nets ---------- */
function mesh(f, lo, hi, h) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  const B = 6, far = B * h * 1.9; // blocks well away from the surface are filled without sampling every point
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let A = 0; A < nx; A += B) {
    const m = f(lo[0] + (A + B / 2) * h, lo[1] + (J + B / 2) * h, lo[2] + (K + B / 2) * h), skip = abs(m) > far;
    for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = A; i < min(nx, A + B); i++) F[id(i, j, k)] = skip ? m : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  const V = [], cell = new Int32Array(nx * ny * nz).fill(-1), C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map((c) => F[id(i + c[0], j + c[1], k + c[2])]); let m = 0; for (const q of v) if (q < 0) m++; if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; c++; }
    cell[id(i, j, k)] = V.length / 3; V.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h);
  }
  const I = [], quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F[id(i, j, k)] < 0;
    if (a !== F[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], a);
    if (a !== F[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], a);
    if (a !== F[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], a);
  }
  const N = new Int8Array(V.length), e = h * 0.6;
  for (let q = 0; q < V.length; q += 3) { const [x, y, z] = [V[q], V[q + 1], V[q + 2]]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = hypot(a, b, c) || 1; N[q] = a / l * 127; N[q + 1] = b / l * 127; N[q + 2] = c / l * 127; }
  return { V: new Float32Array(V), N, I: new Uint32Array(I) };
}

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

/* ================= driver, facing +x, hips at the origin ================= */
function kurta(x, y, z) {
  let d = smin(ell(x, y, z, [-.02, .32, 0], [.115, .2, .175]), ell(x, y, z, [.0, .08, 0], [.15, .13, .185]), .1);
  for (const s of [-1, 1]) { d = smin(d, chain(x, y, z, [[-.02, .46, s * .17, .06], [.12, .25, s * .25, .052], [.36, .25, s * .155, .04]], .03), .05); d = smin(d, chain(x, y, z, [[.03, .05, s * .10, .095], [.42, .08, s * .15, .075], [.50, -.32, s * .15, .05]], .04), .06); }
  return d + .005 * sin(y * 46 + x * 22 + z * 9) + .003 * sin(z * 60 - y * 40);
}
function man(x, y, z) {
  let d = smin(ell(x, y, z, [.02, .70, 0], [.095, .118, .078]), ell(x, y, z, [.05, .635, 0], [.066, .055, .058]), .04);
  d = smin(d, cap(x, y, z, [-.01, .46, 0], [.01, .63, 0], .055), .03); d = smin(d, cap(x, y, z, [.112, .715, 0], [.13, .68, 0], .009, .015), .014);
  for (const s of [-1, 1]) { d = smin(d, ell(x, y, z, [.0, .69, s * .08], [.018, .03, .01]), .01); d = min(d, smin(cap(x, y, z, [.34, .25, s * .16], [.41, .265, s * .14], .029), ell(x, y, z, [.435, .275, s * .135], [.04, .028, .034]), .02)); d = min(d, chain(x, y, z, [[.5, -.34, s * .15, .036], [.52, -.41, s * .15, .036], [.62, -.43, s * .15, .03]], .02)); }
  return d;
}
function turban(x, y, z) {
  let d = ell(x, y, z, [-.005, .795, 0], [.122, .068, .108]) + .006 * sin((y * 1.4 + z * .7 + x * .3) * 105);
  d = min(d, chain(x, y, z, [[.085, .47, -.05, .02], [.02, .53, -.085, .03], [-.075, .54, 0, .032], [.02, .53, .085, .03], [.09, .46, .05, .022], [.115, .27, .06, .026]], .02) + .004 * sin(y * 130 + z * 70)); return d;
}

const parts = {
  skin: [skin, [-.74, -.42, -.2], [.74, 1.12, .6], .0095],
  head: [head, [-.15, .82, -.16], [.15, 1.22, .19], .0042],
  hair: [hair, [-.42, .3, -.3], [.42, 1.27, .2], .0109],
  sari: [sari, [-.5, -.38, -.26], [.5, .8, .5], .0106],
  pallu: [pallu, [-.27, .03, -.27], [.33, .82, .23], .0075],
  lion: [lion, [-.4, -.02, -1.0], [.56, .94, .66], .0163],
  mane: [mane, [-.38, .14, -.12], [.38, 1.02, .4], .0163],
  kurta: [kurta, [-.25, -.42, -.36], [.62, .6, .36], .0175],
  man: [man, [-.12, -.5, -.24], [.7, .86, .24], .0105],
  turban: [turban, [-.16, .2, -.16], [.18, .9, .16], .0095],
};
function bake(name) {
  const [f, lo, hi, h] = parts[name], m = mesh(f, lo, hi, h), n = m.V.length / 3, S = hi.map((v, i) => v - lo[i] + 2 * h), q = new Uint16Array(m.V.length);
  m.V.forEach((v, i) => { q[i] = clamp((v - lo[i % 3]) / S[i % 3], 0, 1) * 65535; });
  return { name, n, lo, S, q, N: m.N, idx: n < 65536 ? new Uint16Array(m.I) : m.I };
}
if (!isMainThread) { parentPort.on('message', (n) => parentPort.postMessage(bake(n))); }
else {
  const names = Object.keys(parts), todo = [...names], res = {}, W = min(names.length, max(1, availableParallelism() - 2));
  await Promise.all(Array.from({ length: W }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url)); const next = () => { const n = todo.shift(); n ? w.postMessage(n) : w.terminate().then(ok); };
    w.on('message', (m) => { res[m.name] = m; next(); }); w.on('error', no); next();
  })));
  const headr = {}, chunks = []; let off = 0;
  const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - (b.length % 4)) % 4, o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return o; };
  for (const name of names) { const { n, lo, S, q, N, idx } = res[name]; headr[name] = { n, lo, S, p: push(q), nrm: push(N), i: push(idx), c: idx.length, w: idx.BYTES_PER_ELEMENT }; }
  let j = JSON.stringify(headr); while ((j.length + 4) % 4) j += ' ';
  const L = Buffer.alloc(4); L.writeUInt32LE(j.length); writeFileSync(new URL('../public/murti.bin', import.meta.url), Buffer.concat([L, Buffer.from(j), ...chunks]));
  console.log(names.map((n) => n + ' ' + res[n].n).join(', '), '| bytes', off);
}
