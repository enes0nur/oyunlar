// Korsan saldırısı: kurallar, korsanların davranışı, buhar topu ve tayfanın savaş görevleri. Çizimden ve sayfadan bağımsızdır, node ile de çalışır.
import { G as YC, aciFark } from './ucus.js';
import { BULUT, TEHLIKE, yerY, enYakin } from './yer.js';
import { BALON, TOP, GOREV, KANCA } from './plan.js';
const sik = (x, a, b) => Math.min(b, Math.max(a, x)), uz3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const TUR = {
  pirpir: { ad: 'Pırpır', can: 40, hiz: 34, ivme: 20, r: 4.6, odul: 40, puan: 1 },
  kancaci: { ad: 'Kancacı', can: 100, hiz: 28, ivme: 9, r: 7, odul: 80, puan: 2 },
};
export const MERMI = { v: 90, hasar: 20, bekle: 2.5, buhar: 12, omur: 6 };
export const IS = { yama: 4, halat: 3, pervane: 15, kazan: 20 };   // uzmanın iş süreleri, saniye
export const YZ = .8, KOSU = 3, FARK_SERA = 1200, FARK = 800, CALMA = 8, AZAMI_SURE = 150;
const gorev = id => GOREV.find(q => q.id === id);
/** Görevler arası yürüme yolu, metre; gemideki gerçek yollardan */
const YOL = { 'kazan|pervane': 7, 'halat|yama': 43, 'dumen|top': 15, 'pervane|pervane': 14, 'halat|halat': 12 };
const yolM = (a, b) => { const k = [a, b].map(q => q.replace(/S(ol|ag)$/, '')).sort().join('|'), p = gorev(a).dur, q = gorev(b).dur; return YOL[k] ?? Math.hypot(p[0] - q[0], p[2] - q[2]) * 1.3 + (Math.abs(p[1] - q[1]) > 1 ? 9 : 0); };
/** Topun yukarı kalkabileceği en büyük açı: üstte balon var. a: gemiye göre yatay açı (0 burun) */
export const topUst = a => { const d = BALON.y - TOP.yer[1], b = BALON.r + .8, L = BALON.boy / 2; return Math.min(.6, Math.atan(Math.sqrt((d * d - b * b) / ((L * Math.cos(a)) ** 2 + (b * Math.sin(a)) ** 2)))); };
/** En alçak açı: önde dümen köşkü, yanlarda güverte */
export const topAlt = a => Math.abs(aciFark(a, 0)) < .3 ? .14 : -.42;
/** (p)'den atılan merminin (h) hedefini vurması için yön. v: hedefin atıcıya göre hızı. { yaw, pitch, t } dünya ekseninde */
export function onleme(p, h, v, vm = MERMI.v) {
  let t = uz3(p, h) / vm, d; for (let i = 0; i < 6; i++) { d = [h[0] + v[0] * t - p[0], h[1] + v[1] * t + .5 * YC * t * t - p[1], h[2] + v[2] * t - p[2]]; t = Math.hypot(...d) / vm; }
  return { yaw: Math.atan2(d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])), t };
}

/**
 * g: Zeplin, eko: Ekonomi (değiştirilebilir), rast: 0..1 rastgele sayı.
 * durum: 'yok' | 'uyari' | 'catisma'. olay: sayfanın okuyup boşaltacağı olaylar { tur, ... }. Gemiye değen vuruşlarda yer (gemi ekseni, m), yon (gemi ekseninde itme yönü) ve siddet (0..1) da vardır.
 * otomatik: gemiyi tayfa uçuruyorsa true; hafiflet() yalnızca o zaman çalışır.
 * oyuncu: { kim, gorev } oyuncunun üstlendiği iş; o görevin yapay zekâsı durur. yerinde(kim, id): sayfa karakterleri gerçekten yürütüyorsa verir, yoksa süreyle hesaplanır.
 */
