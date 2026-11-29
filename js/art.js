/* ============================================================
   BEŞ DİYAR — Stickman kart çizim motoru (saf SVG)
   Her karakter bir "tarif"ten (data.js → art) çizilir:
   iskelet (poz + yapı) + başlık + el eşyaları + ekstralar.
   Her katman önce kalın kağıt rengiyle (halo), sonra mürekkeple
   çizilir → sticker gibi net bir dış çizgi.
   ============================================================ */

const INK = '#16121b';
const PAPER = '#fff8ea';
const METAL = '#e3e9f0';
const METAL_D = '#9aa5b2';
const WOOD = '#9b6a3d';
const GOLD = '#ffcf40';
const BONE = '#efe5cf';

const r1 = n => Math.round(n * 10) / 10;

function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/* ---------- çizim yardımcıları (c = bağlam: halo mu, renkler) ---------- */
const W = (c, w) => r1(c.h ? w + c.hw : w);
const Fi = (c, f) => (f === 'none' ? 'none' : c.h ? PAPER : f);
const St = (c, col) => (c.h ? PAPER : col);
const ln = (c, x1, y1, x2, y2, w) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke-width="${W(c, w ?? c.bw)}"/>`;
const pg = (c, pts, w, fill) => `<polygon points="${pts}" stroke-width="${W(c, w)}" fill="${Fi(c, fill)}"/>`;
const pa = (c, d, w, fill = 'none') => `<path d="${d}" stroke-width="${W(c, w)}" fill="${Fi(c, fill)}"/>`;
const ci = (c, x, y, r, w, fill = 'none') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" stroke-width="${W(c, w)}" fill="${Fi(c, fill)}"/>`;
const elp = (c, x, y, rx, ry, w, fill, rot = 0) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" stroke-width="${W(c, w)}" fill="${Fi(c, fill)}"${rot ? ` transform="rotate(${rot} ${r1(x)} ${r1(y)})"` : ''}/>`;
const G = (x, y, a, inner) => `<g transform="translate(${r1(x)},${r1(y)}) rotate(${r1(a)})">${inner}</g>`;
const glow = (c, x, y, r, fam) => (c.h ? '' : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="url(#glow-${fam})" stroke="none"/>`);
/* renkli iç çizgi (sadece normal geçişte) */
const accent = (c, d, col, w) => (c.h ? '' : `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none"/>`);

/* ---------- element sembolleri (kalkan amblemi, mühür, filtre) ---------- */
const GLYPH = {
  fire: 'M0,-10 C5,-5 9,0 6,6 C4,10 -4,10 -6,6 C-8,2 -6,-2 -3,-4 C-3,-1 -1,1 1,1 C2,-3 1,-7 0,-10 Z',
  lightning: 'M2,-11 L-6,1 L-1,1 L-3,11 L6,-2 L1,-2 L4,-11 Z',
  wind: 'M-9,-2 C-9,-9 3,-11 7,-5 C10,0 5,5 0,3 C-3,2 -3,-2 0,-2 M-10,4 L6,4 M-7,8 L3,8',
  water: 'M0,-11 C4,-5 8,-1 8,3 C8,8 4,11 0,11 C-4,11 -8,8 -8,3 C-8,-1 -4,-5 0,-11 Z',
  earth: 'M-11,8 L-4,-5 L0,1 L4,-8 L11,8 Z',
};
function glyph(fam, x, y, s, fill, stroke = 'none', sw = 0) {
  const open = fam === 'wind';
  return `<path d="${GLYPH[fam]}" transform="translate(${r1(x)},${r1(y)}) scale(${s})" fill="${open ? 'none' : fill}" stroke="${open ? fill : stroke}" stroke-width="${open ? 2.6 : sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/* ---------- iskelet ---------- */
const BUILDS = {
  normal: { s: 1.0,  bw: 7,  sx: 0,  hr: 14, gy: 304 },
  slim:   { s: 1.03, bw: 6,  sx: 0,  hr: 13, gy: 304 },
  heavy:  { s: 1.12, bw: 10, sx: 15, hr: 12, gy: 306, C: [0, -136], H: [0, -72], legX: 1.3 },
  titan:  { s: 1.2,  bw: 11, sx: 19, hr: 13, gy: 316, C: [0, -142], S: [0, -126], H: [0, -72], legX: 1.4 },
  tiny:   { s: 0.96, bw: 8,  sx: 0,  hr: 17, gy: 302 },
};
const BASE = { C: [0, -146], S: [0, -124], H: [0, -74], legs: { lK: [-11, -38], lF: [-20, 0], rK: [11, -38], rF: [20, 0] } };
const RELAX_L = { lE: [-15, -100], lH: [-20, -78], la: 100 };
const POSES = {
  idle:    { lE: [-15, -100], lH: [-20, -78], la: 100, rE: [15, -100], rH: [20, -78], ra: 80 },
  hold:    { lE: [-18, -102], lH: [-28, -96], la: -90, rE: [20, -100], rH: [28, -102], ra: -90, lRelax: true },
  ready:   { lE: [-20, -110], lH: [-30, -104], la: -90, rE: [22, -112], rH: [32, -122], ra: -45, lRelax: true, legs: { lK: [-16, -38], lF: [-30, 0], rK: [14, -36], rF: [26, 0] } },
  cast:    { lE: [-22, -128], lH: [-34, -148], la: -110, rE: [22, -104], rH: [30, -108], ra: -90 },
  staff:   { lE: [-20, -104], lH: [-34, -100], la: -90, rE: [22, -104], rH: [30, -108], ra: -90 },
  raise:   { lE: [-26, -142], lH: [-36, -166], la: -110, rE: [26, -142], rH: [36, -166], ra: -70 },
  bow:     { lE: [-30, -124], lH: [-54, -124], la: 180, rE: [16, -122], rH: [-6, -128], ra: 180, legs: { lK: [-16, -38], lF: [-28, 0], rK: [12, -38], rF: [24, 0] } },
  thrust:  { rE: [12, -102], rH: [4, -110], ra: 190, lOnShaft: 40, legs: { lK: [-20, -34], lF: [-34, 0], rK: [10, -40], rF: [22, 0] } },
  twohand: { rE: [22, -104], rH: [18, -118], ra: -60, lOnShaft: -18 },
  dual:    { lE: [-24, -114], lH: [-40, -104], la: -150, rE: [24, -114], rH: [40, -104], ra: -30, legs: { lK: [-16, -38], lF: [-30, 0], rK: [16, -38], rF: [30, 0] } },
  float:   { lE: [-22, -122], lH: [-36, -138], la: -110, rE: [22, -104], rH: [30, -108], ra: -90, float: true },
  crouch:  { base: { C: [0, -118], S: [0, -98], H: [0, -56] }, lE: [-24, -84], lH: [-32, -100], la: -100, rE: [24, -84], rH: [32, -100], ra: -80, legs: { lK: [-24, -30], lF: [-18, 0], rK: [24, -30], rF: [18, 0] } },
};

function rig(spec) {
  const B = BUILDS[spec.build || 'normal'];
  const P = POSES[spec.pose || 'idle'];
  const pt = a => ({ x: a[0], y: a[1] });
  const base = { ...BASE, ...(B.C ? { C: B.C } : {}), ...(B.S ? { S: B.S } : {}), ...(B.H ? { H: B.H } : {}), ...(P.base || {}) };
  const legs = { ...BASE.legs, ...(P.legs || {}) };
  const lx = B.legX || 1;
  const k = {
    B, P, sx: B.sx, hr: B.hr,
    C: pt(base.C), S: pt(base.S), H: pt(base.H),
    lK: { x: legs.lK[0] * lx, y: legs.lK[1] }, lF: { x: legs.lF[0] * lx, y: legs.lF[1] },
    rK: { x: legs.rK[0] * lx, y: legs.rK[1] }, rF: { x: legs.rF[0] * lx, y: legs.rF[1] },
  };
  let arms = { ...P };
  if (P.lRelax && !spec.l) arms = { ...arms, ...RELAX_L };
  const big = spec.build === 'heavy' || spec.build === 'titan';
  if (big && (spec.pose || 'idle') === 'idle') {
    arms = { ...arms, lE: [-22, -98], lH: [-26, -64], rE: [22, -98], rH: [26, -64] };
  }
  const sx = B.sx;
  k.lS = { x: -sx, y: k.S.y }; k.rS = { x: sx, y: k.S.y };
  k.rE = { x: arms.rE[0] + sx * 0.9, y: arms.rE[1] }; k.rH = { x: arms.rH[0] + sx, y: arms.rH[1] }; k.ra = arms.ra;
  if (P.lOnShaft != null) {
    const a = (arms.ra * Math.PI) / 180;
    k.lH = { x: k.rH.x + Math.cos(a) * P.lOnShaft, y: k.rH.y + Math.sin(a) * P.lOnShaft };
    k.lE = { x: (k.lS.x + k.lH.x) / 2 - 4, y: (k.lS.y + k.lH.y) / 2 + 10 };
    k.la = arms.ra;
  } else {
    k.lE = { x: arms.lE[0] - sx * 0.9, y: arms.lE[1] }; k.lH = { x: arms.lH[0] - sx, y: arms.lH[1] }; k.la = arms.la;
  }
  k.float = !!P.float;
  return k;
}

/* ---------- el eşyaları: yerel eksende +x yönüne bakar ---------- */
const ORBS = new Set(['fireorb', 'boltorb', 'windorb', 'waterorb', 'earthorb']);
const UNROTATED = new Set([...ORBS, 'drum', 'net', 'shieldRound', 'shieldKite', 'shieldTower']);

const PROPS = {
  sword: (c) => ln(c, -12, 0, 8, 0, c.bw * 0.9) + pg(c, '9,-5 60,-4.5 76,0 60,4.5 9,5', 2.6, METAL) + accent(c, 'M14,0 L60,0', METAL_D, 1.6) + ln(c, 8, -11, 8, 11, c.bw * 0.8),
  flamesword: (c, F) =>
    ln(c, -12, 0, 8, 0, c.bw * 0.9) +
    pa(c, 'M60,-6 C66,-14 70,-4 72,-10 C78,-4 80,-1 84,0 C78,3 74,10 68,6 C64,12 60,8 58,7 Z', 2.4, F.mid) +
    pg(c, '9,-5 62,-5 80,0 62,5 9,5', 2.6, F.main) + accent(c, 'M14,0 L66,0', F.light, 2) + ln(c, 8, -12, 8, 12, c.bw * 0.8),
  boltsword: (c, F) =>
    ln(c, -12, 0, 8, 0, c.bw * 0.9) + pg(c, '9,-5 62,-5 80,0 62,5 9,5', 2.6, '#fff6c4') + accent(c, 'M14,1 L28,-2 L36,2 L50,-2 L62,1', F.edge, 2.2) + ln(c, 8, -12, 8, 12, c.bw * 0.8),
  cutlass: (c) => ln(c, -12, 0, 8, 0, c.bw * 0.9) + pa(c, 'M8,-10 Q-4,-12 -10,-2', 2.6) + pa(c, 'M9,-5 Q44,-17 74,-7 Q48,3 9,5 Z', 2.6, METAL) + ln(c, 8, -10, 8, 10, c.bw * 0.7),
  dagger: (c) => ln(c, -9, 0, 5, 0, c.bw * 0.8) + pg(c, '6,-4 36,0 6,4', 2.4, METAL) + ln(c, 5, -8, 5, 8, c.bw * 0.6),
  spear: (c) => ln(c, -62, 0, 70, 0, c.bw * 0.7) + pg(c, '68,-7 94,0 68,7', 2.6, METAL) + accent(c, 'M66,-5 L66,5', '#b23b2a', 3),
  harpoon: (c) => ln(c, -62, 0, 68, 0, c.bw * 0.7) + pg(c, '66,-6 94,0 66,6', 2.6, METAL) + ln(c, 72, -5, 64, -13, 3) + ln(c, 72, 5, 64, 13, 3) + pa(c, 'M-62,0 C-72,8 -64,16 -74,22 C-82,28 -72,34 -80,40', 2.4),
  trident: (c) => ln(c, -66, 0, 62, 0, c.bw * 0.7) + pa(c, 'M60,-17 L60,17 M60,-16 L84,-16 M60,0 L92,0 M60,16 L84,16', c.bw * 0.6) +
    pg(c, '82,-21 94,-16 82,-11', 2.2, GOLD) + pg(c, '90,-5 102,0 90,5', 2.2, GOLD) + pg(c, '82,11 94,16 82,21', 2.2, GOLD) + accent(c, 'M60,-15 L60,15', GOLD, 2.4),
  pitchfork: (c) => ln(c, -34, 0, 42, 0, c.bw * 0.65) + pa(c, 'M42,-10 L42,10 M42,-9 L58,-9 M42,9 L58,9 M42,0 L60,0', c.bw * 0.5),
  staff: (c, F, fam) => ln(c, -76, 0, 52, 0, c.bw * 0.7) + pa(c, 'M50,0 L58,-9 M50,0 L58,9', 3) + glow(c, 66, 0, 26, fam) + ci(c, 66, 0, 9, 2.6, F.main) + (c.h ? '' : `<circle cx="63" cy="-3" r="2.6" fill="#fff" opacity=".85"/>`),
  crystalstaff: (c, F, fam) => ln(c, -76, 0, 50, 0, c.bw * 0.7) + glow(c, 64, 0, 26, fam) + pg(c, '48,-7 62,-10 84,0 62,10 48,7', 2.6, '#9fe8ff') + accent(c, 'M52,0 L82,0 M62,-8 L66,0 L62,8', '#e8fbff', 1.6),
  leafstaff: (c, F, fam) => pa(c, 'M-76,0 C-40,4 -10,-4 20,2 C36,4 46,-3 54,0', c.bw * 0.7) + glow(c, 60, 0, 22, fam) +
    elp(c, 60, -8, 11, 5, 2.4, F.main, -30) + elp(c, 62, 8, 11, 5, 2.4, F.main, 30) + elp(c, 68, 0, 9, 5, 2.4, F.mid),
  totem: (c, F) => ln(c, -76, 0, 50, 0, c.bw * 0.7) + pa(c, 'M46,-9 C38,-12 26,-14 14,-10 M46,9 C38,12 26,14 14,10', 2.6) +
    elp(c, 18, -12, 7, 3, 2, F.main, 10) + elp(c, 18, 12, 7, 3, 2, F.main, -10) + ci(c, 58, 0, 10, 2.6, BONE) + (c.h ? '' : `<circle cx="61" cy="-3.5" r="2.2" fill="${INK}"/><circle cx="61" cy="3.5" r="2.2" fill="${INK}"/><path d="M52,-3 L52,3" stroke="${INK}" stroke-width="1.6"/>`),
  sapling: (c, F) => ln(c, -60, 0, 44, 0, c.bw * 0.6) + elp(c, 46, -7, 8, 4, 2.2, F.main, -35) + elp(c, 50, 6, 8, 4, 2.2, F.main, 30),
  torch: (c) => ln(c, -12, 0, 30, 0, c.bw * 0.85) + pa(c, 'M18,-4 L24,4 M24,-4 L30,4', 2) + glow(c, 44, 0, 24, 'fire') +
    pa(c, 'M28,-8 C38,-12 46,-4 62,0 C46,4 38,12 28,8 C24,4 24,-4 28,-8 Z', 2.4, '#ff6a2a') + (c.h ? '' : `<path d="M31,-4 C38,-5 43,-2 50,0 C43,2 38,5 31,4 Z" fill="#ffe08a"/>`),
  lantern: (c, F, fam) => ln(c, -62, 0, 46, 0, c.bw * 0.7) + ln(c, 46, 0, 46, 18, 3.2) + ln(c, 46, 18, 38, 18, 2.4) + glow(c, 28, 18, 24, fam) +
    pg(c, '38,10 38,26 18,26 18,10', 2.6, '#fff1a8') + ln(c, 28, 10, 28, 26, 1.8),
  wand: (c) => ln(c, -8, 0, 26, 0, c.bw * 0.55) + pg(c, '30,-9 33,-3 39,-3 34,1 36,8 30,4 24,8 26,1 21,-3 27,-3', 2.2, GOLD),
  bolt: (c, F, fam) => glow(c, 18, 0, 46, fam) + `<polyline points="-34,6 2,-6 -2,5 32,-7 28,4 70,-4" fill="none" stroke-width="${W(c, c.bw + 4)}"/>` +
    (c.h ? '' : `<polyline points="-34,6 2,-6 -2,5 32,-7 28,4 70,-4" fill="none" stroke="${F.light}" stroke-width="${c.bw - 3}"/>`),
  club: (c) => pg(c, '-14,-4 -14,4 50,11 64,0 50,-11', 2.8, WOOD) + accent(c, 'M10,-2 L22,-4 M30,3 L42,5', '#6e4524', 2),
  stoneclub: (c) => ln(c, -16, 0, 40, 0, c.bw * 0.8) + pg(c, '36,-10 54,-16 70,-6 68,10 48,16 36,8', 2.8, '#a39a90') + accent(c, 'M46,-8 L56,2 L50,10', '#6f6860', 2),
  log: (c) => pg(c, '-14,-8 58,-10 60,10 -14,8', 2.8, '#8a5a32') + elp(c, 59, 0, 4, 10, 2.4, '#d9a86e') + accent(c, 'M0,-3 L24,-4 M10,3 L40,4', '#5e3b1f', 2) +
    elp(c, 30, -16, 7, 3.5, 2, '#3fcf6e', -30),
  hammer: (c) => ln(c, -16, 0, 50, 0, c.bw * 0.75) + pg(c, '44,-19 70,-19 70,19 44,19', 2.8, METAL_D) + accent(c, 'M50,-16 L50,16 M64,-16 L64,16', '#6b7480', 2) + ln(c, -16, 0, -6, 0, c.bw * 1.1),
  axe: (c) => ln(c, -16, 0, 58, 0, c.bw * 0.75) + pa(c, 'M42,-3 Q36,-30 62,-32 Q55,-14 60,3 Z', 2.6, METAL),
  pickaxe: (c) => ln(c, -16, 0, 54, 0, c.bw * 0.75) + pa(c, 'M30,26 Q46,16 54,0 Q64,-14 80,-24', c.bw * 0.9) + accent(c, 'M34,23 Q47,14 54,0 Q63,-12 76,-21', METAL, 2.4),
  shovel: (c) => ln(c, -40, 0, 44, 0, c.bw * 0.65) + ln(c, -40, -8, -40, 8, c.bw * 0.65) + pa(c, 'M44,-10 L62,-10 Q76,0 62,10 L44,10 Z', 2.6, METAL_D),

  /* dönmeyen eşyalar (el pozisyonunda dik çizilir) */
  shieldRound: (c, F, fam) => ci(c, 0, 0, 20, 2.8, WOOD) + ci(c, 0, 0, 13, 2.2, '#c99a62') + (c.h ? '' : glyph(fam, 0, 0, 0.85, F.main, INK, 1.4)),
  shieldKite: (c, F, fam) => pa(c, 'M-19,-22 L19,-22 Q21,6 0,31 Q-21,6 -19,-22 Z', 2.8, METAL) + pa(c, 'M-13,-16 L13,-16 Q14,4 0,22 Q-14,4 -13,-16 Z', 2, F.main) + (c.h ? '' : glyph(fam, 0, -1, 0.9, '#fff', INK, 1.2)),
  shieldTower: (c, F, fam) => `<rect x="-17" y="-28" width="34" height="58" rx="5" stroke-width="${W(c, 2.8)}" fill="${Fi(c, '#8f6a45')}"/>` +
    (c.h ? '' : `<rect x="-11" y="-22" width="22" height="46" rx="3" fill="${F.main}" stroke="${INK}" stroke-width="1.8"/>` + glyph(fam, 0, 1, 0.9, '#fff', INK, 1.2) + `<circle cx="-13" cy="-24" r="1.6" fill="${INK}"/><circle cx="13" cy="-24" r="1.6" fill="${INK}"/><circle cx="-13" cy="26" r="1.6" fill="${INK}"/><circle cx="13" cy="26" r="1.6" fill="${INK}"/>`),
  drum: (c) => `<rect x="-15" y="-6" width="30" height="20" rx="3" stroke-width="${W(c, 2.6)}" fill="${Fi(c, '#c98b52')}"/>` + elp(c, 0, -6, 15, 5, 2.6, '#f4dcb0') + accent(c, 'M-13,0 L-6,12 L0,0 L6,12 L13,0', '#7a4a22', 1.6),
  net: (c) => pa(c, 'M0,0 L-28,42 Q-6,50 16,44 Z', 2.4) + pa(c, 'M-9,14 L5,15 M-17,28 L11,30 M0,0 L-8,48 M0,0 L6,46', 1.8),
  fireorb: (c, F) => glow(c, 0, -14, 30, 'fire') + pa(c, 'M0,-4 C-12,-6 -12,-20 0,-34 C3,-24 13,-22 11,-10 C10,-6 6,-4 0,-4 Z', 2.4, F.main) + (c.h ? '' : `<path d="M1,-8 C-5,-9 -5,-16 1,-24 C3,-18 7,-16 6,-11 C5,-9 4,-8 1,-8 Z" fill="${F.light}"/>`),
  boltorb: (c, F) => glow(c, 0, -14, 30, 'lightning') + ci(c, 0, -14, 11, 2.4, F.mid) + (c.h ? '' : `<path d="M2,-23 L-5,-13 L-1,-13 L-3,-5 L5,-15 L1,-15 L4,-23 Z" fill="${F.dark}"/>`),
  windorb: (c, F) => glow(c, 0, -14, 28, 'wind') + ci(c, 0, -14, 11, 2.4, F.light) + accent(c, 'M-6,-14 C-6,-21 6,-21 6,-14 C6,-9 0,-9 0,-13', F.edge, 2),
  waterorb: (c, F) => glow(c, 0, -14, 28, 'water') + ci(c, 0, -14, 11, 2.4, F.mid) + accent(c, 'M-8,-13 Q-4,-17 0,-13 Q4,-9 8,-13', '#fff', 2) + (c.h ? '' : `<circle cx="-4" cy="-19" r="2.4" fill="#fff" opacity=".9"/>`),
  earthorb: (c, F) => glow(c, 0, -16, 28, 'earth') + pg(c, '0,-32 9,-20 6,-4 -6,-4 -9,-20', 2.4, '#9fe8ff') + accent(c, 'M0,-31 L0,-5 M-8,-20 L8,-20', '#e8fbff', 1.4),
};

function prop(c, key, at, ang, F, fam) {
  const fn = PROPS[key];
  if (!fn) return '';
  if (UNROTATED.has(key)) return G(at.x, at.y, 0, fn(c, F, fam));
  return G(at.x, at.y, ang, fn(c, F, fam));
}

/* ---------- başlıklar ---------- */
function headBack(c, k, spec, F) {
  const has = x => (spec.head || []).includes(x);
  const C = k.C, r = k.hr;
  let s = '';
  if (has('flamehair')) {
    s += pa(c, `M${-r - 3},${C.y} C${-r - 10},${C.y - r * 1.4} ${-r * 0.4},${C.y - r * 1.8} ${-r * 0.7},${C.y - r * 2.7} C${-r * 0.1},${C.y - r * 2.1} ${r * 0.1},${C.y - r * 2.6} ${r * 0.2},${C.y - r * 3.4} C${r * 0.7},${C.y - r * 2.6} ${r * 1.1},${C.y - r * 2.3} ${r * 1.2},${C.y - r * 2.8} C${r * 1.6},${C.y - r * 1.8} ${r + 8},${C.y - r} ${r + 3},${C.y} Z`, 2.6, F.main);
    s += c.h ? '' : `<path d="M${-r * 0.6},${C.y - r * 0.6} C${-r * 0.4},${C.y - r * 1.4} ${0},${C.y - r * 1.6} ${r * 0.2},${C.y - r * 2.4} C${r * 0.5},${C.y - r * 1.7} ${r * 0.9},${C.y - r * 1.4} ${r * 0.7},${C.y - r * 0.6} Z" fill="${F.light}"/>`;
  }
  if (has('plume')) s += pa(c, `M${-2},${C.y - r - 3} Q${r + 4},${C.y - r - 22} ${r + 20},${C.y - r + 6} Q${r + 4},${C.y - r - 6} ${-2},${C.y - r + 2} Z`, 2.4, F.main);
  if (has('feathers')) {
    s += elp(c, -r * 0.6, C.y - r - 8, 3.6, 12, 2.2, F.main, -22) + elp(c, 0, C.y - r - 11, 3.6, 13, 2.2, '#fff4dc') + elp(c, r * 0.6, C.y - r - 8, 3.6, 12, 2.2, F.mid, 22);
  }
  if (has('hood')) {
    s += pa(c, `M${-r - 6},${C.y + 4} Q${-r - 7},${C.y - r - 8} ${2},${C.y - r - 9} L${r + 10},${C.y - r - 15} L${r + 6},${C.y + 2} Q${r + 9},${C.y + r + 4} ${r + 13},${C.y + r + 10} L${-r - 13},${C.y + r + 10} Q${-r - 9},${C.y + r + 4} ${-r - 6},${C.y + 4} Z`, 2.6, F.edge);
  }
  if (has('spikes')) {
    s += pg(c, `${-r - 2},${C.y - 2} ${-r - 9},${C.y - r - 4} ${-r * 0.4},${C.y - r * 0.9} ${-r * 0.3},${C.y - r * 2.3} ${r * 0.2},${C.y - r * 1.0} ${r * 0.8},${C.y - r * 2.1} ${r * 0.8},${C.y - r * 0.7} ${r + 9},${C.y - r * 0.9} ${r + 2},${C.y - 2}`, 2.4, F.main);
  }
  if (has('antlers')) {
    const a = side => pa(c, `M${side * r * 0.5},${C.y - r * 0.8} L${side * r * 1.4},${C.y - r * 2.3} M${side * r * 0.95},${C.y - r * 1.55} L${side * r * 1.9},${C.y - r * 1.65} M${side * r * 1.2},${C.y - r * 1.95} L${side * r * 0.75},${C.y - r * 2.7} M${side * r * 1.4},${C.y - r * 2.3} L${side * r * 2.0},${C.y - r * 2.6}`, 3.6);
    s += a(-1) + a(1);
  }
  if (has('halo')) s += c.h ? '' : `<ellipse cx="0" cy="${C.y - r - 12}" rx="${r + 4}" ry="4.5" fill="none" stroke="${INK}" stroke-width="5.5"/><ellipse cx="0" cy="${C.y - r - 12}" rx="${r + 4}" ry="4.5" fill="none" stroke="${GOLD}" stroke-width="2.6"/>`;
  return s;
}

function headFront(c, k, spec, F, fam) {
  const all = [...(spec.head || []), ...(spec.x || [])];
  const has = x => all.includes(x);
  const C = k.C, r = k.hr;
  let s = '';
  if (spec.eyes && !c.h) {
    const col = fam === 'fire' || fam === 'lightning' ? '#fff3a6' : F.light;
    s += `<ellipse cx="${r1(-r * 0.38)}" cy="${r1(C.y - r * 0.05)}" rx="${r1(r * 0.2)}" ry="${r1(r * 0.13)}" fill="${col}" stroke="none"/><ellipse cx="${r1(r * 0.38)}" cy="${r1(C.y - r * 0.05)}" rx="${r1(r * 0.2)}" ry="${r1(r * 0.13)}" fill="${col}" stroke="none"/>`;
  }
  if (has('elfears')) {
    s += pg(c, `${-r + 3},${C.y - 3} ${-r - 12},${C.y - 14} ${-r + 1},${C.y + 4}`, 2, INK) + pg(c, `${r - 3},${C.y - 3} ${r + 12},${C.y - 14} ${r - 1},${C.y + 4}`, 2, INK);
  }
  if (has('fins')) {
    s += pg(c, `${-r + 2},${C.y - 4} ${-r - 12},${C.y - 10} ${-r - 8},${C.y + 6} ${-r + 1},${C.y + 3}`, 2.2, F.main) +
      pg(c, `${r - 2},${C.y - 4} ${r + 12},${C.y - 10} ${r + 8},${C.y + 6} ${r - 1},${C.y + 3}`, 2.2, F.main) +
      pg(c, `${-5},${C.y - r + 1} ${2},${C.y - r - 12} ${7},${C.y - r + 2}`, 2.2, F.main);
  }
  if (has('horns')) {
    const h = side => pa(c, `M${side * r * 0.45},${C.y - r * 0.82} Q${side * r * 1.15},${C.y - r * 1.4} ${side * r * 1.0},${C.y - r * 2.1} Q${side * r * 0.55},${C.y - r * 1.45} ${side * r * 0.05},${C.y - r * 0.98} Z`, 2, INK);
    s += h(-1) + h(1);
  }
  if (has('helmet')) {
    s += pa(c, `M${-r - 2},${C.y + 1} A${r + 2},${r + 2} 0 0 1 ${r + 2},${C.y + 1} L${r + 2},${C.y + 3} L${-r - 2},${C.y + 3} Z`, 2.6, METAL) + ln(c, 0, C.y - 1, 0, C.y + 9, 3.2);
  }
  if (has('wings')) {
    const w = side => pa(c, `M${side * (r + 1)},${C.y - 3} Q${side * (r + 16)},${C.y - 12} ${side * (r + 12)},${C.y - 26} Q${side * (r + 6)},${C.y - 14} ${side * (r - 1)},${C.y - 10} Z`, 2.2, '#fff');
    s += w(-1) + w(1);
  }
  if (has('hornhelm')) {
    const h = side => pa(c, `M${side * (r - 2)},${C.y - r * 0.5} Q${side * (r + 14)},${C.y - r * 0.6} ${side * (r + 12)},${C.y - r * 2.1} Q${side * (r + 4)},${C.y - r * 1.1} ${side * (r - 5)},${C.y - r * 1.0} Z`, 2.2, BONE);
    s += h(-1) + h(1) + pa(c, `M${-r - 2},${C.y + 1} A${r + 2},${r + 2} 0 0 1 ${r + 2},${C.y + 1} L${r + 2},${C.y + 3} L${-r - 2},${C.y + 3} Z`, 2.6, METAL_D) + ln(c, -r, C.y - 3, r, C.y - 3, 2);
  }
  if (has('shellhelm')) {
    s += pa(c, `M${-r - 3},${C.y + 2} A${r + 3},${r + 4} 0 0 1 ${r + 3},${C.y + 2} Z`, 2.6, '#f1dcc2') + accent(c, `M0,${C.y - r - 1} L0,${C.y + 1} M${-r * 0.6},${C.y - r * 0.8} L${-r * 0.3},${C.y + 1} M${r * 0.6},${C.y - r * 0.8} L${r * 0.3},${C.y + 1}`, '#b78e6a', 1.8);
  }
  if (has('wizard')) {
    s += pa(c, `M${-r * 0.9},${C.y - r * 0.55} Q${-r * 0.3},${C.y - r * 2.0} ${r * 1.1},${C.y - r * 3.4} Q${r * 0.5},${C.y - r * 1.9} ${r * 0.9},${C.y - r * 0.55} Z`, 2.6, F.dark) +
      elp(c, 0, C.y - r * 0.5, r + 12, 4.6, 2.6, F.dark) + (c.h ? '' : `<path d="M${-r * 0.75},${C.y - r * 0.95} Q0,${C.y - r * 1.2} ${r * 0.8},${C.y - r * 0.95}" stroke="${F.main}" stroke-width="3.2" fill="none"/>` + glyph(fam, r * 0.15, C.y - r * 1.75, 0.38, GOLD));
  }
  if (has('cap')) {
    s += pa(c, `M${-r - 1},${C.y - 2} A${r + 1},${r + 1} 0 0 1 ${r + 1},${C.y - 2} Z`, 2.4, F.main) + ci(c, 0, C.y - r - 4, 4, 2, '#fff');
  }
  if (has('bandana')) {
    s += pa(c, `M${-r - 1},${C.y - r * 0.15} A${r + 1},${r + 1} 0 0 1 ${r + 1},${C.y - r * 0.15} Z`, 2.4, F.main) +
      pa(c, `M${r - 1},${C.y - r * 0.4} L${r + 13},${C.y - r * 0.1} L${r + 4},${C.y + r * 0.3} Z M${r - 1},${C.y - r * 0.3} L${r + 9},${C.y + r * 0.7} L${r},${C.y + r * 0.6} Z`, 2, F.main);
  }
  if (has('mask')) {
    s += `<rect x="${-r - 1}" y="${C.y - 6}" width="${2 * r + 2}" height="7" rx="2" stroke-width="${W(c, 2)}" fill="${Fi(c, F.main)}"/>` + (c.h ? '' : `<rect x="${-r * 0.6}" y="${C.y - 4}" width="5" height="2.4" fill="#fff"/><rect x="${r * 0.6 - 5}" y="${C.y - 4}" width="5" height="2.4" fill="#fff"/>`);
  }
  if (has('tricorn')) {
    s += pa(c, `M${-r - 13},${C.y - r * 0.25} Q${-r * 0.9},${C.y - r * 0.6} ${-r * 0.75},${C.y - r * 1.8} Q0,${C.y - r * 1.4} ${r * 0.75},${C.y - r * 1.8} Q${r * 0.9},${C.y - r * 0.6} ${r + 13},${C.y - r * 0.25} Q0,${C.y - r * 0.95} ${-r - 13},${C.y - r * 0.25} Z`, 2.6, '#2b2233') +
      accent(c, `M${-r - 10},${C.y - r * 0.32} Q0,${C.y - r * 1.0} ${r + 10},${C.y - r * 0.32}`, GOLD, 2) + (c.h ? '' : `<circle cx="0" cy="${C.y - r * 1.25}" r="3.4" fill="#fff"/>`);
  }
  if (has('minehelm')) {
    s += (c.h ? '' : `<polygon points="4,${C.y - r * 0.6} 60,${C.y - r * 1.9} 60,${C.y + r * 0.4}" fill="#fff6b0" opacity=".35" stroke="none"/>`) +
      pa(c, `M${-r - 2},${C.y + 1} A${r + 2},${r + 2} 0 0 1 ${r + 2},${C.y + 1} L${r + 4},${C.y + 3} L${-r - 4},${C.y + 3} Z`, 2.6, '#e8b93a') + ci(c, 0, C.y - r * 0.55, 4.4, 2.2, '#fff6b0');
  }
  if (has('crown')) {
    const y0 = C.y - r * 0.55, y1 = y0 - 15;
    s += pg(c, `${-r + 1},${y0} ${-r - 3},${y1} ${-r * 0.45},${y0 - 7} 0,${y1 - 5} ${r * 0.45},${y0 - 7} ${r + 3},${y1} ${r - 1},${y0}`, 2.4, GOLD) + (c.h ? '' : `<circle cx="0" cy="${y0 - 4}" r="2.6" fill="${F.main}" stroke="${INK}" stroke-width="1.2"/>`);
  }
  if (has('crystalcrown')) {
    const cr = (x, h, w, col) => pg(c, `${x - w},${C.y - r * 0.6} ${x - w * 0.7},${C.y - r * 0.6 - h * 0.7} ${x},${C.y - r * 0.6 - h} ${x + w * 0.7},${C.y - r * 0.6 - h * 0.7} ${x + w},${C.y - r * 0.6}`, 2.2, col);
    s += cr(-r * 0.75, 14, 5, '#c9a7ff') + cr(r * 0.75, 14, 5, '#c9a7ff') + cr(-r * 0.3, 20, 5.5, '#9fe8ff') + cr(r * 0.3, 20, 5.5, '#9fe8ff') + cr(0, 26, 6, '#e8fbff');
  }
  if (has('shellcrown')) {
    s += pa(c, `M${-r - 4},${C.y - r * 0.4} A${r + 5},${r + 5} 0 0 1 ${r + 4},${C.y - r * 0.4} L${r * 0.6},${C.y - r * 0.4} L${-r * 0.6},${C.y - r * 0.4} Z`, 2.4, '#ffb4a2') +
      accent(c, `M0,${C.y - r * 0.5} L0,${C.y - r * 1.75} M0,${C.y - r * 0.5} L${-r * 0.9},${C.y - r * 1.4} M0,${C.y - r * 0.5} L${r * 0.9},${C.y - r * 1.4}`, '#c0604c', 1.8);
  }
  if (has('leafcrown')) {
    for (let i = 0; i < 5; i++) {
      const a = (-160 + i * 35) * Math.PI / 180;
      const x = Math.cos(a) * (r + 2), y = C.y + Math.sin(a) * (r + 2);
      s += elp(c, x, y, 7, 3.6, 2, i % 2 ? F.main : F.mid, (a * 180) / Math.PI + 90);
    }
  }
  if (has('beard')) {
    const col = fam === 'water' ? '#5a3c26' : '#c0702e';
    s += pa(c, `M${-r + 1},${C.y + 1} Q${-r - 2},${C.y + r + 8} 0,${C.y + r + 15} Q${r + 2},${C.y + r + 8} ${r - 1},${C.y + 1} Q0,${C.y + r * 0.6} ${-r + 1},${C.y + 1} Z`, 2.4, col);
  }
  if (has('eyepatch')) s += ln(c, -r * 0.9, C.y - r * 0.6, r * 0.8, C.y + r * 0.2, 2) + (c.h ? '' : `<circle cx="${r * 0.35}" cy="${C.y - r * 0.05}" r="3.6" fill="${INK}" stroke="#fff" stroke-width="1"/>`);
  return s;
}

/* ---------- katmanlar ---------- */
function backLayer(c, k, spec, F, fam) {
  const x = spec.x || [];
  const S = k.S, H = k.H, sx = k.sx;
  let s = '';
  if (x.includes('cape')) {
    const w = 34 + sx * 1.4;
    s += pa(c, `M${-10 - sx},${S.y - 2} C${-20 - sx},${H.y - 10} ${-w + 4},${H.y + 20} ${-w},${H.y + 50} Q${-w * 0.5},${H.y + 42} 0,${H.y + 54} Q${w * 0.5},${H.y + 42} ${w},${H.y + 50} C${w - 4},${H.y + 20} ${20 + sx},${H.y - 10} ${10 + sx},${S.y - 2} Z`, 2.6, F.dark);
    s += c.h ? '' : `<path d="M${-w + 6},${H.y + 44} Q0,${H.y + 36} ${w - 6},${H.y + 44}" stroke="${F.main}" stroke-width="3" fill="none"/>`;
  }
  if (x.includes('batwings')) {
    const wg = side => pa(c, `M${side * 4},${S.y + 2} Q${side * 30},${S.y - 34} ${side * 54},${S.y - 24} Q${side * 46},${S.y - 8} ${side * 52},${S.y + 6} Q${side * 38},${S.y} ${side * 36},${S.y + 12} Q${side * 22},${S.y + 4} ${side * 4},${S.y + 12} Z`, 2.4, F.dark);
    s += wg(-1) + wg(1);
  }
  if (x.includes('fairywings')) {
    const wg = side => elp(c, side * 26, S.y - 14, 26, 12, 2.4, '#ffffff', side * -30) + elp(c, side * 20, S.y + 12, 16, 9, 2.4, '#ffffff', side * 30);
    s += c.h ? wg(-1) + wg(1) : `<g opacity=".85">${wg(-1) + wg(1)}</g>`;
  }
  if (x.includes('quiver')) s += G(14, S.y + 8, -20, `<rect x="-6" y="-26" width="12" height="40" rx="3" stroke-width="${W(c, 2.6)}" fill="${Fi(c, WOOD)}"/>` + ln(c, -3, -26, -6, -40, 2.4) + ln(c, 2, -26, 3, -42, 2.4) + (c.h ? '' : `<path d="M-6,-40 l-4,-6 M-6,-40 l4,-6 M3,-42 l-4,-6 M3,-42 l4,-6" stroke="${F.main}" stroke-width="2.4"/>`));
  if (x.includes('tail')) {
    s += pa(c, `M0,${H.y} Q30,${H.y + 12} 32,${H.y - 14} Q34,${H.y - 30} 46,${H.y - 32}`, c.bw * 0.6) + pg(c, `42,${H.y - 40} 56,${H.y - 34} 44,${H.y - 25}`, 2, fam === 'water' ? F.main : INK);
  }
  s += headBack(c, k, spec, F);
  return s;
}

function bodyLayer(c, k, spec, F, fam) {
  const x = spec.x || [];
  const C = k.C, S = k.S, H = k.H, sx = k.sx, bw = c.bw;
  const big = spec.build === 'heavy' || spec.build === 'titan';
  let s = '';
  const robe = x.includes('robe');

  // bacaklar
  if (k.float) {
    if (robe) {
      s += pa(c, `M-9,${S.y + 2} L9,${S.y + 2} C20,${H.y + 10} 26,${H.y + 34} 8,${H.y + 58} C10,${H.y + 44} 2,${H.y + 40} -4,${H.y + 52} C-6,${H.y + 40} -16,${H.y + 44} -16,${H.y + 50} C-26,${H.y + 30} -20,${H.y + 10} -9,${S.y + 2} Z`, 2.6, F.edge);
    } else {
      s += pa(c, `M-9,${H.y - 4} C-14,${H.y + 26} 4,${H.y + 34} 6,${H.y + 54} C14,${H.y + 34} 12,${H.y + 18} 9,${H.y - 4} Z`, 2.4, F.mid);
    }
  } else if (robe) {
    s += pa(c, `M-9,${S.y + 2} L9,${S.y + 2} L30,-2 Q0,4 -30,-2 Z`, 2.6, F.edge) + (c.h ? '' : `<path d="M-14,${H.y} L14,${H.y}" stroke="${F.light}" stroke-width="3"/><path d="M0,${S.y + 6} L0,-1" stroke="${F.dark}" stroke-width="2" opacity=".6"/>`);
  } else {
    s += pa(c, `M${k.lF.x},${k.lF.y} L${k.lK.x},${k.lK.y} L${H.x - sx * 0.4},${H.y} M${k.rF.x},${k.rF.y} L${k.rK.x},${k.rK.y} L${H.x + sx * 0.4},${H.y}`, big ? bw * 1.05 : bw);
  }
  if (x.includes('skirt')) {
    s += pa(c, `M-10,${H.y - 6} L10,${H.y - 6} L20,${H.y + 18} L-20,${H.y + 18} Z`, 2.4, F.main) + accent(c, `M-6,${H.y - 2} L-10,${H.y + 16} M6,${H.y - 2} L10,${H.y + 16}`, F.dark, 1.8);
  }

  // gövde
  const torso = spec.torso;
  if (torso === 'rock' || torso === 'lava' || torso === 'bark') {
    const fill = torso === 'rock' ? '#a59a8e' : torso === 'lava' ? '#3b2522' : '#8a5a32';
    const top = S.y - 10, bot = H.y + 8, wT = sx + 14, wB = sx * 0.55 + 9, mid = (top + bot) / 2;
    s += pa(c, `M${-wT},${top + 7} Q${-wT + 1},${top - 4} ${-wT * 0.45},${top - 5} Q0,${top - 11} ${wT * 0.45},${top - 5} Q${wT - 1},${top - 4} ${wT},${top + 7} Q${wT + 4},${mid} ${wB},${bot} Q0,${bot + 7} ${-wB},${bot} Q${-wT - 4},${mid} ${-wT},${top + 7} Z`, 2.8, fill);
    if (!c.h) {
      if (torso === 'lava') s += `<path d="M${-sx * 0.5},${S.y - 2} L${-4},${S.y + 14} L${sx * 0.4},${S.y + 8} M-4,${S.y + 14} L2,${H.y - 6} L${sx * 0.5},${H.y + 2} M2,${H.y - 6} L${-sx * 0.5},${H.y}" stroke="#ff9a1f" stroke-width="3" fill="none"/><circle cx="0" cy="${(S.y + H.y) / 2}" r="${sx + 10}" fill="url(#glow-fire)" opacity=".55"/>`;
      if (torso === 'rock') s += `<path d="M${-sx * 0.6},${S.y + 4} L${-2},${S.y + 16} L${sx * 0.5},${S.y + 10} M-2,${S.y + 16} L4,${H.y - 4}" stroke="#6f655b" stroke-width="2.4" fill="none"/>`;
      if (torso === 'bark') s += `<path d="M${-sx * 0.6},${S.y} L${-sx * 0.5},${H.y + 2} M0,${S.y} L1,${H.y + 4} M${sx * 0.6},${S.y} L${sx * 0.5},${H.y + 2}" stroke="#5e3b1f" stroke-width="2.4" fill="none"/>`;
    }
    k.lS = { x: -sx - 9, y: S.y - 4 }; k.rS = { x: sx + 9, y: S.y - 5 };
    s += ln(c, 0, C.y + k.hr - 2, 0, S.y - 6, bw);
  } else {
    s += ln(c, 0, C.y + k.hr - 2, H.x, H.y, big ? bw * 1.35 : bw);
    if (sx) s += ln(c, -sx, S.y, sx, S.y, bw);
  }

  // kollar + eşyalar (sol sonra sağ)
  const armL = pa(c, `M${k.lS.x},${k.lS.y} L${k.lE.x},${k.lE.y} L${k.lH.x},${k.lH.y}`, bw);
  const armR = pa(c, `M${k.rS.x},${k.rS.y} L${k.rE.x},${k.rE.y} L${k.rH.x},${k.rH.y}`, bw);
  const fist = (h) => (big ? ci(c, h.x, h.y, bw * 0.75, 2, INK) : '');

  if (spec.pose === 'bow') {
    const L = k.lH, R = k.rH;
    s += armL;
    s += pa(c, `M${L.x + 9},${L.y - 48} Q${L.x - 24},${L.y} ${L.x + 9},${L.y + 48}`, bw * 0.8) + accent(c, `M${L.x + 8},${L.y - 44} Q${L.x - 19},${L.y} ${L.x + 8},${L.y + 44}`, spec.build === 'slim' && x.includes('cape') ? GOLD : F.main, 2.2);
    s += pa(c, `M${L.x + 9},${L.y - 48} L${R.x},${R.y} L${L.x + 9},${L.y + 48}`, 1.8);
    s += ln(c, R.x + 4, R.y + 0.5, L.x - 26, L.y - 1, 3) + pg(c, `${L.x - 24},${L.y - 6} ${L.x - 38},${L.y - 1} ${L.x - 24},${L.y + 4}`, 2, METAL);
    s += armR;
  } else {
    const lOrb = spec.l && ORBS.has(spec.l);
    const rOrb = spec.r && ORBS.has(spec.r);
    // sol: kalkan gibi eşyalar kolun önünde
    s += armL + (spec.l ? prop(c, spec.l, k.lH, k.la, F, fam) : fist(k.lH));
    if (lOrb) s += fist(k.lH);
    s += armR + (spec.r ? prop(c, spec.r, k.rH, k.ra, F, fam) : fist(k.rH));
    if (rOrb) s += fist(k.rH);
    // eşyayı tutan el, eşyanın üstünde görünsün
    if (spec.r && !rOrb && !UNROTATED.has(spec.r)) s += ci(c, k.rH.x, k.rH.y, bw * 0.55, 0.01, INK);
  }

  if (x.includes('wisp') && !k.float) s += '';
  if (x.includes('pauldrons')) {
    const col = spec.build === 'titan' ? GOLD : METAL;
    s += pa(c, `M${k.lS.x - 9},${k.lS.y + 3} A9,8 0 0 1 ${k.lS.x + 7},${k.lS.y - 2} Z`, 2.4, col) + pa(c, `M${k.rS.x - 7},${k.rS.y - 2} A9,8 0 0 1 ${k.rS.x + 9},${k.rS.y + 3} Z`, 2.4, col);
  }
  if (x.includes('scarf')) {
    s += pa(c, `M-8,${S.y - 7} L8,${S.y - 7} L8,${S.y - 1} L-8,${S.y - 1} Z M6,${S.y - 5} Q26,${S.y - 12} 44,${S.y - 4} L39,${S.y + 3} Q24,${S.y - 3} 6,${S.y + 1} Z`, 2.2, F.main);
  }

  // kafa
  s += ci(c, C.x, C.y, k.hr, 2, INK);
  s += headFront(c, k, spec, F, fam);
  return s;
}

/* ---------- arka plan & efektler ---------- */
function bgMotif(card) {
  const F = FAMILIES[card.fam], rnd = seeded(card.id + 'bg');
  let s = '';
  const R = (a, b) => a + rnd() * (b - a);
  if (card.fam === 'fire') {
    for (let i = 0; i < 5; i++) {
      const cx = R(20, 230), h = R(70, 150), w = R(40, 70), by = 345;
      s += `<path d="M${cx - w / 2},${by} C${cx - w / 2},${by - h * 0.5} ${cx - w * 0.1},${by - h * 0.6} ${cx},${by - h} C${cx + w * 0.1},${by - h * 0.6} ${cx + w / 2},${by - h * 0.5} ${cx + w / 2},${by} Z" fill="${F.edge}" opacity="${r1(R(0.25, 0.45))}"/>`;
    }
    for (let i = 0; i < 14; i++) s += `<circle cx="${r1(R(15, 235))}" cy="${r1(R(90, 320))}" r="${r1(R(1, 2.8))}" fill="#fff3c4" opacity="${r1(R(0.4, 0.9))}"/>`;
  } else if (card.fam === 'lightning') {
    for (let i = 0; i < 3; i++) {
      let x = R(20, 230), y = 80; let pts = `${r1(x)},${y}`;
      while (y < 340) { x += R(-26, 26); y += R(18, 36); pts += ` ${r1(x)},${r1(y)}`; }
      s += `<polyline points="${pts}" fill="none" stroke="${F.edge}" stroke-width="7" opacity=".25" stroke-linejoin="bevel"/><polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2.4" opacity=".7" stroke-linejoin="bevel"/>`;
    }
    for (let i = 0; i < 4; i++) {
      const cx = R(20, 230), cy = R(100, 140);
      s += `<g fill="#fff" opacity=".45"><circle cx="${r1(cx)}" cy="${r1(cy)}" r="16"/><circle cx="${r1(cx + 16)}" cy="${r1(cy + 4)}" r="12"/><circle cx="${r1(cx - 15)}" cy="${r1(cy + 5)}" r="11"/></g>`;
    }
  } else if (card.fam === 'wind') {
    for (let i = 0; i < 5; i++) {
      const cx = R(20, 230), cy = R(110, 320), r = R(18, 40);
      s += `<path d="M${r1(cx - r)},${r1(cy)} A${r1(r)},${r1(r)} 0 1 1 ${r1(cx + r * 0.2)},${r1(cy + r * 0.8)} A${r1(r * 0.5)},${r1(r * 0.5)} 0 1 1 ${r1(cx)},${r1(cy)}" fill="none" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
    }
    for (let i = 0; i < 9; i++) { const lx = r1(R(15, 235)), ly = r1(R(100, 330)); s += `<ellipse cx="${lx}" cy="${ly}" rx="6" ry="3" fill="${F.edge}" opacity=".45" transform="rotate(${r1(R(0, 180))} ${lx} ${ly})"/>`; }
  } else if (card.fam === 'water') {
    for (let i = 0; i < 3; i++) {
      const y = 270 + i * 24;
      let d = `M0,${y}`;
      for (let x = 0; x <= 260; x += 40) d += ` Q${x + 10},${y - 12} ${x + 20},${y} T${x + 40},${y}`;
      s += `<path d="${d} L260,360 L0,360 Z" fill="${F.edge}" opacity="${0.22 + i * 0.12}"/>`;
    }
    for (let i = 0; i < 12; i++) s += `<circle cx="${r1(R(15, 235))}" cy="${r1(R(90, 300))}" r="${r1(R(2, 6))}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>`;
  } else if (card.fam === 'earth') {
    s += `<polygon points="0,260 40,190 70,230 110,160 150,225 190,180 250,250 250,350 0,350" fill="${F.edge}" opacity=".3"/>`;
    s += `<polygon points="0,300 50,250 90,280 140,240 190,285 250,260 250,350 0,350" fill="${F.dark}" opacity=".22"/>`;
    for (let i = 0; i < 6; i++) { const y = R(110, 330); s += `<path d="M0,${r1(y)} Q125,${r1(y + R(-14, 14))} 250,${r1(y)}" stroke="${F.dark}" stroke-width="1.6" opacity=".14" fill="none"/>`; }
  }
  return s;
}

