/* Where the driver sits and how he holds the wheel. Shared by the sculptor (tools/driver.mjs) and the page (src/driver.js).
   Metres, facing +x, hips at the origin; right hand is +z. */
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = (a) => Math.sqrt(dot(a, a)), unit = (a) => a.map((v) => v / len(a));
export const AT = [1.18, 1.475, 0], SIZE = 1.10, TILT = 1.02, R = .20, C = [.50, .36, 0]; // his seat on the tractor; the steering wheel
const U = [Math.cos(TILT), Math.sin(TILT), 0], TURN = .32;
export const N = [-Math.sin(TILT), Math.cos(TILT), 0]; // the wheel's axle, towards him
export const NECK = [.045, .655, 0], HEAD = 1.12; // the head is sculpted in the villagers' standing frame, a little larger
export const L1 = .285, L2 = .255, pole = (s) => [-.25, -1, s * .8];
/* elbow for a shoulder and a wrist */
export function elbow(S, W, s) {
  const D = add(W, S, -1), l = Math.min(len(D), L1 + L2 - .002), d = unit(D), c = (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), p = pole(s), q = unit(add(p, d, -dot(p, d)));
  return add(add(S, d, c * L1), q, Math.sqrt(Math.max(0, 1 - c * c)) * L1);
}
export const ARM = Object.fromEntries([1, -1].map((s) => {
  const O = add(U.map((v) => v * Math.sin(TURN)), [0, 0, s], Math.cos(TURN)), T = add(U.map((v) => v * Math.cos(TURN)), [0, 0, s], -Math.sin(TURN)), G = add(C, O, R);
  const S = [.022, .535, s * .188], W = add(add(add(G, N, .078), O, .016), T, -.030); return [s, { S, W, E: elbow(S, W, s), G, O, T }];
}));
