// Tayfanın davranışı: gemide yol bulur, görev yerinde çalışır, limandayken ikinci işine de bakar.
import { Vector3 } from 'three';
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), EY = V(0, 1), sar = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Tayfa {
  constructor(ag, d, k) { Object.assign(this, { ag, d, k, girdi: { yon: V(), kos: false, yavas: true, bak: undefined, tasi: null }, ist: null, i: 0, t: 0, sap: 0, yol: null, takil: 0, gidiyor: false }); }
  gorev(ist) { if (this.ist !== ist) { this.ist = ist; this.i = 0; this.t = 0; this.yol = null; } }
  /** yerinde: görev yerinden ayrılmasın (uçuşta dümenci). hedef: {x,y,z,yon} verilirse yalnızca oraya gider. */
  dusun(dt, { yerinde = false, hedef = null, kos = false } = {}) {
    const k = this.k, g = this.girdi; if (yerinde && this.i) { this.i = 0; this.t = 0; } const n = hedef ?? this.ist?.gez[this.i]; g.yon.set(0, 0, 0); g.bak = undefined; g.tasi = null; g.yavas = !kos; this.kos = kos; k.gec = Math.max(0, (k.gec ?? 0) - dt);
    if (!n || k.durum !== 'ayakta') { k.is = null; this.yol = null; return g; }
    const u = Math.hypot(n.x - k.yer.x, n.z - k.yer.z), uzak = Math.abs(n.y - k.yer.y) > .7 || u > (this.gidiyor ? .07 : .4);
    if (this.ist?.doner && !hedef && k.isAd === this.ist.is && k.isG > .2 && u < 1.2) { g.tasi = V(n.x - k.yer.x, 0, n.z - k.yer.z).multiplyScalar(7).clampLength(0, 2.4); g.bak = n.yon; k.is = this.ist.is; k.sabit = true; return g; } // topçu namluyla birlikte döner
    if (uzak) { this.gidiyor = true; k.is = null; k.sabit = false; this.#yuru(n, u, dt); return g; }
    this.gidiyor = false; this.yol = null; k.sabit = true; g.bak = n.yon;
    if (hedef) { k.is = null; return g; }
    if (Math.abs(sar(n.yon - k.yon)) < .12) { k.is = this.i === 0 ? this.ist.is : null; this.t += dt; if (this.t > n.sure) { this.t = 0; this.i = (this.i + 1) % this.ist.gez.length; } }
    return g;
  }
  #yuru(n, u, dt) {
    const k = this.k, g = this.girdi; if (!this.yol || this.son !== n) { this.son = n; this.yol = this.ag.bul(k.yer, n) ?? []; this.yol.shift(); this.yol.pop(); this.yol.push(n); this.takil = 0; this.eski = null; }
    let p = this.yol[0]; while (this.yol.length > 1 && Math.hypot(p.x - k.yer.x, p.z - k.yer.z) < (this.kos ? .4 : .28) && Math.abs(p.y - k.yer.y) < .8) { this.yol.shift(); p = this.yol[0]; }
    const y = V(p.x - k.yer.x, 0, p.z - k.yer.z).normalize(), son = this.yol.length === 1; let sap = 0;
    if (!k.gec) for (const o of this.d.kisiler) { if (o === k) continue; const v = o.yer.clone().sub(k.yer); if (Math.abs(v.y) > 1.2) continue; v.y = 0; const i = v.dot(y), a = v.dot(V(y.z, 0, -y.x)); if (i > .1 && i < 1.3 && Math.abs(a) < .6) sap = o.sabit && Math.abs(a) > .05 ? -Math.sign(a) * .8 * (1 - i / 2) : -.7; } // karşılaşınca ikisi de sağdan geçer
    this.sap += (sap - this.sap) * Math.min(1, dt * 6); y.applyAxisAngle(EY, this.sap); g.yon.copy(y).multiplyScalar(this.kos ? (son ? Math.min(1, Math.max(.24, u / .9)) : 1) : son ? .5 * Math.min(1, Math.max(.24, u / .7)) : .5);
    // İlerleyemiyorsa: önce kısa süre omuz omuza geçer, olmazsa yolu baştan kurar
    this.takil += dt; if (this.takil > 1.4) { if (this.eski && this.eski.distanceTo(k.yer) < .35) { this.d.kisiler.some(o => o !== k && o.yer.distanceTo(k.yer) < 1) ? k.gec = 1.6 : this.son = null; } this.eski = k.yer.clone(); this.takil = 0; }
  }
}
