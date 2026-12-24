import * as THREE from 'three';
import { canvas, tex, noise, normalMap, rnd, TAU } from './tex.js';

export async function loadParts(file = 'murti.bin') {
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
/* planar uv from the front, in local metres */
function planar(g, x0, y0, w, h) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - x0) / w; uv[i * 2 + 1] = (p.getY(i) - y0) / h; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }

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

/* ---------- painted face, the way a murtikar finishes clay ---------- */
const FX = .15, FY0 = .82, FY1 = 1.22;
function facePaint(bump) {
  const N = 1024, M = 1365, X = (x) => (x + FX) / (2 * FX) * N, Y = (y) => (FY1 - y) / (FY1 - FY0) * M, S = N / (2 * FX);
  return canvas(N, M, (g) => {
    g.fillStyle = '#e9a765'; g.fillRect(0, 0, N, M);
    const blob = (x, y, r, c, sy = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * S); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r * S, -r * S, 2 * r * S, 2 * r * S); g.restore(); };
    blob(0, 1.08, .09, 'rgba(255,214,150,.55)'); blob(0, 1.0, .03, 'rgba(255,222,165,.5)', 2);
    for (const s of [-1, 1]) { blob(s * .062, .978, .046, 'rgba(226,84,62,.42)'); blob(s * .05, 1.047, .05, 'rgba(170,70,40,.30)', .5); blob(s * .118, 1.0, .05, 'rgba(150,70,35,.4)', 2); }
    blob(0, .918, .03, 'rgba(160,70,40,.3)', .5); blob(0, .87, .07, 'rgba(150,65,35,.4)', .6);
    g.lineCap = g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      g.save(); g.translate(X(s * .051), Y(1.0225)); g.scale(s * S, -S); // local metres, +x outward
      const almond = () => { g.beginPath(); g.moveTo(-.0385, -.0045); g.bezierCurveTo(-.022, .0125, -.004, .0215, .010, .0195); g.bezierCurveTo(.026, .017, .038, .010, .050, .0065); g.bezierCurveTo(.034, -.004, .020, -.0135, .001, -.0142); g.bezierCurveTo(-.016, -.0145, -.028, -.0105, -.0385, -.0045); };
      almond(); g.fillStyle = '#fffaf0'; g.fill(); g.save(); almond(); g.clip();
      let q = g.createRadialGradient(-.036, -.004, 0, -.036, -.004, .013); q.addColorStop(0, 'rgba(214,60,50,.75)'); q.addColorStop(1, 'rgba(214,60,50,0)'); g.fillStyle = q; g.fillRect(-.06, -.03, .12, .06);
      q = g.createLinearGradient(0, .02, 0, .004); q.addColorStop(0, 'rgba(60,25,20,.6)'); q.addColorStop(1, 'rgba(60,25,20,0)'); g.fillStyle = q; g.fillRect(-.06, 0, .12, .03);
      g.fillStyle = '#1d0a06'; g.beginPath(); g.arc(.002, .0045, .0163, 0, TAU); g.fill();
      q = g.createRadialGradient(.002, -.001, .002, .002, .0045, .0145); q.addColorStop(0, '#8a4418'); q.addColorStop(.7, '#4a1d0b'); q.addColorStop(1, '#1d0a06'); g.fillStyle = q; g.beginPath(); g.arc(.002, .0045, .0145, 0, TAU); g.fill();
      g.fillStyle = '#050202'; g.beginPath(); g.arc(.002, .0045, .0072, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(.002 - s * .0055, .0105, .0033, 0, TAU); g.fill(); g.restore();
      // kohl
      g.fillStyle = '#0d0405'; g.beginPath(); g.moveTo(-.0405, -.006); g.bezierCurveTo(-.022, .0135, -.004, .0235, .010, .0215); g.bezierCurveTo(.026, .019, .040, .0135, .0635, .0135); g.bezierCurveTo(.050, .0085, .046, .0068, .046, .0062); g.bezierCurveTo(.030, .0125, .020, .0158, .010, .0172); g.bezierCurveTo(-.004, .0182, -.022, .0085, -.0405, -.006); g.fill();
      g.strokeStyle = '#0d0405'; g.lineWidth = .0022; g.beginPath(); g.moveTo(-.0385, -.0045); g.bezierCurveTo(-.028, -.0105, -.016, -.0145, .001, -.0142); g.bezierCurveTo(.020, -.0135, .034, -.004, .050, .0065); g.stroke();
      g.strokeStyle = 'rgba(120,40,20,.7)'; g.lineWidth = .0014; g.beginPath(); g.moveTo(-.03, .0145); g.bezierCurveTo(-.012, .028, .012, .030, .044, .018); g.stroke();
      // brow
      g.fillStyle = '#120606'; g.beginPath(); g.moveTo(-.0345, .0305); g.bezierCurveTo(-.012, .0475, .02, .0515, .0615, .0275); g.bezierCurveTo(.022, .0445, -.008, .0425, -.0335, .0265); g.closePath(); g.fill(); g.restore();
    }
    // third eye
    g.save(); g.translate(X(0), Y(1.106)); g.scale(S * .9, -S * .9); g.fillStyle = '#b3101d'; g.beginPath(); g.moveTo(0, -.029); g.quadraticCurveTo(.0165, 0, 0, .031); g.quadraticCurveTo(-.0165, 0, 0, -.029); g.fill(); g.fillStyle = '#fff8ea'; g.beginPath(); g.moveTo(0, -.021); g.quadraticCurveTo(.0105, 0, 0, .021); g.quadraticCurveTo(-.0105, 0, 0, -.021); g.fill(); g.fillStyle = '#160706'; g.beginPath(); g.arc(0, 0, .0056, 0, TAU); g.fill(); g.strokeStyle = '#ffc93c'; g.lineWidth = .0014; g.beginPath(); g.moveTo(0, -.031); g.quadraticCurveTo(.019, 0, 0, .033); g.quadraticCurveTo(-.019, 0, 0, -.031); g.stroke();
    g.fillStyle = '#b3101d'; g.beginPath(); g.arc(0, -.041, .0052, 0, TAU); g.fill();
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fff' : '#d2202a'; g.beginPath(); g.arc(s * (.014 + i * .0098), -.026 + i * .0035 - i * i * .0006, .0019, 0, TAU); g.fill(); } g.restore();
    // lips
    g.save(); g.translate(X(0), Y(.9405)); g.scale(S, -S); g.fillStyle = '#b01524'; g.beginPath(); g.moveTo(-.0355, .0035); g.bezierCurveTo(-.022, .0075, -.010, .0135, -.0045, .0118); g.quadraticCurveTo(0, .0095, .0045, .0118); g.bezierCurveTo(.010, .0135, .022, .0075, .0355, .0035); g.bezierCurveTo(.022, -.0100, .010, -.0148, 0, -.0148); g.bezierCurveTo(-.010, -.0148, -.022, -.0100, -.0355, .0035); g.fill(); g.strokeStyle = '#5c0710'; g.lineWidth = .0016; g.beginPath(); g.moveTo(-.0375, .0045); g.bezierCurveTo(-.02, -.0005, -.008, .0012, 0, -.0006); g.bezierCurveTo(.008, .0012, .02, -.0005, .0375, .0045); g.stroke(); g.fillStyle = 'rgba(255,170,160,.35)'; g.beginPath(); g.ellipse(0, -.0075, .011, .0026, 0, 0, TAU); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = '#5a1a10'; g.beginPath(); g.ellipse(s * .0085, .0335, .0038, .0017, s * .3, 0, TAU); g.fill(); } g.restore();
    void bump;
  });
}