function aura(card) {
  if (card.rar === 'legendary') {
    let rays = '';
    for (let i = 0; i < 16; i++) { const a = (i * 22.5) * Math.PI / 180, b = a + 0.12; rays += `<polygon points="0,0 ${r1(Math.cos(a) * 240)},${r1(Math.sin(a) * 240)} ${r1(Math.cos(b) * 240)},${r1(Math.sin(b) * 240)}"/>`; }
    return `<g transform="translate(125,205)"><g fill="#fff6c4" opacity=".38">${rays}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite"/></g></g><circle cx="125" cy="205" r="110" fill="url(#glow-legendary)"/>`;
  }
  if (card.rar === 'epic') return `<circle cx="125" cy="205" r="118" fill="url(#glow-epic)"/>`;
  if (card.rar === 'rare') return `<circle cx="125" cy="210" r="100" fill="url(#glow-rare)"/>`;
  return '';
}

function fxFront(card) {
  const x = card.art.x || [];
  const F = FAMILIES[card.fam], rnd = seeded(card.id + 'fx');
  const R = (a, b) => a + rnd() * (b - a);
  let s = '';
  if (x.includes('embers')) for (let i = 0; i < 12; i++) s += `<circle cx="${r1(R(40, 210))}" cy="${r1(R(110, 290))}" r="${r1(R(1.5, 3.4))}" fill="${i % 2 ? '#ffd66b' : F.main}" stroke="${INK}" stroke-width=".8"/>`;
  if (x.includes('sparks')) for (let i = 0; i < 6; i++) { const cx = R(36, 214), cy = R(110, 280); s += `<path d="M${r1(cx)},${r1(cy - 8)} L${r1(cx - 4)},${r1(cy)} L${r1(cx + 2)},${r1(cy)} L${r1(cx - 2)},${r1(cy + 8)}" stroke="${INK}" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M${r1(cx)},${r1(cy - 8)} L${r1(cx - 4)},${r1(cy)} L${r1(cx + 2)},${r1(cy)} L${r1(cx - 2)},${r1(cy + 8)}" stroke="#fff6a8" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`; }
  if (x.includes('leaves')) for (let i = 0; i < 7; i++) { const cx = R(30, 220), cy = R(110, 300); s += `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="7" ry="3.4" fill="${F.main}" stroke="${INK}" stroke-width="1.6" transform="rotate(${r1(R(-60, 60))} ${r1(cx)} ${r1(cy)})"/>`; }
  if (x.includes('swirl')) s += `<path d="M40,250 C60,200 120,230 150,190 C170,160 210,170 214,140" fill="none" stroke="#fff" stroke-width="4" opacity=".75" stroke-linecap="round"/><path d="M44,280 C80,250 140,280 200,240" fill="none" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>`;
  if (x.includes('bubbles')) for (let i = 0; i < 9; i++) s += `<circle cx="${r1(R(30, 220))}" cy="${r1(R(110, 300))}" r="${r1(R(2.5, 6.5))}" fill="rgba(255,255,255,.35)" stroke="${INK}" stroke-width="1.4"/>`;
  if (x.includes('rocks')) for (let i = 0; i < 5; i++) { const cx = R(30, 220), cy = R(120, 260), z = R(5, 10); s += `<polygon points="${r1(cx - z)},${r1(cy)} ${r1(cx - z * 0.4)},${r1(cy - z)} ${r1(cx + z)},${r1(cy - z * 0.6)} ${r1(cx + z * 0.7)},${r1(cy + z * 0.8)} ${r1(cx - z * 0.5)},${r1(cy + z)}" fill="#a59a8e" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`; }
  return s;
}

