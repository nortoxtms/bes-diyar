# Beş Diyar — Stickman Kart Düellosu (demo)

Tarayıcıda çalışan mobil kart oyunu. Kurulum/derleme yok: düz HTML + JS + SVG.
Canlı: https://nortoxtms.github.io/bes-diyar/

## Oyun kuralları (şu anki hali)
- 10 kartlık deste, kartların toplam gücü (can + saldırı) **≤ 50**.
- Her oyuncunun **5 canı** var. Her tur desteden **3 kart** çekilir, **60 saniye** içinde **1'i şampiyon** seçilir
  (süre dolarsa otomatik seçilir).
- Maç başında **yazı-tura** (üstünde öpücük gönderen stickman); kazanan 1. turda önce vurur, sonra sıra **her tur değişir**. Tur içinde şampiyonlar biri düşene kadar sırayla vuruşur.
- **Element döngüsü:** Su › Ateş › Rüzgar › Toprak › Yıldırım › Su. Üstün taraf her vuruşta **+1 hasar** verir.
- Seçim sırasında bu tur kimin önce vuracağı gösterilir.
- Düşen şampiyonun sahibi 1 can kaybeder. Öldüren vuruştaki taşan hasar kadar **altın** kazanılır.
- Paket = 3 kart. Oranlar: Legendary %0,8 · Epic %9,2 · Rare %15 · Uncommon %42,5 · Common %32,5.
- Başlangıçta 5 hediye paket; "Ücretsiz paket (demo)" butonu sınırsız paket verir.
- Dükkân: 20 altın = 1 paket.

## Sayaç, müzik, sesler
- 30 sn altı sarı, 10 sn altı turuncu (nabız), 5 sn altı kırmızı (yanıp sönen) ışık.
- Seçim müziği süre ilerledikçe katman ekleyip zirveye çıkar; tur bitince filtreyle süzülüp dövüş müziğine geçer.
- Vuruş, savrulma, KO, altın, paket ve zafer/yenilgi efektleri. Hepsi Web Audio ile kodla üretilir (ses dosyası yok).

## Dil
Varsayılan İngilizce; üst bardaki EN/TR butonu ya da profilden Türkçe seçilebilir. Metinler: `js/i18n.js`.

## 5 aile × 10 karakter
Ateş, Yıldırım, Rüzgar, Su, Toprak. Her ailede 1 Legendary, 2 Epic, 3 Rare, 2 Uncommon, 2 Common.
Tüm veri: `js/data.js` (TR) + `js/i18n.js` (EN). Tüm kartları görmek için: `gallery.html`.

## Evde iki telefonla test
Arkadaşla oyun P2P (WebRTC, PeerJS) — iki telefonun da internete bağlı olması gerekir.
Canlı linki iki telefonda aç → biri "Play → With a friend · Host", diğeri QR'ı kamerayla okutur ya da kodu girer.

## Dosyalar
- `js/data.js` — aileler, rarity oranları, 50 karakter
- `js/i18n.js` — dil sistemi + İngilizce kart metinleri
- `js/art.js` — stickman kart çizim motoru (SVG)
- `js/game.js` — maç motoru, sayaç koruması, bot, otomatik deste
- `js/net.js` — QR/kod ile P2P bağlantı
- `js/audio.js` — müzik ve efekt sentezi
- `js/ui.js` — ekranlar (ana üs, paketler, deste, savaş…)
- `css/style.css` — defter sayfası görünümü
