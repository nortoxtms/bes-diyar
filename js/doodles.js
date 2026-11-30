/* ============================================================
   BEŞ DİYAR — Okul defteri süsleri
   Kurşun kalem karalamalar, minik el yazısı notlar, silgi izleri.
   Her ekran için tohumlu (seed) rastgele yerleşim: aynı ekran hep aynı
   görünür, farklı ekranlar farklı görünür. Soluk tutulur ki yazılar okunsun.
   ============================================================ */

const GRAPHITE = '#4f4a57';
const BALLPOINT = '#2f56b5';

/* Her karalama yaklaşık 48x48'lik bir kutuda çizilir */
const DOODLES = [
  // savaşan iki stickman
  { w: 56, h: 44, d: 'M12 8a4 4 0 1 0 .1 0M12 12v14M12 16l-6 5M12 16l9-3M12 26l-5 9M12 26l5 9M21 13l7-8M44 8a4 4 0 1 0 .1 0M44 12v14M44 16l6 5M44 16l-9-1M44 26l-5 9M44 26l5 9M35 15l-6-9' },
  // yıldız
  { w: 40, h: 40, d: 'M20 3l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z' },
  // kalp
  { w: 40, h: 36, d: 'M20 33C5 23 3 12 11 8c5-2 8 1 9 5 1-4 4-7 9-5 8 4 6 15-9 25z' },
  // XOX
  { w: 44, h: 44, d: 'M15 4v36M29 4v36M4 15h36M4 29h36M6 6l6 6M12 6l-6 6M33 19a3.5 3.5 0 1 0 .1 0M18 32l6 6M24 32l-6 6M33 33a3.5 3.5 0 1 0 .1 0' },
  // küp
  { w: 40, h: 44, d: 'M6 13l14-8 14 8v17l-14 8-14-8zM6 13l14 8 14-8M20 21v17' },
  // kıvrık ok
  { w: 50, h: 34, d: 'M4 30C14 10 30 6 44 12M37 6l7 6-8 4' },
  // spiral
  { w: 40, h: 40, d: 'M20 20m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-9 0a8 8 0 1 1 15 0a12 12 0 1 1-21 0a15 15 0 1 1 27 0' },
  // güneş
  { w: 44, h: 44, d: 'M22 22m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M22 3v6M22 35v6M3 22h6M35 22h6M8 8l4 4M32 32l4 4M8 36l4-4M32 12l4-4' },
  // bulut + şimşek
  { w: 50, h: 46, d: 'M10 22a7 7 0 0 1 8-9 9 9 0 0 1 17 1 6 6 0 0 1 4 11H12a6 6 0 0 1-2-3zM26 26l-5 9h6l-4 9' },
  // gülen surat
  { w: 40, h: 40, d: 'M20 20m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0M14 16v3M26 16v3M12 24q8 8 16 0' },
  // kılıç
  { w: 24, h: 52, d: 'M12 2l4 6v26h-8V8zM3 34h18M12 34v10M12 48m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0' },
  // taç
  { w: 46, h: 32, d: 'M5 26l-1-18 10 9 9-14 9 14 10-9-1 18zM5 26h37' },
  // çiçek
  { w: 40, h: 48, d: 'M20 18m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M20 10c-4-8 4-8 0 0M28 18c8-4 8 4 0 0M20 26c4 8-4 8 0 0M12 18c-8 4-8-4 0 0M20 26v20M20 38c-6-4-10 0-10 0M20 34c6-4 10 0 10 0' },
  // zikzak karalama
  { w: 54, h: 20, d: 'M2 14l6-10 6 12 6-12 6 12 6-12 6 12 6-12 6 10' },
  // taralı kutu
  { w: 40, h: 34, d: 'M4 4h32v26H4zM4 12l8-8M4 20l16-16M4 28l24-24M10 30l26-26M18 30l18-18M26 30l10-10' },
  // el sallayan stickman + balon
  { w: 54, h: 50, d: 'M12 18a4 4 0 1 0 .1 0M12 22v14M12 26l-6 5M12 26l6-7M12 36l-5 9M12 36l5 9M24 4h24v12H32l-4 5v-5h-4z' },
  // roket
  { w: 30, h: 50, d: 'M15 3c8 8 8 22 4 30h-8c-4-8-4-22 4-30zM11 33l-6 7v-9M19 33l6 7v-9M15 14m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13 40l2 6 2-6' },
  // daire içinde 5 (oyun logosu karalaması)
  { w: 40, h: 40, d: 'M20 4l15 11-6 18H11L5 15z' , text: { x: 15, y: 26, s: 14, v: '5' } },
];