export class Savas {
  constructor(g, eko, { rast = Math.random, yerinde = null } = {}) { this.g = g; this.eko = eko; this.rast = rast; this.yerinde = yerinde; this.oyuncu = { kim: null, gorev: null }; this.hiz = { Sera: YZ, Demirhan: YZ, Talia: YZ, Orhan: YZ }; this.zorlaEmri = null; this.otomatik = false; this.top = { yaw: 0, pitch: .05, bekle: 0 }; this.sifirla(); }
  /** Limana varınca ya da yeni oyunda */
  sifirla() {
    Object.assign(this, { durum: 'yok', korsan: [], mermi: [], olay: [], bitti: false, sn: 0, uyariSn: 0, isabet: 0, hasarSikke: 0, calinan: 0, dusen: 0, bulutta: 0, alcakT: 0, zorlaEmri: null, sira: 1 }); this.g.halat = null; this.g.yamaHiz = 1; this.g.zorla = false;
    this.ekip = Object.fromEntries([['Sera', 'dumen'], ['Demirhan', 'kazan'], ['Talia', 'yama'], ['Orhan', 'top']].map(([k, i]) => [k, { gorev: i, yol: 0, is: 0, asil: i }])); this.top.bekle = 0;
  }
  get onarim() { return Math.min(320, this.hasarSikke + this.g.gazKayip * .3); }
  yay(tur, ek = {}) { this.olay.push({ tur, ...ek }); }
  bolgede() { const g = this.g; return g.durum === 'serbest' && g.y < 1950 && TEHLIKE.some(t => Math.abs(g.x - t.x) < t.w + 350 && Math.abs(g.z - t.z) < t.h + 250); }

  // ---- Saldırının akışı
  basla(ad = 'Kırık Geçit') {
    const g = this.g, d = this.ekip.Sera.gorev === 'dumen' || this.oyuncu.kim === 'Sera' ? FARK_SERA : FARK; let puan = Math.min(6, 3 + Math.floor(this.eko.yukDegeri / 1500)); const tur = []; tur.push('kancaci'); puan -= 2; if (puan >= 4) { tur.push('kancaci'); puan -= 2; } while (puan-- > 0) tur.push('pirpir');
    tur.forEach((t, i) => { let p = null; for (let k = 0; k < 24 && !p; k++) { const a = g.yon + (k % 2 ? 1 : -1) * (.12 + k * .12) + (this.rast() - .5) * .3, u = (d - i * 60) * (k < 16 ? 1 : .6), x = g.x + Math.sin(a) * u, z = g.z - Math.cos(a) * u; if (yerY(x, z) < g.y - 60 && yerY((x + g.x) / 2, (z + g.z) / 2) < g.y - 30) p = [x, g.y + (t === 'pirpir' ? 25 + 20 * this.rast() : -12), z]; } p ??= [g.x + g.on[0] * 500, g.y + 60, g.z + g.on[1] * 500];
      const T = TUR[t]; this.korsan.push({ id: this.sira++, tur: t, can: T.can, p, v: [g.vx, 0, g.vz], yon: g.yon + Math.PI, yat: 0, hal: 'bekle', t: 0, yan: (i % 2 ? 1 : -1) * (this.rast() < .5 ? 1 : -1), tur_: 0, caldi: 0, cal: 0, halat: 0 }); });
    this.durum = 'uyari'; this.uyariSn = 3; this.sn = 0; this.yay('uyari', { ad, uzak: d, say: tur.length, bedel: this.eko.bedel });
  }
  savas() { if (this.durum !== 'uyari') return; this.durum = 'catisma'; for (const k of this.korsan) if (k.hal === 'bekle') k.hal = 'gel'; this.yay('basladi'); }
  ode() { if (this.durum !== 'uyari') return 0; const b = this.eko.bedelOde(); if (!b) return 0; this.durum = 'catisma'; for (const k of this.korsan) this.kac(k); this.yay('odendi', { bedel: b }); return b; }
  kac(k) { if (k.hal === 'dus' || k.hal === 'kac') return; if (k.halat) this.kopar(k); k.hal = 'kac'; k.t = 0; }
  kopar(k) { k.halat = 0; if (!this.korsan.some(q => q.halat)) this.g.halat = null; }
  bitir() { this.durum = 'yok'; this.bitti = true; this.g.halat = null; this.g.yamaHiz = 1; if (this.g.isi > 60) this.g.zorla = false; this.zorlaEmri = null; this.yay('bitti', { dusen: this.dusen, calinan: this.calinan }); }
  /** Gemi o kadar gaz yitirdi ki atacak yükü de kalmadı: kendi başına limana yükselemez, çekici gerekir */
  get umutsuz() { const g = this.g; return this.durum !== 'catisma' && !g.delik && !g.sandik && !g.safra && g.gazKayip > 3000 && g.tavan < 1375; }
  /** Oyuncu bir sandık atar; gemi hafifler */
  sandikAt() { const n = this.eko.sandikGit(true); if (n) this.g.sandik = this.eko.sandik; return n; }
  /** Otomatik uçuşta (sayfa otomatik = true verir) gemi limana yükselemiyorsa tayfa önce safrayı, sonra sandıkları atar */
  hafiflet(dt) {
    const g = this.g; if (!this.otomatik || this.durum !== 'yok' || g.delik || g.tavan >= 1375 || enYakin(g.x, g.z)[0] > 1500) { this.alcakT = 0; return; }
    this.alcakT += dt; if (g.safra) { if (this.alcakT > 3) { g.safraBosalt(); this.alcakT = 0; this.yay('safra'); } } else if (g.sandik && this.alcakT > 25) { this.alcakT = 23.5; const ad = this.sandikAt(); if (ad) this.yay('atildi', { ad }); }
  }
  get etkin() { return this.korsan.filter(k => k.hal !== 'dus' && k.hal !== 'kac'); }

