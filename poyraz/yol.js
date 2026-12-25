// Yol bulma: kat planından yürünebilir noktalar ağı, A* ve kısaltma. Çizimden bağımsızdır.
import { KATI, MERDIVEN, SANDIK_YER, SANDIK_BOY } from './gemi/plan.js';
const D = .2, R = .31, H = 1.95, ADIM = .32;
/** Merdiven trabzanları: en alt basamak dışında iki yan kapalı */
export const TRABZAN = MERDIVEN.flatMap(m => { const n = 12, dy = (m.y[1] - m.y[0]) / n, dz = (m.z[1] - m.z[0]) / n, o = []; for (const x of [m.x0 - .02, m.x1 + .02]) for (let i = 1; i < n; i++) { const y = m.y[0] + dy * (i + 1), z = m.z[0] + dz * (i + .5), h = Math.abs(dz) / 2 + .01; o.push([x - .02, y - .02, z - h, x + .02, y + 1.05, z + h]); } return o; });
const KOM = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function agKur(bas = [0, 0, -6.2]) {
  const b2 = SANDIK_BOY / 2, kati = [...KATI, ...SANDIK_YER.map(([x, y, z]) => ({ tur: 'esya', b: [x - b2, y - b2, z - b2, x + b2, y + b2, z + b2] }))];
  for (const q of TRABZAN) kati.push({ tur: 'esya', b: q });
  const kova = new Map(); kati.forEach(q => { for (let i = Math.floor(q.b[0] - 1); i <= q.b[3] + 1; i++) for (let j = Math.floor(q.b[2] - 1); j <= q.b[5] + 1; j++) { const k = i * 1000 + j; kova.get(k)?.push(q) ?? kova.set(k, [q]); } });
  const yakin = (x, z) => kova.get(Math.floor(x) * 1000 + Math.floor(z)) ?? [];
  const mer = (x, z) => MERDIVEN.some(m => x > m.x0 - .02 && x < m.x1 + .02 && z > Math.min(...m.z) - .5 && z < Math.max(...m.z) + .5);
  const zemin = (x, z, y) => { let e = null; const dene = h => { if (h <= y + ADIM && h >= y - .45 && (e === null || h > e)) e = h; };
    for (const q of yakin(x, z)) if (q.b[0] <= x && x <= q.b[3] && q.b[2] <= z && z <= q.b[5] && (q.tur === 'zemin' || q.tur === 'gizli')) dene(q.b[4]);
    for (const m of MERDIVEN) { const t = (z - m.z[0]) / (m.z[1] - m.z[0]); if (x >= m.x0 && x <= m.x1 && t >= -.02 && t <= 1.02) dene(m.y[0] + (m.y[1] - m.y[0]) * Math.min(1, Math.max(0, t))); } return e; };
  /** Merdivenin üstündeyse o merdiven; yandan inilip çıkılmaz (korkuluk var), altı da baş yüksekliği vermez */
  const hy = (m, z) => m.y[0] + (m.y[1] - m.y[0]) * Math.min(1, Math.max(0, (z - m.z[0]) / (m.z[1] - m.z[0]))), icinde = (m, z, e = 0) => z > Math.min(...m.z) - e && z < Math.max(...m.z) + e;
  const ustunde = (x, z, y) => MERDIVEN.find(m => x >= m.x0 && x <= m.x1 && icinde(m, z) && Math.abs(hy(m, z) - y) < .06) ?? null;
  const gecer = (x, z, y, X, Z, Y) => { const a = ustunde(x, z, y), b = ustunde(X, Z, Y); if (a === b) return true; const m = a ?? b, zz = a ? Z : z, xx = a ? X : x; return xx >= m.x0 && xx <= m.x1 && !icinde(m, zz); };
  const altinda = (x, z, y) => MERDIVEN.some(m => x > m.x0 - R && x < m.x1 + R && icinde(m, z, .2) && hy(m, z) > y + .1 && hy(m, z) - .5 < y + H && !(x >= m.x0 && x <= m.x1 && ustunde(x, z, y)) );
  const dolu = (x, z, y, r = R) => { if (altinda(x, z, y)) return true; const ust = y + (mer(x, z) ? .5 : ADIM); return yakin(x, z).some(({ b }) => { if (b[4] <= ust || b[1] >= y + H) return false; const dx = Math.max(b[0] - x, 0, x - b[3]), dz = Math.max(b[2] - z, 0, z - b[5]); return dx * dx + dz * dz < r * r; }); };
  const an = (i, j, y) => `${i},${j},${Math.round(y / .5)}`, dug = new Map(), ekle = (i, j, y) => { const k = an(i, j, y); let n = dug.get(k); if (!n) { n = { i, j, x: i * D, y, z: j * D, kom: [], pay: dolu(i * D, j * D, y, .42) ? 1.7 : 1 }; dug.set(k, n); kuy.push(n); } return n; }, kuy = [];
  ekle(Math.round(bas[0] / D), Math.round(bas[2] / D), bas[1]);
  while (kuy.length) { const n = kuy.pop(); for (const [a, b] of KOM) { const x = (n.i + a) * D, z = (n.j + b) * D, h = zemin(x, z, n.y); if (h === null || dolu(x, z, h) || !gecer(n.x, n.z, n.y, x, z, h)) continue; if (a && b && (dolu(n.x + a * D, n.z, n.y) || dolu(n.x, n.z + b * D, n.y))) continue; n.kom.push([ekle(n.i + a, n.j + b, h), a && b ? D * 1.414 : D]); } }
  const hepsi = [...dug.values()], enYakin = (x, y, z) => { let e = null, m = 1e9; for (const n of hepsi) { const u = (n.x - x) ** 2 + (n.z - z) ** 2 + 6 * (n.y - y) ** 2; if (u < m) { m = u; e = n; } } return e; };
  /** İki nokta arası düz yürünebilir mi */
  const duz = (a, b) => { const u = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(u / .1)); let y = a.y, px = a.x, pz = a.z; for (let i = 1; i <= k; i++) { const x = a.x + (b.x - a.x) * i / k, z = a.z + (b.z - a.z) * i / k, h = zemin(x, z, y); if (h === null || Math.abs(h - y) > .2 || dolu(x, z, h, .34) || !gecer(px, pz, y, x, z, h)) return false; y = h; px = x; pz = z; } return Math.abs(y - b.y) < .3; };
  return { dugum: hepsi, enYakin, zemin, dolu,
    bul(a, b) { // [{x,y,z}] ya da null
      const s = enYakin(a.x, a.y, a.z), t = enYakin(b.x, b.y, b.z), G = new Map([[s, 0]]), gel = new Map(), yig = [[0, s]], bitti = new Set(), h = n => Math.hypot(n.x - t.x, n.z - t.z) + 1.4 * Math.abs(n.y - t.y);
      const it = q => { yig.push(q); let i = yig.length - 1; while (i) { const p = (i - 1) >> 1; if (yig[p][0] <= yig[i][0]) break; [yig[p], yig[i]] = [yig[i], yig[p]]; i = p; } }, cek = () => { const e = yig[0], l = yig.pop(); if (yig.length) { yig[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= yig.length) break; if (c + 1 < yig.length && yig[c + 1][0] < yig[c][0]) c++; if (yig[i][0] <= yig[c][0]) break; [yig[i], yig[c]] = [yig[c], yig[i]]; i = c; } } return e[1]; };
      while (yig.length) { const n = cek(); if (n === t) break; if (bitti.has(n)) continue; bitti.add(n); const g = G.get(n); for (const [m, u] of n.kom) { const y = g + u * m.pay; if (y < (G.get(m) ?? 1e9)) { G.set(m, y); gel.set(m, n); it([y + h(m), m]); } } }
      if (s !== t && !gel.has(t)) return null; const y = [t]; while (y[0] !== s) y.unshift(gel.get(y[0]));
      const o = [y[0]]; let i = 0; while (i < y.length - 1) { let j = i + 1; for (let k = Math.min(y.length - 1, i + 60); k > i + 1; k--) if (duz(y[i], y[k])) { j = k; break; } o.push(y[j]); i = j; } return o.map(n => ({ x: n.x, y: n.y, z: n.z })); } };
}
