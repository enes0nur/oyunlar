// Zeplinin kat planı: ölçüler, tayfa alanları, zemin ve engeller. Çizim (gemi.js) ve karakter çarpışması aynı listeden beslenir.
// Eksenler gemiye bağlıdır: başlangıç ana güvertenin ortası, +x sancak (sağ), -x iskele (sol), -z burun, +y yukarı. Birim metre. Çizimden bağımsızdır.
export const BALON = { boy: 96, r: 13.6, y: 21.5 }, GOVDE = { L: 20, W: 4.7 };
/** Yürünen katlar: ambar, ana güverte, üst güverte */
export const KAT = { ambar: -3.2, ana: 0, ust: 3.1 };
/** z'deki güverte yarı genişliği (küpeşteye kadar) */
export const yari = z => { const s = Math.max(-1, Math.min(1, z / GOVDE.L)), k = Math.sqrt(1 - s * s); return GOVDE.W * Math.pow(k, s < 0 ? .75 : .25); };

const AHSAP = 0x9c6b43, KOYU = 0x5a3e2e, ZEMIN = 0xb98957, KREM = 0xe6dec8, KOBALT = 0x2c5e7a, PAS = 0xc7583c, HARDAL = 0xb9833c, KIRMIZI = 0x8c3b32, CELIK = 0x5b6673, PIRINC = 0xc89b4b;
const U = KAT.ust, A = KAT.ambar;
/** Katı kutular. tur: zemin | duvar | cam | esya | kork (korkuluk) | gizli (yalnızca çarpışma). b: [x0,y0,z0, x1,y1,z1]; renk çizim içindir. */
export const KATI = [];
const ko = (tur, b, renk) => KATI.push({ tur, b, renk });
/** eksen 'x': duvar x boyunca uzanır, z sabittir. bosluk: [baş, son, alt, üst, 'cam' | 'kapi'] */
function duvar(eksen, sabit, a, b, y0, y1, renk, bosluk = []) {
  const k = .06, yaz = (u0, u1, v0, v1, t = 'duvar') => { if (u1 - u0 > .01 && v1 - v0 > .01) { const q = t === 'cam' ? .02 : k; ko(t, eksen === 'x' ? [u0, v0, sabit - q, u1, v1, sabit + q] : [sabit - q, v0, u0, sabit + q, v1, u1], renk); } };
  let u = a; for (const [p, q, v0, v1, t] of bosluk.sort((m, n) => m[0] - n[0])) { yaz(u, p, y0, y1); yaz(p, q, y0, y0 + v0); yaz(p, q, y0 + v1, y1); if (t === 'cam') yaz(p, q, y0 + v0, y0 + v1, 'cam'); u = q; } yaz(u, b, y0, y1);
}
const kork = (x0, z0, x1, z1, y = U) => ko('kork', [Math.min(x0, x1) - .04, y, Math.min(z0, z1) - .04, Math.max(x0, x1) + .04, y + 1.05, Math.max(z0, z1) + .04], KOYU);

// ---- Güverte açıklıkları: [x0, z0, x1, z1]
export const AMBAR_AGZI = [-2.6, 5.5, 2.6, 9.4], AMBAR_INIS = [2.9, 5.5, 4, 9.6];
/** Merdivenler: (x0..x1) genişlik; z[0] alt ucu, z[1] üst ucu */
export const MERDIVEN = [
  { ad: 'ana-ust', x0: -4.15, x1: -3.12, z: [1.7, -2.4], y: [0, U] },
  { ad: 'ambar-ana', x0: 2.95, x1: 3.95, z: [9.5, 5.5], y: [A, 0] },
];

