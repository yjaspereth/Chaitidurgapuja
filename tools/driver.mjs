/* The tractor driver: a village man in a wrapped pagri, kurta, sadri and gamchha, seated, both hands closed on the steering wheel. */
import { clamp, smin, smax, sph, ell, cap, chain } from './sdf.mjs';
import { ARM, N, NECK, HEAD } from '../src/driver-pose.js';
const { min, max, abs, sin, cos, atan2, hypot } = Math;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const loft = (x, y, z, K, cut = .012) => {
  let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = sst(0, 1, clamp((y - a[0]) / (b[0] - a[0]), 0, 1)), m = (k) => a[k] + (b[k] - a[k]) * t, rz = m(1), rx = m(2), xc = m(3);
  const q = hypot(z / rz, (x - xc) / rx); return smax(smax((q - 1) * min(rx, rz) * (q > 1 ? 1 : .9), y - K.at(-1)[0], cut * 2), K[0][0] - y, cut);
};
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* ---------- head, in the villagers' frame: feet at 0, facing +z ---------- */
const inHead = (f) => (x, y, z) => f(-z / HEAD, (y - NECK[1]) / HEAD + 1.475, (x - NECK[0]) / HEAD - .005) * HEAD;
const face = (x, y, z) => {
  const ax = abs(x);
  let d = ell(x, y, z, [0, 1.588, -.014], [.074, .086, .094]);
  d = smin(d, ell(x, y, z, [0, 1.528, .018], [.057, .087, .067]), .035);
  d = smin(d, cap(ax, y, z, [.051, 1.512, .0], [.016, 1.464, .056], .0205, .0165), .028);
  d = smin(d, ell(x, y, z, [0, 1.460, .063], [.022, .017, .016]), .018);
  d = smin(d, ell(ax, y, z, [.041, 1.534, .057], [.021, .0165, .017]), .018); // cheeks, lifted by a smile
  d = smin(d, cap(ax, y, z, [.010, 1.580, .081], [.043, 1.583, .063], .0088), .014);
  d = smax(d, -sph(ax, y, z, [.031, 1.560, .1005], .0172), .010);
  d = smin(d, ell(ax, y, z, [.0305, 1.558, .0735], [.0155, .0105, .012]), .003);
  d = smin(d, chain(ax, y, z, [[.0165, 1.5625, .0800, .0028], [.030, 1.5695, .0835, .0036], [.0455, 1.5605, .0725, .0028]], .004), .0045); // upper lids
  d = smin(d, chain(ax, y, z, [[.0175, 1.5545, .0790, .0020], [.030, 1.5490, .0815, .0026], [.0440, 1.5555, .0725, .0020]], .004), .005);
  d = smin(d, cap(x, y, z, [0, 1.571, .081], [0, 1.529, .1055], .0062, .0100), .011);
  d = smin(d, sph(ax, y, z, [.0102, 1.522, .0935], .0082), .006); d = smax(d, -ell(ax, y, z, [.0062, 1.5145, .0985], [.0034, .0030, .0050]), .003);
  d = smin(d, ell(x, y, z, [0, 1.4995, .0830], [.0235, .0052, .010]), .007); d = smin(d, ell(x, y, z, [0, 1.4860, .0810], [.0185, .0062, .011]), .006);
  d = smax(d, -chain(ax, y, z, [[.0175, 1.522, .0965, .0022], [.0290, 1.512, .0895, .0028], [.0345, 1.496, .0800, .0020]], .004), .007); // laugh lines
  let e = smin(ell(ax - (z + .010) * -.25, y, z, [.079, 1.546, -.012], [.0075, .031, .0195]), ell(ax, y, z, [.077, 1.522, -.004], [.007, .011, .009]), .006); // ears with a bowl and a lobe
  e = smax(e, -ell(ax, y, z, [.0905, 1.549, -.006], [.0085, .019, .0110]), .004); d = smin(d, e, .008);
  d = smin(d, cap(ax, y, z, [.036, 1.36, -.010], [.052, 1.50, -.022], .016, .012), .02); // neck cords
  return smin(d, cap(x, y, z, [0, 1.36, -.020], [0, 1.49, -.008], .051, .050), .022);
};
const hair = (x, y, z) => { const ax = abs(x), line = 1.505 + .100 * sst(-.055, .055, z) - .050 * sst(.055, .072, ax) * sst(-.012, .006, z) * sst(.036, .018, z) + .06 * sst(.030, .055, z); return smax(ell(x, y, z, [0, 1.588, -.014], [.0775, .090, .0970]), line - y, .010) + .0016 * sin(x * 150 + z * 60); };
const tash = (x, y, z) => { const ax = abs(x); return chain(ax, y, z, [[0, 1.5095, .1010, .0056], [.014, 1.5085, .0985, .0072], [.030, 1.5035, .0885, .0062], [.043, 1.5060, .0775, .0044], [.052, 1.5165, .0710, .0034], [.052, 1.5250, .0700, .0026]], .008) + .0009 * sin(ax * 420 + y * 260); };
/* rolls of cloth crossing at the forehead; the same numbers draw the creases in src/driver.js */
const wrap = (x, y, z) => (y - .20 * z - .32 * abs(x) * sst(-.03, .06, z)) * 118 + .5 * sin(atan2(x, z) * 2);
const pagri = (x, y, z) => {
  const yy = y - .20 * (z + .01); let d = ell(x, yy, z, [0, 1.648, -.016], [.113, .066, .122]); d = smin(d, ell(x, yy, z, [.012, 1.700, -.022], [.078, .036, .082]), .02);
  d = smax(d, 1.606 - yy, .016); d -= .0085 * (abs(sin(wrap(x, y, z))) ** .7 - .55);
  const knot = smin(ell(x, y, z, [.046, 1.640, -.128], [.030, .024, .020]), ell(x, y, z, [.018, 1.628, -.134], [.022, .018, .016]), .01); return smin(d, knot, .010);
};
/* the loose end behind, a flat pleated strip */
const tail = (x, y, z) => { const t = clamp((1.640 - y) / .30, 0, 1), xc = .050 + .018 * t, zc = -.138 - .030 * sin(t * 2.2), w = .020 + .026 * t; return max(hypot(max(0, abs(x - xc) - w), z - zc - .0075 * sin((x - xc) * 210)) - .0062, abs(y - 1.490) - .150); };

