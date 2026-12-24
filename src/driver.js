import * as THREE from 'three';
import { canvas, tex, TAU } from './tex.js';
import { garlands } from './murti.js';
import { mergeStill } from './merge.js';
import { AT, SIZE, TILT, R, C, N, NECK, HEAD, L1, ARM, elbow } from './driver-pose.js';

/* The man at the wheel. His body comes from public/driver.bin (tools/driver.mjs) as one skinned mesh; the hands turn with the
   steering wheel and the elbows follow, so his grip never slips. */
const V = (x, y, z) => new THREE.Vector3(x, y, z), sst = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, arr = (a) => V(...a);
const SKIN = '#ab7049', X0 = -.096, X1 = .096, Y0 = 1.40, Y1 = 1.688, FW = 448, FH = 672;

/* ---------- his face, painted with the eyes open and with the eyes shut, for blinking ---------- */
function paintFace() {
  return canvas(FW * 2 + 32, FH, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, FW * 2 + 32, FH);
    for (const shut of [0, 1]) {
      const X = (x) => (x - X0) / (X1 - X0) * FW, Y = (y) => (Y1 - y) / (Y1 - Y0) * FH, S = FW / (X1 - X0); let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
      g.save(); g.beginPath(); g.rect(shut * FW, 0, FW, FH); g.clip(); g.translate(shut * FW, 0); g.fillStyle = SKIN; g.fillRect(0, 0, FW, FH);
      const blob = (x, y, r, c, a, sy = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * S); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * S, 0, TAU); g.fill(); g.restore(); };
      const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w * S; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke(); };
      // sun on forehead, nose and cheekbones, warmth in the cheeks, shade in the hollows
      blob(0, 1.605, .055, '255,196,140', .20, .6); blob(0, 1.545, .012, '255,205,155', .30, 2.4); blob(0, 1.462, .020, '255,196,145', .16);
      for (const s of [-1, 1]) { blob(s * .044, 1.543, .018, '255,190,135', .24, .6); blob(s * .042, 1.527, .024, '165,50,28', .26); blob(s * .031, 1.564, .022, '45,15,8', .42, .72); blob(s * .031, 1.5465, .015, '70,25,14', .30, .4); blob(s * .058, 1.505, .026, '60,24,12', .22, 1.5); blob(s * .0105, 1.5155, .009, '45,14,8', .45, .7); }
      for (let i = 0; i < 900; i++) { const x = X0 + rnd() * .192, y = Y0 + rnd() * .288; g.fillStyle = rnd() < .5 ? 'rgba(60,22,10,.06)' : 'rgba(255,205,160,.05)'; g.beginPath(); g.arc(X(x), Y(y), (.0006 + rnd() * .0014) * S, 0, TAU); g.fill(); }
      // stubble: a soft shade, then short hairs
      blob(0, 1.474, .046, '26,20,18', .34, .62); for (const s of [-1, 1]) blob(s * .050, 1.490, .026, '26,20,18', .30, 1.3);
      g.strokeStyle = 'rgba(18,12,10,.34)'; g.lineWidth = 1; for (let i = 0; i < 1500; i++) { const x = X0 + rnd() * .192, y = 1.445 + rnd() * .062, e = Math.abs(x); if (y > 1.470 + e * .62 + rnd() * .006 || (e < .024 && y > 1.480)) continue; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x) + (rnd() - .5) * 2, Y(y) + 2 + rnd() * 2); g.stroke(); }
      for (const s of [-1, 1]) {
        const e = s * .0305, y = 1.5585, eye = () => { g.beginPath(); g.moveTo(X(e - s * .0140), Y(y - .0016)); g.quadraticCurveTo(X(e - s * .002), Y(y + .0100), X(e + s * .0142), Y(y + .0006)); g.quadraticCurveTo(X(e), Y(y - .0088), X(e - s * .0140), Y(y - .0016)); };
        if (shut) { blob(e, y, .015, '120,66,40', .55, .7); line([[e - s * .0140, y - .0018], [e, y - .0080, e + s * .0146, y - .0004]], .0021, '#0d0705'); }
        else {
          g.save(); eye(); g.fillStyle = '#e9dfd2'; g.fill(); g.clip(); blob(e - s * .013, y, .006, '190,80,60', .5); const ix = X(e), iy = Y(y + .0004), q = g.createRadialGradient(ix, iy, .0015 * S, ix, iy, .0068 * S); q.addColorStop(0, '#5a2f16'); q.addColorStop(.7, '#3a1c0d'); q.addColorStop(1, '#120805'); g.fillStyle = q; g.beginPath(); g.arc(ix, iy, .0067 * S, 0, TAU); g.fill();
          g.fillStyle = '#060303'; g.beginPath(); g.arc(ix, iy, .0030 * S, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,8,4,.34)'; g.fillRect(X(e) - .016 * S, Y(y + .009), .032 * S, .0050 * S); g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - .0021 * S, iy - .0025 * S, .0015 * S, 0, TAU); g.fill(); g.beginPath(); g.arc(ix + .0024 * S, iy + .0022 * S, .0007 * S, 0, TAU); g.fill(); g.restore();
          line([[e - s * .0145, y - .0016], [e - s * .002, y + .0106, e + s * .0156, y + .0008]], .0024, '#0d0705'); line([[e - s * .0125, y - .0030], [e, y - .0094, e + s * .0142, y - .0004]], .0011, 'rgba(40,14,8,.75)');
        }
        line([[e - s * .0135, y + .0055], [e, y + .0142, e + s * .0165, y + .0050]], .0011, 'rgba(50,18,9,.6)');
        // brows hair by hair, crow's feet, laugh lines
        g.lineCap = 'round'; for (let i = 0; i < 130; i++) { const u = rnd(), v = rnd() - .5, bx = s * (.0125 + u * .0385), by = 1.5765 + Math.sin(Math.min(1, u * 1.35) * 1.7) * .0085 - u * .0035 + v * .0068 * (1 - u * .62); g.strokeStyle = `rgba(${14 + rnd() * 22 | 0},9,6,.85)`; g.lineWidth = .00085 * S; g.beginPath(); g.moveTo(X(bx), Y(by)); g.lineTo(X(bx + s * .0052), Y(by + .0022 - u * .0040)); g.stroke(); }
        for (const [a, b] of [[.003, .0065], [.000, .0005], [-.003, -.0055]]) line([[s * .0480, y + a], [s * .0520, y + (a + b) / 2, s * .0575, y + b]], .0008, 'rgba(50,18,9,.42)');
        line([[s * .0185, 1.5205], [s * .0310, 1.5120, s * .0345, 1.4945]], .0014, 'rgba(48,16,9,.55)');
      }
      for (const [y, w] of [[1.606, .030], [1.615, .036]]) line([[-w, y], [0, y + .004, w, y]], .0009, 'rgba(50,18,9,.30)');
      // an open smile
      g.fillStyle = '#7e3a2e'; g.beginPath(); g.moveTo(X(-.0265), Y(1.5010)); g.quadraticCurveTo(X(0), Y(1.4985), X(.0265), Y(1.5010)); g.quadraticCurveTo(X(.004), Y(1.4680), X(-.0265), Y(1.5010)); g.fill();
      g.fillStyle = '#2a0c0a'; g.beginPath(); g.moveTo(X(-.0220), Y(1.4995)); g.quadraticCurveTo(X(0), Y(1.4965), X(.0220), Y(1.4995)); g.quadraticCurveTo(X(0), Y(1.4775), X(-.0220), Y(1.4995)); g.fill(); g.save(); g.clip(); g.fillStyle = '#f0e8dc'; g.fillRect(X(-.022), Y(1.5005), .044 * S, .0080 * S); g.fillStyle = 'rgba(80,50,40,.35)'; for (let i = -4; i <= 4; i++) g.fillRect(X(i * .0048), Y(1.5005), 1.4, .0080 * S); g.restore();
      // sandal paste and sindoor, the mark of the puja
      line([[-.0085, 1.602], [0, 1.6035, .0085, 1.602]], .0030, '#e8c98a'); line([[-.0085, 1.596], [0, 1.5975, .0085, 1.596]], .0030, '#e8c98a'); line([[0, 1.585], [0, 1.595, 0, 1.612]], .0046, '#d0241a');
      g.restore();
    }
  });
}

