// Dünyanın biçimi: doruklar, limanlar, rüzgâr. Çizimden bağımsız. x = doğu, z = güney, metre.
export const BULUT = 1000, TABAN = 600, SINIR = 900;
const kir = (a, s) => .5 * Math.sin(a * 3 + s) + .3 * Math.sin(a * 5 + s * 2.3) + .2 * Math.sin(a * 9 + s * 4.1);
/** r: etek yarıçapı, t: tepe irtifası, duz: düzlük yarıçapı (limanlar) */
export const DORUK = [
  { x: 0, z: 0, r: 330, t: 1345, duz: 128, s: 1, tur: 'kent' }, { x: 1500, z: 5800, r: 350, t: 1345, duz: 138, s: 2.7, tur: 'otlak' }, { x: 7000, z: -200, r: 360, t: 1345, duz: 140, s: 4.2, tur: 'maden' },
  // Kırık Sırt: Kandil ile Demirocak arasındaki yüksek duvar; tek yarığı Kırık Geçit
  { x: 3420, z: -5150, r: 820, t: 2700, us: .35, s: 2.3 }, { x: 3560, z: -4450, r: 840, t: 2900, us: .35, s: 5.1 }, { x: 3440, z: -3750, r: 830, t: 2780, us: .35, s: 7.4 }, { x: 3570, z: -3050, r: 850, t: 3020, us: .35, s: 3.7 }, { x: 3430, z: -2350, r: 830, t: 2840, us: .35, s: 8.9 }, { x: 3540, z: -1650, r: 820, t: 2960, us: .35, s: 1.6 }, { x: 3500, z: -920, r: 640, t: 2700, us: .35, s: 6.2 }, { x: 3500, z: 720, r: 640, t: 2760, us: .35, s: 4.8 }, { x: 3440, z: 1380, r: 800, t: 2900, us: .35, s: 9.3 }, { x: 3560, z: 1980, r: 740, t: 2620, us: .35, s: 2.9 },
  { x: 5000, z: 900, r: 380, t: 1500, s: 3.1 }, { x: 5600, z: -1500, r: 420, t: 1680, s: 6.7 }, { x: 5900, z: 2300, r: 460, t: 1620, s: 1.9 }, { x: 4700, z: 3700, r: 380, t: 1460, s: 5.6 }, { x: 7600, z: 1500, r: 440, t: 1700, s: 8.4 }, { x: 7900, z: -1700, r: 520, t: 1820, s: 2.6 }, { x: 2000, z: -2300, r: 400, t: 1520, s: 7.9 }, { x: 4300, z: 5600, r: 460, t: 1640, s: 4.1 }, { x: 6600, z: 4300, r: 420, t: 1580, s: 9.6 },
  // Keçi Sırtı: iki liman arasında, doğu ucunda geçit bırakır
  { x: -1500, z: 2950, r: 820, t: 2080, us: .45, s: 3 }, { x: -850, z: 2840, r: 800, t: 1960, us: .45, s: 4.4 }, { x: -250, z: 2960, r: 780, t: 1890, us: .45, s: 5.2 }, { x: 260, z: 2860, r: 760, t: 1860, us: .45, s: 1.9 }, { x: 760, z: 2940, r: 760, t: 1830, us: .45, s: 6.1 }, { x: 1180, z: 2880, r: 640, t: 1900, us: .45, s: 7.7 },
  { x: 2950, z: 2950, r: 620, t: 1760, s: 8.3 }, { x: 3500, z: 2500, r: 700, t: 1980, s: 9.1 },
  { x: 480, z: 2330, r: 330, t: 1420, s: 3.3 }, { x: -520, z: 2380, r: 380, t: 1510, s: 6.4 }, { x: 980, z: 3480, r: 340, t: 1450, s: 4.6 }, { x: -50, z: 3500, r: 360, t: 1390, s: 8.1 },
  { x: -900, z: 900, r: 330, t: 1460, s: 2.2 }, { x: 1500, z: 700, r: 260, t: 1300, s: 3.9 }, { x: 2400, z: 1300, r: 300, t: 1390, s: 4.9 }, { x: 2650, z: 4700, r: 330, t: 1420, s: 5.8 }, { x: 150, z: 4600, r: 300, t: 1280, s: 6.6 }, { x: -700, z: 5600, r: 420, t: 1600, s: 7.1 }, { x: 2700, z: 6500, r: 420, t: 1660, s: 8.8 }, { x: 700, z: 7300, r: 520, t: 1780, s: 9.7 }, { x: -1100, z: -1100, r: 520, t: 1720, s: 1.4 }, { x: 900, z: -1300, r: 460, t: 1640, s: 2.5 },
];
export function dorukY(d, x, z) {
  const dx = x - d.x, dz = z - d.z, u = Math.hypot(dx, dz); if (u > d.r * 1.25) return TABAN;
  const a = Math.atan2(dz, dx), r = d.r * (1 + (d.duz ? .05 : .17) * kir(a, d.s)), t = u / r; if (t >= 1) return TABAN;
  if (d.duz) { const k = u - d.duz * (1 + .05 * kir(a, d.s)); if (k <= 0) return d.t; const q = Math.min(1, k / (r - d.duz)); return TABAN + (d.t - TABAN) * (1 - Math.pow(q, .62)); }
  const diz = 1 - Math.abs(Math.sin(a * [1.5, 2, 2.5, 3.5][Math.floor(d.s * 10) % 4] + d.s + u * .006)); // sırt çizgileri
  return TABAN + (d.t - TABAN) * Math.pow(1 - t, d.us ?? .78) * (1 - .15 * (1 - diz) * Math.min(1, t * 3)) - (d.duz ? 0 : 26 * Math.min(1, t * 5) * (1 - t) * (1 + Math.sin(x * .021 + d.s) * Math.cos(z * .017 - d.s)));
}
export const yerY = (x, z) => { let h = TABAN; for (const d of DORUK) { if (Math.abs(x - d.x) > d.r * 1.25 || Math.abs(z - d.z) > d.r * 1.25) continue; const e = dorukY(d, x, z); if (e > h) h = e; } return h; };

