// Zeplinin görünümü. Başlangıç noktası ana güvertenin ortası; -z burun, +y yukarı. Kat planı ve çarpışma ölçüleri plan.js'ten gelir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Yigin, boya, cizgili } from './cizim.js';
import { BALON, GOVDE, KAT, KATI, MERDIVEN, AMBAR_AGZI, AMBAR_INIS, SANDIK_BOY, SANDIK_YER, KOLTUK, ALAN, TOP, yari } from './plan.js';
import { kisi, yolcuRenk, EKIP } from './kisi.js';
const AHSAP = 0x9c6b43, KOYU = 0x5a3e2e, PIRINC = 0xc89b4b, CELIK = 0x5b6673, KREM = 0xe6dec8, PAS = 0xc7583c, KOBALT = 0x2c5e7a, BAKIR = 0xb36a43, FENER = 0xffd98a, HARDAL = 0xb9833c, KIRMIZI = 0x8c3b32;
const K = BALON.r / 8.5, B = BALON.y, YB = BALON.boy / 2, U = KAT.ust, A = KAT.ambar, L = GOVDE.L, PI = Math.PI;
const yaricap = s => BALON.r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), s < 0 ? 2.3 : 1.9)), .56); // s: -1 burun, 1 kuyruk

function kumas(ad) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#eee3c6'; x.fillRect(0, 0, 2048, 1024);
  const ton = ['#efe5cb', '#e8dcbc', '#f3ead2', '#e4d6b4']; for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) { x.fillStyle = ton[(i * 7 + j * 5 + (i * j) % 3) % 4]; x.fillRect(i * 128, j * 85.4, 128, 86); }
  // v ekseni boyuna: 0 kuyruk, 1024 burun
  x.fillStyle = '#c7583c'; x.fillRect(0, 0, 2048, 150); x.fillRect(0, 905, 2048, 119); x.fillRect(0, 640, 2048, 44); x.fillStyle = '#2c5e7a'; x.fillRect(0, 160, 2048, 22); x.fillRect(0, 700, 2048, 14); x.fillRect(0, 878, 2048, 18);
  x.strokeStyle = '#8a7452'; x.lineWidth = 3; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 1024); x.stroke(); } x.lineWidth = 2; for (let j = 1; j < 12; j++) { x.beginPath(); x.moveTo(0, j * 85.4); x.lineTo(2048, j * 85.4); x.stroke(); }
  for (const [i, j, r] of [[3, 4, '#d9b98a'], [9, 6, '#cfa77a'], [12, 3, '#d9c08f'], [6, 7, '#c99f72'], [14, 5, '#d6b07f']]) { x.fillStyle = r; x.fillRect(i * 128 + 22, j * 85 + 14, 78, 54); x.strokeStyle = '#6b4e35'; x.setLineDash([9, 7]); x.lineWidth = 3; x.strokeRect(i * 128 + 28, j * 85 + 20, 66, 42); x.setLineDash([]); }
  x.font = '800 104px "Barlow Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [u, a] of [[512, -Math.PI / 2], [1536, Math.PI / 2]]) { x.save(); x.translate(u, 411); x.rotate(a); x.scale(1, 1.7); x.lineWidth = 14; x.strokeStyle = '#f3ead2'; x.strokeText(ad, 0, 0); x.fillStyle = '#23405a'; x.fillText(ad, 0, 0); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const kes = a => { const z = -Math.cos(a) * L; return [Math.max(.001, yari(z)), z]; }, cevre = (n, f) => { for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, sag = a <= PI, [w, z] = kes(sag ? a : 2 * PI - a); f(sag ? w : -w, z, i); } }, kalkik = z => z < -12 ? -(z + 12) * .16 : 0;
function tekne() { // yatay kesitlerden örülen ahşap gövde
  const N = 56, kat = [[0, 1], [-1.2, 1.03], [-3.3, .95], [-4.7, .62], [-5.4, .25]], p = [], ix = [];
  for (const [y, k] of kat) for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, sag = a <= PI, [w, z] = kes(sag ? a : 2 * PI - a); p.push((sag ? w : -w) * k, y + kalkik(z) * (1 + y / 5.4), z * (.55 + .45 * k)); }
  for (let j = 0; j < kat.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; ix.push(a, b, c, b, d, c); }
  const alt = (kat.length - 1) * N; for (let i = 1; i < N - 1; i++) ix.push(alt, alt + i + 1, alt + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const orta = b => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], boyu = b => [b[3] - b[0], b[4] - b[1], b[5] - b[2]];