  adim(dt) {
    const g = this.g; if (g.durum !== 'serbest') { if (this.korsan.length || this.durum !== 'yok') { this.korsan = []; this.mermi = []; this.durum = 'yok'; g.halat = null; } return; }
    this.hafiflet(dt); if (this.durum === 'yok' && !this.bitti && this.bolgede()) this.basla();
    if (this.durum === 'uyari' && (this.uyariSn -= dt) <= 0) this.savas();
    this.top.bekle = Math.max(0, this.top.bekle - dt * (this.oyuncu.gorev === 'top' ? 1 : this.hiz.Orhan)); this.tayfa(dt); this.mermiler(dt); if (!this.korsan.length && this.durum === 'yok') return;
    for (const k of this.korsan) this.korsanAdim(k, dt); this.korsan = this.korsan.filter(k => !k.sil);
    if (this.durum !== 'catisma') return; this.sn += dt; this.bulutta = g.y < BULUT - 5 ? this.bulutta + dt : Math.max(0, this.bulutta - dt);
    if (this.bulutta > 8 || this.sn > AZAMI_SURE || enYakin(g.x, g.z)[0] < 1300) for (const k of this.etkin) this.kac(k); if (!this.etkin.length) this.bitir();
  }

  // ---- Korsanlar
  korsanAdim(k, dt) {
    const g = this.g, T = TUR[k.tur], gm = g.dunya([0, 0, 0]), u = uz3(k.p, gm); k.t += dt;
    if (k.hal === 'dus') { k.v[1] -= YC * .7 * dt; k.yat += dt * 2.4; k.p.forEach((_, i) => k.p[i] += k.v[i] * dt); if (k.p[1] < BULUT - 60 || k.p[1] < yerY(k.p[0], k.p[2])) k.sil = true; return; }
    let h, hz = T.hiz; const gv = [g.vx, g.vy, g.vz];
    if (k.hal === 'bekle') { h = g.dunya([k.yan * 90, 30, -500]); hz = 14; }
    else if (k.hal === 'kac') { const a = Math.atan2(k.p[0] - g.x, k.p[2] - g.z); h = [k.p[0] + Math.sin(a) * 300, k.p[1] + 60, k.p[2] + Math.cos(a) * 300]; if (u > 900 || k.t > 40) { k.sil = true; return; } }
    else if (k.tur === 'pirpir') {
      if (k.hal === 'gel') { // balonun yanından geçerek perçin atar
        h = g.dunya([k.yan * (BALON.r + 13), BALON.y - 6, k.boy ?? 0]); const a = uz3(k.p, h); if (!k.atti && a < 150) { k.atti = true; k.ates = 1.1; this.yay('percin', { id: k.id }); const n = (this.rast() < .85 ? 1 : 0) + (this.rast() < .45 ? 1 : 0); for (let i = 0; i < n; i++) this.vur(k); }
        if (a < 34 || k.t > 45) { k.hal = 'uzaklas'; k.t = 0; k.tur_++; k.git = [k.yan * (190 + 90 * this.rast()), BALON.y - 14 + 26 * this.rast(), (this.rast() - .4) * 320]; if (k.tur_ >= 7) this.kac(k); }
      } else { h = g.dunya(k.git); if (uz3(k.p, h) < 60 || k.t > 9) { k.hal = 'gel'; k.t = 0; k.atti = false; k.boy = (this.rast() - .5) * 50; } }
    } else {
      const yer = g.dunya([k.yan * 46, -5, -8]), a = uz3(k.p, yer), gh = g.hiz;
      if (k.hal === 'gel') { h = yer; if (a < 22) { k.hal = 'nisan'; k.t = 0; this.yay('nisan', { id: k.id }); } if (k.t > 20 && u > 850) this.kac(k); }
      else if (k.hal === 'nisan') { h = yer; if (a > 60) k.hal = 'gel'; else if (k.t > 2.6) { k.t = 0; if (this.rast() < .75) { k.hal = 'bagli'; k.halat = 1; k.cal = 0; k.kes = 0; this.isabet++; this.yay('kanca', { id: k.id, yan: k.yan, yer: KANCA(k.yan), yon: [k.yan, 0, 0], siddet: 1 }); } else { k.hal = 'dolum'; this.yay('iska', { id: k.id }); } } }
      else if (k.hal === 'bagli') { h = yer; const [ax, , az] = g.dunya(KANCA(k.yan)), dx = k.p[0] - ax, dz = k.p[2] - az, L = Math.hypot(dx, dz) || 1; g.halat = [dx / L, dz / L]; if (L > 70) { k.p[0] += (ax + dx / L * 70 - k.p[0]); k.p[2] += (az + dz / L * 70 - k.p[2]); } if ((k.cal += dt) > CALMA) { k.cal = 0; const n = this.eko.sandikGit(); if (n) { g.sandik = this.eko.sandik; k.caldi++; this.calinan++; this.yay('caldi', { id: k.id, ad: n }); } if (!n || k.caldi >= 5) this.kac(k); } }
      else if (k.hal === 'dolum') { h = g.dunya([k.yan * 105, 4, 0]); if (k.t > 12) { k.hal = 'gel'; k.t = 0; } }
      hz = Math.min(T.hiz, a < 160 && k.hal !== 'dolum' ? gh + a * .25 : T.hiz);
    }
    // Hedefe yönel; kayaya ve balona girme
    const d = h.map((q, i) => q - k.p[i]), L = Math.hypot(...d) || 1, yakin = k.tur === 'kancaci' && ['gel', 'nisan', 'bagli', 'dolum'].includes(k.hal) && L < 160, is = yakin ? d.map((q, i) => gv[i] + sik(q * .55, -T.hiz, T.hiz)) : d.map(q => q / L * hz), n = Math.hypot(...is); if (n > T.hiz) is.forEach((_, i) => is[i] *= T.hiz / n);
    const on = Math.max(yerY(k.p[0], k.p[2]), yerY(k.p[0] + k.v[0] * 2.5, k.p[2] + k.v[2] * 2.5)); if (k.p[1] < on + 30) is[1] = Math.max(is[1], 16);
    const s = Math.sin(g.yon), c = Math.cos(g.yon), rx = k.p[0] - g.x, rz = k.p[2] - g.z, yx = rx * c + rz * s, yz = -rx * s + rz * c, yy = k.p[1] - g.y - BALON.y, e = Math.hypot(yx / (BALON.r + 7), yy / (BALON.r + 7), yz / (BALON.boy / 2 + 7)); if (e < 1.15) { const q = (1.15 - e) * 90 * (Math.sign(yx) || 1); is[0] += c * q; is[2] += s * q; is[1] += Math.sign(yy || -1) * 5; }
    const dv = is.map((q, i) => q - k.v[i]), D = Math.hypot(...dv), m = Math.min(1, T.ivme * dt / (D || 1)); const ay = k.v.slice(); k.v.forEach((_, i) => { k.v[i] += dv[i] * m; k.p[i] += k.v[i] * dt; }); k.p[1] = Math.max(k.p[1], yerY(k.p[0], k.p[2]) + 6);
    const yy2 = Math.hypot(k.v[0], k.v[2]) > 3 ? Math.atan2(k.v[0], -k.v[2]) : k.yon, f = aciFark(yy2, k.yon); k.yon += sik(f, -3 * dt, 3 * dt); const yan = ((k.v[0] - ay[0]) * Math.cos(k.yon) + (k.v[2] - ay[2]) * Math.sin(k.yon)) / dt; k.yat += (sik(yan * .05, -.9, .9) - k.yat) * Math.min(1, dt * 4); if (k.ates > 0) k.ates -= dt;
  }
  delikYer(k) { const a = -.75 + 1.2 * this.rast(); return [k.yan * BALON.r * Math.cos(a), BALON.y + BALON.r * Math.sin(a), (this.rast() - .5) * 50]; }
  /** Perçin gemiye değer: çoğu balonu deler, arada pervane ya da kazan bozulur */
  vur(k) {
    const g = this.g, z = this.rast(); this.isabet++; if (z < .09) { const i = k.yan < 0 ? 0 : 1; if (!g.pervaneBozuk[i]) { g.pervaneBozuk[i] = true; this.hasarSikke += 40; this.yay('pervane', { yan: k.yan, yer: [k.yan * 9.8, .4, 14], yon: [-k.yan, 0, 0], siddet: .7 }); return; } } else if (z < .13 && !g.kazanBozuk) { g.kazanBozuk = true; g.zorla = false; this.hasarSikke += 60; this.yay('kazan', { yan: k.yan, yer: [k.yan * 1.5, 1.5, 14.6], yon: [-k.yan, 0, 0], siddet: .8 }); return; }
    g.delik++; this.hasarSikke += 6; this.yay('delik', { yan: k.yan, yer: this.delikYer(k), yon: [-k.yan, 0, 0], siddet: .15 });
  }

