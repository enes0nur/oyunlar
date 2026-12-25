// Yalın insan figürü: yolcular, iskelede bekleyenler ve ekibin geçici modelleri. Ekibin asıl modelleri karakter denemesinden gelecek.
import * as THREE from 'three';
const o = new THREE.Object3D(), M = new THREE.Matrix4(), V = (...a) => new THREE.Vector3(...a);
/** y: Yigin, yer: ayak noktası, yon: 0 buruna (-z) bakar, saat yönünde radyan. r: { ten, sac, ust, alt, bot, sapka, tur, kusak } */
export function kisi(y, yer, yon, boy, r, { otur = false, en = 1 } = {}) {
  o.position.set(...yer); o.rotation.set(0, -yon, 0); o.scale.setScalar(boy / 1.75); o.updateMatrix(); M.copy(o.matrix);
  const ko = (g, renk, p = [0, 0, 0], olc = [1, 1, 1], cizgi = true) => { g.scale(...olc); g.translate(...p); g.applyMatrix4(M); y.ekle(g, renk, [], [], 1, cizgi); };
  const kol = (a, b, q, renk) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CapsuleGeometry(q, d.length(), 3, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); const c = A.add(B).multiplyScalar(.5); ko(g, renk, c.toArray()); };
  const k = otur ? -.38 : 0;
  for (const e of [-1, 1]) {
    if (otur) { kol([e * .1, .54, 0], [e * .11, .52, -.4], .09, r.alt); kol([e * .11, .45, -.43], [e * .11, .12, -.43], .075, r.alt); ko(new THREE.BoxGeometry(.11, .1, .26), r.bot, [e * .11, .05, -.48]); }
    else { kol([e * .1, .85, 0], [e * .11, .28, 0], .095, r.alt); kol([e * .11, .32, 0], [e * .11, .1, 0], .08, r.bot); ko(new THREE.BoxGeometry(.11, .1, .27), r.bot, [e * .11, .05, -.05]); }
    kol([e * .23 * en, 1.38 + k, 0], [e * .29 * en, 1.1 + k, .02], .065, r.ust); kol([e * .29 * en, 1.1 + k, .02], [e * .2, (otur ? 1 : .98) + k, -.24], .055, r.ust); ko(new THREE.SphereGeometry(.055, 8, 6), r.ten, [e * .19, .98 + k, -.3]);
  }
  ko(new THREE.CylinderGeometry(.21, .17, .5, 12), r.ust, [0, 1.2 + k, 0], [en, 1, .66]); ko(new THREE.CylinderGeometry(.175, .2, .22, 12), r.etek ?? r.ust, [0, .9 + k, 0], [en, 1, .72]); ko(new THREE.CylinderGeometry(.185, .185, .06, 12), r.kusak ?? 0x4a3327, [0, 1 + k, 0], [en, 1, .74], false);
  ko(new THREE.CylinderGeometry(.055, .06, .12, 8), r.ten, [0, 1.48 + k, 0], [1, 1, 1], false); ko(new THREE.SphereGeometry(.115, 14, 10), r.ten, [0, 1.62 + k, 0], [.88, 1.12, .98]); ko(new THREE.SphereGeometry(.125, 14, 10), r.sac, [0, 1.655 + k, .028], [.95, 1.05, .95]);
  for (const e of [-1, 1]) ko(new THREE.SphereGeometry(.014, 6, 4), 0x181a22, [e * .04, 1.625 + k, -.108], [1, 1.3, 1], false);
  if (r.sakal) ko(new THREE.SphereGeometry(.09, 10, 8), r.sakal, [0, 1.555 + k, -.045], [.95, .8, .8]);
  if (r.pelerin) ko(new THREE.CylinderGeometry(.13, .29, .3, 14), r.pelerin, [0, 1.36 + k, .01], [1, 1, .8]);
  if (r.atki) ko(new THREE.TorusGeometry(.085, .04, 6, 14).rotateX(Math.PI / 2), r.atki, [0, 1.47 + k, 0]);
  if (r.gozluk) ko(new THREE.BoxGeometry(.18, .06, .06), r.gozluk, [0, 1.72 + k, -.09]);
  if (r.onluk) ko(new THREE.BoxGeometry(.32, .8, .03), r.onluk, [0, .92 + k, -.16]);
  if (r.sirt) ko(new THREE.BoxGeometry(.26, .36, .14), r.sirt, [0, 1.24 + k, .2]);
  if (r.tur === 'silindir') { ko(new THREE.CylinderGeometry(.115, .11, .19, 14), r.sapka, [0, 1.84 + k, .01]); ko(new THREE.CylinderGeometry(.18, .18, .02, 16), r.sapka, [0, 1.745 + k, .01]); }
  if (r.tur === 'melon') { ko(new THREE.SphereGeometry(.125, 14, 8, 0, 6.3, 0, 1.57), r.sapka, [0, 1.72 + k, .01]); ko(new THREE.CylinderGeometry(.17, .17, .02, 16), r.sapka, [0, 1.72 + k, .01]); }
  if (r.tur === 'genis') { ko(new THREE.CylinderGeometry(.1, .13, .1, 14), r.sapka, [0, 1.77 + k, .01]); ko(new THREE.CylinderGeometry(.25, .25, .02, 18), r.sapka, [0, 1.72 + k, .01]); }
}
const TEN = [0xe0a988, 0xc98d6a, 0xeabf9f, 0xa86f4e], SAC = [0x3b2a20, 0x1f1f24, 0x7a4a2a, 0x8d8a86, 0xb98a4a];
const UST = [0x3f6f78, 0x8c3b32, 0x5c6b45, 0xb9833c, 0x4a4f63, 0x7d5a72, 0x2c5e7a, 0x9a6a48], SAPKA = ['silindir', 'melon', 'genis', null];
export const yolcuRenk = i => { const u = UST[(i * 3) % 8], etek = i % 3 === 1; return { ten: TEN[i % 4], sac: SAC[(i * 2) % 5], ust: u, etek: etek ? u : undefined, alt: etek ? u : [0x3a3d49, 0x5a4a3c, 0x4b5548][i % 3], bot: 0x33241c, tur: SAPKA[i % 4], sapka: [0x2b2a30, 0x5a3e2e, 0xd9b98a][i % 3], kusak: 0xc89b4b }; };
export const EKIP = {
  'Sera Altan': [1.65, { ten: 0xdfb495, sac: 0x3a261e, ust: 0xe6dec8, etek: 0x4c5442, alt: 0x877259, bot: 0x3b2b1e, pelerin: 0x2c5e7a, gozluk: 0xc89b4b }, {}],
  'Demirhan Koral': [1.86, { ten: 0xc89272, sac: 0x5e6268, ust: 0x6d543d, alt: 0x2e3a42, bot: 0x242220, sakal: 0x2e3138, onluk: 0x3b322c, gozluk: 0xc89b4b, sirt: 0xc89b4b }, { en: 1.22 }],
  'Talia Meriç': [1.76, { ten: 0xc99778, sac: 0x1f1f24, ust: 0xb9833c, alt: 0x3a434b, bot: 0x33251d, kusak: 0x8e472b }, {}],
  'Orhan Vural': [1.73, { ten: 0xd8a488, sac: 0x202229, ust: 0x8c3b32, alt: 0x2b3440, bot: 0x4a3327, atki: 0xdfd5c3, sirt: 0x3a434b }, {}],
};
