// Zeplinin uçuş fiziği. Çizimden bağımsızdır, node ile de çalışır. Birimler SI; y = deniz düzeyinden irtifa.
// Pusula: 0 = kuzey (-z), 90° = doğu (+x). Sayılar tasarım belgesindeki başlangıç değerleridir.
export const G = 9.81, BOS = 19600, HACIM = 36000, KALDIRMA = 1.02;   // boş gemi kg, balon m³, deniz düzeyinde kg/m³
export const SANDIK_KG = 250, YOLCU_KG = 100, SAFRA_KG = 400, KOMUR_DOLU = 400, AZAMI_SANDIK = 40, AZAMI_YOLCU = 12;
export const KADEME = [{ ad: 'Geri', v: -4 }, { ad: 'Dur', v: 0 }, { ad: 'Ağır', v: 4 }, { ad: 'Yarım', v: 12 }, { ad: 'Seyir', v: 22 }, { ad: 'Tam yol', v: 30 }];
export const TIRMANIS = 7;
const SEYIR = 22, BUHAR_URETIM = 4, BUHAR_ZOR = 6, BUHAR_SEYIR = 2.4;
export const KOMUR_KM = .024; // seyirde metre başına kg
const YAN_ALAN = 2050, DELIK_KG = 12, YAMA_SN = 5; // Talia %80 hızla yamar: 4 sn / 0,8
const sik = (x, a, b) => Math.min(b, Math.max(a, x));
export const seyrelme = h => Math.pow(Math.max(0, 1 - 2.25577e-5 * h), 4.2559);
export const azamiKaldirma = h => KALDIRMA * HACIM * seyrelme(h);
/** Bu toplam kütleyle (kg) çıkılabilecek en yüksek irtifa */
export const tavan = kg => (1 - Math.pow(kg / (KALDIRMA * HACIM), 1 / 4.2559)) / 2.25577e-5;
export const aciFark = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Gövdenin arazi denetim noktaları; başlangıç gondol güvertesinin ortası, -z burun */
export const NOKTA = [[0, -5.4, 0], [0, -4.6, -17], [0, -4.6, 17], [0, 21.5, -48], [0, 21.5, 48], [-13.6, 21.5, 0], [13.6, 21.5, 0], [-12.8, 21.5, -22], [12.8, 21.5, -22], [-12.8, 21.5, 22], [12.8, 21.5, 22], [-12.5, 0, 13], [12.5, 0, 13], [0, 8, -20], [0, 8, 26]];

export class Zeplin {
  constructor() {
    Object.assign(this, { x: 0, y: 1400, z: 0, vx: 0, vy: 0, vz: 0, yon: 0, donus: 0, yatis: 0, yatisH: 0, yunus: 0, yunusH: 0,
      kademe: 1, dumen: 0, dumenGiris: 0, tirman: 0, hedefY: 1400, basinc: 100, komur: KOMUR_DOLU, sandik: 16, yolcu: 6, safra: SAFRA_KG,
      delik: 0, yama: 0, yamaHiz: 1, gazKayip: 0, pervaneBozuk: [false, false], kazanBozuk: false, zorla: false, isi: 0, halat: null, durum: 'serbest', liman: null, itme: 0, yanan: 0, yol: 0, tavanda: false, havaHizi: 0, guc: 0 });
    /** Güvertede duran birinin hissettiği ivme (yerçekimi dahil), dünya ekseninde. Karakter fiziği bunu kullanacak. */
    this.ivme = [0, -G, 0];
  }
  get yuk() { return this.komur + this.sandik * SANDIK_KG + this.yolcu * YOLCU_KG + this.safra; }
  get kutle() { return BOS + this.yuk; }
  get tavan() { return tavan(this.kutle + this.gazKayip); }
  get hiz() { return Math.hypot(this.vx, this.vz); }
  get on() { return [Math.sin(this.yon), -Math.cos(this.yon)]; }
  /** Gemi eksenindeki noktayı dünyaya taşır (yatış ve yunus küçük olduğundan yalnızca yön) */
  dunya([a, b, c]) { const s = Math.sin(this.yon), k = Math.cos(this.yon); return [this.x + a * k - c * s, this.y + b, this.z + a * s + c * k]; }

