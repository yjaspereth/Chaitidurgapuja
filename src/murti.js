import * as THREE from 'three';
import { canvas, tex, noise, rnd, TAU } from './tex.js';

export async function loadParts(file = 'driver.bin') {
  const get = async (f) => { const r = await fetch(import.meta.env.BASE_URL + f); if (!r.ok) throw new Error(`${f} ${r.status}`); return r; };
  // the build also has a packed copy, about a sixth smaller (vite.config.js); if anything is wrong with it, the plain file does
  const packed = async () => new Response((await get(file + '.z')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), plain = async () => (await get(file)).arrayBuffer();
  const buf = await (import.meta.env.PROD && 'DecompressionStream' in window ? packed().catch(plain) : plain()), dv = new DataView(buf), jl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), base = 4 + jl, out = {};
  for (const [k, h] of Object.entries(H)) {
    const q = new Uint16Array(buf, base + h.p, h.n * 3), p = new Float32Array(h.n * 3); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * h.S[i % 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + h.nrm, h.n * 3), 3, true));
    g.setIndex(new THREE.BufferAttribute(h.w === 2 ? new Uint16Array(buf, base + h.i, h.c) : new Uint32Array(buf, base + h.i, h.c), 1)); out[k] = g;
  }
  return out;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p))));
export const tube = (pts, r, seg = 40, rad = 10, closed = false) => { const c = curve(pts); c.closed = closed; return new THREE.TubeGeometry(c, seg, r, rad, closed); };
export const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);

/* marigold heads */
const mariMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
/* garlands: list of { pts, r, cols } -> one instanced mesh */
export function garlands(list, gap = 1.45, small = false) {
  const items = [];
  for (const { pts, r, cols } of list) { const c = curve(pts), L = c.getLength(), n = Math.max(2, Math.round(L / (r * gap))); for (let i = 0; i <= n; i++) items.push([c.getPointAt(i / n), r, cols[i % cols.length]]); }
  const m = new THREE.InstancedMesh(marigoldLow(small ? 1 : 2), mariMat, items.length), o = new THREE.Object3D(), c = new THREE.Color();
  items.forEach(([p, r, k], i) => { o.position.copy(p).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(r * .16)); o.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); o.scale.setScalar(r * rnd(.92, 1.14)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(k).multiplyScalar(rnd(.82, 1.1))); });
  m.userData.mari = small ? 1 : 2; m.castShadow = !small; m.receiveShadow = true; m.frustumCulled = false; return m;
}
/* simpler flowers for the weakest devices */
export const lightFlowers = (root, on) => root.traverse((o) => { if (o.userData.mari) o.geometry = marigoldLow(o.userData.mari - (on ? 1 : 0)); });
const mlow = {}; function marigoldLow(d) { if (mlow[d]) return mlow[d]; const g = new THREE.IcosahedronGeometry(1, d); const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const th = Math.acos(v.y), ph = Math.atan2(v.z, v.x), h = Math.abs(Math.sin(ph * 5 + th * 4)) * .5 + Math.abs(Math.sin(th * 9 + ph)) * .5, r = .8 + .28 * h; p.setXYZ(i, v.x * r, v.y * r * .82, v.z * r); const s = .4 + .6 * h; col[i * 3] = s; col[i * 3 + 1] = s * s; col[i * 3 + 2] = s * s; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return (mlow[d] = g); }
const O1 = '#ff8a00', O2 = '#ffb400', W = '#fff3dc', RD = '#c1121f';

