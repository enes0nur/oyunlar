// Ortak yapı taşları: öğe kurma, simge, ekran yığını, klavyeyle gezinme.
import { simge } from './simge.js';
import { cal } from './ses.js';
export const $ = i => document.getElementById(i), bic = (x, n = 0) => x.toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n }), sikke = x => `${bic(Math.round(x))} sikke`, sik = (x, a, b) => Math.min(b, Math.max(a, x)), buyuk = m => m[0].toLocaleUpperCase('tr') + m.slice(1);
/** el('div', { class, onclick }, ...çocuklar): metin her zaman metin olarak eklenir */
export const el = (ad, oz = {}, ...ic) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(oz)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); e.append(...ic.flat(3).filter(q => q != null && q !== false)); return e; };
/** Simge yalnızca simge.js içindeki sabit çizimlerden gelir */
export const sm = (n, boy = 28) => { const e = el('span', { class: 'sm', style: `--b:${boy}px` }); e.innerHTML = simge(n); return e; };
export const dugme = (ad, f, tur = '', oz = {}) => el('button', { type: 'button', class: `poyraz-btn ${tur && `poyraz-btn--${tur}`}`, onclick: f, ...oz }, ad);
export const rozet = (tus, tur = '') => el('kbd', { class: `poyraz-key-badge ${tur && `poyraz-key-badge--${tur}`}` }, tus);
/** ipuclari([['E', 'Seç', 'confirm'], ...]): sağ alttaki tuş rozetleri; dokunmatik ekranda gizlidir */
export const ipuclari = l => el('div', { class: 'ek-tus' }, l.map(([t, a, tur]) => el('span', { class: 'poyraz-key-hint' }, rozet(t, tur), a)));
export const carpi = f => el('button', { type: 'button', class: 'poyraz-close-btn', 'aria-label': 'Kapat', onclick: f });
export const pencere = (baslik, f, ...ic) => el('section', { class: 'poyraz-window', role: 'dialog', 'aria-label': baslik ?? 'Pencere' }, baslik && el('header', { class: 'poyraz-window__header' }, el('h2', { class: 'poyraz-window__title' }, baslik)), f && carpi(f), ...ic);
export const goz = ({ s, n, ad, secili, bos, kilit, tur = '', tikla, yazi, boy = 40, etiket }) => el('button', { type: 'button', class: `poyraz-slot ${tur && `poyraz-slot--${tur}`} ${secili ? 'is-selected' : ''} ${bos ? 'is-empty' : ''} ${kilit ? 'is-locked' : ''}`, 'aria-label': ad, title: ad, 'aria-pressed': secili == null ? null : String(!!secili), disabled: kilit, onclick: tikla }, etiket && el('span', { class: 'poyraz-slot__key' }, etiket), s && sm(s, boy), n != null && el('span', { class: 'poyraz-slot__count' }, String(n)), yazi && el('span', { class: 'poyraz-slot__label' }, yazi));
export const cubuk = (tur, deger, yazi, ince = false) => el('div', { class: `poyraz-bar poyraz-bar--${tur} ${ince ? 'poyraz-bar--thin' : ''}`, style: `--bar-value:${sik(deger, 0, 1) * 100}%` }, el('div', { class: 'poyraz-bar__fill' }), yazi && el('span', { class: 'poyraz-bar__text' }, yazi));
export const sekmeler = (l, secili, f, sinif = '') => el('div', { class: `poyraz-tab-bar ${sinif}`, role: 'tablist' }, l.map(([k, ad, kilit]) => el('button', { type: 'button', role: 'tab', 'data-k': 'sek-' + k, class: `poyraz-tab ${k === secili ? 'is-active' : ''} ${kilit ? 'is-locked' : ''}`, 'aria-selected': String(k === secili), disabled: kilit, onclick: () => { cal('sekme'); f(k); } }, ad)));
export const bosluk = m => el('div', { class: 'poyraz-inner-frame__well is-empty' }, m);

