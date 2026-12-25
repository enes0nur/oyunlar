// Karakterin hareketi: adım planlayan yürüyüş, denge kararı, fiziksel düşüş, yerden kalkış.
import { Vector3, Quaternion, Matrix4, MathUtils } from 'three';
import { K, YERCEKIMI as G } from './dunya.js';
import { Klipler } from './klip.js';
import { Beden, PARCALAR, agirlikMerkezi } from './beden.js';

const { clamp, lerp, smoothstep } = MathUtils, D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Q = () => new Quaternion();
const EX = V(1), EY = V(0, 1), EZ = V(0, 0, 1);
const rx = a => Q().setFromAxisAngle(EX, a * D), ry = a => Q().setFromAxisAngle(EY, a * D), rz = a => Q().setFromAxisAngle(EZ, a * D);
const carp = (...q) => q.reduce((a, b) => a.multiply(b), Q());
export const UST = { pelvis: null, spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck: 'spine_03', head: 'neck' };
for (const s of ['l', 'r']) Object.assign(UST, { ['clav_' + s]: 'spine_03', ['uarm_' + s]: 'clav_' + s, ['farm_' + s]: 'uarm_' + s, ['hand_' + s]: 'farm_' + s, ['thigh_' + s]: 'pelvis', ['calf_' + s]: 'thigh_' + s, ['foot_' + s]: 'calf_' + s, ['toe_' + s]: 'foot_' + s });
export const KEMIK = Object.keys(UST);

const kolZ = (g, acik) => rz(g * -(30 - acik));
function anahtarYerel(k) {
  const y = {}; for (const b of KEMIK) y[b] = Q();
  y.spine_01 = rx(k.s / 2); y.spine_02 = rx(k.s / 2); y.neck = rx(k.b / 2); y.head = rx(k.b / 2);
  [['l', 1], ['r', -1]].forEach(([s, g], i) => {
    y['uarm_' + s] = carp(rx(-k.o), kolZ(g, k.c)); y['farm_' + s] = rx(-k.e);
    y['thigh_' + s] = carp(rx(-k.u[i]), rz(g * 4)); y['calf_' + s] = rx(k.d[i]); y['foot_' + s] = rx(k.a[i]);
  });
  return y;
}
// Korunma refleksi düşüş yönüne göre: öne düşerken eller öne uzanır ve gövde dik kalır; geriye düşerken çene göğse çekilir, kalça bükülür.
const KORUN = {
  on: anahtarYerel({ p: 0, s: -4, b: -24, u: [6, 14], d: [22, 34], a: [10, 10], o: 82, c: 26, e: 34 }),
  arka: anahtarYerel({ p: 0, s: 30, b: 34, u: [52, 44], d: [48, 40], a: [0, 0], o: -28, c: 34, e: 30 }),
  yan: anahtarYerel({ p: 0, s: 14, b: 14, u: [28, 20], d: [38, 30], a: [5, 5], o: 40, c: 58, e: 34 }),
};

