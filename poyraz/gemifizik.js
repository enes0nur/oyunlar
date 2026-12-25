// Geminin katı parçaları: kat planındaki kutular, merdiven basamakları ve ambardaki sandıklar.
import { K } from './dunya.js';
import { KATI, MERDIVEN, SANDIK_YER, SANDIK_BOY } from './gemi/plan.js';
export function gemiFizik(d, sandik = 0) {
  for (const { b } of KATI) d.kutu({ boy: [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map(x => Math.max(x, .03)), konum: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], surtunme: .7 });
  for (const m of MERDIVEN) { const n = 12, w = m.x1 - m.x0, dy = (m.y[1] - m.y[0]) / n, dz = (m.z[1] - m.z[0]) / n; for (let i = 0; i < n; i++) d.kutu({ boy: [w, .26, Math.abs(dz)], konum: [(m.x0 + m.x1) / 2, m.y[0] + dy * (i + 1) - .13, m.z[0] + dz * (i + .5)], surtunme: .8, katman: K.BASAMAK });
    const Y = m.y[1] - m.y[0], Z = m.z[1] - m.z[0], a = -Math.atan2(Y, Z), L = Math.hypot(Y, Z), c = Math.abs(Z) / L; d.kutu({ boy: [w, .2, L], konum: [(m.x0 + m.x1) / 2, (m.y[0] + m.y[1]) / 2 - .1 / c, (m.z[0] + m.z[1]) / 2], donme: Z < 0 ? [Math.sin(Math.atan2(Y, -Z) / 2), 0, 0, Math.cos(Math.atan2(Y, -Z) / 2)] : [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], katman: K.RAMPA }); }
  // Trabzan: basamak boyunca tek parça eğik levha, karakter yaslanınca pürüzsüz kayar. En alt basamak açıktır.
  for (const m of MERDIVEN) { const n = 12, y0 = m.y[0] + (m.y[1] - m.y[0]) / n, z0 = m.z[0] + (m.z[1] - m.z[0]) / n, dy = m.y[1] - y0, dz = m.z[1] - z0, a = dz < 0 ? Math.atan2(dy, -dz) : -Math.atan2(dy, dz), L = Math.hypot(dy, dz); for (const x of [m.x0 - .03, m.x1 + .03]) d.kutu({ boy: [.06, 1, L], konum: [x, (y0 + m.y[1]) / 2 + .55, (z0 + m.z[1]) / 2], donme: [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], surtunme: .1 }); }
  let G = []; const yukle = n => { while (G.length > n) { const g = G.pop().govde.GetID(); d.bi.RemoveBody(g); d.bi.DestroyBody(g); } while (G.length < n) G.push(d.kutu({ boy: [SANDIK_BOY, SANDIK_BOY, SANDIK_BOY], konum: SANDIK_YER[G.length] })); }; yukle(sandik);
  return { yukle };
}
