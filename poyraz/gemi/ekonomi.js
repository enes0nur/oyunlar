// Para ve ticaret kuralları. Çizimden ve sayfadan bağımsızdır; node ile de çalışır. Para birimi sikke.
export const MAL = { tahil: { ad: 'Tahıl', taban: 40 }, yun: { ad: 'Yün', taban: 90 }, cevher: { ad: 'Cevher', taban: 60 }, parca: { ad: 'Makine parçası', taban: 240 } };
export const OLAGAN = 80, UCRET = 90, LIMAN_PARASI = 45, KOMUR_FIYAT = .6, BASLANGIC = 900, ALT_SINIR = 150, AZAMI_SANDIK = 40, AZAMI_YOLCU = 12, CEKME = 100;
/** Doğal stok: 128 üretir, 80 ilgisiz, 32 ister */
export const DOGAL = {
  Kandil: { tahil: 32, yun: 32, cevher: 32, parca: 80 },
  Yaylabaşı: { tahil: 128, yun: 128, cevher: 80, parca: 32 },
  Demirocak: { tahil: 32, yun: 80, cevher: 128, parca: 128 },
};
export const LIMANLAR = Object.keys(DOGAL);
const KM = { 'Kandil|Yaylabaşı': 6, 'Demirocak|Yaylabaşı': 8, 'Demirocak|Kandil': 9 };
export const mesafe = (a, b) => KM[[a, b].sort((x, y) => x < y ? -1 : 1).join('|')];
const sik = (x, a, b) => Math.min(b, Math.max(a, x)), kopya = o => JSON.parse(JSON.stringify(o));
export const fiyat = (mal, stok) => MAL[mal].taban * sik(1.6 - .6 * stok / OLAGAN, .6, 1.5);
/** Acil sözleşme: ambarı doldurur, bu yüzden dağın üstünden geçemez; güneyden dolaşan da geç kalır. Geç kalana olağan ücret ödenir. */
export const ACIL_DK = 7, ACIL_KAT = 2.2;
export const sandikUcreti = km => 4 + 1.2 * km, yolcuUcreti = km => 10 + 3 * km;