export class Karakter {
  constructor(d, eklem, hareket, kisi) {
    this.kisi = kisi; (d.kisiler ??= []).push(this); this.is = null; this.isG = 0; this.isSure = 0;
    this.d = d; this.klip = new Klipler(hareket); this.kp = [0, 1, 2, 3, 4].map(() => this.klip.poz()); this.sure = 0; this.e0 = eklem; this.beden = new Beden(d, eklem, kisi);
    this.of = {}; for (const b of KEMIK) this.of[b] = UST[b] ? eklem[b].clone().sub(eklem[UST[b]]) : V();
    this.poz = {}; for (const b of KEMIK) this.poz[b] = { p: V(), q: Q() };
    this.durum = 'ayakta'; this.yer = V(); this.yon = 0; this.hiz = V(); this.dis = V(); this.ivme = V(); this.faz = 0; this.yuruyor = false; this.itme = 0; this.kosu = 0; this.havada = 0;
    this.am = V(); this.amHiz = V(); this.xam = V(); this.olay = []; this.gecis = null; this.adimSayisi = 0;
    this.uy = eklem.calf_l.clone().sub(eklem.thigh_l); this.ba = eklem.foot_l.clone().sub(eklem.calf_l);
    this.Lu = this.uy.length(); this.Lb = this.ba.length(); this.bilekY = eklem.foot_l.y; this.kalcaY = eklem.pelvis.y;
    const [z0, z1] = kisi.taban, az = eklem.foot_l.z; this.topuk = V(0, -this.bilekY, z0 - az); this.parmak = V(0, -this.bilekY, z0 + .7 * (z1 - z0) - az);
    this.ayak = {}; for (const s of ['l', 'r']) this.ayak[s] = { g: s === 'l' ? 1 : -1, of: V(), basili: true, zemin: 0, egim: 0, onceki: null, adim: 1 };
    this.#kapsul(); this.koy(0, 0, 0, 0);
  }
  #kapsul() {
    const { J, sistem } = this.d, r = .24 * this.kisi.R, h = this.kisi.boy, y = new J.Vec3(0, h / 2, 0), q = new J.Quat(0, 0, 0, 1);
    const s = new J.RotatedTranslatedShapeSettings(y, q, new J.CapsuleShapeSettings(h / 2 - r, r)).Create().Get();
    const a = new J.CharacterVirtualSettings();
    a.mShape = s; a.mMass = this.kisi.toplam; a.mMaxStrength = 320 * this.kisi.toplam / 72.9; a.mMaxSlopeAngle = 45 * D; a.mCharacterPadding = .02;
    const p = new J.RVec3(0, 0, 0);
    this.cv = new J.CharacterVirtual(a, p, q, sistem); this.es = new J.ExtendedUpdateSettings();
    this.es.mWalkStairsStepUp.Set(0, .3, 0); this.es.mStickToFloorStepDown.Set(0, -.35, 0);
    this.jv = new J.Vec3(0, 0, 0); this.jr = new J.RVec3(0, 0, 0); this.dusHiz = 0;
  }
  koy(x, y, z, yon) {
    if (this.beden.dinamik) this.beden.birak(false);
    this.yer.set(x, y, z); this.yon = yon; this.hiz.set(0, 0, 0); this.dis.set(0, 0, 0); this.durum = 'ayakta'; this.gecis = null; this.yuruyor = false; this.dusHiz = 0; this.havada = 0; this.ilk = true; this.gercek = V(); this.ivme.set(0, 0, 0); this.kokY = undefined; this.zemin = y; this.zeminF = 0; this.guc = 0;
    this.jr.Set(x, y, z); this.cv.SetPosition(this.jr);
    for (const s of ['l', 'r']) Object.assign(this.ayak[s], { of: V(), onceki: null, adim: 1, zemin: y, egim: 0, basili: true });
    this.kosu = 0; this.itme = 0; this.donHiz = 0; this.guc = 0; this.guc0 = 0; this.#yuruyusPozu(1 / 60); this.beden.isinla(this.poz); this.#merkezGuncelle(0);
  }
  #egim(x, z, yon) { // zeminin ayak boyunca eğimi
    const f = V(Math.sin(yon), 0, Math.cos(yon)), y = this.yer.y, a = this.d.yer(x + f.x * .11, y, z + f.z * .11, .45, .6), b = this.d.yer(x - f.x * .05, y, z - f.z * .05, .45, .6);
    return a === null || b === null || Math.abs(a - b) > .09 ? 0 : -Math.atan2(a - b, .16) / D;
  }

  /** Dışarıdan itki (N·s). Dengeyi kurtarıp kurtaramayacağına sönümsüz ters sarkaç modeli (Hof, 2005) karar verir. */
  it(J, parca = 'spine_02', nokta = null) {
    const kilo = this.kisi.toplam;
    nokta ??= this.poz[parca].p.clone().add(this.beden.merkez[parca].clone().applyQuaternion(this.poz[parca].q));
    if (this.durum === 'dustu') { this.#vur(J, parca, nokta); this.sakin = 0; return { dustu: true }; }
    const dv = V(J.x, 0, J.z).divideScalar(kilo).add(this.dis), w0 = Math.sqrt(G / Math.max(this.am.y - this.yer.y, .5));
    const yerel = dv.clone().applyAxisAngle(EY, -this.yon), n = dv.length() || 1e-6;
    // Bir adımla ulaşılabilecek uzaklık: öne .75, geriye .45, yana .5 m. Tepki ve adım süresi .3 s.
    const ulas = 1 / Math.hypot(yerel.x / n / .5, yerel.z / n / (yerel.z > 0 ? .75 : .45)) * this.kisi.L;
    const gerek = n / w0 * Math.exp(w0 * .3);
    const sonuc = { gerek, ulas, dv: n, dustu: gerek > ulas || this.durum === 'kalkiyor' };
    if (sonuc.dustu) this.dus(J, parca, nokta); else { this.dis.copy(dv); this.sendele = 1; }
    this.sonIt = sonuc; this.olay.push({ tur: 'itki', ...sonuc, J: J.length() });
    return sonuc;
  }
  dus(J, parca = 'spine_02', nokta) {
    this.beden.birak(true); this.durum = 'dustu'; this.dusT = 0; this.sakin = 0; this.gecis = null;
    this.vurus = null; if (J) this.#vur(J, parca, nokta);
  }
  /** İtki tek anda değil, gerçek bir itiş gibi 0,1 saniyeye yayılarak uygulanır. */
  #vur(J, parca, nokta) { const w = this.poz[parca]; this.vurus = { J: J.clone(), parca, kalan: 1, yer: nokta.clone().sub(w.p).applyQuaternion(w.q.clone().invert()) }; }
  #vurus(dt) {
    const u = this.vurus; if (!u) return; const pay = Math.min(u.kalan, dt / .1), w = this.poz[u.parca]; u.kalan -= pay;
    this.beden.itki(u.parca, u.J.clone().multiplyScalar(pay), u.yer.clone().applyQuaternion(w.q).add(w.p)); if (u.kalan <= 1e-6) this.vurus = null;
  }

  /** Fizik adımından hemen önce çağrılır. */
  once(dt) { if (this.durum === 'dustu') this.#vurus(dt); }
  adim(dt, girdi) {
    if (this.durum === 'dustu') this.#dusme(dt);
    else if (this.durum === 'kalkiyor') this.#kalkma(dt);
    else this.#yurume(dt, girdi);
    if (this.gecis) this.#karistir(dt);
    if (!this.beden.dinamik) this.beden.izle(this.poz, dt);
    this.#merkezGuncelle(dt);
  }
  #merkezGuncelle(dt) {
    const e = this.am.clone(); agirlikMerkezi(this.poz, this.beden.merkez, this.kisi, this.am);
    if (dt) this.amHiz.lerp(this.am.clone().sub(e).divideScalar(dt), Math.min(1, dt * 20)); else this.amHiz.set(0, 0, 0);
    const w0 = Math.sqrt(G / Math.max(this.am.y - this.yer.y, .3));
    this.xam.copy(this.am).addScaledVector(this.amHiz, 1 / w0); this.xam.y = this.yer.y;
  }

  // ---------- Yürüyüş ----------
  #yurume(dt, { yon, kos, yavas, bak, tasi }) {
    this.tasi = tasi; // topla birlikte dönerken: yüzünü çevirmeden, küçük adımlarla kayar
    const ist = V(yon.x, 0, yon.z), g = Math.min(ist.length(), 1), var_ = g > .05; if (var_) ist.normalize();
    // Çubuk yarıya kadar itilince yürür; tuşta varsayılan tempolu koşu
    ist.multiplyScalar(!var_ ? 0 : yavas || g < .6 ? this.kisi.yuru * Math.min(1, g / .5) : (kos ? 4.6 : 3) * this.kisi.hiz);
    if (this.dis.length() > .25) ist.multiplyScalar(.25);
    if (tasi && !var_) ist.copy(tasi);
    this.istek = var_;
    if (var_) { // önce gövde döner, hız dönüş yönünü izler; ters yöne dönüşte kısa bir frenleme olur
      let f = Math.atan2(ist.x, ist.z) - this.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); this.donus = f;
      this.donHiz = clamp((this.donHiz ?? 0) + (260 * f - 30 * (this.donHiz ?? 0)) * dt, -9.5, 9.5); // yay: dönüş yumuşak başlar, yumuşak biter
      if (Math.abs(f) > 1.9) ist.multiplyScalar(.35);
    }
    this.tirman = (this.tirman ?? 0) + (Math.abs(this.dikey ?? 0) - (this.tirman ?? 0)) * Math.min(1, dt * 5); ist.multiplyScalar(1 - .42 * clamp((this.tirman - .25) / .7, 0, 1)); // basamak ve rampada yavaşlar
    if (!var_) {
      let f = bak === undefined ? 0 : Math.atan2(Math.sin(bak - this.yon), Math.cos(bak - this.yon)); // yerinde dönüş: ayaklar küçük adımlarla izler
      if (Math.abs(f) > .02) this.donHiz = clamp((this.donHiz ?? 0) + (40 * f - 13 * (this.donHiz ?? 0)) * dt, -2.6, 2.6); else this.donHiz = (this.donHiz ?? 0) * Math.exp(-dt * 16);
    }
    this.yon += this.donHiz * dt;
    const ivme = V().copy(ist).sub(this.hiz), eb = (var_ ? 15 : 13) * dt; if (ivme.length() > eb) ivme.setLength(eb);
    this.hiz.add(ivme); this.ivme.lerp(ivme.clone().divideScalar(dt), Math.min(1, dt * 7));
    this.dis.multiplyScalar(Math.exp(-dt * 2.1)); if (this.dis.length() < .06) this.dis.set(0, 0, 0);
    // Kişiler birbirinin içinden geçmez: yaklaşan hız silinir, sıkışan hafifçe itilir
    const it = V(); for (const o of this.d.kisiler) { if (o === this || o.gec > 0 || this.gec > 0) continue; const m = o.durum === 'ayakta' ? o.yer : o.poz.pelvis.p, x = this.yer.x - m.x, z = this.yer.z - m.z, u = Math.hypot(x, z) || 1e-3, en = o.durum === 'ayakta' ? .27 * (this.kisi.R + o.kisi.R) : .5; if (u > en + .06 || Math.abs(this.yer.y - m.y) > 1.6) continue;
      const n = V(x / u, 0, z / u), y = this.hiz.dot(n); if (y < 0) this.hiz.addScaledVector(n, -y); if (u < en) it.addScaledVector(n, Math.min(1.2, (en - u) * 8) * (o.sabit || this.sabit ? this.sabit ? .1 : 1 : .5)); }
    // Kapsül: çarpışma, basamak, eğim, eşya itme
    const { J } = this.d, d = this.d, cv = this.cv, once = this.yer.clone();
    let yerde = this.ilk || cv.GetGroundState() === J.EGroundState_OnGround; this.ilk = false; this.dusHiz = yerde ? 0 : this.dusHiz - G * dt;
    if (!yerde && this.havada < .2) { const z = d.kapsulYer(this.yer.x, this.yer.y, this.yer.z), a = z === null ? 9 : this.yer.y - z; if (a < .3 && a > -.05) { yerde = true; this.dusHiz = -Math.min(4, Math.max(0, a - .01) / dt); } } // duvara ya da trabzana sürtünerek inerken de yokuşa basar
    this.jv.Set(this.hiz.x + this.dis.x + it.x, this.dusHiz, this.hiz.z + this.dis.z + it.z); cv.SetLinearVelocity(this.jv);
    cv.ExtendedUpdate(dt, d.g, this.es, d.bf, d.of, d.gf, d.sf, d.jolt.GetTempAllocator());
    const p = cv.GetPosition(); this.yer.set(p.GetX(), p.GetY(), p.GetZ());
    const ger = this.yer.clone().sub(once).divideScalar(dt); this.dikey = yerde ? ger.y : 0; ger.y = 0; // gerçekleşen hız: engele takılınca adım da yavaşlar
    this.gercek = (this.gercek ?? V()).lerp(ger, Math.min(1, dt * 22));
    // Önünde eşya varken zorlanıyorsa omuz verip iter
    const zor = var_ && this.hiz.length() > .8 && this.gercek.length() < this.hiz.length() * .72 && this.#onundeEsya(); this.itme += ((zor ? 1 : 0) - this.itme) * Math.min(1, dt * (zor ? 7 : 5));
    this.havada = yerde ? 0 : this.havada + dt;
    this.#yuruyusPozu(dt);
    if (this.havada > .28) { this.beden.izle(this.poz, dt); this.dus(null); this.olay.push({ tur: 'bosluk' }); }
  }
  #onundeEsya() { const f = V(Math.sin(this.yon), 0, Math.cos(this.yon)); for (const e of this.d.esyalar) { const p = e.govde.GetPosition(), x = p.GetX() - this.yer.x, z = p.GetZ() - this.yer.z, u = Math.hypot(x, z); if (u < .5 + Math.max(e.boy[0], e.boy[2]) * .75 && (x * f.x + z * f.z) / u > .6) { this.itilen = e; return true; } } return false; }
  #yuruyusPozu(dt) {
    const w = this.poz, K = this.klip, [A, B, C, S, I] = this.kp, hv = this.gercek ?? V(), v = hv.length(), ileri = V(Math.sin(this.yon), 0, Math.cos(this.yon)), geri = v > .15 && hv.dot(ileri) < -.3 * v; this.sure += dt;
    // Yürüyüşten koşuya geçiş Froude sayısı ~0,5'te: v = kök(0,5·g·bacak)
    const esik = Math.sqrt(.5 * G * (this.bilekY + this.Lu + this.Lb)); this.kosu += (clamp((v - esik + .2) / .3, 0, 1) - this.kosu) * Math.min(1, dt * 12); const k = this.kosu;
    const h = this.tasi ? 0 : clamp(v / .75, 0, 1); const gh = h > (this.guc ?? 0) ? 26 : 17; this.guc0 = (this.guc0 ?? 0) + (h - (this.guc0 ?? 0)) * Math.min(1, dt * gh); this.guc = (this.guc ?? 0) + (this.guc0 - (this.guc ?? 0)) * Math.min(1, dt * gh); const g = this.guc;
    const c = K.k, hizli = clamp((v - c.tempo.hiz) / (c.kos.hiz - c.tempo.hiz), 0, 1), uy = c.yuru.hiz * c.yuru.T, uk = .94 * lerp(c.tempo.hiz * c.tempo.T, c.kos.hiz * c.kos.T, hizli); // iki adımlık yol
    const yol = lerp(uy * clamp(Math.sqrt(v / c.yuru.hiz), .72, 1.12), uk * clamp(Math.sqrt(v / 3.2), .7, 1.12), k); this.adimBoyu = yol / 2; this.yuruyor = v > .12;
    if (!this.yuruyor && g < .012) this.faz = this.ayakSol ? .06 : .56; // sıradaki kalkış öbür ayakla
    const evre = this.faz; this.faz = (this.faz + (geri ? -1 : 1) * v / yol * dt + 1) % 1; if (Math.floor(evre * 2) !== Math.floor(this.faz * 2) && this.yuruyor) { this.adimSayisi++; this.ayakSol = this.faz >= .5; }
    K.ornek('yuru', this.faz, S); if (k > .001) { K.ornek('tempo', this.faz, B); if (hizli > .001) K.karistir(B, K.ornek('kos', this.faz, C), hizli); K.karistir(S, B, k); }
    const temas = S.temas; K.ornek('dur', this.sure / c.dur.T, A);
    // Görev yerindeki iş: duruşun yerine kayıtlı iş hareketi geçer
    if (this.is && this.is !== this.isAd && this.isG < .02) { this.isAd = this.is; this.isSure = 0; }
    const isHedef = this.is && this.is === this.isAd && !this.istek && (v < .25 || this.tasi) && this.dis.length() < .25 ? 1 : 0; this.isG += clamp(isHedef - this.isG, -dt * 2.6, dt * 1.4); const ig = smoothstep(this.isG, 0, 1); let isZ = 0;
    if (ig > 0 && this.isAd) { this.isSure += dt; K.ornek(this.isAd, this.isSure / c[this.isAd].T, I); isZ = I.kok[2] * ig * (1 - g); K.karistir(A, I, ig * (this.pay?.[this.isAd] ?? 1)); }
    K.karistir(A, S, g);
    // Gövde: hızlanınca öne, durunca geriye, dönüşte içe yatar
    const Y = ry(this.yon / D), yi = this.ivme.clone().add(this.dis.clone().multiplyScalar(-1.2)).applyAxisAngle(EY, -this.yon);
    this.yat = (this.yat ?? V()).lerp(V(clamp(yi.z * .75, -9, 9) + this.itme * 17, 0, clamp(-yi.x * .8, -10, 10)), Math.min(1, dt * 9));
    const pan = clamp(this.dis.length() * 1.6, 0, 1), it = this.itme;
    KEMIK.forEach(b => { const q = A.q[K.kemik.indexOf(b)], o = b === 'pelvis' ? .45 : b === 'head' ? .1 : b === 'neck' ? .4 : /thigh|calf|foot|toe/.test(b) ? 0 : 1; w[b].q.copy(Y); if (o) w[b].q.multiply(rz((this.yat.z + (this.egik?.z ?? 0)) * o)).multiply(rx((this.yat.x + (this.egik?.x ?? 0)) * o)); w[b].q.multiply(q); if (b === 'head' || b === 'neck') w[b].q.multiply(rx(b === 'head' ? -11 : -5)); });
    if (this.duz) { w.neck.q.slerp(Y, this.duz * .7); w.head.q.slerp(Y, this.duz); } // seçim ekranında oyuncuya bakar
    if (pan + it > .01) for (const [s, n] of [['l', 1], ['r', -1]]) { // sendelerken kollar açılır, iterken eller öne uzanır
      const t = w.spine_03.q.clone().slerp(Y, it), ust = this.itilen?.boy[1] ?? 1, uz = Math.atan2(.46, 1.2 - Math.min(ust, 1.2)) / D, u = [carp(t, rx(-lerp(35, uz - 12, it)), rz(-n * (30 - lerp(62, 8, it)))), lerp(20, 28, it)], a = Math.max(pan, it);
      w['clav_' + s].q.slerp(t, a); w['uarm_' + s].q.slerp(u[0], a); const f = u[0].clone().multiply(rx(-u[1])); w['farm_' + s].q.slerp(f, a); w['hand_' + s].q.slerp(f.multiply(rx(lerp(0, 45, it))), a);
    }
    w.pelvis.p.set(A.kok[0], A.kok[1] - it * .06, isZ - it * .2).applyQuaternion(Y).add(this.yer); this.#ileri();
    // Ayaklar: yere değen nokta (topuk ya da parmak kökü) dünyada sabit tutulur
    const hedef = {}; let alt = Infinity; const yuru = g > .2 && (this.istek || this.dis.length() > .25); // dururken ayaklar kayıttan değil, küçük adımlarla toplanır
    for (const [i, s] of [[0, 'l'], [1, 'r']]) {
      w['foot_' + s].p.addScaledVector(V(ileri.z, 0, -ileri.x), this.ayak[s].g * lerp(.03, .022, g) * this.kisi.R); // çizmeler geniş: ayak arası biraz açılır
      const a = this.ayak[s], F = w['foot_' + s], diger = this.ayak[s === 'l' ? 'r' : 'l']; let basar = yuru ? !!temas[i] : true; const FZ = EZ.clone().applyQuaternion(F.q), ucus = -Math.asin(clamp(FZ.y, -1, 1)) / D; if (yuru && ucus > 40) basar = false; // topuk bu kadar kalkınca parmak da yerden kesilir
      const nk = [this.topuk, this.parmak].map(n => n.clone().applyQuaternion(F.q).add(F.p).add(a.of)), n = nk[0].y < nk[1].y ? 0 : 1;
      if (a.adim < 1) { a.adim = Math.min(1, a.adim + dt / .25); const u = smoothstep(a.adim, 0, 1); a.of.copy(a.of0).multiplyScalar(1 - u); basar = a.adim >= 1; if (basar) a.basili = true; if (yuru) a.adim = 1; }
      else if (basar && a.onceki) { a.of.x += a.onceki[n].x - nk[n].x; a.of.z += a.onceki[n].z - nk[n].z; const u = a.of.length(); if (yuru && u > .34) { basar = false; } }
      if (!basar && a.adim >= 1) a.of.multiplyScalar(Math.exp(-dt * 13));
      if (!yuru && a.adim >= 1 && diger.adim >= .45) { const u = a.of.length(), hava = !a.basili && diger.adim >= 1; // havadaki ayak hemen yerine iner, sonra öbürü yanına gelir
        if (hava || u > .07 && (diger.adim < 1 || u >= diger.of.length())) { a.adim = 0; a.of0 = a.of.clone(); basar = false; } }
      if (!basar && a.basili) a.kalkti = true; if (basar && !a.basili) a.yeni = true; a.basili = basar;
      const alcak = Math.min(nk[0].y, nk[1].y) - this.yer.y; // taban ne gömülsün ne havada kalsın
      a.otur = (a.otur ?? 0) + ((basar ? clamp(-alcak, -.035, .035) : 0) - (a.otur ?? 0)) * Math.min(1, dt * 30); a.otur = Math.max(a.otur, -alcak);
      const P = F.p.clone().add(a.of); P.y += a.otur; const kalk = a.adim < 1 ? .055 * Math.sin(Math.PI * a.adim) * clamp(a.of0.length() / .15, .4, 1) : 0;
      a.onceki = [this.topuk, this.parmak].map(n => n.clone().applyQuaternion(F.q).add(P));
      const o = this.d.yer(P.x, this.yer.y, P.z, .45, .8) ?? this.yer.y, on = this.d.yer(P.x + ileri.x * .13, this.yer.y, P.z + ileri.z * .13, .45, .8) ?? o, zy = basar ? o : Math.max(o, on);
      a.zemin += (zy - a.zemin) * Math.min(1, dt * (zy > a.zemin ? 26 : 16)); a.egim += ((basar ? this.#egim(P.x, P.z, this.yon) : 0) - a.egim) * Math.min(1, dt * 14);
      const q = carp(Y, rx(a.egim), Y.clone().invert(), F.q); hedef[s] = { p: P.setY(P.y - this.yer.y + a.zemin + kalk + Math.abs(Math.sin(a.egim * D)) * .035), q, z: q, x: EX.clone().applyQuaternion(w['thigh_' + s].q), toe: null };
      // Topuk kalkarken parmaklar yerde düz kalır, çizme burnundan bükülür
      a.buk = (a.buk ?? 0) + ((basar ? clamp((ucus - 4) / 8, 0, 1) : 0) - (a.buk ?? 0)) * Math.min(1, dt * 22); const tq = w['toe_' + s].q.clone().slerp(ry(Math.atan2(FZ.x, FZ.z) / D), a.buk); hedef[s].toe = carp(Y, rx(a.egim), Y.clone().invert(), tq);
      alt = Math.min(alt, a.zemin);
    }
    const sol = this.ayak.l, sag = this.ayak.r; // leğen yüksekliği: basılı ayaklar taşır; merdivende geride kalan ayak aşağı çekmez
    const eg = smoothstep(this.tirman ?? 0, .35, .8) * smoothstep(g, .2, .5); let zh = g < .3 ? alt : Math.min(sol.basili === sag.basili ? (sol.zemin + sag.zemin) / 2 : sol.basili ? sol.zemin : sag.zemin, this.yer.y + .05); this.zeminF = (this.zeminF ?? 0) + (lerp(zh - this.yer.y, -.05, eg) - (this.zeminF ?? 0)) * Math.min(1, dt * lerp(11, 7, eg)); this.zemin = this.yer.y + this.zeminF; w.pelvis.p.y += this.zeminF; // merdivende leğen basamak basamak zıplamaz, yokuş boyunca akar
    // Bacak boyu yetmiyorsa leğen yumuşakça iner
    const L = (this.Lu + this.Lb) * .997; let en = 0; for (const s of ['l', 'r']) { const H = kalcaP(this, s), b = hedef[s].p, dx = Math.hypot(H.x - b.x, H.z - b.z); if (this.ayak[s].basili) en = Math.min(en, b.y + Math.sqrt(Math.max(L * L - dx * dx, .2)) - H.y); }
    const enAlt = yuru ? lerp(-.07, -.11, eg) : -.06; // yürürken yetişemeyen arka ayak parmak ucundan kalkar
    this.inis = (this.inis ?? 0) + (Math.max(en, enAlt) - (this.inis ?? 0)) * Math.min(1, dt * lerp(20, 9, eg)); w.pelvis.p.y += this.inis; this.#ileri();
    for (const s of ['l', 'r']) this.#bacak(s, hedef[s]);
    if (ig > .01) this.tut?.[this.isAd]?.(this, ig * (1 - g));
  }
  /** Bilekten avuca giden yönü verilen yöne çevirir */
  elYon(s, y, g) { const w = this.poz['hand_' + s], n = this.of['hand_' + s].clone().normalize().applyQuaternion(w.q); w.q.premultiply(Q().slerp(Q().setFromUnitVectors(n, y.normalize()), g)); }
  /** Eli dünyadaki bir noktaya uzatır (dümen, vana); kol boyu yetmezse yetiştiği yere kadar */
  elKoy(s, H, w1, elQ) {
    const w = this.poz, O = w['uarm_' + s].p, hk = V(); for (const [e] of this.beden.uclar['hand_' + s]) hk.addScaledVector(e, .5); // avuç ortası
    const qH = elQ ? w['hand_' + s].q.clone().slerp(elQ, w1) : w['hand_' + s].q.clone(), simdi = hk.clone().applyQuaternion(w['hand_' + s].q).add(w['hand_' + s].p), B = simdi.lerp(H, w1).sub(hk.clone().applyQuaternion(qH));
    const u = this.of['farm_' + s], f = this.of['hand_' + s], a = u.length(), b = f.length(), v = B.clone().sub(O), dm = clamp(v.length(), Math.abs(a - b) + .02, (a + b) * .995), n = v.normalize();
    const E0 = w['farm_' + s].p.clone().sub(O), kut = E0.addScaledVector(n, -E0.dot(n)); if (kut.lengthSq() < 1e-6) kut.set(0, -1, 0); kut.normalize(); // dirsek kayıttaki tarafta kalır
    const c = (a * a + dm * dm - b * b) / (2 * a * dm), E = O.clone().addScaledVector(n, a * c).addScaledVector(kut, a * Math.sqrt(Math.max(0, 1 - c * c))), P = O.clone().addScaledVector(n, dm);
    const don = (k, yerel, hedef) => { const s0 = yerel.clone().applyQuaternion(w[k].q).normalize(); w[k].q.premultiply(Q().setFromUnitVectors(s0, hedef.normalize())); };
    don('uarm_' + s, u, E.clone().sub(O)); don('farm_' + s, f, P.clone().sub(E)); w['farm_' + s].p.copy(E); w['hand_' + s].p.copy(P); w['hand_' + s].q.copy(qH);
  }
  #bacak(s, b) {
    const w = this.poz, H = kalcaP(this, s), v = b.p.clone().sub(H), dm = Math.min(v.length(), (this.Lu + this.Lb) * .9995), n = v.clone().normalize();
    const x = b.x.clone().addScaledVector(n, -b.x.dot(n)).normalize(); // diz ekseni kayıttan
    const c = clamp((this.Lu ** 2 + dm * dm - this.Lb ** 2) / (2 * this.Lu * dm), -1, 1), diz = n.clone().applyAxisAngle(x, -Math.acos(c)).multiplyScalar(this.Lu).add(H);
    const bilek = H.clone().addScaledVector(n, dm), cev = (once, son) => { const T = (d, ek) => { const Y = d.clone().normalize(), X = ek.clone().addScaledVector(Y, -ek.dot(Y)).normalize(); return new Matrix4().makeBasis(X, Y, V().crossVectors(X, Y)); }; return Q().setFromRotationMatrix(T(son, x).multiply(T(once, EX).transpose())); };
    const of = b => this.e0[b].clone();
    w['thigh_' + s].p.copy(H); w['thigh_' + s].q.copy(cev(of('calf_' + s).sub(of('thigh_' + s)), diz.clone().sub(H)));
    w['calf_' + s].p.copy(diz); w['calf_' + s].q.copy(cev(of('foot_' + s).sub(of('calf_' + s)), bilek.clone().sub(diz)));
    w['foot_' + s].p.copy(bilek); w['foot_' + s].q.copy(b.q);
    w['toe_' + s].q.copy(b.toe); this.#ileri(['toe_' + s]);
  }
  /** Dönüşlerden konumlar (ileri kinematik) */
  #ileri(liste = KEMIK) { const w = this.poz; for (const b of liste) if (UST[b]) w[b].p.copy(this.of[b]).applyQuaternion(w[UST[b]].q).add(w[UST[b]].p); }

  // ---------- Düşüş: tamamen fizik ----------
  #dusme(dt) {
    this.dusT += dt; const w = this.poz, t = this.dusT, v = V(); let en = 0;
    for (const p of PARCALAR) { this.beden.oku(p, w[p]); en = Math.max(en, this.beden.hiz(p, v).length()); }
    w.spine_03.q.copy(w.spine_02.q); w.neck.q.copy(w.spine_02.q).slerp(w.head.q, .5);
    for (const s of ['l', 'r']) { w['clav_' + s].q.copy(w.spine_02.q); w['toe_' + s].q.copy(w['foot_' + s].q); }
    this.#ileri(['spine_03', 'neck', 'clav_l', 'clav_r', 'toe_l', 'toe_r']);
    // 0,12 s tepki gecikmesi, sonra korunma refleksi, yere vurunca gevşeme
    const alcak = this.am.y - (this.d.yer(this.am.x, this.am.y, this.am.z, .1, 4) ?? this.yer.y) < .42; this.yerT = alcak ? (this.yerT ?? 0) + dt : 0;
    const yy = this.amHiz.clone().applyQuaternion(w.pelvis.q.clone().invert()); if (t < .3) this.korun = Math.abs(yy.x) > Math.abs(yy.z) ? 'yan' : yy.z > 0 ? 'on' : 'arka';
    this.beden.kas(KORUN[this.korun], t < .1 ? .5 : Math.max(.07, 1 * (1 - this.yerT * 2.2)));
    this.sakin = en < .35 ? this.sakin + dt : 0;
    const y = this.d.yer(w.pelvis.p.x, w.pelvis.p.y, w.pelvis.p.z, .1, 6); if (y !== null) this.yer.set(w.pelvis.p.x, y, w.pelvis.p.z);
    if (w.pelvis.p.y < -12) { this.koy(...(this.dogus ?? [0, 0, 0, 0])); this.olay.push({ tur: 'dogus' }); return; }
    if ((this.sakin > .45 && t > 1) || (t > 7 && en < 1.5)) this.#kalk();
  }
  // ---------- Kalkış: kayıttan ----------
  #kalk() {
    const w = this.poz, on = V(0, 0, 1).applyQuaternion(w.spine_02.q), bas = w.head.p.clone().sub(w.pelvis.p), ad = on.y > 0 ? 'sirt' : 'yuz';
    this.yon = Math.atan2(bas.x, bas.z) - this.klip.k[ad].bas; this.kalkT = 0; this.kalkAd = ad;
    const o = {}; for (const b of KEMIK) o[b] = w[b].q.clone(); this.kalk0 = o; this.beden.birak(false); this.durum = 'kalkiyor'; this.temas = null; this.kalkY = null; this.olay.push({ tur: 'kalkis', sirt: ad === 'sirt' });
  }
  #kalkma(dt) {
    this.kalkT += dt; const w = this.poz, bas = this.kalkAd === 'yuz' ? .3 : .28, u = bas + this.kalkT * 1.5 / this.klip.k[this.kalkAd].T, /* kaydın başındaki hareketsiz bölüm atlanır */ A = this.klip.ornek(this.kalkAd, u, this.kp[0]), Y = ry(this.yon / D), g = smoothstep(this.kalkT, 0, .5);
    for (const b of KEMIK) w[b].q.copy(this.kalk0[b]).slerp(Y.clone().multiply(A.q[this.klip.kemik.indexOf(b)]), g);
    this.#ileri();
    // Zemine değen noktalar yerinde kalır: ne batar ne kayar
    const n = []; for (const p of PARCALAR) for (const [e, r] of this.beden.uclar[p]) { const q = e.clone().applyQuaternion(w[p].q).add(w[p].p); q.y -= r; q.kol = /farm|hand/.test(p); n.push(q); }
    let it = -Infinity; n.forEach((q, j) => { q.h = q.y - (this.d.yer(q.x, this.yer.y, q.z, .5, 1) ?? this.yer.y); if (!q.kol) it = Math.max(it, -q.h); }); // gövdeyi kollar değil, gövde ve bacaklar taşır
    this.kalkY ??= it; const kay = V(0, it + (this.kalkY - it) * Math.exp(-this.kalkT * 9), 0);
    if (this.temas) { let t = 0; n.forEach((q, j) => { const g = clamp(1 - (q.h + it) / .025, 0, 1) * clamp(1 - this.temas[j].h / .025, 0, 1); if (g > 0) { kay.x += (this.temas[j].x - q.x) * g; kay.z += (this.temas[j].z - q.z) * g; t += g; } }); if (t) { kay.x /= t; kay.z /= t; } else kay.x = kay.z = 0; }
    n.forEach(q => { q.h += it; q.x += kay.x; q.z += kay.z; }); this.temas = n;
    w.pelvis.p.add(kay); this.#ileri();
    for (const s of ['l', 'r']) for (let i = 0; i < 4; i++) { // yere giren el ve dirsek omuzdan yukarı çevrilir
      let en = 0, nk = null; for (const p of PARCALAR) if (/farm|hand/.test(p) && p.endsWith('_' + s)) for (const [e, r] of this.beden.uclar[p]) { const q = e.clone().applyQuaternion(w[p].q).add(w[p].p); q.y -= r; const h = q.y - (this.d.yer(q.x, this.yer.y, q.z, .5, 1) ?? this.yer.y); if (h < en) { en = h; nk = q; } }
      if (en > -.004) break; const kol = nk.sub(w['uarm_' + s].p), ek = V().crossVectors(kol, V(0, 1, 0)).normalize(), don = Q().setFromAxisAngle(ek, Math.min(.35, -en / Math.max(.15, Math.hypot(kol.x, kol.z))));
      for (const b of ['uarm_', 'farm_', 'hand_']) w[b + s].q.premultiply(don); this.#ileri();
    }
    if (u >= 1) this.#ayaga();
  }
  #ayaga() {
    const w = this.poz, m = w.foot_l.p.clone().add(w.foot_r.p).multiplyScalar(.5), y = this.d.yer(m.x, this.yer.y, m.z, .6, 1) ?? this.yer.y;
    this.yer.set(m.x, y, m.z); this.jr.Set(m.x, y + .01, m.z); this.cv.SetPosition(this.jr); this.jv.Set(0, 0, 0); this.cv.SetLinearVelocity(this.jv);
    this.hiz.set(0, 0, 0); this.dis.set(0, 0, 0); this.gercek = V(); this.ivme.set(0, 0, 0); this.dusHiz = 0; this.havada = 0; this.yuruyor = false; this.guc = 0; this.kokY = undefined; this.zemin = y; this.zeminF = 0;
    this.inis = 0; const eski = { l: w.foot_l.p.clone(), r: w.foot_r.p.clone() }, c = this.klip.ornek('dur', this.sure / this.klip.k.dur.T, this.kp[0]), Y = ry(this.yon / D);
    // Duruş klibindeki ayak yeriyle şimdiki yer arasındaki fark korunur, sonra küçük adımlarla kapanır
    const P = { pelvis: V(...c.kok).setZ(0).applyQuaternion(Y).add(this.yer) }; for (const b of KEMIK) if (UST[b]) P[b] = this.of[b].clone().applyQuaternion(Y.clone().multiply(c.q[this.klip.kemik.indexOf(UST[b])])).add(P[UST[b]]);
    for (const s of ['l', 'r']) Object.assign(this.ayak[s], { of: eski[s].clone().sub(P['foot_' + s]).setY(0), onceki: null, adim: 1, zemin: y, egim: 0, basili: true });
    const o = {}; for (const b of KEMIK) o[b] = w[b].q.clone(); this.gecis = { t: 0, sure: .3, q: o, p: w.pelvis.p.clone() };
    this.durum = 'ayakta'; this.olay.push({ tur: 'ayakta' });
  }
  #karistir(dt) { const g = this.gecis; g.t += dt; const u = smoothstep(g.t, 0, g.sure); for (const b of KEMIK) this.poz[b].q.slerpQuaternions(g.q[b], this.poz[b].q.clone(), u); this.poz.pelvis.p.lerpVectors(g.p, this.poz.pelvis.p.clone(), u); this.#ileri(); if (u >= 1) this.gecis = null; }
}
const kalcaP = (k, s) => k.of['thigh_' + s].clone().applyQuaternion(k.poz.pelvis.q).add(k.poz.pelvis.p);
