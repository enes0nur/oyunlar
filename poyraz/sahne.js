// Görünüm: çizgi-boyama gölgelendirme, mürekkep hattı, gökyüzü ve zeplin güvertesi.
import * as THREE from 'three';
const MUREKKEP = 0x181a22;
const rampa = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 120, 255, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const boya = (renk, ek = {}) => new THREE.MeshToonMaterial({ color: renk, gradientMap: rampa, ...ek });

/** Ters kabuk: yüzey normali boyunca ekranda sabit kalınlıkta dış çizgi */
export function hatMalzemesi(kalin = 1.6) {
  const m = new THREE.MeshBasicMaterial({ color: MUREKKEP, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.kalin = { value: kalin }; s.uniforms.boyut = hatMalzemesi.boyut;
    s.vertexShader = 'uniform float kalin; uniform vec2 boyut;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 nn = normal;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        #ifdef USE_SKINNING
          mat4 sm = skinWeight.x*boneMatX + skinWeight.y*boneMatY + skinWeight.z*boneMatZ + skinWeight.w*boneMatW;
          nn = (bindMatrixInverse * sm * bindMatrix * vec4(nn, 0.)).xyz;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 cn = projectionMatrix * vec4(normalize(normalMatrix * nn), 0.);
        vec2 yn = cn.xy * boyut; float u = length(yn);
        if (u > 1e-5) gl_Position.xy += yn / u / boyut * 2. * kalin * clamp(gl_Position.w, .0, 9.) * mix(1., .55, smoothstep(5., 18., gl_Position.w));
        gl_Position.z += .0006 * gl_Position.w;`);
  };
  return m;
}
hatMalzemesi.boyut = { value: new THREE.Vector2(1, 1) };

const kutuGeo = (x, y, z, b = .012) => { // köşesi kırık kutu; hat kabuğu köşelerde açılmasın diye normaller yumuşak
  const g = new THREE.BoxGeometry(x, y, z), p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)).normalize().toArray(n, i * 3); }
  g.setAttribute('dis', new THREE.BufferAttribute(n, 3)); return g;
};
export function kutuGorsel(boy, renk, hat = true) {
  const g = new THREE.Group(), geo = kutuGeo(...boy), m = new THREE.Mesh(geo, boya(renk)); m.castShadow = m.receiveShadow = true; g.add(m);
  if (hat) { const h = geo.clone(); h.setAttribute('normal', geo.attributes.dis); g.add(new THREE.Mesh(h, HAT)); }
  return g;
}
export const HAT = hatMalzemesi(1.5);
const hatli = (geo, renk) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, boya(renk)); m.castShadow = m.receiveShadow = true; g.add(m, new THREE.Mesh(geo, HAT)); return g; };

export function tabela(satir, { en = .5, boy = .25, zemin = '#e6dec8', yazi = '#181a22' } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512 * boy / en; const x = c.getContext('2d');
  x.fillStyle = zemin; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = yazi; x.lineWidth = 14; x.strokeRect(7, 7, c.width - 14, c.height - 14);
  x.fillStyle = yazi; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${c.height * .56}px "Barlow Condensed", "Arial Narrow", sans-serif`; x.fillText(satir, c.width / 2, c.height * .54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.MeshBasicMaterial({ map: t }));
}

function gokyuzu(s) {
  const g = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; vec3 h(int c){ return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255., vec3(2.2)); }
      void main(){ vec3 n = normalize(v); float y = n.y; vec3 a=h(0x1f6f86), b=h(0x5fb0b0), c=h(0xf2d9a0), d=h(0xe9a46a);
      vec3 k = y>.32 ? mix(b,a,smoothstep(.32,.75,y)) : y>.04 ? mix(c,b,smoothstep(.04,.32,y)) : mix(h(0xb9cfc4),c,smoothstep(-.35,.04,y));
      float s = dot(n, normalize(vec3(-.55,.16,-.8))); k = mix(k, h(0xfff3cf), smoothstep(.992,.9925,s)); k = mix(k,d,.35*smoothstep(.86,1.,s));
      gl_FragColor = vec4(k,1.);
#include <colorspace_fragment>
}` }));
  g.renderOrder = -10; s.add(g);
  // Bulut yatakları: iki tonlu küre öbekleri
  const r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77), m = new THREE.MeshToonMaterial({ color: 0xfff4de, gradientMap: rampa, fog: true });
  const N = 420, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), m, N), o = new THREE.Object3D(); let i = 0;
  while (i < N) { const a = r() * 6.283, R = 55 + r() * 210, y = -34 + r() * 14 + (r() < .22 ? 26 + r() * 30 : 0), w = 9 + r() * 16;
    for (let k = 0; k < 9 && i < N; k++, i++) { const u = (r() - .5) * 2; o.position.set(Math.cos(a) * R - Math.sin(a) * u * w, y + r() * w * .16, Math.sin(a) * R + Math.cos(a) * u * w); const b = w * (.52 - .3 * Math.abs(u)) * (.7 + r() * .6); o.scale.set(b * 1.25, b * .74, b); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } }
  im.frustumCulled = false; s.add(im); return im;
}

/** Fizik dünyasındaki sabitleri ve bunların görünümünü birlikte kurar */
export function guverte(s, d) {
  const AHSAP = 0x9c6b43, KOYU = 0x5a3e2e, PIRINC = 0xc89b4b, CELIK = 0x4b6470;
  const sabit = (boy, konum, renk, { donme, gorsel = true, hat = true, surtunme = .7 } = {}) => {
    d.kutu({ boy, konum, donme, surtunme }); if (!gorsel) return; const g = kutuGorsel(boy, renk, hat); g.position.set(...konum); if (donme) g.quaternion.set(...donme); s.add(g); return g; };
  // Zemin tahtaları
  d.kutu({ boy: [18, .4, 26], konum: [0, -.2, 0], surtunme: .7 });
  const t = document.createElement('canvas'); t.width = 1024; t.height = 1024; const x = t.getContext('2d'), tn = ['#a87549', '#9f6d43', '#b07d50', '#986740', '#a57247'];
  for (let i = 0; i < 16; i++) { x.fillStyle = tn[(i * 7) % 5]; x.fillRect(i * 64, 0, 64, 1024); x.fillStyle = '#5b3b28'; x.fillRect(i * 64, 0, 3, 1024); const y = (i * 389) % 1024; x.fillRect(i * 64, y, 64, 3); x.fillStyle = '#3b281e'; for (const e of [-10, 10]) for (const a of [14, 50]) { x.beginPath(); x.arc(i * 64 + a, (y + e + 1024) % 1024, 2.6, 0, 7); x.fill(); } }
  const dt = new THREE.CanvasTexture(t); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.repeat.set(18 / 4, 26 / 4); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8;
  const z = new THREE.Mesh(new THREE.BoxGeometry(18, .4, 26), [boya(KOYU), boya(KOYU), boya(0xffffff, { map: dt }), boya(KOYU), boya(KOYU), boya(KOYU)]); z.position.y = -.2; z.receiveShadow = true; s.add(z);
  // Tekne gövdesi
  const gv = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), boya(0x2c5e7a, { side: THREE.DoubleSide })); gv.scale.set(10.2, 5.5, 15.5); gv.position.y = -.4; s.add(gv);
  // Küpeşte (iki yanda kapalı, arkada açıklık)
  const korkuluk = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), dik = x0 === x1; const kon = y => [(x0 + x1) / 2, y, (z0 + z1) / 2], b = (h, k) => dik ? [k, h, L] : [L, h, k];
    d.kutu({ boy: b(6, .12), konum: kon(3) }); // görünmez duvar: kimse aşağı düşmesin
     for (const [y, h, c] of [[1.08, .09, KOYU], [.58, .05, PIRINC]]) { const g = kutuGorsel(b(h, y > 1 ? .16 : .05), c); g.position.set(...kon(y)); s.add(g); }
    const n = Math.round(L / 1.6); for (let i = 0; i <= n; i++) { const g = kutuGorsel([.1, 1.05, .1], KOYU); g.position.set(x0 + (x1 - x0) * i / n, .52, z0 + (z1 - z0) * i / n); s.add(g); } };
  korkuluk(-8.8, -12.8, -8.8, 12.8); korkuluk(8.8, -12.8, 8.8, 12.8); korkuluk(-8.8, -12.8, 8.8, -12.8); korkuluk(-8.8, 12.8, 8.8, 12.8);
  // Rampa (14°), platform ve basamaklar
  const PH = 1.36, aci = 14 * Math.PI / 180, RL = PH / Math.sin(aci), rk = RL * Math.cos(aci);
  sabit([3, PH, 3.2], [-6.4, PH / 2, -4], CELIK);
  const rz = -4 + 1.6 + rk / 2; sabit([3, .12, RL], [-6.4, PH / 2 - .06 * Math.cos(aci), rz - .06 * Math.sin(aci)], AHSAP, { donme: [Math.sin(aci / 2), 0, 0, Math.cos(aci / 2)] });
  const B = 8; for (let i = 0; i < B - 1; i++) { const h = PH * (i + 1) / B; sabit([.3, h, 2.4], [-4.9 + .15 + .3 * (B - 2 - i), h / 2, -4], i % 2 ? 0x55707d : CELIK); }
  // Direkler, halatlar ve balon
  for (const zz of [-9, 9]) for (const xx of [-8.2, 8.2]) { d.kutu({ boy: [.34, 9, .34], konum: [xx, 4.5, zz] }); const g = hatli(new THREE.CylinderGeometry(.15, .19, 9.5, 14), KOYU); g.position.set(xx, 4.75, zz); s.add(g); }
  const balon = hatli(new THREE.SphereGeometry(1, 40, 24), 0xc7583c); balon.scale.set(9, 6.5, 24); balon.position.y = 15.5; balon.children.forEach(m => m.castShadow = false); s.add(balon);
  for (const a of [-.62, -.2, .2, .62]) { const u = Math.sqrt(1 - a * a), k = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 8, 60), boya(0xe6dec8)); k.scale.set(9 * u * 1.004, 6.5 * u * 1.004, 24); k.position.set(0, 15.5, a * 24); s.add(k); }
  // Kum torbası sehpası
  const S = { x: 4.6, y: 3.5, z: -3 };
  for (const e of [-1, 1]) { d.kutu({ boy: [.2, S.y, .2], konum: [S.x, S.y / 2, S.z + e * 1.5] }); const g = kutuGorsel([.18, S.y, .18], KOYU); g.position.set(S.x, S.y / 2, S.z + e * 1.5); s.add(g); }
  const u = kutuGorsel([.22, .22, 3.5], KOYU); u.position.set(S.x, S.y, S.z); s.add(u);
  return { S, PH };
}

export function sahneKur(tuval) {
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(); s.fog = new THREE.Fog(0xd9d9b8, 90, 330);
  const k = new THREE.PerspectiveCamera(42, 1, .1, 900);
  s.add(new THREE.HemisphereLight(0xd6e8ee, 0x8595b5, 1.75));
  const g = new THREE.DirectionalLight(0xfff0d2, 2.35); g.castShadow = true; g.shadow.mapSize.set(2048, 2048); const c = g.shadow.camera; c.left = c.bottom = -7; c.right = c.top = 7; c.near = 1; c.far = 40; g.shadow.bias = -.0006; g.shadow.normalBias = .025; s.add(g, g.target);
  const bulut = gokyuzu(s);
  const boyutla = () => { const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight, o = Math.min(devicePixelRatio, 2); r.setPixelRatio(o); r.setSize(w, h, false); k.aspect = w / h; k.fov = w < h ? 62 : 52; w < 761 ? k.setViewOffset(w, h, 0, h * .1, w, h) : k.clearViewOffset(); k.updateProjectionMatrix(); hatMalzemesi.boyut.value.set(w * o, h * o).divideScalar(o); };
  addEventListener('resize', boyutla); boyutla();
  return { r, s, k, gunes: g, bulut, boyutla };
}