/** Kat planındaki duvar, zemin, eşya, korkuluk ve merdivenler */
function planCiz(y, cam) {
  for (const { tur, b, renk } of KATI) {
    if (tur === 'gizli') continue; const m = orta(b), d = boyu(b);
    if (tur === 'cam') { const g = new THREE.BoxGeometry(...d); g.translate(...m); cam.push(g); const x = d[0] > d[2]; y.kutu(x ? [.05, d[1], .08] : [.08, d[1], .05], KOYU, m); y.kutu(x ? [d[0], .05, .08] : [.08, .05, d[2]], KOYU, m); }
    else if (tur === 'kork') { const x = d[0] > d[2], u = x ? d[0] : d[2], n = Math.max(1, Math.round(u / 1.3)), q = t => x ? [b[0] + u * t, m[2]] : [m[0], b[2] + u * t]; for (let i = 0; i <= n; i++) { const [a, c] = q(i / n); y.kutu([.08, 1.05, .08], KOYU, [a, b[1] + .52, c]); } for (const [h, r, c] of [[1.05, .1, KOYU], [.55, .05, PIRINC]]) y.kutu(x ? [u, r, r] : [r, r, u], c, [m[0], b[1] + h, m[2]]); }
    else y.kutu(d, renk, m);
  }
  for (const b of KATI) if (b.tur === 'zemin') for (let x = b.b[0] + .5; x < b.b[3]; x += .5) y.ekle(new THREE.BoxGeometry(.04, .02, b.b[5] - b.b[2]), 0x8a6240, [x, b.b[4], (b.b[2] + b.b[5]) / 2], [], 1, false);
  for (const m of MERDIVEN) { const n = 12, w = m.x1 - m.x0, x = (m.x0 + m.x1) / 2; for (let i = 0; i < n; i++) y.kutu([w, .07, .36], AHSAP, [x, m.y[0] + (m.y[1] - m.y[0]) * (i + 1) / n - .035, m.z[0] + (m.z[1] - m.z[0]) * (i + .5) / n]);
    for (const e of [m.x0, m.x1]) { y.cubuk([e, m.y[0], m.z[0]], [e, m.y[1], m.z[1]], .08, KOYU, true); if (m.ad === 'ana-ust') { y.cubuk([e, m.y[0] + 1, m.z[0]], [e, m.y[1] + 1, m.z[1]], .045, KOYU, true); y.cubuk([e, 0, m.z[0]], [e, 1, m.z[0]], .05, KOYU, true); } } }
}
const hamak = (y, a, b, renk) => { for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, q = t => [a[0] + (b[0] - a[0]) * t, a[1] - .55 * Math.sin(PI * t), a[2] + (b[2] - a[2]) * t], p = q(t0), r = q(t1), g = new THREE.BoxGeometry(.75, .05, Math.hypot(...p.map((v, j) => v - r[j])) + .03); const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...p), new THREE.Vector3(...r), new THREE.Vector3(0, 1, 0)); g.applyMatrix4(m); y.ekle(g, renk, p.map((v, j) => (v + r[j]) / 2)); } for (const p of [a, b]) y.cubuk([p[0], U, p[2]], [p[0], U + 1.75, p[2]], .06, KOYU, true); };
const yatak = (y, [x0, , z0, x1, h, z1], renk) => { const m = (x0 + x1) / 2, w = x1 - x0 - .08; y.kutu([w, .14, z1 - z0 - .08], KREM, [m, h + .05, (z0 + z1) / 2]).kutu([w + .03, .12, (z1 - z0) * .62], renk, [m, h + .1, z0 + (z1 - z0) * .66]).kutu([w * .7, .12, .3], 0xfffaf0, [m, h + .16, z0 + .28]); };
const fener = (y, p) => y.kutu([.18, .26, .18], FENER, p).kutu([.24, .06, .24], PIRINC, [p[0], p[1] + .16, p[2]]).kutu([.24, .05, .24], PIRINC, [p[0], p[1] - .15, p[2]]);