/* Kenar notları (dile göre) */
const NOTES = {
  en: ['math hw p.42', "don't forget gym!", 'Mazhar > all', 'test on fri!!', 'so boring...', '5 realms 4ever', 'GG', 'lvl 99 me', 'who wins? → me', 'draw more stickmen', 'x² + y² = ?', 'call mom', 'TODO: win'],
  tr: ['mat ödevi s.42', 'beden eğitimi unutma!', 'Mazhar > hepsi', 'cuma sınav!!', 'sıkıldım...', '5 diyar 4ever', 'GG', 'lvl 99 ben', 'kim kazanır? → ben', 'daha çok stickman çiz', 'x² + y² = ?', 'anneyi ara', 'yapılacak: kazan'],
};

function rngSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

/* Ekran için karalama katmanı (SVG metni) */
/* Ekrandaki yazı, buton, kart gibi içerik alanları: karalamalar bunların üstüne konmaz */
const BLOCK_SEL = 'button, h1, h2, p, label, input, .topbar, .brandrow, .hero-card, .hero-cap, .notes, .deckline, .bottomnav, .panel, .meter, .deckgrid, .collgrid, .fchips, .packbig, .odds, .quests, .statgrid, .qrbox, .roomcode, .status, .steps, .b-bar, .slot, .vs, .hand, .b-status, .rhist, .stack, .codeform';
function blockedBoxes() {
  const app = document.getElementById('app');
  const scr = document.getElementById('screen');
  if (!app || !scr) return [];
  const A = app.getBoundingClientRect();
  const out = [];
  scr.querySelectorAll(BLOCK_SEL).forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < A.top || r.top > A.bottom) return;
    // metni sonradan değişen satırlar (durum, açıklama) baştan tam genişlikte sayılır
    if (el.matches('.b-status, .status, .hero-cap, .deckline')) { out.push({ x: 0, y: r.top - A.top - 6, w: A.width, h: r.height + 12 }); return; }
    out.push({ x: r.left - A.left - 4, y: r.top - A.top - 4, w: r.width + 8, h: r.height + 8 });
  });
  return out;
}

