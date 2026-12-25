// Fiziksel beden: 16 parça, gerçek kütle dağılımı ve eklem hareket sınırları.
import { Vector3, Quaternion } from 'three';
import { K } from './dunya.js';

// Biçimler Orhan'ın ölçüsündedir; kişi ölçeği ve kütleler kisi.js'ten gelir.
export const PARCA = {
  pelvis:  { tip: 'yatay', r: .105, w: .065, c: [0, -.02, .012] },
  spine_01:{ ust: 'pelvis',  tip: 'yatay', r: .105, w: .05, c: [0, .055, .04] },
  spine_02:{ ust: 'spine_01', tip: 'gogus' },
  head:    { ust: 'spine_02', tip: 'bas' },
};
for (const s of ['l', 'r']) Object.assign(PARCA, {
  ['uarm_' + s]:  { ust: 'spine_02', tip: 'uzuv', uc: 'farm_' + s, r: .047 },
  ['farm_' + s]:  { ust: 'uarm_' + s, tip: 'uzuv', uc: 'hand_' + s, r: .038 },
  ['hand_' + s]:  { ust: 'farm_' + s, tip: 'el', r: .03 },
  ['thigh_' + s]: { ust: 'pelvis', tip: 'uzuv', uc: 'calf_' + s, r: .075 },
  ['calf_' + s]:  { ust: 'thigh_' + s, tip: 'uzuv', uc: 'foot_' + s, r: .052 },
  ['foot_' + s]:  { ust: 'calf_' + s, tip: 'ayak', r: .035 },
});
export const PARCALAR = Object.keys(PARCA);
let grupNo = 0;

const X = new Vector3(1, 0, 0), der = Math.PI / 180;
/** Menteşe: tek eksende [en az, en çok] derece. Küre: merkez yönü etrafında koni + burulma. */
export function eklemler() {
  const e = {
    spine_01: { kure: 1, yon: [0, 1, 0], orta: [0, .97, .26], x: 35, z: 25, bur: 20, tork: 200 },
    spine_02: { kure: 1, yon: [0, 1, 0], orta: [0, .97, .26], x: 30, z: 20, bur: 25, tork: 180 },
    head:     { kure: 1, yon: [0, 1, 0], orta: [0, 1, 0], x: 50, z: 40, bur: 70, tork: 35 },
  };
  for (const [s, g] of [['l', 1], ['r', -1]]) Object.assign(e, {
    ['uarm_' + s]:  { kure: 1, orta: [g * .62, -.30, .72], x: 95, z: 95, bur: 80, tork: 75 },
    ['farm_' + s]:  { eksen: X, en: [-148, 2], tork: 45 },
    ['hand_' + s]:  { eksen: new Vector3(0, 0, 1), en: [-70, 70], tork: 8 },
    ['thigh_' + s]: { kure: 1, orta: [g * .12, -.64, .77], x: 72, z: 38, bur: 40, tork: 230 },
    ['calf_' + s]:  { eksen: X, en: [-1, 138], tork: 150 },
    ['foot_' + s]:  { eksen: X, en: [-22, 50], tork: 80 },
  });
  return e;
}