/* ---------- which joint moves which point ---------- */
const B = { hip: 0, chest: 1, head: 2, arm: { 1: 3, [-1]: 6 }, tail: 9, tip: 10 };
const D = V(), Q = V();
function weigh(k, x, y, z, o) {
  if (k === 'dHead' || k === 'dHair' || k === 'dTash' || k === 'dPagri') { const h = k === 'dHead' ? sst(y, .615, .70) : 1; return o.push([B.head, h], [B.chest, 1 - h]); }
  if (k === 'dTail') { const t = clamp((.835 - y) / .30, 0, 1), a = 1 - sst(t, 0, .35), b = sst(t, .4, .95); return o.push([B.head, a], [B.tail, (1 - a) * (1 - b)], [B.tip, (1 - a) * b]); }
  if (k === 'dPajama' || k === 'dShoes') return o.push([B.hip, 1]);
  const s = z < 0 ? -1 : 1, A = ARM[s], b = B.arm[s], up = sst(y, .12, .40);
  if (k === 'dSadri' || k === 'dGamchha') return o.push([B.chest, up], [B.hip, 1 - up]);
  const S = arr(A.S), E = arr(A.E), W = arr(A.W); D.copy(E).sub(S).normalize(); Q.set(x, y, z); const t = Q.clone().sub(S).dot(D), q1 = Q.distanceTo(S.clone().addScaledVector(D, clamp(t, 0, L1))), d2 = W.clone().sub(E), l2 = d2.length(), u = Q.clone().sub(E).dot(d2.normalize()), q2 = Q.distanceTo(E.clone().addScaledVector(d2, clamp(u, 0, l2)));
  if (k === 'dHands') { const h = sst(u, l2 - .035, l2 + .020); return o.push([b + 2, h], [b + 1, 1 - h]); }
  const on = (1 - sst(Math.min(q1, q2), .078, .112)) * Math.max(sst(t, -.015, .085), q2 < q1 ? 1 : 0) * sst(y, .19, .235), f = sst(q1 - q2, -.030, .030);
  o.push([b, on * (1 - f)], [b + 1, on * f], [B.chest, (1 - on) * up], [B.hip, (1 - on) * (1 - up)]);
}

