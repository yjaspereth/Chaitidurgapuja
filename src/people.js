import * as THREE from 'three';
import { canvas, tex, TAU } from './tex.js';
import { lathe, tube } from './murti.js';
import { TEMPO } from './dhol.js';

/* The villagers. Each one is a skinned body made from the parts in public/gaon.bin (tools/bake-people.mjs),
   with hands and feet placed by inverse kinematics so sticks land on drums and feet stay on the ground. */
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c), sst = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const JOINT = { m: { s: V(.175, 1.365, -.005), e: V(.275, 1.11, -.01), w: V(.365, .885, .02) }, w: { s: V(.152, 1.355, -.005), e: V(.245, 1.10, -.01), w: V(.33, .875, .02) } };
const LEG = { h: V(.088, .90, 0), k: V(.100, .50, .012), a: V(.104, .085, -.012) };
const B = { hip: 0, spine: 1, chest: 2, neck: 3, head: 4, arm: 5, fore: 6, hand: 7, thigh: 11, shin: 12, foot: 13 }; // left limbs; right limbs are +3

/* ---------- faces, painted flat and wrapped on the head ---------- */
const FACES = [
  { skin: '#9b6543', lip: '#874a3a', tash: 1, joy: 1, brow: '#120b08' }, { skin: '#b07850', lip: '#9a5544', tash: .55, joy: 1, brow: '#160d09' }, { skin: '#8a583a', lip: '#6b392c', tash: 1, white: 1, old: 1, brow: '#cfc8bd' }, { skin: '#7e4f34', lip: '#6b392e', tash: 1, joy: 1, brow: '#0d0806' },
  { skin: '#b27a54', lip: '#a82a31', fem: 1, joy: 1, brow: '#160d0a' }, { skin: '#9d6847', lip: '#8d2329', fem: 1, brow: '#120b08' }, { skin: '#9c6643', lip: '#8a4a3b', kid: 1, joy: 1, brow: '#150d09' },
];
const FW = 256, FH = 384, X0 = -.096, X1 = .096, Y0 = 1.40, Y1 = 1.688;
function faceAtlas() {
  return canvas(FW * 8, FH, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, FW * 8, FH);
    FACES.forEach((f, n) => {
      const X = (x) => (x - X0) / (X1 - X0) * FW, Y = (y) => (Y1 - y) / (Y1 - Y0) * FH, S = FW / (X1 - X0);
      g.save(); g.beginPath(); g.rect(n * FW, 0, FW, FH); g.clip(); g.translate(n * FW, 0); g.fillStyle = f.skin; g.fillRect(0, 0, FW, FH);
      const blob = (x, y, r, c, a, sy = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * S); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * S, 0, TAU); g.fill(); g.restore(); };
      const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w * S; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); };
      blob(0, 1.60, .05, '255,205,150', .16, .6); blob(0, 1.545, .014, '255,215,170', .22, 2.2); blob(0, 1.465, .02, '255,205,160', .12);
      for (const s of [-1, 1]) { blob(s * .031, 1.562, .023, '40,14,8', .42, .75); blob(s * .042, 1.527, .022, f.fem || f.kid ? '200,70,50' : '150,60,35', .22); blob(s * .054, 1.50, .024, '60,24,12', .14, 1.5); blob(s * .0095, 1.516, .009, '40,12,6', .5, .7); }
      if (!f.fem && !f.kid) { blob(0, 1.478, .042, f.white ? '225,220,212' : '25,18,16', f.white ? .55 : .26, .75); for (const s of [-1, 1]) blob(s * .045, 1.495, .024, f.white ? '225,220,212' : '25,18,16', f.white ? .4 : .2, 1.3); }
      for (const s of [-1, 1]) {
        const e = s * .0305, y = 1.5585; g.fillStyle = '#dccfc1'; g.beginPath(); g.moveTo(X(e - .0135), Y(y - .0012)); g.quadraticCurveTo(X(e), Y(y + .0084), X(e + .0135), Y(y + .0002)); g.quadraticCurveTo(X(e), Y(y - .0082), X(e - .0135), Y(y - .0012)); g.fill();
        g.save(); g.clip(); g.fillStyle = '#23110a'; g.beginPath(); g.arc(X(e), Y(y + .0008), .0062 * S, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(e - .0018), Y(y + .003), .0013 * S, 0, TAU); g.fill(); g.restore();
        line([[e - s * .0145, y - .001], [e, y + .0112, e + s * .0155, y + .001]], f.fem ? .0032 : .0021, '#0c0605'); if (f.fem) line([[e - s * .013, y - .002], [e, y - .0092, e + s * .0145, y]], .0014, '#1a0c08');
        line([[s * .013, 1.576], [s * .030, 1.588, s * .050, 1.5745]], f.fem ? .0036 : .0062, f.brow); if (f.old) { line([[s * .046, 1.556], [s * .052, 1.556, s * .058, 1.562]], .001, 'rgba(40,15,8,.6)'); line([[s * .020, 1.518], [s * .030, 1.506, s * .031, 1.492]], .0014, 'rgba(40,15,8,.55)'); }
      }
      const cy = f.joy ? 1.4995 : 1.4960, cx = f.joy ? .0255 : .0220; g.fillStyle = f.lip; g.beginPath(); g.moveTo(X(-cx), Y(cy)); g.quadraticCurveTo(X(-.007), Y(1.5050), X(0), Y(1.5015)); g.quadraticCurveTo(X(.007), Y(1.5050), X(cx), Y(cy)); g.quadraticCurveTo(X(0), Y(f.joy ? 1.4705 : 1.4765), X(-cx), Y(cy)); g.fill();
      if (f.joy) { g.fillStyle = '#ece4d8'; g.beginPath(); g.moveTo(X(-.0195), Y(1.4985)); g.quadraticCurveTo(X(0), Y(1.4955), X(.0195), Y(1.4985)); g.quadraticCurveTo(X(0), Y(1.4805), X(-.0195), Y(1.4985)); g.fill(); for (const s of [-1, 1]) line([[s * .021, 1.516], [s * .033, 1.508, s * .0315, 1.495]], .0013, 'rgba(50,18,10,.42)'); } else line([[-.021, 1.496], [0, 1.4925, .021, 1.496]], .0013, 'rgba(30,8,6,.85)');
      if (f.tash) { g.fillStyle = f.white ? '#ddd6ca' : '#100a08'; g.globalAlpha = f.tash; g.beginPath(); g.moveTo(X(0), Y(1.5145)); g.quadraticCurveTo(X(.018), Y(1.5125), X(.030), Y(1.4955)); g.quadraticCurveTo(X(.012), Y(1.5010), X(0), Y(1.5035)); g.quadraticCurveTo(X(-.012), Y(1.5010), X(-.030), Y(1.4955)); g.quadraticCurveTo(X(-.018), Y(1.5125), X(0), Y(1.5145)); g.fill(); g.globalAlpha = 1; }
      if (f.old) for (const y of [1.607, 1.618]) line([[-.034, y], [0, y + .005, .034, y]], .0011, 'rgba(40,15,8,.42)');
      if (f.fem) { g.fillStyle = '#c40f1c'; g.beginPath(); g.arc(X(0), Y(1.583), .0052 * S, 0, TAU); g.fill(); line([[0, 1.622], [0, 1.64, 0, 1.68]], .0055, '#c81a12'); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(X(-.0165), Y(1.523), .0022 * S, 0, TAU); g.fill(); }
      else if (n !== 1) { line([[0, 1.584], [0, 1.592, 0, 1.604]], .0048, '#d23312'); }
      g.restore();
    });
  });
}