export function buildMaiya(P) {
  const root = new THREE.Group(), fig = new THREE.Group(); root.add(fig);
  const add = (g, m, at, par = fig) => { const q = new THREE.Mesh(g, m); if (at) q.position.set(...at); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
  const gold = new THREE.MeshStandardMaterial({ color: '#ffbf47', metalness: 1, roughness: .33, envMapIntensity: 1.2 }), silver = new THREE.MeshStandardMaterial({ color: '#f0b850', metalness: 1, roughness: .48, envMapIntensity: 1 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: '#c4001d', roughness: .08, clearcoat: 1, emissive: '#50000a' }), emerald = new THREE.MeshPhysicalMaterial({ color: '#00713f', roughness: .08, clearcoat: 1, emissive: '#002a14' }), pearl = new THREE.MeshPhysicalMaterial({ color: '#fff6ea', roughness: .25, clearcoat: .8 });
  const clay = { roughness: .46, clearcoat: .35, clearcoatRoughness: .35 };
  const skinM = new THREE.MeshPhysicalMaterial({ color: '#e39f5c', ...clay }), faceM = new THREE.MeshPhysicalMaterial({ map: tex(facePaint(), { wrap: false }), ...clay });
  add(P.skin, skinM); add(planar(P.head, -FX, FY0, 2 * FX, FY1 - FY0), faceM);
  add(P.hair, new THREE.MeshPhysicalMaterial({ color: '#0b0708', roughness: .42, sheen: .5, sheenColor: '#5b4038', sheenRoughness: .4 }));

  // red Banarasi silk with zari
  const zari = (bg, bg2) => canvas(512, 512, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 512; i += 4) { g.fillStyle = i % 8 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.05)'; g.fillRect(i, 0, 2, 512); } for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 64 + (j & 1 ? 32 : 0) + 16, j * 64 + 32); g.fillStyle = bg2; for (let k = 0; k < 6; k++) { g.rotate(TAU / 6); g.beginPath(); g.ellipse(0, -9, 3.6, 7.5, 0, 0, TAU); g.fill(); } g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill(); g.restore(); } });
  const silk = (bg, bg2, s) => new THREE.MeshPhysicalMaterial({ map: tex(zari(bg, bg2)), roughness: .48, sheen: 1, sheenColor: s, sheenRoughness: .35 });
  add(planar(P.sari, 0, 0, .3, .3), silk('#b20a1c', '#f1b845', '#ff5a4a'));
  add(planar(P.pallu, 0, 0, .16, .16), silk('#d86a08', '#ffe08a', '#ffc060'));

  const beads = (list, mat) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat, list.length), o = new THREE.Object3D(); list.forEach(([p, r], i) => { o.position.copy(p); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.castShadow = true; return m; };
  const gB = [], pB = [], rB = [], eB = [];
  // necklaces
  const drape = (w, y0, y1, z0, z1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return V(t * w, y1 + (y0 - y1) * Math.pow(Math.abs(t), 2.1), z1 + (z0 - z1) * t * t); });
  [[.068, .835, .775, .035, .098, .0065], [.10, .80, .695, .03, .128, .007], [.125, .765, .60, .04, .165, .0062]].forEach(([w, a, b, c, d, r], k) => { drape(w, a, b, c, d, 34 + k * 10).forEach((p, i) => (k === 1 ? (i % 4 ? pB : rB) : gB).push([p, k === 1 && !(i % 4) ? r * 1.25 : r])); });
  const pend = add(lathe([[0, 0], [.03, .004], [.034, .012], [.02, .02], [0, .024]], 20), gold, [0, .672, .142]); pend.rotation.x = Math.PI / 2 - .2; rB.push([V(0, .672, .168), .012]); for (let i = 0; i < 9; i++) pB.push([V((i - 4) * .0095, .635 - (4 - Math.abs(i - 4)) * .005, .152), .0042]);
  // waist belt
  add(new THREE.TorusGeometry(.148, .013, 10, 60).rotateX(Math.PI / 2).scale(1.08, 1.3, .84), gold, [0, .30, .008]); for (let i = 0; i < 26; i++) { const a = -1.4 + i / 25 * 2.8; gB.push([V(Math.sin(a) * .163, .272 - (i % 2) * .012, Math.cos(a) * .127 + .008), .0055]); } rB.push([V(0, .30, .147), .017]);
  // earrings and nose ring
  for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(.021, 20, 14).scale(1, 1, .5), gold, [s * .127, .972, .018]); void e; rB.push([V(s * .129, .972, .03), .009]); add(lathe([[.004, .03], [.012, .024], [.026, 0], [.024, -.004], [0, -.002]], 20), gold, [s * .131, .918, .016]); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pB.push([V(s * .131 + Math.cos(a) * .023, .907, .016 + Math.sin(a) * .023), .0042]); } }
  const nath = add(new THREE.TorusGeometry(.0225, .0016, 8, 40), gold, [-.031, .963, .147]); nath.rotation.y = -.45; pB.push([V(-.034, .9405, .149), .0038], [V(-.024, .9415, .152), .0032]); rB.push([V(-.029, .9405, .1525), .0042]); add(tube([[-.052, .967, .14], [-.09, .985, .105], [-.118, 1.03, .05]], .0011, 20, 5), gold);

  // mukut: tiers of filigree leaves around a dome
  const crown = new THREE.Group(); crown.position.set(0, 1.152, -.014); fig.add(crown);
  add(new THREE.CylinderGeometry(.139, .131, .04, 56, 1, true).scale(1, 1, 1.07), gold, [0, .012, .0], crown).material = Object.assign(gold.clone(), { side: THREE.DoubleSide });
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; pB.push([V(Math.sin(a) * .1405, 1.148, Math.cos(a) * .150 - .014), .0056], [V(Math.sin(a) * .1445, 1.180, Math.cos(a) * .154 - .012), .0056]); if (i % 4 === 0) (i % 8 ? eB : rB).push([V(Math.sin(a) * .143, 1.164, Math.cos(a) * .152 - .012), .0098]); }
  const leaf = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w * .55, 0); s.bezierCurveTo(-w * 1.25, h * .35, -w * .75, h * .62, 0, h); s.bezierCurveTo(w * .75, h * .62, w * 1.25, h * .35, w * .55, 0); const o = new THREE.Path(); o.absellipse(0, h * .60, w * .20, h * .10, 0, TAU); s.holes.push(o); for (const k of [-1, 1]) { const q = new THREE.Path(); q.absellipse(k * w * .36, h * .27, w * .13, h * .075, 0, TAU); s.holes.push(q); } return new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelSize: .0028, bevelThickness: .003, bevelSegments: 2, curveSegments: 14 }); };
  const tier = (n, r, y, w, h, tilt, mat, arc) => { const g = leaf(w, h), m = new THREE.InstancedMesh(g, mat, n), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { const a = -arc / 2 + arc * (n === 1 ? .5 : i / (n - 1)), k = .72 + .28 * Math.cos(a * .8); o.position.set(Math.sin(a) * r, y, Math.cos(a) * r * 1.05); o.rotation.set(tilt, a, 0); o.scale.set(1, k, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const tip = V(0, h + .006, .004).applyMatrix4(o.matrix).add(crown.position), mid = V(0, h * .43, .011).applyMatrix4(o.matrix).add(crown.position); pB.push([tip, .0068]); (i % 2 ? eB : rB).push([mid, w * .2]); } m.castShadow = true; crown.add(m); };
  tier(15, .136, .024, .030, .115, .10, gold, 4.4); tier(11, .115, .075, .036, .165, -.02, silver, 3.6); tier(9, .09, .15, .036, .165, -.10, gold, 3.2); tier(5, .06, .24, .034, .15, -.16, silver, 2.4);
  add(lathe([[.128, .03], [.124, .1], [.10, .19], [.066, .27], [.03, .33], [.034, .345], [.016, .36], [.02, .378], [0, .41]], 36), gold, null, crown);
  rB.push([V(0, 1.232, .146), .017]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pB.push([V(Math.cos(a) * .024, 1.232 + Math.sin(a) * .024, .145), .0052]); }

  // bangles on every wrist
  const SH = (s) => V(s * .185, .705, -.02), arms = [];
  for (const s of [-1, 1]) arms.push([s, [s * .34, .60, -.06], [s * .56, .80, -.03]], [s, [s * .37, .52, -.05], [s * .63, .56, .02]], [s, [s * .31, .68, -.09], [s * .44, 1.0, -.08]], [s, [s * .33, .43, 0], [s * .52, .30, .13]]);
  arms.push([-1, [-.29, .45, .09], [-.24, .62, .27]], [1, [.29, .43, .08], [.27, .32, .30]]);
  const ringG = new THREE.TorusGeometry(1, .16, 8, 28), rings = []; const Z = V(0, 0, 1);
  arms.forEach(([s, e, w]) => { const a = V(...e), b = V(...w), d = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(Z, d); for (let i = 0; i < 6; i++) rings.push([a.clone().lerp(b, .74 + i * .046), q, .0345 - i * .0012, i % 3]); const sh = SH(s), d2 = a.clone().sub(sh).normalize(), q2 = new THREE.Quaternion().setFromUnitVectors(Z, d2); rings.push([sh.clone().lerp(a, .62), q2, .0525, 0], [sh.clone().lerp(a, .67), q2, .051, 1]); });
  { const m = new THREE.InstancedMesh(ringG, new THREE.MeshStandardMaterial({ metalness: .9, roughness: .25 }), rings.length), o = new THREE.Object3D(), c = new THREE.Color(); rings.forEach(([p, q, r, k], i) => { o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(k === 1 ? '#c1121f' : '#ffbf47')); }); m.frustumCulled = false; fig.add(m); }

  // the weapons of the ten hands
  const steel = new THREE.MeshStandardMaterial({ color: '#e6e9ee', metalness: 1, roughness: .2 }), wood = new THREE.MeshStandardMaterial({ color: '#7a1218', roughness: .4 });
  const hand = (i) => { const [, e, w] = arms[i], a = V(...e), b = V(...w), d = b.clone().sub(a).normalize(); return b.addScaledVector(d, .036).add(V(0, 0, .012)); };
  const hold = (i, rx, ry, rz) => { const g = new THREE.Group(); g.position.copy(hand(i)); g.rotation.set(rx, ry, rz); fig.add(g); return g; };
  { // trishul (her right, upper)
    const g = hold(0, .05, 0, -.10); add(new THREE.CylinderGeometry(.0085, .0085, 1.5, 12), gold, [0, .05, 0], g);
    const blade = (sh) => new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 });
    const c = new THREE.Shape(); c.moveTo(-.008, 0); c.lineTo(-.018, .12); c.lineTo(0, .24); c.lineTo(.018, .12); c.lineTo(.008, 0); add(blade(c), steel, [0, .80, -.003], g);
    for (const s of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(s * .10, -.01, s * .095, .08, s * .072, .20); q.bezierCurveTo(s * .072, .10, s * .062, .035, 0, .022); add(blade(q), steel, [0, .80, -.003], g); }
    add(lathe([[0, 0], [.02, .005], [.024, .02], [.012, .035], [.02, .05], [0, .06]], 16), gold, [0, .75, 0], g);
  }
  { const g = hold(4, 0, 0, .22); // sword
    const b = new THREE.Shape(); b.moveTo(-.017, .05); b.quadraticCurveTo(-.03, .32, .03, .60); b.quadraticCurveTo(.022, .32, .017, .05); add(new THREE.ExtrudeGeometry(b, { depth: .004, bevelEnabled: true, bevelSize: .002, bevelThickness: .003 }), steel, [0, 0, -.002], g); add(new THREE.CylinderGeometry(.011, .011, .12, 10), gold, null, g); add(new THREE.BoxGeometry(.09, .014, .02), gold, [0, .055, 0], g); }
  { const g = hold(2, 0, 0, 0); const c = add(new THREE.TorusGeometry(.085, .012, 8, 40), gold, [0, .12, 0], g); void c; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, t = add(new THREE.ConeGeometry(.012, .035, 4), steel, [Math.cos(a) * .108, .12 + Math.sin(a) * .108, 0], g); t.rotation.z = a - Math.PI / 2; } for (let i = 0; i < 3; i++) { const t = add(new THREE.CylinderGeometry(.004, .004, .16, 6), gold, [0, .12, 0], g); t.rotation.z = i * Math.PI / 3; } }
  { const g = hold(6, 0, 0, 0); // shankh
    add(lathe([[0, -.055], [.012, -.03], [.034, 0], [.046, .03], [.04, .06], [.03, .068], [.031, .082], [.018, .092], [.019, .102], [0, .122]], 26), new THREE.MeshPhysicalMaterial({ color: '#fff3e2', roughness: .3, clearcoat: .6 }), [0, .07, 0], g); }
  { const g = hold(5, 0, .3, -.12); // bow
    add(tube([[.02, -.46, 0], [-.05, -.36, 0], [-.11, -.18, 0], [-.06, 0, 0], [-.11, .18, 0], [-.05, .36, 0], [.02, .46, 0]].map(([x, y, z]) => [-x - .06, y, z]), .010, 60, 8), gold, null, g); add(new THREE.CylinderGeometry(.0014, .0014, .92, 4), pearl, [-.08, 0, 0], g); }
  { const g = hold(1, 0, 0, .5); add(new THREE.CylinderGeometry(.010, .010, .5, 10), gold, [0, .08, 0], g); add(new THREE.SphereGeometry(.058, 24, 16), gold, [0, .36, 0], g); add(new THREE.ConeGeometry(.02, .06, 12), gold, [0, .44, 0], g); }
  { const g = hold(3, .3, 0, .2); add(new THREE.CylinderGeometry(.006, .006, .18, 8), new THREE.MeshStandardMaterial({ color: '#3f7a35' }), [0, 0, 0], g); const pt = new THREE.SphereGeometry(1, 10, 8).scale(.017, .05, .008).translate(0, .042, 0), pm = new THREE.MeshPhysicalMaterial({ color: '#f0578f', roughness: .5, sheen: 1, sheenColor: '#ffd0e0' }); for (const [n, t] of [[9, .95], [8, .6], [6, .28]]) for (let i = 0; i < n; i++) { const p = new THREE.Group(); p.position.y = .09; p.rotation.y = i / n * TAU + t; const q = add(pt, pm, null, p); q.rotation.x = t; g.add(p); } }
  { const g = hold(7, 0, 0, 0); add(lathe([[0, .0], [.012, 0], [.03, -.03], [.036, -.07], [.052, -.092], [.049, -.094], [0, -.08]], 24), gold, [0, -.03, 0], g); }
  fig.add(beads(gB, gold), beads(pB, pearl), beads(rB, ruby), beads(eB, emerald));

  // fresh garlands on her
  fig.add(garlands([
    { r: .021, cols: [O1, O1, O1, W], pts: drape(.165, .755, .30, .02, .205, 12) },
    { r: .024, cols: [O2, O2, O2, O2, RD], pts: drape(.205, .75, .16, .0, .285, 12) },
  ], 1.35));

  /* throne, halo and lion */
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
  // lion
  const lionM = new THREE.MeshStandardMaterial({ color: '#c98a3c', roughness: .72 }), maneM = new THREE.MeshStandardMaterial({ color: '#6e3512', roughness: .8 });
  { const p = P.lion.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color('#cf9145'), B = new THREE.Color('#f0d3a0'), D = new THREE.Color('#2a120a'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x); q.copy(A); { const m = Math.max(0, 1 - Math.abs(y - .635) / .06) * Math.max(0, Math.min(1, (z - .40) / .07)); q.lerp(B, .62 * m); const ch = Math.max(0, 1 - Math.hypot(ax * .8, (y - .578) * 1.3, z - .43) / .06); q.lerp(B, .6 * ch); if (z > .3 && y > .5) { const br = Math.max(0, Math.sin(ax * 70 + y * 26)) * Math.max(0, Math.min(1, (y - .775) / .03)); q.lerp(D, br * .22); } } if (Math.hypot(x, (y - .700) * 1.15, z - .488) < .032) q.copy(D); if (Math.abs(y - .614 - ax * .10) < .0055 && z > .41 && ax < .052) q.copy(D); if (ax < .004 && y > .614 && y < .69 && z > .44) q.lerp(D, .8); if (Math.hypot(ax - .064, (y - .733) * 1.25, z - .40) < .030) q.lerp(D, .8); if (Math.hypot(x - .43, y - .12, z + .38) < .09) q.lerp(D, .7); if (y < .09) q.lerp(B, .35); if (Math.hypot(ax - .12, y - .83, z - .22) < .03) q.lerp(D, .4); c.set([q.r, q.g, q.b], i * 3); } P.lion.setAttribute('color', new THREE.BufferAttribute(c, 3)); lionM.color.set('#fff'); lionM.vertexColors = true; }
  const lion = new THREE.Group(); lion.position.set(.98, -.42, .22); lion.rotation.y = .12; lion.scale.setScalar(.86); root.add(lion); add(P.lion, lionM, null, lion); add(P.mane, maneM, null, lion);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#e8a010', roughness: .05, clearcoat: 1, emissive: '#5a3000' }), blk = new THREE.MeshPhysicalMaterial({ color: '#050303', roughness: .05, clearcoat: 1 });
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.0165, 18, 14), eyeM, [s * .060, .728, .386], lion); add(new THREE.SphereGeometry(.0078, 12, 10), blk, [s * .0598, .7275, .3965], lion); }
  lion.add(garlands([{ pts: [[-.2, .56, .22], [-.13, .40, .34], [0, .33, .38], [.13, .40, .34], [.2, .56, .22]], r: .027, cols: [O1, O2, O1, W] }], 1.4));
  return root;
}
