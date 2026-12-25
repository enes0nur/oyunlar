// Gökyüzü, bulut denizi, doruklar ve limanların görünümü.
import * as THREE from 'three';
import { Yigin, boya, hat, boyut, rastgele } from './cizim.js';
import { kisi, yolcuRenk } from './kisi.js';
import { DORUK, LIMAN, BULUT, TABAN, dorukY } from './yer.js';
const KOYU = 0x5a3e2e, PIRINC = 0xc89b4b, KREM = 0xeadfc4, PAS = 0xc7583c, KOBALT = 0x2c5e7a, CELIK = 0x5b6673, AHSAP = 0x9c6b43;
export const GUNES = new THREE.Vector3(-.55, .42, -.62).normalize();
const SIS = new THREE.Color(0xdfe0c2), SIS_BULUT = new THREE.Color(0xe9e4d2);

function gokyuzu(s) {
  const g = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ic: { value: 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform float ic; vec3 h(int c){ return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255., vec3(2.2)); }
      void main(){ vec3 n = normalize(v); float y = n.y; vec3 a=h(0x1f6f86), b=h(0x5fb0b0), c=h(0xf2d9a0), d=h(0xe9a46a), f=h(0xdfe0c2);
      vec3 k = y>.3 ? mix(b,a,smoothstep(.3,.75,y)) : y>.05 ? mix(c,b,smoothstep(.05,.3,y)) : mix(f,c,smoothstep(-.03,.05,y));
      float s = dot(n, normalize(vec3(-.55,.42,-.62))); k = mix(k,d,.35*smoothstep(.86,1.,s)); k = mix(k, h(0xfff3cf), smoothstep(.9966,.997,s)); k = mix(k, h(0xe9e4d2), ic);
      gl_FragColor = vec4(k,1.);
#include <colorspace_fragment>
}` })); g.renderOrder = -10; g.frustumCulled = false; s.add(g); return g;
}

/** Kamerayla birlikte sarılan bulut öbekleri: dünya büyüse de sayı sabit kalır */
function bulutlar(s) {
  const r = rastgele(77), DOSE = 4600, ob = [];
  const obek = (x, y, z, w, yas, n, ust) => { const a = r() * 6.28; for (let k = 0; k < n; k++) { const u = (r() - .5) * 2, b = w * (.55 - .3 * Math.abs(u)) * (.7 + r() * .6); ob.push([x + Math.cos(a) * u * w + (r() - .5) * w * .5, y + r() * w * .12, z + Math.sin(a) * u * w + (r() - .5) * w * .5, b * 1.25, b * yas, b, ust]); } };
  for (let i = 0; i < 430; i++) obek((r() - .5) * 2 * DOSE, BULUT - 44 + r() * 22, (r() - .5) * 2 * DOSE, 90 + r() * r() * 330, .4 + r() * .16, 6, 0);
  for (let i = 0; i < 26; i++) obek((r() - .5) * 2 * DOSE, 1230 + r() * 1300, (r() - .5) * 2 * DOSE, 60 + r() * 110, .5, 6, 1);
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), boya(0xfff4de), ob.length); im.frustumCulled = false; s.add(im);
  const duz = new THREE.Mesh(new THREE.CircleGeometry(9000, 48), new THREE.MeshBasicMaterial({ color: 0xe6dcc2 })); duz.rotation.x = -Math.PI / 2; duz.position.y = BULUT - 32; s.add(duz);
  const m = im.instanceMatrix.array, sar = (a, k) => { let d = (a - k) % (2 * DOSE); if (d > DOSE) d -= 2 * DOSE; if (d < -DOSE) d += 2 * DOSE; return d; };
  return { im, duz, guncelle(k, t) {
    duz.position.x = k.x; duz.position.z = k.z;
    for (let i = 0; i < ob.length; i++) { const q = ob[i], dx = sar(q[0] + t * 2.2, k.x), dz = sar(q[2] + t * .4, k.z), u = Math.hypot(dx, dz), y = q[1]; let b = 1 - THREE.MathUtils.smoothstep(u, DOSE * .8, DOSE); if (q[6]) b *= THREE.MathUtils.smoothstep(Math.hypot(dx, dz, y - k.y), 130, 420); b = Math.max(b, 1e-4); const j = i * 16; m[j] = q[3] * b; m[j + 5] = q[4] * b; m[j + 10] = q[5] * b; m[j + 15] = 1; m[j + 12] = k.x + dx; m[j + 13] = y; m[j + 14] = k.z + dz; }
    im.instanceMatrix.needsUpdate = true; } };
}

function doruklar(s) {
  const mal = tur => { const m = boya(0xffffff); m.onBeforeCompile = q => {
    q.vertexShader = 'varying vec3 vD, vNd;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vD = (modelMatrix * vec4(position, 1.)).xyz; vNd = normal;');
    q.fragmentShader = `varying vec3 vD, vNd; vec3 hx(int c){ return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255., vec3(2.2)); }\n` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float ny = normalize(vNd).y, d1 = sin(vD.x*.031+sin(vD.z*.019)*2.)*sin(vD.z*.027+vD.x*.011), kat = sin(vD.y*.085 + d1*1.6 + vD.x*.004);
        vec3 k = kat > .35 ? hx(0x7a6d62) : kat > -.75 ? hx(0x94836d) : hx(0xa8957a);
        if (ny > .5 + .08*d1 && vD.y < 1560. + 70.*d1) k = ny > .72 ? hx(0x8fa860) : hx(0x748f52);
        ${tur ? `if (ny > .93) k = ${tur === 'otlak' ? 'd1 > .3 ? hx(0x9ab566) : hx(0x86a457)' : 'hx(0xc2ab84)'};` : 'if (vD.y > 1690. + 75.*d1 - 130.*(ny-.4)) k = hx(0xfbf6ea);'}
        diffuseColor.rgb = k; }`); }; m.customProgramCacheKey = () => 'dag' + tur; return m; };
  const hepsi = []; for (const d of DORUK) {
    const HL = d.r > 500 ? 52 : 34, N = d.r > 500 ? 128 : 84, p = [0, d.t, 0], ix = [];
    for (let i = 1; i <= HL; i++) for (let j = 0; j < N; j++) { const a = j / N * 2 * Math.PI, u = d.duz ? (i <= 5 ? d.duz * 1.06 * i / 5 : d.duz * 1.06 + (d.r * 1.06 - d.duz * 1.06) * Math.pow((i - 5) / (HL - 5), 1.5)) : d.r * 1.18 * Math.pow(i / HL, 1.15), x = d.x + Math.cos(a) * u, z = d.z + Math.sin(a) * u, y = dorukY(d, x, z); p.push(x - d.x, y, z - d.z); }
    for (let j = 0; j < N; j++) { ix.push(0, 1 + (j + 1) % N, 1 + j); for (let i = 0; i < HL - 1; i++) { const a = 1 + i * N + j, b = 1 + i * N + (j + 1) % N; ix.push(a, b, a + N, b, b + N, a + N); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mal(d.tur)), h = new THREE.Mesh(g, hat(1.9, 6000)); m.receiveShadow = true; m.position.set(d.x, 0, d.z); h.position.copy(m.position); s.add(m, h); hepsi.push([d, m, h]);
  }
  return k => { for (const [d, m, h] of hepsi) { const u = Math.hypot(d.x - k.x, d.z - k.z) - d.r; m.visible = u < 6400; h.visible = u < 5200; } }; // siste görünmeyeni çizme
}

