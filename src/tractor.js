import * as THREE from 'three';
import { canvas, tex, noise, normalMap, noiseFill, rnd, TAU } from './tex.js';
import { garlands, lathe, tube } from './murti.js';
import { dressTractor, dressTrolley, dressWheel } from './decor.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* +x is forward. Wheels touch y = 0. */
export function buildTractor(P) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (g, m, at, par = body, rot) => { const q = new THREE.Mesh(g, m); if (at) q.position.set(...at); if (rot) q.rotation.set(...rot); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
  const N = 256, dust = noise(N, 6, 5);
  const red = new THREE.MeshPhysicalMaterial({ color: '#b5101c', roughness: .34, metalness: .1, clearcoat: .8, clearcoatRoughness: .18 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: .6, metalness: .4 }), iron = new THREE.MeshStandardMaterial({ color: '#4a4b4e', roughness: .5, metalness: .8 }), chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', roughness: .12, metalness: 1 }), cream = new THREE.MeshPhysicalMaterial({ color: '#e9dfc4', roughness: .4, clearcoat: .5 });
  const rubber = new THREE.MeshStandardMaterial({ map: tex(noiseFill(N, dust, '#17171a', '#5b4a3a')), roughness: .95, bumpMap: tex(noiseFill(N, dust, '#000', '#fff'), { srgb: false }), bumpScale: .6 });
  const lampOn = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe9bd', emissiveIntensity: 0, roughness: .1 });
  const slab = (pts, z, bevel = .03, holes) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? (p.length === 6 ? s.bezierCurveTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p))); holes?.forEach((h) => s.holes.push(h)); const g = new THREE.ExtrudeGeometry(s, { depth: z - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, -(z - bevel * 2) / 2); return g; };

  /* chassis and engine */
  add(slab([[.95, .62], [3.75, .62], [3.75, .82], [2.3, .92], [.95, .92]], .36), iron);
  add(new THREE.BoxGeometry(1.05, .42, .4), dark, [2.85, .96, 0]);
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(.045, .045, .46, 12), iron, [2.5 + i * .22, 1.02, 0], body, [Math.PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(.1, .1, .3, 20), dark, [2.42, .88, .3], body, [0, 0, Math.PI / 2]); add(new THREE.CylinderGeometry(.07, .07, .26, 18), cream, [2.95, .84, .27]);
  add(tube([[2.35, .8, .24], [2.6, .72, .3], [3.1, .74, .28], [3.4, .9, .22]], .018, 24, 8), dark);
  /* bonnet */
  add(slab([[2.02, 1.12], [2.02, 1.50], [2.05, 1.60, 2.2, 1.61], [3.45, 1.52], [3.74, 1.49, 3.80, 1.42, 3.80, 1.28], [3.80, 1.0], [3.62, .98], [3.40, 1.12]], .60, .055), red);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(.10, .016, .012), dark, [3.32, 1.17 + i * .036, s * .303], body, [0, 0, .12]);
    const lab = canvas(1024, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff4d8'; g.font = '700 118px "Tiro Devanagari Hindi", "Noto Serif Devanagari", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('जय माता दी', w / 2, h / 2 + 6); });
    const d = add(new THREE.PlaneGeometry(1.0, .156), new THREE.MeshStandardMaterial({ map: tex(lab, { wrap: false }), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 }), [2.68, 1.375, s * .3055]); if (s < 0) d.rotation.y = Math.PI; d.castShadow = false;
    add(new THREE.BoxGeometry(1.45, .022, .008), cream, [2.80, 1.265, s * .301]);
  }
  /* grille and lamps */
  add(new THREE.BoxGeometry(.03, .42, .40), dark, [3.835, 1.21, 0]); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(.02, .012, .38), chrome, [3.853, 1.04 + i * .042, 0]);
  const lamps = [];
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.088, .07, .09, 28), chrome, [3.84, 1.30, s * .245], body, [0, 0, -Math.PI / 2]); const l = add(new THREE.SphereGeometry(.076, 24, 14).scale(.4, 1, 1), lampOn, [3.88, 1.30, s * .245]); lamps.push(l); }
  add(slab([[3.80, .62], [3.95, .62], [3.95, .92], [3.80, .92]], .66, .02), red);
  /* silencer */
  add(lathe([[.03, 0], [.03, .12], [.058, .17], [.058, .56], [.03, .62], [.03, .92]], 20), dark, [3.12, 1.52, .18]); add(tube([[3.12, 2.42, .18], [3.12, 2.50, .18], [3.05, 2.56, .18]], .031, 14, 12), chrome);
  add(new THREE.CylinderGeometry(.065, .065, .14, 20), dark, [2.72, 1.70, -.1]); add(new THREE.CylinderGeometry(.09, .09, .04, 20), dark, [2.72, 1.79, -.1]);
  /* driver's place */
  add(new THREE.BoxGeometry(1.0, .05, 1.1), iron, [1.62, .84, 0]); add(slab([[1.93, .86], [2.10, .86], [2.10, 1.58], [2.04, 1.62], [1.93, 1.50]], .56, .02), dark);
  const st = new THREE.Group(); st.position.set(1.70, 1.80, 0); st.rotation.z = 1.02; body.add(st); add(new THREE.TorusGeometry(.20, .017, 12, 48).rotateX(Math.PI / 2), dark, null, st); for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(.01, .01, .2, 8).translate(0, .1, 0).rotateZ(Math.PI / 2), chrome, null, st).rotation.y = i / 3 * TAU; add(new THREE.CylinderGeometry(.018, .018, .42, 10), dark, [0, -.21, 0], st);
  const seat = new THREE.Group(); seat.position.y = .22; body.add(seat); add(slab([[1.02, 1.12], [1.42, 1.12], [1.46, 1.16, 1.42, 1.20], [1.10, 1.22], [1.02, 1.52], [.94, 1.50]], .46, .035), dark, null, seat); add(new THREE.CylinderGeometry(.04, .06, .5, 12), iron, [1.2, .88, 0], seat);
  /* rear mudguards */
  for (const s of [-1, 1]) {
    const arc = new THREE.Shape(); arc.absarc(0, 0, .86, .25, Math.PI * .94, false); arc.absarc(0, 0, .825, Math.PI * .94, .25, true); const g = new THREE.ExtrudeGeometry(arc, { depth: .40, bevelEnabled: true, bevelSize: .012, bevelThickness: .02, bevelSegments: 3, curveSegments: 40 }); add(g, red, [1.18, .76, s * .77 - .2]);
    const web = new THREE.Shape(); web.absarc(0, 0, .83, .25, Math.PI * .94, false); web.lineTo(-.4, .1); web.lineTo(.5, .1); add(new THREE.ExtrudeGeometry(web, { depth: .015, bevelEnabled: false, curveSegments: 36 }), red, [1.18, .76, s * .57 - .007]);
    add(new THREE.BoxGeometry(.02, .07, .12), new THREE.MeshStandardMaterial({ color: '#d30d12', emissive: '#ff1a10', emissiveIntensity: .6 }), [.36, 1.02, s * .78]);
  }
  add(new THREE.CylinderGeometry(.1, .1, 1.5, 20), iron, [1.18, .76, 0], body, [Math.PI / 2, 0, 0]); add(new THREE.CylinderGeometry(.045, .045, 1.25, 14), iron, [3.42, .45, 0], body, [Math.PI / 2, 0, 0]); add(new THREE.BoxGeometry(.18, .32, .12), iron, [3.42, .6, 0]);

  /* wheels */
  const wheels = [];
  function wheel(R, W, rim, lugs, x, z, par) {
    const g = new THREE.Group(); g.position.set(x, R, z); par.add(g); wheels.push([g, R]); const s = Math.sign(z), h = W / 2, spin = new THREE.Group(); g.add(spin); g.userData.spin = spin;
    const prof = [[rim, -h * .72], [rim + .02, -h * .9], [R * .82, -h], [R * .93, -h * .92], [R * .975, -h * .55], [R * .985, 0], [R * .975, h * .55], [R * .93, h * .92], [R * .82, h], [rim + .02, h * .9], [rim, h * .72]];
    add(lathe(prof, 64).rotateX(Math.PI / 2), rubber, null, spin);
    if (lugs) { const n = lugs, lg = new THREE.BoxGeometry(.052, .06, W * .60), im = new THREE.InstancedMesh(lg, rubber, n * 2), o = new THREE.Object3D(); o.rotation.order = 'ZYX'; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, k = i & 1 ? 1 : -1; o.position.set(Math.cos(a) * (R * .985), Math.sin(a) * (R * .985), k * W * .235); o.rotation.set(0, 0, a - Math.PI / 2); o.rotateY(k * .72); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = true; spin.add(im); }
    else for (const k of [-.3, 0, .3]) add(new THREE.TorusGeometry(R * .983, .012, 6, 60), rubber, [0, 0, k * W], spin);
    add(lathe([[rim, -h * .7], [rim * .96, -h * .5], [rim * .93, h * .1], [rim * .96, h * .55], [rim, h * .72], [rim * 1.03, h * .74]], 48).rotateX(Math.PI / 2), cream, null, spin).material.side = THREE.DoubleSide;
    add(new THREE.CylinderGeometry(rim * .95, rim * .72, .06, 40).rotateX(s * Math.PI / 2), cream, [0, 0, s * h * .12], spin); add(new THREE.CylinderGeometry(rim * .32, rim * .36, W * .5, 24).rotateX(Math.PI / 2), red, [0, 0, s * h * .22], spin); add(new THREE.CylinderGeometry(rim * .14, rim * .14, W * .62, 16).rotateX(Math.PI / 2), iron, [0, 0, s * h * .26], spin);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add(new THREE.CylinderGeometry(.013, .013, .05, 6).rotateX(Math.PI / 2), iron, [Math.cos(a) * rim * .52, Math.sin(a) * rim * .52, s * h * .34], spin); add(new THREE.CylinderGeometry(rim * .085, rim * .085, .012, 16).rotateX(Math.PI / 2), dark, [Math.cos(a + .39) * rim * .74, Math.sin(a + .39) * rim * .74, s * (h * .12 + .032)], spin); }
    dressWheel(add, spin, R, rim, W, s, lugs > 0);
  }
  for (const s of [-1, 1]) { wheel(.76, .40, .42, 20, 1.18, s * .80, root); wheel(.43, .19, .235, 0, 3.42, s * .66, root); }

  /* driver */
  const man = new THREE.Group(); man.position.set(1.20, 1.44, 0); body.add(man);
  const cot = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .9 }); add(P.kurta, cot('#eee7d8'), null, man); add(P.turban, new THREE.MeshPhysicalMaterial({ color: '#d9480a', roughness: .8, sheen: .6, sheenColor: '#ffb070' }), null, man);
  { const p = P.man.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#8a5534'), b = new THREE.Color('#140b08'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), az = Math.abs(z); q.copy(a); if (x > .085 && y > .645 && y < .668 && az < .034) q.copy(b); if (x > .08 && Math.hypot(y - .722, az - .034) < .0125) q.copy(b); if (x > .075 && Math.abs(y - .745) < .006 && az > .015 && az < .052) q.copy(b); if (x < -.01 && y > .66) q.copy(b); if (y < -.36) q.set('#3a2418'); c.set([q.r, q.g, q.b], i * 3); } P.man.setAttribute('color', new THREE.BufferAttribute(c, 3)); add(P.man, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), null, man); }

  /* flowers on the tractor */
  const O = '#ff8a00', Y = '#ffb400', W = '#fff3dc', R = '#c1121f';
  const swag = (a, b, drop, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * drop, a[2] + (b[2] - a[2]) * t]; });
  const gl = []; for (const s of [-1, 1]) gl.push({ r: .036, cols: [O, O, Y, Y, W], pts: swag([2.1, 1.60, s * .30], [2.95, 1.56, s * .325], .05) }, { r: .036, cols: [O, O, Y, Y, W], pts: swag([2.95, 1.56, s * .325], [3.76, 1.47, s * .32], .05) });
  gl.push({ r: .04, cols: [O, Y, O, R], pts: [[3.79, 1.50, -.29], [3.93, 1.24, -.20], [3.96, 1.10, 0], [3.93, 1.24, .20], [3.79, 1.50, .29]] }, { r: .036, cols: [Y, O], pts: [[3.77, 1.50, -.29], [3.70, 1.55, 0], [3.77, 1.50, .29]] });
  body.add(garlands(gl, 1.4, true));
  /* flag on the bonnet */
  add(new THREE.CylinderGeometry(.01, .01, .95, 8), chrome, [3.62, 1.95, -.22]); const fg = new THREE.PlaneGeometry(.62, .36, 16, 4), fb = fg.attributes.position.array.slice(); for (let i = 0; i < fb.length; i += 3) fb[i + 1] *= 1 - (fb[i] + .31) / .62 * .92; const flag = add(fg, new THREE.MeshPhysicalMaterial({ color: '#e0140f', side: THREE.DoubleSide, roughness: .7, sheen: .6, sheenColor: '#ff9060' }), [3.30, 2.24, -.22]);
  const wave = (t) => { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (fb[i * 3] + .31) / .62; p.setXYZ(i, -fb[i * 3], fb[i * 3 + 1] + Math.sin(u * 6 - t * 9) * .025 * u, Math.sin(u * 7 - t * 11) * .07 * u); } p.needsUpdate = true; fg.computeVertexNormals(); };

  /* ================= trolley ================= */
  const tr = new THREE.Group(), bed = new THREE.Group(); root.add(tr); tr.add(bed);
  const paint = canvas(1024, 256, (g, w, h) => { g.fillStyle = '#0d5b4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b13a'; g.fillRect(0, 10, w, 7); g.fillRect(0, h - 17, w, 7); for (let i = 0; i < 4; i++) { const x = i * 256 + 128; g.strokeStyle = '#e8b13a'; g.lineWidth = 5; g.strokeRect(x - 112, 34, 224, h - 68); g.save(); g.translate(x, 128); for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.fillStyle = '#e4406e'; g.beginPath(); g.ellipse(0, -34, 14, 28, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd1dc'; g.beginPath(); g.ellipse(0, -26, 6, 14, 0, 0, TAU); g.fill(); } g.fillStyle = '#ffce4a'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = .16; g.fillStyle = '#5a4028'; for (let i = 0; i < 260; i++) g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 26), rnd(1, 3)); });
  const pm = new THREE.MeshStandardMaterial({ map: tex(paint), roughness: .5, metalness: .2 }), plank = new THREE.MeshStandardMaterial({ map: tex(noiseFill(N, noise(N, 4, 5), '#4a2f1c', '#8b6440'), { rx: 6, ry: 1 }), roughness: .85 });
  add(new THREE.BoxGeometry(4.1, .1, 2.0), plank, [-2.35, .98, 0], bed); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(4.1, .12, .09), iron, [-2.35, .88, s * .55], bed); add(new THREE.BoxGeometry(4.12, .46, .05), pm, [-2.35, 1.16, s * 1.01], bed); add(new THREE.BoxGeometry(4.16, .05, .075), iron, [-2.35, 1.40, s * 1.01], bed); for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(.05, .5, .07), iron, [-4.36 + i * .804, 1.16, s * 1.02], bed); }
  add(new THREE.BoxGeometry(.05, .46, 2.0), pm, [-4.40, 1.16, 0], bed); add(new THREE.BoxGeometry(.05, .46, 2.0), pm, [-.30, 1.16, 0], bed);
  for (const s of [-1, 1]) add(tube([[-.3, .86, s * .5], [.1, .74, s * .22], [.42, .68, 0]], .035, 12, 8), iron, null, tr); add(new THREE.CylinderGeometry(.05, .05, .5, 12), iron, [.62, .68, 0], tr, [0, 0, Math.PI / 2]);
  add(new THREE.CylinderGeometry(.05, .05, 1.8, 12), iron, [-2.75, .44, 0], tr, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { wheel(.44, .22, .24, 0, -2.75, s * .86, tr); for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.95 - i * .16, .018, .07), dark, [-2.75, .60 + i * .02, s * .55], tr); }
  /* silk skirt with gold fringe, pleated */
  { const n = 420, g = new THREE.PlaneGeometry(4.2, .42, n, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = (.21 - p.getY(i)) / .42; p.setZ(i, Math.sin(x * 46) * .022 * (.3 + d) + Math.sin(x * 11) * .015 * d); p.setY(i, p.getY(i) - Math.abs(Math.sin(x * 2.99)) * .0 ); } g.computeVertexNormals(); const c = canvas(64, 256, (q, w, h) => { q.fillStyle = '#c21a5b'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2b530'; q.fillRect(0, 0, w, 16); q.fillRect(0, h - 58, w, 8); q.fillRect(0, h - 40, w, 40); q.fillStyle = 'rgba(90,40,0,.45)'; for (let i = 0; i < w; i += 5) q.fillRect(i, h - 32, 2, 32); }); const m = new THREE.MeshPhysicalMaterial({ map: tex(c, { rx: 60 }), side: THREE.DoubleSide, roughness: .55, sheen: 1, sheenColor: '#ff8fb8', sheenRoughness: .4 }); for (const s of [-1, 1]) add(g, m, [-2.35, .78, s * 1.045], bed, [0, s < 0 ? Math.PI : 0, 0]); const e = add(new THREE.PlaneGeometry(2.05, .42, 200, 4), m, [-4.45, .78, 0], bed, [0, -Math.PI / 2, 0]); const ep = e.geometry.attributes.position; for (let i = 0; i < ep.count; i++) ep.setZ(i, Math.sin(ep.getX(i) * 46) * .02); e.geometry.computeVertexNormals(); }
  /* strings of flowers along the sides */
  const T = []; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = -4.38 + i * .816; T.push({ r: .038, cols: i % 2 ? [Y, Y, Y, W] : [O, O, O, W], pts: swag([a, 1.42, s * 1.07], [a + .816, 1.42, s * 1.07], .17) }); T.push({ r: .03, cols: [R, W, O], pts: [[a, 1.40, s * 1.075], [a, 1.22, s * 1.08], [a, 1.10, s * 1.08]] }); } }
  bed.add(garlands(T, 1.4, true));
  /* bulbs along the trolley */
  const bl = []; for (const s of [-1, 1]) for (let i = 0; i < 52; i++) bl.push(V(-4.38 + i * .0796, 1.445 + (i % 2) * .012, s * 1.045)); for (let i = 0; i < 24; i++) bl.push(V(-4.44, 1.445, -.98 + i * .085));
  const bulbM = new THREE.MeshBasicMaterial({ color: '#fff' }), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.0135, 8, 6), bulbM, bl.length), o = new THREE.Object3D(); bl.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); }); bulbs.frustumCulled = false; bed.add(bulbs);
  const pal = ['#ffb44a', '#ff4a3a', '#ffd873', '#46d06a', '#5a8cff', '#ff5ab0'].map((c) => new THREE.Color(c)), bc = new THREE.Color();
  const lights = (night, t) => { bl.forEach((_, i) => { const on = .55 + .45 * Math.sin(t * 5 + i * 1.05); bulbs.setColorAt(i, bc.copy(pal[i % 6]).multiplyScalar(.35 + night * (1 + 6 * Math.max(0, on)))); }); bulbs.instanceColor.needsUpdate = true; lampOn.emissiveIntensity = night * 9; };
  /* the festival dress, and small flags that share one waving shape */
  const dt = dressTractor(add, body), db = dressTrolley(add, bed), pg = new THREE.PlaneGeometry(.34, .20, 8, 2), pb = pg.attributes.position.array.slice(); for (let i = 0; i < pb.length; i += 3) pb[i + 1] *= 1 - (pb[i] + .17) / .34 * .92;
  const pennants = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), db.flags.length); db.flags.forEach(([x, y, z], i) => { o.position.set(x - .175, y, z); o.updateMatrix(); pennants.setMatrixAt(i, o.matrix); pennants.setColorAt(i, bc.set(i % 2 ? '#ffb81f' : '#e0140f')); }); pennants.castShadow = true; bed.add(pennants);
  const waveAll = (t) => { wave(t); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (pb[i * 3] + .17) / .34; p.setXYZ(i, -pb[i * 3], pb[i * 3 + 1] + Math.sin(u * 6 - t * 10) * .014 * u, Math.sin(u * 7 - t * 12) * .040 * u); } p.needsUpdate = true; pg.computeVertexNormals(); };
  return { root, body, bed, moving: [flag], trolley: tr, wheels, wave: waveAll, lights: (n, t) => { lights(n, t); dt.update(n, t); db.update(n, t); } };
}

