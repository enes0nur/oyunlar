// Zeplin oyunu: karakter seçimi, gemide yürüyüş, tayfanın işleri, dümenden uçuş.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dunyaKur } from './dunya.js';
import { Karakter, KEMIK } from './karakter.js';
import { KISI } from './kisi.js';
import { boya, hatMalzemesi } from './sahne.js';
import { istasyonlar } from './istasyon.js';
import { gemiFizik } from './gemifizik.js';
import { agKur } from './yol.js';
import { Tayfa } from './tayfa.js';
import { sahneKur } from './gemi/manzara.js';
import { gemiKur } from './gemi/gemi.js';
import { KAT } from './gemi/plan.js';
import { Zeplin, KADEME, aciFark } from './gemi/ucus.js';
import { LIMAN, BULUT, SINIR, yerY, ruzgar, enYakin } from './gemi/yer.js';
import { Pilot, koru } from './gemi/pilot.js';
import { Ekonomi } from './gemi/ekonomi.js';
import { Savas, YZ } from './gemi/savas.js';
import { savasCiz } from './gemi/savasciz.js';
import { savasPano } from './gemi/savaspano.js';
import { MAL } from './gemi/ekonomi.js';
import { el, ekran, ekranTus } from './arayuz/oge.js';
import { hudKur, SERIT } from './arayuz/hud.js';
import { limanKur } from './arayuz/liman.js';
import { menuKur } from './arayuz/menu.js';
import { baslikKur } from './arayuz/baslik.js';
import { diyalogKur } from './arayuz/diyalog.js';
import { Ilerleme } from './arayuz/ilerleme.js';
import { ESYA, TAYFA } from './arayuz/icerik.js';
import { GOREVLI, yuz } from './arayuz/simge.js';
import { ayar, yuvaSec, kaydet, gunYaz, kayitOku, fotoOku, fotoYaz } from './arayuz/kayit.js';
import { cal, ortamSes } from './arayuz/ses.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), sik = THREE.MathUtils.clamp, PI = Math.PI;
const bic = (x, n = 0) => x.toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n }), kisaAd = ad => KISI[ad].ad.split(' ')[0];
// WebAssembly engelliyse fizik motorunun düz JavaScript sürümü yüklenir
let wasm = true; try { new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); } catch { wasm = false; }
const { default: initJolt } = await import(wasm ? 'jolt-physics' : 'jolt-physics/asm');
// Dosyalar gzip + base64: .glb sunulmayan yerlerde de açılsın ve az yer tutsun
const AD = Object.keys(KISI); let gelen = 0;
const paket = async yol => { const c = await fetch(yol); if (!c.ok) throw Error('Karakter dosyası yüklenemedi (' + c.status + ')'); const { gz } = await c.json(), b = Uint8Array.from(atob(gz), h => h.charCodeAt(0)); $('yukA').textContent = `Tayfa gemiye biniyor: ${Math.floor(++gelen / 2)}/4`; return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))); };
const yazi = Promise.race([Promise.all(['800 100px "Barlow Condensed"', '700 16px Rubik', '700 16px Nunito', '16px "Patrick Hand"'].map(f => document.fonts?.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
const [J, , ...gelenler] = await Promise.all([initJolt(), yazi, ...AD.map(async a => { const [m, h] = await Promise.all([paket(`./${a}.json`).then(r => r.arrayBuffer()), paket(`./hareket_${a}.json`).then(r => r.json())]); return { gltf: await new GLTFLoader().parseAsync(m, ''), hareket: h }; })]);

// ---- Dünya ve gemi. Karakter fiziği geminin yerel uzayında çalışır; gemi ona yalnızca ivmesini verir.
const S = sahneKur($('tuval')), G = gemiKur('POYRAZ'), g = new Zeplin(), kok = G.kok; S.s.add(kok, G.duman); for (const f of [...Object.values(G.ekip), G.cark]) f.removeFromParent(); // tayfa ve elle tutulan dümen burada ayrıca çizilir
const d = dunyaKur(J), yuk = gemiFizik(d, 0), ag = agKur(), IST = istasyonlar(kok, d), TUT = Object.fromEntries(Object.values(IST).filter(i => i.tut).map(i => [i.is, i.tut]));
g.bagla(LIMAN[0]); let sandikli = -1, kalkis = LIMAN[0], pilot = null, seferT = 0, hizli = false, ucusHedef = LIMAN[1], devral = false, degme = 0, komursuz = 0; const limanBul = ad => LIMAN.find(l => l.ad === ad), hedefL = () => ucuyor() ? ucusHedef : limanBul(R.hedef) ?? LIMAN[1];

// ---- Tayfa
const DAR = innerWidth < innerHeight, SIRA = DAR ? [-1.35, -.45, .45, 1.35] : [-1.75, -.58, .58, 1.75], SZ = -7.7, tayfa = {}, iskelet = new THREE.Group(); iskelet.matrixAutoUpdate = false; S.s.add(iskelet);
AD.forEach((ad, i) => {
  const { gltf, hareket } = gelenler[i], model = gltf.scene, kemik = {}, eklem = {}; model.updateMatrixWorld(true);
  let deri; model.traverse(o => { if (o.isSkinnedMesh) deri = o; if (o.isBone) kemik[o.name] = o; });
  for (const b of KEMIK) eklem[b] = kemik[b].getWorldPosition(V());
  // Kemikler gemi uzayında kalır, ağ geminin çocuğudur: binlerce metre ötede de titremez
  const bag = m => { m.bindMode = THREE.DetachedBindMode; m.bind(deri.skeleton, new THREE.Matrix4()); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); m.frustumCulled = false; kok.add(m); return m; };
  deri.material = boya(0xffffff, { vertexColors: true, side: THREE.DoubleSide }); deri.castShadow = deri.receiveShadow = true; const hat = new THREE.SkinnedMesh(deri.geometry, hatMalzemesi(1.25)); bag(deri); bag(hat);
  for (const b of KEMIK) { iskelet.add(kemik[b]); kemik[b].matrixAutoUpdate = false; }
  Object.assign(hareket.klip, { top: hareket.klip.dumen, pervaneSol: hareket.klip.kazan, pervaneSag: hareket.klip.kazan, halatSol: hareket.klip.kazan, halatSag: hareket.klip.kazan });
  const k = new Karakter(d, eklem, hareket, KISI[ad]); k.tut = TUT; k.pay = { kazan: .42, top: .6, pervaneSol: .42, pervaneSag: .42, halatSol: .35, halatSag: .35 }; k.duz = .85; k.sure = i * 2.3; k.dogus = [0, KAT.ust, -6.6, 0]; k.koy(SIRA[i], KAT.ust, SZ, 0); k.egik = V();
  tayfa[ad] = Object.assign(k, { ad, deri, hat, kemik, zeka: new Tayfa(ag, d, k), onceki: { poz: Object.fromEntries(KEMIK.map(b => [b, { p: V(), q: Q() }])), am: V(), yer: V() } });
});
const HEP = Object.values(tayfa); let kar = tayfa.orhan, secildi = false, one = null, gorevde = null;

// ---- Savaş: kurallar gemi/savas.js'te; burada roller karakterlere dağıtılır ve oyuncunun elindeki iş kurala bildirilir
const sv = new Savas(g, null, { yerinde: (kim, id) => { const k = tayfa[rolKim[adi(kim)]], v = k !== kar && k.durum === 'ayakta' && k.zeka.ist === SI[id] && k.isAd === SI[id].is && k.isG > .5; if (v) sv.ekip[kim].yol = 0; return v; } });
const adi = kim => kim.toLocaleLowerCase('tr'), SI = { dumen: IST.dumen, kazan: IST.kazan, yama: IST.halat, top: IST.top, pervaneSol: IST.pervaneSol, pervaneSag: IST.pervaneSag, halatSol: IST.halatSol, halatSag: IST.halatSag };
const SC = savasCiz(S.s, kok, G.top), SP = savasPano(document.body, sv, { topaGec: () => topaGec(), oyuncu: () => kisaAd(kar.ad), yapan: rol => kisaAd(rolKim[adi(rol)]) }), nisan = { yaw: 0, pitch: .1 }; let rolKim = Object.fromEntries(AD.map(a => [a, a])), imza = '', sarsinti = 0, ates = false, gecit = false;
const hasarli = () => g.delik > 0 || g.kazanBozuk || g.pervaneBozuk.includes(true), savasta = () => g.durum === 'serbest' && (sv.durum !== 'yok' || hasarli()), topta = () => gorevde === IST.top && kar.isAd === 'top' && kar.isG > .4;
/** Karakterin savaştaki yeri; iş yoksa null */
const acilYer = ad => { if (!savasta()) return null; if (ad === 'sera') return IST.dumen; if (ad === 'orhan') return sv.durum !== 'yok' ? IST.top : null; if (ad === 'demirhan') { const i = g.pervaneBozuk.indexOf(true); return g.kazanBozuk ? IST.kazan : i < 0 ? null : i ? IST.pervaneSag : IST.pervaneSol; } const h = sv.korsan.find(k => k.halat); return h ? h.yan < 0 ? IST.halatSol : IST.halatSag : g.delik ? IST.halat : null; };
const topaGec = () => { if (gorevde === IST.top) return gorevAl(null); if (g.durum === 'serbest' && sv.durum === 'catisma') gorevAl(IST.top); };
/** Vuruş geminin içindekileri savurur; yakındaki düşer, uzaktaki sendeler */
function vuruldu(o) { sarsinti = Math.max(sarsinti, o.siddet); if (o.siddet < .3) return; const [x, y, z] = o.yer; for (const k of HEP) if (k.durum === 'ayakta') { const u = Math.hypot(k.yer.x - x, (k.yer.y - y) * .7, k.yer.z - z); k.it(V(...o.yon).multiplyScalar(k.kisi.toplam * o.siddet * 1.6 * Math.exp(-u / 5))); } }
function savasAdim(dt) {
  sarsinti = Math.max(0, sarsinti - dt * 1.6); const rol = AD.find(a => rolKim[a] === kar.ad), ad = kisaAd(rol), yer = gorevde && kar.isAd === gorevde.is && kar.isG > .5 ? Object.keys(SI).find(i => SI[i] === gorevde) ?? null : null; sv.oyuncu = { kim: ad, gorev: yer };
  for (const a of AD) sv.hiz[kisaAd(a)] = (rolKim[a] === kar.ad ? 1 : YZ) * (rolKim[a] === a ? 1 : .7) * (rolKim[a] === kar.ad ? il.etki.hiz : il.hiz(rolKim[a]));
  if (topta()) { const m = 1.7 * dt, t = sv.top; sv.nisanla(t.yaw + sik(aciFark(nisan.yaw, t.yaw), -m, m), t.pitch + sik(nisan.pitch - t.pitch, -m, m)); if (ates) sv.ates(); } else if (sv.durum === 'yok' && !sv.mermi.length) sv.nisanla(sv.top.yaw * (1 - Math.min(1, dt)), .1);
  sv.otomatik = !!pilot; const b0 = sv.top.bekle; sv.adim(dt); if (b0 > 0) sv.top.bekle = Math.max(0, sv.top.bekle - dt * il.etki.dolum); IST.top.don(sv.top.yaw, sv.top.pitch);
  for (const o of sv.olay.splice(0)) { SC.olay(o, g); SP.olay(o); const m = SP.metin(o); savasOlay(o); if (m) haber(o.tur === 'kanca' ? rolKim.talia === kar.ad ? 'Kancacı halatla bağlandı! E ile kesmeye koş.' : `Kancacı halatla bağlandı! ${kisaAd(rolKim.talia)} kesmeye koşuyor.` : m, 5); if (o.yer) vuruldu(o); if (o.tur === 'uyari') { hizli = false; tus.clear(); birakFare(); } if (o.tur === 'bitti' && gorevde === IST.top) gorevAl(null); }
  if (sv.umutsuz) geriCek('Balon çok gaz yitirdi, gemi liman yüksekliğine çıkamıyor. Çekici bizi kalktığımız limana getirdi.', () => R.eko.cekildi());
  if ((gorevde === IST.halatSol || gorevde === IST.halatSag || gorevde === IST.pervaneSol || gorevde === IST.pervaneSag) && acilYer('talia') !== gorevde && acilYer('demirhan') !== gorevde) gorevAl(null);
  const y = savasta() + sv.durum + Object.values(sv.ekip).map(e => e.gorev); if (y !== imza) { imza = y; dagit(); }
}
kok.traverse(o => o.layers.set(1)); S.s.traverse(o => { if (o.isLight) o.layers.enableAll(); });
const ucuyor = () => g.durum !== 'bagli', dumende = () => gorevde === IST.dumen && kar.isG > .3;
/** Görev dağılımı: herkes kendi yerinde. Oyuncu birinin yerini alırsa yeri kapılan, oyuncunun boş kalan işine geçer. Uçuşta dümen hiç boş kalmaz. */
function dagit() {
  const S = savasta(), is = {}; rolKim = Object.fromEntries(AD.map(a => [a, a])); if (gorevde && gorevde.sahip !== kar.ad) { rolKim[gorevde.sahip] = kar.ad; rolKim[kar.ad] = gorevde.sahip; }
  for (const a of AD) is[rolKim[a]] = !S || a === 'sera' || a === 'orhan' && sv.durum === 'yok' ? IST[KISI[a].gorev] : SI[sv.ekip[kisaAd(a)].gorev];
  if (rolKim.sera === 'sera' && kar.ad === 'sera' && gorevde !== IST.dumen && ucuyor() && sv.durum === 'yok') is.orhan = IST.dumen; // Sera sensen ve dümende değilsen Orhan tutar; savaşta dümen kilitlenir, Orhan topa koşar
  for (const k of HEP) k.zeka.gorev(k === kar ? gorevde : is[k.ad]);
}
function gorevAl(ist) { const eski = gorevde; gorevde = ist; devral = false; dagit(); if (eski === IST.dumen && ist !== IST.dumen && g.durum === 'serbest') pilotAc(false); if (!ist) return;
  if (ist === IST.dumen) { pilotKapa(); haber(ucuyor() ? 'Dümen sende. W hızlandırır, A ve D döndürür.' : 'Dümendesin. Yük almak ve yola çıkmak için P ile liman ekranını aç.', 10); kon.disari = !dokun; }
  else if (ist === IST.top) { const H = sv.hedefSec(1500); nisan.yaw = H ? H.yaw : sv.top.yaw; nisan.pitch = H ? H.pitch : .1; haber(dokun ? 'Topa koşuyorsun. Ekranı sürükleyerek nişan al, Ateş ile vur.' : 'Topa koşuyorsun. Fareyle nişan al, tıkla ya da Boşluk ile ateş et.', 8); }
  else if (ist.savas) haber(`${ist.ad}: koşuyorsun, iş kendiliğinden başlar.`);
  else haber(ist.sahip === kar.ad ? 'Kendi işinin başındasın. Yürürsen bırakırsın.' : `İş sende. ${kisaAd(ist.sahip)} senin yerine geçti.`); }
const yakin = () => { if (!secildi || kar.durum !== 'ayakta') return null; let e = null, m = 1.5; for (const i of Object.values(IST)) { if (i.savas && (i === IST.top ? g.durum !== 'serbest' : i !== acilYer('talia') && i !== acilYer('demirhan'))) continue; const u = Math.hypot(i.x - kar.yer.x, i.z - kar.yer.z) + Math.abs(i.y - kar.yer.y); if (u < m) { m = u; e = i; } } return e; };

// ---- Uçuş
let haberT = 0; const haber = (m, sn = 7) => { $('haber').textContent = m; haberT = sn; };
/** Fareyi arayüze bırakır; Esc ile çıkıştan ayırt edilsin diye işaretlenir */
let bizBirak = false; const birakFare = () => { if (document.pointerLockElement) { bizBirak = true; document.exitPointerLock(); } };
const dumenci = () => HEP.find(k => k.zeka.ist === IST.dumen) ?? tayfa.sera;
const pilotAc = yanas => { const l = yanas ? enYakin(g.x, g.z)[1] : hedefL(); pilot = new Pilot(g, l, yanas, gecit || sv.durum !== 'yok'); };
const pilotKapa = () => { if (!pilot || g.durum !== 'serbest') return; pilot.birak(); pilot = null; };
/** Limandan ayrılır. oto: gemiyi tayfa uçurur; değilse seçilen karakter dümene yürür, o varana dek gemiyi pilot götürür */
function yolaCik(ad = R.hedef, oto = true, gc = false) {
  if (ucuyor()) return; limanKapat(); kayitAl(); R.eko.yolaCik(); kalkis = g.liman; ucusHedef = limanBul(ad); g.coz(); hud.duyuru(`Rota: ${ad}`); seferT = degme = 0; gecit = gc; sv.sifirla();
  if (oto) { if (gorevde === IST.dumen) gorevAl(null); dagit(); pilotAc(false); haber(`${kisaAd(dumenci().ad)} gemiyi ${ad} limanına uçuruyor.`, 9); return; }
  const dumendeydi = dumende(); if (!dumendeydi) gorevAl(IST.dumen); dagit(); if (dumendeydi) { g.kademe = 2; kon.disari = !dokun; haber(`Halatlar çözüldü. ${ad} haritada turuncu işaret.`, 9); } else { pilotAc(false); devral = true; haber('Halatlar çözüldü, dümene gidiyorsun.', 9); }
}

// ---- İlerleme, para, kayıt ve ekranlar
let il = new Ilerleme(null, () => R.eko, ilOlay), gemiAd = 'POYRAZ', oynuyor = false, dunKasa = 0; const olcek = () => +document.documentElement.style.getPropertyValue('--z') || 1;
const veri = () => ({ eko: R.eko.json(), komur: g.komur, il: il.k, kim: kar.ad, ad: gemiAd });
/** Kayıt yalnızca limanda yazılır; yolda en son limandaki kayıt durur */
const kayitAl = goster => { if (!oynuyor || ucuyor()) return; kaydet(veri()); if (goster === true) hud.kaydediliyor(); };
const ESYA_AD = id => id === 'sikke' ? 'sikke' : ESYA[id].ad.toLocaleLowerCase('tr');
function ilOlay(tur, v) {
  if (tur === 'esya') { hud.bildir(`+${bic(v.n)} ${ESYA_AD(v.id)}`, v.id === 'sikke' ? 'sikke' : ESYA[v.id].s ?? v.id); }
  else if (tur === 'xp') hud.bildir(`+${v.n} deneyim`, 'yildiz'); else if (tur === 'seviye') sirala(() => dy.seviye(v.sv, il.k.puan));
  else if (tur === 'gorev') { hud.duyuru(`Görev bitti: ${v.ad}`, 4); cal('seviye'); } else if (tur === 'mektup') hud.bildir(`Yeni mektup: ${v.kim}`, 'mektup'); else if (tur === 'siparis') hud.duyuru(`${v.kim} siparişi teslim edildi`, 4);
  else if (tur === 'dost' && v.rutbe) hud.duyuru(`${kisaAd(v.ad)} artık ${v.rutbe[1].toLocaleLowerCase('tr')}`, 4);
}
// Kutlama gibi kısa ekranlar başka ekran açıkken bekler
const bekleyen = [], sirala = f => { bekleyen.push(f); }, siradan = () => { if (bekleyen.length && oynuyor && !ekran.acik && sv.durum === 'yok' && !topta()) bekleyen.shift()(); };
const O = {
  g, sv, IST, KISI, kisaAd, dokun: matchMedia('(pointer:coarse)').matches, kar: () => kar, eko: () => R.eko, get il() { return il; }, liman: () => R, gorevde: () => gorevde, topta: () => topta(), ucuyor: () => ucuyor(), hedefL: () => hedefL(), izdusum: p => izdusum(p), olcek, gemiAdi: () => gemiAd[0] + gemiAd.slice(1).toLocaleLowerCase('tr'), malAd: m => MAL[m].ad.toLocaleLowerCase('tr'),
  rota: () => pilot?.rota && !pilot.yanas ? pilot.rota.yol.slice(pilot.i) : null, pilotAdi: () => kar.ad === 'sera' ? 'Orhan' : 'Sera', degisti: kayitAl, kalk: yolaCik, kademe: i => ucuyor() ? kademe(i) : i > 1 && limanAc(), menu: b => menuAc(b), duraklat: () => bs.duraklat(), egitim: () => dy.egitim(), foto: () => fotoCek(), kaydet: kayitAl, kayitEngeli: () => ucuyor() ? 'Limanda kayıt alınır' : null, ayarUygula, limanKapandi: () => $('tuval').focus?.(),
  sohbet: ad => { sohbet = ad ? tayfa[ad] : null; if (ad) { tus.clear(); dugme.clear(); } }, serit, seritAcik, etiketler,
  secimde: ad => { one = ad; }, yukle: (yuva, k) => k.kim ? baslat(yuva, k.kim, k.ad ?? 'POYRAZ', k) : bs.secim(yuva, k), basla: baslat, basaDon,
  gorevliKart: l => { const p = el('div', { class: 'ek-yz' }); p.innerHTML = GOREVLI[l].resim; return el('div', { class: 'ek-kart' }, p, el('span', {}, el('b', {}, GOREVLI[l].ad), el('small', {}, `${l} liman görevlisi`))); },
};
const R = limanKur(O), hud = hudKur(O), menu = menuKur(O), bs = baslikKur(O), dy = diyalogKur(O);
const limanKapat = () => R.kapat(), limanAc = () => { if (ucuyor() || !secildi || ekran.acik) return; tus.clear(); dugme.clear(); birakFare(); R.yenile(); R.goster(); };
const menuAc = b => { if (!secildi || ekran.acik || sv.durum === 'uyari') return; tus.clear(); dugme.clear(); birakFare(); menu.ac(b); };
ekran.dinle(() => { document.body.classList.toggle('ortulu', ekran.acik); if (ekran.acik) { ates = false; tus.clear(); dugme.clear(); cubuk.set(0, 0, 0); } });
/** Oyuncu bir işi başına aldığında alt şeritteki gözlerin karşılığı */
function seritAcik(i) { const s = SERIT[i], uc = g.durum === 'serbest'; if (!s.esya) return [sv.durum === 'catisma', uc && !g.kazanBozuk, uc && !!g.sandik, uc && !!g.safra][i]; return uc && il.var(s.esya) > 0 && { yama: g.delik > 0 || g.gazKayip > 150, conta: g.kazanBozuk || g.isi > 30, kanat: g.pervaneBozuk.includes(true), buhar: g.basinc < 90 }[s.esya]; }
function serit(i) {
  if (sv.durum === 'uyari') return; if (!seritAcik(i)) { cal('olmaz'); const s = SERIT[i]; return haber(s.esya && !il.var(s.esya) ? `${s.ad} kalmadı. Limandan al ya da tezgâhta üret.` : `${s.ad} şu an işe yaramaz.`, 4); }
  if (i === 0) return topaGec(); if (i === 1) return SP.zorla(); if (i === 2) return SP.at(); if (i === 3) return safraAt(); const id = SERIT[i].esya; il.kullan(id); cal('esya');
  if (id === 'yama') { g.delik = Math.max(0, g.delik - 1); g.yama = 0; g.gazKayip *= .65; haber('Balonu yamadın, gazın bir bölümü geri geldi.'); } else if (id === 'conta') { g.kazanBozuk = false; g.isi = 0; haber('Kazan onarıldı ve soğudu.'); } else if (id === 'kanat') { g.pervaneBozuk[g.pervaneBozuk.indexOf(true)] = false; haber('Pervane yeniden dönüyor.'); } else { g.basinc = Math.min(100, g.basinc + 50); haber('Buhar tüpü boşaldı, basınç yükseldi.'); }
}
/** Savaş olayının ilerlemeye ve ekrana yansıması */
function savasOlay(o) {
  if (o.tur === 'ates') cal('top'); else if (o.tur === 'isabet') { cal('isabet'); hud.vurus(o.p, '-20', true); } else if (o.tur === 'dustu') { hud.vurus(o.p, `+${Math.round(o.odul * (1 + il.etki.odul))} sikke`, true); il.xp(40); il.sayac('korsan'); if (il.etki.odul) R.eko.odul(Math.round(o.odul * il.etki.odul)); }
  else if (o.tur === 'delik' || o.tur === 'pervane' || o.tur === 'kazan' || o.tur === 'kanca') { cal('hasar'); hud.vurus(g.dunya(o.yer), { delik: 'Delik!', pervane: 'Pervane!', kazan: 'Kazan!', kanca: 'Kanca!' }[o.tur]); } else if (o.tur === 'uyari') { ekran.hepsiniKapat(); cal('hasar'); hud.duyuru('Kırık Geçit'); }
}
/** Yetenek ve takılı parçaların uçuşa etkisi; uçuş kuralları değişmez, sonucu düzeltilir */
function etkiUygula(k0, b0, i0, z0, dt) { const E = il.etki; if (g.durum !== 'serbest') return; if (g.komur < k0) g.komur += (k0 - g.komur) * (1 - E.komur); if (g.isi > i0) g.isi -= (g.isi - i0) * E.isi; if (g.basinc > b0 && g.basinc < 100) g.basinc = Math.min(100, g.basinc + E.buhar * dt); if (g.gazKayip > z0) g.gazKayip -= (g.gazKayip - z0) * E.gaz; }
/** Kayıttan ya da sıfırdan başlar */
function oyunAc(k, m) { sv.eko = R.eko = new Ekonomi(k?.eko); il = new Ilerleme(k?.il ? structuredClone(k.il) : null, () => R.eko, ilOlay); sv.sifirla(); g.komur = k?.komur ?? 400; pilot = null; hizli = devral = false; kalkis = limanBul(R.eko.liman); g.bagla(kalkis); R.ac(m); }
/** Zeplinin adı balonun kumaşındadır; ad değişince kumaş yeniden boyanır */
function adYaz(ad) { if (ad === gemiAd) return; gemiAd = ad; const bul = G => { let m = null; G.kok.traverse(o => { if (!m && o.material?.map?.image?.width === 2048) m = o.material; }); return m; }, a = bul(G), b = bul(gemiKur(ad)); if (a && b) { a.map.dispose(); a.map = b.map; a.needsUpdate = true; } }
function baslat(yuva, kim, ad, k) {
  ekran.hepsiniKapat(); document.body.classList.remove('secim'); yuvaSec(yuva); dy.yukleme(() => {
    if (!k) { kayitAl(true); dy.belge(() => { if (ayar.ipucu) dy.egitim(); }); } else hud.duyuru(`${g.liman.ad} limanı`); });
  setTimeout(() => { adYaz(ad); oyunAc(k, k ? 'Kaldığın yerden devam ediyorsun.' : ''); sec(kim); }, 60);
}
function basaDon() { ekran.hepsiniKapat(); if (!ucuyor()) kayitAl(); oynuyor = secildi = false; if (gorevde) gorevAl(null); sohbet = one = null; pilot = null; sv.sifirla(); g.bagla(kalkis); document.body.classList.remove('oyunda', 'dumen', 'topta', 'savas'); kon.da = 0; HEP.forEach((k, i) => { k.duz = .85; k.is = null; k.sabit = false; k.koy(SIRA[i], KAT.ust, SZ, 0); }); bs.ana(); }
function ayarUygula() { const z = Math.max(O.dokun ? .62 : .5, innerWidth <= 760 ? Math.min(innerWidth / 390, 1.4) : Math.min(innerWidth / 1280, innerHeight / 720)) * ayar.boy; document.documentElement.style.setProperty('--z', z.toFixed(3)); golge.castShadow = ayar.golge; S.oran = Math.min(devicePixelRatio || 1, 2) * ayar.coz; ayar.tuslar || $('hTuslar')?.setAttribute('hidden', ''); }
function fotoCek() {
  if (!secildi) return; ekran.hepsiniKapat(); ciz(.001); const c = document.createElement('canvas'), t = $('tuval'), W = 480, H = 270, o = Math.max(W / t.width, H / t.height); c.width = W; c.height = H; c.getContext('2d').drawImage(t, (W - t.width * o) / 2, (H - t.height * o) / 2, t.width * o, t.height * o); let l = [{ v: c.toDataURL('image/jpeg', .72), gun: il.k.gun, ad: ucuyor() ? sv.durum !== 'yok' ? 'Kırık Geçit çatışması' : `${hedefL().ad} yolunda` : `${g.liman.ad} limanı` }, ...fotoOku()].slice(0, 24); while (l.length && !fotoYaz(l)) l.pop();
  cal('foto'); document.body.append(el('i', { class: 'flas', onanimationend: e => e.target.remove() })); il.sayac('foto'); hud.bildir('Fotoğraf albüme kondu', 'foto'); kayitAl();
}
/** Seferin sonu: iş gelirine yetenekler eklenir, gün geçer, günün kaydı saklanır */
function seferSonu(l, r, isler, m) { il.varis(l.ad, r, isler); g.safra = 400; kayitAl(); gunYaz(veri()); birakFare(); ekran.hepsiniKapat(); dy.gun(il.k.gun, l.ad, () => { R.ac(m, r); R.goster(); }); }
function vardik(l) {
  const isler = R.eko.isler.map(i => ({ ...i })), ayni = l === kalkis, r = R.eko.varis(l.ad, { sn: seferT, carpma: degme, isabet: sv.isabet, onarim: sv.onarim }), dk = `${Math.floor(seferT / 60)} dk ${Math.floor(seferT % 60)} sn`; kalkis = l; sv.sifirla(); g.bagla(l);
  haber(`${l.ad} limanındayız.`, 6); dagit(); if (ayni) { R.ac('Yola çıktığın limana geri döndün.'); kayitAl(); limanAc(); } else seferSonu(l, r, isler, `Yolculuk ${dk} sürdü.${degme ? ` Kayaya ${degme} kez değdin.` : ''}`);
}
function geriCek(m, hesap) { sv.sifirla(); g.bagla(kalkis); g.komur = Math.max(g.komur, 60); if (gorevde?.savas) gorevAl(null); pilot = null; hizli = devral = false; ekran.hepsiniKapat(); R.ac(m, hesap()); haber(m, 12); kayitAl(); dagit(); birakFare(); tus.clear(); dugme.clear(); R.goster(); }
const yanas = () => { if (g.durum !== 'serbest') return; const [u, l] = enYakin(g.x, g.z); if (seferT < 25 && l === kalkis) return haber('Yeni kalktın. Önce iskeleden biraz uzaklaş.'); if (u > 700) return haber(`${l.ad} ${bic(u / 1000, 1)} km uzakta. 700 metreye girince F ile yanaşırsın.`); hizli = false; pilotAc(true); haber(`Gemi ${l.ad} iskelesine yanaşıyor.`, 12); };
const kademe = i => { if (!ucuyor()) return i > g.kademe && limanAc(); if (g.durum === 'serbest') { pilotKapa(); g.kademe = sik(i, 0, KADEME.length - 1); } };
const hizliOlur = () => { if (g.durum !== 'serbest' || sv.durum !== 'yok' || enYakin(g.x, g.z)[0] < 700) return false; const [fx, fz] = g.on; for (let u = 0; u <= 420; u += 30) if (yerY(g.x + fx * u, g.z + fz * u) > g.y - 45) return false; return g.y > BULUT + 30; };
const hizlandir = () => { if (!hizli && !hizliOlur()) return haber('Zaman yalnızca limandan ve kayalardan uzakta hızlanır.'); hizli = !hizli; };
let zaman = 0, kayaT = 0, carpma = 0; const ruz = [0, 0];
function gemiAdim(dt) {
  zaman += dt; const u = dumende() && !pilot; const w = ruzgar(g.x, g.y, g.z, zaman); ruz[0] = w[0]; ruz[1] = w[1];
  const yon = (var1('KeyD', 'ArrowRight') || cubuk.x > .3 ? 1 : 0) - (var1('KeyA', 'ArrowLeft') || cubuk.x < -.3 ? 1 : 0), dik = (var1('Space') || dugme.has('yuk') ? 1 : 0) - (var1('ShiftLeft', 'ShiftRight') || dugme.has('alc') ? 1 : 0);
  if (devral && dumende()) { devral = false; pilotKapa(); g.kademe = Math.max(2, g.kademe); haber(`Dümen sende. ${hedefL().ad} haritada turuncu işaret.`, 9); }
  if (!devral && dumende() && (yon || dik)) pilotKapa();
  if (pilot) pilot.adim(); else if (dumende()) { g.dumenGiris = yon; g.tirman = g.durum === 'serbest' ? dik : 0; } else { g.dumenGiris = g.tirman = 0; }
  if (u && (kayaT -= dt) <= 0) { kayaT = .2; koru(g, enYakin(g.x, g.z)[0] < 700); }
  savasAdim(dt); const e0 = [g.komur, g.basinc, g.isi, g.gazKayip], once = g.durum, v0 = [g.vx, g.vy, g.vz]; g.adim(dt); etkiUygula(...e0, dt); il.zaman(dt, g.durum === 'serbest'); if (g.durum === 'serbest') seferT += dt;
  if (g.durum === 'serbest') { const c = g.temas(yerY); if (c > .6) { hizli = false; if (carpma <= 0) { carpma = 2; degme++; sars(V(g.vx - v0[0], 0, g.vz - v0[2])); haber(c > 2.5 ? 'Kayaya çarptın! Tayfa savruldu.' : 'Gövde kayaya sürttü.'); if (c > 3) g.delik += Math.min(3, Math.floor(c / 3)); } } }
  carpma -= dt;
  if (once !== 'bagli' && g.durum === 'bagli') { const l = g.liman; pilot = null; hizli = false; devral = false; vardik(l); dagit(); }
  if (g.y < SINIR) geriCek('Bulutların altında zorunlu iniş yaptık. Kurtarma gemisi bizi limana çekti. Herkes sağ, ama yük kayboldu.', () => R.eko.kaza());
  komursuz = ucuyor() && g.komur <= 0 && g.hiz < 1 ? komursuz + dt : 0; if (komursuz > 6) { komursuz = 0; geriCek('Kömür yolda bitti. Bir çekici bizi kalktığımız limana getirdi, yük duruyor.', () => R.eko.cekildi()); }
}
/** Çarpışmada gemi yavaşlar, ayaktakiler savrulur */
function sars(dv) { const y = dv.applyQuaternion(kok.quaternion.clone().invert()).negate().setY(0); if (y.length() < .4) return; for (const k of HEP) if (k.durum === 'ayakta') k.it(y.clone().multiplyScalar(k.kisi.toplam * .7)); }

// ---- Girdi. Kamera arkada durur; tuşlar kameranın baktığı yöne göredir.
const tus = new Set(), dugme = new Set(), var1 = (...a) => a.some(t => tus.has(t)), dokun = O.dokun, kon = { az: PI, el: .17, uz: 3.6, elle: 9, disari: false, da: 0, db: .24, du: 138 }, cubuk = V(); let kosBas = false, yavas = false;
const HAR = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => { if (ekran.acik) return ekranTus(e); if (!secildi || e.ctrlKey || e.metaKey || e.altKey) return; if (HAR[e.code] || e.code === 'Space' || e.code === 'Tab') e.preventDefault(); if (e.code === 'Space' && topta()) ates = true; if (!e.repeat) { if (dumende()) { if (e.code === 'KeyW' || e.code === 'ArrowUp') kademe(g.kademe + 1); if (e.code === 'KeyS' || e.code === 'ArrowDown') kademe(g.kademe - 1); } ({ KeyE: gorevTus, KeyC: () => gorevde === IST.dumen ? disari() : yuruKos(), KeyP: limanAc, KeyF: yanas, KeyT: hizlandir, Digit1: () => sv.durum === 'uyari' ? SP.savas() : serit(0), Digit2: () => sv.durum === 'uyari' ? SP.ode() : serit(1), Digit3: () => serit(2), Digit4: () => serit(3), Digit5: () => serit(4), Digit6: () => serit(5), Digit7: () => serit(6), Digit8: () => serit(7), Tab: () => menuAc(), KeyI: () => menuAc('ambar'), KeyM: () => menuAc('harita'), KeyJ: () => menuAc('gorev'), KeyG: () => { const k = komsu(); if (k) kisiAc(k); }, KeyO: fotoCek, KeyH: () => { birakFare(); dy.egitim(); }, Escape: () => { if (sv.durum !== 'uyari') { tus.clear(); bs.duraklat(); } }, KeyK: () => ucuyor() && SP.zorla(), KeyX: () => ucuyor() && SP.at(), KeyB: safraAt, KeyR: sifirla })[e.code]?.(); } tus.add(e.code); });
addEventListener('keyup', e => { if (e.code === 'Space') ates = false; tus.delete(e.code); }); addEventListener('blur', () => { ates = false; tus.clear(); dugme.clear(); });
const girdi = { yon: V(), kos: false, yavas: false }, yuruKos = () => { yavas = !yavas; haber(yavas ? 'Yavaş yürüyorsun. C ile koşarsın.' : 'Koşuyorsun.', 3); }, disari = () => { kon.disari = !kon.disari; };
function girdiOku() { let x = cubuk.x, z = cubuk.z; for (const t of tus) if (HAR[t]) { x += HAR[t][0]; z += HAR[t][1]; } const a = kon.az, n = Math.max(1, Math.hypot(x, z)); x /= n; z /= n; if (ekran.acik) x = z = 0; girdi.yon.set(-Math.sin(a) * z + Math.cos(a) * x, 0, -Math.cos(a) * z - Math.sin(a) * x); girdi.kos = var1('ShiftLeft', 'ShiftRight') || kosBas; girdi.yavas = yavas && !girdi.kos; }
function kameraIzle(dt) { kon.elle += dt; const v = kar.gercek?.length() ?? 0; if (gorevde || kar.durum !== 'ayakta' || v < .5 || girdi.yon.lengthSq() < .01) return; let f = kar.yon + PI - kon.az; f = Math.atan2(Math.sin(f), Math.cos(f)); if (Math.abs(f) > 2.5) return; kon.az += ayar.oto * sik(f * 1.5, -.55, .55) * dt * THREE.MathUtils.smoothstep(kon.elle, .8, 2); }
const disMi = () => kon.disari && gorevde === IST.dumen && kar.isG > .3;
const cevir = (dx, dy, k) => { if (ekran.acik) return; dx *= ayar.kx * (ayar.tersX ? -1 : 1); dy *= ayar.ky * (ayar.tersY ? -1 : 1); if (topta()) { nisan.yaw = aciFark(sik(aciFark(nisan.yaw + dx * k * .9, sv.top.yaw), -.6, .6) + sv.top.yaw, 0); nisan.pitch = sik(nisan.pitch - dy * k * .75, -.45, .6); return; } if (disMi()) { kon.da -= dx * k; kon.db = sik(kon.db + dy * k * .8, -.45, 1.3); return; } kon.az -= dx * k; kon.el = sik(kon.el + dy * k * .8, -.5, 1.2); kon.elle = 0; }, zum = k => { disMi() ? kon.du = sik(kon.du * k, 45, 380) : kon.uz = sik(kon.uz * k, 1.6, 9); };
const safraAt = () => { if (g.durum === 'serbest' && g.safra) { g.safraBosalt(); haber('400 kg su boşaltıldı. Gemi hafifledi.'); } };
const gorevTus = () => { if (gorevde) return gorevAl(null); const y = yakin(), k = komsu(); if (k && !savasta() && (!y || k.yer.distanceTo(kar.yer) < Math.hypot(y.x - kar.yer.x, y.z - kar.yer.z))) return kisiAc(k); const i = y ?? acilYer(kar.ad); if (i) gorevAl(i); };
/** Konuşulabilecek en yakın tayfa */
function komsu() { if (!secildi || gorevde || kar.durum !== 'ayakta' || sv.durum !== 'yok') return null; let en = null, m = 1.9; for (const k of HEP) { if (k === kar || k.durum !== 'ayakta') continue; const u = k.yer.distanceTo(kar.yer); if (u < m) { m = u; en = k; } } return en; }
function kisiAc(k) { tus.clear(); birakFare(); dy.eylemler(k.ad); }
/** Sahnede yanında duran tuş yazıları: [{ p: dünya konumu, tus, ad }] */
function etiketler() { if (!secildi || ekran.acik || gorevde || disMi()) return []; const l = [], y = yakin(), k = komsu(), d = (a, b, c) => { const v = V(a, b, c).applyMatrix4(kok.matrixWorld); return [v.x, v.y, v.z]; }; if (k) l.push({ p: d(k.yer.x, k.yer.y + k.kisi.boy + .28, k.yer.z), tus: y ? 'G' : 'E', ad: kisaAd(k.ad) }); if (y) l.push({ p: d(y.x, y.y + 1.5, y.z), tus: 'E', ad: y.tus }); return l; }
function sifirla() { if (gorevde) gorevAl(null); kar.koy(...kar.dogus); kon.az = PI; kon.el = .17; }
$('gorev').onclick = gorevTus; $('konus').onclick = () => { const k = komsu(); if (k) kisiAc(k); }; $('yola').onclick = limanAc; $('yanas').onclick = yanas; $('hizli').onclick = hizlandir; $('disari').onclick = disari; $('kos').onclick = () => { kosBas = !kosBas; $('kos').setAttribute('aria-pressed', kosBas); }; $('ates').onpointerdown = e => { $('ates').setPointerCapture(e.pointerId); ates = true; }; $('ates').onpointerup = $('ates').onpointercancel = () => ates = false;
for (const b of document.querySelectorAll('#eylem button')) b.addEventListener('click', () => b.blur());
for (const i of ['yuk', 'alc']) { const b = $(i); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); dugme.add(i); }; b.onpointerup = b.onpointercancel = () => dugme.delete(i); b.oncontextmenu = e => e.preventDefault(); }
{ // Fare: tıklayınca kamera fareye bağlanır (Esc bırakır). Dokunma: ekranı sürükle.
  const t = $('tuval'), P = new Map(); let ara = 0; const bagli = () => document.pointerLockElement === t;
  t.addEventListener('click', async e => { if (!secildi || ekran.acik || sv.durum === 'uyari' || e.pointerType === 'touch' || bagli()) return; try { await t.requestPointerLock(); } catch {} });
  addEventListener('mousedown', () => { if (bagli() && topta()) ates = true; }); addEventListener('mouseup', () => ates = false); addEventListener('mousemove', e => { if (bagli()) cevir(sik(e.movementX, -150, 150), sik(e.movementY, -150, 150), .0024); });
  t.addEventListener('pointerdown', e => { if (secildi && !ekran.acik && !bagli()) { t.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); } });
  t.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p || bagli()) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (P.size === 2) { const [a, b] = [...P.values()], u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ara) zum(ara / u); ara = u; return; } cevir(dx, dy, .006); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) return; if (!bizBirak && secildi && !ekran.acik && sv.durum !== 'uyari') { tus.clear(); bs.duraklat(); } bizBirak = false; });
  const birak = e => { P.delete(e.pointerId); ara = 0; }; t.addEventListener('pointerup', birak); t.addEventListener('pointercancel', birak); t.addEventListener('wheel', e => { e.preventDefault(); zum(Math.exp(e.deltaY * .001)); }, { passive: false });
  const cb = $('cubuk'), top = cb.firstElementChild; let ci = null; const cm = e => { const r = cb.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, n = Math.max(1, Math.hypot(x, y)); cubuk.set(x / n, 0, -y / n); if (cubuk.length() < .15) cubuk.set(0, 0, 0); top.style.transform = `translate(${x / n * 38}px,${y / n * 38}px)`; };
  cb.addEventListener('pointerdown', e => { ci = e.pointerId; cb.setPointerCapture(ci); cm(e); }); cb.addEventListener('pointermove', e => { if (e.pointerId === ci) cm(e); }); for (const n of ['pointerup', 'pointercancel']) cb.addEventListener(n, () => { ci = null; cubuk.set(0, 0, 0); top.style.transform = ''; });
}

