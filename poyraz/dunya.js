// Jolt fizik dünyası: katmanlar, kutular, ışın sorgusu. Birimler SI: metre, kilogram, saniye.
export const K = { SABIT: 0, ESYA: 1, KIN: 2, BEDEN: 3, TORBA: 4, KAPSUL: 5, BASAMAK: 6, RAMPA: 7, AYAK: 8 };
// Merdivende yürüyüş kapsülü düz rampayı, ayaklar ve düşen beden gerçek basamakları görür
const CARPISIR = [[0, 1], [0, 3], [0, 4], [1, 1], [1, 3], [1, 4], [2, 3], [2, 4], [3, 3], [3, 4], [5, 0], [5, 1], [5, 7], [6, 1], [6, 3], [8, 0], [8, 1], [8, 6]];
export const YERCEKIMI = 9.81;

export function dunyaKur(J) {
  const N = 9;
  const cift = new J.ObjectLayerPairFilterTable(N);
  for (const [a, b] of CARPISIR) cift.EnableCollision(a, b);
  const bpSabit = new J.BroadPhaseLayer(0), bpHareketli = new J.BroadPhaseLayer(1);
  const bp = new J.BroadPhaseLayerInterfaceTable(N, 2);
  for (let i = 0; i < N; i++) bp.MapObjectToBroadPhaseLayer(i, i === K.SABIT || i === K.BASAMAK || i === K.RAMPA ? bpSabit : bpHareketli);
  const ayar = new J.JoltSettings();
  ayar.mObjectLayerPairFilter = cift;
  ayar.mBroadPhaseLayerInterface = bp;
  ayar.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 2, cift, N);
  const jolt = new J.JoltInterface(ayar);
  J.destroy(ayar);
  const sistem = jolt.GetPhysicsSystem(), bi = sistem.GetBodyInterface();
  const g = new J.Vec3(0, -YERCEKIMI, 0);
  sistem.SetGravity(g);
  const ps = sistem.GetPhysicsSettings(); ps.mNumVelocitySteps = 24; ps.mNumPositionSteps = 6; sistem.SetPhysicsSettings(ps); // eklemler ayrılmasın

  const d = {
    J, jolt, sistem, bi, g, esyalar: [],
    v: (x, y, z) => new J.Vec3(x, y, z),
    /** Kütle verilmezse sabit kutu olur. konum kutunun merkezidir. */
    kutu({ boy, konum, donme = [0, 0, 0, 1], kutle = 0, surtunme = 0.6, katman, ad }) {
      const he = new J.Vec3(boy[0] / 2, boy[1] / 2, boy[2] / 2);
      const ss = new J.BoxShapeSettings(he, 0.01), sekil = ss.Create().Get();
      const p = new J.RVec3(...konum), q = new J.Quat(...donme);
      const a = new J.BodyCreationSettings(sekil, p, q, kutle ? J.EMotionType_Dynamic : J.EMotionType_Static, katman ?? (kutle ? K.ESYA : K.SABIT));
      a.mFriction = surtunme; a.mRestitution = 0.05;
      if (kutle) { a.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; a.mMassPropertiesOverride.mMass = kutle; }
      const b = bi.CreateBody(a);
      bi.AddBody(b.GetID(), J.EActivation_Activate);
      [he, ss, p, q, a].forEach(x => J.destroy(x));
      const k = { govde: b, boy, kutle, ad };
      if (kutle) d.esyalar.push(k);
      return k;
    },
    adim(dt) { jolt.Step(dt, dt > 1 / 90 ? 2 : 1); },
  };

  // Yer yüksekliği sorgusu (yalnızca zemin ve eşyalar)
  const isin = new J.RRayCast(), ayarI = new J.RayCastSettings(), top = new J.CastRayClosestHitCollisionCollector();
  const bf = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), K.KAPSUL);
  const of = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), K.KAPSUL);
  const bfA = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), K.AYAK), ofA = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), K.AYAK);
  const gf = new J.BodyFilter(), sf = new J.ShapeFilter();
  Object.assign(d, { bf, of, gf, sf });
  d.yer = (x, y, z, ust = 0.6, alt = 3) => {
    isin.mOrigin.Set(x, y + ust, z); isin.mDirection.Set(0, -(ust + alt), 0);
    top.Reset();
    sistem.GetNarrowPhaseQuery().CastRay(isin, ayarI, top, bfA, ofA, gf, sf);
    return top.HadHit() ? y + ust - (ust + alt) * top.mHit.mFraction : null;
  };
  /** Kapsülün gördüğü zemin (rampalar dahil) */
  d.kapsulYer = (x, y, z) => { isin.mOrigin.Set(x, y + .35, z); isin.mDirection.Set(0, -.8, 0); top.Reset(); sistem.GetNarrowPhaseQuery().CastRay(isin, ayarI, top, bf, of, gf, sf); return top.HadHit() ? y + .35 - .8 * top.mHit.mFraction : null; };
  /** Işının ilk çarptığı uzaklığın oranı (0..1); kamera engeli için */
  d.engel = (a, b) => { isin.mOrigin.Set(a.x, a.y, a.z); isin.mDirection.Set(b.x - a.x, b.y - a.y, b.z - a.z); top.Reset(); sistem.GetNarrowPhaseQuery().CastRay(isin, ayarI, top, bfA, ofA, gf, sf); return top.HadHit() ? top.mHit.mFraction : 1; };
  return d;
}
