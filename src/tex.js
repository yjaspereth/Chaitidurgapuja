import * as THREE from 'three';
/* Every texture is painted in code: nothing is downloaded. */
let seed = 11;
export const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
export const TAU = Math.PI * 2;
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, { srgb = true, rx = 1, ry = 1, wrap = true } = {}) {
  const t = c.isTexture ? c : new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
/* tileable fractal noise, 0..1 */
export function noise(n, cells, oct = 5, gain = 0.5) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= gain) {
    const g = Float32Array.from({ length: cells * cells }, () => rnd()); sum += amp;
    for (let y = 0; y < n; y++) { const v = y / n * cells, j = v | 0, fy = v - j, sy = fy * fy * (3 - 2 * fy), j1 = (j + 1) % cells; for (let x = 0; x < n; x++) { const u = x / n * cells, i = u | 0, fx = u - i, sx = fx * fx * (3 - 2 * fx), i1 = (i + 1) % cells; const a = g[j * cells + i], b = g[j * cells + i1], c = g[j1 * cells + i], d = g[j1 * cells + i1]; out[y * n + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
export function normalMap(H, n, k) {
  return canvas(n, n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * k, b = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * k, l = Math.hypot(a, b, 1), i = (y * n + x) * 4; im.data[i] = (-a / l * .5 + .5) * 255; im.data[i + 1] = (b / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
}
/* two-colour noise fill */
export function noiseFill(n, H, a, b, extra) { const A = new THREE.Color(a), B = new THREE.Color(b); const [ar, ag, ab] = A.convertLinearToSRGB().toArray(), [br, bg, bb] = B.convertLinearToSRGB().toArray(); return canvas(n, n, (g) => { const im = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const t = Math.min(1, Math.max(0, (H[i] - .3) * 2.5)); im.data[i * 4] = (ar + (br - ar) * t) * 255; im.data[i * 4 + 1] = (ag + (bg - ag) * t) * 255; im.data[i * 4 + 2] = (ab + (bb - ab) * t) * 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); extra?.(g, n); }); }
export const softDot = () => canvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