  bagla(liman) { const p = liman.poz; Object.assign(this, { x: p.x, y: p.y, z: p.z, yon: p.yon, vx: 0, vy: 0, vz: 0, donus: 0, kademe: 1, tirman: 0, hedefY: p.y, durum: 'bagli', liman, delik: 0, gazKayip: 0, basinc: 100, pervaneBozuk: [false, false], kazanBozuk: false, zorla: false, isi: 0, halat: null, yamaHiz: 1 }); }
  /** Yanaşma koşulları; sorun yoksa null */
  yanasmaSorunu(l, pay = 1) {
    const p = l.poz;
    if (Math.hypot(this.x - p.x, this.z - p.z) > 32 * pay) return 'uzak';
    if (Math.abs(this.y - p.y) > 10) return this.y > p.y ? 'yüksek' : 'alçak';
    if (Math.hypot(this.vx, this.vy, this.vz) > 3.5) return 'hızlı';
    return Math.min(Math.abs(aciFark(this.yon, p.yon)), Math.abs(aciFark(this.yon, p.yon + Math.PI))) > .7 * pay ? 'yan' : null;
  }
  halatAt(l, pay = 1) { if (this.durum !== 'serbest' || this.yanasmaSorunu(l, pay)) return false; this.durum = 'cekiliyor'; this.liman = l; this.kademe = 1; this.bagYon = Math.abs(aciFark(this.yon, l.poz.yon)) < Math.PI / 2 ? l.poz.yon : l.poz.yon + Math.PI; return true; }
  coz() { if (this.durum !== 'bagli') return; this.durum = 'serbest'; this.itme = 5; this.hizSinir = null; this.itmeYon = this.liman.poz.disa; this.hedefY = this.y; this.yanan = 0; this.yol = 0; }
  safraBosalt() { const s = this.safra; this.safra = 0; return s; }

