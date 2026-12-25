// Oynarken görünen ekran: tuş notu, telgraf, alt şerit, göstergeler, yuvarlak harita, görev yazısı, bildirimler, sahne içi etiketler.
import { $, el, sm, rozet, bic, sik, cubuk, sikke } from './oge.js';
import { ESYA, SARF, GOREV } from './icerik.js';
import { gerek, saatYazi, tarih } from './ilerleme.js';
import { TUR } from '../gemi/savas.js';
import { KADEME, KOMUR_DOLU } from '../gemi/ucus.js';
import { enYakin } from '../gemi/yer.js';
import { kucukHarita } from './harita.js';
import { ayar } from './kayit.js';
export const SERIT = [{ ad: 'Top', s: 'top' }, { ad: 'Kazanı zorla', s: 'kazan' }, { ad: 'Sandık at', s: 'sandik' }, { ad: 'Safra at', s: 'safra' }, ...SARF.map(k => ({ ad: ESYA[k].ad, s: k, esya: k }))];
/** Balonun gücü: kaçan gaza göre 0..1. 3000 kg kayıpta gemi artık yükselemez. */
export const balon = g => sik(1 - g.gazKayip / 3000, 0, 1);
/** O: ana.js'in verdiği oyun nesnesi */
export function hudKur(O) {
  const { g, sv } = O, kap = $('hud'), dokun = O.dokun; let sayfa = 0, duyuruT = null;
  const tb = [...KADEME.keys()].reverse().map(i => { const b = el('button', { type: 'button', onclick: () => { O.kademe(i); b.blur(); } }, KADEME[i].ad); return [i, b]; });
  const goz = SERIT.map((s, i) => { const b = el('button', { type: 'button', class: 'poyraz-slot poyraz-slot--hotbar', title: s.ad, 'aria-label': s.ad, onclick: () => { O.serit(i); b.blur(); } }, el('span', { class: 'poyraz-slot__key' }, String(i + 1)), sm(s.s, 38), s.esya && el('span', { class: 'poyraz-slot__count' })); return b; });
  const cB = cubuk('balloon', 1, ' '), cK = cubuk('coal', 1, ' '), cS = cubuk('steam', 1, ' '), koy = (c, v, m, kotu) => { c.style.setProperty('--bar-value', `${sik(v, 0, 1) * 100}%`); c.lastChild.textContent = m; c.classList.toggle('is-critical', kotu); };
  const el1 = (id, sinif = '', ...ic) => el('div', { id, class: sinif }, ...ic);
  kap.append(
    el('section', { id: 'hNot' }, el('b', { id: 'kimsin' }), el('span', { id: 'durum' }), el('div', { id: 'hTuslar' })),
    el('div', { id: 'hUst' }, el('p', { id: 'haber', role: 'status' }), el('div', { id: 'hDuyuru', class: 'poyraz-toast poyraz-toast--banner', hidden: true })),
    el('nav', { id: 'hDug' }, el('button', { id: 'menuD', type: 'button', 'aria-label': 'Oyun menüsü', onclick: e => { O.menu(); e.currentTarget.blur(); } }, sm('canta', 30)), el('button', { id: 'duraD', type: 'button', 'aria-label': 'Duraklat', onclick: e => { O.duraklat(); e.currentTarget.blur(); } }, el('i'))),
    el('section', { id: 'hGorev' }), el('section', { id: 'makine', 'aria-label': 'Makine telgrafı' }, el('div', { id: 'telgraf' }, tb.map(q => q[1]))), el1('hBildir'),
    el('section', { id: 'hAlt' }, el('div', { id: 'hSerit' }, goz, el('button', { type: 'button', id: 'hCevir', 'aria-label': 'Şeridin öbür yarısı', onclick: e => { sayfa = 1 - sayfa; $('hSerit').classList.toggle('iki', sayfa); e.currentTarget.blur(); } }, '⇄')), el('div', { id: 'hDurum' }, el('b', { id: 'hSv' }), cB, cK, cS, el('i', { id: 'hXp' }))),
    el('section', { id: 'hSag' }, el('div', { id: 'hHap' }, el('span', { id: 'ucus', class: 'poyraz-pill poyraz-pill--hud' }), el('span', { id: 'gHiz', class: 'poyraz-pill poyraz-pill--hud' }), el('span', { id: 'gSaat', class: 'poyraz-pill poyraz-pill--hud' }), el('span', { id: 'gKas', class: 'poyraz-pill poyraz-pill--hud' })), el('div', { id: 'hMini' }, el('canvas', { id: 'haritaC', 'aria-label': 'Harita' }), el('i', {}, 'K'))),
  );
  // ---- Duyuru, bildirim, sahne etiketleri
  const duyuru = (m, sn = 3) => { const d = $('hDuyuru'); d.textContent = m; d.hidden = false; d.classList.remove('gir'); void d.offsetWidth; d.classList.add('gir'); clearTimeout(duyuruT); duyuruT = setTimeout(() => { d.hidden = true; }, sn * 1000); };
  const bildir = (m, s, tur = '') => { const b = $('hBildir'), t = el('div', { class: `poyraz-toast is-entering ${tur && `poyraz-toast--${tur}`}`, role: 'status' }, s && sm(s, 24), m); b.append(t); while (b.children.length > 3) b.firstChild.remove(); requestAnimationFrame(() => t.classList.remove('is-entering')); setTimeout(() => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 260); }, 4200); };
  const kaydediliyor = () => { $('hKayit')?.remove(); const t = el('div', { id: 'hKayit', class: 'poyraz-toast poyraz-toast--saving', role: 'status' }, el('span', { class: 'poyraz-spinner' }), 'Kaydediliyor'); kap.append(t); setTimeout(() => t.remove(), 1300); };
  const im = $('imler'), ip = [0, 1].map(() => { const e = el('div', { class: 'ek-ip', hidden: true }); im.append(e); return e; }), dusman = new Map(), sayi = []; const z = () => O.olcek();
  const yerles = (e, x, y, ek = '') => { e.style.transform = `translate(${x / z()}px,${y / z()}px) ${ek}`; };
  /** Vuruş sayısı: p dünya konumu */
  const vurus = (p, m, iyi) => { const e = el('div', { class: `ek-vurus ${iyi ? 'iyi' : ''}` }, m); im.append(e); sayi.push({ e, p, t: 0 }); };
  function dusmanlar() {
    const gor = new Set(); if (sv.durum !== 'yok') for (const k of sv.etkin) {
      gor.add(k.id); let e = dusman.get(k.id); if (!e) { e = el('div', { class: 'ek-dus' }, el('b', {}, sm('kurukafa', 20), el('span')), cubuk('balloon', 1, null, true)); dusman.set(k.id, e); im.append(e); }
      let [x, y, on] = O.izdusum([k.p[0], k.p[1] + 9, k.p[2]]); const W = innerWidth, H = innerHeight; if (!on) { x = W - x; y = H; } const dis = !on || x < 60 || x > W - 60 || y < 60 || y > H - 60, u = Math.hypot(k.p[0] - g.x, k.p[1] - g.y, k.p[2] - g.z);
      e.firstChild.lastChild.textContent = `${dis && x < W / 2 ? '◀ ' : ''}${TUR[k.tur].ad} ${bic(Math.round(u / 10) * 10)} m${dis && x >= W / 2 ? ' ▶' : ''}`; e.lastChild.style.setProperty('--bar-value', `${k.can / TUR[k.tur].can * 100}%`); yerles(e, sik(x, 90, W - 90), sik(y, 110, H - 170), 'translate(-50%,-100%)'); }
    for (const [id, e] of dusman) if (!gor.has(id)) { e.remove(); dusman.delete(id); }
  }
  /** Her karede: sahneye bağlı etiketler */
  function kare(dt) {
    dusmanlar(); for (const s of [...sayi]) { s.t += dt; const [x, y, on] = O.izdusum(s.p); s.e.hidden = !on; yerles(s.e, x, y - s.t * 46, 'translate(-50%,-50%)'); s.e.style.opacity = String(sik(2.4 - s.t * 2, 0, 1)); if (s.t > 1.2) { s.e.remove(); sayi.splice(sayi.indexOf(s), 1); } }
    const l = O.etiketler(); ip.forEach((e, i) => { const q = l[i]; e.hidden = true; if (!q || dokun) return; const [x, y, on] = O.izdusum(q.p); if (!on || x < 0 || x > innerWidth || y < 0 || y > innerHeight) return; e.hidden = false; const m = q.tus + q.ad; if (e.dataset.m !== m) { e.dataset.m = m; e.replaceChildren(el('span', { class: 'poyraz-key-hint' }, rozet(q.tus, q.tus === 'E' ? 'confirm' : ''), q.ad)); } yerles(e, sik(x, 90, innerWidth - 90), sik(y, 60, innerHeight - 170 * z())); });
  }
  // ---- Saniyede sekiz kez yenilenen yazılar
  const NOT = { yuru: [['WASD', 'Koş'], ['Shift', 'Hızlı koş'], ['Tab', 'Menü'], ['M', 'Harita'], ['O', 'Fotoğraf']], dumen: [['W S', 'Telgraf'], ['A D', 'Dümen'], ['Boşluk', 'Yüksel'], ['Shift', 'Alçal'], ['C', 'Dışarıdan bak']], top: [['Fare', 'Nişan al'], ['Boşluk', 'Ateş'], ['1', 'Topu bırak']] }; let notAd = '', gorevImza = '';
  function gorevler() {
    const I = O.il, q = GOREV.find(a => a.id === I.k.izle && !I.k.bitti[a.id]), l = []; if (q) l.push([q.ad, q.adim.map(a => { const n = Math.min(a.n, I.k.say[a.say] ?? 0); return [`${a.ad}${a.n > 1 ? ` (${n}/${a.n})` : ''}`, n >= a.n]; })]);
    const is = O.eko().isler, S = I.k.siparis; if (is.length || S.length) l.push(['Yüküm', [...is.slice(0, 3).map(i => [`${i.hedef}: ${i.adet} ${i.tur === 'yuk' ? 'sandık' : 'yolcu'}`, false]), ...S.slice(0, 2).map(s => [`${s.kim}: ${s.n} sandık ${O.malAd(s.mal)}`, O.eko().ambar[s.mal] >= s.n])]]);
    const m = JSON.stringify(l); if (m === gorevImza) return; gorevImza = m; $('hGorev').replaceChildren(...l.map(([b, a]) => el('div', {}, el('h3', {}, b), el('ul', {}, a.map(([t, ok]) => el('li', { class: ok ? 'ok' : '' }, t))))));
  }
  function guncelle() {
    const I = O.il, uc = O.ucuyor(), S = sv.durum !== 'yok' || g.basinc < 99 && uc, u = Math.hypot(O.hedefL().poz.x - g.x, O.hedefL().poz.z - g.z), D = O.gorevde() === O.IST.dumen;
    koy(cB, balon(g), `Balon %${bic(balon(g) * 100)}${g.delik ? `, ${g.delik} delik` : ''}`, balon(g) < .5 || g.delik > 2); koy(cK, g.komur / KOMUR_DOLU, `Kömür ${bic(g.komur)}/${KOMUR_DOLU}`, g.komur < 50); koy(cS, g.basinc / 100, `Buhar %${bic(g.basinc)}${g.isi > 5 ? ` · ısı %${bic(g.isi)}` : ''}`, g.basinc < 25 || g.isi > 75 || g.kazanBozuk); cS.hidden = !S;
    $('hSv').textContent = `Sv. ${I.k.sv}`; $('hXp').style.width = `${I.k.xp / gerek(I.k.sv) * 100}%`;
    SERIT.forEach((s, i) => { const b = goz[i], n = s.esya ? I.var(s.esya) : null, acik = O.seritAcik(i); if (s.esya) b.lastChild.textContent = String(n); b.classList.toggle('is-empty', n === 0); b.classList.toggle('kapali', !acik); b.classList.toggle('is-selected', i === 0 && O.topta() || i === 1 && g.zorla); });
    tb.forEach(([i, b]) => b.setAttribute('aria-pressed', i === g.kademe && uc)); $('makine').hidden = !D;
    $('ucus').textContent = !uc ? `${g.liman.ad} limanı` : g.durum === 'cekiliyor' ? 'İskeleye çekiliyor' : `${O.hedefL().ad} ${bic(u / 1000, 1)} km`; $('gHiz').hidden = !uc; $('gHiz').textContent = `${bic(g.hiz * 3.6)} km/sa · ${bic(g.y)} m`; const t = tarih(I.k.gun); $('gSaat').textContent = `${saatYazi(I.k.saat)} · Gün ${t.gun}, ${t.mevsim}`; $('gKas').textContent = sikke(O.eko().kasa);
    kucukHarita($('haritaC'), { g, hedef: O.hedefL(), rota: O.rota(), korsan: sv.durum !== 'yok' ? sv.etkin : [], isaret: I.k.isaret });
    const n = O.topta() ? 'top' : D ? 'dumen' : 'yuru'; $('hTuslar').hidden = !ayar.tuslar; if (n !== notAd) { notAd = n; $('hTuslar').replaceChildren(...NOT[n].map(([a, b]) => el('span', { class: 'poyraz-key-hint' }, rozet(a), b))); } gorevler(); $('menuD').classList.toggle('yeni', I.okunmamis > 0 || I.k.puan > 0);
  }
  return { duyuru, bildir, kaydediliyor, vurus, kare, guncelle };
}
