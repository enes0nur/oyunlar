// İnsan hareket kayıtları: örnekleme ve karıştırma. Kaynak: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu).
import { Quaternion } from 'three';
export class Klipler {
  constructor(veri) {
    this.kemik = veri.kemik; this.k = {};
    for (const [ad, c] of Object.entries(veri.klip)) {
      const b = Uint8Array.from(atob(c.q), h => h.charCodeAt(0)), i = new Int16Array(b.buffer), q = Float32Array.from(i, x => x / 32767);
      this.k[ad] = { ...c, q, kok: Float32Array.from(c.kok) };
    }
  }
  poz() { return { q: this.kemik.map(() => new Quaternion()), kok: [0, 0, 0] }; }
  /** u: 0..1 döngü evresi ya da tek seferlik klipte oran */
  ornek(ad, u, o) {
    const c = this.k[ad], n = c.n, d = c.tur === 'dongu', x = d ? (u - Math.floor(u)) * n : Math.min(Math.max(u, 0), 1) * (n - 1), i = Math.min(Math.floor(x), n - 1), j = d ? (i + 1) % n : Math.min(i + 1, n - 1), f = x - i, B = this.kemik.length;
    for (let b = 0; b < B; b++) {
      const p = (i * B + b) * 4, r = (j * B + b) * 4, s = c.q[p] * c.q[r] + c.q[p + 1] * c.q[r + 1] + c.q[p + 2] * c.q[r + 2] + c.q[p + 3] * c.q[r + 3] < 0 ? -f : f, t = 1 - f;
      o.q[b].set(c.q[p] * t + c.q[r] * s, c.q[p + 1] * t + c.q[r + 1] * s, c.q[p + 2] * t + c.q[r + 2] * s, c.q[p + 3] * t + c.q[r + 3] * s).normalize();
    }
    for (let k = 0; k < 3; k++) o.kok[k] = c.kok[i * 3 + k] * (1 - f) + c.kok[j * 3 + k] * f;
    o.temas = [c.temas[i * 2], c.temas[i * 2 + 1]]; return o;
  }
  karistir(a, b, w) { // a <- a·(1-w) + b·w
    if (w <= 0) return a; for (let i = 0; i < a.q.length; i++) a.q[i].slerp(b.q[i], w); for (let k = 0; k < 3; k++) a.kok[k] += (b.kok[k] - a.kok[k]) * w; if (w > .5) a.temas = b.temas; return a;
  }
}
