/* Smooth distance shapes, the mesher and the file writer shared by the sculpting scripts. */
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
const { sqrt, min, max, abs, sin, cos, atan2, exp, hypot } = Math;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sph = (x, y, z, [cx, cy, cz], r) => hypot(x - cx, y - cy, z - cz) - r;
export const ell = (x, y, z, [cx, cy, cz], [a, b, c]) => { const px = x - cx, py = y - cy, pz = z - cz; const k0 = hypot(px / a, py / b, pz / c), k1 = hypot(px / (a * a), py / (b * b), pz / (c * c)); return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1; };
export const cap = (x, y, z, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
export const chain = (x, y, z, pts, k = 0.03) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = smin(d, cap(x, y, z, pts[i], pts[i + 1], pts[i][3], pts[i + 1][3]), k); return d; };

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


/* drops the triangles nobody can see, such as skin under cloth, and the points only they used */
function trim(m, hide) {
  const n = m.V.length / 3, cut = Uint8Array.from({ length: n }, (_, i) => hide(m.V[i * 3], m.V[i * 3 + 1], m.V[i * 3 + 2])), at = new Int32Array(n).fill(-1), V = [], N = [], I = [];
  for (let t = 0; t < m.I.length; t += 3) { const q = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (q.every((i) => cut[i])) continue; for (const i of q) { if (at[i] < 0) { at[i] = V.length / 3; for (let k = 0; k < 3; k++) { V.push(m.V[i * 3 + k]); N.push(m.N[i * 3 + k]); } } I.push(at[i]); } }
  m.V = new Float32Array(V); m.N = new Int8Array(N); m.I = new Uint32Array(I);
}

/* parts: { name: [shape, low corner, high corner, cell size, optional test for points that stay hidden] }. self: import.meta.url of the calling script. */
export async function sculpt(parts, self, out) {
  function bake(name) {
  const [f, lo, hi, h, hide] = parts[name], m = mesh(f, lo, hi, h); if (hide) trim(m, hide); const n = m.V.length / 3, S = hi.map((v, i) => v - lo[i] + 2 * h), q = new Uint16Array(m.V.length);
  m.V.forEach((v, i) => { q[i] = clamp((v - lo[i % 3]) / S[i % 3], 0, 1) * 65535; });
  return { name, n, lo, S, q, N: m.N, idx: n < 65536 ? new Uint16Array(m.I) : m.I };
}
if (!isMainThread) { parentPort.on('message', (n) => parentPort.postMessage(bake(n))); }
else {
  const names = Object.keys(parts), todo = [...names], res = {}, W = min(names.length, max(1, availableParallelism() - 2));
  await Promise.all(Array.from({ length: W }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(self)); const next = () => { const n = todo.shift(); n ? w.postMessage(n) : w.terminate().then(ok); };
    w.on('message', (m) => { res[m.name] = m; next(); }); w.on('error', no); next();
  })));
  const headr = {}, chunks = []; let off = 0;
  const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - (b.length % 4)) % 4, o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return o; };
  for (const name of names) { const { n, lo, S, q, N, idx } = res[name]; headr[name] = { n, lo, S, p: push(q), nrm: push(N), i: push(idx), c: idx.length, w: idx.BYTES_PER_ELEMENT }; }
  let j = JSON.stringify(headr); while ((j.length + 4) % 4) j += ' ';
  const L = Buffer.alloc(4); L.writeUInt32LE(j.length); writeFileSync(new URL(out, self), Buffer.concat([L, Buffer.from(j), ...chunks]));
  console.log(names.map((n) => n + ' ' + res[n].n).join(', '), '| bytes', off);
}
}