function figureSVG(card) {
  const spec = card.art, fam = card.fam, F = FAMILIES[fam];
  const k = rig(spec);
  const s = k.B.s;
  const base = { bw: k.B.bw, hw: 7 / s, rar: card.rar };
  const halo = { ...base, h: true }, norm = { ...base, h: false };
  const lift = k.float ? -18 : 0;
  // gövde katmanında omuz noktası değişebildiği için rig'i her geçişte kopyala
  const back = `<g stroke="${PAPER}">${backLayer(halo, { ...k }, spec, F, fam)}</g><g stroke="${INK}">${backLayer(norm, { ...k }, spec, F, fam)}</g>`;
  const body = `<g stroke="${PAPER}">${bodyLayer(halo, { ...k }, spec, F, fam)}</g><g stroke="${INK}">${bodyLayer(norm, { ...k }, spec, F, fam)}</g>`;
  return `<g transform="translate(125,${k.B.gy + lift}) scale(${s})" stroke-linecap="round" stroke-linejoin="round">${back}${body}</g>`;
}

/* ---------- banner & istatistik ---------- */
function fitSize(text, max, maxW, k = 0.72) { return Math.min(max, maxW / (text.length * k)); }

function banners(card) {
  const F = FAMILIES[card.fam];
  const name = upperL(cName(card));
  const clan = upperL(cClan(card));
  const ns = r1(fitSize(name, 25, 176, 0.77));
  const cs = r1(fitSize(clan, 12.5, 120, 0.84));
  return `
  <g>
    <polygon points="10,27 34,25 34,57 10,59 20,42" fill="#b8924f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="240,27 216,25 216,57 240,59 230,42" fill="#b8924f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M28,19 Q125,12 222,19 L222,51 Q125,45 28,51 Z" fill="url(#parch)" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="28,51 34,57 34,50" fill="#7d5c2c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="222,51 216,57 216,50" fill="#7d5c2c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M36,23 Q125,17 214,23" stroke="#fff6dc" stroke-width="1.6" fill="none" opacity=".8"/>
    <text x="125" y="${r1(34.5 + ns * 0.36)}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="${ns}" fill="#3a220e" letter-spacing=".5">${name}</text>
  </g>
  <g>
    <path d="M54,55 L202,55 L196,66 L202,77 L54,77 L60,66 Z" fill="url(#parch2)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <text x="135" y="${r1(66 + cs * 0.35)}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="${cs}" fill="${F.dark}" letter-spacing="1">${clan}</text>
    <circle cx="62" cy="66" r="12" fill="${F.main}" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="62" cy="66" r="8.5" fill="none" stroke="${F.light}" stroke-width="1.2" opacity=".8"/>
    ${glyph(card.fam, 62, 66, 0.62, '#fff', INK, 1.2)}
  </g>`;
}