/* ---------- which joint moves which point ---------- */
function weigh(kind, part, x, y, z, out) {
  const s = x < 0 ? -1 : 1, off = x < 0 ? 3 : 0, ax = Math.abs(x), J = JOINT[kind]; let n = 0; const put = (b, w) => { if (w > .001) out[n++] = [b, w]; };
  if (part.endsWith('Head')) { const h = sst(y, 1.41, 1.475), c = 1 - sst(y, 1.36, 1.42); put(B.head, h * (1 - c)); put(B.neck, (1 - h) * (1 - c)); put(B.chest, c); return n; }
  if (part.endsWith('Hair') || part === 'turban') { const h = sst(y, 1.36, 1.47); put(B.head, h); put(B.chest, 1 - h); return n; }
  if (part === 'veil' || part === 'scarf') { const h = part === 'veil' ? sst(y, 1.36, 1.50) : 0, q = sst(y, 1.0, 1.2); put(B.head, h); put(B.chest, (1 - h) * q); put(B.spine, (1 - h) * (1 - q)); return n; }
  if (part === 'feet') { const k = sst(y, .05, .13); put(B.foot + off, 1 - k); put(B.shin + off, k); return n; }
  const limb = part.endsWith('Arms') || part.endsWith('Open'); let arm = 0; const ux = J.e.x - J.s.x, uy = J.e.y - J.s.y, L = Math.hypot(ux, uy), along = ((ax - J.s.x) * ux + (y - J.s.y) * uy) / L;
  if (limb || part === 'blouse') arm = sst(along, -.05, .03);
  else if (part === 'kurta' || part === 'shirt') { const axis = y > J.e.y ? J.s.x + (J.s.y - y) / (J.s.y - J.e.y) * ux : J.e.x + (J.e.y - y) / (J.e.y - J.w.y) * (J.w.x - J.e.x); const low = 1 - sst(y, 1.14, 1.30); arm = Math.min(sst(ax - axis + .040 + .036 * low, -.012, .03 - .02 * low), sst(along, -.055, .05)); }
  if (arm > 0) { const nx = .37, ny = -.92, e = (ax - J.e.x) * nx + (y - J.e.y) * ny, w = (ax - J.w.x) * nx + (y - J.w.y) * ny, f = sst(e, -.045, .045), h = limb ? sst(w, -.018, .018) : 0; put(B.arm + off, arm * (1 - f)); put(B.fore + off, arm * f * (1 - h)); put(B.hand + off, arm * f * h); }
  const r = 1 - arm; if (r < .001) return n;
  if (y > .98) { const c = sst(y, 1.08, 1.26), p = sst(y, .96, 1.10); put(B.chest, r * c); put(B.spine, r * (1 - c) * p); put(B.hip, r * (1 - c) * (1 - p)); return n; }
  const wrap = part === 'sari' ? .55 : part === 'kurta' || part === 'shirt' ? .6 : 1, t = (1 - sst(y, .72, .94)) * wrap, k = 1 - sst(y, .42, .58), l = sst(x, -.05, .05);
  put(B.hip, r * (1 - t)); if (t > 0) { const near = x < 0 ? 1 - l : l; put(B.thigh + off, r * t * near * (1 - k)); put(B.shin + off, r * t * near * k); if (n < 4) put(B.thigh + 3 - off, r * t * (1 - near)); } return n;
}