/* the throne on the trolley: a lotus, the red halo and a wall of flowers. The murti herself (maa.js) is set on it. */
export function buildMaiya(photo) {
  const root = new THREE.Group(), add = (g, m, at, par = root) => { const q = new THREE.Mesh(g, m); if (at) q.position.set(...at); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
  const gold = new THREE.MeshStandardMaterial({ color: '#ffbf47', metalness: 1, roughness: .33, envMapIntensity: 1.2 });
  const redGold = canvas(1024, 256, (g, w, h) => { g.fillStyle = '#8f0a18'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#eeb245'; g.lineWidth = 5; for (const y of [10, 26, h - 26, h - 10]) g.fillRect(0, y - 2, w, 4); for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 128 + 64, 128); for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -30, 10, 26, 0, 0, TAU); g.stroke(); } g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.restore(); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(i * 128, 52 + k * 19, 4, 0, TAU); g.fill(); } } });
  const rg = new THREE.MeshStandardMaterial({ map: tex(redGold, { rx: 3, ry: 1 }), roughness: .55 });
  const base = new THREE.Group(); root.add(base);
  add(new THREE.CylinderGeometry(.68, .74, .24, 48).scale(1.12, 1, .8), rg, [0, -.30, .06], base); add(new THREE.TorusGeometry(.69, .022, 10, 70).rotateX(Math.PI / 2).scale(1.12, 1, .8), gold, [0, -.18, .06], base); add(new THREE.TorusGeometry(.745, .026, 10, 70).rotateX(Math.PI / 2).scale(1.12, 1, .8), gold, [0, -.41, .06], base);
  { const s = new THREE.SphereGeometry(1, 14, 10).scale(.085, .15, .035), pm = new THREE.MeshPhysicalMaterial({ color: '#d92c67', roughness: .5, sheen: 1, sheenColor: '#ffb8cf' }), pm2 = new THREE.MeshPhysicalMaterial({ color: '#ff8fb2', roughness: .5, sheen: 1, sheenColor: '#fff' });
    for (const [n, r, y, t, m] of [[20, .50, -.10, .85, pm], [18, .44, -.06, .5, pm2]]) { const im = new THREE.InstancedMesh(s, m, n), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { const a = (i + (t < .6 ? .5 : 0)) / n * TAU; o.position.set(Math.sin(a) * r * 1.08, y, Math.cos(a) * r * .82 + .05); o.rotation.set(t, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = im.receiveShadow = true; base.add(im); }
    add(new THREE.CylinderGeometry(.46, .42, .1, 40).scale(1.05, 1, .8), new THREE.MeshStandardMaterial({ color: '#ffc861', roughness: .6 }), [0, -.055, .05], base); }
  // chalchitra behind her
  const cs = new THREE.Shape(); cs.moveTo(-.92, -.42); cs.lineTo(-.96, .62); cs.absarc(0, .62, .96, Math.PI, 0, true); cs.lineTo(.92, -.42);
  const cc = canvas(1024, 1024, (g, w) => { g.fillStyle = '#7d0716'; g.fillRect(0, 0, w, w); const q = g.createRadialGradient(512, 440, 30, 512, 440, 560); q.addColorStop(0, '#ff9a2e'); q.addColorStop(.35, '#d43a18'); q.addColorStop(.75, '#8c0a18'); q.addColorStop(1, '#5e0512'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.translate(512, 440); g.strokeStyle = g.fillStyle = '#ffce63'; for (let i = 0; i < 48; i++) { g.save(); g.rotate(i / 48 * TAU); g.globalAlpha = .75; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -190); g.quadraticCurveTo(15, -270, 0, -345); g.quadraticCurveTo(-15, -270, 0, -190); g.stroke(); g.beginPath(); g.arc(0, -372, 5, 0, TAU); g.arc(0, -168, 3, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1; for (const r of [395, 408, 470]) { g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 40; i++) { g.save(); g.rotate(i / 40 * TAU); g.translate(0, -439); g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -11, 5, 10, 0, 0, TAU); g.stroke(); } g.restore(); } });
  const cg = new THREE.ExtrudeGeometry(cs, { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, curveSegments: 60 }), cp = cg.attributes.position, cu = cg.attributes.uv; for (let i = 0; i < cp.count; i++) cu.setXY(i, cp.getX(i) / 2.05 + .5, (cp.getY(i) - .62) / 2.05 + .57);
  add(cg, new THREE.MeshStandardMaterial({ map: tex(cc), roughness: .5, metalness: .15 }), [0, 0, -.40], root);
  const rim = []; for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; rim.push([Math.cos(a) * .99, .62 + Math.sin(a) * .99, -.35]); } rim.unshift([-.95, -.40, -.35], [-.97, .1, -.35]); rim.push([.97, .1, -.35], [.95, -.40, -.35]);
  root.add(garlands([{ pts: rim, r: .043, cols: [O1, O1, O1, O2, O2, O2, W] }, { pts: rim.map(([x, y, z]) => [x * .915, .62 + (y - .62) * .915, z + .02]), r: .026, cols: [W, W, RD] }], 1.4));
  photo.position.set(-.02, -.21, .06); root.add(photo);
  // Mahishasur stands beside the lotus before a wall of marigolds and roses, as in the pandal
  const w = new THREE.Shape(); w.moveTo(.46, -.42); w.lineTo(.46, .72); w.absarc(1.01, .72, .55, Math.PI, 0, true); w.lineTo(1.56, -.42);
  const wall = canvas(512, 512, (g) => { g.fillStyle = '#8a3a08'; g.fillRect(0, 0, 512, 512); let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 330; i++) { const x = rnd() * 512, y = rnd() * 512, r = 20 + rnd() * 13, c = ['#f28a1c', '#ffab3d', '#ffc27a', '#e8741a'][i % 4]; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (x + dx < -40 || x + dx > 552 || y + dy < -40 || y + dy > 552) continue; g.save(); g.translate(x + dx, y + dy); for (let k = 3; k > 0; k--) for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + k * .5 + i, q = r * k / 3; g.fillStyle = k === 1 ? '#c85a10' : c; g.strokeStyle = 'rgba(110,40,0,.4)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(Math.cos(a) * q * .62, Math.sin(a) * q * .62, q * .5, q * .36, a, 0, TAU); g.fill(); g.stroke(); } g.restore(); } } });
  const wg = new THREE.ExtrudeGeometry(w, { depth: .03, bevelEnabled: true, bevelSize: .010, bevelThickness: .010, curveSegments: 40 }); { const p = wg.attributes.position, u = wg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 1.5, p.getY(i) * 1.5); } add(wg, new THREE.MeshStandardMaterial({ map: tex(wall), roughness: .8 }), [0, 0, -.47], root);
  const edge = [[1.57, -.40, -.43], [1.58, .2, -.43]]; for (let i = 0; i <= 26; i++) { const t = i / 26 * 2.75; edge.push([1.01 + Math.cos(t) * .575, .72 + Math.sin(t) * .575, -.43]); }
  root.add(garlands([{ pts: edge, r: .034, cols: [W, W, RD, W, W, O1] }], 1.4));
  add(new THREE.BoxGeometry(1.0, .10, .84), rg, [1.02, -.42, .23], root); add(new THREE.BoxGeometry(1.03, .022, .87), new THREE.MeshStandardMaterial({ color: '#a50f22', roughness: .7 }), [1.02, -.365, .23], root);
  root.add(garlands([{ pts: Array.from({ length: 13 }, (_, i) => [.60 + i * .075, -.335 - Math.abs(Math.sin(i * Math.PI / 4)) * .035, .675]), r: .036, cols: [O1, O1, O2, O2, W] }], 1.4));
  return root;
}
