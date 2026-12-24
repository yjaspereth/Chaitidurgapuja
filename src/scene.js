import * as THREE from 'three';
import { createGlow } from './glow.js';
import { mergeStill } from './merge.js';
import { loadParts, buildMaiya, lightFlowers } from './murti.js';
import { loadMaa } from './maa.js';
import { buildTractor } from './tractor.js';
import { buildVillage } from './village.js';
import { buildPeople, buildFlowers, CROWD } from './people.js';
import { createFireworks } from './fireworks.js';
import { LEVELS, LEAN, readDevice, guessLevel, fitLevel } from './device.js';

const mix = THREE.MathUtils.lerp, sst = THREE.MathUtils.smoothstep;
/* camera for each part of the journey: position, target, picture shift (x: share of width, y: share of height) */
const WIDE = [
  { p: [.9, 1.9, 17.6], t: [-.1, 2.35, 0], f: 30, s: [0, -.05] },
  { p: [-1.5, 3.1, 5.3], t: [-2.35, 2.72, 0], f: 34, s: [-.17, .05] },
  { p: [7.6, 1.6, 10.8], t: [-.35, 2.15, 0], f: 34, s: [-.15, .02] },
  { p: [-5.7, 2.2, 10.6], t: [2.75, 2.6, -.4], f: 44, s: [.02, -.03] },
];
/* the part of the picture where fireworks open: left, right, bottom, top (-1 to 1) */
const SKY_WIDE = [[-.9, .9, .40, .64], [-.9, .9, .5, .7], [-.35, .92, .42, .68], [-.75, .62, .12, .62]], SKY_TALL = [[-.8, .8, .3, .7], [-.8, .8, .4, .75], [-.8, .8, .35, .75], [-.8, .8, .4, .75]];
const TALL = [
  { p: [.3, 2.5, 19.5], t: [-.35, 2.2, 0], f: 49, s: [0, .02] },
  { p: [-1.95, 3.1, 8.3], t: [-2.55, 2.55, 0], f: 44, s: [0, -.02] },
  { p: [8.6, 1.9, 9.8], t: [-.4, 2.05, 0], f: 46, s: [0, .05] },
  { p: [-12.2, 3.3, 10], t: [2.2, 2.9, 1], f: 62, s: [0, .03] },
];

