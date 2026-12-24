import * as THREE from 'three';
/* Fireworks drawn as real streaks: every star follows the path of a burning ember (thrown out, slowed by air, pulled down),
   and its tail is the last part of that same path. All shells together are one draw call. */
const TAU = Math.PI * 2, RISE = 1.15, SEG = 10;
const KIND = [ // speed, drag, tail (s), fall, life (s), ring, how often
  { v: 12.5, d: 1.75, tail: .34, g: 2.6, life: 2.5, ring: 0, odds: 3 }, // peony
  { v: 13.0, d: 1.55, tail: .95, g: 3.0, life: 3.0, ring: 0, odds: 3 }, // chrysanthemum
  { v: 10.5, d: 1.15, tail: 1.7, g: 3.9, life: 4.0, ring: 0, odds: 2, gold: 1 }, // golden willow
  { v: 12.0, d: 1.70, tail: .42, g: 2.2, life: 2.6, ring: 1, odds: 1.4 }, // ring with a heart
];
const HUES = [['#ff2418', '#ffb01e'], ['#ffa01e', '#ff2a18'], ['#1fdc4e', '#ffd23a'], ['#2f6cff', '#ff3fc0'], ['#ff2a9a', '#ffc02e'], ['#9a3cff', '#2fd8ff'], ['#ffd58a', '#ff5a14']];