function stats(card) {
  const num = (x, y, v) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Barlow Condensed', 'Arial Narrow', sans-serif" font-weight="800" font-size="31" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${v}</text>`;
  return `
  <g class="stat-atk">
    <g transform="translate(36,304) rotate(-12) scale(.9)">
      <!-- geniş ağızlı kılıç: sayı ağzın üstünde -->
      <polygon points="0,-40 14,-26 14,10 -14,10 -14,-26" fill="url(#blade-g)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="0,-34 6,-27 6,6 -6,6 -6,-27" fill="#fff" opacity=".35"/>
      <rect x="-24" y="9" width="48" height="8" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2.6"/>
      <rect x="-5" y="17" width="10" height="13" rx="2" fill="#8a5a2b" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="0" cy="33" r="5" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>
      ${num(0, -2, card.atk)}
    </g>
  </g>
  <g class="stat-hp">
    <path d="M214,334 C186,318 186,292 202,290 C208,289 212,292 214,297 C216,292 220,289 226,290 C242,292 242,318 214,334 Z" fill="url(#hp-g)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M200,296 C196,298 195,304 197,308" stroke="#ffc2c5" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>
    ${num(214, 322, card.hp)}
  </g>`;
}

function rarityGem(card) {
  const col = RARITIES[card.rar].color;
  return `<g transform="translate(125,338)"><polygon points="0,-10 10,0 0,10 -10,0" fill="${col}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="0,-6 5,0 0,1 -5,0" fill="#fff" opacity=".55"/></g>`;
}

