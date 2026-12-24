import * as THREE from 'three';
/* Scene, soft glow and tone mapping in one light pipeline: the picture is antialiased and resolved once,
   and the glow is worked out on small copies (1/4, 1/8, 1/16) instead of full-size buffers. */
const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, fs, extra) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: `varying vec2 u; uniform sampler2D m; uniform vec2 px; ${fs}`, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const four = (k) => `(texture2D(m, u + px * vec2(-${k}, -${k})).rgb + texture2D(m, u + px * vec2(${k}, -${k})).rgb + texture2D(m, u + px * vec2(-${k}, ${k})).rgb + texture2D(m, u + px * vec2(${k}, ${k})).rgb) * .25`;

export function createGlow(r) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false }, main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), lv = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(4, 4, half));
  const U = () => ({ m: { value: null }, px: { value: new THREE.Vector2() } });
  const bright = pass(U(), `void main(){ vec3 c = min(${four('1.0')}, vec3(12.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1., 1.6, l), 1.); }`);
  const down = pass(U(), `void main(){ gl_FragColor = vec4(${four('1.0')} * .5 + texture2D(m, u).rgb * .5, 1.); }`);
  const up = pass(U(), `void main(){ gl_FragColor = vec4((${four('1.0')} + texture2D(m, u + px * vec2(1.6, 0.)).rgb * .25 + texture2D(m, u - px * vec2(1.6, 0.)).rgb * .25 + texture2D(m, u + px * vec2(0., 1.6)).rgb * .25 + texture2D(m, u - px * vec2(0., 1.6)).rgb * .25) * .5, 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
  const out = pass({ ...U(), g: { value: null }, k: { value: 0 } }, 'uniform sampler2D g; uniform float k; void main(){ gl_FragColor = vec4(texture2D(m, u).rgb + texture2D(g, u).rgb * k, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { toneMapped: true });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), s = new THREE.Scene(), c = new THREE.Camera(); quad.frustumCulled = false; s.add(quad);
  const draw = (mat, src, to) => { mat.uniforms.m.value = src.texture; mat.uniforms.px.value.set(1 / src.width, 1 / src.height); quad.material = mat; r.setRenderTarget(to); r.render(s, c); };
  return {
    setSize(w, h) { w = Math.round(w); h = Math.round(h); main.setSize(w, h); lv.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2)))); },
    setSamples(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
    render(scene, cam, k) {
      r.autoClear = true; r.setRenderTarget(main); r.render(scene, cam);
      draw(bright, main, lv[0]); draw(down, lv[0], lv[1]); draw(down, lv[1], lv[2]);
      r.autoClear = false; draw(up, lv[2], lv[1]); draw(up, lv[1], lv[0]);
      out.uniforms.g.value = lv[0].texture; out.uniforms.k.value = k; draw(out, main, null); r.autoClear = true;
    },
  };
}