/** Tayfanın kişisel ve iş eşyası */
function donat(y) {
  // Sera: dümen köşkü
  y.kutu([.24, .7, .2], KOYU, [0, U + .8, -11.85]);
  y.silindir(.13, .17, .95, PIRINC, [-1.1, U + .48, -11.7]).ekle(new THREE.CylinderGeometry(.24, .24, .14, 20), PIRINC, [-1.1, U + 1.12, -11.7], [PI / 2, 0, 0]).ekle(new THREE.CylinderGeometry(.19, .19, .16, 20), 0xfffaf0, [-1.1, U + 1.12, -11.69], [PI / 2, 0, 0], 1, false); y.kutu([.5, .02, 1.5], 0xefe0b8, [1.55, U + .915, -10.6]).ekle(new THREE.SphereGeometry(.12, 12, 8), PIRINC, [1.55, U + 1, -11.3]);
  y.silindir(.24, .3, .5, PIRINC, [0, 6.1, -10.7]).ekle(new THREE.SphereGeometry(.28, 12, 8), FENER, [0, 6.45, -10.7]); fener(y, [1.6, 5.4, -12.2]);
  // Sera: harita odası
  y.kutu([1.2, .02, 1.9], 0xefe0b8, [1.45, .87, -10.5]).kutu([.5, .03, .7], 0x9cc3c0, [1.55, .885, -10.8]).kutu([.3, .03, .4], 0xb9c48a, [1.25, .89, -10.1]); for (let i = 0; i < 4; i++) y.silindir(.05, .05, 1, [0xefe0b8, PAS, KREM, KOBALT][i], [2, .95, -9.55 - i * .1], [0, 0, PI / 2]);
  y.ekle(new THREE.SphereGeometry(.3, 18, 12), 0x6fa5a8, [2.1, 1.35, -8.3]).ekle(new THREE.TorusGeometry(.35, .025, 6, 24), PIRINC, [2.1, 1.35, -8.3]).silindir(.05, .2, 1, KOYU, [2.1, .5, -8.3]); yatak(y, [-2.4, 0, -12.8, -1.35, .55, -10.7], KOBALT); for (let i = 0; i < 9; i++) y.silindir(.05, .05, .5, i % 3 ? 0xefe0b8 : PAS, [-1.86, .5 + Math.floor(i / 3) * .5, -9.8 + (i % 3) * .5], [0, 0, PI / 2]); fener(y, [0, 2.6, -10.2]);
  // Orhan: sinyal ve top güvertesi
  y.silindir(.3, .42, .4, CELIK, [0, U + .9, 1.6]); // buhar topu döner, gemiKur içinde ayrıca kurulur
  y.cubuk([2.7, U, -2.4], [2.7, U + 3.2, -2.4], .07, KOYU, true); y.silindir(.3, .3, .36, CELIK, [2.7, U + 2.75, -2.55], [PI / 2, 0, 0], 18).silindir(.25, .25, .1, FENER, [2.7, U + 2.75, -2.78], [PI / 2, 0, 0], 18); for (const [e, c] of [[-1, KREM], [1, KOBALT]]) { y.cubuk([2.7, U + 3.1, -2.4], [2.7 + e * .7, U + 3.5, -2.4], .025, KOYU); y.kutu([.5, .4, .03], c, [2.7 + e * .62, U + 3.3, -2.4]); }
  for (let i = 0; i < 12; i++) y.kutu([.06, .3, .32], KOYU, [2.44, U + .3 + Math.floor(i / 3) * .42, -3.85 + (i % 3) * .44]).kutu([.05, .13, .24], [0xfffaf0, 0xefe0b8, PAS][i % 3], [2.4, U + .22 + Math.floor(i / 3) * .42, -3.85 + (i % 3) * .44]);
  y.kutu([.5, .4, .4], KOBALT, [2.2, U + 1, -4.45]).silindir(.13, .13, .06, PIRINC, [2.2, U + 1.02, -4.24], [PI / 2, 0, 0]).kutu([.5, .03, .35], 0xfffaf0, [1.6, U + .82, -4.4]); hamak(y, [-2.95, U + 1.5, -4.45], [-1.05, U + 1.5, -4.45], KIRMIZI);
  for (const e of [-2.9, 2.9]) for (const z of [-4.85, -2.35]) y.cubuk([e, U, z], [e, U + 2.45, z], .06, KOYU, true); y.kutu([6.2, .07, 2.9], KIRMIZI, [0, U + 2.5, -3.6]).kutu([6.2, .26, .05], KREM, [0, U + 2.36, -2.14]);
  // Yolcu salonu
  for (const z of [-3.2, -.6]) fener(y, [0, 2.6, z]); y.kutu([1.3, .02, 8.2], KIRMIZI, [0, .02, -.5]).kutu([1.1, .02, 7.9], HARDAL, [0, .03, -.5]).kutu([.9, .02, 7.7], KIRMIZI, [0, .04, -.5]); y.cubuk([-2.48, 1.1, 3.1], [-2.48, 2.9, 3.1], .09, CELIK, true); y.kutu([.35, .3, .04], 0xff9a4a, [-2.48, .5, 2.48]);
  for (let i = 0; i < 6; i++) y.kutu([.6, .32, .34], [PAS, AHSAP, 0x4b5548, HARDAL, KOYU, KOBALT][i], [2.4, .35 + (i % 3) * .5, 2.95 + Math.floor(i / 3) * .5]);
  for (const e of [-1, 1]) y.silindir(.06, .05, .1, 0xfffaf0, [e * 2.1, .8, -2.5]).silindir(.12, .1, .16, PIRINC, [e * 2.35, .83, -2.45]);
  // Ambar: balast tankı, bavullar, vinç
  y.silindir(.8, .8, 2.3, CELIK, [-2.4, A + .95, -3.6], [0, 0, PI / 2], 20); for (const x of [-3.2, -2.4, -1.6]) y.ekle(new THREE.TorusGeometry(.82, .06, 6, 24), PIRINC, [x, A + .95, -3.6], [0, PI / 2, 0]); for (let i = 0; i < 9; i++) y.kutu([.65, .34, .9], [PAS, AHSAP, 0x4b5548, HARDAL, KOBALT][i % 5], [1.85 + (i % 3) * .78, A + 1.48 + Math.floor(i / 6) * .36, -4.3 + (Math.floor(i / 3) % 2) * .6]);
  for (let i = 0; i < 6; i++) y.silindir(.36, .36, .95, i % 2 ? AHSAP : KOYU, [-2.9 + (i % 3) * .8, A + .48, -1.3 + Math.floor(i / 3) * .8]); fener(y, [0, -.5, 1]); fener(y, [-3.2, -.5, 5]);
  y.cubuk([2.7, U, 10.7], [2.7, U + 3, 10.7], .13, KOYU, true); y.cubuk([2.7, U + 2.6, 10.7], [.3, U + 2.9, 7.4], .1, KOYU, true); y.cubuk([2.7, U + 1.2, 10.7], [1.5, U + 2.7, 9.05], .07, KOYU, true); y.cubuk([.3, U + 2.85, 7.4], [.3, 1.8, 7.4], .025, KOYU); y.silindir(.16, .16, .14, PIRINC, [.3, U + 2.85, 7.4], [PI / 2, 0, 0]).ekle(new THREE.TorusGeometry(.13, .035, 6, 14, 4.6), CELIK, [.3, 1.66, 7.4]);
  // Demirhan: kazan dairesi
  y.silindir(1.25, 1.25, 4, CELIK, [1, 1.55, 14.65], [PI / 2, 0, 0], 24); for (const z of [12.9, 14.6, 16.3]) y.ekle(new THREE.TorusGeometry(1.27, .07, 6, 28), PIRINC, [1, 1.55, z]); y.ekle(new THREE.SphereGeometry(1.22, 20, 10), BAKIR, [1, 1.55, 12.7], [], [1, 1, .25]).silindir(.42, .42, .12, KOYU, [1, 1.25, 12.38], [PI / 2, 0, 0], 18).silindir(.33, .33, .14, 0xff9a4a, [1, 1.25, 12.36], [PI / 2, 0, 0], 18).kutu([2.2, .4, 3.8], KOYU, [1, .2, 14.6]);
  for (const [a, b] of [[.45, 2.1], [1, 2.3], [1.55, 2.1]]) y.silindir(.15, .15, .1, PIRINC, [a, b, 12.4], [PI / 2, 0, 0], 16).silindir(.11, .11, .12, 0xfffaf0, [a, b, 12.39], [PI / 2, 0, 0], 16);
  for (let i = 0; i < 14; i++) y.ekle(new THREE.DodecahedronGeometry(.2), 0x2a2a30, [2.2 + (i % 3) * .27, .95 + (i % 2) * .1, 10.8 + (i * .37) % 1.3]); yatak(y, [-2.9, 0, 14.6, -1.95, .5, 16.7], HARDAL); for (let i = 0; i < 5; i++) y.kutu([.05, .5 - i * .05, .1], i % 2 ? PIRINC : CELIK, [-2.9, 1.35, 12.5 + i * .35]); y.kutu([.35, .25, .5], PAS, [-2.62, 1.08, 13.7]).kutu([.3, .2, .3], CELIK, [-2.62, 1.05, 12.7]); y.cubuk([-.1, 2.5, 12.8], [-2.8, 2.7, 12.8], .07, BAKIR, true); fener(y, [-1.5, 2.6, 12]);
  y.cubuk([1, 2.5, 16], [1, 2.5, 17.7], .34, BAKIR, true); y.cubuk([1, 2.5, 17.6], [-5.8, 3.5, 20.6], .34, CELIK, true); y.cubuk([-5.8, 3.4, 20.6], [-6.4, 5, 20.8], .5, PIRINC, true);
  // Talia: arma atölyesi
  y.kutu([.5, .1, .24], KOYU, [-.5, U + .85, 13.35]).kutu([.12, .32, .2], KOYU, [-.3, U + 1.02, 13.35]).kutu([.5, .12, .16], KOYU, [-.48, U + 1.2, 13.35]).silindir(.12, .12, .04, PIRINC, [-.2, U + 1.05, 13.35], [0, 0, PI / 2]).kutu([1, .03, .8], 0xefe5cb, [.35, U + .82, 13.4]).kutu([.4, .035, .4], PAS, [.5, U + .83, 13.4]);
  for (let i = 0; i < 6; i++) y.silindir(.17, .17, 1.5, [0xefe5cb, PAS, KOBALT, HARDAL, KREM, KIRMIZI][i], [2.1 + (i % 3) * .32, U + 1.48 + Math.floor(i / 3) * .3, 16], [PI / 2, 0, 0]); for (let i = 0; i < 5; i++) y.ekle(new THREE.TorusGeometry(.3, .07, 6, 18), 0xbfa682, [-2.25, U + .77 + i * .1, 16.2], [PI / 2, 0, 0]); hamak(y, [2.75, U + 1.5, 11.4], [2.75, U + 1.5, 13.6], HARDAL);
  for (const e of [-.25, .25]) y.cubuk([1.4 + e, U, 15], [1.4 + e, B - yaricap(.3) + .5, 15.4], .04, KOYU, true); for (let h = U + .4; h < B - yaricap(.3); h += .4) y.cubuk([1.15, h, 15.02 + (h - U) * .08], [1.65, h, 15.02 + (h - U) * .08], .03, AHSAP);
  // Baş güverte: ırgat ve baş feneri
  y.silindir(.4, .4, 1.3, KOYU, [0, .9, -15.7], [0, 0, PI / 2]); y.cubuk([0, 1.3, -18.6], [0, 3, -20.6], .1, KOYU, true); y.kutu([.4, .55, .4], FENER, [0, 3.2, -20.7]).kutu([.52, .12, .52], PIRINC, [0, 3.52, -20.7]);
}