function frameExtras(card) {
  if (card.rar === 'legendary') {
    const gem = (x, y) => `<polygon points="${x},${y - 6} ${x + 6},${y} ${x},${y + 6} ${x - 6},${y}" fill="#fff3b0" stroke="${INK}" stroke-width="1.6"/>`;
    return gem(9, 9) + gem(241, 9) + gem(9, 341) + gem(241, 341) +
      `<g clip-path="url(#card-clip)"><rect x="-120" y="0" width="80" height="350" fill="url(#shine)" transform="skewX(-18)"><animate attributeName="x" from="-160" to="420" dur="3.4s" repeatCount="indefinite"/></rect></g>`;
  }
  return '';
}

/* ---------- dış API ---------- */
function cardSVG(card) {
  const fam = card.fam;
  return `<svg class="card-svg" viewBox="0 0 250 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${cName(card)}">
  <rect x="1" y="1" width="248" height="348" rx="16" fill="url(#fr-${card.rar})" stroke="${INK}" stroke-width="2"/>
  <rect x="4.5" y="4.5" width="241" height="341" rx="13" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>
  <g clip-path="url(#art-clip)">
    <rect x="9" y="9" width="232" height="332" fill="url(#bg-${fam})"/>
    ${bgMotif(card)}
    ${aura(card)}
    <ellipse cx="125" cy="${BUILDS[card.art.build || 'normal'].gy + 2}" rx="${card.art.build === 'titan' ? 78 : 56}" ry="9" fill="rgba(0,0,0,.22)"/>
    ${figureSVG(card)}
    ${fxFront(card)}
    <rect x="9" y="9" width="232" height="332" fill="url(#vig)"/>
  </g>
  <rect x="9" y="9" width="232" height="332" rx="10" fill="none" stroke="${INK}" stroke-width="2.4"/>
  ${frameExtras(card)}
  ${banners(card)}
  ${stats(card)}
  ${rarityGem(card)}
</svg>`;
}

