// Otomatik pilot: Sera'nın dümene geçtiği hâl. Limana yanaşır ya da bütün rotayı uçar. Çizimden bağımsızdır.
import { aciFark } from './ucus.js';
import { yerY } from './yer.js';
import { rotaSec } from './yol.js';
const sik = (x, a, b) => Math.min(b, Math.max(a, x));
/** Öndeki yolun (saniye) en yüksek kayası */
export const ondeki = (g, sn = 9, en = 140) => { const [fx, fz] = g.on, u = Math.max(en, g.hiz * sn); let h = 0; for (let k = 52; k <= u; k += 14) for (const e of [-17, 0, 17]) h = Math.max(h, yerY(g.x + fx * k - fz * e, g.z + fz * k + fx * e)); return h; };

/** Elle uçuşta kaya koruması: uzaktaki kayada yavaşlar ve üstüne çıkar, dibindeyse durur. Öndeki en yüksek kayayı döndürür; engel yoksa 0. Saniyede birkaç kez çağrılır. */
export const koru = (g, limanda) => {
  g.hizSinir = null; if (g.kademe < 2) return 0;
  const h = ondeki(g, 14, 150); if (h < g.y - 18) return 0;
  g.hizSinir = ondeki(g, 0, 90) >= g.y - 18 ? 0 : 6; const ust = h + 34;
  if (!g.tirman && !limanda && ust < g.tavan) g.hedefY = Math.max(g.hedefY, ust);
  return h;
};

export class Pilot {
  constructor(g, liman, yanas, gecit = false) { this.gecit = gecit; this.g = g; this.l = liman; this.yanas = yanas; this.son = false; this.i = 1; if (!yanas) this.ciz(); }
  ciz() { const g = this.g; this.rota = rotaSec(g.x, g.z, this.l, g.tavan, this.gecit, g.y); this.i = 1; }
  /** Rota boyunca 170 m ilerideki nokta */
  izle() {
    const g = this.g, y = this.rota.yol; let ileri = 170; while (this.i < y.length - 1) { const a = y[this.i - 1], b = y[this.i], dx = b[0] - a[0], dz = b[1] - a[1]; if ((g.x - b[0]) * dx + (g.z - b[1]) * dz > 0 || Math.hypot(g.x - b[0], g.z - b[1]) < 60) this.i++; else break; }
    let j = this.i, a = y[j - 1], b = y[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = sik(((g.x - a[0]) * (b[0] - a[0]) + (g.z - a[1]) * (b[1] - a[1])) / L, 0, L); while (t + ileri > L && j < y.length - 1) { ileri -= L - t; j++; a = y[j - 1]; b = y[j]; L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; t = 0; }
    const q = Math.min(L, t + ileri) / L; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  }
  /** Kumandayı bir adım yürütür. Bittiğinde true. */
  adim() {
    const g = this.g, p = this.l.poz; g.hizSinir = null; if (g.durum === 'cekiliyor') return false; if (g.durum === 'bagli') return true;
    if (g.itme > 0) { g.kademe = 1; g.dumenGiris = g.tirman = 0; return false; }
    if (!g.yanasmaSorunu(this.l, 1.45)) { g.dumenGiris = 0; g.halatAt(this.l, 1.45); return false; }
    const ux = g.x - p.x, uz = g.z - p.z, kal = Math.hypot(ux, uz); let hx, hz, y = p.y, hiz = 4;
    if (!this.rota || this.i >= this.rota.yol.length - 1 && kal < 800 || kal < 420) this.varis = true; const gecti = this.yanas || this.varis;
    if (!gecti) { [hx, hz] = this.izle(); const inis = (this.rota.y - p.y) / 7 * 24 + 500; y = kal > inis ? this.rota.y : p.y + Math.max(0, kal - 500) / 24 * 7; }
    else {
      // Yanaşma: önce iskele hattına, sonra yavaşça yanına
      const [dx] = p.disa, yanda = ux * dx; if (this.yan == null) this.yan = Math.sign(uz) || 1;
      const hazir = Math.abs(ux - dx * 14) < 26 && Math.abs(uz) < 190; if (hazir) this.son = true; if (kal > 260) this.son = false;
      if (this.son) { hx = p.x + dx * 9; hz = p.z - Math.sign(uz) * 26; } else { hx = p.x + dx * 16; hz = p.z + this.yan * 165; }
      if (!this.son) { // liman adasının çevresinden dolaş
        const R = 250, cx = this.l.x, cz = this.l.z, a = g.x - cx, b = g.z - cz, D = Math.hypot(a, b), ex = hx - g.x, ez = hz - g.z, E = Math.hypot(ex, ez), t = sik(-(a * ex + b * ez) / (E * E), 0, 1), en = Math.hypot(a + ex * t, b + ez * t);
        if (en < 200 && D > 60 && yanda < 20) { const s = Math.sign(a * (hz - cz) - b * (hx - cx)) || 1, aci = Math.atan2(b, a) + s * (D > R + 60 ? Math.acos(sik(R / D, 0, 1)) + .12 : .5); hx = cx + Math.cos(aci) * R * 1.12; hz = cz + Math.sin(aci) * R * 1.12; }
      }
    }
    const ex = hx - g.x, ez = hz - g.z, E = Math.hypot(ex, ez); let h = Math.atan2(ex, -ez);
    if (this.son && kal < 40) h = Math.abs(aciFark(g.yon, p.yon)) < Math.PI / 2 ? p.yon : p.yon + Math.PI;
    const f = aciFark(h, g.yon); g.dumenGiris = sik(f * 2.2 - g.donus * 1.4, -1, 1);
    const dik = Math.abs(f), uzak = kal < 900 || gecti ? kal : 9999;
    hiz = this.son ? (Math.abs(uz) < 20 ? 1 : 2) : uzak < 330 ? 3 : uzak < 700 ? (dik > .6 ? 2 : 3) : 4; if (dik > 1 && E < 500) hiz = Math.min(hiz, 2);
    const yakin = kal < 330; if ((this.say = (this.say ?? -1) + 1) % 15 === 0 && !yakin) { this.e = ondeki(g, 14, 260); this.e2 = ondeki(g, 5, 90); } const e = this.e ?? 0; if (!yakin && e > g.y - 45) { if (g.tavan > e + 60) y = Math.max(y, e + 60); hiz = Math.min(hiz, 3); if (this.e2 > g.y - 20) hiz = 1; }
    if (this.son && Math.abs(g.y - p.y) > 9) hiz = 1;
    g.kademe = hiz; g.tirman = Math.abs(y - g.y) > 7 ? Math.sign(y - g.y) : 0; if (!g.tirman) g.hedefY = y; return false;
  }
  birak() { const g = this.g; g.dumenGiris = g.tirman = 0; g.hizSinir = null; g.hedefY = g.y; }
}