/* ---------- body ---------- */
const TORSO = [[-.03, .205, .150, .0], [.10, .200, .160, .004], [.24, .178, .140, .014], [.42, .186, .124, .022], [.525, .174, .100, .024], [.600, .068, .064, .032]];
const torso = (x, y, z) => loft(x, y, z, TORSO);
const folds = (x, y, z) => { const a = abs(z); return .55 * sin(y * 37 + a * 29 + sin(x * 23 + y * 11) * 1.5) + .45 * sin(y * 64 - a * 41 + x * 38 + sin(a * 31) * 1.2); };
const arm = ARM[1], CUFF = .60;
const sleeves = (x, y, z) => { const a = abs(z), { S, E, W } = arm, Q = lerp(E, W, CUFF); let d = smin(cap(x, y, a, S, E, .060, .049), cap(x, y, a, E, Q, .048, .043), .022);
  const l = hypot(x - E[0], y - E[1], a - E[2]); const up = sst(.05, .20, y - E[1]); d += .0080 * sin(l * 92 + a * 30) * sst(.17, .02, l) + .0050 * sin(y * 70 + x * 46 + a * 24) * up; // cloth bunched at the elbow and pulled from the shoulder
  return smin(d, cap(x, y, a, lerp(E, W, CUFF - .05), Q, .0455, .0455), .004); };
