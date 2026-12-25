// Beş kayıt yuvası ve ayarlar; hepsi bu tarayıcıda durur. İlk yuva, eski tek kaydın yeridir.
const AD = i => `poyraz-tayfa-${i}`; let yuva = 1;
const oku = a => { try { return JSON.parse(localStorage.getItem(a)); } catch { return null; } }, yaz = (a, v) => { try { localStorage.setItem(a, JSON.stringify(v)); return true; } catch { return false; } };
export const YUVA = [1, 2, 3, 4, 5], kayitOku = i => { const k = oku(AD(i)); return k?.eko ? k : null; }, kayitSil = i => { try { localStorage.removeItem(AD(i)); localStorage.removeItem(`poyraz-foto-${i}`); localStorage.removeItem(`poyraz-gun-${i}`); } catch { /* depo kapalı */ } };
export const yuvaSec = i => { yuva = i; }, yuvaNo = () => yuva, sonYuva = () => YUVA.filter(kayitOku).sort((a, b) => (kayitOku(b).zaman ?? 0) - (kayitOku(a).zaman ?? 0))[0] ?? null;
export const kaydet = v => yaz(AD(yuva), { ...v, zaman: Date.now() });
/** Her varışta o günün kaydı ayrıca saklanır; son altı gün durur */
export const gunOku = i => oku(`poyraz-gun-${i}`) ?? [], gunYaz = v => yaz(`poyraz-gun-${yuva}`, [{ ...v, zaman: Date.now() }, ...gunOku(yuva).filter(k => k.il?.gun !== v.il?.gun && (k.il?.gun ?? 0) < (v.il?.gun ?? 0))].slice(0, 6));
export const fotoOku = () => oku(`poyraz-foto-${yuva}`) ?? [], fotoYaz = f => yaz(`poyraz-foto-${yuva}`, f);
const VARSAYILAN = { kx: 1, ky: 1, tersX: false, tersY: false, oto: 1, ipucu: true, tuslar: true, coz: 1, golge: true, boy: 1, ses: .6, efekt: .8, ortam: .5 };
export const ayar = { ...VARSAYILAN, ...oku('poyraz-ayar') }, ayarYaz = () => yaz('poyraz-ayar', ayar), ayarSifirla = () => { Object.assign(ayar, VARSAYILAN); };
