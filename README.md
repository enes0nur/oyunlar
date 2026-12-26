# Oyunlar

Tarayıcıda oynanan oyunların sitesi: https://mceson.com/

## Yeni oyun eklemek

1. Oyunu kendi klasörüne koy: `yeni-oyun/index.html`
2. 16:9 kapak görselini `img/` klasörüne koy (örneğin 1280x720): `img/yeni-oyun.jpg`
3. `games.json` dosyasına bir kayıt ekle. Kayıtların arasına virgül koymayı unutma:

```json
{
  "id": "yeni-oyun",
  "title": "Yeni Oyun",
  "description": "Oyunu bir iki cümleyle anlat.",
  "url": "yeni-oyun/",
  "cover": "img/yeni-oyun.jpg",
  "category": "Bulmaca",
  "devices": ["bilgisayar", "telefon"],
  "players": [1],
  "controls": [["Fare", "parçayı sürükle"]]
}
```

4. Google için oyuna bir tanıtım sayfası yap: `tek-nefes-oyna.html` dosyasını `yeni-oyun-oyna.html` adıyla kopyala, yazıları değiştir. `games.json` kaydına `"page": "yeni-oyun-oyna.html"` ekle.
5. Bu sayfanın adresini `sitemap.xml` dosyasına, kartını da `index.html` içindeki kart listesine ekle. Oyunun kendi `index.html` dosyasında `canonical` bu sayfayı göstersin.

- Oyunlar sitede dosyadaki sırayla görünür.
- `devices` içinde `"telefon"` yoksa telefondan girenlere uyarı çıkar.
- Arama ve filtreler 6 oyundan sonra kendiliğinden görünür (`app.js` içindeki `FILTERS_FROM`).

Yazı tipi: Pixelify Sans (SIL Open Font License 1.1).
