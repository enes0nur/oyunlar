// Dört tayfa: ölçüler, kütle dağılımı ve görev. Sayılar model sayfalarından.
// Kütle oranları: de Leva (1996), kadın ve erkek ayrı.
const ERKEK = { pelvis: .1117, spine_01: .1633, spine_02: .1596, head: .0694, uarm: .0271, farm: .0162, hand: .0061, thigh: .1416, calf: .0433, foot: .0137 };
const KADIN = { pelvis: .1247, spine_01: .1465, spine_02: .1545, head: .0668, uarm: .0255, farm: .0138, hand: .0056, thigh: .1478, calf: .0481, foot: .0129 };
// ek: ekipman kütlesi (kg) · taban: çizme tabanının ön-arka ucu (m) · hiz: hareket hızı çarpanı · yuru: yavaş yürüyüş (m/s)
export const KISI = {
  sera:     { ad: 'Sera Altan', gorev: 'dumen', oran: KADIN, kg: 58, boy: 1.65, taban: [-.014, .235], hiz: 1.03, yuru: 1.52, ek: { pelvis: 2.9, spine_02: 2.9, head: .4 } },
  demirhan: { ad: 'Demirhan Koral', gorev: 'kazan', oran: ERKEK, kg: 94, boy: 1.86, taban: [-.049, .238], hiz: .92, yuru: 1.25, ek: { pelvis: 4.6, spine_01: 1.4, spine_02: 7.8, head: .6 },
    sirt: { c: [0, .1, -.2], h: [.14, .24, .065] } }, // sırtındaki tüpler de yere değer
  talia:    { ad: 'Talia Meriç', gorev: 'halat', oran: KADIN, kg: 68, boy: 1.76, taban: [-.014, .248], hiz: 1, yuru: 1.5, ek: { pelvis: 5.4, spine_02: 3 } },
  orhan:    { ad: 'Orhan Vural', gorev: 'sinyal', oran: ERKEK, kg: 66, boy: 1.73, taban: [-.038, .22], hiz: 1, yuru: 1.5, ek: { pelvis: 3.3, spine_02: 3, thigh_l: .6 } },
};
for (const k of Object.values(KISI)) {
  k.parca = {}; for (const [p, o] of Object.entries(k.oran)) for (const u of p in { pelvis: 1, spine_01: 1, spine_02: 1, head: 1 } ? [p] : [p + '_l', p + '_r']) k.parca[u] = o * k.kg + (k.ek[u] ?? 0);
  k.toplam = Object.values(k.parca).reduce((a, b) => a + b, 0);
  k.L = k.boy / 1.73; k.R = Math.sqrt(k.kg / k.boy / (66 / 1.73)); // boy ve kalınlık ölçeği (Orhan = 1)
}
