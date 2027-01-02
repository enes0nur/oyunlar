/* Arama motorları ve yapay zekâ için tekrar eden parçaları tek kaynaktan üretir:  node araclar/seo.mjs
   - index.html: JavaScript'siz de okunan oyun kartları (GAMES listesinden)
   - *-oyna.html: oyun ve SSS yapısal verisi (sayfada görünen metinden), yayın satırı
   - llms.txt: sitenin kısa özeti
   Tarihler: yayın GAMES'teki releaseDate, güncelleme sitemap.xml'deki lastmod. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://mceson.com/';
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
function write(f, text) {
  const full = path.join(root, f);
  const crlf = fs.existsSync(full) && fs.readFileSync(full, 'utf8').includes('\r\n');
  fs.writeFileSync(full, crlf ? text.replace(/\n/g, '\r\n') : text);
}
// Aranan yer tam bir kez bulunmazsa dosyaya dokunmadan dur.
function swap(text, pattern, value, where) {
  const n = [...text.matchAll(new RegExp(pattern, 'g'))].length;
  if (n !== 1) throw new Error(`${where}: aranan yer ${n} kez bulundu`);
  return text.replace(pattern, () => value);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&').trim();
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const trDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

let home = read('index.html');
const GAMES = new Function('return ' + home.match(/const GAMES = (\[[\s\S]*?\n\]);/)[1])();
const info = new Map(JSON.parse(read('games.json')).map((g) => [g.id, g]));
const map = read('sitemap.xml');
// Ana sayfadaki "Öne Çıkanlar" sırasıyla aynı
GAMES.sort((a, b) => b.featured - a.featured || b.releaseDate.localeCompare(a.releaseDate) || a.title.localeCompare(b.title, 'tr'));

const out = [];
const llms = [];
for (const g of GAMES) {
  const page = g.guideUrl;
  const url = SITE + page;
  const two = info.get(g.slug).players.includes(2);
  const changed = map.match(new RegExp(`<loc>${url}</loc><lastmod>([\\d-]+)</lastmod>`))?.[1];
  if (!changed) throw new Error(`sitemap.xml: ${page} için lastmod yok`);
  let html = read(page);
  const desc = plain(html.match(/<meta name="description" content="([^"]*)"/)[1]);
  const faqHtml = html.match(/<h2>Sıkça sorulan sorular<\/h2>([\s\S]*?)<\/article>/)[1];
  const faq = [...faqHtml.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [plain(m[1]), plain(m[2])]);
  if (!faq.length) throw new Error(`${page}: soru bulunamadı`);
  const org = { '@type': 'Organization', '@id': SITE + '#kurum', name: 'mceson', url: SITE };

  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tarayıcı oyunları', item: SITE },
      { '@type': 'ListItem', position: 2, name: g.title }] },
    { '@type': ['VideoGame', 'WebApplication'], '@id': url + '#oyun', name: g.title, url, description: desc,
      image: SITE + info.get(g.slug).cover, genre: [g.genre, ...g.tags], inLanguage: 'tr',
      gamePlatform: 'Web tarayıcısı', applicationCategory: 'GameApplication', operatingSystem: 'Any',
      playMode: two ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer',
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: two ? 2 : 1 },
      isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'TRY' },
      datePublished: g.releaseDate, dateModified: changed, publisher: org },
    { '@type': 'FAQPage', '@id': url + '#sss', inLanguage: 'tr', mainEntity: faq.map(([q, a]) =>
      ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  html = swap(html, /<script type="application\/ld\+json">.*<\/script>/, `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': graph })}</script>`, page);
  const line = `<p class="tarih">Yayın: <time datetime="${g.releaseDate}">${trDate(g.releaseDate)}</time>. Son güncelleme: <time datetime="${changed}">${trDate(changed)}</time>.</p>`;
  html = html.replace(/\n<p class="tarih">.*<\/p>/, '');
  html = swap(html, /\n\s*<\/article>/, `\n${line}\n    </article>`, page);
  out.push([page, html]);

  llms.push(`- [${g.title}](${url}): ${g.description} Tür: ${[g.genre, ...g.tags].join(', ')}. ${two ? '1 kişilik ya da aynı klavyede 2 kişilik' : '1 kişilik'}.`);
}

const cards = GAMES.map((g) => `          <article class="kart"><div class="kapak"><img src="${g.coverUrl}" alt="" width="800" height="450" loading="lazy" decoding="async"></div><div class="kart-govde"><h3><a href="${g.guideUrl}">${esc(g.title)}</a></h3><p>${esc(g.tagline)}</p><ul class="rozet"><li class="tur">${esc(g.genre)}</li>${g.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div></article>`).join('\n');
home = swap(home, /<!-- kartlar -->[\s\S]*?<!-- \/kartlar -->/, `<!-- kartlar -->\n${cards}\n        <!-- /kartlar -->`, 'index.html');

out.push(['index.html', home], ['llms.txt', `# mceson

> mceson, doğrudan tarayıcıda oynanan ücretsiz 3D Türkçe oyunların sitesidir. İndirme ve üyelik yoktur. Oyunlar bilgisayarda ve telefonda çalışır; ilerleme oyuncunun kendi tarayıcısında saklanır.

Her bağlantı oyunun rehber sayfasıdır: oyunun ne olduğu, nasıl oynandığı, tuşlar ve sıkça sorulan sorular orada yazar. Oyun da aynı sayfadan başlatılır.

## Oyunlar

${llms.join('\n')}

## Site

- [Ana sayfa](${SITE}): oyun listesi, karşılaştırma tablosu ve genel sorular
- [Gizlilik](${SITE}gizlilik.html): saklanan bilgiler ve kullanılan dış hizmetler

İletişim: mcesonsocial@gmail.com, https://www.instagram.com/mcesonsocial/, https://www.youtube.com/@mcesongames
`]);
for (const [f, text] of out) write(f, text);
console.log(out.length + ' dosya yazıldı');