let bl;
export function bananaLeaf() {
  if (bl) return bl;
  const c = canvas(256, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#3f7a1f'); q.addColorStop(.5, '#7fae3d'); q.addColorStop(1, '#3a731d'); g.fillStyle = q; g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(-60, h * .8, -20, h * .15, w / 2, 0); g.bezierCurveTo(w + 20, h * .15, w + 60, h * .8, w / 2, h); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let y = -200; y < h + 100; y += 9) for (const s of [-1, 1]) { g.strokeStyle = y % 2 ? 'rgba(30,70,15,.35)' : 'rgba(210,230,130,.2)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w / 2, y + 60); g.lineTo(w / 2 + s * w, y - 40); g.stroke(); } g.fillStyle = '#c9d77c'; g.fillRect(w / 2 - 5, 0, 10, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 22; i++) { const y = rnd(80, h - 120), s = i & 1 ? 1 : -1; g.beginPath(); g.moveTo(w / 2 + s * 18, y + 30); g.lineTo(w / 2 + s * w * .7, y - 20 - rnd(3, 14)); g.lineTo(w / 2 + s * w * .7, y - 20 + rnd(3, 12)); g.fill(); } });
  const g = new THREE.PlaneGeometry(.5, 2, 6, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 1) / 2, x = p.getX(i), a = 1.15 - u * 2.1; void a; p.setXYZ(i, x, Math.sin(u * 2.15) * .95 - Math.abs(x) * .25, u * u * 1.15 + u * .22); } g.computeVertexNormals();
  return (bl = { g, m: new THREE.MeshStandardMaterial({ map: tex(c, { wrap: false }), alphaTest: .5, side: THREE.DoubleSide, roughness: .55 }) });
}