function cardBackSVG() {
  let pent = '';
  FAMILY_ORDER.forEach((f, i) => {
    const a = (-90 + i * 72) * Math.PI / 180;
    const x = 125 + Math.cos(a) * 54, y = 166 + Math.sin(a) * 54;
    pent += `<circle cx="${r1(x)}" cy="${r1(y)}" r="15" fill="${FAMILIES[f].main}" stroke="${INK}" stroke-width="2.6"/>` + glyph(f, x, y, 0.8, '#fff', INK, 1.2);
  });
  let rules = '';
  for (let y = 30; y < 345; y += 18) rules += `<line x1="12" y1="${y}" x2="238" y2="${y}" stroke="#7c5a2e" stroke-width=".8" opacity=".25"/>`;
  return `<svg class="card-svg" viewBox="0 0 250 350" xmlns="http://www.w3.org/2000/svg">
  <path d="M6,8 Q60,3 125,5 T244,7 Q248,90 245,175 T246,342 Q180,347 125,345 T5,343 Q2,260 4,175 T6,8 Z" fill="#e6cb98" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <g clip-path="url(#card-clip)">${rules}</g>
  <path d="M18,20 Q125,14 232,20 Q236,175 232,330 Q125,336 18,330 Q14,175 18,20 Z" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="7 5" opacity=".7"/>
  <path d="M66,112 L125,72 L184,112 L162,220 L88,220 Z" fill="#fff8e6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M70,114 L125,78 L180,114 L159,216 L91,216 Z" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".5"/>
  ${pent}
  <circle cx="125" cy="166" r="24" fill="#ffe14d" stroke="${INK}" stroke-width="3"/>
  <text x="125" y="178" text-anchor="middle" font-family="Kalam, 'Patrick Hand', cursive" font-weight="700" font-size="32" fill="${INK}">5</text>
  <path d="M56,272 Q125,262 196,270" stroke="#ffe14d" stroke-width="22" fill="none" stroke-linecap="round" opacity=".9"/>
  <text x="125" y="282" text-anchor="middle" font-family="Kalam, 'Patrick Hand', cursive" font-weight="700" font-size="32" fill="${INK}" transform="rotate(-3 125 280)">${t('brandName')}</text>
  <g stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(200 300) scale(.55)">
    <circle cx="0" cy="-34" r="7" fill="${INK}"/><path d="M0,-27 L0,0 M0,-20 L-12,-8 M0,-20 L14,-30 M0,0 L-9,18 M0,0 L9,18 M14,-30 L22,-48"/>
  </g>
</svg>`;
}