  // ---- Buhar topu
  namlu() { const g = this.g, { yaw, pitch } = this.top, a = TOP.yer, c = Math.cos(pitch) * TOP.boy; return g.dunya([a[0] + Math.sin(yaw) * c, a[1] + Math.sin(pitch) * TOP.boy, a[2] - Math.cos(yaw) * c]); }
  nisanla(yaw, pitch) { this.top.yaw = aciFark(yaw, 0); this.top.pitch = sik(pitch, topAlt(this.top.yaw), topUst(this.top.yaw)); }
  /** Neden atılamadığı: 'dolum' | 'buhar' | null */
  get atisEngeli() { return this.top.bekle > 0 ? 'dolum' : this.g.basinc < MERMI.buhar ? 'buhar' : null; }
  ates() {
    if (this.atisEngeli) return false; const g = this.g, y = g.yon + this.top.yaw, p = this.top.pitch, c = Math.cos(p) * MERMI.v; g.basinc -= MERMI.buhar; this.top.bekle = MERMI.bekle; this.mermi.push({ p: this.namlu(), v: [g.vx + Math.sin(y) * c, g.vy + Math.sin(p) * MERMI.v, g.vz - Math.cos(y) * c], t: 0 }); this.yay('ates'); return true;
  }
  mermiler(dt) {
    for (const m of this.mermi) { m.t += dt; m.v[1] -= YC * dt; const o = m.p.slice(); m.p.forEach((_, i) => m.p[i] += m.v[i] * dt); if (m.t > MERMI.omur || m.p[1] < yerY(m.p[0], m.p[2])) { m.sil = true; if (m.t < MERMI.omur) this.yay('kaya', { p: o }); continue; }
      for (const k of this.korsan) if (k.hal !== 'dus' && uz3(m.p, k.p) < TUR[k.tur].r) { m.sil = true; k.can -= MERMI.hasar; this.yay('isabet', { id: k.id, p: m.p.slice() }); if (k.can <= 0) { if (k.halat) this.kopar(k); k.hal = 'dus'; k.t = 0; this.dusen++; this.eko.odul(TUR[k.tur].odul); this.yay('dustu', { id: k.id, ad: TUR[k.tur].ad, odul: TUR[k.tur].odul, p: k.p.slice() }); } break; } }
    this.mermi = this.mermi.filter(m => !m.sil);
  }
  /** Topa en uygun hedef: bağlı Kancacı, sonra en yakın; açısı balonla kapanmayan. { k, yaw, pitch, t, acik } (gemiye göre) */
  hedefSec(menzil = 420) {
    const g = this.g, p = g.dunya(TOP.yer); let en = null; for (const k of this.etkin) { const u = uz3(p, k.p); if (u > menzil) continue; const o = onleme(p, k.p, k.v.map((q, i) => q - [g.vx, g.vy, g.vz][i])), yaw = aciFark(o.yaw, g.yon), acik = o.pitch < topUst(yaw) && o.pitch > topAlt(yaw), puan = u - (k.halat ? 300 : k.tur === 'kancaci' ? 80 : 0) + (acik ? 0 : 400); if (!en || puan < en.puan) en = { k, u, yaw, pitch: o.pitch, t: o.t, acik, puan }; } return en;
  }

