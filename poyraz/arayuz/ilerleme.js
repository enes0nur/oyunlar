// İlerleme kuralları: seviye, yetenek, eşya, görev, dostluk, takvim, mektup, sipariş. Çizimden bağımsızdır, node ile de çalışır.
import { ESYA, YETENEK, GOREV, TAYFA, RUTBE, TAK } from './icerik.js';
const YT = Object.fromEntries(YETENEK.flatMap(d => d.l.map(y => [y.id, { ...y, dal: d.dal }])));
export const AY = 28, MEVSIM = ['Bahar', 'Yaz', 'Güz', 'Kış'];
export const yeni = () => ({ s: 1, xp: 0, sv: 1, puan: 0, yet: {}, esya: { yama: 1, buhar: 1 }, tak: {}, dost: { sera: 5, demirhan: 5, talia: 5, orhan: 5 }, bugun: {}, say: {}, bitti: {}, odul: {}, izle: 'ilk', gun: 1, saat: 480, mektup: [mektuplar.lonca(1)], siparis: [], yaptim: [], isaret: null, ipucu: {}, not: {}, sn: 0, belge: false });
/** Eski ya da eksik kayda yeni alanları ekler */
export const tamamla = k => { const y = yeni(); if (!k || k.s !== 1) return y; for (const a in y) if (k[a] === undefined) k[a] = y[a]; return k; };
export const gerek = sv => 100 + 60 * (sv - 1);
export const tarih = gun => { const g = gun - 1; return { gun: g % AY + 1, ay: Math.floor(g / AY) % 4 + 1, yil: Math.floor(g / AY / 4) + 1, mevsim: MEVSIM[Math.floor(g / AY) % 4] }; };
export const tarihYazi = gun => { const t = tarih(gun); return `${t.gun}. gün, ${t.mevsim}, ${t.yil}. yıl`; };
export const saatYazi = s => `${String(Math.floor(s / 60) % 24).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const loncaGunu = gun => gun % 7 === 0, dogumGunu = gun => Object.keys(TAYFA).find(k => TAYFA[k].dogum === tarih(gun).gun) ?? null;
const mektuplar = {
  lonca: g => ({ id: 'lonca', g, kim: 'Liman Loncası', metin: 'Kaptan, Poyraz adına düzenlenen belge onaylandı. Artık üç limana da serbestçe girip çıkabilirsin. İlk seferin için küçük bir destek ekledik. Göğün açık olsun.', ek: { esya: { yama: 1, conta: 1 } } }),
  gulsum: g => ({ id: 'gulsum', g, kim: 'Gülsüm Hanım', metin: 'Yavrum, değirmenin dişlisi kırıldı, teraslar beklemez. Demirocak’tan iki sandık makine parçası getirirsen hakkını fazlasıyla veririm. Çayın da hazır.', siparis: { id: 'gulsum', mal: 'parca', n: 2, liman: 'Yaylabaşı', sikke: 640, xp: 70, kim: 'Gülsüm Hanım' } }),
  riza: g => ({ id: 'riza', g, kim: 'Rıza Usta', metin: 'Kışlık yün lazım. Beş sandık. Çıraklar titriyor, ben de laf dinlemekten yoruldum. Parası peşin.', siparis: { id: 'riza', mal: 'yun', n: 5, liman: 'Demirocak', sikke: 760, xp: 80, kim: 'Rıza Usta' } }),
  hikmet: g => ({ id: 'hikmet', g, kim: 'Hikmet Kaptan', metin: 'Fenerin camı isten kapkara oldu. Ocağa altı sandık cevher gerek. Geçitten geleceksen gözünü dört aç, geçen hafta iki kancacı gördüm.', siparis: { id: 'hikmet', mal: 'cevher', n: 6, liman: 'Kandil', sikke: 620, xp: 80, kim: 'Hikmet Kaptan' } }),
  korsan: g => ({ id: 'korsan', g, kim: 'İmzasız', metin: 'Geçitte adamlarımı düşürdün. Topun güzel ses çıkarıyormuş. Bir dahaki sefere üç kişi değil, dostça bir selamla gelirim. Belki.', ek: { sikke: 50 } }),
};
export class Ilerleme {
  /** eko: () => Ekonomi. olay(tur, veri): 'xp' | 'seviye' | 'gorev' | 'esya' | 'mektup' | 'siparis' | 'dost' */
  constructor(k, eko, olay = () => {}) { this.k = tamamla(k); this.eko = eko; this.olay = olay; }
  yet(id) { return this.k.yet[id] ?? 0; }
  /** Yetenek, takılı parça ve dostluğun toplam etkisi */
  get etki() { const y = i => this.yet(i), t = i => this.k.tak[i] ? 1 : 0; return { komur: 1 - .06 * y('komur') - .1 * y('usta') - .12 * t('ocak'), isi: .15 * y('sogut'), buhar: .4 * y('buhar'), dolum: .08 * y('dolum') + .15 * t('namlu'), hiz: 1 + .06 * y('onarim') + .15 * t('alet'), gaz: .15 * y('gaz'), odul: .25 * y('odul'), ucret: .04 * y('ucret') + .06 * t('defter') + (loncaGunu(this.k.gun) ? .1 : 0), komurFiyat: .1 * y('komurcu'), masraf: .2 * y('masraf') }; }
  rutbe(ad) { const d = this.k.dost[ad] ?? 0; let i = 0; while (RUTBE[i + 1] && d >= RUTBE[i + 1][0]) i++; return i; }
  hiz(ad) { return this.etki.hiz * (1 + .05 * this.rutbe(ad)); }
  xp(n) { this.k.xp += n; this.olay('xp', { n }); while (this.k.xp >= gerek(this.k.sv)) { this.k.xp -= gerek(this.k.sv); this.k.sv++; this.k.puan++; this.olay('seviye', { sv: this.k.sv }); } }
  /** Dalın bu sırası açık mı */
  acik(id) { const y = YT[id], n = YETENEK.find(d => d.dal === y.dal).l.reduce((t, q) => t + this.yet(q.id), 0); return n >= y.kat * 2; }
  ogren(id) { const y = YT[id]; if (!y || this.k.puan < 1 || this.yet(id) >= y.n || !this.acik(id)) return false; this.k.puan--; this.k.yet[id] = this.yet(id) + 1; return true; }
  /** Verilen bütün puanları geri alır */
  yetSifirla() { const n = Object.values(this.k.yet).reduce((a, b) => a + b, 0); this.k.yet = {}; this.k.puan += n; return n; }
  sayac(ad, n = 1) { this.k.say[ad] = (this.k.say[ad] ?? 0) + n; this.gorevBak(); }
  gorevler() { const a = GOREV.filter(q => !this.k.bitti[q.id]); return a.slice(0, 3); }
  gorevBak() { for (const q of this.gorevler()) if (q.adim.every(a => (this.k.say[a.say] ?? 0) >= a.n)) { this.k.bitti[q.id] = { gun: this.k.gun, saat: this.k.saat }; if (this.k.izle === q.id) this.k.izle = this.gorevler()[0]?.id ?? null; this.ver(q.odul); this.olay('gorev', q); return this.gorevBak(); } }
  ver({ sikke = 0, xp = 0, esya = {} } = {}) { if (sikke) { this.eko().odul(sikke); this.olay('esya', { id: 'sikke', n: sikke }); } for (const e in esya) this.esyaVer(e, esya[e]); if (xp) this.xp(xp); }
  esyaVer(id, n = 1) { this.k.esya[id] = (this.k.esya[id] ?? 0) + n; this.olay('esya', { id, n }); }
  var(id) { return this.k.esya[id] ?? 0; }
  kullan(id) { if (!this.var(id)) return false; this.k.esya[id]--; return true; }
  // ---- Dükkân ve tezgâh
  satinAl(id, n) { const e = this.eko(), f = ESYA[id].fiyat * n; if (e.kasa < f) return false; e.kasa -= f; this.esyaVer(id, n); return true; }
  uretilir(id) { const a = this.eko().ambar, t = ESYA[id].tarif; if (ESYA[id].tur === 'tak' && (this.k.tak[id] || this.var(id))) return 0; const n = Math.min(...Object.keys(t).map(m => Math.floor(a[m] / t[m]))); return ESYA[id].tur === 'tak' ? Math.min(1, n) : n; }
  malHarca(m, n) { const e = this.eko(); if (e.ambar[m] < n) return false; e.maliyet[m] -= e.maliyet[m] / e.ambar[m] * n; e.ambar[m] -= n; if (!e.ambar[m]) e.maliyet[m] = 0; return true; }
  uret(id, n = 1) { if (this.uretilir(id) < n || n < 1) return false; for (const [m, k] of Object.entries(ESYA[id].tarif)) this.malHarca(m, k * n); this.esyaVer(id, n); this.xp(8 * n); this.sayac('uret', n); return true; }
  tak(id) { if (!TAK.includes(id)) return; if (this.k.tak[id]) { this.k.tak[id] = false; this.k.esya[id] = 1; } else if (this.kullan(id)) { this.k.tak[id] = true; if (!this.k.say.tak) this.sayac('tak'); } }
  // ---- Dostluk. Her iş günde bir kez sayılır.
  dostluk(ad, n) { n = Math.round(n * (1 + .25 * this.yet('dost'))); const o = this.rutbe(ad); this.k.dost[ad] = Math.min(100, (this.k.dost[ad] ?? 0) + n); this.olay('dost', { ad, n, rutbe: this.rutbe(ad) > o ? RUTBE[this.rutbe(ad)] : null }); }
  gunluk(tur, ad) { const a = `${tur}-${ad}`; if (this.k.bugun[a]) return false; this.k.bugun[a] = 1; return true; }
  konus(ad) { const ilk = this.gunluk('konus', ad); if (ilk) { this.dostluk(ad, 4); this.sayac('konus'); } const l = TAYFA[ad].laf, h = l.slice(0, Math.max(1, this.rutbe(ad) + 1)).flat(); this.k.bugun.laf = (this.k.bugun.laf ?? 0) + 1; return h[(this.k.gun + this.k.bugun.laf) % h.length]; }
  hediye(ad, id) { if (this.k.bugun[`hediye-${ad}`] || !this.kullan(id)) return null; this.gunluk('hediye', ad); const s = TAYFA[ad].sever === id, d = dogumGunu(this.k.gun) === ad; this.dostluk(ad, (s ? 14 : 7) * (d ? 2 : 1)); return { sever: s, dogum: d }; }
  // ---- Gün, mektup, sipariş
  gecGun() { this.k.gun++; this.k.saat = 480; this.k.bugun = {}; }
  zaman(dt, ucuyor) { this.k.sn += dt; this.k.saat = Math.min(1320, this.k.saat + dt * (ucuyor ? .9 : .1)); }
  mektup(id) { if (this.k.mektup.some(m => m.id === id)) return; this.k.mektup.unshift(mektuplar[id](this.k.gun)); this.olay('mektup', this.k.mektup[0]); }
  get okunmamis() { return this.k.mektup.filter(m => !m.oku).length; }
  ekAl(m) { if (!m.ek || m.alindi) return false; m.alindi = true; this.ver(m.ek); return true; }
  siparisAl(m) { if (!m.siparis || m.alindi) return false; m.alindi = true; this.k.siparis.push({ ...m.siparis }); return true; }
  /** Limana varış: iş gelirine ek pay, gün geçişi, sayaçlar, sipariş teslimi. r: Ekonomi.varis sonucu; satırları tamamlar */
  varis(liman, r, isler) {
    const e = this.eko(), t = this.etki, gelir = r.satir.filter(q => q[1] > 0 && /sandık|yolcu/.test(q[0])).reduce((a, q) => a + q[1], 0), ek = (ad, n) => { n = Math.round(n); if (!n) return; e.kasa += n; e.kazanc += n; r.satir.push([ad, n]); r.net += n; };
    ek(loncaGunu(this.k.gun) ? 'Lonca günü ve pazarlık payı' : 'Pazarlık payı', gelir * t.ucret); if (t.masraf) ek('Lonca indirimi', 135 * t.masraf);
    for (const s of [...this.k.siparis]) if (s.liman === liman && e.ambar[s.mal] >= s.n) { this.malHarca(s.mal, s.n); this.k.siparis = this.k.siparis.filter(q => q !== s); this.k.yaptim.push({ ...s, gun: this.k.gun }); ek(`${s.kim} siparişi`, s.sikke); this.xp(s.xp); this.olay('siparis', s); }
    const tes = isler.filter(i => i.hedef === liman); this.gecGun(); this.sayac({ Kandil: 'kandil', Yaylabaşı: 'yaylabasi', Demirocak: 'demirocak' }[liman]);
    for (const i of tes) { this.xp(30 + i.adet * 2); this.sayac('teslim'); this.sayac(i.tur === 'yuk' ? 'sandik' : 'yolcu', i.adet); }
    if (this.k.gun >= 2) this.mektup('gulsum'); if (this.k.gun >= 4) this.mektup('riza'); if (this.k.gun >= 6) this.mektup('hikmet'); if ((this.k.say.korsan ?? 0) >= 3) this.mektup('korsan'); return r;
  }
}