/* ---------- instruments and offerings: one mesh each, coloured by vertex ---------- */
const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { typeof f === 'function' ? q.set(f(p.getX(i), p.getY(i), p.getZ(i))) : q.set(f); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const join = (list) => { let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, i = 0; for (const g of list) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); K.set(g.attributes.color.array, v * 3); const n = g.attributes.position.count; if (g.index) for (const q of g.index.array) I[i++] = q + v; else for (let q = 0; q < n; q++) I[i++] = q + v; v += n; }
  // where a turned shape folds back on itself the normal comes out as nothing, which would shade as a white-hot spot
  for (let e = 0; e < N.length; e += 3) if (!(Math.hypot(N[e], N[e + 1], N[e + 2]) > .5)) { N[e] = N[e + 2] = 0; N[e + 1] = 1; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(K, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; };
const strap = (y, z, w) => paint(tube([[-w, y, z], [-.16, 1.22, .165], [-.085, 1.41, .085], [0, 1.445, -.085], [.085, 1.41, .085], [.16, 1.22, .165], [w, y, z]], .013, 40, 6), '#c4161f');
const PROPS = {
  dhol() { // two-headed drum slung across the waist
    const R = [], b = lathe([[.128, -.29], [.150, -.24], [.172, -.10], [.176, 0], [.172, .10], [.150, .24], [.128, .29]], 30); R.push(paint(b, (x, y) => (Math.abs(y) < .035 ? '#e0a526' : '#8a3a1a')));
    for (const s of [-1, 1]) { R.push(paint(new THREE.CylinderGeometry(.127, .127, .012, 30).translate(0, s * .290, 0), (x, y, z) => (Math.hypot(x, z) < .06 ? '#2a1a12' : '#eadcbf'))); R.push(paint(new THREE.TorusGeometry(.132, .013, 8, 30).rotateX(Math.PI / 2).translate(0, s * .278, 0), '#d8b03a')); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = a + TAU / 48; R.push(paint(tube([[Math.cos(a) * .137, -.27, Math.sin(a) * .137], [Math.cos((a + c) / 2) * .181, 0, Math.sin((a + c) / 2) * .181], [Math.cos(c) * .137, .27, Math.sin(c) * .137]], .0036, 8, 4), '#f3e7cd')); }
    const g = join(R); g.rotateZ(Math.PI / 2 + .10); g.translate(0, .985, .315); return join([g, strap(1.05, .30, .23)]);
  },
  nagara() { // shallow kettledrum on the belly
    const b = lathe([[.02, -.13], [.10, -.115], [.17, -.05], [.195, .03], [.198, .045]], 32), R = [paint(b, (x, y) => (y > .015 ? '#c4161f' : '#b9772b')), paint(new THREE.CylinderGeometry(.192, .192, .01, 32).translate(0, .045, 0), (x, y, z) => (Math.hypot(x, z) < .07 ? '#cdb58c' : '#efe2c6')), paint(new THREE.TorusGeometry(.197, .012, 8, 32).rotateX(Math.PI / 2).translate(0, .04, 0), '#e2b23c')];
    const g = join(R); g.rotateX(.28); g.translate(0, .985, .335); return join([g, strap(1.03, .26, .18)]);
  },
  pipahi() { // the village shehnai
    const g = join([paint(lathe([[.006, 0], [.009, .03], [.013, .06], [.017, .30], [.024, .36], [.058, .44], [.066, .455], [.058, .44], [.020, .36]], 18), (x, y) => (y > .33 ? '#e5b43e' : y < .04 ? '#f0e2c2' : '#3b1c10')), ...[.10, .15, .20, .25].map((y) => paint(new THREE.TorusGeometry(.0165, .003, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0), '#e5b43e'))]); g.rotateX(2.12); g.translate(0, 1.495, .098); return g;
  },
  stick() { return join([paint(new THREE.CylinderGeometry(.006, .009, .30, 8).translate(0, .10, 0), '#caa269'), paint(new THREE.SphereGeometry(.014, 10, 8).translate(0, .25, 0), '#caa269')]).rotateX(Math.PI / 2); },
  jhaal() { return join([paint(lathe([[.012, .022], [.03, .020], [.045, .004], [.095, 0], [.096, .003], [.046, .009], [.03, .026], [0, .030]], 28), '#f0bf45'), paint(new THREE.SphereGeometry(.014, 8, 6).translate(0, .04, 0), '#c4161f')]).rotateZ(-Math.PI / 2); },
  thali() { const R = [paint(lathe([[0, 0], [.13, 0], [.155, .022], [.160, .024], [.156, .018], [.132, -.006], [0, -.006]], 32), '#e9b23d'), paint(lathe([[0, .004], [.022, .006], [.034, .026], [.030, .026], [.02, .012], [0, .012]], 16).translate(0, 0, .02), '#a8552a')]; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .06 + (i % 5) * .013; R.push(paint(new THREE.IcosahedronGeometry(.017, 1).translate(Math.cos(a) * r, .012, Math.sin(a) * r), ['#ff8a00', '#d5122a', '#ffb400', '#ffe9d0'][i % 4])); } return join(R); },
  tokri() { const R = [paint(lathe([[0, -.05], [.09, -.05], [.135, .035], [.143, .04], [.13, .035], [.085, -.03], [0, -.03]], 24), (x, y, z) => ((Math.round(Math.atan2(z, x) * 9) + Math.round(y * 90)) & 1 ? '#c69a55' : '#a67a3b'))]; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * .115; R.push(paint(new THREE.IcosahedronGeometry(.021, 1).translate(Math.cos(a) * r, .034 + (1 - r / .12) * .032, Math.sin(a) * r), ['#ff8a00', '#ffb400', '#d5122a', '#ff8a00', '#ffe9d0'][i % 5])); } return join(R); },
};

