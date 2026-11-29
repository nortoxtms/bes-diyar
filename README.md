# Beş Diyar — Stickman Kart Düellosu (demo)

Tarayıcıda çalışan mobil kart oyunu. Kurulum/derleme yok: düz HTML + JS + SVG.

## Oyun kuralları (şu anki hali)
- 10 kartlık deste, kartların toplam gücü (can + saldırı) **≤ 50**.
- Her oyuncunun **5 canı** var. Her tur desteden **3 kart** çekilir, **1'i şampiyon** seçilir.
- Şampiyonlar **sırayla** vuruşur (saldırısı yüksek olan önce, eşitse yazı-tura), biri düşene kadar.
- Düşen şampiyonun sahibi 1 can kaybeder. Öldüren vuruştaki taşan hasar kadar **altın** kazanılır.
- Paket = 3 kart. Oranlar: Legendary %0,8 · Epic %9,2 · Rare %15 · Uncommon %42,5 · Common %32,5.
- Başlangıçta 5 hediye paket; "Ücretsiz paket (demo)" butonu sınırsız paket verir.

## 5 aile × 10 karakter
Ateş (Kor Dağları), Yıldırım (Fırtına Zirvesi), Rüzgar (Fısıltı Ormanı), Su (Derin Mercan), Toprak (Taş Yürek).
Her ailede 1 Legendary, 2 Epic, 3 Rare, 2 Uncommon, 2 Common. Tüm veri: `js/data.js`.
Tüm kartları görmek için: `gallery.html`.

## Evde iki telefonla test
Arkadaşla oyun P2P (WebRTC, PeerJS) — iki telefonun da internete bağlı olması gerekir.

**A) Bilgisayardan (aynı Wi-Fi):**
```
python -m http.server 8765
```
Telefonlardan `http://<bilgisayarın-IP>:8765` aç. Biri "OYNA → Arkadaşınla · Oda kur" der,
diğeri QR'ı kamerayla okutur ya da 4 harflik kodu girer.

**B) GitHub Pages (her yerden):** Repo'yu GitHub'a koyup Pages'i açınca
`https://<kullanıcı>.github.io/<repo>/` linki iki telefonda da çalışır.

## Dosyalar
- `js/data.js` — aileler, rarity oranları, 50 karakter
- `js/art.js` — stickman kart çizim motoru (SVG)
- `js/game.js` — maç motoru, bot, otomatik deste
- `js/net.js` — QR/kod ile P2P bağlantı
- `js/ui.js` — ekranlar (ana üs, paketler, deste, savaş…)
- `css/style.css` — görünüm
