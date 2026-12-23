import * as THREE from 'three';

/* A walk around Belhi Pokhar, drawn like a Mithila painting:
   flat pigment, ink outlines, patterned fills. Six stops stand on the bank. */
const INK = 0x1b0b1c, R = 46, POND = 38, STEP = Math.PI / 3, TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };

/* sky top, horizon, water, ground, camera radius, camera height, look height, side of the object (+1 right) */
const LOOK = [
  { top: '#2e0b4f', low: '#ee4a7b', water: '#8d2468', land: '#7b2d4e', r: 16, h: 4.2, y: 6.4, side: 1, light: 1 },
  { top: '#f59a00', low: '#ffdd6e', water: '#e98a1f', land: '#b5532a', r: 29, h: 5.6, y: 3.9, side: -1, light: 1 },
  { top: '#0d7a5a', low: '#b4e08a', water: '#2f9c74', land: '#3f7d3a', r: 26, h: 4.8, y: 6.2, side: 1, light: 1 },
  { top: '#7d0016', low: '#e52a2e', water: '#a80f22', land: '#6d0f1e', r: 23, h: 6.0, y: 7.2, side: -1, light: 1 },
  { top: '#0c0428', low: '#4b1470', water: '#2a0c50', land: '#2a1140', r: 29, h: 5.4, y: 5.4, side: 1, light: .75 },
  { top: '#ff7f98', low: '#ffd9a6', water: '#ee8f8f', land: '#b2566b', r: 6, h: 5.2, y: 6.0, side: -1, light: 1 },
].map((s) => ({ ...s, top: new THREE.Color(s.top), low: new THREE.Color(s.low), water: new THREE.Color(s.water), land: new THREE.Color(s.land) }));