/** poz: bağlı geminin yeri; disa: iskeleden uzaklaşma yönü */
export const LIMAN = [
  { ad: 'Kandil', x: 0, z: 0, y: 1345, yan: 1, poz: { x: 196, y: 1346, z: 0, yon: Math.PI, disa: [1, 0] } },
  { ad: 'Yaylabaşı', x: 1500, z: 5800, y: 1345, yan: -1, poz: { x: 1294, y: 1346, z: 5800, yon: Math.PI, disa: [-1, 0] } },
  { ad: 'Demirocak', x: 7000, z: -200, y: 1345, yan: -1, poz: { x: 6790, y: 1346, z: -200, yon: Math.PI, disa: [-1, 0] } },
];
/** Korsan bölgeleri: kaptan kendiliğinden girmez */
export const TEHLIKE = [{ ad: 'Kırık Geçit', x: 3500, z: -100, w: 700, h: 420 }];
export const enYakin = (x, z) => LIMAN.map(l => [Math.hypot(x - l.poz.x, z - l.poz.z), l]).sort((a, b) => a[0] - b[0])[0];
/** Batı rüzgârı irtifayla güçlenir; limanlar kuytudadır */
export function ruzgar(x, y, z, t = 0) {
  const g = 1.5 + 4.5 * Math.min(1, Math.max(0, (y - 1200) / 900)), a = .35 * Math.sin(t * .021) + .2 * Math.sin(t * .053 + 1), d = enYakin(x, z)[0], k = Math.min(1, .08 + Math.max(0, d - 120) / 700);
  return [g * k * Math.cos(a), g * k * Math.sin(a)];
}