function packSVG() {
  let stripes = '';
  FAMILY_ORDER.forEach((f, i) => { stripes += `<rect x="${44 + i * 32}" y="252" width="26" height="12" rx="2" fill="${FAMILIES[f].main}" stroke="${INK}" stroke-width="2" transform="rotate(${(i - 2) * 3} ${57 + i * 32} 258)"/>`; });
  const crimp = (y, dir) => { let d = `M20,${y}`; for (let x = 20; x < 230; x += 10) d += ` L${x + 5},${y + dir * 6} L${x + 10},${y}`; return d; };
  return `<svg class="pack-svg" viewBox="0 0 250 350" xmlns="http://www.w3.org/2000/svg">
  <path d="M20,30 Q125,26 230,30 L232,320 Q125,325 18,320 Z" fill="#d9b98a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <g opacity=".18" stroke="#5a3d17" stroke-width="1.2">${Array.from({ length: 16 }, (_, i) => `<line x1="24" y1="${44 + i * 17}" x2="228" y2="${42 + i * 17}"/>`).join('')}</g>
  <path d="${crimp(22, -1)} L230,38 L20,38 Z" fill="#c9a571" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="${crimp(328, 1)} L230,312 L20,312 Z" fill="#c9a571" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <rect x="58" y="62" width="134" height="120" rx="6" fill="#fff8e6" stroke="${INK}" stroke-width="3" transform="rotate(-3 125 122)"/>
  <rect x="92" y="54" width="66" height="18" fill="rgba(255,225,77,.75)" transform="rotate(4 125 63)"/>
  <polygon points="125,82 160,107 147,148 103,148 90,107" fill="#ffe14d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <text x="125" y="135" text-anchor="middle" font-family="Kalam, 'Patrick Hand', cursive" font-weight="700" font-size="40" fill="${INK}">5</text>
  <path d="M42,210 Q125,198 210,208" stroke="#ffe14d" stroke-width="26" fill="none" stroke-linecap="round" opacity=".95"/>
  <text x="125" y="222" text-anchor="middle" font-family="Kalam, 'Patrick Hand', cursive" font-weight="700" font-size="${LANG === 'tr' ? 40 : 34}" fill="${INK}" transform="rotate(-3 125 215)">${t('brandName')}</text>
  <text x="125" y="244" text-anchor="middle" font-family="'Patrick Hand', cursive" font-size="17" fill="${INK}">${t('packLabel')}</text>
  ${stripes}
  <circle cx="198" cy="284" r="18" fill="#ff6b6b" stroke="${INK}" stroke-width="2.6"/>
  <text x="198" y="291" text-anchor="middle" font-family="Kalam, cursive" font-weight="700" font-size="18" fill="#fff">x3</text>
  <g stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(52 300) scale(.6)">
    <circle cx="0" cy="-34" r="7" fill="${INK}"/><path d="M0,-27 L0,0 M0,-20 L-14,-30 M0,-20 L14,-30 M0,0 L-9,18 M0,0 L9,18"/>
  </g>
</svg>`;
}