// ---- Oyun adımı
const yerel = V(), tq = Q(); let g3 = null;
function adim(dt) {
  if (secildi) for (let n = hizli ? 4 : 1; n--;) gemiAdim(dt);
  if (g.sandik !== sandikli) { if (secildi && g.sandik > sandikli && kar.yer.y < -1) sifirla(); sandikli = g.sandik; yuk.yukle(sandikli); } // ambara yük inerken içeride kimse kalmaz
  // Geminin hissettirdiği ivme: karakterler eğilir, düşenler o yöne kayar
  kok.rotation.set(g.yunus, -g.yon, -g.yatis, 'YXZ'); yerel.set(...g.ivme).applyQuaternion(tq.copy(kok.quaternion).invert()); yerel.x = sik(yerel.x, -4, 4); yerel.z = sik(yerel.z, -4, 4); g3 ??= new J.Vec3(0, -9.81, 0); g3.Set(yerel.x, sik(yerel.y, -14, -6), yerel.z); d.sistem.SetGravity(g3);
  const yat = V(Math.atan2(yerel.x, 9.81), 0, Math.atan2(yerel.z, 9.81)); // eğik yerçekiminin tersine yatarak dengede dururlar
  for (const k of HEP) { const y = yat.clone().applyAxisAngle(V(0, 1, 0), -k.yon).multiplyScalar(180 / PI * -.7); k.egik.lerp(V(sik(y.z, -6, 6), 0, sik(-y.x, -6, 6)), Math.min(1, dt * 4)); k.once(dt); }
  girdiOku(); d.adim(dt); if (gorevde && gorevde !== IST.dumen && girdi.yon.lengthSq() > .02) gorevAl(null);
  HEP.forEach((k, i) => k.adim(dt, !secildi ? k.zeka.dusun(dt, { hedef: secHedef[i] }) : k === kar && !gorevde ? (k.sabit = false, k.is = null, girdi) : k === sohbet ? (bakis.yon.set(0, 0, 0), bakis.bak = Math.atan2(kar.yer.x - k.yer.x, kar.yer.z - k.yer.z), k.is = null, k.sabit = true, bakis) : k.zeka.dusun(dt, { yerinde: k === kar || savasta() || (ucuyor() && k.zeka.ist === IST.dumen), kos: k === kar || savasta() })));
  for (const i of Object.values(IST)) { i.kim = HEP.find(k => k.isAd === i.is && k.isG > .02); i.adim?.(zamanK, i.kim?.isG ?? 0); } zamanK += dt;
  IST.dumen.aci += (g.dumen * 1.1 + .05 * Math.sin(zamanK * .7) - IST.dumen.aci) * Math.min(1, dt * 5);
  for (const k of HEP) for (const o of k.olay.splice(0)) if (k === kar && o.tur === 'kalkis') haber('Düştün, kalkıyorsun.', 3);
}
let sohbet = null; const bakis = { yon: V(), kos: false, yavas: true, bak: undefined, tasi: null };
let zamanK = 0; const secHedef = AD.map((a, i) => ({ get x() { return SIRA[i]; }, y: KAT.ust, get z() { return one === a ? SZ + .75 : SZ; }, yon: 0 }));

