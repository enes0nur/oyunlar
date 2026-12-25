// Çizgi roman görünümü. Boya rampası ve ters kabuk yöntemi yürüme denemesindeki sahne.js ile aynıdır.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const MUREKKEP = 0x181a22;
const rampa = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 120, 255, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const boya = (renk, ek = {}) => new THREE.MeshToonMaterial({ color: renk, gradientMap: rampa, ...ek });

/** Ekranda piksel kalınlığında dış çizgi; uzakta incelir. boyut her kare sonunda değil, pencere değişince güncellenir. */
export const boyut = { value: new THREE.Vector2(1, 1) };
export function hat(kalin = 1.6, uzak = 900) {
  const m = new THREE.MeshBasicMaterial({ color: MUREKKEP, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.kalin = { value: kalin }; s.uniforms.uzak = { value: uzak }; s.uniforms.boyut = boyut;
    s.vertexShader = 'uniform float kalin, uzak; uniform vec2 boyut;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 cn = projectionMatrix * vec4(normalize(normalMatrix * normal), 0.); vec2 yn = cn.xy * boyut; float u = length(yn);
      if (u > 1e-5) gl_Position.xy += yn / u / boyut * 2. * kalin * gl_Position.w * mix(1., .35, smoothstep(uzak * .1, uzak, gl_Position.w));
      gl_Position.z += .0004 * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => 'hat'; return m;
}

/** Aynı konumdaki köşelerin normallerini ortalar; dış çizgi köşelerde açılmaz */
function yumusak(g) {
  const p = g.attributes.position, n = g.attributes.normal, t = new Map(), a = new Float32Array(p.count * 3), k = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const v = t.get(k(i)) ?? t.set(k(i), new THREE.Vector3()).get(k(i)); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
  for (let i = 0; i < p.count; i++) t.get(k(i)).clone().normalize().toArray(a, i * 3);
  const h = new THREE.BufferGeometry(); h.setAttribute('position', p); h.setAttribute('normal', new THREE.BufferAttribute(a, 3)); return h;
}
const o = new THREE.Object3D(), rk = new THREE.Color();
/** Çok sayıda parçayı tek çizim çağrısında toplar */
export class Yigin {
  constructor() { this.a = []; this.b = []; }
  ekle(geo, renk, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], olc = 1, cizgi = true) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); Array.isArray(olc) ? o.scale.set(...olc) : o.scale.setScalar(olc); o.updateMatrix(); g.applyMatrix4(o.matrix);
    if (cizgi) this.b.push(yumusak(g));
    rk.set(renk); const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) rk.toArray(c, i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.a.push(g); return this;
  }
  kutu(boy, renk, yer, don) { return this.ekle(new THREE.BoxGeometry(...boy), renk, yer, don); }
  silindir(r1, r2, h, renk, yer, don, n = 14) { return this.ekle(new THREE.CylinderGeometry(r1, r2, h, n), renk, yer, don); }
  /** İki nokta arasında çubuk ya da halat */
  cubuk(a, b, r, renk, cizgi = false) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.ekle(g, renk, A.add(B).multiplyScalar(.5).toArray(), [], 1, cizgi); }
  bitir(kalin = 1.5, uzak = 900) {
    const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(this.a), boya(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
    if (this.b.length) g.add(new THREE.Mesh(mergeGeometries(this.b), hat(kalin, uzak))); return g;
  }
}
export const cizgili = (geo, mat, kalin = 1.6, uzak = 900) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m, new THREE.Mesh(geo, hat(kalin, uzak))); return g; };
export const rastgele = t => () => (t = (t * 16807) % 2147483647) / 2147483647;