function doodleLayer(screen, w, h, blocked = []) {
  const rnd = rngSeed(screen + ':' + LANG);
  const R = (a, b) => a + rnd() * (b - a);
  const dense = screen === 'battle' ? 7 : screen === 'home' ? 11 : 12;
  const boxes = blocked.slice();
  const fits = (x, y, bw, bh) => x > 14 && y > 2 && x + bw < w - 2 && y + bh < h - 2 && !boxes.some(b => x < b.x + b.w + 6 && x + bw + 6 > b.x && y < b.y + b.h + 6 && y + bh + 6 > b.y);
  let out = '';
  // silgi izleri
  for (let i = 0; i < 3; i++) {
    out += `<ellipse cx="${R(30, w - 30).toFixed(0)}" cy="${R(60, h - 60).toFixed(0)}" rx="${R(22, 46).toFixed(0)}" ry="${R(8, 16).toFixed(0)}" fill="url(#smudge)" transform="rotate(${R(-25, 25).toFixed(0)})"/>`;
  }
  // karalamalar: yarısı kenar şeritlerinde, yarısı serbest
  // tekrarsız seçim: kütüphane karıştırılır, sırayla kullanılır (bitince yeniden karışır)
  let bag = [];
  const nextDoodle = () => {
    if (!bag.length) { bag = DOODLES.slice(); for (let k = bag.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } }
    return bag.pop();
  };
  let d = nextDoodle();
  for (let i = 0, tries = 0; i < dense && tries < 400; tries++) {
    if (tries && tries % 25 === 0) d = nextDoodle(); // sığmayan karalamada takılı kalma
    const sc = tries > 60 ? R(0.5, 0.8) : R(0.7, 1.15), bw = d.w * sc, bh = d.h * sc;
    const edge = rnd() < 0.55;
    const x = edge ? (rnd() < 0.5 ? R(18, Math.min(70, w * 0.18)) : R(w - Math.min(90, w * 0.22), w - bw - 4)) : R(18, w - bw - 4);
    const y = R(8, h - bh - 8);
    if (!fits(x, y, bw, bh)) continue;
    boxes.push({ x, y, w: bw, h: bh });
    const rot = R(-18, 18).toFixed(1);
    const op = R(0.2, 0.32).toFixed(2);
    const col = rnd() < 0.15 ? BALLPOINT : GRAPHITE;
    const tx = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot} ${(bw / 2).toFixed(1)} ${(bh / 2).toFixed(1)}) scale(${sc.toFixed(2)})`;
    // kalem hissi: aynı çizgiyi hafif kaydırıp iki kez çiz
    out += `<g transform="${tx}" opacity="${op}" stroke="${col}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${d.d}" stroke-width="1.5"/><path d="${d.d}" stroke-width=".8" transform="translate(.8 .6)" opacity=".6"/>
      ${d.text ? `<text x="${d.text.x}" y="${d.text.y}" font-family="Kalam, cursive" font-size="${d.text.s}" fill="${col}" stroke="none">${d.text.v}</text>` : ''}</g>`;
    i++;
    d = nextDoodle();
  }
  // minik notlar
  const notes = (NOTES[LANG] || NOTES.en).slice();
  const nNotes = screen === 'battle' ? 2 : 4;
  for (let i = 0, tries = 0; i < nNotes && tries < 200; tries++) {
    const txt = notes.splice(Math.floor(rnd() * notes.length), 1)[0];
    if (!txt) break;
    const fs = R(11, 14);
    const bw = txt.length * fs * 0.5, bh = fs + 4;
    const x = R(18, w - bw - 6), y = R(20, h - 20);
    if (!fits(x, y - bh, bw, bh)) { notes.push(txt); continue; }
    boxes.push({ x, y: y - bh, w: bw, h: bh });
    const col = rnd() < 0.5 ? BALLPOINT : GRAPHITE;
    out += `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-family="'Patrick Hand', cursive" font-size="${fs.toFixed(1)}" fill="${col}" opacity="${R(0.3, 0.42).toFixed(2)}" transform="rotate(${R(-9, 9).toFixed(1)} ${x.toFixed(0)} ${y.toFixed(0)})">${txt}</text>`;
    // bazı notların altı karalanır
    if (rnd() < 0.4) out += `<path d="M${x.toFixed(0)} ${(y + 3).toFixed(0)} q${(bw / 2).toFixed(0)} 3 ${bw.toFixed(0)} -1" stroke="${col}" stroke-width="1.2" fill="none" opacity=".3" transform="rotate(${R(-9, 9).toFixed(1)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    i++;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="smudge"><stop offset="0" stop-color="#6b6470" stop-opacity=".1"/><stop offset="1" stop-color="#6b6470" stop-opacity="0"/></radialGradient></defs>${out}</svg>`;
}

function renderDoodles(screen) {
  const el = document.getElementById('doodles');
  const app = document.getElementById('app');
  if (!el || !app) return;
  // içerik yerleştikten sonra ölç (fontlar ve animasyonlar otursun)
  const draw = () => { el.innerHTML = doodleLayer(screen, app.clientWidth, app.clientHeight, blockedBoxes()); };
  draw();
  clearTimeout(renderDoodles.t);
  renderDoodles.t = setTimeout(draw, 450);
}