/* ---------- painted textures ---------- */
function pattern(kind, bg, fg, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = g.fillStyle = fg; g.lineWidth = 5; g.lineCap = 'round';
  if (kind === 'scale') for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) {
    const x = i * 64 + (j & 1 ? 32 : 0) + 32, y = j * 64;
    for (const r of [32, 20]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI); g.stroke(); }
    g.beginPath(); g.arc(x, y + 8, 4, 0, TAU); g.fill();
  }
  if (kind === 'hatch') { g.lineWidth = 4; for (let i = -256; i < 512; i += 21.333) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); } }
  if (kind === 'petal') for (let i = 0; i < 4; i++) {
    const x = i * 64 + 32;
    for (const s of [1, .55]) { g.beginPath(); g.moveTo(x - 30 * s, 190); g.quadraticCurveTo(x - 30 * s, 90 + (1 - s) * 90, x, 56 + (1 - s) * 110); g.quadraticCurveTo(x + 30 * s, 90 + (1 - s) * 90, x + 30 * s, 190); g.stroke(); }
    g.beginPath(); g.arc(x, 26, 8, 0, TAU); g.arc(x + 32, 230, 8, 0, TAU); g.fill();
    if (!i) for (const y of [8, 44, 200, 250]) g.fillRect(0, y, 256, 4);
  }
  if (kind === 'leaf') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate((i * 3 + j * 5) % 7);
    g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, -22, 26, 0); g.quadraticCurveTo(0, 22, -26, 0); g.moveTo(-26, 0); g.lineTo(20, 0); g.stroke(); g.restore();
  }
  if (kind === 'dots') for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i * 42.67 + 21, j * 42.67 + 21, j & 1 ? 6 : 11, 0, TAU); j & 1 ? g.fill() : g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function aripan() { // rice-paste floor drawing
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 7;
  const petals = (n, a, b, w) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); for (const s of [1, .6]) { g.beginPath(); g.moveTo(0, -a); g.quadraticCurveTo(w * s, -(a + b) / 2, 0, -a - (b - a) * s); g.quadraticCurveTo(-w * s, -(a + b) / 2, 0, -a); g.stroke(); } g.restore(); } };
  for (const r of [120, 134, 268, 282, 400, 416, 488]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  petals(8, 20, 114, 46); petals(16, 140, 262, 44); petals(28, 288, 394, 36);
  for (let i = 0; i < 48; i++) { g.beginPath(); g.arc(Math.cos(i / 48 * TAU) * 452, Math.sin(i / 48 * TAU) * 452, i % 2 ? 8 : 15, 0, TAU); i % 2 ? g.fill() : g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,220,120,.9)'); q.addColorStop(.3, 'rgba(255,150,40,.35)'); q.addColorStop(1, 'rgba(255,110,20,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function createWorld(canvas, still) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 26, 82);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb08090, 2.1);
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.9);
  scene.add(hemi, sun, sun.target);

  /* ---------- materials ---------- */
  const ramp = new THREE.DataTexture(new Uint8Array([130, 205, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const mats = new Map(), inks = new Map();
  const toon = (color, map = null) => {
    const k = color + (map ? map.uuid : '');
    if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color: map ? 0xffffff : color, map, gradientMap: ramp, side: THREE.DoubleSide }));
    return mats.get(k);
  };
  const ink = (w) => {
    if (!inks.has(w)) {
      const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
      m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); };
      m.customProgramCacheKey = () => 'ink' + w;
      inks.set(w, m);
    }
    return inks.get(w);
  };
  const flat = (color, map = null, extra = {}) => new THREE.MeshBasicMaterial({ color, map, side: THREE.DoubleSide, ...extra });
  /* solid with an ink outline */
  function put(parent, geo, color, { map = null, at = [0, 0, 0], rot = [0, 0, 0], scale = 1, line = .06 } = {}) {
    const m = new THREE.Mesh(geo, toon(color, map));
    if (line) m.add(new THREE.Mesh(geo, ink(line)));
    m.position.set(...at); m.rotation.set(...rot);
    Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
    parent.add(m); return m;
  }
  const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const glow = new THREE.PointsMaterial({ map: glowTex(), size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const glowPoints = (list, size) => { const m = glow.clone(); if (size) m.size = size; const p = new THREE.Points(new THREE.BufferGeometry().setFromPoints(list), m); p.frustumCulled = false; return p; };

  /* ---------- sky ---------- */
  const U = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, water: { value: new THREE.Color() }, time: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, low; varying vec3 p;
      void main(){ float h = clamp(normalize(p).y * 1.9, 0., 1.); gl_FragColor = vec4(mix(low, top, smoothstep(.0, 1., h)), 1.);
      #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1; scene.add(sky);

  /* ---------- pond: rows of painted ripples ---------- */
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND + 1, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: U,
    vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `uniform vec3 water, low; uniform float time; varying vec3 w;
      void main(){
        float d = distance(w, cameraPosition);
        float r = length(w.xz), a = atan(w.x, w.z);
        float row = r * .62 - time * .12, id = floor(row);
        float x = a * floor(8. + max(id, 0.) * 1.6 + 6.) + id * 1.7 + time * .15;
        float y = fract(row) - .5 + .17 * sin(x);
        float lw = .035 + fwidth(row) * .6;
        float line = (1. - smoothstep(lw * .5, lw, abs(y))) * step(-.25, sin(x * .5 + id * 2.3));
        vec3 c = mix(water, mix(low, vec3(1.), .45), line * .7 * (1. - smoothstep(18., 48., d)));
        c = mix(c, low, smoothstep(26., 82., d) * .8);
        gl_FragColor = vec4(c, .8);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(water);

  /* ---------- bank and ghat steps ---------- */
  const landMat = new THREE.MeshToonMaterial({ gradientMap: ramp });
  const land = new THREE.Mesh(new THREE.RingGeometry(POND + 4.5, 170, 96).rotateX(-Math.PI / 2), landMat); land.position.y = .9; scene.add(land);
  const stepTex = pattern('petal', '#f4d9b4', '#8f1830', 60, 1);
  [[POND, .3], [POND + 1.5, .6], [POND + 3, .9]].forEach(([r, y], i) => {
    const tread = new THREE.Mesh(new THREE.RingGeometry(r, r + 1.6, 96).rotateX(-Math.PI / 2), toon(i & 1 ? 0xe8b07c : 0xf4cf9c)); tread.position.y = y;
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .3, 96, 1, true), toon(0, stepTex)); riser.position.y = y - .15;
    const edge = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 4, 120).rotateX(Math.PI / 2), flat(INK)); edge.position.y = y;
    scene.add(tread, riser, edge);
  });

  const groups = LOOK.map((_, i) => {
    const g = new THREE.Group(), a = i * STEP;
    g.position.set(Math.sin(a) * R, .9, -Math.cos(a) * R); g.rotation.y = -a; scene.add(g); return g;
  });
  const [temple, kalash, bel, devi, aarti, dawn] = groups;
  const anim = [];

  /* ================= 0. temple ================= */
  {
    const t = new THREE.Group(); t.position.z = -5; temple.add(t);
    const wall = pattern('scale', '#ffc62b', '#c4141f', 2, 2), band = pattern('petal', '#fff4e0', '#c4141f', 3, 1), roof = pattern('hatch', '#e8246b', '#ffd9e6', 5, 4);
    put(t, new THREE.BoxGeometry(13, .8, 10), 0xf4cf9c, { at: [0, .4, 0] });
    put(t, new THREE.BoxGeometry(11, .8, 8.4), 0, { map: band, at: [0, 1.2, 0] });
    put(t, new THREE.BoxGeometry(6.6, 5, 5.6), 0, { map: wall, at: [0, 4.1, -.6] });
    put(t, new THREE.BoxGeometry(7.8, .7, 6.8), 0, { map: band, at: [0, 6.9, -.6] });
    const sh = put(t, lathe([[3.7, 0], [3.75, 1], [3.5, 2.6], [2.9, 4.4], [2, 6], [1.1, 7.1], [.7, 7.5]], 8), 0, { map: roof, at: [0, 7.2, -.6], rot: [0, Math.PI / 8, 0], line: .08 });
    for (const y of [1.6, 3.4, 5.1]) put(t, new THREE.TorusGeometry([3.7, 3.35, 2.6][Math.round((y - 1.6) / 1.75)], .16, 8, 8).rotateX(Math.PI / 2), 0xffc62b, { at: [0, 7.2 + y, -.6], rot: [0, Math.PI / 8, 0], line: .05 });
    put(t, lathe([[0, 0], [1, .1], [1.15, .45], [.8, .8], [.35, 1], [.6, 1.35], [.45, 1.75], [.12, 2.1], [0, 2.8]], 20), 0xffc62b, { at: [0, 14.6, -.6] });
    // porch
    for (const x of [-3.9, -1.75, 1.75, 3.9]) put(t, lathe([[.42, 0], [.42, .3], [.27, .5], [.27, 3.6], [.45, 3.9], [.45, 4.2]], 14), x > 0 ^ Math.abs(x) > 2 ? 0x0f7f6b : 0xc4141f, { at: [x, 1.6, 3.3] });
    put(t, new THREE.BoxGeometry(9.2, .7, 2.6), 0, { map: band, at: [0, 6.1, 3] });
    // door with inner light
    const door = new THREE.Shape(); door.moveTo(-1.15, 0); door.lineTo(-1.15, 2.3); door.quadraticCurveTo(-1.1, 3.5, 0, 3.9); door.quadraticCurveTo(1.1, 3.5, 1.15, 2.3); door.lineTo(1.15, 0);
    const frame = new THREE.Mesh(new THREE.ShapeGeometry(door), flat(INK)); frame.scale.set(1.22, 1.1, 1); frame.position.set(0, 1.6, 2.24); t.add(frame);
    const lit = new THREE.Mesh(new THREE.ShapeGeometry(door), flat(0xffe48a)); lit.position.set(0, 1.6, 2.28); t.add(lit);
    t.add(glowPoints([V(0, 3.4, 2.6)], 11), glowPoints([-5.8, -4.6, 4.6, 5.8].map((x) => V(x, 1.9, 4.2)), 2.6));
    // flag
    const pole = put(t, new THREE.CylinderGeometry(.06, .06, 4, 8), 0xffc62b, { at: [0, 18.4, -.6], line: .03 });
    const fg = new THREE.PlaneGeometry(3.4, 1.7, 14, 1), base = fg.attributes.position.array.slice();
    for (let i = 0; i < fg.attributes.position.count; i++) { const u = (base[i * 3] + 1.7) / 3.4; base[i * 3 + 1] *= 1 - u; }
    const flag = new THREE.Mesh(fg, flat(0xe2182b)); flag.position.set(1.75, 19.4, -.6); t.add(flag);
    anim.push((s) => { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + 1.7; p.setXYZ(i, base[i * 3], base[i * 3 + 1] + Math.sin(x * 1.5 - s * 4) * .1 * x, Math.sin(x * 1.8 - s * 5) * .22 * x); } p.needsUpdate = true; });
    // steps down to the water
    for (let i = 0; i < 3; i++) put(temple, new THREE.BoxGeometry(6, .32, 1.3), i & 1 ? 0xffc62b : 0xf4cf9c, { at: [0, .15 - i * .32, 2.4 + i * 1.2], line: .04 });
  }

  /* ================= 1. kalash ================= */
  {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6.4, 64).rotateX(-Math.PI / 2), flat(0xffffff, aripan(), { transparent: true, blending: THREE.NormalBlending }));
    floor.position.set(0, .04, 0); kalash.add(floor);
    const pot = lathe([[.9, 0], [1.5, .25], [2.15, 1], [2.3, 1.9], [1.95, 2.8], [1.15, 3.35], [.95, 3.6], [1, 3.8], [1.45, 4.05], [1.4, 4.2], [1.05, 4.15]]);
    const paint = pattern('petal', '#d3122a', '#ffd34d', 4, 1.6), clay = pattern('petal', '#c65a24', '#fff0d0', 4, 1.6);
    const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.quadraticCurveTo(.62, 1.1, 0, 2.7); leafS.quadraticCurveTo(-.62, 1.1, 0, 0);
    const leafG = new THREE.ExtrudeGeometry(leafS, { depth: .06, bevelEnabled: false });
    const make = (map, parent) => {
      const k = new THREE.Group(); put(k, pot, 0, { map });
      for (let i = 0; i < 9; i++) { const p = new THREE.Group(); p.rotation.y = i / 9 * TAU; p.position.y = 4; put(p, leafG, i & 1 ? 0x0f8a4d : 0x0b6b43, { at: [0, 0, .75], rot: [1.02, 0, 0], line: .045 }); k.add(p); }
      put(k, new THREE.SphereGeometry(1.05, 28, 20), 0x9c5a2a, { at: [0, 5.1, 0], scale: [1, 1.18, 1] });
      put(k, new THREE.ConeGeometry(.35, .9, 12), 0x7b4420, { at: [0, 6.55, 0], line: .05 });
      put(k, new THREE.CylinderGeometry(1.1, 1.16, .6, 28, 1, true), 0xe2182b, { at: [0, 4.9, 0], line: .05 });
      parent.add(k); return k;
    };
    const main = make(paint, kalash); main.position.y = .5;
    put(kalash, new THREE.CylinderGeometry(2.3, 2.6, .5, 40), 0x6b3a1e, { at: [0, .25, 0] });
    anim.push((s) => { main.rotation.y = s * .25; });
    [[-6.6, -3, .5], [-9.6, -5.4, .46], [-12.6, -7, .42], [6.6, -3, .5], [9.6, -5.4, .46], [12.6, -7, .42]].forEach(([x, z, s]) => { const k = make(clay, kalash); k.position.set(x, 0, z); k.scale.setScalar(s); });
    // barley shoots
    const sh = new THREE.InstancedMesh(new THREE.ConeGeometry(.05, 1.1, 5), toon(0x2ea043), 170), o = new THREE.Object3D();
    for (let i = 0; i < 170; i++) { const a = rnd(TAU), r = rnd(3.5, 2.65); o.position.set(Math.cos(a) * r, .5, Math.sin(a) * r); o.rotation.set(rnd(.3, -.3), 0, rnd(.3, -.3)); o.scale.setScalar(rnd(1.2, .6)); o.updateMatrix(); sh.setMatrixAt(i, o.matrix); }
    kalash.add(sh);
  }

  /* ================= 2. bel tree ================= */
  {
    const bark = pattern('hatch', '#8a4b2a', '#3a1720', 3, 5), leaf = pattern('leaf', '#0d6b45', '#c9f08a', 3, 2), leaf2 = pattern('leaf', '#189255', '#073d2c', 3, 2);
    const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, 10);
    put(bel, tube([[0, -.2, -3], [.5, 3, -3], [-.4, 6, -3], [.2, 9.5, -3]], .85), 0, { map: bark });
    put(bel, tube([[-.2, 5, -3], [-2.2, 7.4, -2.4], [-4, 8.6, -2]], .42), 0, { map: bark });
    put(bel, tube([[-.1, 6, -3], [1.8, 8, -1.8], [3, 9.1, 0], [3.2, 9.2, 1.4]], .36), 0, { map: bark });
    [[0, 11.4, -3.4, 3.6], [-4, 9.8, -2.8, 2.8], [3.8, 10.6, -2, 2.9], [-2, 13.2, -3.4, 2.6], [2.4, 13.2, -3.4, 2.7], [-6, 8.4, -2.4, 1.7], [6, 9.4, -1.6, 1.8]].forEach(([x, y, z, r], i) => put(bel, new THREE.SphereGeometry(r, 28, 18), 0, { map: i & 1 ? leaf2 : leaf, at: [x, y, z], scale: [1, .82, .9], line: .09 }));
    // twin fruits, bound in red cloth
    const twin = new THREE.Group(); twin.position.set(1.7, 8.6, 1.8); bel.add(twin);
    put(twin, new THREE.CylinderGeometry(.06, .06, 1.8, 8), 0x5b3a1c, { at: [0, -.9, 0], line: .04 });
    for (const s of [-1, 1]) { put(twin, new THREE.SphereGeometry(1.12, 30, 22), 0xb9cf3a, { at: [s * .95, -2.7, 0] }); put(twin, new THREE.CylinderGeometry(.14, .22, .3, 8), 0x5b3a1c, { at: [s * .7, -1.62, 0], line: .04 }); }
    put(twin, new THREE.TorusGeometry(1.14, .26, 12, 44).rotateX(Math.PI / 2), 0xe2182b, { at: [0, -2.7, 0], scale: [1.9, 1.5, 1.06] });
    put(twin, new THREE.SphereGeometry(.36, 16, 12), 0xe2182b, { at: [0, -2.7, 1.3] });
    const tail = new THREE.Shape(); tail.moveTo(-.18, 0); tail.lineTo(.18, 0); tail.lineTo(.5, -2.3); tail.lineTo(.1, -2); tail.lineTo(-.34, -2.4);
    const tg = new THREE.ExtrudeGeometry(tail, { depth: .05, bevelEnabled: false });
    const t1 = put(twin, tg, 0xe2182b, { at: [0, -2.8, 1.34], rot: [0, 0, .22], line: .045 }), t2 = put(twin, tg, 0xc4141f, { at: [0, -2.8, 1.3], rot: [0, 0, -.3], line: .045 });
    anim.push((s) => { twin.rotation.z = Math.sin(s * 1.1) * .06; t1.rotation.z = .22 + Math.sin(s * 2) * .06; t2.rotation.z = -.3 + Math.sin(s * 1.7 + 1) * .06; });
  }

  /* ================= 3. the eyes open ================= */
  const eyes = [];
  let burst, halo1, halo2;
  {
    const f = new THREE.Group(); f.position.set(0, 7, 0); devi.add(f);
    const layer = (shape, color, z, parent = f, map = null, edge = .07) => {
      const g = new THREE.ShapeGeometry(shape, 32), m = new THREE.Mesh(g, flat(color, map)); m.position.z = z; parent.add(m);
      if (edge) { const p = shape.getPoints(40).map((q) => V(q.x, q.y, 0)); const c = new THREE.CatmullRomCurve3(p, true, 'centripetal'); m.add(new THREE.Mesh(new THREE.TubeGeometry(c, 160, edge, 5, true), flat(INK))); }
      return m;
    };
    const petalS = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, h * .3, w * .8, h * .75, 0, h); s.bezierCurveTo(-w * .8, h * .75, -w, h * .3, 0, 0); return s; };
    const disc = (rx, ry = rx) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, ry, 0, TAU); return s; };
    const ringOf = (n, r, w, h, cols, z) => { const g = new THREE.Group(); g.position.z = z; for (let i = 0; i < n; i++) { const p = new THREE.Group(); p.rotation.z = i / n * TAU; layer(petalS(w, h), cols[i % cols.length], (i % 2) * .05, p).position.y = r; layer(petalS(w * .45, h * .55), '#fff4e0', (i % 2) * .05 + .03, p, null, .035).position.y = r + h * .12; g.add(p); } f.add(g); return g; };
    halo1 = ringOf(24, 5.2, .72, 2.2, ['#ffc62b', '#e8246b'], -1.6);
    halo2 = ringOf(18, 3.9, .74, 1.9, ['#0f7f6b', '#ff8a1f'], -1.1);
    layer(disc(4.4), '#4a0720', -.95);
    layer(disc(3.25, 3.5), INK, -.6).position.y = -.1; // hair
    // silver crown
    const crown = new THREE.Group(); crown.position.set(0, .9, -.35); f.add(crown);
    const silver = pattern('dots', '#f3f1f7', '#b0305a', .6, .6);
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) { const p = new THREE.Group(); p.rotation.z = -i * .34; p.position.z = .1 * (3 - Math.abs(i)); layer(petalS(.95, 4.3 - Math.abs(i) * .34), '#fff', 0, p, silver); layer(disc(.26), '#e2182b', .05, p, null, .05).position.y = 3 - Math.abs(i) * .28; crown.add(p); }
    // face
    const face = new THREE.Shape(); face.moveTo(0, -3.1); face.bezierCurveTo(1.5, -3, 2.65, -1.4, 2.65, .3); face.bezierCurveTo(2.65, 1.9, 1.5, 2.3, 0, 2.3); face.bezierCurveTo(-1.5, 2.3, -2.65, 1.9, -2.65, .3); face.bezierCurveTo(-2.65, -1.4, -1.5, -3, 0, -3.1);
    layer(face, '#ffc02e', .1);
    const fore = new THREE.Shape(); fore.moveTo(-2.55, 1.05); fore.quadraticCurveTo(0, 2.7, 2.55, 1.05); fore.lineTo(2.5, 1.75); fore.quadraticCurveTo(0, 3.5, -2.5, 1.75); layer(fore, '#fff', .3, f, silver);
    // eyes: long fish-shaped, as Mithila painters draw them
    const eyeS = new THREE.Shape(); eyeS.moveTo(-1.02, -.06); eyeS.quadraticCurveTo(0, .98, 1.12, .12); eyeS.quadraticCurveTo(0, -.78, -1.02, -.06);
    const stroke = (pts, w, parent, z) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0))), 30, w, 6), flat(INK, null, { transparent: true })); m.position.z = z; parent.add(m); return m; };
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 1.26, .1, .3); e.scale.x = s; f.add(e);
      const open = new THREE.Group(); e.add(open);
      layer(eyeS, '#fff', 0, open, null, .085);
      layer(disc(.4), '#7a1420', .03, open, null, .06).position.y = .04;
      layer(disc(.23), INK, .06, open, null, 0).position.y = .04;
      const gl = layer(disc(.09), '#fff', .09, open, null, 0); gl.position.set(.12 * s, .17, .09);
      const shut = stroke([[-1.02, 0], [-.4, -.32], [.35, -.32], [1.14, .1]], .085, e, .05);
      stroke([[-1.0, .72], [-.1, 1.06], [.8, .92], [1.3, .55]], .1, e, .02);
      eyes.push({ open, shut, d: 0 });
    }
    { // third eye
      const e = new THREE.Group(); e.position.set(0, 1.22, .36); e.rotation.z = Math.PI / 2; e.scale.setScalar(.52); f.add(e);
      layer(disc(1.25, .8), '#e2182b', -.02, e, null, .09);
      const open = new THREE.Group(); e.add(open);
      layer(eyeS, '#fff', .02, open, null, .1); layer(disc(.34), INK, .06, open, null, 0);
      eyes.push({ open, shut: stroke([[-1, 0], [1.1, 0]], .09, e, .05), d: .35 });
    }
    stroke([[.06, .2], [-.12, -.6], [-.4, -1.05], [-.1, -1.24], [.3, -1.1]], .065, f, .34);
    const lip = new THREE.Shape(); lip.moveTo(-.72, -1.78); lip.quadraticCurveTo(-.3, -1.55, 0, -1.68); lip.quadraticCurveTo(.3, -1.55, .72, -1.78); lip.quadraticCurveTo(0, -2.42, -.72, -1.78); layer(lip, '#d3122a', .32, f, null, .05);
    stroke([[-.7, -1.78], [0, -1.9], [.7, -1.78]], .035, f, .4);
    // nose ring and earrings
    const nath = new THREE.Mesh(new THREE.TorusGeometry(.62, .06, 10, 40), toon(0xffe9a8)); nath.position.set(-.95, -1.35, .5); f.add(nath); nath.add(new THREE.Mesh(nath.geometry, ink(.035)));
    put(f, new THREE.SphereGeometry(.13, 12, 10), 0xffffff, { at: [-.95, -1.97, .52], line: .035 });
    for (const s of [-1, 1]) { layer(disc(.72), '#0f7f6b', .2).position.set(s * 2.95, -.9, .2); layer(disc(.42), '#ffc62b', .25).position.set(s * 2.95, -.9, .25); for (const k of [-.4, 0, .4]) put(f, new THREE.SphereGeometry(.17, 10, 8), 0xffffff, { at: [s * 2.95 + k, -1.85, .3], line: .035 }); }
    // marigold garland
    const n = 74, mg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.36, 1), toon(0xffffff), n), mo = new THREE.InstancedMesh(mg.geometry, ink(.05), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const two = i >= 40, k = two ? (i - 40) / 33 : i / 39, x = (k - .5) * 2; o.position.set(x * (two ? 3 : 3.9), (two ? -4.1 : -5.4) + (two ? 2.6 : 4.1) * x * x, .8 + (two ? .2 : 0) - x * x * .5); o.rotation.set(rnd(3), rnd(3), 0); o.updateMatrix(); mg.setMatrixAt(i, o.matrix); mo.setMatrixAt(i, o.matrix); mg.setColorAt(i, c.set(i % 5 ? (two ? '#ff7a12' : '#ffb71c') : '#fff')); }
    mg.frustumCulled = mo.frustumCulled = false; f.add(mg, mo);
    anim.push((s) => { halo1.rotation.z = s * .05; halo2.rotation.z = -s * .07; });
    const pts = []; for (let i = 0; i < 130; i++) { const a = rnd(TAU); pts.push(V(Math.cos(a), Math.sin(a), rnd(.6))); }
    burst = glowPoints(pts, 1.7); burst.position.z = .6; f.add(burst);
    put(devi, new THREE.CylinderGeometry(4.4, 5, 1, 48), 0, { map: pattern('petal', '#ffc62b', '#c4141f', 10, 1), at: [0, .5, -.6] });
  }

  /* ================= 4. aarti lamp and bell ================= */
  const flames = [];
  const flameG = lathe([[0, 0], [.13, .07], [.17, .22], [.1, .5], [0, .85]], 10);
  const flameM = flat(0xffe27a, null, { fog: false }), coreM = flat(0xffffff, null, { fog: false });
  const bell = new THREE.Group(); let swing = 0;
  {
    const brass = 0xf2b32c;
    put(aarti, lathe([[0, 0], [2.6, 0], [2.6, .3], [1.5, .6], [.7, 1], [.35, 1.6], [.3, 2.4], [.55, 2.7], [.3, 3], [.28, 4], [.5, 4.3], [.28, 4.6], [.24, 6], [.45, 6.2], [.2, 6.5], [.2, 7.6], [.42, 7.8], [.15, 8.2], [0, 9]], 30), brass);
    const spots = [];
    [[2.9, 2.7, 13], [2.15, 4.4, 10], [1.45, 6.2, 7], [.85, 7.9, 5]].forEach(([r, y, n]) => {
      put(aarti, new THREE.TorusGeometry(r, .1, 8, 48).rotateX(Math.PI / 2), brass, { at: [0, y, 0], line: .05 });
      put(aarti, new THREE.CylinderGeometry(r, r * .3, .16, 40), 0xd98e14, { at: [0, y - .12, 0], line: .05 });
      for (let i = 0; i < n; i++) { const a = i / n * TAU + r; spots.push(V(Math.cos(a) * r, y + .1, Math.sin(a) * r)); put(aarti, lathe([[0, 0], [.2, .05], [.3, .22]], 12), brass, { at: [Math.cos(a) * r, y - .02, Math.sin(a) * r], line: .03 }); }
    });
    flames.push({ parent: aarti, spots, s: 1 });
    aarti.add(glowPoints(spots.map((p) => p.clone().add(V(0, .4, 0))), 2.7), glowPoints([V(0, 5.4, .5)], 19));
    // bell hangs from a post beside the lamp
    put(aarti, new THREE.CylinderGeometry(.16, .2, 9.6, 12), 0xc4141f, { at: [5.8, 4.8, -.6], line: .05 });
    put(aarti, new THREE.CylinderGeometry(.13, .13, 3.6, 12), 0xc4141f, { at: [4.4, 9.2, -.6], rot: [0, 0, Math.PI / 2], line: .05 });
    bell.position.set(3.9, 9.1, -.6); aarti.add(bell);
    put(bell, new THREE.CylinderGeometry(.04, .04, 1.4, 6), 0xffffff, { at: [0, -.7, 0], line: .025 });
    put(bell, lathe([[0, 0], [.35, -.05], [.62, -.4], [.72, -1], [.95, -1.55], [1.15, -1.7], [1.05, -1.72]], 28), brass, { at: [0, -1.3, 0] });
    put(bell, new THREE.SphereGeometry(.2, 12, 10), 0x8a4b12, { at: [0, -3.1, 0], line: .04 });
    // sparks
    const sp = []; for (let i = 0; i < 90; i++) sp.push(V(rnd(5, -5), rnd(15), rnd(4, -4)));
    const sparks = glowPoints(sp, .8); aarti.add(sparks);
    anim.push((s, dt) => { const p = sparks.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (.7 + (i % 5) * .22); if (y > 15) y = 1; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(s + i) * dt * .3); } p.needsUpdate = true; swing *= Math.exp(-dt * .7); bell.rotation.z = Math.sin(s * 5) * swing; });
  }

  /* ================= 5. dawn, lamps on the water ================= */
  const MAXD = 170; let lamps = 70, addDiya;
  {
    const sg = new THREE.Group(); sg.position.set(0, 10.5, -30); dawn.add(sg);
    const raysA = new THREE.Group(); sg.add(raysA);
    const ray = new THREE.Shape(); ray.moveTo(-.95, 0); ray.quadraticCurveTo(-.5, 2.4, 0, 4); ray.quadraticCurveTo(.5, 2.4, .95, 0);
    const rg = new THREE.ShapeGeometry(ray), noFog = { fog: false };
    for (let i = 0; i < 24; i++) { const p = new THREE.Group(); p.rotation.z = i / 24 * TAU; const m = new THREE.Mesh(rg, flat(i & 1 ? 0xffc62b : 0xe2182b, null, noFog)); m.position.y = 8; m.scale.y = i & 1 ? 1 : .72; p.add(m); raysA.add(p); }
    const cd = (r, c, z, map = null) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), flat(c, map, noFog)); m.position.z = z; sg.add(m); };
    cd(8.2, INK, .1); cd(8, 0xe8246b, .15); cd(6.9, INK, .2); cd(6.75, 0xffffff, .25, pattern('scale', '#ffc62b', '#e2182b', 5, 5)); cd(3.9, INK, .3); cd(3.75, 0xff6a2b, .35);
    anim.push((s) => { raysA.rotation.z = s * .04; });

    const a5 = 5 * STEP, bowlG = lathe([[0, 0], [.34, .04], [.6, .3], [.66, .42], [.5, .36], [0, .2]], 16);
    const bowls = new THREE.InstancedMesh(bowlG, toon(0xc65a24), MAXD), line = new THREE.InstancedMesh(bowlG, ink(.05), MAXD), fl = new THREE.InstancedMesh(flameG, flameM, MAXD);
    const g = glowPoints(Array.from({ length: MAXD }, () => V(0, -50, 0)), 3.2), o = new THREE.Object3D(), list = [];
    for (const m of [bowls, line, fl]) { m.frustumCulled = false; m.count = lamps; scene.add(m); } scene.add(g);
    const place = (r, a) => list.push({ r, a, k: rnd(9) });
    for (let i = 0; i < lamps; i++) place(rnd(POND - 2, 13), a5 + rnd(.62, -.62));
    anim.push((s) => {
      const p = g.geometry.attributes.position;
      list.forEach((d, i) => {
        const r = d.r + Math.sin(s * .2 + d.k) * .3, a = d.a + Math.sin(s * .13 + d.k * 2) * .02, y = Math.sin(s * 1.3 + d.k) * .05;
        o.position.set(Math.sin(a) * r, y, -Math.cos(a) * r); o.rotation.set(0, d.k, Math.sin(s + d.k) * .05); o.scale.setScalar(1.15); o.updateMatrix(); bowls.setMatrixAt(i, o.matrix); line.setMatrixAt(i, o.matrix);
        o.position.y = y + .42; o.scale.set(1.3, 1.3 + Math.sin(s * 9 + d.k * 5) * .2, 1.3); o.updateMatrix(); fl.setMatrixAt(i, o.matrix);
        p.setXYZ(i, o.position.x, y + .9, o.position.z);
      });
      bowls.instanceMatrix.needsUpdate = line.instanceMatrix.needsUpdate = fl.instanceMatrix.needsUpdate = p.needsUpdate = true;
    });
    addDiya = () => {
      if (list.length >= MAXD) list.splice(70, 1);
      place(rnd(17, 14), a5 + rnd(.02, -.24)); bowls.count = line.count = fl.count = list.length;
    };
  }

  /* ---------- between the stops: banana plants, bunting ---------- */
  const mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror);
  {
    const lf = new THREE.PlaneGeometry(1.5, 6, 4, 12), p = lf.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 3) / 6, w = Math.sin(Math.PI * Math.min(1, u * .94 + .06)) ** .6; p.setXYZ(i, p.getX(i) * w, Math.sin(u * 2) * 4.2, u * u * 4 + Math.abs(p.getX(i)) * .25); }
    lf.computeVertexNormals();
    const lt = pattern('hatch', '#1a9a55', '#0a5a38', 1, 3), trunk = lathe([[.5, 0], [.42, 2], [.3, 4.4]], 12), tt = pattern('hatch', '#9bbf4a', '#4d7a2a', 2, 3);
    const plant = () => { const g = new THREE.Group(); put(g, trunk, 0, { map: tt }); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(lf, toon(0, lt)); m.position.y = 4.1; m.rotation.y = i / 7 * TAU + .3; g.add(m); } return g; };
    const proto = plant(), poleP = new THREE.Group(); put(poleP, new THREE.CylinderGeometry(.12, .15, 8, 10), 0xe8246b, { at: [0, 4, 0], line: .05 }); put(poleP, new THREE.SphereGeometry(.32, 14, 10), 0xffc62b, { at: [0, 8.2, 0], line: .05 });
    const cols = ['#ffc62b', '#e8246b', '#0f7f6b', '#ffffff', '#ff7a12'], tri = new THREE.Shape(); tri.moveTo(-.4, 0); tri.lineTo(.4, 0); tri.lineTo(0, -.95);
    const flags = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri), flat(0xffffff), 6 * 2 * 15), o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
    const P = (a, r, y) => V(Math.sin(a) * r, y, -Math.cos(a) * r);
    for (let i = 0; i < 6; i++) {
      const m = (i + .5) * STEP;
      for (const [da, r, s] of [[-.2, 47, 1], [.2, 48, 1.1], [-.09, 53, 1.35], [.1, 55, 1.2], [-.3, 57, 1.3], [.31, 58, 1.35]]) { if (i === 5 && da > .15 && r < 50) continue; const g = proto.clone(); g.position.copy(P(m + da, r, .9)); g.scale.setScalar(s); g.rotation.y = rnd(6); scene.add(g); }
      const posts = (i === 5 ? [-.24, -.12, 0] : [-.24, 0, .24]).map((d) => m + d); // keeps the opening view clear behind the title
      posts.forEach((a) => { const g = poleP.clone(); g.position.copy(P(a, 42.5, .9)); scene.add(g); });
      for (let k = 0; k < 2; k++) for (let j = 0; j < 15; j++) {
        const t = (j + .5) / 15, q = P(posts[k] + (posts[k + 1] - posts[k]) * t, 42.5, 8.9 - Math.sin(t * Math.PI) * 1.6);
        o.position.copy(q); o.rotation.set(0, -posts[k], (t - .5) * .5); o.scale.setScalar(1); o.updateMatrix(); flags.setMatrixAt(n, o.matrix); flags.setColorAt(n++, c.set(cols[j % 5]));
      }
    }
    flags.frustumCulled = false; scene.add(flags);
    scene.updateMatrixWorld(true);
    for (const g of [temple, bel]) { const m = g.clone(true); mirror.add(m); m.position.y = .9; }
  }

  /* ---------- lotuses and fish ---------- */
  {
    const pg = new THREE.SphereGeometry(1, 12, 8).scale(.3, .1, .75).translate(0, 0, .6);
    const lotus = new THREE.Group();
    [[9, .25, 1, 0xe8246b], [8, .75, .85, 0xff79a8], [6, 1.15, .62, 0xffd3e2]].forEach(([n, tilt, s, c]) => { for (let i = 0; i < n; i++) { const h = new THREE.Group(); h.rotation.y = i / n * TAU + tilt; put(h, pg, c, { rot: [-tilt, 0, 0], scale: s, line: .035 }); lotus.add(h); } });
    put(lotus, new THREE.SphereGeometry(.2, 10, 8), 0xffc62b, { at: [0, .3, 0], line: .03 });
    const pad = new THREE.CircleGeometry(1.5, 32, .2, TAU - .5).rotateX(-Math.PI / 2), all = [];
    for (let i = 0; i < 22; i++) {
      const g = new THREE.Group(), a = (i + rnd(.8)) / 22 * TAU, r = rnd(35, 27);
      const p = new THREE.Mesh(pad, toon(0x0f8a4d)); p.position.set(.9, .03, .5); g.add(p); if (i % 3) g.add(lotus.clone());
      g.position.set(Math.sin(a) * r, .08, -Math.cos(a) * r); g.scale.setScalar(rnd(1.3, .8)); scene.add(g); all.push(g);
    }
    anim.push((s) => all.forEach((g, i) => { g.position.y = .08 + Math.sin(s + i) * .03; }));

    const fs = new THREE.Shape(); fs.moveTo(-1.5, 0); fs.quadraticCurveTo(-.4, 1.05, 1.1, .16); fs.lineTo(2, .75); fs.quadraticCurveTo(1.7, 0, 2, -.75); fs.lineTo(1.1, -.16); fs.quadraticCurveTo(-.4, -1.05, -1.5, 0);
    const fgeo = new THREE.ExtrudeGeometry(fs, { depth: .22, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -.11);
    [['#ff7a12', '#7a0f22', 0, 27, 0], ['#ffc62b', '#0f5f6b', -.13, 25, 2.1], ['#19b39a', '#fff', .2, 28, 4.2], ['#ffc62b', '#c4141f', 5 * STEP - .3, 20, 1], ['#e8246b', '#fff', 2 * STEP - .1, 33, 3]].forEach(([b, k, a, r, off]) => {
      const g = new THREE.Group(), f = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); g.rotation.y = -a; g.add(f); scene.add(g);
      put(f, fgeo, 0, { map: pattern('scale', b, k, 1.1, 1.1) });
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.17, 20), flat(0xffffff)); e.position.set(-.95, .14, s * .16); const q = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), flat(INK)); q.position.z = s * .01; e.add(q); f.add(e); }
      anim.push((s) => { const t = ((s * .22 + off) % 3) / 3 * TAU; f.position.set(-Math.cos(t) * 2.6, Math.sin(t) * 2.4 - .5, 0); f.rotation.z = -Math.atan2(Math.cos(t) * 2.4, Math.sin(t) * 2.6) * -1 + Math.PI; f.visible = Math.sin(t) > -.15; });
    });
  }

  /* ---------- flames on the aarti lamp ---------- */
  for (const { parent, spots, s } of flames) {
    const m = new THREE.InstancedMesh(flameG, flameM, spots.length), k = new THREE.InstancedMesh(flameG, coreM, spots.length), o = new THREE.Object3D(); m.frustumCulled = k.frustumCulled = false; parent.add(m, k);
    anim.push((t) => { spots.forEach((p, i) => { o.position.copy(p); o.rotation.z = Math.sin(t * 3 + i) * .12; o.scale.set(s, s * (1.05 + Math.sin(t * 11 + i * 4) * .16), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); o.scale.multiplyScalar(.5); o.position.z += .1; o.updateMatrix(); k.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = k.instanceMatrix.needsUpdate = true; });
  }

  /* ---------- petals in the air, wrapping around the camera ---------- */
  const NP = 170, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.17, 8).scale(1, .62, 1), flat(0xffffff), NP), po = new THREE.Object3D(), pd = [];
  { const c = new THREE.Color(), cs = ['#ffc62b', '#ff7a12', '#e2182b', '#ffffff', '#ff79a8']; for (let i = 0; i < NP; i++) { pd.push([rnd(44), rnd(22), rnd(44), rnd(9)]); petals.setColorAt(i, c.set(cs[i % 5])); } petals.frustumCulled = false; scene.add(petals); }
  const wrap = (v, c, n) => c - n / 2 + ((((v - c + n / 2) % n) + n) % n);

  /* ---------- camera ---------- */
  let W = 1, H = 1, tall = false;
  function resize() {
    W = innerWidth; H = innerHeight; tall = W <= 800;
    renderer.setPixelRatio(Math.min(devicePixelRatio, tall ? 1.5 : 1.75)); renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.fov = tall ? 64 : W / H < 1.25 ? 54 : 45; cam.updateProjectionMatrix();
  }
  resize();
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!still) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.tx = e.clientX / W - .5; mouse.ty = e.clientY / H - .5; } });
  const mix = THREE.MathUtils.lerp;
  let time = 3;

  function render(p, dt, o) {
    time += dt; U.time.value = time;
    const i = Math.min(4, Math.floor(p)), t = p - i, A = LOOK[i], B = LOOK[i + 1], hop = Math.sin(Math.PI * t), a = p * STEP;
    U.top.value.lerpColors(A.top, B.top, t); U.low.value.lerpColors(A.low, B.low, t); U.water.value.lerpColors(A.water, B.water, t);
    landMat.color.lerpColors(A.land, B.land, t); scene.fog.color.copy(U.low.value);
    const L = mix(A.light, B.light, t); hemi.intensity = 2.1 * L; sun.intensity = 1.9 * L;

    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 3); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 3);
    const r = mix(A.r, B.r, t) - hop * 7, h = mix(A.h, B.h, t) + hop * 3, a2 = a + mouse.x * .07;
    cam.position.set(Math.sin(a2) * r, h - mouse.y * 1.6, -Math.cos(a2) * r);
    cam.lookAt(Math.sin(a) * R, mix(A.y, B.y, t), -Math.cos(a) * R);
    const side = mix(A.side, B.side, t);
    if (tall) cam.setViewOffset(W, H, 0, H * (p < 1 ? mix(-.2, .21, t) : .21), W, H); else cam.setViewOffset(W, H, -side * W * .2, 0, W, H);
    sun.position.set(Math.sin(a + .5) * 8, 22, -Math.cos(a + .5) * 8); sun.target.position.set(Math.sin(a) * R, 3, -Math.cos(a) * R);
    sky.position.copy(cam.position);

    // the eyes open once you have arrived at Saptami (o: 0 closed, 1 open)
    for (const e of eyes) { const k = THREE.MathUtils.smoothstep(o, e.d, Math.min(1, e.d + .65)); e.open.scale.y = Math.max(.001, k); e.open.visible = k > .02; e.shut.material.opacity = 1 - THREE.MathUtils.smoothstep(k, .1, .4); e.shut.visible = k < .4; }
    burst.scale.setScalar(2.5 + o * 7.5); burst.material.opacity = Math.sin(Math.PI * o) * .9 + o * .25;

    for (const f of anim) f(time, dt);
    for (let k = 0; k < NP; k++) { const q = pd[k]; q[1] -= dt * (.7 + (k % 4) * .2); po.position.set(wrap(q[0] + Math.sin(time * .6 + q[3]) * 1.2, cam.position.x, 44), wrap(q[1], 10, 22), wrap(q[2], cam.position.z, 44)); const near = po.position.distanceToSquared(cam.position) < 16; po.rotation.set(time * 1.1 + q[3], time * .8 + q[3] * 2, 0); po.scale.setScalar(near ? 0 : 1); po.updateMatrix(); petals.setMatrixAt(k, po.matrix); }
    petals.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  return { render, resize, ring() { swing = .5; }, lightDiya() { addDiya(); } };
}