export function createFireworks(small) {
  let live = 8; const N = 8, STARS = small ? 120 : 210, ROCKET = 5, per = STARS + ROCKET, root = new THREE.Group();
  const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []; for (let i = 0; i <= SEG; i++) pos.push(i / SEG, -1, 0, i / SEG, 1, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = N * per;
  const dir = [], inf = []; for (let b = 0; b < N; b++) { for (let i = 0; i < STARS; i++) { const core = i % 5 === 0, y = 1 - 2 * (i + .5) / STARS, r = Math.sqrt(1 - y * y), a = i * 2.39996 + b; dir.push(Math.cos(a) * r + (Math.random() - .5) * .10, y + (Math.random() - .5) * .10, Math.sin(a) * r + (Math.random() - .5) * .10); inf.push(b, core ? .46 + Math.random() * .08 : .93 + Math.random() * .12, Math.random(), core ? 1 : 0); } for (let i = 0; i < ROCKET; i++) { dir.push(Math.random() - .5, Math.random() - .5, Math.random() - .5); inf.push(b, 1, Math.random(), 2); } }
  g.setAttribute('dir', new THREE.InstancedBufferAttribute(new Float32Array(dir), 3)); g.setAttribute('inf', new THREE.InstancedBufferAttribute(new Float32Array(inf), 4));
  const v4 = () => Array.from({ length: N }, () => new THREE.Vector4()), v3 = () => Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1));
  const U = { o: { value: v4() }, l: { value: v3() }, a: { value: v3() }, b: { value: v3() }, p: { value: v4() }, q: { value: v4() }, view: { value: new THREE.Vector2(1, 1) }, w: { value: 1.6 }, t: { value: 0 }, k: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec3 dir; attribute vec4 inf; uniform vec4 o[${N}], p[${N}], q[${N}]; uniform vec3 l[${N}], a[${N}], b[${N}]; uniform vec2 view; uniform float w; varying vec3 c; varying vec4 z; varying float gl;
    vec3 D; float S; vec4 O, P;
    vec3 at(float s){ if (inf.w > 1.5) { float e = 1. - (1. - s) * (1. - s); return mix(l[int(inf.x + .5)], O.xyz, e) + dir * .5 * (1. - s) + vec3(sin(s * 9. + O.x) * .25, 0., 0.); }
      float f = 1. - exp(-P.y * s); return O.xyz + D * S * f / P.y - vec3(0., P.w, 0.) * (s / P.y - f / (P.y * P.y)); }
    void main(){ int i = int(inf.x + .5); O = o[i]; P = p[i]; vec4 Q = q[i]; float u = position.x, s, e, on, age = O.w; D = normalize(dir); S = P.x * inf.y;
      if (Q.x > .5 && inf.w < .5) { D = normalize(vec3(D.x, D.y * .05, D.z)); float k = Q.y, h = Q.z; D = vec3(D.x, D.y * cos(k) - D.z * sin(k), D.y * sin(k) + D.z * cos(k)); D = vec3(D.x * cos(h) - D.y * sin(h), D.x * sin(h) + D.y * cos(h), D.z); }
      if (inf.w > 1.5) { float r = clamp(age / ${RISE.toFixed(2)} + 1., 0., 1.); s = max(0., r - u * .20); e = max(0., r - (u + .06) * .20); on = step(-${RISE.toFixed(2)}, age) * (1. - smoothstep(0., .10, age)) * .55; c = vec3(1.7, .95, .36); }
      else { float life = Q.w * (.82 + .30 * inf.z), n = age / life, tail = P.z * min(1., .35 + age); s = max(0., age - u * tail); e = max(0., age - (u + .08) * tail); on = step(0., age) * (1. - smoothstep(.34, .80, n)) * mix(.30, 1., smoothstep(0., .22, age)); vec3 hot = vec3(1.9, 1.6, 1.2); c = mix(inf.w > .5 ? b[i] : a[i], b[i], inf.w > .5 ? 0. : smoothstep(.35, .85, n)); c = mix(c * 1.25, hot, exp(-age * 9.) * .4 + .06 * (1. - smoothstep(0., .10, u))); }
      float cap = u < .01 ? 1. : u > .99 ? -1. : 0.; vec4 A = projectionMatrix * modelViewMatrix * vec4(at(s), 1.), B = projectionMatrix * modelViewMatrix * vec4(at(e), 1.); vec2 x = (A.xy / A.w - B.xy / B.w) * view; float L = length(x); x = L > .001 ? x / L : vec2(0., 1.);
      A.xy += (vec2(-x.y, x.x) * position.y * (inf.w > 1.5 ? .7 : 1.) * mix(1.15, .7, u) + x * cap * 1.1) * w / view * 2. * A.w; gl_Position = A; z = vec4(u, position.y, inf.z, on); gl = inf.w > 1.5 ? .7 : clamp(P.z * .55, .12, .9); }`,
    fragmentShader: `uniform float t, k; varying vec3 c; varying vec4 z; varying float gl; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){ float side = max(0., 1. - z.y * z.y), along = pow(clamp(1. - z.x, 0., 1.), 1.35), s = h(vec2(floor(z.x * 14.) + z.z * 91., floor(t * 17. + z.z * 9.))); float tw = mix(1., .25 + 1.9 * step(.62, s), gl * smoothstep(.05, .30, z.x)); gl_FragColor = vec4(c * 2.1 * k * side * along * tw * z.w, 1.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; root.add(mesh);
  /* the soft light each shell throws on its own smoke */
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('i', new THREE.Float32BufferAttribute(Array.from({ length: N }, (_, i) => i), 1));
  const halo = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: `attribute float i; uniform vec4 o[${N}]; uniform vec3 a[${N}]; uniform vec2 view; varying vec3 c; void main(){ int j = int(i + .5); float t = o[j].w; vec4 P = projectionMatrix * modelViewMatrix * vec4(o[j].xyz - vec3(0., max(t, 0.) * .5, 0.), 1.); gl_Position = P; gl_PointSize = min(view.y * .62, 500.) * (.7 + .3 * min(1., max(t, 0.))); c = a[j] * step(0., t) * (exp(-t * 7.) * .34 + exp(-t * 1.5) * .10); }`, fragmentShader: 'uniform float k; varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * k * pow(max(0., 1. - d), 2.2), 1.); }' })); halo.frustumCulled = false; halo.renderOrder = 6; root.add(halo);

  const shells = Array.from({ length: N }, (_, i) => ({ age: 99, wait: i * .55 + Math.random() * .3, life: 0 })), ray = new THREE.Vector3(), eye = new THREE.Vector3(), c1 = new THREE.Color(), flash = new THREE.Color(); let turn = 0;
  const pick = () => { let r = Math.random() * KIND.reduce((s, k) => s + k.odds, 0); return KIND.find((k) => (r -= k.odds) < 0) ?? KIND[0]; };
  /* where in the picture a shell may open: x and y from -1 to 1 */
  function launch(s, i, cam, box) {
    const k = pick(), h = HUES[(Math.random() * HUES.length) | 0], side = turn++ % 3, x = box[0] + (box[1] - box[0]) * (side + Math.random()) / 3, y = box[2] + (box[3] - box[2]) * Math.random(), far = 92 + Math.random() * 22;
    cam.getWorldPosition(eye); ray.set(x, y, .5).unproject(cam).sub(eye).normalize(); const o = U.o.value[i]; o.set(eye.x + ray.x * far, Math.max(12, eye.y + ray.y * far), eye.z + ray.z * far, -RISE); U.l.value[i].set(o.x + (Math.random() - .5) * 5, 1, o.z + 2);
    const z = .85 + Math.random() * .55; U.p.value[i].set(k.v * z, k.d, k.tail, k.g * z); U.q.value[i].set(k.ring, .5 + Math.random() * 1.0, Math.random() * TAU, k.life);
    c1.set(k.gold ? '#ffc04a' : h[0]); U.a.value[i].set(c1.r, c1.g, c1.b); c1.set(k.gold ? '#ff8a24' : h[1]); U.b.value[i].set(c1.r, c1.g, c1.b); s.age = -RISE; s.life = k.life * 1.12; s.wait = .1 + Math.random() * 1.6;
  }
  return { root, flash,
    setShells(n) { live = Math.min(n, N); },
    setSize(w, h) { U.view.value.set(w, h); U.w.value = Math.max(1.05, h / 640); },
    /* power: how strongly they show; box: the part of the sky they use */
    update(dt, cam, power, box) {
      U.k.value = power; U.t.value += dt; flash.setRGB(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      shells.forEach((s, i) => { s.age += dt; if (s.age > s.life && i < live) { s.wait -= dt; if (s.wait <= 0) launch(s, i, cam, box); } U.o.value[i].w = s.age; if (s.age > 0) { const e = Math.exp(-s.age * 3.2) * power, a = U.a.value[i]; flash.r += a.x * e; flash.g += a.y * e; flash.b += a.z * e; } });
    },
    /* one still picture for people who ask for less motion, and for the first draw */
    pose(cam, box) { cam.updateMatrixWorld(); shells.forEach((s, i) => { launch(s, i, cam, box); s.age = i % 2 ? 99 : .5 + i * .12; U.o.value[i].w = s.age; }); },
  };
}