export class Ekonomi {
  constructor(kayit, tohum = 1 + Math.floor(Math.random() * 2e9)) {
    if (kayit?.surum === 1) Object.assign(this, kopya(kayit));
    else { Object.assign(this, { surum: 1, tohum, kasa: BASLANGIC, liman: 'Kandil', stok: kopya(DOGAL), isler: [], ambar: { tahil: 0, yun: 0, cevher: 0, parca: 0 }, maliyet: { tahil: 0, yun: 0, cevher: 0, parca: 0 }, teklif: [], sira: 1, sefer: 0, tasinan: 0, inen: 0, kazanc: 0 }); this.teklifYaz(); }
  }
  json() { return kopya(this); }
  rast(a, b) { this.tohum = this.tohum * 16807 % 2147483647; return a + Math.floor(this.tohum / 2147483647 * (b - a + 1)); }
  get malSandik() { return Object.values(this.ambar).reduce((t, n) => t + n, 0); }
  get sandik() { return this.malSandik + this.isler.filter(i => i.tur === 'yuk').reduce((t, i) => t + i.adet, 0); }
  get yolcu() { return this.isler.filter(i => i.tur === 'yolcu').reduce((t, i) => t + i.adet, 0); }
  /** Bulunulan limandaki iş ilanları */
  teklifYaz() {
    this.teklif = []; for (const hedef of LIMANLAR) { if (hedef === this.liman) continue; const km = mesafe(this.liman, hedef);
      for (let i = this.rast(1, 2); i--;) { const adet = this.rast(8, 20); this.teklif.push({ id: this.sira++, tur: 'yuk', hedef, adet, ucret: Math.round(adet * sandikUcreti(km)) }); }
      if (km === 9) { const adet = this.rast(38, 40), olagan = Math.round(adet * sandikUcreti(km)); this.teklif.unshift({ id: this.sira++, tur: 'yuk', hedef, adet, olagan, ucret: Math.round(olagan * ACIL_KAT), acil: ACIL_DK }); }
      const adet = this.rast(3, 12); this.teklif.push({ id: this.sira++, tur: 'yolcu', hedef, adet, ucret: Math.round(adet * yolcuUcreti(km)) }); }
  }
  /** Gemideki yükün değeri; korsanlar buna göre gelir */
  get yukDegeri() { return Math.round(Object.keys(MAL).reduce((t, m) => t + this.ambar[m] * MAL[m].taban, 0) + this.isler.filter(i => i.tur === 'yuk').reduce((t, i) => t + i.ucret + i.adet * 20, 0)); }
  get bedel() { return Math.max(60, Math.round(this.yukDegeri * .2)); }
  bedelOde() { if (this.kasa < this.bedel) return 0; const b = this.bedel; this.kasa -= b; return b; }
  odul(n) { this.kasa += n; this.kazanc += n; }
  /** Bir sandık gider (çalındı ya da atıldı). at: ucuzdan başlar. Giden yükün adı ya da null */
  sandikGit(at = false) {
    const m = Object.keys(MAL).filter(q => this.ambar[q] > 0).sort((a, b) => (MAL[a].taban - MAL[b].taban) * (at ? 1 : -1))[0], i = this.isler.filter(q => q.tur === 'yuk').sort((a, b) => (a.ucret / a.adet - b.ucret / b.adet) * (at ? 1 : -1))[0];
    if (m && (!i || !at || MAL[m].taban < i.ucret / i.adet)) { this.maliyet[m] -= this.maliyet[m] / this.ambar[m]; this.ambar[m]--; return MAL[m].ad; }
    if (!i) return null; i.ucret -= Math.round(i.ucret / i.adet); if (i.olagan) i.olagan -= Math.round(i.olagan / i.adet); if (!--i.adet) this.isler = this.isler.filter(q => q !== i); return 'sözleşme yükü';
  }
  /** İş alınamıyorsa nedeni, alınabiliyorsa null */
  isEngeli(t) { return t.tur === 'yuk' ? this.sandik + t.adet > AZAMI_SANDIK ? 'Ambarda yer yok' : null : this.yolcu + t.adet > AZAMI_YOLCU ? 'Salonda yer yok' : null; }
  isAl(id) { const i = this.teklif.findIndex(t => t.id === id); if (i < 0 || this.isEngeli(this.teklif[i])) return false; this.isler.push({ ...this.teklif.splice(i, 1)[0], yeni: true }); return true; }
  /** Yalnızca bu limanda yeni alınan iş geri verilebilir */
  isBirak(id) { const i = this.isler.findIndex(t => t.id === id && t.yeni); if (i < 0) return false; const [{ yeni, ...t }] = this.isler.splice(i, 1); this.teklif.push(t); this.teklif.sort((a, b) => !!b.acil - !!a.acil || a.id - b.id); return true; }
  alis(mal) { return Math.ceil(fiyat(mal, this.stok[this.liman][mal]) * 1.03); }
  satis(mal) { return Math.floor(fiyat(mal, this.stok[this.liman][mal]) * .97); }
  al(mal, n = 1) { let k = 0; while (k < n && this.sandik < AZAMI_SANDIK && this.stok[this.liman][mal] >= 1 && this.kasa >= this.alis(mal)) { const f = this.alis(mal); this.kasa -= f; this.maliyet[mal] += f; this.stok[this.liman][mal]--; this.ambar[mal]++; k++; } return k; }
  sat(mal, n = 1) { let k = 0; while (k < n && this.ambar[mal] > 0) { this.kasa += this.satis(mal); this.maliyet[mal] -= this.maliyet[mal] / this.ambar[mal]; this.stok[this.liman][mal]++; this.ambar[mal]--; k++; } return k; }
  /** Depoyu doldurur; alınan kg */
  komurAl(eksik) { const kg = Math.max(0, Math.min(Math.ceil(eksik), Math.floor(this.kasa / KOMUR_FIYAT))); this.kasa -= Math.round(kg * KOMUR_FIYAT); return kg; }
  yolaCik() { for (const i of this.isler) delete i.yeni; }
  zaman(dk) { for (const l of LIMANLAR) for (const m in MAL) this.stok[l][m] += (DOGAL[l][m] - this.stok[l][m]) * (1 - Math.pow(.96, dk)); }
  taban() { if (this.kasa >= ALT_SINIR) return 0; const v = Math.ceil(ALT_SINIR - this.kasa); this.kasa = ALT_SINIR; return v; }
  /** Limana varış: işleri öder, giderleri düşer. Dönen satırlar: [açıklama, sikke] */
  varis(liman, { sn = 0, carpma = 0, isabet = 0, onarim = 0 } = {}) {
    const bas = this.liman, r = []; this.zaman(sn / 60 + 3); if (liman === bas) return { satir: r, net: 0, ayni: true };
    const beklenen = mesafe(bas, liman) * 1000 / 22 * 1.6 + 60, memnun = sik(1 - .1 * carpma - .015 * isabet - Math.max(0, sn - beklenen) / 60 * .1, .5, 1); this.liman = liman; this.sefer++;
    for (const i of this.isler.filter(i => i.hedef === liman)) { const gec = i.acil && sn > i.acil * 60, u = i.tur === 'yolcu' ? Math.round(i.ucret * memnun) : gec ? i.olagan : i.ucret; r.push([i.tur === 'yuk' ? `${i.adet} sandık teslim edildi${i.acil ? gec ? ', geç kaldı' : ', zamanında' : ''}` : `${i.adet} yolcu indi, memnuniyet %${Math.round(memnun * 100)}`, u]); if (i.tur === 'yuk') this.tasinan += i.adet; else this.inen += i.adet; }
    this.isler = this.isler.filter(i => i.hedef !== liman); r.push(['Ekip ücreti', -UCRET], ['Liman parası', -LIMAN_PARASI]); if (onarim > 0) r.push(['Onarım ve helyum', -Math.round(onarim)]);
    const net = r.reduce((t, q) => t + q[1], 0); this.kasa += net; const v = this.taban(); if (v) r.push(['Liman Loncası yardımı', v]); this.kazanc += net; this.teklifYaz(); return { satir: r, net: net + v };
  }
  /** Bulutlara düşen gemi: yük ve kasanın dörtte biri gider, yolcular sağ kurtulur */
  kaza() { const c = Math.round(this.kasa * .25); this.kasa -= c; this.isler = []; for (const m in MAL) this.ambar[m] = this.maliyet[m] = 0; const v = this.taban(); this.teklifYaz(); return { satir: [['Kurtarma ve onarım', -c], ...(v ? [['Liman Loncası yardımı', v]] : [])], net: v - c }; }
  /** Kömürü biten gemi: çekme parası, yük kalır */
  cekildi() { const c = Math.min(CEKME, this.kasa); this.kasa -= c; const v = this.taban(); return { satir: [['Çekme ücreti', -c], ...(v ? [['Liman Loncası yardımı', v]] : [])], net: v - c }; }
}