// ---- Sera: harita odası (ana güverte) ve dümen köşkü (üstünde)
duvar('x', -13, -2.5, 2.5, 0, 2.9, KOBALT, [[-1.7, -.5, 1, 2.1, 'cam'], [.5, 1.7, 1, 2.1, 'cam']]);
duvar('x', -7.5, -2.5, 2.5, 0, 2.9, KOBALT, [[-.6, .6, 0, 2.2, 'kapi']]);
for (const x of [-2.5, 2.5]) duvar('z', x, -13, -7.5, 0, 2.9, KOBALT, [[-12, -10.8, 1, 2.1, 'cam'], [-9.7, -8.5, 1, 2.1, 'cam']]);
ko('zemin', [-2.6, 2.9, -13.1, 2.6, U, -5], ZEMIN);
duvar('x', -12.6, -2, 2, U, 5.7, KOBALT, [[-1.85, 1.85, .95, 2.3, 'cam']]); duvar('x', -8.9, -2, 2, U, 5.7, KOBALT, [[-.6, .6, 0, 2.2, 'kapi']]);
for (const x of [-2, 2]) duvar('z', x, -12.6, -8.9, U, 5.7, KOBALT, [[-12.4, -9.2, .95, 2.3, 'cam']]);
ko('duvar', [-2.4, 5.7, -13, 2.4, 5.85, -8.5], PAS);
ko('esya', [-.55, U, -12.1, .55, U + .5, -11.7], KOYU); ko('esya', [1.25, U, -11.6, 1.9, U + .9, -9.6], AHSAP); // dümen kaidesi, sefer masası
ko('esya', [-2.4, 0, -12.8, -1.35, .55, -10.7], KOYU); ko('esya', [.7, 0, -11.7, 2.2, .85, -9.3], AHSAP); ko('esya', [-2.4, 0, -10.2, -1.9, 2, -8.2], KOYU); // yatak, harita masası, rulo dolabı

// ---- Yolcu salonu (ana güverte) ve üstünde Orhan'ın sinyal ve top güvertesi
duvar('x', -5, -3, 3, 0, 2.9, KREM, [[-2.4, -1, .9, 2.2, 'cam'], [-.6, .6, 0, 2.2, 'kapi'], [1, 2.4, .9, 2.2, 'cam']]);
duvar('x', 4, -3, 3, 0, 2.9, KREM, [[-2.4, -1, .9, 2.2, 'cam'], [-.6, .6, 0, 2.2, 'kapi'], [1, 2.4, .9, 2.2, 'cam']]);
for (const x of [-3, 3]) duvar('z', x, -5, 4, 0, 2.9, KREM, [[-4.6, -2.9, .9, 2.3, 'cam'], [-2.4, -.7, .9, 2.3, 'cam'], [-.2, 1.5, .9, 2.3, 'cam'], [2, 3.6, .9, 2.3, 'cam']]);
ko('zemin', [-3.1, 2.9, -5, 3.1, U, 4.1], ZEMIN);
/** Yolcu oturma yerleri: [x, z, yön]; yön 0 = buruna bakar, 1 = kıça bakar */
export const KOLTUK = [];
for (const e of [-1, 1]) for (const [z, y] of [[-3.7, 1], [-1.3, 0], [1.3, 1]]) { ko('esya', [e > 0 ? 1.45 : -2.85, 0, z - .28, e > 0 ? 2.85 : -1.45, .46, z + .28], KIRMIZI); const s = z + (y ? -.33 : .33); ko('esya', [e > 0 ? 1.45 : -2.85, .46, s - .06, e > 0 ? 2.85 : -1.45, 1.1, s + .06], KOYU); for (const x of [1.8, 2.5]) KOLTUK.push([e * x, z, y]); }
for (const e of [-1, 1]) ko('esya', [e > 0 ? 1.7 : -2.7, .68, -2.8, e > 0 ? 2.7 : -1.7, .75, -2.2], AHSAP);
ko('esya', [-2.85, 0, 2.5, -2.1, 1.1, 3.7], CELIK); ko('esya', [2, 0, 2.6, 2.85, 1.7, 3.8], KOYU); // soba, bavul rafı
ko('esya', [1.2, U, -4.8, 2.9, U + .8, -4.1], AHSAP); ko('esya', [2.45, U, -4.1, 2.9, U + 1.9, -2.7], KOYU); ko('esya', [-.5, U, 1.1, .5, U + .7, 2.1], CELIK); // telsiz masası, posta gözleri, top kaidesi

// ---- Yük: ambar ağzı, 40 sandıklık istif, balast tankı
for (const b of [[-2.7, 5.4, 2.7, 5.5], [-2.7, 9.4, 2.7, 9.5], [-2.7, 5.5, -2.6, 9.4], [2.6, 5.5, 2.7, 9.4]]) ko('esya', [b[0], 0, b[1], b[2], .5, b[3]], KOYU);
export const SANDIK_BOY = 1.02;
/** 40 sandığın merkezleri; dolum sırası alttan üste */
export const SANDIK_YER = Array.from({ length: 40 }, (_, i) => { const s = i % 15; return [(s % 5 - 2) * 1.05, A + SANDIK_BOY / 2 + Math.floor(i / 15) * 1.025, 6.4 + Math.floor(s / 5) * 1.05]; });
for (const x of [-3.75, 4.02]) duvar('z', x, -5, 10.3, A, -.2, AHSAP); for (const z of [-5, 10.3]) duvar('x', z, -3.75, 4.02, A, -.2, AHSAP);
ko('zemin', [-3.8, A - .2, -5.1, 4.1, A, 10.4], ZEMIN); ko('esya', [-3.6, A, -4.8, -1.2, A + 1.7, -2.4], CELIK); ko('esya', [1.4, A, -4.8, 3.8, A + 1.3, -3.2], KOYU); // balast tankı, posta ve bavul rafı
ko('gizli', [2.95, A, 5.5, 3.95, A + 1.2, 7.4]); // ambar merdiveninin altı