// ---- Çizim: iki fizik adımı arası doldurulur; yoksa hızlı ekranlarda titrer
const M = new THREE.Matrix4(), bir = V(1, 1, 1), araP = V(), araQ = Q(), araAm = V(), hedef = V(0, KAT.ust + 1, SZ), UC = ['x', 'y', 'z', 'yon', 'yatis', 'yunus'], g0 = {}, kp = V(), kh = V(); let mesafe = 1, kYon = g.yon;
function sakla() { for (const a of UC) g0[a] = g[a]; for (const { onceki, poz, am, yer } of HEP) { for (const b of KEMIK) { onceki.poz[b].p.copy(poz[b].p); onceki.poz[b].q.copy(poz[b].q); } onceki.am.copy(am); onceki.yer.copy(yer); } }
const avuc = (k, e, o) => { const m = k.kemik['hand_' + e].matrix, n = k.of['hand_' + e].clone().normalize(); o[e] = n.clone().multiplyScalar(.085).applyMatrix4(m); o['q' + e] = Q().setFromRotationMatrix(m).multiply(Q().setFromUnitVectors(V(0, 1, 0), V(0, .35, 1).addScaledVector(n, .5).normalize())); };
const eller = k => { const o = {}; avuc(k, 'l', o); avuc(k, 'r', o); return o; };
S.r.autoClear = false; S.r.shadowMap.autoUpdate = false;
const golge = S.s.children.find(o => o.isDirectionalLight), gc = golge.shadow.camera; let gy = 0; const golgeAyar = (y, m) => { if (gy !== y) { gy = y; gc.left = gc.bottom = -y; gc.right = gc.top = y; gc.near = m[0]; gc.far = m[1]; gc.updateProjectionMatrix(); golge.shadow.normalBias = y > 20 ? .12 : .03; } };
function ciz(dt, ara = 1) {
  if (!secildi && !document.body.classList.contains('secim')) kon.da += dt * .035; const g1 = Object.create(g); if (ara < 1 && Math.hypot(g.x - g0.x, g.z - g0.z) < 20) for (const a of UC) g1[a] = a === 'yon' ? g0.yon + aciFark(g.yon, g0.yon) * ara : g0[a] + (g[a] - g0[a]) * ara; G.guncelle(g1, dt, ruz); SC.guncelle(sv, g1, dt);
  for (const k of HEP) { const { onceki: o, poz, kemik } = k, a = o.yer.distanceTo(k.yer) > .8 ? 1 : ara; for (const b of KEMIK) { M.compose(araP.lerpVectors(o.poz[b].p, poz[b].p, a), araQ.slerpQuaternions(o.poz[b].q, poz[b].q, a), bir); kemik[b].matrix.copy(M); kemik[b].matrixWorldNeedsUpdate = true; } }
  for (const i of Object.values(IST)) i.ciz?.(zamanK, i.kim && i.kim.isG > .35 ? eller(i.kim) : null);
  hatMalzemesi.boyut.value.set(innerWidth, innerHeight);
  const K = S.k, ic = kameraYerel(dt, ara);
  if (!ic) { // dışarıdan uçuş kamerası
    kYon += aciFark(g1.yon, kYon) * Math.min(1, dt * 3); const a = kYon - kon.da, dar = innerWidth < innerHeight ? 1.5 : 1; kh.set(g1.x, g1.y + 11, g1.z); kp.set(-Math.sin(a) * Math.cos(kon.db), Math.sin(kon.db), Math.cos(a) * Math.cos(kon.db)).multiplyScalar(kon.du * dar).add(kh); kp.y = Math.max(kp.y, yerY(kp.x, kp.z) + 4);
    K.up.set(0, 1, 0); K.position.copy(kp); K.lookAt(kh); K.near = 1; K.far = 14000; K.fov = S.fov; K.updateProjectionMatrix(); K.layers.enableAll(); S.guncelle(g1, zamanK); golgeAyar(70, [10, 420]);
    S.r.shadowMap.needsUpdate = true; S.r.clear(); S.r.render(S.s, K);
  } else { // gemide: önce uzak dünya, sonra derinlik silinip gemi çizilir; yakın düzlem 6 cm'ye inebilir
    kYon = g1.yon; K.fov = S.fov + 6; S.guncelle(g1, zamanK); golgeAyar(9, [100, 260]); golge.target.position.copy(kh); golge.position.copy(kh).addScaledVector(golge.userData.y ??= V(-.55, .42, -.62).normalize(), 180); golge.target.updateMatrixWorld();
    S.r.clear(); K.layers.set(0); K.near = 2; K.far = 14000; K.updateProjectionMatrix(); S.r.render(S.s, K); S.r.clearDepth(); K.layers.set(1); K.near = .06; K.far = 260; K.updateProjectionMatrix(); S.r.shadowMap.needsUpdate = true; S.r.render(S.s, K);
  }
  if ((pt += dt) > .12) { pt = 0; if (secildi) gosterge(ic); siradan(); SP.guncelle(topta()); } S.k.updateMatrixWorld(); if (secildi) { hud.kare(dt); SP.nisan(izdusum, topta()); } haberT -= dt; if (secildi) ogut(); ortamSes(oynuyor && !ekran.durdur ? g.hiz : 0, oynuyor && !ekran.durdur ? g.guc : 0);
}
/** Geminin içindeki kamera: yerel uzayda hesaplanır, gemiyle birlikte taşınır */
function kameraYerel(dt, ara) {
  if (secildi ? disMi() : !document.body.classList.contains('secim')) return false; const K = S.k, o = kar.onceki, yk = V();
  if (!secildi) { const e = innerWidth / innerHeight, x = SIRA[AD.indexOf(one)] ?? 0, kay = e < 1 ? 0 : .38, u = Math.min(1, dt * 5); if (Math.abs(secX - x) > 3) secX = x; secX += (x - secX) * u; hedef.set(secX + kay, KAT.ust + (e < 1 ? -.12 : .84), SZ + .75); yk.set(e < 1 ? secX * .35 : secX * .35 + .3, KAT.ust + 1.2, SZ + .75 + (e < 1 ? 3.7 : 3)); }
  else if (sohbet) { const a = Math.atan2(kar.yer.x - sohbet.yer.x, kar.yer.z - sohbet.yer.z) + .5, h = sohbet.poz.head.p; hedef.lerp(V(h.x, h.y - .1, h.z), Math.min(1, dt * 7)); yk.set(h.x + Math.sin(a) * 1.9, h.y + .12, h.z + Math.cos(a) * 1.9); const f = d.engel(hedef, yk); yk.lerpVectors(hedef, yk.clone(), Math.max(.3, f * .92)); }
  else {
    const kam = araAm.lerpVectors(o.am, kar.am, ara), ky = o.yer.y + (kar.yer.y - o.yer.y) * ara, h = V(kam.x, kar.durum === 'ayakta' ? ky + 1.36 : Math.max(kam.y + .25, ky + .55), kam.z), a = 1 - Math.exp(-dt * 16), b = 1 - Math.exp(-dt * 8); if (hedef.distanceTo(h) > 4) hedef.copy(h); hedef.x += (h.x - hedef.x) * a; hedef.z += (h.z - hedef.z) * a; hedef.y += (h.y - hedef.y) * b; if (!window.oyun?.sabit) kameraIzle(dt);
    const c = Math.cos(kon.el); yk.set(hedef.x + Math.sin(kon.az) * c * kon.uz, hedef.y + Math.sin(kon.el) * kon.uz, hedef.z + Math.cos(kon.az) * c * kon.uz); const yn = V(Math.cos(kon.az), 0, -Math.sin(kon.az)).multiplyScalar(.16), f = Math.min(...[-1, 0, 1].map(i => d.engel(hedef, yk.clone().addScaledVector(yn, i)))); // duvar kameranın önüne geçmez
    mesafe = f < mesafe ? f : mesafe + (f - mesafe) * (1 - Math.exp(-dt * 3)); yk.lerpVectors(hedef, yk.clone(), Math.max(.12, mesafe * .93));
  }
  const yuz = yk.distanceTo(hedef) < .55 && secildi; kar.deri.visible = kar.hat.visible = !yuz; // dar yerde kamera başın içine girmesin
  for (const k of HEP) if (k !== kar) k.deri.visible = k.hat.visible = !secildi || Math.min(yk.distanceTo(k.poz.head.p), yk.distanceTo(k.poz.spine_02.p)) > .6;
  K.position.copy(yk).applyMatrix4(kok.matrixWorld); kh.copy(hedef).applyMatrix4(kok.matrixWorld); K.up.set(0, 1, 0).applyQuaternion(kok.quaternion);
  if (secildi && topta()) { SC.topKamera(sv, kp, iv); K.position.copy(kp); K.lookAt(iv); } else K.lookAt(kh); if (sarsinti > 0) { const s = sarsinti * sarsinti * .02; K.rotateX(Math.sin(zamanK * 61) * s); K.rotateZ(Math.cos(zamanK * 47) * s); }
  const tavan = d.engel(hedef, hedef.clone().add(V(0, 3, 0))) < 1; G.lamba.position.set(hedef.x, hedef.y + 1.1, hedef.z + (secildi ? 0 : 3.4)); G.lamba.intensity += ((!secildi ? 9 : tavan ? 2.6 : 0) - G.lamba.intensity) * Math.min(1, dt * 4); return true;
}

