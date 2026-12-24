import * as THREE from 'three';
/* Maa Durga and Mahishasur from photographs of the real murti: each picture is laid over a sculpted relief (public/maa), so lamps
   light them softly and near and far parts shift against each other as the camera moves. */
const BASE = import.meta.env.BASE_URL + 'maa/', K = .00143, DEEP = 1; // metres per photo pixel; how much the relief stands out
/* mobile data drops a file now and then: ask twice more before giving up on the scene */
const again = async (get, n = 2) => { try { return await get(); } catch (e) { if (!n) throw e; await new Promise((r) => setTimeout(r, 700)); return again(get, n - 1); } };
const picture = async (f, srgb) => { const t = await again(() => new THREE.TextureLoader().loadAsync(BASE + f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

/* w0 × h0: size of the picture; cx, foot: the pixel in it that becomes the middle of the figure's foot */
async function relief(name, w0, h0, cx, foot) {
  const [map, alphaMap, buf] = await Promise.all([picture(name + '.webp', true), picture(name + '-alpha.webp'), again(() => fetch(BASE + name + '.bin').then((r) => { if (!r.ok) throw new Error(name + '.bin ' + r.status); return r.arrayBuffer(); }))]);
  const [w, h, S] = new Uint16Array(buf, 0, 4), H = new Uint16Array(buf, 8), at = new Int32Array(w * h).fill(-1), pos = [], nor = [], uv = [], ix = [], n = new THREE.Vector3();
  const z = (i, j, o = 0) => H[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))] / 100 || o;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (H[j * w + i]) {
    at[j * w + i] = pos.length / 3; pos.push((i * S - cx) * K, (foot - j * S) * K, z(i, j) * K * DEEP); uv.push(i * S / w0, 1 - j * S / h0);
    const o = z(i, j); n.set((z(i - 1, j, o) - z(i + 1, j, o)) / (2 * S), (z(i, j + 1, o) - z(i, j - 1, o)) / (2 * S), 2.6).normalize(); nor.push(n.x, n.y, n.z);
  }
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = at[j * w + i], b = at[j * w + i + 1], c = at[(j + 1) * w + i], d = at[(j + 1) * w + i + 1]; if (a >= 0 && b >= 0 && c >= 0 && d >= 0) ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaMap, alphaTest: .5, alphaToCoverage: true, roughness: .95, envMapIntensity: .9, color: '#a8a19a', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .27, side: THREE.DoubleSide })); q.castShadow = true;
  // a slightly finer mip level keeps eyes and ornaments crisp when the procession is far away
  q.material.onBeforeCompile = (s) => { for (const [k, m, v] of [['map_fragment', 'map', 'vMapUv'], ['emissivemap_fragment', 'emissiveMap', 'vEmissiveMapUv']]) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, THREE.ShaderChunk[k].replace(`texture2D( ${m}, ${v} )`, `texture2D( ${m}, ${v}, -.8 )`)); }; return q;
}

