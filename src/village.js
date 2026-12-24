import * as THREE from 'three';
import { canvas, tex, noise, normalMap, rnd, TAU, softDot } from './tex.js';
import { garlands, lathe, tube } from './murti.js';
import { bananaLeaf } from './tractor.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* foliage lit as one soft mass instead of flat cards */
function leafMat(map, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .8, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = sway; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <project_vertex>', `#ifdef USE_INSTANCING
      { vec3 ip = (instanceMatrix * vec4(0.,0.,0.,1.)).xyz; float k = transformed.y * transformed.y; transformed.x += sin(uT*1.7 + ip.x*.6 + ip.z*.9 + position.x) * SWAY * k; }
      #endif
      #include <project_vertex>`).replace('void main() {', `void main() {`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  m.defines = { ...m.defines, SWAY: (extra.userData?.sway ?? .0012).toFixed(5) }; return m;
}
const sway = { value: 0 };

function leafCard(kind) {
  return canvas(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512); const n = kind === 'mango' ? 300 : 170;
    for (let i = 0; i < n; i++) { const r = Math.sqrt(rnd()) * 215, a = rnd(0, TAU), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r * .9, L = kind === 'mango' ? rnd(24, 42) : rnd(20, 34), w = kind === 'mango' ? L * .17 : L * .34, h = rnd(78, 104), l = 13 + i / n * 26 + rnd(-4, 4); g.save(); g.translate(x, y); g.rotate(kind === 'mango' ? Math.PI / 2 + rnd(-.9, .9) : rnd(0, TAU)); g.fillStyle = `hsl(${h} ${rnd(34, 52)}% ${l}%)`; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w * 2, L, 0); g.quadraticCurveTo(0, w * 2, -L, 0); g.fill(); g.strokeStyle = `hsl(${h} 40% ${l + 14}%)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); }
  });
}
function treeGeo(H, Rw, cards, big = 1) {
  const pos = [], nor = [], uv = [], idx = [], clumps = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = i ? Math.sqrt(i / 13) * Rw * .72 : 0; return [Math.cos(a) * r, H * .66 + rnd(-.16, .2) * H - r * .22, Math.sin(a) * r, Rw * rnd(.36, .52)]; }), c = V(0, H * .55, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < cards; i++) {
    const k = clumps[i % clumps.length], d = V(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)).normalize(), p = V(k[0], k[1], k[2]).addScaledVector(d, k[3] * rnd(.7, 1.05)), n = p.clone().sub(c).normalize().lerp(d, .55).normalize(), s = Rw * rnd(.20, .32) * big; q.setFromEuler(e.set(rnd(-.7, .7), rnd(0, TAU), rnd(-.5, .5)));
    const b = pos.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = V(x * s, y * s, 0).applyQuaternion(q).add(p); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(x * .5 + .5, y * .5 + .5); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

export function buildVillage(lite) {
  const root = new THREE.Group(), layers = []; // layers scroll past as the tractor moves
  const layer = (L, make, copies = 3) => { const proto = new THREE.Group(); make(proto, L); const g = new THREE.Group(); for (let i = 0; i < copies; i++) { const c = i ? proto.clone() : proto; c.position.x = i * L; g.add(c); } root.add(g); layers.push([g, L, copies]); };
  const inst = (g, m, list, par, { shadow = false, color } = {}) => { const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, y, z, s = 1, r = 0, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(s, sy ?? s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (color) im.setColorAt(i, color(c, i)); }); im.castShadow = shadow; im.receiveShadow = true; par.add(im); return im; };
  // wheat and grass can be thinned evenly on weak devices: every second plant comes first, the rest after them
  const half = (l) => [...l.filter((_, i) => i % 2 === 0), ...l.filter((_, i) => i % 2)], thin = (im) => { im.userData.full = im.count; return im; };
  const spread = (n, L, z0, z1, f) => Array.from({ length: n }, () => f(rnd(0, L), rnd(z0, z1)));

  /* ---------- road: dry clay with cart ruts ---------- */
  const N = 1024, A = noise(N, 6, 7, .55), B = noise(N, 48, 3, .6), H = new Float32Array(N * N), rut = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  const rc = canvas(N, N, (g) => { const im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, v = y / N + (A[i] - .5) * .05, r = Math.min(1, rut(v, .345, .05) + rut(v, .665, .05)), mid = rut(v, .505, .05), h = A[i] * .8 + B[i] * .22 - r * .16; H[i] = h; let k = .86 + (A[i] - .5) * .9 + (B[i] - .5) * .34 + r * .13; const gr = Math.max(0, Math.min(1, (mid * .8 + Math.max(0, Math.abs(v - .5) - .41) * 14) * (B[i] * 2.4 - .7))); k = Math.max(.2, k); im.data[i * 4] = (186 * k) * (1 - gr) + 104 * k * gr; im.data[i * 4 + 1] = (142 * k) * (1 - gr) + 112 * k * gr; im.data[i * 4 + 2] = (100 * k) * (1 - gr) + 50 * k * gr; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); for (let i = 0; i < 900; i++) { const s = rnd(1, 4.5); g.fillStyle = `rgba(${rnd(120, 200) | 0},${rnd(100, 160) | 0},${rnd(80, 130) | 0},.8)`; g.beginPath(); g.ellipse(rnd(0, N), rnd(0, N), s, s * .7, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(50,32,20,.35)'; g.beginPath(); g.ellipse(rnd(0, N), rnd(0, N), s, s * .6, 0, 0, TAU); g.fill(); } });
  const ROAD = 6.4, LEN = 180, rt = tex(rc, { rx: LEN / ROAD, ry: 1 }), rn = tex(normalMap(H, N, 9), { srgb: false, rx: LEN / ROAD, ry: 1 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(LEN, ROAD).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rt, normalMap: rn, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .96 })); road.receiveShadow = true; root.add(road);
  const fc = canvas(512, 512, (g) => { g.fillStyle = '#8c7440'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.strokeStyle = `hsl(${rnd(38, 62)} ${rnd(30, 52)}% ${rnd(22, 50)}%)`; g.lineWidth = rnd(1, 2.4); const x = rnd(0, 512), y = rnd(0, 512); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-5, 5), y - rnd(6, 16)); g.stroke(); } });
  const ft = tex(fc, { rx: 130, ry: 60 }), field = new THREE.Mesh(new THREE.PlaneGeometry(520, 240).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 })); field.position.y = -.05; field.receiveShadow = true; root.add(field);

  /* ---------- ripe wheat of Chait ---------- */
  const wc = canvas(512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = 20 + i * 10.4 + rnd(-6, 6), lean = rnd(-34, 34), top = rnd(60, 160), hue = rnd(37, 50), l = 34 + i % 5 * 5; g.strokeStyle = `hsl(${hue} 48% ${l}%)`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x, 300, x + lean, top + 50); g.stroke(); if (i % 2) { g.lineWidth = 4; g.beginPath(); g.moveTo(x, 440); g.quadraticCurveTo(x + lean * .4, 330, x + lean * 2.2, 330 + rnd(0, 60)); g.stroke(); } g.save(); g.translate(x + lean, top + 50); g.rotate(lean * .012); for (let k = 0; k < 9; k++) { g.fillStyle = `hsl(${hue} 58% ${l + 12 + (k % 2) * 8}%)`; g.beginPath(); g.ellipse((k % 2 ? 4 : -4), -k * 6.4, 4.4, 7, k % 2 ? .4 : -.4, 0, TAU); g.fill(); } g.strokeStyle = `hsl(${hue} 55% ${l + 24}%)`; g.lineWidth = 1.2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(0, -k * 6); g.lineTo(rnd(-20, 20), -k * 6 - 40); g.stroke(); } g.restore(); } });
  const wg = new THREE.PlaneGeometry(1.15, .95).translate(0, .46, 0); { const n = wg.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .8, .6); }
  const wm = leafMat(tex(wc, { wrap: false }), { userData: { sway: .07 } }), wheatC = (c) => c.setHSL(rnd(.090, .118), rnd(.5, .75), rnd(.50, .74));
  layer(48, (g, L) => { const rows = lite ? 26 : 40, per = lite ? 60 : 78, list = []; for (let r = 0; r < rows; r++) { const z = -5.6 - r * r * .012 - r * .42; for (let i = 0; i < per; i++) list.push([(i + rnd(0, 1)) * L / per, -.03, z + rnd(-.18, .18), rnd(.85, 1.2), rnd(-.45, .45)]); } thin(inst(wg, wm, half(list), g, { color: wheatC })); });
  // near edge of the field, softly dark at the bottom of the frame
  const gc = canvas(512, 512, (g) => { g.clearRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { const x = rnd(40, 472), l = rnd(-120, 120), t = rnd(120, 420); g.strokeStyle = `hsl(${rnd(58, 92)} ${rnd(30, 48)}% ${rnd(17, 38)}%)`; g.lineWidth = rnd(3, 7); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + l * .1, (512 + t) / 2, x + l, t); g.stroke(); } });
  const gm = leafMat(tex(gc, { wrap: false }), { userData: { sway: .08 } }), gg = new THREE.PlaneGeometry(.9, .55).translate(0, .26, 0); { const n = gg.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .9, .43); }
  layer(48, (g, L) => { thin(inst(gg, gm, half([...spread(420, L, -5.4, -3.3, (x, z) => [x, -.03, z, rnd(.35, .95), rnd(-.8, .8)]), ...spread(520, L, 3.3, 5.6, (x, z) => [x, -.03, z, rnd(.4, 1), rnd(-.8, .8)])]), g)); });

  /* ---------- mango groves, taad palms, banana clumps ---------- */
  const bark = new THREE.MeshStandardMaterial({ color: '#4b3a2c', roughness: .95 }), tg = [treeGeo(8.5, 4.6, lite ? 420 : 760), treeGeo(7, 3.9, lite ? 380 : 640)], thinTree = [treeGeo(8.5, 4.6, 230, 1.7), treeGeo(7, 3.9, 200, 1.7)], lm = leafMat(tex(leafCard('mango'), { wrap: false })), tr = lathe([[.42, 0], [.3, .6], [.24, 2], [.2, 4.4]], 10), shade = (c) => c.setHSL(rnd(.17, .25), rnd(.15, .4), rnd(.62, .95));
  layer(118, (g, L) => {
    const near = [[14, -27, 1], [31, -33, 1.1], [58, -25, .95], [70, -31, 1.15], [92, -29, 1.05], [107, -36, 1.2]], far = Array.from({ length: 26 }, (_, i) => [i * L / 26 + rnd(-1.5, 1.5), rnd(-64, -50), rnd(.95, 1.5)]);
    for (const k of [0, 1]) { const pick = (A) => A.filter((_, i) => i % 2 === k).map(([x, z, s]) => [x, 0, z, s, rnd(0, TAU)]), a = pick(near), b = pick(far); inst(tg[k], lm, a, g, { color: shade }); inst(thinTree[k], lm, b, g, { color: shade }); inst(tr, bark, [...a, ...b], g); }
    const fan = canvas(256, 256, (q) => { q.clearRect(0, 0, 256, 256); q.translate(128, 246); for (let i = -11; i <= 11; i++) { q.save(); q.rotate(i * .125); q.fillStyle = `hsl(88 34% ${20 + (i & 1) * 8}%)`; q.beginPath(); q.moveTo(-3, 0); q.lineTo(-7, -150); q.lineTo(0, -228 + Math.abs(i) * 3); q.lineTo(7, -150); q.lineTo(3, 0); q.fill(); q.restore(); } });
    const fm = leafMat(tex(fan, { wrap: false })), pg = new THREE.PlaneGeometry(1.7, 1.7).translate(0, .95, 0), pt = lathe([[.26, 0], [.19, .8], [.16, 5], [.15, 11]], 10);
    const place = (geo, mat, spots, build) => { const M = [], base = new THREE.Object3D(), o = new THREE.Object3D(); base.add(o); for (const [x, z, h] of spots) { base.position.set(x, 0, z); base.scale.setScalar(h); build(o, () => { base.updateMatrixWorld(true); M.push(o.matrixWorld.clone()); }); } const im = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((m, i) => im.setMatrixAt(i, m)); g.add(im); };
    const palms = [[22, -23, 1], [47, -38, 1.15], [50.5, -40, .95], [84, -22, 1.08], [113, -42, 1.1]], clump = [[4, -21], [5.6, -21.8], [39, -20], [40.4, -21], [41.8, -20.2], [77, -21], [99, -20.5], [100.6, -21.4]].map(([x, z]) => [x, z, rnd(1.05, 1.5)]), one = (o, put) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(); };
    place(pt, bark, palms, one); place(pg, fm, palms, (o, put) => { o.rotation.order = 'YXZ'; o.scale.setScalar(1); for (let i = 0; i < 26; i++) { o.position.set(0, 11, 0); o.rotation.set(rnd(-.2, 2.2), i * 2.4, rnd(-.3, .3)); put(); } });
    const lf = bananaLeaf(), st = new THREE.MeshStandardMaterial({ color: '#7e8d48', roughness: .8 }), sg = lathe([[.13, 0], [.11, 1.1], [.07, 2.2]], 10);
    place(sg, st, clump, one); place(lf.g, lf.m, clump, (o, put) => { o.rotation.order = 'YXZ'; for (let i = 0; i < 8; i++) { o.position.set(0, 2, 0); o.rotation.set(rnd(-.1, .5), i * 2.4, 0); o.scale.setScalar(rnd(.95, 1.35)); put(); } });
    // low scrub under the grove, so the trees do not stand on bare trunks
    inst(thinTree[1], lm, Array.from({ length: 34 }, (_, i) => { const s = rnd(.32, .55); return [i * L / 34 + rnd(-1, 1), -1.5 * s * 1.4, rnd(-46, -38), s * 1.5, rnd(0, TAU), s]; }), g, { color: shade });
  });

  /* ---------- poles, wires and the festival lights ---------- */
  const bulb = new THREE.MeshBasicMaterial({ color: '#fff' }), wire = new THREE.LineBasicMaterial({ color: '#1c1614', transparent: true, opacity: .75 });
  layer(36, (g, L) => {
    const con = new THREE.MeshStandardMaterial({ color: '#8d877c', roughness: .95 }); const p = new THREE.Mesh(new THREE.BoxGeometry(.2, 8.4, .16), con); p.position.set(10, 4.2, -7.2); p.castShadow = true; g.add(p); const a = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1.5), con); a.position.set(10, 8.0, -7.2); g.add(a);
    for (const z of [-7.9, -7.2, -6.5]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 25 }, (_, i) => { const t = i / 24; return V(10 + t * L, 8.12 - Math.sin(Math.PI * t) * .75, z); })), wire));
    const bam = new THREE.MeshStandardMaterial({ color: '#9b8450', roughness: .8 }), pts = [], cols = ['#ffb85a', '#ffd98a', '#ff5a40', '#ffd98a', '#58d488', '#ffb85a', '#ff66b0'];
    for (let k = 0; k < 4; k++) { const x = k * 9; const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, 4.2, 8), bam); b.position.set(x, 2.1, -4.4); b.castShadow = true; g.add(b); for (let i = 0; i < 40; i++) { const t = i / 40; pts.push([x + t * 9, 4.15 - Math.sin(Math.PI * t) * .85, -4.4, 1]); } for (let i = 0; i < 9; i++) pts.push([x + rnd(-.05, .05), .5 + i * .42, -4.34, 1]); }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.filter((q) => q[2] < -4.35).map((q) => V(q[0], q[1] + .03, q[2]))), wire));
    inst(new THREE.SphereGeometry(.03, 8, 6), bulb, pts, g, { color: (c, i) => c.set(cols[i % 7]) }).receiveShadow = false;
  }, 4);

  /* ---------- the lit gate at the end of the road ---------- */
  const gate = new THREE.Group(); root.add(gate);
  { const cl = canvas(1024, 512, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i & 1 ? '#fff0f0' : '#d61f56'; g.fillRect(i * 64, 0, 64, h); } for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(60,0,20,${.17 + .17 * Math.sin(x * .39)})`; g.fillRect(x, 0, 2, h); } });
    const cm = new THREE.MeshStandardMaterial({ map: tex(cl), roughness: .7 }), gm2 = new THREE.MeshStandardMaterial({ color: '#c98a1c', metalness: .7, roughness: .35 }), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; gate.add(b); };
    const pts = [], push = (y, z, c) => pts.push([-.62, y, z, 1, 0, undefined, c]);
    for (const s of [-1, 1]) { box(1, 6, 1.5, cm, 0, 3, s * 4.6); box(1.16, .22, 1.7, gm2, 0, 6.05, s * 4.6); box(1.16, .3, 1.7, gm2, 0, .15, s * 4.6); const d = new THREE.Mesh(lathe([[.75, 0], [.85, .35], [.6, .9], [.2, 1.3], [.05, 1.75], [0, 1.8]], 24), gm2); d.position.set(0, 6.15, s * 4.6); gate.add(d); for (let i = 0; i < 46; i++) { push(.4 + i * .125, s * 3.88, 0); push(.4 + i * .125, s * 5.32, 0); } for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; push(1.15 + r * 1.3 + Math.sin(a) * .45, s * 4.6 + Math.cos(a) * .45, 1 + r % 3); } }
    box(.7, 1.7, 8.2, cm, 0, 6.35, 0); const sg = canvas(2048, 340, (g, w, h) => { g.fillStyle = '#8f0a18'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffce63'; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#ffe9b8'; g.font = '700 178px "Tiro Devanagari Hindi","Noto Serif Devanagari",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('चैती दुर्गा पूजा, सरिसब', w / 2, h / 2 + 14); });
    const sm = new THREE.MeshStandardMaterial({ map: tex(sg, { wrap: false }), emissiveMap: tex(sg, { wrap: false }), emissive: '#fff', emissiveIntensity: .0, roughness: .6 }), b = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.23), sm); b.rotation.y = -Math.PI / 2; b.position.set(-.37, 6.35, 0); gate.add(b); gate.userData.sign = sm;
    for (let i = 0; i < 110; i++) { const t = i / 109; push(7.28, -4.1 + t * 8.2, 0); push(5.44, -4.1 + t * 8.2, 0); } for (let i = 0; i < 70; i++) { const a = i / 69 * Math.PI; push(3.4 + Math.sin(a) * 1.9, Math.cos(a) * 3.75, 1 + (i % 3)); }
    const cs = ['#ffd98a', '#ff4a3a', '#58d488', '#5a9bff'], im = inst(new THREE.SphereGeometry(.036, 8, 6), bulb, pts, gate, { color: (c, i) => c.set(cs[pts[i][6]]) }); im.receiveShadow = false;
    gate.add(garlands([{ r: .1, cols: ['#ff8a00', '#ffb400', '#fff3dc'], pts: Array.from({ length: 21 }, (_, i) => { const a = i / 20 * Math.PI; return [-.5, 3.1 + Math.sin(a) * 1.9, Math.cos(a) * 3.6]; }) }], 1.5));
  }
  // kept outside the gate: hiding a light makes every material recompile
  const lamp = new THREE.PointLight('#ffb46a', 0, 26, 1.6); lamp.position.set(0, 4.4, 5.4); root.add(lamp);

  /* ---------- dust from the wheels ---------- */
  const DN = lite ? 40 : 70, dg = new THREE.BufferGeometry(), dp = new Float32Array(DN * 3).fill(-99), da = new Float32Array(DN), ds = new Float32Array(DN), life = Float32Array.from({ length: DN }, () => rnd(0, 1)); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('a', new THREE.BufferAttribute(da, 1)); dg.setAttribute('s', new THREE.BufferAttribute(ds, 1));
  const dU = { map: { value: tex(softDot(), { wrap: false }) }, col: { value: new THREE.Color('#d9ae7c') }, k: { value: 1 } }, dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: dU, vertexShader: 'attribute float a,s; varying float v; uniform float k; void main(){ v=a; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=s*k/-p.z; }', fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying float v; void main(){ gl_FragColor=vec4(col, texture2D(map,gl_PointCoord).a*v);}' }), dustP = new THREE.Points(dg, dustM); dustP.frustumCulled = false; root.add(dustP);
  const src = [[-3.0, .9], [-3.0, -.9], [.7, .85], [.7, -.85]], seeds = Array.from({ length: DN }, (_, i) => [src[i % 4][0], src[i % 4][1], rnd(.6, 1.5), rnd(-.5, .5)]);

  return {
    root, gate, lamp, dU,
    setLeaf(k) { root.traverse((o) => { if (o.userData.full) o.count = Math.ceil(o.userData.full * k); }); for (const g of [...tg, ...thinTree]) g.setDrawRange(0, Math.ceil(g.index.count / 6 * (.4 + .6 * k)) * 6); },
    update(dist, speed, t, dt, night, vx) {
      sway.value = t; for (const [g, L, n] of layers) g.position.x = -((dist % L) + L) % L - L * (n === 4 ? 1.5 : 1.2);
      rt.offset.x = rn.offset.x = dist / ROAD % 1; ft.offset.x = dist / 4 % 1; bulb.color.setScalar(.8 + night * 2.3);
      gate.userData.sign.emissiveIntensity = night * .28;
      const go = Math.min(1, speed / 2.4);
      for (let i = 0; i < DN; i++) { life[i] += dt / (2.3 * seeds[i][2]); if (life[i] > 1) life[i] -= 1; const u = life[i], s = seeds[i]; dp[i * 3] = vx + s[0] - u * 3.4 * seeds[i][2] * go; dp[i * 3 + 1] = .1 + u * .75 * s[2]; dp[i * 3 + 2] = s[1] + s[3] * u * 1.6; da[i] = Math.sin(Math.PI * Math.min(1, u * 1.15)) * .15 * go * (1 - night * .72) * (u < .87 ? 1 : 0); ds[i] = .55 + u * 1.9; }
      for (const k of ['position', 'a', 's']) dg.attributes[k].needsUpdate = true; dU.col.value.set('#e0b382').lerp(new THREE.Color('#5a4038'), night);
    },
  };
}