  // ---- Tayfa
  /** Kişiyi göreve yollar; vardığında true. */
  yolla(kim, id, dt) {
    const e = this.ekip[kim]; if (e.gorev !== id) { e.yol = yolM(e.gorev, id) / KOSU; e.gorev = id; e.is = 0; }
    if (this.yerinde) { const v = !!this.yerinde(kim, id); if (v) e.yol = 0; else if (!e.yol) e.yol = .1; return v; } e.yol = Math.max(0, e.yol - dt); return !e.yol;
  }
  tayfa(dt) {
    const g = this.g, h = this.hiz, kimde = id => this.oyuncu.gorev === id;
    // Talia: önce halat, sonra delikler
    const hal = this.korsan.find(k => k.halat); g.yamaHiz = 0; if (this.oyuncu.kim !== 'Talia') { if (hal && !kimde(hal.yan < 0 ? 'halatSol' : 'halatSag')) { if (this.yolla('Talia', hal.yan < 0 ? 'halatSol' : 'halatSag', dt)) this.halatKes(hal, dt * h.Talia); } else if (this.yolla('Talia', 'yama', dt)) g.yamaHiz = h.Talia / YZ; }
    if (kimde('yama')) g.yamaHiz += h[this.oyuncu.kim] / YZ; if (hal && kimde(hal.yan < 0 ? 'halatSol' : 'halatSag')) this.halatKes(hal, dt * h[this.oyuncu.kim]);
    // Demirhan: kazan, sonra pervane, sonra basınç
    if (this.oyuncu.kim !== 'Demirhan') { const i = g.kazanBozuk ? -1 : g.pervaneBozuk.indexOf(true), id = i < 0 ? 'kazan' : i ? 'pervaneSag' : 'pervaneSol'; if (this.yolla('Demirhan', id, dt)) this.onar(id, 'Demirhan', dt); }
    if (/^(kazan|pervane)/.test(this.oyuncu.gorev || '')) this.onar(this.oyuncu.gorev, this.oyuncu.kim, dt);
    if (this.durum === 'catisma') { const kz = this.ekip.Demirhan.gorev === 'kazan' && !this.ekip.Demirhan.yol || kimde('kazan'); g.zorla = !g.kazanBozuk && kz && (this.zorlaEmri ?? (g.zorla ? g.isi < 82 && g.basinc < 90 : g.basinc < 50 && g.isi < 40)); } else if (this.zorlaEmri != null) g.zorla = this.zorlaEmri && !g.kazanBozuk; else g.zorla = false;
    // Orhan: top
    if (this.oyuncu.kim !== 'Orhan' && this.yolla('Orhan', 'top', dt) && !kimde('top')) this.topcu(dt);
  }
  halatKes(k, is) { k.kes = (k.kes || 0) + is; if (k.kes < IS.halat) return; this.kopar(k); k.hal = 'dolum'; k.t = 0; this.yay('kesildi', { id: k.id }); }
  onar(id, kim, dt) {
    const g = this.g, e = this.ekip[kim] ?? this.oyuncu, i = id === 'pervaneSol' ? 0 : id === 'pervaneSag' ? 1 : -1; if (i < 0 ? !g.kazanBozuk : !g.pervaneBozuk[i]) { e.is = 0; return; }
    e.is = (e.is || 0) + dt * this.hiz[kim]; if (e.is < (i < 0 ? IS.kazan : IS.pervane)) return; e.is = 0; if (i < 0) { g.kazanBozuk = false; g.isi = Math.min(g.isi, 40); } else g.pervaneBozuk[i] = false; this.yay('onarildi', { ne: i < 0 ? 'Kazan' : i ? 'Sağ pervane' : 'Sol pervane' });
  }
  topcu(dt) {
    const t = this.top, H = this.durum === 'catisma' ? this.hedefSec() : null; if (!H) return; const n = this.sapma ??= [0, 0], dy = aciFark(H.yaw + n[0], t.yaw), dp = H.pitch + n[1] - t.pitch, m = 1.1 * dt; this.nisanla(t.yaw + sik(dy, -m, m), t.pitch + sik(dp, -m, m));
    if (Math.abs(dy) < .02 && Math.abs(dp) < .03 && H.acik && H.u < 330 && this.g.basinc > 22 && this.ates()) this.sapma = [(this.rast() + this.rast() - 1) * .1, (this.rast() + this.rast() - 1) * .075];
  }
}