/* the wheel of a rath: painted wood with a gold edge, a woven border round the rim and a brass hub; it faces +z */
function rathWheel(R = .335) {
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const wood = new THREE.MeshStandardMaterial({ roughness: .62, map: paint(256, 256, (g) => { g.fillStyle = '#8f5429'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.strokeStyle = rnd() < .5 ? `rgba(58,26,8,${.10 + rnd() * .22})` : `rgba(214,150,88,${.06 + rnd() * .16})`; g.lineWidth = .6 + rnd() * 2; const y = rnd() * 256, k = 3 + rnd() * 7, p = rnd() * 6; g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x / 256 * Math.PI * 2 + p) * k); g.stroke(); } }) });
  const gold = new THREE.MeshStandardMaterial({ color: '#f2b13c', metalness: .9, roughness: .38 });
  const lace = new THREE.MeshStandardMaterial({ roughness: .6, map: paint(1024, 64, (g, w) => { g.fillStyle = '#c98a1a'; g.fillRect(0, 0, w, 64); g.fillStyle = '#ffd977'; g.fillRect(0, 3, w, 6); g.fillRect(0, 55, w, 6); for (let i = 0; i < 32; i++) { const x = i * 32 + 16; g.fillStyle = ['#c1121f', '#0f7a4c', '#c1121f', '#1f4fa8'][i % 4]; g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 13, 32); g.lineTo(x, 50); g.lineTo(x - 13, 32); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, 32, 4.5, 0, 7); g.fill(); } }) });
  const w = new THREE.Group(), add = (g, m, z = 0) => { const q = new THREE.Mesh(g, m); q.position.z = z; q.castShadow = true; w.add(q); return q; };
  const ring = (a, b) => { const s = new THREE.Shape(); s.absarc(0, 0, a, 0, Math.PI * 2); const o = new THREE.Path(); o.absarc(0, 0, b, 0, Math.PI * 2, true); s.holes.push(o); return s; }, solid = (s, d, b = .004) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 72 }).translate(0, 0, -d / 2);
  const uv = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 3.1 + .5, p.getY(i) * 3.1 + .5); return g; };
  add(uv(solid(ring(R, R * .80), .040)), wood); add(new THREE.CylinderGeometry(R + .007, R + .007, .056, 96, 1, true).rotateX(Math.PI / 2), lace).material.side = THREE.DoubleSide;
  for (const [r, t] of [[R + .003, .0065], [R * .80, .0055]]) for (const s of [-1, 1]) add(new THREE.TorusGeometry(r, t, 8, 96), gold, s * .025);
  const spoke = (e) => { const s = new THREE.Shape(), a = R * .16, b = R * .83; s.moveTo(a, -.013 - e); s.lineTo(b * .62, -.017 - e); s.quadraticCurveTo(b * .88, -.022 - e, b, -.050 - e); s.lineTo(b, .050 + e); s.quadraticCurveTo(b * .88, .022 + e, b * .62, .017 + e); s.lineTo(a, .013 + e); return s; };
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; add(uv(solid(spoke(0), .024, .003)).rotateZ(a), wood); add(solid(spoke(.0045), .012, .001).rotateZ(a), gold); add(new THREE.SphereGeometry(.0105, 12, 8), gold).position.set(Math.cos(a) * R * .90, Math.sin(a) * R * .90, .022); }
  add(uv(new THREE.CylinderGeometry(R * .235, R * .235, .070, 48).rotateX(Math.PI / 2)), wood);
  for (const s of [-1, 1]) { add(new THREE.LatheGeometry([[.060, 0], [.052, .012], [.030, .016], [.026, .036], [.016, .048], [0, .050]].map(([a, b]) => new THREE.Vector2(a, b)), 40).rotateX(s * Math.PI / 2), gold, s * .035); add(new THREE.TorusGeometry(R * .235, .006, 8, 64), gold, s * .032); }
  // his fingers close round the rim: four from behind over the front, the thumb from below
  const skin = new THREE.MeshStandardMaterial({ color: '#a0988c', roughness: .95 }), nail = new THREE.MeshStandardMaterial({ color: '#c6b3a4', roughness: .8 });
  for (const s of [-1, 1]) {
    const mid = Math.atan2(-.189, s * .236), at = (r, z, t) => new THREE.Vector3(Math.cos(mid + t) * r * R, Math.sin(mid + t) * r * R, z);
    const finger = (pts, k) => { const c = new THREE.CatmullRomCurve3(pts), end = pts.at(-1), q = add(new THREE.TubeGeometry(c, 22, k, 10), skin); void q; add(new THREE.SphereGeometry(k, 12, 10), skin).position.copy(end); const n = add(new THREE.SphereGeometry(1, 12, 8), nail); n.scale.set(k * .62, k * .62, k * .34); n.position.copy(end); n.position.z += k * .80; };
    [[-.115, .0100, .94], [-.040, .0112, .97], [.036, .0114, .97], [.112, .0106, .945]].forEach(([t, k, tip]) => finger([at(1.12, -.052, t * .9), at(.96, -.050, t), at(.80, -.040, t), at(.735, 0, t), at(.775, .034, t), at(.86, .043, t), at(tip, .041, t)], k));
    const u = -s * .215; finger([at(1.20, -.045, u * .5), at(1.11, -.015, u * .8), at(1.075, .022, u), at(1.00, .043, u * 1.05), at(.93, .042, u * 1.05)], .0122);
  }
  return w;
}

export async function loadMaa() {
  const [maa, asur] = await Promise.all([relief('maa', 1036, 1220, 506, 1215), relief('mahishasur', 600, 1086, 308, 977)]);
  const root = new THREE.Group(), S = .88, X = 1.014; maa.rotation.y = .05; asur.position.set(X, -.156 * (1 - S), .17); asur.rotation.y = .05; asur.scale.setScalar(S); root.add(maa, asur);

  /* the shaft of her weapon, made of metal: a straight one, from her fist to the head of the spear at his chest */
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 1, roughness: .3 }), gold = new THREE.MeshStandardMaterial({ color: '#ffbf47', metalness: 1, roughness: .33 });
  root.updateMatrixWorld(true); const a = maa.localToWorld(new THREE.Vector3(-.478, 1.071, .245 * DEEP)), b = asur.localToWorld(new THREE.Vector3(-.322, .826, .172 * DEEP)), d = b.clone().sub(a).normalize(); a.addScaledVector(d, -.24);
  const l = a.distanceTo(b), rod = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, l, 12), steel), cap = new THREE.Mesh(new THREE.SphereGeometry(.013, 14, 10), gold); rod.position.copy(a).addScaledVector(d, l / 2); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); rod.castShadow = true; cap.position.copy(a);

  /* the wheel lies on his two palms, its near edge raised, so that the devotee sees it from below */
  const wheel = rathWheel(); wheel.position.set(X + .012, 1.338, .475); wheel.rotation.set(.70, 0, 0); root.add(rod, cap, wheel); return root;
}