export function gemiKur(ad = 'POYRAZ') {
  const kok = new THREE.Group();
  // Balon
  const pr = []; for (let i = 0; i <= 56; i++) { const s = 1 - 2 * i / 56; pr.push(new THREE.Vector2(Math.max(.001, yaricap(s)), -s * YB)); }
  const bg = new THREE.LatheGeometry(pr, 56); bg.rotateX(-PI / 2); const balon = cizgili(bg, boya(0xffffff, { map: kumas(ad) }), 2.2); balon.position.y = B; kok.add(balon);
  const y = new Yigin(), cam = [];
  for (const s of [-.78, -.52, -.26, 0, .26, .52, .74]) y.ekle(new THREE.TorusGeometry(yaricap(s) + .04, .13, 6, 56), KOYU, [0, B, s * YB], [], 1, false);
  y.ekle(new THREE.SphereGeometry(2.1, 18, 12), PIRINC, [0, B, -YB + 1.1], [], [1, 1, .8]); y.silindir(.24, .24, 3.6, PIRINC, [0, B, -YB - 1.6], [PI / 2, 0, 0]);
  // Kuyruk yüzeyleri
  const kanat = new THREE.Shape([[0, 0], [9.5, 2.2], [10.5, 5.6], [10, 7.2], [0, 7.2]].map(q => new THREE.Vector2(q[0] * K, q[1] * K))), kg = new THREE.ExtrudeGeometry(kanat, { depth: .5, bevelEnabled: false }); kg.translate(0, 0, -.25); kg.rotateX(PI / 2);
  for (const [a, c] of [[0, KOBALT], [PI / 2, PAS], [PI, KOBALT], [-PI / 2, PAS]]) { const g = kg.clone(); if (Math.abs(a) === PI / 2) g.scale(.82, 1, 1); g.rotateZ(a); y.ekle(g, c, [0, B, 16.5 * K]); }
  // Gövde ve ana güverte
  y.ekle(tekne(), AHSAP); const gv = new THREE.Shape(); cevre(56, (x, z, i) => gv[i ? 'lineTo' : 'moveTo'](x * .985, -z)); for (const [x0, z0, x1, z1] of [AMBAR_AGZI, AMBAR_INIS]) gv.holes.push(new THREE.Path([[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]].map(q => new THREE.Vector2(...q))));
  const gg = new THREE.ShapeGeometry(gv); gg.rotateX(-PI / 2); y.ekle(gg, 0xb98957, [0, -.01, 0], [], 1, false);
  for (let x = -4; x <= 4; x += .5) { const ucu = 13 - Math.abs(x) * .6, ek = (a, b) => b > a && y.ekle(new THREE.BoxGeometry(.04, .02, b - a), 0x8a6240, [x, 0, (a + b) / 2], [], 1, false); Math.abs(x) < 2.7 ? (ek(-ucu, 5.4), ek(9.5, 16)) : x > 2.8 ? (ek(-ucu, 5.5), ek(9.6, 16)) : ek(-ucu, 16); }
  for (const [k, r, w] of [[-1.2, PIRINC, 1.03], [-3.3, KOYU, .95]]) { let on; cevre(56, (x, z) => { const q = [x * w * 1.01, k + kalkik(z) * (1 + k / 5.4), z * (.55 + .45 * w)]; if (on) y.cubuk(on, q, .1, r); on = q; }); }
  for (const z of [-3.5, -1.5, .5, 2.5]) for (const e of [-1, 1]) y.silindir(.42, .42, .12, PIRINC, [e * (yari(z) * 1 + .02), -2.3, z], [0, 0, PI / 2], 18).silindir(.3, .3, .16, FENER, [e * (yari(z) * 1 + .02), -2.3, z], [0, 0, PI / 2], 18);
  let on; cevre(64, (x, z, i) => { const q = [x * .985, kalkik(z), z], u = [q[0], q[1] + 1.05, q[2]]; if (i % 2 === 0) y.cubuk([q[0], 0, q[2]], u, .06, KOYU); if (on) { y.cubuk(on, u, .09, KOYU, true); y.cubuk([on[0], on[1] - .5, on[2]], [u[0], u[1] - .5, u[2]], .035, PIRINC); } on = u; });
  planCiz(y, cam); donat(y);
  // Pervane kolları
  const PX = 9.8, PZ = 12.5; for (const e of [-1, 1]) { y.cubuk([e * 4.4, -.6, PZ], [e * PX, .4, PZ], .24, CELIK, true); y.cubuk([e * 4.2, -2.8, PZ], [e * PX, .1, PZ], .15, KOYU, true); y.silindir(.95, .75, 4.2, PIRINC, [e * PX, .4, PZ + .3], [PI / 2, 0, 0], 18); y.ekle(new THREE.SphereGeometry(.95, 16, 10), PAS, [e * PX, .4, PZ - 1.8]); }
  // Askı halatları
  for (const e of [-1, 1]) for (const [z, zb] of [[-15, -25], [-10, -16], [-5.5, -8], [0, 0], [5, 7], [10, 15], [15.5, 25]]) { const w = yari(z) * .985, r = yaricap(zb / YB); y.cubuk([e * w, 1, z], [e * r * Math.cos(-.95), B + r * Math.sin(-.95), zb], .075, KOYU); y.cubuk([e * w, 1, z], [e * r * Math.cos(-1.2), B + r * Math.sin(-1.2), zb * .8], .05, KOYU); }
  for (const e of [-1, 1]) fener(y, [e * 4, 1.4, -11]);
  kok.add(y.bitir(1.5));
  const cg = new THREE.Mesh(mergeGeometries(cam), new THREE.MeshBasicMaterial({ color: 0xc4e6ea, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide })); kok.add(cg);
  // Ekip (geçici figürler) ve yolcular
  const ekip = {}; for (const a of ALAN) if (EKIP[a.kim] && a.id !== 'harita') { const q = new Yigin(), [boy, r, ek] = EKIP[a.kim]; kisi(q, [0, 0, 0], 0, boy, r, ek); const m = q.bitir(1.2, 300); m.position.set(...a.dur); m.rotation.y = -a.yon; kok.add(m); ekip[a.kim] = m; }
  const yolcu = KOLTUK.map(([x, z, k], i) => { const q = new Yigin(); kisi(q, [0, 0, 0], 0, 1.62 + (i * 7 % 5) * .05, yolcuRenk(i), { otur: true }); const m = q.bitir(1.2, 300); m.position.set(x, 0, z + (k ? -.12 : .12)); m.rotation.y = k ? PI : 0; kok.add(m); return m; });
  // Hareketli parçalar
  const pervane = [-1, 1].map(e => { const p = new Yigin(); for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(.75, 3.3, .13); g.translate(0, 1.9, 0); g.rotateY(.45); g.rotateZ(i * PI / 2); p.ekle(g, KOYU); } p.ekle(new THREE.SphereGeometry(.45, 12, 8), PIRINC); const m = p.bitir(1.3); m.position.set(e * PX, .4, PZ + 2.6); kok.add(m); return m; });
  const disk = pervane.map(p => { const m = new THREE.Mesh(new THREE.CircleGeometry(3.55, 32), new THREE.MeshBasicMaterial({ color: 0x5a3e2e, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(p.position); kok.add(m); return m; });
  const dy = new Yigin(); for (const e of [-1, 1]) { const g = new THREE.BoxGeometry(.45, 6 * K, 2.6 * K); g.translate(0, e * 5.2 * K, 1.3 * K); dy.ekle(g, KREM); } const dumen = dy.bitir(1.5); dumen.position.set(0, B, 23.8 * K); kok.add(dumen);
  // Dümen çarkı
  const ck = new Yigin(); ck.ekle(new THREE.TorusGeometry(.52, .05, 8, 28), AHSAP).silindir(.1, .1, .16, PIRINC, [0, 0, -.03], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) ck.ekle(new THREE.BoxGeometry(1.36, .05, .05), KOYU, [], [0, 0, i * PI / 4]); const cark = ck.bitir(1.3, 300); cark.position.set(0, U + 1.12, -11.62); kok.add(cark); let carkA = 0;
  // Buhar topu: don yatayda, namlu düşeyde döner (savas.top.yaw / pitch)
  const top = { don: new THREE.Group(), namlu: new THREE.Group() }; { const t = new Yigin(), n = new Yigin(), [kx, ky, kz] = TOP.kol; for (const e of [-1, 1]) t.kutu([.08, .5, .3], KOYU, [e * .27, -.08, 0]); t.silindir(.32, .32, .08, PIRINC, [0, -.24, 0]); n.cubuk([0, 0, .55], [0, 0, -TOP.boy], .15, PIRINC, true); n.cubuk([0, 0, -TOP.boy + .4], [0, 0, -TOP.boy], .2, KOYU, true); for (const z of [-.5, -1.2]) n.ekle(new THREE.TorusGeometry(.16, .035, 6, 18), KOYU, [0, 0, z]); n.ekle(new THREE.SphereGeometry(.25, 14, 10), BAKIR, [0, 0, .5]).silindir(.11, .11, .5, BAKIR, [0, .28, .25], [PI / 2, 0, 0]); for (const e of [-1, 1]) n.cubuk([e * .12, 0, .5], [e * kx, ky, kz], .035, CELIK, true).cubuk([e * kx, ky - .1, kz], [e * kx, ky + .1, kz], .04, KOYU, true);
    top.namlu.add(n.bitir(1.3, 300)); top.don.add(t.bitir(1.3, 300), top.namlu); top.don.position.set(...TOP.yer); top.namlu.rotation.x = .05; kok.add(top.don); }
  // Ambardaki sandıklar: yük ayarı görünür
  const sandik = SANDIK_YER.map((p, i) => { const s = new Yigin(), b = SANDIK_BOY; s.kutu([b - .04, b - .04, b - .04], [0xc89b6a, 0xb07d50, 0xa87549][(i * 5) % 3]).kutu([b, .1, b], KOYU, [0, .3, 0]).kutu([b, .1, b], KOYU, [0, -.3, 0]); const g = s.bitir(1.1, 300); g.position.set(...p); kok.add(g); return g; });
  // Gemi gezisinde bulunulan odayı aydınlatan lamba
  const lamba = new THREE.PointLight(0xffd9a0, 0, 14, 1.2); kok.add(lamba);
  // Duman
  const N = 26, duman = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), boya(0xf6efe0, { transparent: true, opacity: .92 }), N), par = Array.from({ length: N }, (_, i) => ({ t: i / N * 5, p: new THREE.Vector3(), v: new THREE.Vector3() })), o = new THREE.Object3D(), agiz = new THREE.Vector3(); duman.frustumCulled = false;
  let don = 0;
  return { kok, duman, lamba, ekip, cark, top, guncelle(g, dt, w) {
    kok.position.set(g.x, g.y, g.z); kok.rotation.set(g.yunus, -g.yon, -g.yatis, 'YXZ');
    const h = g.durum === 'bagli' ? 0 : g.guc * 22 + (g.durum === 'cekiliyor' ? 4 : 0); don += h * dt; pervane.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * don; disk[i].material.opacity = Math.min(.24, Math.abs(h) * .012); }); dumen.rotation.y = g.dumen * .5; carkA += (-g.dumen * 1.9 - carkA) * Math.min(1, dt * 5); cark.rotation.z = carkA;
    sandik.forEach((s, i) => s.visible = i < g.sandik); yolcu.forEach((s, i) => s.visible = (i * 5) % 12 < g.yolcu);
    kok.updateMatrixWorld(); agiz.set(-6.5, 5.4, 20.9).applyMatrix4(kok.matrixWorld); const guc = .35 + Math.abs(g.guc);
    par.forEach((q, i) => { q.t += dt; if (q.t > 5) { q.t %= 5; q.p.copy(agiz); q.v.set(g.vx * .3 - Math.cos(g.yon) * 1.2, g.vy + 1.6, g.vz * .3 - Math.sin(g.yon) * 1.2); q.b = guc; } q.v.x += (w[0] - q.v.x) * dt * .8; q.v.z += (w[1] - q.v.z) * dt * .8; q.p.addScaledVector(q.v, dt); const k = q.t / 5, b = q.b ? (.7 + 3.2 * k) * (1 - k * k * k) * Math.min(1.1, q.b) : 0; o.position.copy(q.p); o.scale.setScalar(Math.max(.0001, b)); o.updateMatrix(); duman.setMatrixAt(i, o.matrix); }); duman.instanceMatrix.needsUpdate = true;
  } };
}