const thigh = (x, y, a, r0, r1, end) => smax(chain(x, y, a, [[.02, .085, .092, r0], [.42, .105, .158, r1], [.55, .11, .165, r1]], .03), x - end, .010);
const kurta = (x, y, z) => {
  const a = abs(z); let d = torso(x, y, z); d = smin(d, thigh(x, y, a, .100, .092, .375 + .020 * sin(a * 40) ), .05);
  d = smin(d, ell(x, y, z, [.17, .075, 0], [.17, .065, .10]), .05); // cloth resting between the knees
  d += .0058 * folds(x, y, z) * sst(.60, .45, y) + .006 * sin(x * 52 + a * 34) * sst(.10, .22, x) * sst(.24, .14, y);
  d = smin(d, sleeves(x, y, z), .035); return min(d, max(abs(hypot((x - .030) * 1.02, z) - .066) - .0062, abs(y - .607 + (x - .03) * .28) - .017)); // stand collar
};
const sadri = (x, y, z) => {
  const a = abs(z), { S } = arm; let d = torso(x, y, z) - .0145 + .0035 * folds(x * .8, y * .7, z * .8) * sst(.5, .3, y);
  d = smax(d, -(hypot(x - S[0] + .004, y - S[1] + .045) - .096 + max(0, .150 - a) * 2.2), .008); // armholes
  d = smax(d, -max(a - (y - .335) * .30, .06 - x), .005); d = smax(d, .055 + .03 * sst(.10, .0, x) - y, .008); d = smax(d, y - .588, .006);
  return d;
};
const gamchha = (x, y, z) => {
  const a = abs(z), t = torso(x, y, z), low = z > 0 ? .135 : .205, zc = .092 + .022 * sst(.55, .30, y), ruck = .0048 * sin(a * 235 + sin(y * 17) * 1.1);
  let d = smax(smax(abs(t - .0265 + ruck) - .0072, abs(a - zc) - .034, .008), max(low - y, y - .56, .02 - x), .006);
  d = smin(d, chain(x, y, a, [[.105, .530, .096, .021], [.045, .598, .090, .025], [-.040, .628, .050, .027], [-.056, .632, 0, .028]], .02) + .0040 * sin(y * 210 + a * 90 - x * 120), .022); return d;
};
const pajama = (x, y, z) => { const a = abs(z); let d = chain(x, y, a, [[.10, .085, .098, .085], [.435, .100, .160, .076], [.475, -.12, .165, .066], [.485, -.44, .165, .050]], .035); const k = hypot(x - .46, y - .06); d += .0065 * sin(k * 88 + a * 20) * sst(.20, .05, k) + .0055 * sin(y * 78 + x * 30) * sst(-.24, -.36, y); return smax(d, -.455 - y, .008); };
const hands = (x, y, z) => {
  const s = 1, a0 = abs(z), { E, W, G, O, T } = arm; let d = cap(x, y, a0, lerp(E, W, .30), W, .037, .0225); d = smin(d, cap(x, y, a0, lerp(E, W, .75), W, .027, .0235), .01);
  const px = x - G[0], py = y - G[1], pz = a0 - G[2], a = px * T[0] + py * T[1] + pz * T[2] * s, b = px * O[0] + py * O[1] + pz * O[2], c = px * N[0] + py * N[1] + pz * N[2];
  for (let i = 0; i < 4; i++) {
    const o = (i - 1.5) * .0198 + .002, r = [.0088, .0100, .0104, .0098][i], w = (i - 1.5) * .009 - .026;
    const q = chain(a, b, c, [[w, .018, .070, .0135], [o, .0375, .004, r + .0022]], .01); d = smin(d, q, .012);
    d = smin(d, chain(a, b, c, [[o, .0375, .004, r + .0018], [o + .001, .0205, -.0275, r + .0008], [o + .001, -.0105, -.0290, r], [o, -.0275, -.0110, r - .0010]], .004), .0045);
  }
  return smin(d, chain(a, b, c, [[-.010, .020, .056, .0150], [.026, .010, .036, .0125], [.044, -.010, .0265, .0108], [.050, -.0275, .0105, .0092]], .006), .010);
};
const shoes = (x, y, z) => { const a = abs(z); let d = cap(x, y, a, [.485, -.40, .165], [.487, -.50, .165], .036, .038); d = smin(d, cap(x, y, a, [.490, -.530, .165], [.625, -.545, .172], .040, .034), .03); d = smin(d, chain(x, y, a, [[.640, -.545, .173, .028], [.692, -.530, .174, .014], [.700, -.508, .174, .007]], .02), .02); return smax(d, -.572 - y, .004); };

const K = NECK, h = (lo, hi) => [[K[0] + (lo[2] + .005) * HEAD, K[1] + (lo[1] - 1.475) * HEAD, -hi[0] * HEAD], [K[0] + (hi[2] + .005) * HEAD, K[1] + (hi[1] - 1.475) * HEAD, -lo[0] * HEAD]];
const H = { face: inHead(face), pagri: inHead(pagri) }, under = (f, k) => (x, y, z) => f(x, y, z) < -k;
export const driver = {
  dHead: [H.face, ...h([-.098, 1.385, -.135], [.098, 1.69, .125]), .0064, (x, y, z) => H.pagri(x, y, z) < -.006 || kurta(x, y, z) < -.008], dHair: [inHead(hair), ...h([-.09, 1.43, -.13], [.09, 1.69, .09]), .0115, under(H.pagri, .006)], dTash: [inHead(tash), ...h([-.062, 1.49, .055], [.062, 1.535, .115]), .0046, under(H.face, .003)],
  dPagri: [H.pagri, ...h([-.135, 1.55, -.17], [.135, 1.76, .13]), .0095, under(H.face, .003)], dTail: [inHead(tail), ...h([-.01, 1.33, -.20], [.13, 1.66, -.10]), .0105],
  dKurta: [kurta, [-.19, -.09, -.37], [.47, .66, .37], .0185, (x, y, z) => sadri(x, y, z) < -.008], dSadri: [sadri, [-.19, .03, -.23], [.22, .62, .23], .0140, (x, y, z) => kurta(x, y, z) < -.014], dGamchha: [gamchha, [-.12, .11, -.16], [.24, .69, .16], .0104, (x, y, z) => sadri(x, y, z) < -.011],
  dPajama: [pajama, [.0, -.47, -.27], [.55, .20, .27], .0210, under(kurta, .012)], dHands: [hands, [.18, .26, -.31], [.62, .52, .31], .0074, under(kurta, .008)], dShoes: [shoes, [.43, -.585, -.23], [.72, -.36, .23], .0125, under(pajama, .008)],
};
