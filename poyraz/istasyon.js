// Görev yerleri: dümen köşkü, kazan dairesi, arma atölyesi, sinyal güvertesi. Bütün konumlar geminin yerel uzayındadır.
import * as THREE from 'three';
import { KAT, TOP, GOREV } from './gemi/plan.js';
import { boya, kutuGorsel, HAT, hatMalzemesi } from './sahne.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), EY = V(0, 1), P = Math.PI, U = KAT.ust;
const AHSAP = 0x9c6b43, PIRINC = 0xc89b4b, KOYU = 0x5a3e2e, PAS = 0xc7583c, KREM = 0xf3ead2;
const INCE = hatMalzemesi(1.2);

export function istasyonlar(s, d) {
  const kati = (geo, renk, x = 0, y = 0, z = 0, hat = HAT) => { const m = new THREE.Mesh(geo, boya(renk)); m.castShadow = m.receiveShadow = true; if (hat) m.add(new THREE.Mesh(geo, hat)); m.position.set(x, y, z); return m; };
  const sil = (r1, r2, h, n = 20) => new THREE.CylinderGeometry(r1, r2, h, n);
  /** Yerel eksen: +z karakterin baktığı yön, x solu */
  const kur = (ad, { is, sahip, yer: [x, y0, z], yon, tus, yapiyor, gez }) => { const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = yon; s.add(g); g.updateMatrixWorld(true);
    const dunya = (a, y, b) => V(a, y, b).applyAxisAngle(EY, yon).add(V(x, y0, z));
    const engel = (boy, a, y, b) => { const k = dunya(a, y, b); d.kutu({ boy, konum: [k.x, k.y, k.z], donme: [0, Math.sin(yon / 2), 0, Math.cos(yon / 2)] }); };
    return { ad, is, sahip, x, y: y0, z, yon, tus, yapiyor, g, dunya, engel, gez: [{ x, y: y0, z, yon, sure: 45 }, { x: gez[0], y: gez[1], z: gez[2], yon: gez[3], sure: 9 }] }; };
  /** Çark: iki el simit üstünde sabit kalır, çark dönerken eller de döner */
  const cark = (r, kol, renk) => { const c = new THREE.Group(); c.add(kati(new THREE.TorusGeometry(r, .02, 8, 36), renk), kati(sil(.05, .05, .09, 16).rotateX(P / 2), PIRINC)); for (let i = 0; i < kol; i++) { const k = kati(sil(.011, .014, r * 2.36, 8), renk); k.rotation.z = P * i / kol; c.add(k); } return c; };
  const carkTut = (ist, r, aci, hub) => (k, w) => { for (const [e, n] of [['l', 1], ['r', -1]]) { const a = aci * n + ist.aci, h = ist.dunya(hub.x + Math.sin(a) * r, hub.y + Math.cos(a) * r, hub.z - .035); k.elYon(e, V(n * -.25, .45, 1).applyAxisAngle(EY, ist.yon), w); k.elKoy(e, h, w); } };
  const L = {};

  { // ---- Dümen köşkü: Sera. İkinci nokta harita odası
    const t = L.dumen = kur('Dümen', { is: 'dumen', sahip: 'sera', yer: [0, U, -11.2], yon: P, tus: 'Dümene geç', yapiyor: 'dümende', gez: [.2, 0, -10.4, P / 2] }), hub = V(0, 1.12, .43), c = cark(.4, 4, AHSAP); c.position.copy(hub); t.g.add(c, kati(sil(.045, .045, .2, 12).rotateX(P / 2), PIRINC, 0, 1.12, .54)); t.aci = 0;
    t.tut = carkTut(t, .4, 1.12, hub); t.ciz = () => { c.rotation.z = -t.aci; };
  }
  { // ---- Kazan dairesi: Demirhan. İkinci nokta tezgâh
    const t = L.kazan = kur('Kazan', { is: 'kazan', sahip: 'demirhan', yer: [.12, 0, 11.5], yon: 0, tus: 'Kazanın başına geç', yapiyor: 'kazanda', gez: [-1.95, 0, 13.25, -P / 2] }), hub = V(0, 1.05, .46), c = cark(.17, 3, PAS); c.position.copy(hub); t.g.add(c); t.aci = 0;
    t.g.add(kati(sil(.03, .03, .22, 10).rotateX(P / 2), PIRINC, 0, 1.05, .56), kati(sil(.055, .055, 1.3, 14), PIRINC, 0, .65, .68), kati(sil(.05, .05, .5, 12).rotateX(P / 2), PIRINC, 0, 1.28, .9)); t.engel([.18, 1.3, .18], 0, .65, .68);
    t.tut = carkTut(t, .17, 1.35, hub); t.adim = (T, w) => { const u = (T * .32) % 1, h = w > .3 ? .75 * (u < .7 ? Math.cos(P * u / .7) : -Math.cos(P * (u - .7) / .3)) : 0; t.aci += (h - t.aci) * .12; }; t.ciz = () => { c.rotation.z = -t.aci; };
  }
  { // ---- Arma atölyesi: Talia. İkinci nokta ambar
    const t = L.halat = kur('Halat', { is: 'halat', sahip: 'talia', yer: [-.1, U, 14.55], yon: P, tus: 'Halatı devral', yapiyor: 'halat topluyor', gez: [-3.2, KAT.ambar, 7, P / 2] });
    for (let i = 0; i < 4; i++) t.g.add(kati(new THREE.TorusGeometry(.2 - i * .01, .024, 7, 30).rotateX(P / 2), 0xd8c39a, -.55, .03 + i * .042, .2, INCE)); t.g.add(kati(sil(.05, .06, .16, 12), PIRINC, -.3, .87, .85));
    const N = 40, geo = new THREE.BufferGeometry(), Y = 6, pos = new Float32Array(N * Y * 3), nor = new Float32Array(N * Y * 3), ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < Y; j++) { const a = i * Y + j, b = i * Y + (j + 1) % Y; ix.push(a, b, a + Y, b, b + Y, a + Y); } geo.setIndex(ix); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const ip = new THREE.Mesh(geo, boya(0xd8c39a, { side: THREE.DoubleSide })); ip.add(new THREE.Mesh(geo, INCE)); ip.castShadow = true; ip.frustumCulled = ip.children[0].frustumCulled = false; s.add(ip); const A = t.dunya(-.3, .92, .82), yig = t.dunya(-.55, .18, .24);
    t.ciz = (T, el) => { ip.visible = !!el; if (!el) return; // babadan sağ ele, sol ele, oradan yerdeki rodaya
      const sark = (a, b, c) => a.clone().add(b).multiplyScalar(.5).add(V(0, -c, 0)), n = [A, sark(A, el.r, .12), el.r, sark(el.r, el.l, .05 + .16 * Math.max(0, .5 - el.r.distanceTo(el.l))), el.l, sark(el.l, yig, -.02).lerp(V(el.l.x, U + .5, el.l.z), .4), yig], e = new THREE.CatmullRomCurve3(n, false, 'centripetal'), F = V(1, .3, .2).normalize();
      for (let i = 0; i < N; i++) { const p = e.getPoint(i / (N - 1)), g = e.getTangent(i / (N - 1)), u = V().crossVectors(g, F).normalize(), v = V().crossVectors(g, u); for (let j = 0; j < Y; j++) { const a = j / Y * 2 * P, k = (i * Y + j) * 3, m = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); m.toArray(nor, k); p.clone().addScaledVector(m, .014).toArray(pos, k); } } geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
  }
  { // ---- Sinyal güvertesi: Orhan. İkinci nokta yolcu salonu
    const t = L.sinyal = kur('İşaret', { is: 'sinyal', sahip: 'orhan', yer: [2.3, U, -.7], yon: P / 2, tus: 'Bayrakları al', yapiyor: 'işaret veriyor', gez: [0, 0, 2.6, P] });
    const bay = r => { const b = new THREE.Group(); b.add(kati(sil(.01, .012, .62, 8), KOYU, 0, .22, 0, INCE)); const g = new THREE.PlaneGeometry(.36, .3, 10, 4).translate(.19, .36, 0), m = new THREE.Mesh(g, boya(r, { side: THREE.DoubleSide })), c = new THREE.Mesh(g, boya(KREM, { side: THREE.DoubleSide })); m.castShadow = true; c.scale.set(1, .34, 1); c.position.set(0, .238, .003); const c2 = c.clone(); c2.position.z = -.003; b.add(m, c, c2); b.dal = g; b.ilk = g.attributes.position.array.slice(); s.add(b); return b; }, B = { l: bay(PAS), r: bay(0x2c5e7a) };
    const kutu = kutuGorsel([.3, .5, .24], KOYU); kutu.position.set(-.95, .25, .55); t.g.add(kutu); t.engel([.3, .5, .24], -.95, .25, .55);
    t.ciz = (T, el) => { for (const e of ['l', 'r']) { const b = B[e]; if (el) { b.position.copy(el[e]); b.quaternion.copy(el['q' + e]); } else { b.position.copy(t.dunya(e === 'l' ? -.88 : -1.02, .42, .55)); b.quaternion.setFromAxisAngle(EY, t.yon + (e === 'l' ? .5 : 2.4)); }
      const p = b.dal.attributes.position; for (let i = 0; i < p.count; i++) { const x = b.ilk[i * 3]; p.setZ(i, Math.sin(x * 15 - T * 9 + (e === 'l')) * x * .13); } p.needsUpdate = true; b.dal.computeVertexNormals(); } };
  }
  // ---- Savaş yerleri: buhar topu, iki pervane dişlisi, iki küpeşte
  const yer = id => GOREV.find(q => q.id === id), savasYeri = (id, ek) => { const q = yer(id), [x, y, z] = q.dur, yon = P - q.yon, t = L[id] = kur(q.ad, { is: id, yer: [x, y, z], yon, gez: [x, y, z, yon], ...ek }); t.gez[0].sure = 1e9; t.savas = true; t.aci = 0; return t; };
  { const t = savasYeri('top', { sahip: 'orhan', tus: 'Topun başına geç', yapiyor: 'topta' }); t.doner = true; t.yaw = 0; t.pitch = 0;
    /** Topçu, namlunun arkasındaki halkada döner */
    t.don = (yaw, pitch) => { t.yaw = yaw; t.pitch = pitch; t.x = TOP.yer[0] - Math.sin(yaw) * TOP.halka; t.z = TOP.yer[2] + Math.cos(yaw) * TOP.halka; t.yon = P - yaw; Object.assign(t.gez[0], { x: t.x, z: t.z, yon: t.yon }); };
    t.tut = (k, w) => { const [kx, ky, kz] = TOP.kol, s = Math.sin(t.yaw), c = Math.cos(t.yaw), sp = Math.sin(t.pitch), cp = Math.cos(t.pitch), h = ky * cp - kz * sp, b = ky * sp + kz * cp; for (const [e, n] of [['l', -1], ['r', 1]]) { k.elYon(e, V(s, .5, -c), w); k.elKoy(e, V(TOP.yer[0] + c * kx * n - s * b, TOP.yer[1] + h, TOP.yer[2] + s * kx * n + c * b), w); } }; }
  for (const id of ['pervaneSol', 'pervaneSag']) { const t = savasYeri(id, { sahip: 'demirhan', tus: 'Pervaneyi onar', yapiyor: 'pervaneyi onarıyor' }), hub = V(0, 1.02, .4), c = cark(.15, 3, PIRINC); c.position.copy(hub); t.g.add(c, kati(new THREE.BoxGeometry(.3, .34, .16), KOYU, 0, 1.02, .52), kati(sil(.05, .07, .86, 12), PIRINC, 0, .43, .52));
    t.tut = carkTut(t, .15, 1.35, hub); t.adim = (T, w) => { if (w > .3) t.aci = .8 * Math.sin(T * 3.4); }; t.ciz = () => { c.rotation.z = -t.aci; }; }
  for (const id of ['halatSol', 'halatSag']) { const t = savasYeri(id, { sahip: 'talia', tus: 'Halatı kes', yapiyor: 'halatı kesiyor' }), b = kati(new THREE.BoxGeometry(.035, .02, .3).translate(0, 0, .14), 0xb9c2c6, 0, 0, 0, INCE); b.visible = false; s.add(b);
    t.adim = T => { t.aci = Math.sin(T * 11); }; t.tut = (k, w) => { k.elYon('r', V(0, .1, 1).applyAxisAngle(EY, t.yon), w); k.elKoy('r', t.dunya(-.1 + t.aci * .09, 1.12, .5), w); k.elYon('l', V(-.3, -.2, 1).applyAxisAngle(EY, t.yon), w); k.elKoy('l', t.dunya(.16, 1.03, .55), w); };
    t.ciz = (T, el) => { b.visible = !!el; if (el) { b.position.copy(el.r); b.rotation.set(0, t.yon + .25, 0); } }; }
  return L;
}