function iskele(y, L) { // düzlükten gemiye uzanan ahşap iskele
  const d = L.yan, x0 = L.x + d * 108, x1 = L.poz.x - d * 5.5, w = Math.abs(x1 - x0), xm = (x0 + x1) / 2, Y = L.poz.y;
  y.kutu([w, .5, 9], AHSAP, [xm, Y - .27, L.z]); for (let i = 0; i < w; i += 2) y.kutu([.12, .06, 9], KOYU, [x0 + d * i, Y + .01, L.z]);
  y.kutu([9, .5, 64], AHSAP, [x1 - d * 4.5, Y - .27, L.z]); // geminin yanındaki uzun platform
  for (let z = -30; z <= 30; z += 10) { y.cubuk([x1 - d * 2, Y - .5, L.z + z], [x1 - d * 62, Y - 74, L.z + z * .5], .5, KOYU, true); y.silindir(.28, .34, 1.3, PIRINC, [x1 - d * .9, Y + .6, L.z + z]); }
  for (let i = 8; i < w; i += 14) for (const e of [-1, 1]) y.cubuk([x0 + d * i, Y - .5, L.z + e * 4], [x0 + d * (i - 16), Y - 40, L.z + e * 3], .35, KOYU);
  for (const z of [-30, 30]) { y.silindir(.22, .3, 9, KOYU, [x1 - d * 7.6, Y + 4.5, L.z + z]); y.kutu([.9, 1.1, .9], 0xffd98a, [x1 - d * 7.6, Y + 9.2, L.z + z]).kutu([1.2, .25, 1.2], PIRINC, [x1 - d * 7.6, Y + 9.9, L.z + z]); }
  y.kutu([4, 3.2, 5], KREM, [x1 - d * 12, Y + 1.6, L.z - 9]).ekle(new THREE.ConeGeometry(4, 2.2, 4), PAS, [x1 - d * 12, Y + 4.3, L.z - 9], [0, Math.PI / 4, 0]);
  y.kutu([1.5, .14, 1.6], KOYU, [x1 + d * .4, Y + .05, L.z - 6.2]); for (let i = 0; i < 6; i++) kisi(y, [x1 - d * (3 + (i % 2) * 1.1), Y - .01, L.z - 5 + i * .9 + (i > 2 ? 1 : 0)], d * (1.2 + (i % 3) * .5), 1.62 + (i % 4) * .05, yolcuRenk(i + 5)); // yolcu iskelesi
  for (let i = 0; i < 9; i++) y.kutu([1.1, 1, 1.1], i % 2 ? 0xb07d50 : 0xc89b6a, [x1 - d * (6 + (i % 3) * 1.3), Y + .5 + (i > 5 ? 1 : 0), L.z + 9 + Math.floor((i % 6) / 3) * 1.3]);
}
function ev(y, x, Y, z, a, w, h, der, duv, cat) {
  const k = Math.cos(a), n = Math.sin(a), q = (u, v, t) => [x + u * k + t * n, Y + v, z - u * n + t * k];
  y.kutu([w, h, der], duv, q(0, h / 2, 0), [0, a, 0]); const uc = new THREE.Shape([[-der * .6, 0], [der * .6, 0], [0, der * .62]].map(q => new THREE.Vector2(...q))), ck = new THREE.ExtrudeGeometry(uc, { depth: w * 1.1, bevelEnabled: false }); ck.translate(0, 0, -w * .55); ck.rotateY(Math.PI / 2); y.ekle(ck, cat, q(0, h, 0), [0, a, 0]);
  y.kutu([1.2, 2.1, .2], KOYU, q(-w * .2, 1.05, der / 2), [0, a, 0]); for (let kt = 0; kt < Math.floor(h / 3); kt++) for (const u of [.08, .32]) y.kutu([1, 1.2, .2], 0xffd98a, q(w * u, 1.9 + kt * 3, der / 2), [0, a, 0]); y.kutu([1, 2.6, 1], CELIK, q(w * .3, h + der * .7, 0), [0, a, 0]);
}
function limanlar(s) {
  const don = [], r = rastgele(4242), CAT = [PAS, KOBALT, 0xa8483a, 0x3f7482], DUV = [KREM, 0xdcc79c, 0xf2e6cc, 0xd8b98a];
  { // Kandil: halka halka evler, ortada fener kulesi
    const L = LIMAN[0], y = new Yigin(), Y = L.y; iskele(y, L);
    for (const [R, n, h0] of [[108, 24, 6], [80, 17, 9], [54, 10, 12]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + R; const b = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(b) < 13 / R + .06) continue; ev(y, L.x + Math.cos(a) * R, Y, L.z + Math.sin(a) * R, -a + Math.PI / 2 + Math.PI, 11 + r() * 6, h0 + r() * 5, 8 + r() * 3, DUV[Math.floor(r() * 4)], CAT[Math.floor(r() * 4)]); }
    y.silindir(17, 19, 5, 0xb9a27c, [L.x, Y + 2.5, L.z], [], 24).silindir(6.5, 10, 56, KREM, [L.x, Y + 33, L.z], [], 24); for (const [h, q, c] of [[16, 9.4, PAS], [34, 8.2, PAS], [52, 7.1, PAS]]) y.silindir(q, q + .55, 7, c, [L.x, Y + h, L.z], [], 24);
    y.silindir(10, 8, 2.4, KOYU, [L.x, Y + 62, L.z], [], 24).silindir(5.2, 5.2, 9, 0xffe2a0, [L.x, Y + 67.6, L.z], [], 16); for (let i = 0; i < 8; i++) y.cubuk([L.x + 5.6 * Math.cos(i * .785), Y + 63, L.z + 5.6 * Math.sin(i * .785)], [L.x + 5.6 * Math.cos(i * .785), Y + 72, L.z + 5.6 * Math.sin(i * .785)], .3, PIRINC); y.ekle(new THREE.ConeGeometry(8, 8, 24), KOBALT, [L.x, Y + 76, L.z]).ekle(new THREE.SphereGeometry(1.2, 12, 8), PIRINC, [L.x, Y + 81, L.z]);
    s.add(y.bitir(1.5, 2600));
    const hz = new THREE.Group(), hm = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, fog: false }); for (const e of [0, Math.PI]) { const g = new THREE.ConeGeometry(26, 420, 20, 1, true); g.translate(0, -210, 0); g.rotateZ(Math.PI / 2); g.rotateY(e); hz.add(new THREE.Mesh(g, hm)); } hz.position.set(L.x, Y + 67.6, L.z); s.add(hz); don.push(t => hz.rotation.y = t * .35);
  }
  { // Yaylabaşı: seyrek çiftlikler, yel değirmenleri, saman yığınları, koyunlar
    const L = LIMAN[1], y = new Yigin(), Y = L.y; iskele(y, L);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * Math.PI + .3, R = 48 + 52 * r(); if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < .3) continue; ev(y, L.x + Math.cos(a) * R, Y, L.z + Math.sin(a) * R, r() * 6, 12 + r() * 6, 4.5 + r() * 2, 8 + r() * 3, DUV[i % 4], i % 3 ? 0xb8743c : PAS); }
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, R = 30 + r() * 90; y.ekle(new THREE.SphereGeometry(2.6, 10, 6, 0, 6.3, 0, 1.6), 0xe0b95a, [L.x + Math.cos(a) * R, Y, L.z + Math.sin(a) * R], [], [1, 1.25, 1]); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, R = 20 + r() * 100, x = L.x + Math.cos(a) * R, z = L.z + Math.sin(a) * R; y.ekle(new THREE.SphereGeometry(.75, 7, 5), 0xfffaf0, [x, Y + .9, z], [], [1, .8, 1.35], false).kutu([.4, .4, .5], 0x3b3030, [x, Y + 1.1, z + 1.1]); }
    const DG = [[-40, -62], [22, 78], [70, -48]];
    for (const [a, b] of DG) { const x = L.x + a, z = L.z + b; y.silindir(4, 6.4, 24, KREM, [x, Y + 12, z], [], 12).ekle(new THREE.ConeGeometry(5.4, 6, 12), KOBALT, [x, Y + 27, z]).kutu([1.8, 3, .3], KOYU, [x, Y + 1.5, z + 6.2]);
      const k = new Yigin(); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(2.6, 13, .2); g.translate(1, 8, 0); g.rotateZ(i * Math.PI / 2); k.ekle(g, 0xf3ead2); const c = new THREE.BoxGeometry(.4, 15, .3); c.translate(0, 7.5, .1); c.rotateZ(i * Math.PI / 2); k.ekle(c, KOYU); } k.ekle(new THREE.SphereGeometry(1, 10, 8), PIRINC); const m = k.bitir(1.4, 2600); m.position.set(x - 5.6, Y + 23, z); m.rotation.y = -Math.PI / 2; s.add(m); const f = r() * 6; don.push(t => m.rotation.z = t * .7 + f); }
    s.add(y.bitir(1.5, 2600));
  }
  { // Demirocak: ocak kulesi, tuğla fırınlar, bacalar, cevher yığınları
    const L = LIMAN[2], y = new Yigin(), Y = L.y, TUGLA = 0x8e5a45; iskele(y, L);
    for (const [R, n] of [[112, 15], [76, 9]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + .2, b = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)); if (Math.abs(b) < 14 / R + .08) continue; ev(y, L.x + Math.cos(a) * R, Y, L.z + Math.sin(a) * R, -a + Math.PI * 1.5, 12 + r() * 6, 5 + r() * 4, 9 + r() * 3, i % 2 ? TUGLA : 0xb79a7c, i % 3 ? CELIK : 0x6d4a3c); }
    for (const [a, b, h] of [[-34, -34, 44], [-14, -46, 52], [8, -40, 38]]) { y.silindir(2.6, 4, h, TUGLA, [L.x + a, Y + h / 2, L.z + b], [], 16).silindir(3.1, 3.1, 1.6, KOYU, [L.x + a, Y + h, L.z + b], [], 16).silindir(2.9, 3.1, 3, KREM, [L.x + a, Y + h * .78, L.z + b], [], 16); y.kutu([14, 11, 12], TUGLA, [L.x + a, Y + 5.5, L.z + b + 9]).kutu([15, 1.2, 13], CELIK, [L.x + a, Y + 11.4, L.z + b + 9]).kutu([4, 4.4, .3], 0xff9a4a, [L.x + a, Y + 2.4, L.z + b + 15.2]); }
    const kx = L.x + 22, kz = L.z + 30; for (const a of [-7, 7]) for (const b of [-7, 7]) y.cubuk([kx + a, Y, kz + b], [kx + a * .35, Y + 38, kz + b * .35], .7, KOYU, true); for (let h = 8; h < 38; h += 8) { const w = 14 * (1 - .65 * h / 38); y.kutu([w, .6, w], KOYU, [kx, Y + h, kz]); } y.kutu([9, 1, 7], KOYU, [kx, Y + 38, kz]).kutu([16, 9, 11], CELIK, [kx - 22, Y + 4.5, kz + 6]).cubuk([kx, Y + 41, kz], [kx - 22, Y + 9, kz + 6], .25, KOYU, true);
    for (const [a, b, q] of [[-52, 40, 11], [-36, 54, 8], [58, 2, 10], [50, -22, 7]]) y.ekle(new THREE.ConeGeometry(q, q * .75, 11), 0x4b4038, [L.x + a, Y + q * .37, L.z + b]);
    s.add(y.bitir(1.5, 2600)); const k = new Yigin(); k.ekle(new THREE.TorusGeometry(4.6, .4, 6, 28), CELIK); for (let i = 0; i < 3; i++) k.ekle(new THREE.BoxGeometry(9, .35, .35), KOYU, [], [0, 0, i * Math.PI / 3]); const m = k.bitir(1.4, 2600); m.position.set(kx, Y + 42.5, kz); s.add(m); don.push(t => m.rotation.z = -t * 1.4);
  }
  return don;
}