// ---- Ekran yığını. En üstteki ekran tuşları alır; durdur: oyun bekler, ortu: arkası bulanıklaşır.
const kok = $('arayuz'), yigin = []; let degisti = () => {};
export const ekran = { get acik() { return yigin.length > 0; }, get durdur() { return yigin.some(y => y.durdur); }, get ust() { return yigin.at(-1); }, dinle(f) { degisti = f; }, hepsiniKapat() { while (yigin.length) kapat(yigin.at(-1), true); }, var: ad => yigin.find(y => y.ad === ad) };
/** ac({ ad, sinif, ortu, durdur, kapanir, kapaninca, tus }, ciz): ciz() öğeleri verir. Dönen ekranın yenile() ve kapat() işlevleri vardır. */
export function ac({ ad = '', sinif = '', ortu = true, durdur = true, kapanir = true, kapaninca, tus }, ciz) {
  const e = el('div', { class: `poyraz-ui ek ${ortu ? 'poyraz-backdrop' : ''} ${sinif}` }), y = { ad, e, durdur, kapanir, kapaninca, tus, once: document.activeElement };
  y.yenile = () => { const o = document.activeElement, k = o && e.contains(o) ? o.dataset.k : null, kay = [...e.querySelectorAll('[data-kay]')].map(q => [q.dataset.kay, q.scrollTop]); e.replaceChildren(...[ciz(y)].flat().filter(Boolean)); for (const [a, b] of kay) { const q = e.querySelector(`[data-kay="${a}"]`); if (q) q.scrollTop = b; } if (k) e.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); };
  y.kapat = () => kapat(y); y.yenile(); kok.append(e); yigin.push(y); (e.querySelector('[data-ilk]') ?? null)?.focus({ preventScroll: true }); degisti(); return y;
}
function kapat(y, zorla) { const i = yigin.indexOf(y); if (i < 0) return; yigin.splice(i, 1); y.e.remove(); y.kapaninca?.(zorla); if (!yigin.length) document.activeElement?.blur?.(); else y.once?.isConnected && y.once.focus?.({ preventScroll: true }); degisti(); }
/** Yön tuşlarıyla o yöndeki en yakın düğmeye geçer */
function gez(e, dx, dy) {
  const l = [...e.querySelectorAll('button:not(:disabled),input,select')].filter(b => b.offsetParent), o = document.activeElement; if (!l.length) return; if (!e.contains(o)) return l[0].focus();
  const m = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(o); let en = null, p = 1e9; for (const b of l) { if (b === o) continue; const [a, c] = m(b), u = (a - x) * dx + (c - y) * dy, v = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); if (u > 4 && u + v * 2.2 < p) { p = u + v * 2.2; en = b; } } en?.focus();
}
const YON = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
/** Ekran açıkken basılan tuş */
export function ekranTus(e) {
  const y = yigin.at(-1); if (!y || e.ctrlKey || e.metaKey || e.altKey) return; const o = document.activeElement, yazi = o?.matches?.('input[type=text]');
  if (e.code === 'Escape') { e.preventDefault(); if (y.kapanir && !e.repeat) y.kapat(); return; } if (yazi) return; if (y.tus?.(e)) { e.preventDefault(); return; }
  if (YON[e.code]) { if (o?.type === 'range' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return; e.preventDefault(); gez(y.e, ...YON[e.code]); } else if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); (y.e.contains(o) && o !== y.e ? o : y.e.querySelector('[data-ilk]'))?.click?.(); }
}
kok.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.matches('[role=tab]')) cal('tik'); }, true);

/** Küçük onay kartı */
export const onay = (baslik, metin, evet, f, tur = '') => { const y = ac({ ad: 'onay', durdur: true }, () => el('div', { class: 'poyraz-confirm-box', role: 'alertdialog', 'aria-label': baslik }, el('div', { class: 'poyraz-confirm-box__bar' }, baslik), el('div', { class: 'poyraz-confirm-box__content' }, metin), el('div', { class: 'poyraz-confirm-box__actions' }, dugme(evet, () => { y.kapat(); f(); }, tur, { 'data-ilk': true }), dugme('Vazgeç', () => y.kapat(), tur === 'coral' ? 'blue' : 'coral')))); return y; };
/** Miktar kutusu: birim(n) toplam para, enCok üst sınır */
export function miktar({ baslik = 'Miktar seç', s, ad, stok, enCok, birim, satir, f }) {
  let n = 1; const ayarla = v => { n = sik(v, 1, Math.max(1, enCok)); y.yenile(); };
  const y = ac({ ad: 'miktar', tus: e => { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { ayarla(n + (e.code === 'ArrowLeft' ? -1 : 1)); return true; } } }, () => el('div', { class: 'poyraz-confirm-box ek-miktar', role: 'dialog', 'aria-label': baslik }, el('div', { class: 'poyraz-confirm-box__bar' }, baslik),
    el('div', { class: 'ek-mk-ust' }, sm(s, 40), el('b', {}, ad, stok && el('small', {}, stok)), dugme('En çok', () => ayarla(enCok), 'blue', { 'data-k': 'max' })),
    el('div', { class: 'ek-mk-say' }, dugme('−', () => ayarla(n - 1), 'square', { disabled: n <= 1, 'aria-label': 'Azalt', 'data-k': 'eksi' }), el('output', {}, String(n)), dugme('+', () => ayarla(n + 1), 'square', { disabled: n >= enCok, 'aria-label': 'Artır', 'data-k': 'arti' })),
    el('div', { class: 'poyraz-pill poyraz-pill--price' }, satir(n, birim(n))), el('div', { class: 'poyraz-confirm-box__actions' }, dugme('Onayla', () => { y.kapat(); f(n); }, '', { 'data-ilk': true, 'data-k': 'ok' }), dugme('Vazgeç', () => y.kapat(), 'coral')))); return y;
}
