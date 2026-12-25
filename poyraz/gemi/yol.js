// Rota bulma: gemi verilen irtifada kayalara girmeden limandan limana hangi yolu izler? Çizimden bağımsız.
import { yerY, LIMAN, TEHLIKE } from './yer.js';
const HC = 60, X0 = -2100, Z0 = -5600, NX = 180, NZ = 226, PAY = 40; // hücre m, köşe, boyut; kayadan düşey pay
export const SEYIR_IRTIFA = 1430;
let H = null;
/** Her hücre ve komşularındaki en yüksek yer */
function yukseklik() {
  if (H) return H; const h = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) h[j * NX + i] = yerY(X0 + i * HC, Z0 + j * HC);
  H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let m = 0; for (let b = Math.max(0, j - 1); b <= Math.min(NZ - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(NX - 1, i + 1); a++) m = Math.max(m, h[b * NX + a]); H[j * NX + i] = m; }
  for (const l of LIMAN) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (Math.hypot(X0 + i * HC - l.x, Z0 + j * HC - l.z) < 215) H[j * NX + i] = Math.max(H[j * NX + i], l.y + 100); // kuleler
  return H;
}
const hucre = (x, z) => [Math.min(NX - 1, Math.max(0, Math.round((x - X0) / HC))), Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / HC)))];
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** (x, z)'den (hx, hz)'ye y irtifasında yol: nokta listesi ya da null */
export function yolBul(x, z, hx, hz, y, gecit = false) {
  const h = yukseklik(), acik = k => h[k] < y - PAY && (gecit || !TEHLIKE.some(t => Math.abs(X0 + (k % NX) * HC - t.x) < t.w && Math.abs(Z0 + Math.floor(k / NX) * HC - t.z) < t.h));
  const [si, sj] = hucre(x, z), [ei, ej] = hucre(hx, hz), S = sj * NX + si, E = ej * NX + ei, yakin = k => { const i = k % NX, j = (k - i) / NX; return Math.hypot(i - si, j - sj) < 5 || Math.hypot(i - ei, j - ej) < 3; };
  const g = new Float32Array(NX * NZ).fill(1e9), on = new Int32Array(NX * NZ).fill(-1), q = [[0, S]]; g[S] = 0;
  const it = e => { let i = q.push(e) - 1; while (i && q[(i - 1) >> 1][0] > q[i][0]) { const p = (i - 1) >> 1; [q[p], q[i]] = [q[i], q[p]]; i = p; } }, cek = () => { const t = q[0], s = q.pop(); if (q.length) { q[0] = s; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= q.length) break; if (a + 1 < q.length && q[a + 1][0] < q[a][0]) a++; if (q[a][0] >= q[i][0]) break; [q[a], q[i]] = [q[i], q[a]]; i = a; } } return t; };
  while (q.length) { const [, k] = cek(); if (k === E) break; const i = k % NX, j = (k - i) / NX; for (const [a, b] of D8) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const n = v * NX + u; if (!acik(n) && !yakin(n)) continue; const c = g[k] + Math.hypot(a, b); if (c < g[n] - 1e-4) { g[n] = c; on[n] = k; it([c + Math.hypot(u - ei, v - ej), n]); } } }
  if (on[E] < 0 && E !== S) return null; const p = []; for (let k = E; k >= 0; k = on[k]) p.push([X0 + (k % NX) * HC, Z0 + Math.floor(k / NX) * HC]); p.reverse(); p[0] = [x, z]; p[p.length - 1] = [hx, hz];
  const gorur = (a, b) => { const u = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(u / 30); for (let i = 1; i < n; i++) { const [ci, cj] = hucre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), k = cj * NX + ci; if (!acik(k) && !yakin(k)) return false; } return true; };
  const r = [p[0]]; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !gorur(p[i], p[j])) j--; r.push(p[j]); i = j; } return r;
}
const boy = p => p.reduce((t, a, i) => i ? t + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0, 0);
/** Tavanın izin verdiği irtifalar arasından en çabuk rota: { yol, y, km } ya da null */
export function rotaSec(x, z, liman, tavan, gecit = false, simdi = 1346) {
  let en = null; for (const y of [SEYIR_IRTIFA, 1650, 1900, 2150, 2400, 2700, 3000]) { if (y > tavan - 25 && y > SEYIR_IRTIFA) break; const Y = Math.min(y, tavan - 15), yol = yolBul(x, z, liman.poz.x + liman.poz.disa[0] * 40, liman.poz.z, Y, gecit); if (!yol) continue; const m = boy(yol), sn = m / 22 + Math.max(0, Y - simdi) * .06; if (!en || sn < en.sn - 5) en = { yol, y: Y, km: m / 1000, sn }; } return en;
}