export function sahneKur(tuval) {
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(); s.fog = new THREE.Fog(SIS.clone(), 900, 6400); const k = new THREE.PerspectiveCamera(48, 1, 1, 14000);
  s.add(new THREE.HemisphereLight(0xd6e8ee, 0x8595b5, 1.75)); const g = new THREE.DirectionalLight(0xfff0d2, 2.35); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); const c = g.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 420; g.shadow.bias = -.0008; g.shadow.normalBias = .12; s.add(g, g.target);
  const gok = gokyuzu(s), bulut = bulutlar(s); const dag = doruklar(s), don = limanlar(s); let fov = 48, oran = Math.min(devicePixelRatio, 2);
  const boyutla = () => { const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight; r.setPixelRatio(oran); r.setSize(w, h, false); k.aspect = w / h; k.fov = fov = w < h ? 62 : 48; const L = document.body.classList.contains('limanda'); L ? k.setViewOffset(w, h, w > 900 ? -190 : 0, w > 900 ? 0 : h * .2, w, h) : k.clearViewOffset(); k.updateProjectionMatrix(); boyut.value.set(w, h); }; addEventListener('resize', boyutla); boyutla();
  return { r, s, k, boyutla, get fov() { return fov; }, get oran() { return oran; }, set oran(o) { oran = o; boyutla(); }, guncelle(gemi, t) {
    gok.position.copy(k.position); bulut.guncelle(k.position, t); don.forEach(f => f(t)); dag(k.position);
    const ic = THREE.MathUtils.smoothstep(BULUT + 25 - k.position.y, 0, 60); s.fog.color.copy(SIS).lerp(SIS_BULUT, ic); s.fog.near = THREE.MathUtils.lerp(900, 10, ic); s.fog.far = THREE.MathUtils.lerp(6400, 190, ic); gok.material.uniforms.ic.value = ic; bulut.im.visible = bulut.duz.visible = ic < .98;
    g.target.position.set(gemi.x, gemi.y + 10, gemi.z); g.position.copy(g.target.position).addScaledVector(GUNES, 200);
  } };
}