/* ---------- cloth patterns drawn in the cloth's own space, so they move with it ---------- */
const cloth = (s) => {
  s.vertexShader = 'attribute float pat; attribute vec3 ink; varying float vPat; varying vec3 vRest, vInk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPat = pat; vInk = ink; vRest = position;');
  s.fragmentShader = 'varying float vPat; varying vec3 vRest, vInk;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float k = 0.; float a = atan(vRest.x, vRest.z) * .19; vec2 w = fwidth(vRest.xy) + .0006;
      if (vPat > 3.5) { float full = step(4.5, vPat), on = step(.0, vRest.z) * step(mix(1.20, .82, full), vRest.y) * step(vRest.y, 1.425), b = vRest.y / .062; float seam = 1. - smoothstep(.0012, .0012 + w.x, abs(abs(vRest.x) - .015)); seam = max(seam, (1. - full) * step(abs(vRest.x), .015) * step(vRest.y, 1.206)); diffuseColor.rgb *= 1. - .38 * seam * on; k = on * (1. - smoothstep(.0048, .0048 + w.x, length(vec2(vRest.x, (fract(b) - .5) * .062)))); }
      else if (vPat > 2.5) { vec2 c = abs(fract(vRest.xy / .036) - .5) * .036; k = max(1. - smoothstep(.0035, .0035 + w.x, c.x), 1. - smoothstep(.0035, .0035 + w.y, c.y)) * .85; }
      else if (vPat > 1.5) { float y = vRest.y, t = y - 1.14 - (vRest.x + .15) * 1.3; bool top = y > .96 && vRest.z > .0;
        vec2 q = vec2(a, y) / .040; q.x += .5 * mod(floor(q.y), 2.); q = fract(q) - .5; k = (1. - smoothstep(.10, .10 + w.x * 22., length(q))) * step(.16, y) * step(1.75, vPat) * (top ? step(t, -.03) : 1.);
        k = max(k, step(y, .095) * (1. - .6 * step(.5, fract(a / .024)) * step(.035, y) * step(y, .075))); k = max(k, step(.108, y) * step(y, .118));
        if (top) k = max(k, max(1. - smoothstep(.013, .013 + w.y, abs(t + .010)), 1. - smoothstep(.003, .003 + w.y, abs(t + .034)))); }
      else if (vPat > .2) { vec2 q = vec2(vRest.x + vRest.z * .9, vRest.y + vRest.z * .45) / .040; q.x += .5 * mod(floor(q.y), 2.); q = fract(q) - .5; float e = length((vRest - vec3(0., 1.522, .115)) / vec3(.069, .108, .118));
        k = (1. - smoothstep(.10, .10 + w.x * 22., length(q))) * step(.5, vPat) * step(1.42, e); k = max(k, step(e, 1.24)); k = max(k, step(1.32, e) * step(e, 1.36)); }
      diffuseColor.rgb = mix(diffuseColor.rgb, vInk, k); }`);
};

const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
/* rest: awaited after each person, so that building them never holds up the page */
export async function buildPeople(P, list, rest = () => {}) {
  const root = new THREE.Group(), map = tex(faceAtlas(), { wrap: false }); map.anisotropy = 4;
  const bodyM = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .82 }), propM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .18, side: THREE.DoubleSide }), flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.2) });
  bodyM.onBeforeCompile = cloth; const made = {}, prop = (k) => (made[k] ||= PROPS[k]()), flameG = new THREE.SphereGeometry(.011, 8, 8).scale(1, 2.1, 1), people = [];
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, opacity: .62, alphaMap: tex(canvas(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(.45, '#8a8a8a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), { wrap: false, srgb: false }) }), list.length); shade.frustumCulled = false; root.add(shade);

  for (const [at, d] of list.entries()) {
    const kind = d.fem ? 'w' : 'm', J = JOINT[kind], F = FACES[d.face], skinC = C(F.skin), hairC = C(d.hair || (F.white ? '#d8d2c6' : '#0c0807')), ink = C(d.ink || '#fff');
    const parts = [[kind + 'Head', '#fff', 0], [kind + 'Hair', hairC, 0], ...(d.role === 'dhol' ? ['Open', 'Arms'] : [['nagara', 'pipahi', 'jhaal'].includes(d.role) ? 'Arms' : 'Open']).map((k) => [kind + k, skinC, 0]), ['feet', skinC, 0], ...d.wear.map(([k, c, p]) => [k, C(c), p ?? { kurta: 4, shirt: 5 }[k] ?? 0])], has = (k) => d.wear.some((w) => w[0] === k), blouse = has('blouse') && C(d.wear.find((w) => w[0] === 'blouse')[1]);
    // what lies under other cloth is left out, so it can never show through
    const under = (k, x, y) => { const s = Math.abs(x), e = (y - J.w.y) * .92 - (s - J.w.x) * .37; if (k.endsWith('Arms') || k.endsWith('Open')) return (d.role === 'dhol' && (x > 0) !== k.endsWith('Open')) || (has('kurta') ? e > .055 : has('shirt') ? y > 1.215 : y > 1.20); if (k === 'dhoti' || k === 'pants') return has('kurta') ? y > .69 : y > .885; if (k === 'feet') return d.fem ? y > .16 : has('pants') ? y > .15 : y > .40; if (k.endsWith('Hair')) return (has('turban') && y > 1.665) || (has('veil') && y > 1.66); return false; };
    const tuck = (k, y) => ((k === 'dhoti' || k === 'pants') ? 1 - (has('kurta') ? .20 * sst(y, .53, .65) : .09 * sst(y, .74, .84)) : k.endsWith('Hair') && has('veil') ? .965 : 1);
    let nv = 0; for (const [k] of parts) nv += P[k].attributes.position.count;
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), pat = new Float32Array(nv), inks = new Float32Array(nv * 3), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), I = [], o = []; let v = 0; const q = new THREE.Color(), base = new THREE.Color();
    for (const [k, c, p] of parts) {
      const g = P[k], a = g.attributes.position.array, n = g.attributes.position.count; pos.set(a, v * 3); nor.set(g.attributes.normal.array, v * 3); base.set(c);
      { const t = g.index.array, cut = new Uint8Array(n); for (let e = 0; e < n; e++) cut[e] = under(k, a[e * 3], a[e * 3 + 1]); for (let e = 0; e < t.length; e += 3) if (!(cut[t[e]] && cut[t[e + 1]] && cut[t[e + 2]])) I.push(t[e] + v, t[e + 1] + v, t[e + 2] + v); }
      for (let e = 0; e < n; e++) {
        const x = a[e * 3], y = a[e * 3 + 1], z = a[e * 3 + 2], u = v + e; q.copy(base); let pa = p; const tk = tuck(k, y); if (tk !== 1) { pos[u * 3] *= tk; pos[u * 3 + 2] *= tk; }
        if (k === 'sari' && blouse && y > .97 && z > -.01 && y - 1.14 - (x + .15) * 1.3 > -.012) q.copy(blouse);
        if (k.endsWith('Head')) { const f = z < -.012 ? (x < 0 ? .03 : .97) : clamp((x - X0) / (X1 - X0), .03, .97); uv[u * 2] = (d.face + f) / 8; uv[u * 2 + 1] = clamp((y - Y0) / (Y1 - Y0), .01, .99); } else { uv[u * 2] = 7.5 / 8; uv[u * 2 + 1] = .5; }
        if (k === 'wArms' || k === 'wOpen') { const t = Math.hypot(Math.abs(x) - J.w.x, y - J.w.y); if (y > J.w.y + .004 && t > .012 && t < .075) q.set(Math.round(t * 95) % 3 ? '#c4101f' : '#f1b93a'); } // bangles
        if (k === 'feet' && y < .018) q.set('#1c120d'); if (d.fem && k === 'feet' && y < .032 && y >= .018) q.set('#a31520'); // alta
        if (k === 'kurta' && Math.abs(x) < .02 && z > .1 && y > 1.19) q.lerp(ink, .22);
        col.set([q.r, q.g, q.b], u * 3); pat[u] = pa; inks.set([ink.r, ink.g, ink.b], u * 3); o.length = 0; const m = weigh(kind, k, x, y, z, o); let s = 0; for (let j = 0; j < Math.min(4, m); j++) s += o[j][1]; for (let j = 0; j < Math.min(4, m); j++) { si[u * 4 + j] = o[j][0]; sw[u * 4 + j] = o[j][1] / s; }
      }
      v += n;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('pat', new THREE.BufferAttribute(pat, 1)); g.setAttribute('ink', new THREE.BufferAttribute(inks, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
    // joints
    const joints = [V(0, .92, 0), V(0, 1.05, 0), V(0, 1.22, 0), V(0, 1.41, -.012), V(0, 1.475, -.005)], par = [-1, 0, 1, 2, 3], mir = (p, s) => V(p.x * s, p.y, p.z);
    for (const s of [1, -1]) { joints.push(mir(J.s, s), mir(J.e, s), mir(J.w, s)); const b = joints.length - 3; par.push(2, b, b + 1); } for (const s of [1, -1]) { joints.push(mir(LEG.h, s), mir(LEG.k, s), mir(LEG.a, s)); const b = joints.length - 3; par.push(0, b, b + 1); }
    const bones = joints.map((p, n) => { const b = new THREE.Bone(); b.position.copy(p); if (par[n] >= 0) b.position.sub(joints[par[n]]); return b; }); bones.forEach((b, n) => par[n] >= 0 && bones[par[n]].add(b));
    const mesh = new THREE.SkinnedMesh(g, bodyM), man = new THREE.Group(); mesh.add(bones[0]); man.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled = false;
    man.position.set(d.at[0], 0, d.at[1]); man.rotation.y = d.turn; man.scale.setScalar(d.size || (d.fem ? .94 : 1)); if (d.kid) bones[B.head].scale.setScalar(1.28); root.add(man);
    const hang = (k, b, p = [0, 0, 0]) => { const m = new THREE.Mesh(prop(k), propM); m.position.set(...p); m.frustumCulled = false; bones[b].add(m); return m; }, body = [-joints[2].x, -joints[2].y, -joints[2].z], pr = {};
    if (['dhol', 'nagara', 'pipahi'].includes(d.role)) hang(d.role, B.chest, body);
    if (d.role === 'dhol') pr.r = hang('stick', B.hand + 3, [.005, -.075, .02]); if (d.role === 'nagara') { pr.l = hang('stick', B.hand, [-.005, -.075, .02]); pr.r = hang('stick', B.hand + 3, [.005, -.075, .02]); }
    if (d.role === 'jhaal') { hang('jhaal', B.hand, [-.035, -.07, .02]).scale.x = -1; hang('jhaal', B.hand + 3, [.035, -.07, .02]); }
    if (d.role === 'thali' || d.role === 'throw') { const m = new THREE.Mesh(prop(d.role === 'thali' ? 'thali' : 'tokri'), propM); m.frustumCulled = false; bones[B.chest].add(m); pr.tray = m; if (d.role === 'thali') { const f = new THREE.Mesh(flameG, flameM); f.position.set(0, .048, .02); f.frustumCulled = false; m.add(f); pr.flame = f; } }
    people.push({ d, J, bones, man, pr, ph: d.ph ?? at * .37, at }); await rest();
  }

  /* two-bone reach: root joint a, rest directions u1/u2, target t, elbow or knee pushed towards pole */
  const D = V(), E = V(), T = V(), pole = V(), u1 = V(), u2 = V();
  function reach(A, a, e, w, t, pl, ba, bf, inv) {
    const l1 = a.distanceTo(e), l2 = e.distanceTo(w); D.copy(t).sub(A); const L = clamp(D.length(), Math.abs(l1 - l2) + .01, l1 + l2 - .002); D.normalize(); const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = Math.sqrt(Math.max(0, 1 - c * c));
    pole.copy(pl).addScaledVector(D, -pl.dot(D)).normalize(); E.copy(D).multiplyScalar(c * l1).addScaledVector(pole, s * l1); T.copy(D).multiplyScalar(L).sub(E).normalize(); E.normalize(); u1.copy(e).sub(a).normalize(); u2.copy(w).sub(e).normalize();
    Q1.setFromUnitVectors(u1, E); Q2.setFromUnitVectors(u2, T); bf.quaternion.copy(Q1).invert().multiply(Q2); ba.quaternion.copy(Q1); if (inv) ba.quaternion.premultiply(inv); return Q2;
  }
  // turns a hand: f is where the fingers point, n where the palm faces, given for the left hand and mirrored for the right
  const bX = V(), bY = V(), bZ = V(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), basis = (m, f, n) => { bY.copy(f).normalize(); bX.copy(n).addScaledVector(bY, -n.dot(bY)).normalize(); bZ.crossVectors(bX, bY); return m.makeBasis(bX, bY, bZ); }, fv = V(), nv3 = V();
  const hold = (bone, q, s, f, n) => { basis(M1, fv.set(.36 * s, -.92, .15), nv3.set(-s, 0, 0)); basis(M2, fv.set(f[0] * s, f[1], f[2]), nv3.set(n[0] * s, n[1], n[2])); M2.multiply(M1.transpose()); bone.quaternion.copy(q).invert().multiply(Q1.setFromRotationMatrix(M2)); };
  // turns a stick so its tip meets the aim; q is the forearm, h the wrist, both seen from the chest
  const aimL = V(), aimR = V(), ZZ = V(0, 0, 1), point = (m, h, q, hand, aim) => { Q1.copy(q).multiply(hand.quaternion); A.copy(m.position).applyQuaternion(Q1).add(h); A.subVectors(aim, A).normalize(); Q2.setFromUnitVectors(ZZ, A); m.quaternion.copy(Q1.invert()).multiply(Q2); };
  const hl = V(), hr = V(), pL = V(), pR = V(), f = V(), A = V(), inv = new THREE.Quaternion(), pk = V(0, .1, 1), o = new THREE.Object3D(), hit = (x) => Math.abs(Math.sin(x)) ** .65;
  function update(time) {
    const beat = time * Math.PI * 2 * TEMPO; // the sound in dhol.js keeps the same time
    for (const p of people) {
      const { d, bones: b, J, ph, pr } = p, w = beat + ph * .35, go = d.dance ?? .5, drum = d.role === 'dhol' || d.role === 'nagara', sw = Math.sin(w * .5 + ph), up = hit(w * .5 + ph * .2);
      b[0].position.set(sw * .035 * go, .92 - .035 * go * (1 - up) - .012, 0); b[0].rotation.set(0, sw * .16 * go, -sw * .05 * go); b[1].rotation.set(drum ? -.06 : .02, -sw * .10 * go, sw * .05 * go); b[2].rotation.set((drum ? -.05 : 0) + Math.sin(w) * .02 * go, Math.sin(w * .5 + ph + .6) * .10 * go, sw * .04 * go);
      b[3].rotation.set(0, 0, -sw * .05 * go); b[4].rotation.set((d.nod ?? 0) + Math.sin(w + .5) * .05 * go, (d.look ?? 0) + Math.sin(time * .5 + ph * 3) * .12, sw * .07 * go);
      pL.set(1, -.55, -.45); pR.set(-1, -.55, -.45); let tl = null, tr = null; const C2 = 1.22; // targets are measured from the chest joint
      if (d.role === 'dhol') { const a = hit(w), c = hit(w + 1.57); hl.set(.352 + .085 * a, 1.075 - C2 + .02 * a, .29); hr.set(-.475 - .05 * c, 1.115 - C2 + .10 * c, .26); aimR.set(-.31 - .11 * c, .985 - C2 + .13 * c, .33); }
      else if (d.role === 'nagara') { const a = hit(w), c = hit(w + 1.57); hl.set(.205, 1.175 - C2 + .10 * a, .145); hr.set(-.205, 1.175 - C2 + .10 * c, .145); aimL.set(.06, 1.045 - C2 + .20 * a, .345); aimR.set(-.06, 1.045 - C2 + .20 * c, .345); }
      else if (d.role === 'pipahi') { const k = Math.sin(w * 2) * .006; hl.set(.050, 1.43 - C2 + k, .215); hr.set(-.050, 1.365 - C2 - k, .315); pL.set(1, -.5, 0); pR.set(-1, -.5, 0); }
      else if (d.role === 'jhaal' || d.role === 'clap') { const a = hit(w * (d.role === 'clap' ? 1 : 1)), y = d.role === 'clap' ? 1.27 : 1.23; const g = d.role === 'clap' ? .017 : .05; hl.set(g + .11 * a, y - C2 + .03 * a, .30); hr.set(-g - .11 * a, y - C2 + .03 * a, .30); }
      else if (d.role === 'raise') { hl.set(.27 + sw * .05, 1.72 - C2 + up * .10, .12); hr.set(-.27 + sw * .05, 1.72 - C2 + (1 - up) * .10, .12); pL.set(1, 0, .1); pR.set(-1, 0, .1); }
      else if (d.role === 'pranam') { hl.set(.017, 1.205 - C2, .235); hr.set(-.017, 1.205 - C2, .235); }
      else if (d.role === 'thali') { const a = time * 1.7 + ph, x = Math.cos(a) * .06, y = 1.20 - C2 + Math.sin(a) * .055; pr.tray.position.set(x, y, .37); hl.set(x + .175, y - .028, .285); hr.set(x - .175, y - .028, .285); pr.flame.scale.setScalar(.85 + .25 * Math.sin(time * 17 + ph * 9)); }
      else if (d.role === 'throw') { const t = (time * RATE + ph) % 1, a = sst(t, .10, .34) * (1 - sst(t, .50, .86)); pr.tray.position.set(.15, 1.07 - C2, .27); hl.set(.265, 1.005 - C2, .215); hr.set(-.02 - .30 * a, 1.13 - C2 + .66 * a, .27 + .20 * Math.sin(a * Math.PI) + .10 * a); pR.set(-1, -.3, .1); }
      const ql = reach(A.set(J.s.x, J.s.y - C2, J.s.z), J.s, J.e, J.w, hl, pL, b[5], b[6]).clone();
      const mr = (v) => V(-v.x, v.y, v.z), qr = reach(A.set(-J.s.x, J.s.y - C2, J.s.z), (p.ms ||= mr(J.s)), (p.me ||= mr(J.e)), (p.mw ||= mr(J.w)), hr, pR, b[8], b[9]).clone();
      // hands: palms together, on the tray, or along the forearm
      const L = b[7], R = b[10], both = (f, n) => { hold(L, ql, 1, f, n); hold(R, qr, -1, f, n); };
      if (d.role === 'pranam') both([0, .96, .28], [-1, 0, 0]); else if (d.role === 'clap') both([-.05, .85, .5], [-1, 0, 0]); else if (d.role === 'jhaal') both([0, .5, .85], [-1, 0, 0]);
      else if (d.role === 'raise') both([.2 + sw * .15, 1, .1], [-.35, 0, 1]); else if (d.role === 'thali') both([-.75, -.1, .65], [0, 1, 0]); else if (d.role === 'nagara') both([-.5, -.35, .8], [-.3, -1, 0]);
      else if (d.role === 'dhol') { hold(L, ql, 1, [-.1, -.45, .85], [-1, 0, 0]); hold(R, qr, -1, [-.5, -.5, .7], [-.7, 0, -.5]); } else if (d.role === 'throw') { hold(L, ql, 1, [-.8, -.1, .5], [0, 1, 0]); R.quaternion.identity(); } else { L.quaternion.identity(); R.quaternion.identity(); }
      if (pr.r) point(pr.r, hr, qr, R, aimR); if (pr.l) point(pr.l, hl, ql, L, aimL);
      // feet stay planted; each lifts in turn when dancing
      inv.copy(b[0].quaternion).invert(); for (const s of [1, -1]) { const k = s > 0 ? 11 : 14, lift = Math.max(0, s * Math.sin(w * .5 + ph)) * .11 * Math.max(0, go - .35), fx = d.fem ? .085 : .115; f.set(s * fx, .085 + lift, -.012 + lift * .5).sub(b[0].position).applyQuaternion(inv); A.set(LEG.h.x * s, LEG.h.y - .92, 0); pk.set(s * .12, 0, 1); const g = s > 0 ? [LEG.h, LEG.k, LEG.a] : (p.lm ||= [mr(LEG.h), mr(LEG.k), mr(LEG.a)]); reach(A, ...g, f, pk, b[k], b[k + 1]); b[k + 2].quaternion.copy(Q2).premultiply(b[0].quaternion).invert(); }
      o.position.set(d.at[0], .012, d.at[1]); o.scale.setScalar((d.fem ? 1.0 : .95) * (d.size || 1)); o.updateMatrix(); shade.setMatrixAt(p.at, o.matrix);
    }
    shade.instanceMatrix.needsUpdate = true;
  }
  return { root, update };
}

/* ---------- flowers: thrown from the baskets, dropped from the gate and raining over the procession ---------- */
const RATE = .42; // throws a second
export function buildFlowers(list, n) {
  const R = Math.random, C3 = ['#ff8a00', '#ffb400', '#e0182f', '#ff6a1a', '#ffe3c4', '#f0457a'], g = new THREE.CircleGeometry(.048, 7).scale(1, .62, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getX(i) ** 2 * 7); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75, emissive: '#5a2408', emissiveIntensity: .5 }), n), o = new THREE.Object3D(), c = new THREE.Color(), who = list.filter((d) => d.role === 'throw'), T = 1 / RATE; m.frustumCulled = false;
  const seeds = Array.from({ length: n }, (_, i) => { m.setColorAt(i, c.set(C3[i % C3.length])); const kind = i % 10 < 5 ? 0 : i % 10 < 6 ? 1 : i % 10 < 9 ? 2 : 3, s = { kind, spin: R() * 9, size: .75 + R() * .6 };
    if (kind === 0) { const d = who[(i / 2 | 0) % who.length], k = d.size || .94, sn = Math.sin(d.turn), cs = Math.cos(d.turn), lx = -.30 * k, lz = .45 * k; Object.assign(s, { x: d.at[0] + lx * cs + lz * sn, y: 1.86 * k, z: d.at[1] - lx * sn + lz * cs, off: R() * .12 * T, turn: i % 4 < 2 ? 0 : T, ph: (d.ph ?? list.indexOf(d) * .37) * T }); const tx = -5.6 - R() * 2.6 - s.x, tz = (R() - .5) * 2.2 - s.z, v = 1.0 + R() * .75; Object.assign(s, { vx: tx * v, vz: tz * v, vy: 2.6 + R() * 2.6, life: 2 * T }); }
    else if (kind === 1) Object.assign(s, { x: -.6 - R() * .8, y: 5.6 + R() * .5, z: (R() - .5) * 7.4, vx: -.5 - R(), vz: 0, vy: 0, life: 7, off: R() * 7 }); else if (kind === 2) Object.assign(s, { x: -9.5 + R() * 8, y: 5.4 + R() * 1.8, z: (R() - .5) * 5, vx: -.3 - R() * .6, vz: (R() - .5) * .8, vy: 0, life: 7.5, off: R() * 7.5 }); else Object.assign(s, { x: -9 + R() * 9.5, z: -3.2 + R() * 7, y: 0, life: 1, off: 0 }); return s; });
  const D = 1.6, G = .82; // drag and falling speed of a petal
  return { mesh: m, update(time) {
    for (let i = 0; i < n; i++) {
      const s = seeds[i]; if (s.kind === 3) { if (s.done) continue; s.done = 1; o.position.set(s.x, .022, s.z); o.rotation.set(-Math.PI / 2, 0, s.spin); o.scale.setScalar(s.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; }
      const t = s.kind ? (time + s.off) % s.life : (((time + s.ph - .34 * T - s.off - s.turn) % s.life) + s.life) % s.life, e = (1 - Math.exp(-D * t)) / D, y = s.y + (s.vy + G) * e - G * t, air = y > .024 ? 1 : 0;
      o.position.set(s.x + s.vx * e + air * Math.sin(t * 2.1 + s.spin) * .10, Math.max(.022, y), s.z + s.vz * e + air * Math.cos(t * 1.7 + s.spin) * .10); air ? o.rotation.set(t * 3.1 + s.spin, t * 2.3 + s.spin, s.spin) : o.rotation.set(-Math.PI / 2, 0, s.spin); o.scale.setScalar(s.size * Math.min(1, t * 9) * Math.min(1, (s.life - t) * 3)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  } };
}

/* who stands where: x, z from the gate (the procession comes from -x), and which way they turn. extra: left out on phones */
const face = (a) => -Math.PI / 2 + a; // 0 = looking straight at Maiya, + = turned towards the viewer
const W = (sari, blouse, veil, p = 2) /* p 1.6: plain with a border, 2: printed */ => [['sari', sari, p], ['blouse', blouse, 0], ...(veil ? [['veil', sari, p > 1.75 ? 1 : .3]] : [])];
export const CROWD = [
  // the band, in the road ahead of the tractor
  { at: [-3.9, 1.1], turn: face(0.62), role: 'dhol', face: 0, dance: 1, wear: [['kurta', '#f0e6d2'], ['dhoti', '#f3ecdd'], ['turban', '#d8232a'], ['scarf', '#d8232a', 3]], ink: '#fff2d8', ph: 0 },
  { at: [-3.05, 2.45], turn: face(0.5), role: 'dhol', face: 3, dance: .95, wear: [['kurta', '#f1a51e'], ['dhoti', '#f3ecdd'], ['turban', '#c81e5a']], ink: '#7a1018', ph: .1 },
  { at: [-2.65, 1.35], turn: face(0.6), role: 'nagara', face: 1, dance: .85, wear: [['shirt', '#2e6fa3'], ['pants', '#3a3630'], ['scarf', '#f1e7d0', 3]], ink: '#c4161f', ph: .2 },
  { at: [-1.85, 2.65], turn: face(0.5), role: 'pipahi', face: 2, dance: .45, wear: [['kurta', '#f4eee0'], ['dhoti', '#f6f0e2'], ['turban', '#f0e6cf']], ink: '#c9b48a' },
  { extra: 1, at: [-3.75, -.35], turn: face(0.7), role: 'jhaal', face: 0, dance: .8, wear: [['kurta', '#d9561d'], ['dhoti', '#efe5cf'], ['scarf', '#f1e7d0', 3]], ink: '#c4161f', ph: .05 },
  // children in front, and those standing across the road under the gate
  { at: [-.95, -1.55], turn: face(0.7), role: 'throw', face: 4, fem: 1, dance: .35, wear: W('#c4122b', '#1d6b3a', 1), ink: '#ffcf5a' },
  { at: [-.75, -.45], turn: face(0.65), role: 'thali', face: 5, fem: 1, dance: .25, wear: W('#e59a17', '#a5122a', 1, 1.6), ink: '#a5122a' },
  { at: [-2.85, 3.45], turn: face(0.35), role: 'clap', face: 6, kid: 1, size: .64, dance: 1, wear: [['shirt', '#e7c321'], ['pants', '#35507a']], ink: '#fff' },
  { at: [.25, 2.45], turn: face(0.45), role: 'throw', face: 5, fem: 1, dance: .35, wear: W('#1f7a54', '#e0a11b', 1), ink: '#ffd873' },
  { extra: 1, at: [-.55, 2.2], turn: face(0.5), role: 'pranam', face: 2, dance: .12, nod: .14, wear: [['kurta', '#efe8da'], ['dhoti', '#f5efe2'], ['scarf', '#f1e7d0', 3]], ink: '#c4161f' },
  { extra: 1, at: [.95, -1.0], turn: face(0.6), role: 'raise', face: 1, dance: .9, wear: [['shirt', '#b5283a'], ['pants', '#2c2f38']], ink: '#fff' },
  { extra: 1, at: [-1.35, .55], turn: face(0.6), role: 'throw', face: 4, fem: 1, dance: .4, wear: W('#7b2a86', '#e0a11b', 0), ink: '#ffd873' },
  // by the right pillar
  { at: [-1.2, 3.95], turn: face(0.2), role: 'throw', face: 5, fem: 1, dance: .35, wear: W('#d81e62', '#234f9c', 1, 1.6), ink: '#ffd873' },
  { at: [-1.95, 3.75], turn: face(0.3), role: 'clap', face: 6, kid: 1, size: .70, dance: 1, wear: [['shirt', '#3f8f4f'], ['pants', '#4a3a30']], ink: '#fff' },
  { at: [-.35, 1.35], turn: face(0.55), role: 'thali', face: 4, fem: 1, dance: .25, wear: W('#f0e4cc', '#c4122b', 1, 1.6), ink: '#c4122b' },
  // the back row
  { at: [.75, .15], turn: face(0.55), role: 'raise', face: 0, dance: 1, wear: [['kurta', '#7fb3d0'], ['pants', '#e9e2d2'], ['scarf', '#e8641b', 0]], ink: '#fff' },
  { extra: 1, at: [1.05, 1.35], turn: face(0.5), role: 'raise', face: 3, dance: 1, wear: [['shirt', '#ead9b0'], ['pants', '#514636'], ['turban', '#e8641b']], ink: '#fff' },
  { extra: 1, at: [1.0, 2.75], turn: face(0.4), role: 'clap', face: 1, dance: .6, wear: [['kurta', '#b3344d'], ['pants', '#e9e2d2']], ink: '#ffe0a0' },
];
