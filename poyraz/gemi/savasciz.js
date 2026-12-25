// Savaşın görünümü: korsan araçları, mermiler, halat, duman ve buhar topunun dönüşü. Kuralları savas.js yürütür; burası yalnızca çizer.
import * as THREE from 'three';
import { Yigin, boya, MUREKKEP } from './cizim.js';
import { kisi } from './kisi.js';
import { TUR } from './savas.js';
import { TOP, KANCA, BALON } from './plan.js';
const AHSAP = 0x7a5138, KOYU = 0x3f2c28, PIRINC = 0xc89b4b, CELIK = 0x4d5661, MOR = 0x8c4058, KOR = 0xd98a3a, BEZ = 0xc9b48a, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HAYDUT = [{ ten: 0xc98d6a, sac: 0x1f1f24, ust: 0x5d3a4c, alt: 0x2b2a30, bot: 0x33241c, gozluk: 0xc89b4b, atki: 0xd98a3a }, { ten: 0xa86f4e, sac: 0x7a4a2a, ust: 0x3f4a3c, alt: 0x3a3d49, bot: 0x33241c, sakal: 0x7a4a2a, tur: 'melon', sapka: 0x2b2a30 }];

/** Pırpır: tek kişilik çırpan kanat. -z burun */
function pirpir() {
  const g = new THREE.Group(), y = new Yigin();
  y.ekle(new THREE.CapsuleGeometry(.62, 2.5, 6, 14), AHSAP, [0, 0, .1], [PI / 2, 0, 0], [1, 1, .85]); for (const z of [-1, 0, 1.1]) y.ekle(new THREE.TorusGeometry(.62, .06, 6, 20), PIRINC, [0, 0, z], [], [1, .85, 1]);
  y.cubuk([0, -.1, -1.7], [0, -.1, -3.1], .11, CELIK, true).silindir(.22, .22, .6, PIRINC, [0, -.1, -1.8], [PI / 2, 0, 0]).silindir(.16, .2, 1, KOYU, [.35, .7, 1.1]).cubuk([0, 0, 1.6], [0, .2, 3.4], .12, KOYU, true);
  for (const e of [-1, 0, 1]) { const s = new THREE.Shape([[0, 0], [.55, 1.7], [-.55, 1.7]].map(q => new THREE.Vector2(...q))), k = new THREE.ShapeGeometry(s); k.rotateX(PI / 2); k.rotateY(e * .55); y.ekle(k, e ? KOR : MOR, [0, .2, 3.1]); }
  kisi(y, [0, -.05, .35], 0, 1.7, HAYDUT[0], { otur: true }); g.add(y.bitir(1.4, 1600));
  const kanat = [-1, 1].map(e => { const w = new Yigin(), s = new THREE.Shape([[0, -.7], [2.4, -1.1], [4.6, -.5], [4.1, .5], [3, .55], [2.6, 1.1], [1.5, .9], [.9, 1.4], [0, 1]].map(([a, b]) => new THREE.Vector2(a * e, b))), k = new THREE.ShapeGeometry(s); k.rotateX(PI / 2); w.ekle(k, BEZ); for (const [a, b] of [[4.6, -.5], [4.1, .5], [2.6, 1.1], [.9, 1.4]]) w.cubuk([0, .03, -.5], [a * e, .03, b], .05, KOYU, true); w.cubuk([0, .03, -.7], [2.4 * e, .03, -1.1], .07, KOYU, true).cubuk([2.4 * e, .03, -1.1], [4.6 * e, .03, -.5], .06, KOYU, true); const m = w.bitir(1.4, 1600); m.position.set(e * .5, .35, -.2); g.add(m); return m; });
  g.userData.can = (t, k) => { const a = Math.sin(t * 13 + k.id * 2) * .55; kanat[0].rotation.z = -a - .1; kanat[1].rotation.z = a + .1; }; return g;
}
/** Kancacı: yamalı balonlu, zıpkınlı buhar kayığı */
function kancaci() {
  const g = new THREE.Group(), y = new Yigin(), N = 14, kes = z => 1.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z) / 5.2, z < 0 ? 2 : 4)), .6);
  for (let i = 0; i < N; i++) { const z = -5 + (i + .5) * 10 / N, w = Math.max(.25, kes(z)), dz = 10 / N; y.kutu([w * 2, .35, dz + .02], AHSAP, [0, -.2, z]).kutu([w * 1.5, .6, dz + .02], KOYU, [0, -.65, z]); for (const e of [-1, 1]) y.kutu([.12, .7, dz + .04], i % 3 ? AHSAP : MOR, [e * w, .25, z]); }
  y.cubuk([0, 0, -4.8], [0, .5, -6.6], .1, KOYU, true).silindir(.75, .75, 1.9, CELIK, [0, .75, 2.6], [PI / 2, 0, 0], 18).silindir(.22, .3, 1.9, KOYU, [0, 1.8, 3]).kutu([.8, .5, .1], 0xff9a4a, [0, .7, 1.6]); for (const z of [1.9, 3.2]) y.ekle(new THREE.TorusGeometry(.77, .06, 6, 22), PIRINC, [0, .75, z]);
  for (const e of [-1, 1]) y.cubuk([e * 1.4, .1, 2.6], [e * 2.8, .5, 2.6], .12, CELIK, true).silindir(.3, .24, 1, PIRINC, [e * 2.8, .5, 2.6], [PI / 2, 0, 0]);
  // Balon: iki renk dilim, yamalar
  const pr = []; for (let i = 0; i <= 24; i++) { const s = 1 - i / 12; pr.push(new THREE.Vector2(Math.max(.001, 2.5 * Math.pow(1 - Math.pow(Math.abs(s), 2.2), .55)), -s * 6)); } const bg = new THREE.LatheGeometry(pr, 20); bg.rotateX(-PI / 2); y.ekle(bg, MOR, [0, 6, .2]); for (const z of [-3.6, -1.2, 1.2, 3.6]) y.ekle(new THREE.TorusGeometry(2.5 * Math.pow(1 - Math.pow(Math.abs(z / 6), 2.2), .55) + .02, .1, 6, 28), KOR, [0, 6, z + .2]);
  for (const [a, z] of [[.5, -2.4], [2.4, 0], [-.4, 2.3], [3.4, -2.2]]) y.kutu([.12, 1, 1.1], BEZ, [Math.cos(a) * 2.44, 6 + Math.sin(a) * 2.44, z + .2], [0, 0, a]);
  for (const e of [-1, 1]) for (const z of [-3, 0, 3]) y.cubuk([e * kes(z), .5, z], [e * 1.7, 4.3, z], .05, KOYU); for (const a of [0, PI / 2, PI, -PI / 2]) { const s = new THREE.Shape([[0, 0], [1.7, 1], [1.6, 2], [0, 1.7]].map(q => new THREE.Vector2(...q))), k = new THREE.ShapeGeometry(s); k.rotateX(PI / 2); k.rotateZ(a); y.ekle(k, KOR, [Math.cos(a) * 1.1, 6 + Math.sin(a) * 1.1, 4.4]); }
  kisi(y, [.3, -.02, .3], 0, 1.75, HAYDUT[1]); g.add(y.bitir(1.4, 1600));
  const z = new Yigin(); z.silindir(.2, .28, .9, CELIK, [0, .45, 0]).cubuk([0, 1, .7], [0, 1.05, -1.5], .11, PIRINC, true).cubuk([0, 1.05, -1.5], [0, 1.07, -2.1], .05, CELIK, true).ekle(new THREE.ConeGeometry(.14, .4, 8), CELIK, [0, 1.07, -2.25], [-PI / 2, 0, 0]); kisi(z, [0, -.02, 1.2], 0, 1.72, HAYDUT[0]); const zm = z.bitir(1.3, 900); zm.position.set(0, 0, -2.4); g.add(zm);
  const p = [-1, 1].map(e => { const w = new Yigin(); for (let i = 0; i < 3; i++) { const b = new THREE.BoxGeometry(.3, 1.3, .08); b.translate(0, .75, 0); b.rotateY(.5); b.rotateZ(i * PI * 2 / 3); w.ekle(b, KOYU); } const m = w.bitir(1.2, 900); m.position.set(e * 2.8, .5, 3.25); g.add(m); return m; });
  g.userData.can = (t, k) => { p.forEach((m, i) => m.rotation.z = (i ? -1 : 1) * t * 19); zm.rotation.y = (k.hal === 'nisan' || k.hal === 'bagli') ? k.donus ?? 0 : 0; }; return g;
}