/* Sayfaya bir kez eklenen ortak <defs> */
function injectDefs() {
  const fams = FAMILY_ORDER.map(f => {
    const F = FAMILIES[f];
    return `<radialGradient id="bg-${f}" cx=".5" cy=".55" r=".8"><stop offset="0" stop-color="${F.light}"/><stop offset=".5" stop-color="${F.mid}"/><stop offset="1" stop-color="${F.edge}"/></radialGradient>
      <radialGradient id="glow-${f}"><stop offset="0" stop-color="${F.light}" stop-opacity=".95"/><stop offset=".45" stop-color="${F.main}" stop-opacity=".45"/><stop offset="1" stop-color="${F.main}" stop-opacity="0"/></radialGradient>`;
  }).join('');
  const frames = {
    common: ['#c3c8cf', '#7d848e', '#4d535c'],
    uncommon: ['#f0b884', '#b06c34', '#6b3c17'],
    rare: ['#eaf4ff', '#8fb4dc', '#4c6f99'],
    epic: ['#e7c4ff', '#9b4ff0', '#4f1d94'],
    legendary: ['#fff4b0', '#ffc531', '#b0700a'],
  };
  const fr = Object.entries(frames).map(([k, c]) => `<linearGradient id="fr-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`).join('');
  const html = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>
    ${fams}${fr}
    <radialGradient id="glow-legendary"><stop offset="0" stop-color="#fff8d0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd23a" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow-epic"><stop offset="0" stop-color="#f3dcff" stop-opacity=".85"/><stop offset=".6" stop-color="#b86bff" stop-opacity=".25"/><stop offset="1" stop-color="#b86bff" stop-opacity="0"/></radialGradient>
    <radialGradient id="glow-rare"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".55" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
    <linearGradient id="parch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbedc9"/><stop offset=".6" stop-color="#ecd29b"/><stop offset="1" stop-color="#d3b075"/></linearGradient>
    <linearGradient id="parch2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e3bb"/><stop offset="1" stop-color="#d9bc84"/></linearGradient>
    <linearGradient id="blade-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d3de"/><stop offset=".5" stop-color="#f4f7fb"/><stop offset="1" stop-color="#9eabb9"/></linearGradient>
    <linearGradient id="atk-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc44d"/><stop offset="1" stop-color="#e0700f"/></linearGradient>
    <linearGradient id="hp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b70"/><stop offset="1" stop-color="#c41d2b"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="back-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262a44"/><stop offset="1" stop-color="#0c0d16"/></linearGradient>
    <linearGradient id="pack-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3256"/><stop offset=".5" stop-color="#171a2e"/><stop offset="1" stop-color="#0b0c15"/></linearGradient>
    <clipPath id="art-clip"><rect x="9" y="9" width="232" height="332" rx="10"/></clipPath>
    <clipPath id="card-clip"><rect x="1" y="1" width="248" height="348" rx="16"/></clipPath>
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', html);
}