// ---- Demirhan: kazan dairesi; üstünde Talia'nın arma atölyesi
duvar('x', 10.4, -3, 3, 0, 2.9, CELIK, [[-2.6, -1, 1, 2.2, 'bos'], [-.6, .6, 0, 2.2, 'kapi'], [1, 2.6, 1, 2.2, 'bos']]);
duvar('x', 17, -3, 3, 0, 2.9, CELIK, [[-2.6, -.8, 1, 2.2, 'bos']]);
for (const x of [-3, 3]) duvar('z', x, 10.4, 17, 0, 2.9, CELIK, [[10.8, 12.6, 1, 2.4, 'bos'], [12.9, 14.6, 1, 2.4, 'bos'], [14.9, 16.6, 1, 2.4, 'bos']]);
ko('zemin', [-3.1, 2.9, 10.3, 3.1, U, 17.1], ZEMIN);
ko('gizli', [-.3, 0, 12.5, 2.3, 2.9, 16.7]); ko('esya', [2.05, 0, 10.6, 2.9, .9, 12.2], KOYU); ko('esya', [-2.9, 0, 14.6, -1.95, .5, 16.7], KIRMIZI); ko('esya', [-2.9, 0, 12.3, -2.35, .95, 14.2], AHSAP); // kazan, kömürlük, yatak, tezgâh
ko('esya', [-1.1, U, 12.9, .9, U + .8, 13.9], AHSAP); ko('esya', [1.9, U, 15.2, 2.9, U + 1.3, 16.8], HARDAL); ko('esya', [-2.9, U, 15.6, -1.6, U + .7, 16.8], KREM); // dikiş masası, kumaş topları, halat sandığı

// ---- Üst güverte: merdiven sahanlığı, ambar üstündeki geçit, korkuluklar
ko('zemin', [-4.2, 2.9, -3.6, -3.1, U, -2.4], ZEMIN); ko('zemin', [-3.1, 2.9, 4.1, -1.9, U, 10.3], ZEMIN);
kork(-2.55, -8.5, -2.55, -5); kork(2.55, -8.5, 2.55, -5); kork(-3.05, -5, -2.55, -5); kork(2.55, -5, 3.05, -5); kork(3.05, -5, 3.05, 4.05); kork(-3.05, -5, -3.05, -3.6); kork(-3.05, -2.4, -3.05, 4.05); kork(-1.9, 4.05, 3.05, 4.05);
kork(-4.18, -3.6, -4.18, -2.4); kork(-4.18, -3.6, -3.05, -3.6); kork(-3.05, 4.05, -3.05, 17.05); kork(-1.9, 4.05, -1.9, 10.35); kork(-1.9, 10.35, 3.05, 10.35); kork(3.05, 10.35, 3.05, 17.05); kork(-3.05, 17.05, 3.05, 17.05);
kork(2.85, 5.5, 2.85, 9.6, 0); kork(2.85, 9.65, 4.05, 9.65, 0); // ambar merdiveni ağzı
// Baş güverte: demir ırgatı
ko('esya', [-.7, 0, -16.2, .7, .9, -15.2], CELIK);

// ---- Ana güverte zemini ve küpeşte: gövde eğrisini 0,5 m'lik dilimlerle izler (yalnızca çarpışma)
for (let z = -19; z < 19.2; z += .5) {
  const w = Math.min(yari(z), yari(z + .5)); let ar = [[-w, w]];
  for (const [x0, z0, x1, z1] of [AMBAR_AGZI, AMBAR_INIS]) if (z + .5 > z0 + .01 && z < z1 - .01) ar = ar.flatMap(([a, b]) => [[a, Math.min(b, x0)], [Math.max(a, x1), b]].filter(q => q[1] - q[0] > .02));
  for (const [a, b] of ar) ko('gizli', [a, -.2, z, b, 0, z + .5]); for (const e of [-1, 1]) ko('gizli', [e > 0 ? w - .1 : -w - .2, 0, z, e > 0 ? w + .2 : -w + .1, 1.05, z + .5]);
}

