# Oyunlar

Tarayıcıda oynanan oyunların sitesi: https://mceson.com/

## Yeni oyun eklemek

1. Oyunu kendi klasörüne koy: `yeni-oyun/index.html`
2. 16:9 kapak görselini `img/` klasörüne koy (örneğin 1280x720): `img/yeni-oyun.jpg`
3. `index.html` dosyasının başındaki `GAMES` listesine bir kayıt ekle. Tür ve etiket filtreleri kendiliğinden oluşur:

```json
{
  "slug": "yeni-oyun",
  "title": "Yeni Oyun",
  "tagline": "Kartta görünen tek cümle.",
  "description": "Oynatıcı ekranında görünen açıklama.",
  "genre": "Bulmaca",
  "tags": ["3D"],
  "controls": [["Fare", "parçayı sürükle"]],
  "mobileFriendly": true,
  "coverUrl": "img/yeni-oyun.jpg",
  "gameUrl": "yeni-oyun/",
  "guideUrl": "yeni-oyun-oyna.html",
  "featured": false,
  "releaseDate": "2027-01-15"
}
```

   Tanıtım sayfaları `games.json` dosyasını okur. Oyunu oraya da ekle (var olan bir kaydı kopyala).
4. Google için oyuna bir tanıtım sayfası yap: `tek-nefes-oyna.html` dosyasını `yeni-oyun-oyna.html` adıyla kopyala, yazıları değiştir. `games.json` kaydına `"page": "yeni-oyun-oyna.html"` ekle.
5. Bu sayfanın adresini `sitemap.xml` dosyasına ekle, `index.html` sonundaki "Oyunları tanı" bölümüne kısa bir yazı koy. Oyunun kendi `index.html` dosyasında `canonical` bu sayfayı göstersin.

6. Küçük kapağı `img/kart/yeni-oyun.webp` olarak koy (800x450). Sonra `node araclar/seo.mjs` çalıştır: ana sayfanın düz HTML kartlarını, tanıtım sayfalarının yapısal verisini ve `llms.txt` dosyasını üretir. Bir tanıtım sayfasının yazısı değişince `sitemap.xml` tarihini güncelleyip yine çalıştır.

- Üstteki vitrin için `GAMES` kaydına `scenes` (geniş görseller, 1600x750 WebP) ve `theme` (renkler, köşe, hava) ekle; yoksa kapak ve koyu tema kullanılır. Oyunların kalma süresi `SLIDE_MS`. Aynı renkleri `style.css` başına da yaz.
- `previewUrl`: kartın üstüne gelince oynayan sessiz MP4 (640x360, 4-5 saniye, `img/oynanis/`). Yoksa kapak kalır.
- Paylaşılan bağlantı: `https://mceson.com/#oyun=yeni-oyun`
- `mobileFriendly: false` olan oyunda telefondan girenlere uyarı çıkar.
- Kapak yoksa ya da yüklenmezse yerine çizim görünür. Hızlı açılması için 800x450 WebP önerilir (`img/kart/`).

Yazı tipleri: oyun adlarındaki yazılar `index.html` içine gömülüdür (yalnız kullanılan harfler). Metinler: Atkinson Hyperlegible Next (SIL Open Font License 1.1, `yazi/`).