// ---- Göstergeler
let pt = 0, secX = 0;
const im = LIMAN.map(l => { const e = document.createElement('div'); e.className = 'imle'; $('imler').append(e); return { l, e }; }), iv = V();
const izdusum = p => { const on = iv.set(...p).applyMatrix4(S.k.matrixWorldInverse).z < 0; iv.applyMatrix4(S.k.projectionMatrix); return [(iv.x + 1) / 2 * innerWidth, (1 - iv.y) / 2 * innerHeight, on]; }; // uzak düzlem gemi içinde 260 m olduğu için derinliğe değil yöne bakılır
function gosterge(ic) {
  $('ates').hidden = !topta() || !dokun; document.body.classList.toggle('savas', sv.durum !== 'yok'); document.body.classList.toggle('topta', gorevde === IST.top);
  const y = gorevde ?? yakin() ?? acilYer(kar.ad), uc = ucuyor(), D = gorevde === IST.dumen, k = komsu(); $('gorev').hidden = !y || !gorevde && !!yakin() && !dokun || y === IST.top && sv.durum === 'catisma'; if (y) $('gorev').lastChild.textContent = gorevde ? (D ? 'Dümeni bırak' : gorevde === IST.top ? 'Topu bırak' : 'İşi bırak') : y.tus; document.body.classList.toggle('dumen', D);
  $('konus').hidden = !k || !dokun; if (k) $('konus').lastChild.textContent = `${kisaAd(k.ad)} ile konuş`; $('kos').hidden = !dokun || !!gorevde; $('yola').hidden = uc; $('yanas').hidden = !(g.durum === 'serbest' && !pilot?.yanas && enYakin(g.x, g.z)[0] < 700 && seferT > 25); $('hizli').hidden = g.durum !== 'serbest' || sv.durum !== 'yok'; $('hizli').setAttribute('aria-pressed', hizli); $('disari').hidden = !D; $('disari').lastChild.textContent = kon.disari ? 'İçeriden bak' : 'Dışarıdan bak';
  { const [, l] = enYakin(g.x, g.z); if (l === kalkis && seferT < 120) $('yanas').hidden = true; }
  $('durum').textContent = kar.durum === 'dustu' ? 'Düşüyor' : kar.durum === 'kalkiyor' ? 'Kalkıyor' : gorevde && kar.isG > .3 ? gorevde.yapiyor[0].toLocaleUpperCase('tr') + gorevde.yapiyor.slice(1) : odaAdi(kar.yer); hud.guncelle();
  S.k.updateMatrixWorld(); for (const { l, e } of im) { const u = Math.hypot(l.poz.x - g.x, l.poz.z - g.z); iv.set(l.poz.x, l.y + (u < 700 ? 26 : 95), l.poz.z).project(S.k); const gor = !ic && !ekran.acik && iv.z < 1 && Math.abs(iv.x) < .92 && Math.abs(iv.y) < .92 && u > 60 && g.durum === 'serbest'; e.hidden = !gor; if (gor) { e.textContent = `${l.ad}, ${u > 950 ? bic(u / 1000, 1) + ' km' : bic(u) + ' m'}`; e.style.transform = `translate(${(iv.x + 1) / 2 * innerWidth / olcek()}px,${(1 - iv.y) / 2 * innerHeight / olcek()}px) translate(-50%,-100%)`; } }
}
const odaAdi = ({ x, y, z }) => y < -1 ? 'Ambar' : y > 2.6 ? (z < -8.9 && Math.abs(x) < 2 ? 'Dümen köşkü' : z < -5 ? 'Köşk önü' : z > 10.3 ? 'Arma atölyesi' : z > 4.1 ? 'Üst geçit' : 'Sinyal güvertesi') : Math.abs(x) < 2.5 && z > -13 && z < -7.5 ? 'Harita odası' : Math.abs(x) < 3 && z > -5 && z < 4 ? 'Yolcu salonu' : Math.abs(x) < 3 && z > 10.4 && z < 17 ? 'Kazan dairesi' : y > .3 ? 'Merdiven' : z < -13 ? 'Baş güverte' : z > 17 ? 'Kıç güverte' : 'Ana güverte';
const savasOgut = () => topta() ? 'Halkayı turuncu kareye getir ve ateş et.' : g.y < 1150 ? 'Çok alçaldın! 3 ile sandık at ya da 4 ile safra boşalt.' : !gorevde && acilYer(kar.ad) ? `İşin var: ${acilYer(kar.ad).tus.toLocaleLowerCase('tr')}. E ile koş.` : `${kisaAd(rolKim.orhan)} ${rolKim.orhan === kar.ad ? 'yerine top boş' : 'ateş ediyor'}. 1 ile topa sen geç, 2 ile kazanı zorla.`;
function ogut() { if (haberT > 0) return; const m = !ayar.ipucu && sv.durum === 'yok' ? '' : sv.durum === 'catisma' ? savasOgut() : hasarli() && acilYer(kar.ad) && !gorevde ? `${acilYer(kar.ad).tus}: E ile koş.` : g.durum === 'serbest' && g.tavan < 1375 ? 'Gemi liman yüksekliğine çıkamıyor. 3 ile sandık at ya da 4 ile safra boşalt.' : !ucuyor() ? dokun ? 'Gemiyi gez ya da limandan yük alıp yola çık.' : 'Gemiyi gez, tayfayla konuş ya da P ile limandan iş al.' : pilot ? `${pilot.yanas ? 'Gemi iskeleye yanaşıyor.' : `${dumenci() === kar ? 'Otomatik uçuş' : kisaAd(dumenci().ad) + ' dümende'}, ${pilot.l.ad} limanına gidiyoruz.`}` : enYakin(g.x, g.z)[0] < 700 && seferT > 40 ? 'Liman yakında. F ile yanaş.' : `${hedefL().ad} yönünde uç. Boşluk yükseltir, Shift alçaltır.`; if ($('haber').textContent !== m) $('haber').textContent = m; }

