// Oyunun arayüz metinleri ve verileri: eşyalar, yetenekler, görevler, mektuplar, tayfa, rehber.
/** sarf: alt şeritte kullanılır. tak: gemiye takılır, sürekli etki verir. hediye: tayfaya verilir. tarif: ambardaki maldan üretilir. */
export const ESYA = {
  yama: { ad: 'Balon yaması', tur: 'sarf', fiyat: 45, tarif: { yun: 1 }, aciklama: 'Bir deliği hemen kapatır ve kaçan gazın bir bölümünü geri kazandırır.', nerede: 'Şerit 5' },
  conta: { ad: 'Kazan contası', tur: 'sarf', fiyat: 90, tarif: { cevher: 2 }, aciklama: 'Bozuk kazanı onarır, kızmış kazanı soğutur.', nerede: 'Şerit 6' },
  kanat: { ad: 'Pervane kanadı', tur: 'sarf', fiyat: 130, tarif: { cevher: 1, tahil: 1 }, aciklama: 'Durmuş bir pervaneyi yeniden döndürür.', nerede: 'Şerit 7' },
  buhar: { ad: 'Buhar tüpü', tur: 'sarf', fiyat: 60, tarif: { cevher: 1 }, aciklama: 'Kazan basıncını bir anda 50 artırır. Top için de iyi gelir.', nerede: 'Şerit 8' },
  peksimet: { ad: 'Peksimet', tur: 'hediye', fiyat: 25, tarif: { tahil: 1 }, aciklama: 'Yolda bayatlamaz. Orhan ile Demirhan pek sever.' },
  atki: { ad: 'Yün atkı', tur: 'hediye', fiyat: 95, tarif: { yun: 1 }, aciklama: 'Güverte soğuğuna birebir. Sera ile Talia pek sever.' },
  namlu: { ad: 'Basınç valfi', s: 'valf', tur: 'tak', yer: 'Kazan', tarif: { cevher: 6, parca: 1 }, aciklama: 'Buharı topa boşa harcamadan verir. Top %15 daha çabuk dolar.' },
  ocak: { ad: 'Pirinç pusula', s: 'pusula', tur: 'tak', yer: 'Dümen', tarif: { cevher: 4, parca: 1 }, aciklama: 'Rüzgârı doğru okutur. Gemi %12 daha az kömür yakar.' },
  alet: { ad: 'Çelik çapa', s: 'capa', tur: 'tak', yer: 'Arma', tarif: { cevher: 3, parca: 2 }, aciklama: 'Sarsıntıda gemiyi dengede tutar. Tayfa %15 daha çabuk onarır.' },
  defter: { ad: 'Sinyal feneri', s: 'fener', tur: 'tak', yer: 'Sinyal', tarif: { yun: 3, parca: 1 }, aciklama: 'Limanlar seni uzaktan tanır. İş ücretleri %6 artar.' },
};
export const SARF = ['yama', 'conta', 'kanat', 'buhar'], TAK = ['ocak', 'namlu', 'alet', 'defter'];
export const MALB = { tahil: 'Yaylabaşı’nın teraslarında yetişir. Kandil ile Demirocak hep arar.', yun: 'Yaylabaşı koyunlarından. Hafif, sıcak, iyi para eder.', cevher: 'Demirocak ocaklarından çıkar. Ağırdır ama Kandil’de işlenir.', parca: 'Demirocak ustalarının işi. En değerli yük, korsanın da gözü onda.' };
/** kat: kaçıncı sıra (0..2). Bir dalda 2 puan ikinci, 4 puan üçüncü sırayı açar. */
export const YETENEK = [
  { dal: 'Uçuş', l: [{ id: 'komur', ad: 'Tutumlu ocak', s: 'kazan', n: 3, kat: 0, m: v => `Kömür tüketimi %${v * 6} azalır.` }, { id: 'sogut', ad: 'Serin kazan', s: 'safra', n: 2, kat: 0, m: v => `Zorlanan kazan %${v * 15} daha yavaş ısınır.` }, { id: 'buhar', ad: 'Dolgun basınç', s: 'buhar', n: 3, kat: 1, m: v => `Basınç saniyede ${(v * .4).toLocaleString('tr-TR')} fazla dolar.` }, { id: 'usta', ad: 'Usta kaptan', s: 'dumen', n: 1, kat: 2, m: () => 'Kömür tüketimi %10 daha azalır.' }] },
  { dal: 'Savaş', l: [{ id: 'dolum', ad: 'Çabuk dolum', s: 'top', n: 3, kat: 0, m: v => `Top %${v * 8} daha çabuk dolar.` }, { id: 'onarim', ad: 'Eli çabuk tayfa', s: 'anahtar', n: 3, kat: 0, m: v => `Tayfa %${v * 6} daha hızlı çalışır.` }, { id: 'gaz', ad: 'Perçinli balon', s: 'yama', n: 2, kat: 1, m: v => `Deliklerden kaçan gaz %${v * 15} azalır.` }, { id: 'odul', ad: 'Ödül avcısı', s: 'kurukafa', n: 2, kat: 2, m: v => `Korsan ödülleri %${v * 25} artar.` }] },
  { dal: 'Ticaret', l: [{ id: 'ucret', ad: 'Pazarlık', s: 'sikke', n: 3, kat: 0, m: v => `İş ücretleri %${v * 4} artar.` }, { id: 'komurcu', ad: 'Kömürcü dostu', s: 'kazan', n: 2, kat: 0, m: v => `Kömür %${v * 10} ucuza gelir.` }, { id: 'dost', ad: 'Güler yüz', s: 'el', n: 2, kat: 1, m: v => `Tayfayla dostluk %${v * 25} daha hızlı artar.` }, { id: 'masraf', ad: 'Lonca üyesi', s: 'defter', n: 2, kat: 2, m: v => `Ekip ücreti ve liman parası %${v * 20} azalır.` }] },
];
/** say: ilerleme sayacının adı, n: gereken sayı */
export const GOREV = [
  { id: 'ilk', ad: 'İlk yük', metin: 'Kandil’deki ilan tahtasından bir iş al ve sahibine ulaştır. Limanın adını duyurmanın başka yolu yok.', adim: [{ ad: 'İlan tahtasından iş al', say: 'is', n: 1 }, { ad: 'Bir işi teslim et', say: 'teslim', n: 1 }], odul: { sikke: 60, xp: 60 } },
  { id: 'tayfa', ad: 'Tayfanı tanı', metin: 'Aynı gemide yaşayacaksınız. Güverteyi gez, herkesle iki laf et.', adim: [{ ad: 'Tayfayla konuş', say: 'konus', n: 3 }], odul: { xp: 40, esya: { peksimet: 2 } } },
  { id: 'ada', ad: 'Bulutların üstünde', metin: 'Yaylabaşı’nın terasları ile Demirocak’ın ocaklarını kendi gözünle gör.', adim: [{ ad: 'Yaylabaşı’na var', say: 'yaylabasi', n: 1 }, { ad: 'Demirocak’a var', say: 'demirocak', n: 1 }], odul: { sikke: 120, xp: 90 } },
  { id: 'uret', ad: 'Eldeki ile yetin', metin: 'Talia’nın tezgâhı boş duruyor. Ambardaki maldan işe yarar bir şey çıkar.', adim: [{ ad: 'Tezgâhta üretim yap', say: 'uret', n: 1 }], odul: { xp: 50, esya: { buhar: 1 } } },
  { id: 'korsan', ad: 'Kırık Geçit', metin: 'Demirocak’a giden kısa yolu korsanlar tutmuş. Geçitten geç ve onlara topun sesini duyur.', adim: [{ ad: 'Korsan düşür', say: 'korsan', n: 3 }], odul: { sikke: 200, xp: 140, esya: { yama: 2 } } },
  { id: 'yolcu', ad: 'Güler yüzlü gemi', metin: 'Yolcular gemiyi birbirine anlatır. Yirmi beş kişiyi sağ salim indir.', adim: [{ ad: 'Yolcu indir', say: 'yolcu', n: 25 }], odul: { sikke: 150, xp: 110 } },
  { id: 'foto', ad: 'Hatıra', metin: 'Bu gökyüzü unutulmaz ama fotoğrafı da olsun.', adim: [{ ad: 'Fotoğraf çek (O)', say: 'foto', n: 3 }], odul: { xp: 40 } },
  { id: 'usta', ad: 'Donanımlı gemi', metin: 'Tezgâhta kalıcı bir parça üret ve gemiye tak.', adim: [{ ad: 'Gemiye parça tak', say: 'tak', n: 1 }], odul: { sikke: 180, xp: 130 } },
  { id: 'lonca', ad: 'Lonca’nın gözdesi', metin: 'Yüz elli sandık taşı, Lonca adını duvara yazsın.', adim: [{ ad: 'Sandık taşı', say: 'sandik', n: 150 }], odul: { sikke: 400, xp: 250 } },
];
export const TAYFA = {
  sera: { rol: 'Seyrüsefer ve dümen', dogum: 6, yas: 27, sever: 'atki', bio: 'Haritaları ezbere çizer, rüzgârı yüzünde okur. Kandil’de bir fenerci ailesinin en küçüğü. Acelesi hep vardır.', laf: [['Rüzgâr batıdan. Yükseldikçe sertleşir, alçakta kalırsan kömürden kazanırsın.', 'Yol açıkken konuşmak ne güzel. Kırık Geçit’te bu kadar sakin olamayacağım.'], ['Bir gün bulutların altını da çizeceğim. Kimse inmedi diye yok sayamayız.', 'Keçi Sırtı’nın doğu ucunda bir boşluk var. Haritaya ilk ben koydum.'], ['Bu gemiye bindiğim gün fenerin ışığı peşimden geldi sanmıştım. Meğer ay doğuyormuş.']] },
  demirhan: { rol: 'Kazan dairesi', dogum: 12, yas: 46, sever: 'peksimet', bio: 'Demirocak’ta otuz yıl ocak yaktı. Kazanın sesinden derdini anlar. Az konuşur, konuşunca doğru söyler.', laf: [['Kazan iyi. Zorlarsan küser, dinlersen seni taşır.', 'K’ye basınca duyduğun ses öfkedir. Uzun basma.'], ['Rıza Usta’nın ocağında çıraktım. Hâlâ benden iyi vurur örse.', 'Boğazım kurudu. Peksimet olsa…'], ['Oğlum olsa bu gemide büyütürdüm.']] },
  talia: { rol: 'Arma ve atölye', dogum: 19, yas: 29, sever: 'atki', bio: 'İpte yürür, düğümde yanılmaz. Balonun her dikişini kendi elleriyle attı. Yükseklikten değil, sıkılmaktan korkar.', laf: [['Balonu yamamak kolay. Zor olan, delindiğini herkesten önce duymak.', 'Halat bağlarlarsa küpeşteye koşarım, sen dümeni bırakma.'], ['Tezgâha malzeme getir, sana neler yaparım bir gör.', 'Yaylabaşı yünü olmasa bu balon çoktan delik deşikti.'], ['Düşmekten korkmuyorum. Sizsiz kalkmaktan korkuyorum.']] },
  orhan: { rol: 'Sinyal ve yolcular', dogum: 25, yas: 34, sever: 'peksimet', bio: 'Eski liman memuru. Bayrakla konuşur, çocukları güldürür. Topun başına geçince bambaşka biri olur.', laf: [['Yolcuların keyfi yerinde. Kayaya sürtmezsen öyle kalır.', 'Limana bayrakla selam verdim, bu akşam bizi bekliyorlar.'], ['Topla aram iyi ama sen nişan alınca daha çabuk bitiyor.', 'Memurken her gün gemi sayardım. Şimdi bizi sayıyorlar.'], ['Masama dönsem üç gün dayanamam artık.']] },
};
export const RUTBE = [[0, 'Yeni tanıdık', ''], [20, 'Yol arkadaşı', 'İşini %5 daha hızlı yapar.'], [45, 'Dost', 'İşini %10 daha hızlı yapar.'], [75, 'Can yoldaşı', 'İşini %15 daha hızlı yapar.']];
export const REHBER = [
  ['Yola çıkmak', 'pano', 'P ile liman ekranını aç. İlan tahtasından iş al, gideceğin limanı seç, sonra “Kendim uçurayım” ya da “uçursun” de. Tayfa uçururken gemiyi gezebilirsin.'],
  ['Dümen', 'dumen', 'W ve S makine telgrafını, A ve D dümeni çevirir. Boşluk yükseltir, Shift alçaltır. C gemiyi dışarıdan gösterir. Limana 700 metre kala F ile yanaş.'],
  ['Kömür ve basınç', 'kazan', 'Hız arttıkça kömür çok daha hızlı biter. Savaşta top da kazan basıncı harcar. K kazanı zorlar: basınç dolar ama kazan kızar.'],
  ['Korsanlar', 'kurukafa', 'Kırık Geçit kısa ama tehlikelidir. 1 ile topa geç, halkayı turuncu kareye getir ve ateş et. Kancacı halat atarsa Talia keser. Önce onu vur.'],
  ['Balon', 'yama', 'Delik gaz kaçırır, gemi alçalır. Talia yamar, sen de şeritteki yamayı kullanabilirsin. Çok alçalırsan X ile sandık, B ile safra at.'],
  ['Ticaret', 'sikke', 'Ucuza al, arandığı yerde sat. Aldıkça pahalanır, sattıkça ucuzlar. Her yedinci gün Lonca günüdür: işler %10 fazla öder.'],
  ['Tayfa', 'el', 'G ile konuş, hediye ver, taş kâğıt makas oyna. Dostluk arttıkça işlerini daha hızlı yaparlar. Doğum gününde verilen hediye iki kat sayılır.'],
  ['Seviye ve yetenek', 'yildiz', 'Teslimat, korsan ve görevler deneyim verir. Her seviyede bir yetenek puanı kazanırsın.'],
];
export const YUKLEME = ['Kandil, adını gece sisinde yolu gösteren büyük fenerinden alır.', 'Yanına fazladan bir balon yaması al. Geçitte bir tane hiç yetmez.', 'Acil işler iki kattan fazla öder ama yedi dakikada varman gerekir.', 'Rüzgâr batıdan eser ve yükseldikçe sertleşir.', 'Demirhan’a peksimet ver. Teşekkür etmez ama sever.', 'Makine parçası Demirocak’ta ucuz, Yaylabaşı’nda pahalıdır.'];
export const YENILIK = [['25 Aralık 2026', ['Arayüz baştan yenilendi: başlangıç ekranı, beş kayıt yuvası, ayarlar, duraklatma.', 'Sekiz bölümlü oyun menüsü: ambar, karakter, görevler, el kitabı, tayfa, harita, takvim, albüm.', 'Liman dükkâna dönüştü: ilanlar, pazar, tezgâh ve posta.', 'Tayfayla konuşma, hediye, taş kâğıt makas ve dostluk.', 'Seviye, yetenekler, görevler, siparişler ve üretim.', 'Kırık Geçit’te korsan savaşı.']]];
export const EMEK = [['Poyraz', 'Tek kişilik zeplin oyunu denemesi'], ['Fikir ve yönetim', 'Enes'], ['Arayüz tasarımı ve simgeler', 'Gemini'], ['Oyun tasarımı ve kod', 'Claude'], ['Hareket kayıtları', 'The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.'], ['Kullanılan yazılımlar', 'three.js, Jolt Physics'], ['Yazı tipleri', 'Rubik, Nunito, Patrick Hand, Barlow Condensed']];