  adim(dt) {
    const o = [this.vx, this.vy, this.vz];
    this.dumen += sik(this.dumenGiris - this.dumen, -dt * 4, dt * 4);
    if (this.durum === 'bagli') { this.basinc = Math.min(100, this.basinc + 4 * dt); this.guc = 0; this.salin(dt, 0, 0, 0); return; }
    if (this.durum === 'cekiliyor') this.vinc(dt); else this.uc(dt);
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.yon += this.donus * dt; this.yol += this.hiz * dt;
    const ax = (this.vx - o[0]) / dt, ay = (this.vy - o[1]) / dt, az = (this.vz - o[2]) / dt;
    this.ivme = [-ax, -G - ay, -az];
    const [fx, fz] = this.on; this.salin(dt, ax * fx + az * fz, ax * -fz + az * fx, Math.atan2(this.vy, Math.max(10, this.hiz)));
    if (this.delik > 0) { this.gazKayip += this.delik * DELIK_KG * dt; this.yama += dt * this.yamaHiz; if (this.yama >= YAMA_SN) { this.yama = 0; this.delik--; } }
  }
  uc(dt) {
    const ro = 1.225 * seyrelme(this.y), M = this.kutle, [fx, fz] = this.on, rx = -fz, rz = fx;
    // Kazan ve makine telgrafı
    let hedef = KADEME[this.kademe].v; if (this.komur <= 0) hedef = 0;
    const istek = BUHAR_SEYIR * Math.pow(Math.abs(hedef) / SEYIR, 3), uretim = this.komur > 0 ? (this.zorla ? BUHAR_ZOR : BUHAR_URETIM) * (this.kazanBozuk ? .5 : 1) : 0;
    // Zorlanan kazan ısınır; 100'de bozulur. Bozuk pervane hızı yarıya indirir ve gemiyi yana çeker. Kancacı halatı frenler.
    this.isi = sik(this.isi + (this.zorla && !this.kazanBozuk ? 3 : -4) * dt, 0, 100); if (this.isi >= 100) { this.kazanBozuk = true; this.zorla = false; }
    const [solB, sagB] = this.pervaneBozuk, cek = this.halat ? .65 : 1; hedef *= (solB && sagB ? .15 : solB || sagB ? .5 : 1) * cek;
    this.basinc = sik(this.basinc + (uretim - istek) * dt, 0, 100);
    if (this.basinc <= 0 && istek > uretim) hedef = Math.sign(hedef) * SEYIR * Math.cbrt(uretim / BUHAR_SEYIR);
    const y = Math.min(this.komur, KOMUR_KM * SEYIR * Math.pow(Math.abs(hedef) / SEYIR, 3) * dt); this.komur -= y; this.yanan += y;
    // Kolay kumanda: makine istenen hıza çabuk varır, ekip rüzgârı ve yana kaymayı karşılar
    if (this.hizSinir != null && hedef > this.hizSinir) hedef = this.hizSinir;
    const u = this.vx * fx + this.vz * fz, s = this.vx * rx + this.vz * rz;
    this.guc = hedef / 30; this.havaHizi = u;
    const ai = sik((hedef - u) * .7, -2.6, 1.8), as = -s * 1.1;
    this.vx += (fx * ai + rx * as) * dt; this.vz += (fz * ai + rz * as) * dt;
    if (this.halat) { const [a, b] = this.halat; this.vx += a * .9 * dt; this.vz += b * .9 * dt; }
    if (this.itme > 0) { this.itme -= dt; const a = 3 - (this.vx * this.itmeYon[0] + this.vz * this.itmeYon[1]); if (a > 0) { this.vx += this.itmeYon[0] * a * Math.min(1, dt * 6); this.vz += this.itmeYon[1] * a * Math.min(1, dt * 6); } }
    // Dönüş: dümen ve pervane farkı dururken de çalışır
    const dT = this.dumen * (.2 + .04 * Math.min(1, Math.abs(u) / SEYIR)); const yana = (solB ? -1 : 0) + (sagB ? 1 : 0), dH = dT + yana * .035 * Math.min(1, Math.abs(u) / 8); this.donus += (dH - this.donus) * Math.min(1, dt / .55);
    // Düşey: kaldırma ağırlıktan fazlaysa gemi istenen irtifaya gider, fazlalık bitince tavandadır
    const fazla = azamiKaldirma(this.y) - this.gazKayip - M; let vH;
    if (this.tirman) { vH = this.tirman * TIRMANIS; this.hedefY = this.y + this.vy * .7; } else vH = sik((this.hedefY - this.y) * .6, -5, 5);
    if (vH > 0) vH *= sik(fazla / 480, 0, 1); if (fazla < 0) vH = Math.min(vH, -Math.sqrt(-fazla * 2 * G / (ro * YAN_ALAN)));
    this.tavanda = fazla < 160; if (this.tavanda && !this.tirman && this.hedefY > this.y) this.hedefY = this.y;
    this.vy += sik((vH - this.vy) * 1.6, -3.5, 3.5) * dt;
  }
  vinc(dt) {
    this.tirman = 0; const p = this.liman.poz, d = [p.x - this.x, p.y - this.y, p.z - this.z], n = Math.hypot(...d), hv = Math.min(3, n * .45), v = ['vx', 'vy', 'vz'];
    v.forEach((a, i) => { this[a] += sik((n > .001 ? d[i] / n * hv : 0) - this[a], -1.2 * dt, 1.2 * dt); });
    const f = aciFark(this.bagYon, this.yon); this.donus += sik(sik(f * .6, -.12, .12) - this.donus, -.12 * dt, .12 * dt);
    if (n < .35 && Math.abs(f) < .02 && Math.hypot(this.vx, this.vy, this.vz) < .3) { const y = this.bagYon; Object.assign(this, { x: p.x, y: p.y, z: p.z, yon: y, vx: 0, vy: 0, vz: 0, donus: 0, durum: 'bagli', hedefY: p.y }); this.geldi = true; }
  }
  /** Gondol balonun altında sarkaç gibi sallanır */
  salin(dt, ileri, yan, tirmanis) {
    const f = (a, h, w, z, t) => { this[h] += (w * w * (t - this[a]) - 2 * z * w * this[h]) * dt; this[a] += this[h] * dt; };
    f('yatis', 'yatisH', 2 * Math.PI / 6.5, .32, sik(.22 * Math.atan(yan / G) + (this.halat ? .06 * Math.sign(this.halat[0] * -this.on[1] + this.halat[1] * this.on[0]) : 0), -.12, .12));
    f('yunus', 'yunusH', 2 * Math.PI / 9, .42, sik(.25 * tirmanis + .25 * Math.atan(ileri / G), -.1, .1));
  }
  /** Arazi teması: h(x, z) yer irtifası. Dönen değer çarpma hızı, temas yoksa 0. */
  temas(h) {
    let cik = 0, nx = 0, nz = 0;
    for (const n of NOKTA) { const [x, y, z] = this.dunya(n), g = h(x, z) - y; if (g > cik) { cik = g; const e = 3; nx = h(x - e, z) - h(x + e, z); nz = h(x, z - e) - h(x, z + e); } }
    if (!cik) return 0;
    const L = Math.hypot(nx, 6, nz), n = [nx / L, 6 / L, nz / L], v = this.vx * n[0] + this.vy * n[1] + this.vz * n[2], it = Math.min(cik * n[1], 4);
    this.x += n[0] * it; this.y += n[1] * it; this.z += n[2] * it;
    if (v < 0) { this.vx -= n[0] * v * 1.25; this.vy -= n[1] * v * 1.25; this.vz -= n[2] * v * 1.25; }
    this.hedefY = Math.max(this.hedefY, this.y); return Math.max(0, -v);
  }
}