// ---- Karakter seçimi ve döngü
function sec(ad) { kar = tayfa[ad]; for (const k of HEP) k.duz = 0; secildi = oynuyor = true; one = sohbet = null; for (const a of ['ana', 'secim']) ekran.var(a)?.kapat(); document.body.classList.add('oyunda'); if (gorevde) gorevAl(null); $('kimsin').textContent = KISI[ad].ad; document.body.classList.remove('secim'); hedef.set(kar.am.x, kar.yer.y + 1.3, kar.am.z); kon.az = 0; kon.el = .17; kon.da = 0; kon.db = .24; kon.du = 138; kon.disari = false; dagit(); haber(`${g.liman.ad} limanındayız, kasada ${bic(R.eko.kasa)} sikke var. ${dokun ? 'Liman düğmesiyle' : 'P ile'} liman ekranından iş al.`, 12); }
let cizT = 0, son = 0, dur = false, birikim = 0, ort = 16, olc = 0;
function dongu(t) { if (dur) return; requestAnimationFrame(dongu); const ham = Math.min(250, t - son), e = Math.min(ham / 1000 || 0, .1); son = t; if (hizli && !hizliOlur()) { hizli = false; haber('Limana ya da kayalara yaklaştık, zaman normale döndü.'); } if (!ekran.durdur) birikim += e * (sv.durum === 'uyari' ? .25 : 1); let n = 0; while (birikim >= 1 / 60 && n++ < 5) { sakla(); adim(1 / 60); birikim -= 1 / 60; } if (n > 5) birikim = 0; cizT += ham; if (!ekran.durdur || cizT > 300) { cizT = 0; ciz(Math.max(e, .001), sik(birikim * 60, 0, 1)); }
  ort += (ham - ort) * .05; olc += ham; if (olc > 3000) { olc = 0; if (!ekran.durdur && ort > 24 && S.oran > .75) S.oran = Math.max(.75, S.oran * .8); } } // yavaş cihazda çözünürlük düşer
$('yukle').remove(); document.body.classList.add('hazir'); document.body.classList.toggle('dokun', dokun); kon.du = 190; kon.db = .1; kon.da = 2.2; oyunAc(null, ''); ayarUygula(); addEventListener('resize', ayarUygula); sakla(); bs.ana();
window.oyun = { ekran, menu, hud, dy, bs, O, menuAc, serit, baslat, basaDon, get il() { return il; }, sv, SC, SP, nisan, topaGec, topta, acilYer, set ates(v) { ates = v; }, R, limanAc, limanKapat, get kar() { return kar; }, HEP, tayfa, IST, G, S, g, d, kon, tus, V, sec, gorevAl, yolaCik, adim, ciz, hedef, kok, durdur() { dur = true; }, get pilot() { return pilot; } };
requestAnimationFrame(t => { son = t; dongu(t); });