export class Beden {
  constructor(d, eklem /* {kemik: Vector3} T0 konumları */, kisi) {
    const { J, bi } = d;
    this.d = d; this.e0 = eklem; this.kisi = kisi; this.grupNo = ++grupNo; this.govde = {}; this.id = {}; this.merkez = {}; this.uclar = {}; this.bag = {}; this.dinamik = false;
    const grup = new J.GroupFilterTable(PARCALAR.length);
    PARCALAR.forEach((p, i) => { const u = PARCA[p].ust; if (u) grup.DisableCollision(i, PARCALAR.indexOf(u)); });
    for (const [a, b] of [['thigh_l', 'thigh_r'], ['thigh_l', 'spine_01'], ['thigh_r', 'spine_01'], ['uarm_l', 'spine_01'], ['uarm_r', 'spine_01'], ['uarm_l', 'head'], ['uarm_r', 'head'], ['pelvis', 'spine_02']])
      grup.DisableCollision(PARCALAR.indexOf(a), PARCALAR.indexOf(b));
    this.grup = grup;
    PARCALAR.forEach((p, i) => this.#parca(p, i, eklem));
    for (const [p, a] of Object.entries(eklemler())) this.#eklem(p, a);
    this.tv = new J.RVec3(0, 0, 0); this.tq = new J.Quat(0, 0, 0, 1); this.t3 = new J.Vec3(0, 0, 0);
  }
  #parca(p, i, e) {
    const { J, bi } = this.d, t = PARCA[p], o = e[p], { L: H, R } = this.kisi;
    const yer = (sekil, c, q = new Quaternion()) => {
      const jc = new J.Vec3(c.x, c.y, c.z), jq = new J.Quat(q.x, q.y, q.z, q.w), r = new J.RotatedTranslatedShapeSettings(jc, jq, sekil).Create().Get();
      this.merkez[p] = c.clone(); J.destroy(jc); J.destroy(jq); return r;
    };
    const kapsul = (a, b, r) => { // a, b küre merkezleri (kemik uzayı)
      const v = b.clone().sub(a), L = v.length();
      this.uclar[p] = [[a, r], [b, r]];
      return yer(new J.CapsuleShapeSettings(L / 2, r), a.clone().add(b).multiplyScalar(.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), v.normalize()));
    };
    const kutu = (c, h) => { const jh = new J.Vec3(...h), s = new J.BoxShapeSettings(jh, .02); J.destroy(jh);
      this.uclar[p] = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) this.uclar[p].push([new Vector3(c.x + x * h[0], c.y + y * h[1], c.z + z * h[2]), 0]);
      return yer(s, c); };
    let s;
    if (t.tip === 'yatay') { const c = new Vector3(...t.c).multiplyScalar(H), w = new Vector3(t.w * R, 0, 0); s = kapsul(c.clone().sub(w), c.clone().add(w), t.r * R); }
    else if (t.tip === 'gogus') {
      const c = new Vector3(0, .155 * H, .012 - o.z), sirt = this.kisi.sirt; s = kutu(c, [.145 * R, .15 * H, .105 * R]);
      if (sirt) { // sırt yükü: gövdeyle birlikte tek parça
        const u = this.uclar[p], a = s, m = this.merkez[p], sc = new Vector3(...sirt.c), y = kutu(sc, sirt.h), k = new J.StaticCompoundShapeSettings(), o0 = new J.Vec3(0, 0, 0), q0 = new J.Quat(0, 0, 0, 1);
        k.AddShapeShape(o0, q0, a, 0); k.AddShapeShape(o0, q0, y, 0); s = k.Create().Get(); this.uclar[p] = [...u, ...this.uclar[p]];
        const g = s.GetCenterOfMass(); this.merkez[p] = new Vector3(g.GetX(), g.GetY(), g.GetZ()); J.destroy(o0); J.destroy(q0);
      }
    }
    else if (t.tip === 'bas') s = kapsul(new Vector3(0, .02 * H, .02), new Vector3(0, .075 * H, .012), .088 * (1 + H) / 2);
    else if (t.tip === 'uzuv') { const r = t.r * R, b = e[t.uc].clone().sub(o), n = b.clone().normalize(); s = kapsul(n.clone().multiplyScalar(r * .6), b.clone().sub(n.multiplyScalar(r * .6)), r); }
    else if (t.tip === 'el') { const n = o.clone().sub(e['farm' + p.slice(4)]).normalize(); s = kapsul(n.clone().multiplyScalar(.03), n.multiplyScalar(.13 * H), t.r); }
    else { const [z0, z1] = this.kisi.taban; s = kutu(new Vector3(0, .04 - o.y, (z0 + z1) / 2 - o.z), [.043 * R, .04, (z1 - z0) / 2]); }
    const jp = new J.RVec3(o.x, o.y, o.z), jq = new J.Quat(0, 0, 0, 1);
    const a = new J.BodyCreationSettings(s, jp, jq, J.EMotionType_Kinematic, K.KIN);
    a.mAllowDynamicOrKinematic = true; a.mFriction = p.startsWith('foot') ? .8 : .55; a.mRestitution = .02; a.mLinearDamping = .05; a.mAngularDamping = .25;
    a.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; a.mMassPropertiesOverride.mMass = this.kisi.parca[p];
    a.mMotionQuality = J.EMotionQuality_LinearCast;
    a.mCollisionGroup.SetGroupFilter(this.grup); a.mCollisionGroup.SetGroupID(this.grupNo); a.mCollisionGroup.SetSubGroupID(i);
    const b = bi.CreateBody(a);
    bi.AddBody(b.GetID(), J.EActivation_Activate);
    this.govde[p] = b; this.id[p] = b.GetID();
    J.destroy(jp); J.destroy(jq); J.destroy(a);
  }
  #eklem(p, a) {
    const { J, sistem } = this.d, u = PARCA[p].ust, o = this.e0[p === 'head' ? 'neck' : p], c = PARCA[p];
    const set = (v, x) => v.Set(x.x, x.y, x.z);
    let s;
    if (a.kure) {
      const yon = a.yon ? new Vector3(...a.yon) : this.e0[c.uc].clone().sub(this.e0[p]).normalize();
      const orta = new Vector3(...a.orta).normalize(), q = new Quaternion().setFromUnitVectors(yon, orta);
      const dz = X.clone().addScaledVector(yon, -X.dot(yon)).normalize(); // esneme/bükülme ekseni
      s = new J.SwingTwistConstraintSettings();
      set(s.mPosition1, o); set(s.mPosition2, o);
      set(s.mTwistAxis1, orta); set(s.mPlaneAxis1, dz.clone().applyQuaternion(q));
      set(s.mTwistAxis2, yon); set(s.mPlaneAxis2, dz);
      s.mNormalHalfConeAngle = a.x * der; s.mPlaneHalfConeAngle = a.z * der;
      s.mTwistMinAngle = -a.bur * der; s.mTwistMaxAngle = a.bur * der; s.mMaxFrictionTorque = 1.5;
    } else {
      const n = Math.abs(a.eksen.y) > .5 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
      s = new J.HingeConstraintSettings();
      set(s.mPoint1, o); set(s.mPoint2, o); set(s.mHingeAxis1, a.eksen); set(s.mHingeAxis2, a.eksen); set(s.mNormalAxis1, n); set(s.mNormalAxis2, n);
      s.mLimitsMin = a.en[0] * der; s.mLimitsMax = a.en[1] * der; s.mMaxFrictionTorque = 1;
    }
    const k = s.Create(this.govde[u], this.govde[p]);
    J.destroy(s);
    sistem.AddConstraint(k); k.SetEnabled(false);
    this.bag[p] = { ...a, k: J.castObject(k, a.kure ? J.SwingTwistConstraint : J.HingeConstraint), ust: u };
  }
  /** Bedeni animasyon duruşuna taşır; hızlar farktan doğar, böylece düşüş mevcut hareketi devralır. */
  izle(poz, dt) {
    for (const p of PARCALAR) {
      const w = poz[p]; this.tv.Set(w.p.x, w.p.y, w.p.z); this.tq.Set(w.q.x, w.q.y, w.q.z, w.q.w);
      this.d.bi.MoveKinematic(this.id[p], this.tv, this.tq, dt);
    }
  }
  isinla(poz) {
    for (const p of PARCALAR) {
      const w = poz[p]; this.tv.Set(w.p.x, w.p.y, w.p.z); this.tq.Set(w.q.x, w.q.y, w.q.z, w.q.w);
      this.d.bi.SetPositionAndRotation(this.id[p], this.tv, this.tq, this.d.J.EActivation_Activate);
    }
  }
  birak(dinamik) {
    const { J, bi } = this.d; this.dinamik = dinamik;
    for (const p of PARCALAR) {
      bi.SetMotionType(this.id[p], dinamik ? J.EMotionType_Dynamic : J.EMotionType_Kinematic, J.EActivation_Activate);
      bi.SetObjectLayer(this.id[p], dinamik ? K.BEDEN : K.KIN);
    }
    for (const b of Object.values(this.bag)) b.k.SetEnabled(dinamik);
  }
  itki(p, v, nokta) {
    this.t3.Set(v.x, v.y, v.z); this.tv.Set(nokta.x, nokta.y, nokta.z);
    this.d.bi.AddImpulse(this.id[p], this.t3, this.tv);
  }
  oku(p, w) {
    const a = this.govde[p].GetPosition(), b = this.govde[p].GetRotation();
    w.p.set(a.GetX(), a.GetY(), a.GetZ()); w.q.set(b.GetX(), b.GetY(), b.GetZ(), b.GetW());
  }
  hiz(p, v) { const a = this.govde[p].GetLinearVelocity(); return v.set(a.GetX(), a.GetY(), a.GetZ()); }
  /** Kas tonusu: eklem motorlarını hedef duruşa doğru sınırlı torkla çalıştırır. guc 0..1 */
  kas(hedefYerel, guc) {
    const { J } = this.d;
    for (const [p, b] of Object.entries(this.bag)) {
      const T = b.tork * guc, q = hedefYerel[p], k = b.k, acik = T > .01 ? J.EMotorState_Position : J.EMotorState_Off;
      const ayar = m => { m.mMinTorqueLimit = -T; m.mMaxTorqueLimit = T; m.mSpringSettings.mFrequency = 6; m.mSpringSettings.mDamping = 1; };
      if (b.kure) {
        ayar(k.GetSwingMotorSettings()); ayar(k.GetTwistMotorSettings());
        k.SetSwingMotorState(acik); k.SetTwistMotorState(acik);
        this.tq.Set(q.x, q.y, q.z, q.w); k.SetTargetOrientationBS(this.tq);
      } else {
        ayar(k.GetMotorSettings()); k.SetMotorState(acik);
        const a = 2 * Math.atan2(q.x * b.eksen.x + q.y * b.eksen.y + q.z * b.eksen.z, q.w);
        k.SetTargetAngle(Math.min(Math.max(a, b.en[0] * der), b.en[1] * der));
      }
    }
  }
}
/** Ağırlık merkezi: parça merkezlerinin kütle ağırlıklı ortalaması. */
const _a = new Vector3();
export function agirlikMerkezi(poz, merkez, kisi, out) {
  out.set(0, 0, 0);
  for (const p of PARCALAR) out.addScaledVector(_a.copy(merkez[p]).applyQuaternion(poz[p].q).add(poz[p].p), kisi.parca[p]);
  return out.divideScalar(kisi.toplam);
}