/* cloth patterns are drawn from the resting shape, so they stay on the cloth when it moves */
const w3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(',')})`, a1 = ARM[1];
const PATTERN = `
  float pw = fwidth(vRest.y) + fwidth(vRest.z) * .5 + .0004; vec3 q = vRest; float az = abs(q.z);
  #define LINE(d, w) (1. - smoothstep((w), (w) + pw, abs(d)))
  if (vKind > 5.5) { }
  else if (vKind > 4.5) { diffuseColor.rgb *= 1. - .16 * smoothstep(-.10, .06, q.y); }
  else if (vKind > 3.5) { // kurta: front placket with small buttons, stitched cuffs and hem
    float f = step(.05, q.x) * step(.30, q.y); diffuseColor.rgb *= 1. - .22 * f * LINE(az - .017, .0012); vec2 c = vec2(q.z, (fract(q.y / .036) - .5) * .036); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .30, .08), f * (1. - smoothstep(.0040, .0040 + pw, length(c))));
    vec3 e = ${w3(a1.E)}, w = ${w3(a1.W)} - e; float u = dot(vec3(q.xy, az) - e, w) / dot(w, w); float cuff = step(length(vec3(q.xy, az) - e - w * u), .07); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .10, .07), cuff * max(LINE(u - .555, .012), LINE(u - .495, .006)) * step(.4, u));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .10, .07), .85 * step(.2, q.x) * step(q.y, .24) * (1. - cuff) * max(LINE(q.x - .352, .0045), LINE(q.x - .338, .0018))); diffuseColor.rgb *= 1. - .22 * (1. - smoothstep(.10, .30, q.y)) * (1. - smoothstep(.20, .34, q.x)); }
  else if (vKind > 2.5) { // sadri: gold butis, piping, a row of brass buttons, a pocket
    float v = az - (q.y - .335) * .30, fr = step(.05, q.x); vec2 g = vec2(q.z + q.x * .6 * sign(q.z), q.y) / .034; g.x += .5 * mod(floor(g.y), 2.); g = (fract(g) - .5) * .034; float bu = 1. - smoothstep(.0030, .0030 + pw, length(g * vec2(1.25, .8)));
    float seam = fr * step(q.y, .345) * LINE(q.z, .0016); diffuseColor.rgb *= 1. - .6 * seam; vec3 gold = vec3(.86, .52, .13); float k = bu * .75;
    k = max(k, fr * step(.330, q.y) * LINE(v - .0085, .0022)); k = max(k, fr * step(q.y, .345) * LINE(az - .0085, .0018)); k = max(k, LINE(q.y - .064 - .03 * (1. - smoothstep(0., .10, q.x)), .0024));
    k = max(k, fr * step(.080, az) * step(az, .135) * LINE(q.y - .218, .0030)); vec2 b = vec2(q.z - .0, (fract(q.y / .046) - .5) * .046); k = max(k, fr * step(q.y, .335) * (1. - smoothstep(.0062, .0062 + pw, length(b)))); diffuseColor.rgb = mix(diffuseColor.rgb, gold, k); }
  else if (vKind > 1.5) { // gamchha: red and white checks with a plain border at the ends
    vec2 c = vec2(az * 1.05 + q.x * .25, q.y + q.x * .15) / .0165; vec2 h = step(.52, fract(c)); float k = h.x * .5 + h.y * .5; float end = q.z > 0. ? .165 : .235; vec3 red = vec3(.60, .025, .03), white = vec3(.86, .80, .70); vec3 t = mix(red, white, k * .92); t = mix(t, red, step(q.y, end)); t = mix(t, white, step(q.y, end) * max(LINE(q.y - end + .010, .0025), LINE(q.y - end + .020, .0012))); diffuseColor.rgb = t; }
  else if (vKind > .5) { // pagri: rolls of cloth with a zari thread in each and shade in the creases
    vec3 h = vec3(-q.z, q.y - ${NECK[1].toFixed(4)}, q.x - ${NECK[0].toFixed(4)}) / ${HEAD.toFixed(3)} + vec3(0., 1.475, -.005); float b = (h.y - .20 * h.z - .32 * abs(h.x) * smoothstep(-.03, .06, h.z)) * 118. + .5 * sin(atan(h.x, h.z) * 2.); float r = abs(sin(b));
    diffuseColor.rgb *= mix(.42, 1.08, smoothstep(.0, .55, r)); float u = fract(b / 3.14159265); float fw = fwidth(b) / 3.14 + .02; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .60, .14), .85 * (1. - smoothstep(.045, .045 + fw, abs(u - .70)))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .02, .05), .9 * (1. - smoothstep(.05, .05 + fw, abs(u - .84)))); }
  else if (vKind > .1) { float t = q.y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .60, .14), max(LINE(t - .545, .004), max(LINE(t - .565, .0015), LINE(t - .525, .0015)))); }