/** Tayfanın ve yükün alanları. dur: görev yeri (ayak noktası, yon 0 = buruna bakar, saat yönünde radyan); uyku: yatağı. goz/bak: gemi gezisindeki kamera. */
export const ALAN = [
  { id: 'kopru', ad: 'Dümen köşkü', kim: 'Sera Altan', is: 'Rotayı tutar, irtifayı ve ufku izler.', dur: [0, U, -11.2], yon: 0, goz: [-1.2, U + 1.75, -9.25], bak: [.3, -.16] },
  { id: 'harita', ad: 'Harita odası', kim: 'Sera Altan', is: 'Harita masası ve Sera\'nın yatağı burada.', dur: [.2, 0, -10.4], yon: Math.PI / 2, uyku: [-1.9, .55, -11.7], goz: [.7, 2.05, -7.8], bak: [-.12, -.32] },
  { id: 'sinyal', ad: 'Sinyal ve top güvertesi', kim: 'Orhan Vural', is: 'Fenerle haberleşir, posta tutar, buhar topunu kullanır.', dur: [0, U, 2.8], yon: 0, uyku: [-2.1, U + .7, -4.2], goz: [-2.5, U + 2.2, 3.7], bak: [.42, -.3] },
  { id: 'yolcu', ad: 'Yolcu salonu', kim: '12 yolcu', is: 'Koltuklar, soba ve bavul rafı. Yolcuları Orhan ağırlar.', dur: [0, 0, 2.6], yon: 0, goz: [-.5, 2.35, 3.75], bak: [.08, -.3] },
  { id: 'ambar', ad: 'Ambar', kim: '40 sandık', is: 'Yük ambar ağzından vinçle iner. Yükü Talia dengeler.', dur: [-3.2, A, 7], yon: Math.PI / 2, goz: [-3.2, A + 2.3, .2], bak: [2.6, -.25] },
  { id: 'kazan', ad: 'Kazan dairesi', kim: 'Demirhan Koral', is: 'Buharı üretir, pervaneleri ve makineyi onarır.', dur: [1, 0, 11.5], yon: Math.PI, uyku: [-2.4, .5, 15.6], goz: [-2.4, 2.3, 10.75], bak: [2.45, -.25] },
  { id: 'arma', ad: 'Arma atölyesi', kim: 'Talia Meriç', is: 'Balon bezini diker, halatları ve delikleri onarır.', dur: [-.1, U, 14.5], yon: 0, uyku: [2.2, U + .8, 12.4], goz: [-2.6, U + 2.2, 10.9], bak: [2.5, -.25] },
];
/** Savaştaki görev yerleri. dur: ayak noktası, yon: bakış. taraf: iskele -1, sancak +1. top: namlunun dönme merkezi; topçu bu merkezin 1,25 m arkasında döner. */
export const TOP = { yer: [0, U + 1.32, 1.6], boy: 2.6, halka: 1.25, kol: [.3, .02, .85] }; // kol: iki tutamak, namlu ekseninde (±x, y, z geriye)
export const GOREV = [
  { id: 'dumen', ad: 'Dümen', dur: [0, U, -11.2], yon: 0 },
  { id: 'top', ad: 'Buhar topu', dur: [0, U, 2.85], yon: 0 },
  { id: 'kazan', ad: 'Kazan', dur: [.12, 0, 11.5], yon: Math.PI },
  { id: 'yama', ad: 'Balona çıkan merdiven', dur: [-.1, U, 14.55], yon: 0 },
  ...[-1, 1].map(e => ({ id: e < 0 ? 'pervaneSol' : 'pervaneSag', taraf: e, ad: e < 0 ? 'Sol pervane' : 'Sağ pervane', dur: [e * 3.85, 0, 12.5], yon: e * Math.PI / 2 })),
  ...[-1, 1].map(e => ({ id: e < 0 ? 'halatSol' : 'halatSag', taraf: e, ad: e < 0 ? 'Sol küpeşte' : 'Sağ küpeşte', dur: [e * 3.7, 0, -6.2], yon: e * Math.PI / 2 })),
];
/** Kancacının halatı küpeştede bu noktaya saplanır (taraf ±1) */
export const KANCA = e => [e * 4.45, 1, -6.2];