export async function createScene(canvas, still) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  // ?level=0…4 shows one level on any device
  const device = readDevice(r.getContext(), small), fixed = /[?&]level=([0-4])/.exec(location.search)?.[1]; let level = fixed ? +fixed : guessLevel(device), Q = LEVELS[level];
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 600); scene.fog = new THREE.Fog('#f0b98a', 24, 150);
  r.info.autoReset = false; r.shadowMap.autoUpdate = false; const SUN = new THREE.Vector3(-.66, .46, .66).normalize();

  /* sky: one evening from gold to night */
  const U = { n: { value: 0 }, sun: { value: new THREE.Vector3(-.86, .10, -.50).normalize() }, t: { value: 0 } };
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float n,t; uniform vec3 sun; varying vec3 d;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
      vec3 day=mix(vec3(1.45,.72,.24),vec3(1.12,.56,.26),smoothstep(0.,.10,y)); day=mix(day,vec3(.48,.50,.58),smoothstep(.07,.25,y)); day=mix(day,vec3(.14,.27,.52),smoothstep(.20,.75,y));
      vec3 dusk=mix(vec3(.62,.20,.16),vec3(.20,.10,.24),smoothstep(0.,.18,y)); dusk=mix(dusk,vec3(.030,.040,.12),smoothstep(.14,.6,y));
      vec3 nig=mix(vec3(.040,.032,.070),vec3(.006,.009,.026),smoothstep(0.,.45,y));
      vec3 c=mix(day,dusk,smoothstep(0.,.55,n)); c=mix(c,nig,smoothstep(.5,1.,n));
      float g=max(dot(v,sun),0.); c+=(vec3(1.3,.62,.22)*pow(g,7.)*.55+vec3(1.6,1.0,.5)*pow(g,90.)*1.3)*(1.-smoothstep(0.,.6,n));
      vec2 q=v.xz/(v.y+.16); float cl=fb(q*.95+vec2(t*.006,0.)+fb(q*1.6)*.7); cl=smoothstep(.50,.86,cl)*smoothstep(.015,.16,v.y);
      vec3 lit=mix(vec3(1.25,.66,.42),vec3(.62,.36,.40),smoothstep(.1,.6,y))+vec3(.7,.3,.08)*pow(g,4.); lit=mix(lit,vec3(.26,.12,.20),smoothstep(0.,.5,n)); lit=mix(lit,vec3(.018,.018,.034),smoothstep(.45,1.,n)); c=mix(c,lit,cl*.72);
      vec2 sp=vec2(atan(v.x,-v.z),v.y)*70.; float st=step(.9965,h(floor(sp)))*smoothstep(.16,.0,length(fract(sp)-.5)); c+=st*smoothstep(.6,1.,n)*(1.-cl)*smoothstep(.05,.3,v.y)*.9;
      gl_FragColor=vec4(c,1.); }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), skyM); sky.renderOrder = 5; // last, so hidden sky costs nothing
  scene.add(sky);

  /* reflections come from this same sky */
  const pm = new THREE.PMREMGenerator(r), envS = new THREE.Scene(), eg = new THREE.Mesh(new THREE.CircleGeometry(300, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6d4e2e' })); eg.position.y = -2; envS.add(new THREE.Mesh(sky.geometry, skyM), eg);
  const envAt = (n) => { U.n.value = n; eg.material.color.set(n ? '#1a1012' : '#6d4e2e'); return pm.fromScene(envS, .02, .1, 500); }, envDay = envAt(0), envNight = envAt(.55), envMix = envAt(0);
  // evening turns to night by mixing the two: switching from one to the other darkened everything within a single picture.
  // three.js keeps these as cubes with a mip level for each roughness, so all six faces of each level are mixed
  const mixM = new THREE.ShaderMaterial({ uniforms: { a: { value: envDay.texture }, b: { value: envNight.texture }, k: { value: 0 }, f: { value: 0 }, l: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform samplerCube a, b; uniform float k, l; uniform int f; varying vec2 u; void main(){ vec3 d = f == 0 ? vec3(1., -u.y, -u.x) : f == 1 ? vec3(-1., -u.y, u.x) : f == 2 ? vec3(u.x, 1., u.y) : f == 3 ? vec3(u.x, -1., -u.y) : f == 4 ? vec3(u.x, -u.y, 1.) : vec3(-u.x, -u.y, -1.); gl_FragColor = mix(textureLod(a, d, l), textureLod(b, d, l), k); }' });
  const mixS = new THREE.Scene(), mixQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mixM); mixQ.frustumCulled = false; mixS.add(mixQ); let mixed = 0;
  const mixEnv = (k) => {
    if (k === mixed || (Math.abs(k - mixed) < .012 && k > 0 && k < 1)) return; const u = mixM.uniforms; mixed = u.k.value = k;
    for (let l = 0; l < envMix.texture.mipmaps.length; l++) { const n = envMix.texture.mipmaps[l].width; envMix.viewport.set(0, 0, n, n); u.l.value = l; for (let f = 0; f < 6; f++) { u.f.value = f; r.setRenderTarget(envMix, f, l); r.render(mixS, cam); } } r.setRenderTarget(null);
  }; scene.environment = envMix.texture;

  const key = new THREE.DirectionalLight('#ffc078', 4.4); key.castShadow = true; key.shadow.mapSize.setScalar(Q.sh); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -5, near: 1, far: 50 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#c7c4e6', '#8c5f38', .55); scene.add(hemi);
  const lamp1 = new THREE.PointLight('#ffc37a', 0, 9, 1.7), lamp2 = new THREE.PointLight('#ff9a50', 0, 8, 1.7), head = new THREE.SpotLight('#ffedc4', 0, 34, .46, .6, 1.3);

  const [P, photo] = await Promise.all([loadParts(), loadMaa()]); await document.fonts?.load('700 40px "Tiro Devanagari Hindi"', 'जय').catch(() => {});
  const veh = buildTractor(P), v = buildVillage(small || level < 2); scene.add(veh.root, v.root);
  const maiya = buildMaiya(photo); maiya.position.set(-2.88, 1.70, -.05); maiya.scale.setScalar(1.27); maiya.rotation.y = .10; veh.bed.add(maiya);
  // parts that never move against each other are joined, which cuts hundreds of draw calls
  for (const [w] of veh.wheels) mergeStill(w.userData.spin); mergeStill(veh.body, veh.moving); mergeStill(veh.bed, veh.moving); mergeStill(veh.trolley, [veh.bed, ...veh.wheels.map((w) => w[0])]); mergeStill(v.gate);
  lamp1.position.set(-2.3, 3.35, 4.3); lamp2.position.set(-3.3, 3.0, 3.4); veh.bed.add(lamp1, lamp2); head.position.set(3.95, 1.3, 0); head.target.position.set(14, .1, 0); veh.body.add(head, head.target);

  /* petals blown off the garlands */
  const pn = LEVELS.at(-1).petals, pg = new THREE.CircleGeometry(.032, 7).scale(1, .6, 1), pet = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), pn), po = new THREE.Object3D(), ps = Array.from({ length: pn }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 9]), pc = new THREE.Color(); for (let i = 0; i < pn; i++) pet.setColorAt(i, pc.set(['#ff8a00', '#ffb400', '#d5122a', '#ffe9d0'][i % 4])); pet.frustumCulled = false; scene.add(pet);

  const fw = createFireworks(small); scene.add(fw.root);

  let W, H, tall, tick = 0; const glow = createGlow(r);
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; tall = W / H < .85; const pr = Math.min(devicePixelRatio, Q.pr, Math.sqrt(Q.px * 1e6 / (W * H))); r.setPixelRatio(pr); r.setSize(W, H, false);
    glow.setSize(W * pr, H * pr); fw.setSize(W * pr, H * pr);
    cam.aspect = W / H; v.dU.k.value = H * pr / (2 * Math.tan(15 * Math.PI / 180));
  }
  function setLevel(n, lean) {
    level = n; Q = lean ? LEAN : LEVELS[n]; glow.setSamples(Q.aa); v.setLeaf(Q.leaf); fw.setShells(Q.shells); pet.count = Q.petals; lightFlowers(scene, n === 0);
    if (key.shadow.mapSize.x !== Q.sh) { key.shadow.mapSize.setScalar(Q.sh); key.shadow.map?.dispose(); key.shadow.map = null; tick = 0; }
    if (plain && n > 2) shine();
    resize();
  }
  // weak chips do without the lacquer and velvet shine, which costs them the most per pixel; it comes back if the chip proves strong
  let plain = false; const simplify = (part = scene) => { plain = true; part.traverse((o) => { const m = o.material; if (m?.isMeshPhysicalMaterial) { m.userData.shine ??= [m.clearcoat, m.sheen]; m.clearcoat = 0; m.sheen = 0; m.needsUpdate = true; } }); };
  const shine = () => { plain = false; scene.traverse((o) => { const m = o.material; if (m?.userData?.shine) { [m.clearcoat, m.sheen] = m.userData.shine; delete m.userData.shine; m.needsUpdate = true; } }); };
  setLevel(level); if (level < 2) simplify(); veh.wave(.4);
  const mouse = [0, 0, 0, 0]; if (!still) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse[2] = e.clientX / innerWidth - .5; mouse[3] = e.clientY / innerHeight - .5; } });

  let time = 0, dist = 40, intro = still ? 1 : 0, lastGate = null, vx = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), dayFog = new THREE.Color(1.12, .55, .20), duskFog = new THREE.Color(.36, .13, .13), nightFog = new THREE.Color(.026, .02, .042);
  /* p: 0 side view, 1 Maiya, 2 front at dusk, 3 the lit gate at night */
  let crowd = null, flowers = null, lastP = 0;
  function render(p, dt) {
    lastP = p; time += dt; intro = Math.min(1, intro + dt / 6.5);
    const night = mix(.42, 1, sst(p, .9, 2.55)), arrive = sst(p, 2.25, 3), e = 1 - (1 - intro) ** 3, x0 = mix(-(tall ? 11 : 15.5), 0, e), x = x0 + arrive * 1.2;
    const gx = mix(90, 10.4, arrive), v0 = 2.7 * (1 - arrive * .96), roll = lastGate === null ? 0 : lastGate - gx; lastGate = gx;
    const world = v0 * dt + roll; dist += world; const run = world + (x - vx); vx = x; veh.root.position.x = x;
    for (const [w, R] of veh.wheels) w.userData.spin.rotation.z -= run / R;
    const sp = dt ? Math.min(3, Math.abs(run / dt)) : 0, j = Math.min(1, sp / 2.5), n1 = Math.sin(time * 7.3) * .5 + Math.sin(time * 11.9) * .3 + Math.sin(time * 3.1) * .6;
    veh.body.position.y = n1 * .008 * j + Math.sin(time * 41) * .0012; veh.body.rotation.z = Math.sin(time * 5.1) * .004 * j; veh.bed.position.y = Math.sin(time * 5.7 + 1) * .010 * j + Math.sin(time * 9.7) * .005 * j; veh.bed.rotation.x = Math.sin(time * 2.9) * .008 * j; veh.bed.rotation.z = Math.sin(time * 4.3 + 2) * .004 * j;
    veh.drive(time, j, arrive, dt); if (dt) veh.wave(time); veh.lights(night, time); v.gate.position.x = gx; v.lamp.position.x = gx - 5.2; v.lamp.intensity = night * 84 * arrive; v.gate.visible = p > 1.6; v.update(dist, sp, time, dt, night, x);
    if (crowd && (crowd.root.visible = arrive > .02)) { crowd.root.position.x = gx; crowd.update(time); flowers.update(time); }

    U.n.value = night; U.t.value = time; const f = scene.fog; f.color.copy(dayFog).lerp(duskFog, sst(night, 0, .55)).lerp(nightFog, sst(night, .5, 1)); f.near = mix(34, 16, night); f.far = mix(270, 110, night);
    const dark = Math.min(1, Math.max(0, (night - .42) / .58)); mixEnv(dark ** .7); scene.environmentIntensity = mix(.614, .42, dark);
    key.intensity = mix(7.2, .28, sst(night, 0, .75)); key.color.set('#ffb566').lerp(pc.set('#8fa4ff'), sst(night, .45, .9)); key.position.copy(SUN).multiplyScalar(24).add(A.set(x - .3, 1.5, 0)); key.target.position.set(x - .3, 1.5, 0); hemi.intensity = mix(1.0, .1, night);
    lamp1.intensity = night * 14; lamp2.intensity = night * 8; head.intensity = night * 210 * (1 - .955 * arrive); r.info.reset(); // the shadow of the procession hardly changes, so weaker devices refresh it less often
    r.shadowMap.needsUpdate = tick++ % Q.every === 0;

    const face = sst(p, .3, .7) * (1 - sst(p, 1.3, 1.7)); // close to Maiya the petals fall low, clear of her face
    for (let i = 0; i < Q.petals; i++) { const q = ps[i]; q[0] += dt * (.10 + q[3] * .008); if (q[0] > 1) q[0] = 0; const u = q[0]; po.position.set(x - 2.2 + (q[1] - .5) * 2.6 - u * 6 * (.5 + q[2]), Math.max(.02, 3.4 * (1 - u * 1.05) * (.6 + q[1] * .5) + Math.sin(time * 2 + q[3]) * .08) * (1 - .45 * face), (q[2] - .35) * 3.2 + Math.sin(time + q[3]) * .2); po.rotation.set(time * 3 + q[3], time * 2 + q[3], 0); po.updateMatrix(); pet.setMatrixAt(i, po.matrix); } pet.instanceMatrix.needsUpdate = true;

    const S = tall ? TALL : WIDE, i = Math.min(2, Math.floor(p)), t = p - i, a = S[i], b = S[i + 1]; mouse[0] += (mouse[2] - mouse[0]) * Math.min(1, dt * 3); mouse[1] += (mouse[3] - mouse[1]) * Math.min(1, dt * 3);
    A.fromArray(a.p).lerp(B.fromArray(b.p), t); const arc = Math.sin(Math.PI * t); A.z += arc * (i ? 1.6 : 0); A.y += arc * .3; const follow = p < .5 ? 0 : x; cam.position.set(A.x + follow * .8 + mouse[0] * .9, Math.max(.7, A.y - mouse[1] * .5), A.z); A.fromArray(a.t).lerp(B.fromArray(b.t), t); A.x += follow * .8 - (tall && i === 2 ? arc * 2.6 : 0); cam.lookAt(A);
    // on taller-than-wide screens keep the whole procession in the width
    const f0 = i || !tall ? a.f : 2 * Math.atan(Math.tan(a.f * Math.PI / 360) * Math.min(1, .47 / cam.aspect)) * 180 / Math.PI; cam.fov = mix(f0, b.f, t); cam.setViewOffset(W, H, mix(a.s[0], b.s[0], t) * W, mix(a.s[1], b.s[1], t) * H, W, H); sky.position.copy(cam.position);
    const K = tall ? SKY_TALL : SKY_WIDE, box = K[i].map((n, j) => mix(n, K[i + 1][j], t)), power = mix(.72, .85, night); if (still && fw.posed !== Math.round(p)) { fw.pose(cam, box); fw.posed = Math.round(p); } fw.update(still ? 0 : dt, cam, power, box);
    glow.render(scene, cam, mix(.10, .42, night));
  }
  // the villagers come in after the first picture is up, a person at a time, and are drawn once before anyone scrolls to them
  const welcome = async () => {
    const list = small || level < 2 ? CROWD.filter((d) => !d.extra) : CROWD, G = await loadParts('gaon.bin'), c = await buildPeople(G, list, () => new Promise((ok) => setTimeout(ok, 12)));
    flowers = buildFlowers(list, small || level < 2 ? 150 : 340); c.root.add(flowers.mesh); crowd = c; if (plain) simplify(c.root); scene.add(c.root); const keep = [time, dist, intro, lastP]; render(3, 0); lastGate = null; [time, dist, intro] = keep; render(keep[3], 0);
  };
  // draw every stage once while loading, so nothing has to compile during the scroll
  const warm = () => { const keep = [time, dist, intro]; for (const p of [3, 1.8, 0]) { tick = 0; render(p, 0); } lastGate = null; [time, dist, intro] = keep; };
  warm();
  // time a few real pictures on this very device, and choose its level from that; reading one pixel back makes the chip finish
  const one = new Uint8Array(4), gl = r.getContext(), shoot = (n) => { const at = performance.now(); for (let i = 0; i < n; i++) render(0, 0); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return (performance.now() - at) / n; };
  if (!fixed) { shoot(1); const ms = Math.min(shoot(4), shoot(4)), fit = device.save ? Math.min(1, fitLevel(ms, level)) : fitLevel(ms, level); device.ms = ms; device.guess = level; if (fit !== level) { const was = plain; setLevel(fit); if (fit < 2 && !plain) simplify(); if (plain !== was) warm(); else render(0, 0); } lastGate = null; }
  return { render, resize, welcome, setLevel, device, fixed: !!fixed, get level() { return level; }, parts: { scene, veh, v, maiya, r, key }, info: r.info, skip() { intro = 1; } };
}