/**
 * sahne: dünya (THREE.Scene), kok: geminin grubu, top: gemiKur'un döndürdüğü { don, namlu }.
 * guncelle(savas, g, dt): her karede. olay(o, g): savas.olay'dan gelen her olay için. topKamera(savas, g, konum, bakis): top başındaki kamera, dünya ekseninde.
 */
export function savasCiz(sahne, kok, top) {
  const grup = new THREE.Group(); sahne.add(grup); const havuz = { pirpir: [], kancaci: [] }, arac = new Map(), yap = { pirpir, kancaci }, o = new THREE.Object3D(), rk = new THREE.Color(); let t = 0, geri = 0;
  for (const [k, n] of [['pirpir', 1], ['kancaci', 1]]) for (let i = 0; i < n; i++) { const m = yap[k](); m.visible = false; grup.add(m); havuz[k].push(m); }
  const ornek = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; grup.add(m); return m; };
  // Duman ve buhar topakları
  const N = 150, par = [], puf = ornek(new THREE.IcosahedronGeometry(1, 1), boya(0xffffff, { transparent: true, opacity: .93 }), N); for (let i = 0; i < N; i++) puf.setColorAt(i, rk.set(0xffffff));
  const at = (p, v, r, omur, renk, buyu = 2) => { if (par.length >= N) par.shift(); par.push({ p: V(...p), v: V(...v), r, omur, t: 0, renk, buyu }); };
  const gulle = ornek(new THREE.SphereGeometry(.42, 12, 8), new THREE.MeshBasicMaterial({ color: MUREKKEP }), 16), iz = ornek(new THREE.BoxGeometry(.16, .16, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 40), hal = ornek(new THREE.CylinderGeometry(.09, .09, 1, 6), new THREE.MeshBasicMaterial({ color: 0x3a2a20 }), 40);
  // Balondaki delikler geminin üstünde görünür
  const yama = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.75, 7), new THREE.MeshBasicMaterial({ color: MUREKKEP, side: THREE.DoubleSide })); m.visible = false; kok.add(m); yama.push(m); } let ys = 0;
  const a = V(), b = V(), c = V(), YU = V(0, 1, 0), rast = n => (Math.random() - .5) * n;
  const parla = (p, n, r, renk, hiz = 8) => { for (let i = 0; i < n; i++) at(p, [rast(hiz), rast(hiz) + 1, rast(hiz)], r * (.6 + Math.random() * .7), .7 + Math.random() * .8, renk); };
  return {
    grup,
    olay(e, g) {
      if (e.tur === 'ates') { geri = 1; const s = this.agiz, h = this.yonu; if (s) for (let i = 0; i < 9; i++) at(s, [g.vx + h[0] * (6 + i * 2) + rast(3), g.vy + h[1] * 8 + rast(3), g.vz + h[2] * (6 + i * 2) + rast(3)], .22 + i * .04, .6 + i * .05, 0xf6efe0, 2.2); }
      else if (e.tur === 'isabet') { parla(e.p, 7, .8, 0xffc45a, 12); parla(e.p, 6, 1.1, 0x4b4346, 7); } else if (e.tur === 'dustu') { parla(e.p, 14, 1.7, 0xf0963e, 16); parla(e.p, 14, 2, 0x4b4346, 11); } else if (e.tur === 'kaya') parla(e.p, 8, 1.6, 0xb7a58c, 9);
      else if (e.tur === 'delik') { const m = yama[ys++ % yama.length]; m.position.set(...e.yer); a.set(e.yer[0], e.yer[1] - BALON.y, 0).normalize(); m.position.addScaledVector(a, .12); m.quaternion.setFromUnitVectors(c.set(0, 0, 1), a); m.visible = true; m.userData.sira = ys; }
      else if (e.yer) { const q = g.dunya(e.yer); parla(q, 10, .8, e.tur === 'kazan' ? 0xf6efe0 : 0x4b4346, 6); }
    },
    guncelle(savas, g, dt) {
      t += dt; const gor = new Set();
      for (const k of savas.korsan) {
        let m = arac.get(k.id); if (!m) { m = havuz[k.tur].find(q => !q.userData.dolu) ?? (() => { const q = yap[k.tur](); grup.add(q); havuz[k.tur].push(q); return q; })(); m.userData.dolu = true; m.visible = true; arac.set(k.id, m); } gor.add(k.id);
        m.position.set(...k.p); m.rotation.set(sik(k.v[1] / 40, -.5, .5) * (k.hal === 'dus' ? 2 : 1), -k.yon, -k.yat, 'YXZ'); if (k.tur === 'kancaci') { const [x, , z] = g.dunya(KANCA(k.yan)); k.donus = -(Math.atan2(x - k.p[0], -(z - k.p[2])) - k.yon); } m.userData.can(t, k);
        const oran = k.can / TUR[k.tur].can; if (Math.random() < dt * (k.hal === 'dus' ? 26 : k.tur === 'kancaci' ? 5 : 1.5) + dt * (1 - oran) * 9) at([k.p[0], k.p[1] + 1.8, k.p[2]], [k.v[0] * .3, 1.5, k.v[2] * .3], k.hal === 'dus' ? 1 : .5, 1.8, k.hal === 'dus' || oran < .7 ? 0x4b4346 : 0xe9e0cf, 2.4);
      }
      for (const [id, m] of arac) if (!gor.has(id)) { m.visible = false; m.userData.dolu = false; arac.delete(id); }
      // Gülleler, perçin izleri, halat
      gulle.count = Math.min(16, savas.mermi.length); savas.mermi.slice(0, 16).forEach((q, i) => { o.position.set(...q.p); o.quaternion.identity(); o.scale.setScalar(1.3); o.updateMatrix(); gulle.setMatrixAt(i, o.matrix); }); gulle.instanceMatrix.needsUpdate = true;
      let n = 0; for (const k of savas.korsan) if (k.ates > 0) for (let i = 0; i < 7 && n < 40; i++) { a.set(...k.p); b.set(...g.dunya([k.yan * BALON.r * .8, BALON.y - 1 + (i % 3) * 2, -12 + i * 4])); const u = (t * 2.6 + i / 7) % 1; o.position.lerpVectors(a, b, u); o.lookAt(b); o.scale.setScalar(1); o.updateMatrix(); iz.setMatrixAt(n++, o.matrix); } iz.count = n; iz.instanceMatrix.needsUpdate = true;
      n = 0; for (const k of savas.korsan) if (k.halat && n <= 28) { a.set(...g.dunya(KANCA(k.yan))); b.set(k.p[0], k.p[1] + 1, k.p[2]); const S = 12, nk = i => c.clone().lerpVectors(a, b, i / S).setY(a.y + (b.y - a.y) * i / S - Math.sin(PI * i / S) * 2.2); for (let i = 0; i < S; i++) { const p = nk(i), q = nk(i + 1), d = q.clone().sub(p); o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(YU, c.copy(d).normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); hal.setMatrixAt(n++, o.matrix); } } hal.count = n; hal.instanceMatrix.needsUpdate = true;
      for (let i = par.length; i--;) { const q = par[i]; if ((q.t += dt) > q.omur) { par.splice(i, 1); continue; } q.v.multiplyScalar(1 - Math.min(1, dt * 1.6)); q.p.addScaledVector(q.v, dt); }
      puf.count = par.length; par.forEach((q, i) => { const k = q.t / q.omur; o.position.copy(q.p); o.quaternion.identity(); o.scale.setScalar(Math.max(.001, q.r * (1 + q.buyu * k) * (1 - k * k * k))); o.updateMatrix(); puf.setMatrixAt(i, o.matrix); puf.setColorAt(i, rk.set(q.renk)); }); puf.instanceMatrix.needsUpdate = true; puf.instanceColor.needsUpdate = true;
      const acik = yama.filter(m => m.visible).sort((x, y) => x.userData.sira - y.userData.sira); while (acik.length > g.delik) acik.shift().visible = false;
      geri = Math.max(0, geri - dt * 3.5); top.don.rotation.y = -savas.top.yaw; top.namlu.rotation.x = savas.top.pitch; top.namlu.position.z = geri * geri * .3;
      kok.updateMatrixWorld(); a.set(0, 0, -TOP.boy).applyMatrix4(top.namlu.matrixWorld); b.set(0, 0, 0).applyMatrix4(top.namlu.matrixWorld); this.agiz = a.toArray(); this.yonu = c.copy(a).sub(b).normalize().toArray();
    },
    topKamera(savas, konum, bakis) { const { yaw, pitch } = savas.top, s = Math.sin(yaw), k = Math.cos(yaw), y = (u, h, yan) => [TOP.yer[0] + s * u + k * yan, TOP.yer[1] + h, TOP.yer[2] - k * u + s * yan]; konum.set(...y(-2.7, .92 - pitch * 1.1, .55)).applyMatrix4(kok.matrixWorld); bakis.set(...y(60, .92 + Math.tan(pitch) * 60, .55)).applyMatrix4(kok.matrixWorld); },
  };
}
const sik = (x, p, q) => Math.min(q, Math.max(p, x));