`;
const cloth = (blink) => (s) => {
  s.uniforms.blink = blink; s.vertexShader = 'attribute float kind; varying float vKind; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKind = kind; vRest = position;');
  s.fragmentShader = 'uniform float blink; varying float vKind; varying vec3 vRest;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec4 fc = texture2D(map, vMapUv); if (vKind > 5.5) fc = mix(fc, texture2D(map, vMapUv + vec2(${(FW / (FW * 2 + 32)).toFixed(6)}, 0.)), blink); diffuseColor *= fc;`).replace('#include <color_fragment>', `#include <color_fragment>\n{ ${PATTERN} }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (vKind > 5.5) roughnessFactor = .52;');
};

export function buildDriver(P, body) {
  const root = new THREE.Group(); root.position.set(...AT); root.scale.setScalar(SIZE); body.add(root);
  const PARTS = [['dHead', '#ffffff', 6], ['dHair', '#120c0a', 5.9], ['dTash', '#100a08', 5.9], ['dHands', SKIN, 5.9], ['dPagri', '#e4560c', 1], ['dTail', '#e4560c', .3], ['dKurta', '#efe4cc', 4], ['dSadri', '#14503f', 3], ['dGamchha', '#ffffff', 2], ['dPajama', '#e6dcc6', 5], ['dShoes', '#5a2f16', 5.9]];
  let nv = 0, ni = 0, v = 0, ii = 0; for (const [k] of PARTS) { nv += P[k].attributes.position.count; ni += P[k].index.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), kind = new Float32Array(nv), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), c = new THREE.Color(), o = [], TW = FW * 2 + 32;
  for (const [k, hue, kd] of PARTS) {
    const g = P[k], a = g.attributes.position.array, n = g.attributes.position.count, ix = g.index.array; pos.set(a, v * 3); nor.set(g.attributes.normal.array, v * 3); for (let e = 0; e < ix.length; e++) I[ii++] = ix[e] + v;
    for (let e = 0; e < n; e++) {
      const x = a[e * 3], y = a[e * 3 + 1], z = a[e * 3 + 2], u = v + e; c.set(hue); kind[u] = kd;
      if (k === 'dHead') { const hx = -z / HEAD, hy = (y - NECK[1]) / HEAD + 1.475, hz = (x - NECK[0]) / HEAD - .005, side = clamp((hx - X0) / (X1 - X0), .03, .97), back = hx < 0 ? .03 : .97; uv[u * 2] = (hz < -.012 ? back : side) * FW / TW; uv[u * 2 + 1] = clamp((hy - Y0) / (Y1 - Y0), .01, .99); } else { uv[u * 2] = 1 - 12 / TW; uv[u * 2 + 1] = .5; }
      if (k === 'dShoes' && y < -.555) c.set('#1a0f0a');
      col.set([c.r, c.g, c.b], u * 3); o.length = 0; weigh(k, x, y, z, o); o.sort((p, q) => q[1] - p[1]); let s = 0; for (const [, w] of o) s += w; for (let j = 0; j < Math.min(4, o.length); j++) { si[u * 4 + j] = o[j][0]; sw[u * 4 + j] = o[j][1] / s; }
    }
    v += n;
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, n, nz] of [['position', pos, 3], ['normal', nor, 3, true], ['color', col, 3], ['uv', uv, 2], ['kind', kind, 1], ['skinIndex', si, 4], ['skinWeight', sw, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!nz)); g.setIndex(new THREE.BufferAttribute(I, 1));

  /* joints; at rest nothing is turned */
  const J = [V(0, .06, 0), V(.01, .26, 0), arr(NECK)], par = [-1, 0, 1]; for (const s of [1, -1]) { J.push(arr(ARM[s].S), arr(ARM[s].E), arr(ARM[s].W)); par.push(1, J.length - 3, J.length - 2); } J.push(V(-.115, .820, -.055), V(-.155, .660, -.070)); par.push(2, 9);
  const bones = J.map((p, i) => { const b = new THREE.Bone(); b.position.copy(p); if (par[i] >= 0) b.position.sub(J[par[i]]); return b; }); bones.forEach((b, i) => par[i] >= 0 && bones[par[i]].add(b));
  const face = tex(paintFace(), { wrap: false }), blink = { value: 0 }; face.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: face, vertexColors: true, roughness: .84 }); m.onBeforeCompile = cloth(blink);
  const man = new THREE.SkinnedMesh(g, m); man.castShadow = man.receiveShadow = true; man.frustumCulled = false; root.add(man); man.add(bones[0]); man.updateMatrixWorld(true); man.bind(new THREE.Skeleton(bones));

  /* small things he wears: marigolds, an earring, a watch and the red thread of the puja */
  const brass = new THREE.MeshStandardMaterial({ color: '#f0b53c', metalness: 1, roughness: .24 }), put = (geo, mat, b, at, turn) => { const q = new THREE.Mesh(geo, mat); q.position.copy(at).sub(J[b]); if (turn) q.quaternion.copy(turn); q.castShadow = q.receiveShadow = true; bones[b].add(q); return q; };
  const mala = []; for (let i = 0; i <= 26; i++) { const a = (i / 26 - .5) * TAU * .97, k = (1 + Math.cos(a)) / 2, z = Math.sin(a) * (.092 + .020 * Math.sin(k * Math.PI)), y = .628 - .345 * k ** 1.25, x = -.050 + .243 * Math.min(1, k * 1.9) ** .8 + .016 * k; mala.push([x - J[1].x, y - J[1].y, z]); }
  bones[1].add(garlands([{ r: .0215, cols: ['#ff8a00', '#ff8a00', '#ffb400', '#ffb400', '#fff3dc'], pts: mala }], 1.35, true));
  for (const s of [1, -1]) put(new THREE.TorusGeometry(.0085, .0020, 8, 20), brass, 2, V(NECK[0] - .004, .695, s * .0905));
  const cuff = (s, t, r, h, mat) => { const E = arr(ARM[s].E), W = arr(ARM[s].W), d = W.clone().sub(E).normalize(); return put(new THREE.CylinderGeometry(r * .98, r, h, 28, 1), mat, B.arm[s] + 1, W.clone().addScaledVector(d, t), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); };
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe3e6', metalness: 1, roughness: .22 }); cuff(1, -.034, .0272, .013, steel); cuff(1, -.052, .0305, .006, new THREE.MeshStandardMaterial({ color: '#c4101c', roughness: .7 })); cuff(-1, -.036, .0305, .009, new THREE.MeshStandardMaterial({ color: '#c4101c', roughness: .7 }));
  { const E = arr(ARM[1].E), W = arr(ARM[1].W), d = W.clone().sub(E).normalize(), out = V(.25, .55, .80).addScaledVector(d, -V(.25, .55, .80).dot(d)).normalize(), at = W.clone().addScaledVector(d, -.034).addScaledVector(out, .0265), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out); put(new THREE.CylinderGeometry(.0155, .0165, .008, 28), brass, 4, at, turn); put(new THREE.CylinderGeometry(.0128, .0128, .0010, 28), new THREE.MeshStandardMaterial({ color: '#f7f2e4', roughness: .2 }), 4, at.clone().addScaledVector(out, .0043), turn); }
  for (const b of bones) mergeStill(b, bones);

  /* the steering wheel: a dished three-spoke wheel, its rim bound in red and gold for the festival */
  const post = new THREE.Group(), wheel = new THREE.Group(), add = (geo, mat, at, par = wheel) => { const q = new THREE.Mesh(geo, mat); if (at) q.position.set(...at); q.castShadow = q.receiveShadow = true; par.add(q); return q; }; post.position.set(AT[0] + C[0] * SIZE, AT[1] + C[1] * SIZE, 0); post.scale.setScalar(SIZE); post.rotation.z = TILT; body.add(post); post.add(wheel);
  const black = new THREE.MeshPhysicalMaterial({ color: '#141314', roughness: .42, clearcoat: .5 }), chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ea', roughness: .14, metalness: 1 }), red = new THREE.MeshPhysicalMaterial({ color: '#c0121e', roughness: .35, clearcoat: .7 });
  add(new THREE.CylinderGeometry(.021, .024, .44, 16), black, [0, -.27, 0], post); add(new THREE.CylinderGeometry(.034, .030, .05, 20), chrome, [0, -.075, 0], post);
  const at = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r); add(new THREE.TorusGeometry(R, .0150, 14, 72).rotateX(Math.PI / 2), black);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + Math.PI + i / 3 * TAU, sp = new THREE.CatmullRomCurve3([at(a, .030, -.040), at(a, .09, -.034), at(a, .150, -.012), at(a, R, 0)]); add(new THREE.TubeGeometry(sp, 14, .0072, 8).scale(1, 1, 1), chrome);
    for (const [off, w, mat] of [[-.17, .055, brass], [-.02, .20, red], [.17, .055, brass]]) add(new THREE.TorusGeometry(R, .0163, 12, 14, w).rotateX(Math.PI / 2).rotateY(a + off - Math.PI / 2 + w / 2 + (mat === red ? 0 : 0)), mat);
  }
  add(new THREE.CylinderGeometry(.036, .044, .030, 28), black, [0, -.034, 0]); add(new THREE.SphereGeometry(.030, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, .5, 1), red, [0, -.020, 0]); add(new THREE.TorusGeometry(.031, .0030, 8, 32).rotateX(Math.PI / 2), brass, [0, -.019, 0]); mergeStill(wheel); mergeStill(post, [wheel]);

  /* ---------- driving ---------- */
  const axle = arr(N), hub = arr(C), q0 = new THREE.Quaternion(), qa = new THREE.Quaternion(), qf = new THREE.Quaternion(), inv = new THREE.Quaternion(), qw = new THREE.Quaternion(), u1 = V(), u2 = V(), S = V(), W = V(), E = V(), rest = Object.fromEntries([1, -1].map((s) => [s, { a: arr(ARM[s].E).sub(arr(ARM[s].S)).normalize(), f: arr(ARM[s].W).sub(arr(ARM[s].E)).normalize() }]));
  let yaw = 0, nod = 0, near = 0;
  /* time in seconds; go: 0 standing to 1 driving; gate: 0 to 1 as the procession reaches the villagers. Returns how far the wheel is turned */
  function update(time, go, gate, dt = 0) {
    const steer = (.30 * Math.sin(time * .83) + .15 * Math.sin(time * 1.9 + 1.2) + .05 * Math.sin(time * 5.3)) * (.25 + .75 * go); wheel.rotation.y = steer; qw.setFromAxisAngle(axle, steer);
    const jolt = (Math.sin(time * 7.3) * .5 + Math.sin(time * 11.9) * .35) * go, chest = bones[1], head = bones[2];
    chest.rotation.set(steer * .10 + Math.sin(time * 2.3) * .010 * go, -steer * .14, jolt * .012 + Math.sin(time * 1.6) * .005);
    // he watches the road, then turns to the people beside it with a nod, and now and then looks back over the other shoulder
    const c = (time + 7.6) % 13, k = sst(c, 6.6, 7.4) * (1 - sst(c, 10.2, 11)), m2 = sst(c, 2.6, 3.1) * (1 - sst(c, 3.9, 4.5)), want = -.95 * k * (1 - gate * .55) + .42 * m2 * (1 - gate) + steer * .22 - .10, wn = (k * Math.max(0, Math.sin((c - 7.4) * 4.4)) * (c < 9.2 ? 1 : 0)) * -.15 - .03;
    const e = dt ? 1 - Math.exp(-dt * 7) : 1; yaw += (want - yaw) * e; nod += (wn - nod) * e; near = k; head.rotation.set(-chest.rotation.x * .8, yaw - chest.rotation.y, nod - jolt * .020, 'YZX');
    const b = (time * .29) % 1, b2 = (time * .29 + .93) % 1; blink.value = Math.max(0, 1 - Math.abs(b - .5) / .022, (Math.floor(time * .29) % 3 === 0) ? 1 - Math.abs(b2 - .5) / .022 : 0);
    const wind = .10 + .32 * go; bones[9].rotation.set(Math.sin(time * 3.1) * .10 * go, 0, -wind * (.55 + .30 * Math.sin(time * 4.3))); bones[10].rotation.set(Math.sin(time * 3.1 - .8) * .16 * go, Math.sin(time * 5.2) * .2 * go, -wind * (.8 + .55 * Math.sin(time * 4.3 - .9)));
    // hands ride on the wheel; shoulders move with the chest; elbows are worked out between them
    chest.updateMatrix(); for (const s of [1, -1]) {
      const n = B.arm[s]; S.copy(bones[n].position).applyMatrix4(chest.matrix).add(bones[0].position); W.copy(arr(ARM[s].W)).sub(hub).applyQuaternion(qw).add(hub); E.fromArray(elbow(S.toArray(), W.toArray(), s)); u1.copy(E).sub(S).normalize(); u2.copy(W).sub(E).normalize();
      qa.setFromUnitVectors(rest[s].a, u1); qf.setFromUnitVectors(rest[s].f, u2); inv.copy(chest.quaternion).invert(); bones[n].quaternion.copy(inv).multiply(qa); bones[n + 1].quaternion.copy(qa).invert().multiply(qf); bones[n + 2].quaternion.copy(qf).invert().multiply(qw);
    }
    return steer;
  }
  update(0, 1, 0); return { root, post, wheel, update, bones, get looking() { return near; } };
}
