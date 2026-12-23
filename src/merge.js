import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/* Joins the plain meshes under `root` that share a material. Anything in `skip` (and below it) stays separate. */
export function mergeStill(root, skip = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bags = new Map(), m4 = new THREE.Matrix4();
  (function walk(o) { for (const c of o.children) { if (skip.includes(c)) continue; if (c.isMesh && !c.isInstancedMesh && !c.children.length) { const k = `${c.material.uuid}${c.castShadow}${c.receiveShadow}${!!c.geometry.attributes.color}`; if (!bags.has(k)) bags.set(k, []); bags.get(k).push(c); } walk(c); } })(root);
  for (const list of bags.values()) {
    if (list.length < 2) continue;
    const geos = list.map((q) => {
      const s = q.geometry, g = new THREE.BufferGeometry(), n = s.attributes.position.count;
      for (const k of ['position', 'normal', 'uv', 'color']) { const a = s.attributes[k]; if (!a) { if (k === 'uv') g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 2), 2)); continue; } const f = new Float32Array(n * a.itemSize); for (let i = 0; i < n; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); }
      g.setIndex(s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i)); m4.multiplyMatrices(inv, q.matrixWorld); g.applyMatrix4(m4);
      if (m4.determinant() < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 2]; x[i + 2] = t; } } return g;
    });
    const g = mergeGeometries(geos); if (!g) continue;
    const one = new THREE.Mesh(g, list[0].material); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.renderOrder = list[0].renderOrder; root.add(one); for (const q of list) q.removeFromParent();
  }
}
