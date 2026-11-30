/* ============================================================
   BEŞ DİYAR — Arayüz (ekranlar, paket açma, deste, savaş)
   ============================================================ */

/* ---------- kayıt ---------- */
/* Kayıt anahtarı değişince eski kayıtlar sıfırlanır (herkes baştan başlar).
   Eski anahtarlar silinir; dil/ses tercihleri ayrı tutulduğu için kalır. */
const SAVE_KEY = 'besdiyar.save.v2';
try { localStorage.removeItem('besdiyar.save.v1'); } catch (_) {}
function newSave() {
  return { v: 1, name: '', gold: 0, packs: STARTER_PACKS, coll: {}, deck: [], stats: { w: 0, l: 0, g: 0 }, onboarded: false, opened: 0, tutorialDone: false };
}
/* Güvenli tamsayı: sayı olmayan her şey 0 olur */
const toInt = (x, lo = 0, hi = 1e9) => (Number.isFinite(+x) ? Math.min(hi, Math.max(lo, Math.floor(+x))) : 0);
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || s.v !== 1) return null;
    const out = newSave();
    out.name = typeof s.name === 'string' ? s.name.slice(0, 16) : '';
    out.gold = toInt(s.gold); out.packs = toInt(s.packs, 0, 9999); out.opened = toInt(s.opened);
    out.onboarded = !!s.onboarded;
    out.tutorialDone = s.tutorialDone != null ? !!s.tutorialDone : toInt(s.opened) > 0; // eski oyuncular zorlanmaz
    if (s.stats) out.stats = { w: toInt(s.stats.w), l: toInt(s.stats.l), g: toInt(s.stats.g) };
    if (s.coll && typeof s.coll === 'object') for (const [id, n] of Object.entries(s.coll)) if (CARD_BY_ID[id]) out.coll[id] = toInt(n, 0, 999);
    if (Array.isArray(s.deck)) out.deck = s.deck.filter(id => CARD_BY_ID[id]).slice(0, DECK_SIZE);
    return out;
  } catch (_) {}
  return null;
}
let S = loadSave() || newSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (_) {} }

/* ---------- küçük yardımcılar ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const owned = id => S.coll[id] || 0;
const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (_) {} };
const deckIssue = () => validDeckList(S.deck, owned);
const totalOwned = () => Object.values(S.coll).reduce((a, b) => a + b, 0);
const uniqueOwned = () => Object.keys(S.coll).filter(id => S.coll[id] > 0).length;

const SVG_CACHE = {};
function cardSvgCached(id) { return SVG_CACHE[id] || (SVG_CACHE[id] = cardSVG(CARD_BY_ID[id])); }
let BACK_SVG = null;
function backSvg() { return BACK_SVG || (BACK_SVG = cardBackSVG()); }
function cardHTML(id, cls = '') { const c = CARD_BY_ID[id]; return `<div class="cardv r-${c.rar} ${cls}">${cardSvgCached(id)}</div>`; }
function glyphIcon(fam, size = 18, color = '#fff') {
  return `<svg class="gi" width="${size}" height="${size}" viewBox="-13 -13 26 26">${glyph(fam, 0, 0, 1, color, 'none', 0)}</svg>`;
}

const ICON = {
  coin: `<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="10" fill="#ffcf40" stroke="#16121b" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#b07a0a" stroke-width="2"/></svg>`,
  pack: `<svg viewBox="0 0 24 24" class="ic"><rect x="5" y="2.5" width="14" height="19" rx="2" fill="#d9b98a" stroke="#1d1a22" stroke-width="2"/><path d="M5 7h14M5 17h14" stroke="#1d1a22" stroke-width="2"/><path d="M9 11h6" stroke="#1d1a22" stroke-width="2" stroke-linecap="round"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" class="ic"><path d="M4 9h4l5-4v14l-5-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 8.5c1.5 1.8 1.5 5.2 0 7M18.5 6c2.8 3.2 2.8 8.8 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" class="ic"><path d="M4 9h4l5-4v14l-5-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  deck: `<svg viewBox="0 0 24 24" class="ic"><rect x="7" y="3" width="12" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="6" width="12" height="16" rx="2" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="2"/></svg>`,
  home: `<svg viewBox="0 0 24 24" class="ic"><path d="M4 20 L12 4 L20 20 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 20 L12 13 L15 20" fill="currentColor"/></svg>`,
  packs: `<svg viewBox="0 0 24 24" class="ic"><rect x="6" y="2.5" width="12" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 7h12M6 17h12" stroke="currentColor" stroke-width="2"/><path d="M12 10 l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" class="ic"><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  quest: `<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 9l2 2 4-4M8 15h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" class="ic heart"><path d="M12 21 C3 15 2 9 6 6.5 C8.5 5 11 6 12 8 C13 6 15.5 5 18 6.5 C22 9 21 15 12 21 Z" stroke="#16121b" stroke-width="1.8"/></svg>`,
  close: `<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  bot: `<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="7" width="16" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="13" r="1.6" fill="currentColor"/><circle cx="15" cy="13" r="1.6" fill="currentColor"/><path d="M12 7V3.5M10 3.5h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  qr: `<svg viewBox="0 0 24 24" class="ic"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3" stroke="currentColor" stroke-width="2"/></svg>`,
  key: `<svg viewBox="0 0 24 24" class="ic"><circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h9M17 12v3M20 12v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
};

/* ---------- toast & modal ---------- */
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2300);
  setTimeout(() => el.remove(), 2700);
}
let modalOnClose = null;
function openModal(html, { cls = '', dismiss = true, onClose = null } = {}) {
  closeModal(true);
  modalOnClose = onClose;
  const ov = $('#overlay');
  ov.innerHTML = `<div class="modal-back ${dismiss ? 'dismiss' : ''}" data-act="${dismiss ? 'closeModal' : ''}"></div><div class="modal ${cls}">${html}</div>`;
  ov.classList.add('on');
}
function closeModal(silent) {
  const ov = $('#overlay');
  if (!ov.classList.contains('on')) return;
  ov.classList.remove('on');
  ov.innerHTML = '';
  const f = modalOnClose; modalOnClose = null;
  if (!silent && f) f();
}

/* ---------- ortak parçalar ---------- */
function avatarHTML(cls = '') { return `<div class="av ${cls}"><svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7" fill="#16121b"/><path d="M8 38 Q20 22 32 38" fill="#16121b"/></svg></div>`; }

function soundBtn(cls = '') { return `<button class="iconbtn sm snd ${cls}" data-act="toggleSound" aria-label="${t('sound')}">${Sound.muted ? ICON.soundOff : ICON.soundOn}</button>`; }
const DOODLE_FIGHTER = `<svg viewBox="0 0 60 80"><g fill="none" stroke="#1d1a22" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="26" cy="14" r="8" fill="#1d1a22"/><path d="M26 22 L26 50 M26 30 L12 42 M26 30 L42 22 M26 50 L16 72 M26 50 L38 70"/><path d="M42 22 L54 4" stroke-width="2.6"/><path d="M38 18 L46 26" stroke-width="2.6"/></g><path d="M48 2 l4 -1 M56 8 l3 1" stroke="#d63340" stroke-width="2" stroke-linecap="round"/></svg>`;
const SWORD_FLY = `<svg viewBox="-28 -46 56 84"><polygon points="0,-40 14,-26 14,10 -14,10 -14,-26" fill="url(#blade-g)" stroke="#16121b" stroke-width="3" stroke-linejoin="round"/><polygon points="0,-34 6,-27 6,6 -6,6 -6,-27" fill="#fff" opacity=".4"/><rect x="-24" y="9" width="48" height="8" rx="3" fill="#ffcf40" stroke="#16121b" stroke-width="2.6"/><rect x="-5" y="17" width="10" height="13" rx="2" fill="#8a5a2b" stroke="#16121b" stroke-width="2.4"/><circle cx="0" cy="33" r="5" fill="#ffcf40" stroke="#16121b" stroke-width="2.4"/></svg>`;
/* kartın kendi kalbinin birebir kopyası: dövüşte can burada azalır */
function hpOv(hp) {
  return `<div class="hp-ov"><svg viewBox="184 286 60 52"><path d="M214,334 C186,318 186,292 202,290 C208,289 212,292 214,297 C216,292 220,289 226,290 C242,292 242,318 214,334 Z" fill="url(#hp-g)" stroke="#16121b" stroke-width="3" stroke-linejoin="round"/><path d="M200,296 C196,298 195,304 197,308" stroke="#ffc2c5" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/><text x="214" y="322" text-anchor="middle" font-family="'Barlow Condensed', 'Arial Narrow', sans-serif" font-weight="800" font-size="31" fill="#fff" stroke="#16121b" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${hp}</text></svg></div>`;
}
function setHp(ov, v) { if (!ov) return; ov.querySelector('text').textContent = v; ov.classList.toggle('zero', +v <= 0); }
/* yazı-tura parasının yüzleri */
const COIN_KISS = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#ffcf40" stroke="#16121b" stroke-width="5"/><circle cx="60" cy="60" r="46" fill="none" stroke="#b07a0a" stroke-width="2.5" stroke-dasharray="5 4"/>
  <g fill="none" stroke="#16121b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="52" cy="36" r="9" fill="#16121b"/><path d="M52 45 L52 74 M52 74 L42 94 M52 74 L62 94 M52 53 L40 66 M52 53 L64 44 L66 38"/>
  </g>
  <path d="M67 36 q3 -3 5 0" stroke="#d63340" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M80 30 c-3 -4 -9 -1 -5 4 l5 5 l5 -5 c4 -5 -2 -8 -5 -4z" fill="#ff5a64" stroke="#16121b" stroke-width="2"/>
  <path d="M90 18 c-2 -3 -6 -1 -4 2.5 l4 4 l4 -4 c2 -3.5 -2 -5.5 -4 -2.5z" fill="#ff8fa0" stroke="#16121b" stroke-width="1.6"/>
</svg>`;
const COIN_BACK = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#ffcf40" stroke="#16121b" stroke-width="5"/><circle cx="60" cy="60" r="46" fill="none" stroke="#b07a0a" stroke-width="2.5" stroke-dasharray="5 4"/>
  <polygon points="60,26 92,49 80,86 40,86 28,49" fill="#fff3b0" stroke="#16121b" stroke-width="4" stroke-linejoin="round"/>
  <text x="60" y="74" text-anchor="middle" font-family="Kalam, cursive" font-weight="700" font-size="34" fill="#16121b">5</text></svg>`;
const DOODLE_ARROW = `<svg viewBox="0 0 80 50"><path d="M4 8 C 24 4, 48 14, 70 38" fill="none" stroke="#2b59c3" stroke-width="3" stroke-linecap="round"/><path d="M58 38 L71 40 L68 27" fill="none" stroke="#2b59c3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function langBtn() { return `<button class="iconbtn sm lang" data-act="setLang" data-lang="${LANG === 'en' ? 'tr' : 'en'}" aria-label="${t('language')}">${LANG === 'en' ? 'EN' : 'TR'}</button>`; }
function langSwitch() { return `<span class="langsw"><button class="${LANG === 'en' ? 'on' : ''}" data-act="setLang" data-lang="en">English</button><button class="${LANG === 'tr' ? 'on' : ''}" data-act="setLang" data-lang="tr">Türkçe</button></span>`; }
function setLang(l) {
  if (l !== 'en' && l !== 'tr') return;
  LANG = l;
  try { localStorage.setItem(LANG_KEY, l); } catch (_) {}
  document.documentElement.lang = l;
  document.title = t('brandName');
  for (const k of Object.keys(SVG_CACHE)) delete SVG_CACHE[k];
  BACK_SVG = null;
  const ovOn = $('#overlay').classList.contains('on');
  const welcome = !!$('.m-welcome'), prof = !!$('[data-form="name"]');
  if (current && current !== 'battle') go(current);
  if (welcome) onboarding(); else if (prof) profileModal(); else if (ovOn && !$('.opening')) closeModal(true);
  toast(t('langToast'));
}
function topbar() {
  return `<header class="topbar">
    <button class="profile" data-act="profile">${avatarHTML('me')}<div class="pinfo"><div class="pname">${esc(S.name || t('player'))}</div><div class="prec">${t('wl', { w: S.stats.w, l: S.stats.l })}</div></div></button>
    <div class="spacer"></div>
    ${langBtn()}
    ${soundBtn()}
    <div class="pill" title="${t('gold')}">${ICON.coin}<span>${S.gold}</span></div>
    <button class="pill" data-act="nav" data-to="packs" title="${t('packs')}">${ICON.pack}<span>${S.packs}</span></button>
  </header>`;
}

function navHTML(active) {
  const item = (to, icon, label) => `<button class="nav-it ${active === to ? 'on' : ''} ${to === 'home' ? 'center' : ''}" data-act="nav" data-to="${to}">${icon}<span>${label}</span>${to === 'packs' && S.packs > 0 ? `<i class="dot">${S.packs}</i>` : ''}</button>`;
  return `<nav class="bottomnav">${item('packs', ICON.packs, t('navPacks'))}${item('deck', ICON.deck, t('navDeck'))}${item('home', ICON.home, t('navHome'))}${item('ranks', ICON.trophy, t('navRanks'))}${item('quests', ICON.quest, t('navQuests'))}</nav>`;
}

function famLabel(fam) { const F = FAMILIES[fam]; return `<span class="famtag" style="--fc:${F.main}">${glyphIcon(fam, 14)} ${upperL(famName(fam))} · ${esc(famRegion(fam))}</span>`; }

/* ---------- router ---------- */
let current = null;
let pendingJoin = null;
const SCREENS = {};
function go(name, params = {}) {
  if (current && SCREENS[current] && SCREENS[current].leave) SCREENS[current].leave(name);
  current = name;
  const root = $('#screen');
  root.className = 's-' + name;
  root.innerHTML = SCREENS[name].render(params);
  if (SCREENS[name].mount) SCREENS[name].mount(params);
  renderDoodles(name);
  if (name !== 'battle') Sound.menuStart();
}
/* ilk dokunuşta ses açılınca menüdeysek menü müziğini başlat */
let doodleT = null;
window.addEventListener('resize', () => { clearTimeout(doodleT); doodleT = setTimeout(() => { if (current) renderDoodles(current); }, 200); });
Sound.onReady = () => { if (current !== 'battle') Sound.menuStart(); };
function refresh() { if (current && !['battle', 'host', 'join'].includes(current)) go(current); }

/* ======================= ANA ÜS ======================= */
let heroIdx = 0;
function heroList() {
  const src = S.deck.length ? [...new Set(S.deck)] : Object.keys(S.coll);
  return src.map(id => CARD_BY_ID[id]).sort((a, b) => RARITIES[b.rar].order - RARITIES[a.rar].order || cardPower(b) - cardPower(a));
}
SCREENS.home = {
  render() {
    const list = heroList();
    const feat = list.length ? list[heroIdx % list.length] : CARD_BY_ID['f1'];
    const F = FAMILIES[feat.fam];
    const issue = deckIssue();
    const p = deckPower(S.deck);
    return `${topbar()}
    <section class="home" style="--fam:${F.main}">
      <div class="brandrow">
        <div class="brand"><div class="brand-t">${t('brandA')} <b>${t('brandB')}</b></div><div class="brand-s">${t('brandSub')}</div></div>
        <div class="doodle d-brand">${DOODLE_FIGHTER}</div>
      </div>
      <div class="showcase">
        <div class="hero-glow"></div>
        <button class="hero-card ${list.length ? '' : 'locked'}" data-act="cycleHero" aria-label="${t('featured')}"><i class="tape t1"></i><i class="tape t2"></i>${cardHTML(feat.id)}</button>
      </div>
      <div class="hero-cap">${list.length
        ? `<span class="hc-note">★ ${t('heroNote')} <em>${t('tapNextCard')}</em></span><span class="hc-role">${esc(cRole(feat))} · ${famLabel(feat.fam)}</span>`
        : `<span class="hc-note">${t('emptyColl')}</span><span class="hc-role">${t('openGifts')}</span>`}</div>
      <div class="notes">
        <button class="rail-btn hot" data-act="demoPack"><span>${t('railFree')}</span><em>${t('railFreeSub')}</em></button>
        <button class="rail-btn" data-act="nav" data-to="quests"><span>${t('railQuest')}</span><em>${t('railQuestSub')}</em></button>
        <button class="rail-btn" data-act="howto"><span>${t('railHow')}</span><em>${t('railHowSub')}</em></button>
      </div>
    </section>
    <section class="playzone">
      <button class="deckline ${issue ? 'bad' : ''}" data-act="nav" data-to="deck">
        <span>${t('deckLbl')} <b>${S.deck.length}/${DECK_SIZE}</b></span><i></i><span>${t('powerLbl')} <b>${p}/${DECK_POWER_CAP}</b></span><i></i><span class="go">${issue ? t('complete') : t('edit')}</span>
      </button>
      <button class="btn btn-play" data-act="play"><span>${t('play')}</span><small>${t('playSub')}</small></button>
    </section>
    ${navHTML('home')}`;
  },
};

/* ======================= PAKETLER ======================= */
SCREENS.packs = {
  render() {
    const odds = ['legendary', 'epic', 'rare', 'uncommon', 'common'].map(r => `<li><i style="background:${RARITIES[r].color}"></i><span>${RARITIES[r].name}</span><b>${LANG === 'tr' ? '%' + String(RARITIES[r].chance).replace('.', ',') : RARITIES[r].chance + '%'}</b></li>`).join('');
    return `${topbar()}
    <div class="page">
      <h1 class="ptitle">${t('packsTitle')}</h1>
      <div class="packstage">
        <div class="packbig ${S.packs ? '' : 'empty'}">${packSVG()}<div class="packcount">x${S.packs}</div></div>
      </div>
      <div class="stack">
        <button class="btn btn-wide" data-act="openPack" ${S.packs ? '' : 'disabled'}><span>${t('openPack')}</span></button>
        <button class="btn btn-ghost btn-wide shopbtn" data-act="buyPack" ${S.gold >= PACK_PRICE ? '' : 'disabled'}><span>${t('buyPack')} · ${ICON.coin} ${PACK_PRICE}</span></button>
        <div class="shopnote">${S.gold >= PACK_PRICE ? t('youHaveGold', { n: S.gold }) : t('needGold', { n: PACK_PRICE - S.gold })}</div>
        <button class="btn btn-ghost btn-wide" data-act="demoPack"><span>${t('getFree')}</span></button>
      </div>
      <div class="panel">
        <div class="panel-h">${t('packContents', { n: PACK_SIZE })}</div>
        <ul class="odds">${odds}</ul>
        <p class="muted small">${t('packNote')}</p>
      </div>
    </div>
    ${navHTML('packs')}`;
  },
};

/* ---------- paket açma ---------- */
const PackOpen = {
  ids: [], news: [], i: 0, stage: 'pack',
  start() {
    if (S.packs <= 0) { toast(t('noPacks')); return; }
    S.packs--;
    const ids = openPack();
    const news = [];
    ids.forEach(id => { news.push(!S.coll[id]); S.coll[id] = (S.coll[id] || 0) + 1; });
    S.opened++;
    const autoBuilt = this.ensureDeck();
    persist();
    Object.assign(this, { ids, news, i: 0, stage: 'pack', autoBuilt });
    const ov = $('#overlay');
    closeModal(true);
    ov.innerHTML = `<div class="opening">
      <div class="op-rays"></div>
      <div class="op-stage" id="opStage"></div>
      <div class="op-foot" id="opFoot"></div>
    </div>`;
    ov.classList.add('on');
    this.renderPack();
  },
  ensureDeck() {
    if (!deckIssue()) return false;
    if (S.deck.length > 0 && S.deck.length < DECK_SIZE) return false; // oyuncu kendi diziyorsa dokunma
    const d = autoDeck(S.coll);
    if (d && (!S.deck.length || deckIssue())) { S.deck = d; return true; }
    return false;
  },
  renderPack() {
    $('#opStage').innerHTML = `<button class="op-pack" data-act="tearPack">${packSVG()}</button>`;
    $('#opFoot').innerHTML = `<div class="op-hint">${t('tapPack')}</div>`;
  },
  async tear() {
    if (this.stage !== 'pack') return;
    this.stage = 'tearing';
    const p = $('.op-pack');
    p.classList.add('shake');
    Sound.packShake();
    buzz([20, 40, 20]);
    await sleep(650);
    p.classList.add('burst');
    Sound.packBurst();
    const best = this.ids.reduce((b, id) => Math.max(b, RARITIES[CARD_BY_ID[id].rar].order), 0);
    $('.opening').style.setProperty('--burst', Object.values(RARITIES).find(r => r.order === best).color);
    $('.opening').classList.add('flash');
    await sleep(380);
    this.stage = 'cards';
    this.renderCard();
  },
  renderCard() {
    const id = this.ids[this.i], c = CARD_BY_ID[id];
    this.flipped = false;
    $('.opening').classList.remove('flash');
    $('#opStage').innerHTML = `
      <div class="op-count">${this.i + 1} / ${this.ids.length}</div>
      <button class="op-card glow-${c.rar}" data-act="flipOp">
        <div class="flip"><div class="face back">${backSvg()}</div><div class="face front">${cardHTML(id)}</div></div>
      </button>
      <div class="op-label" id="opLabel"></div>`;
    $('#opFoot').innerHTML = `<div class="op-hint">${t('flipCard')}</div>`;
  },
  async flip() {
    if (this.stage !== 'cards') return;
    const id = this.ids[this.i], c = CARD_BY_ID[id];
    if (!this.flipped) {
      this.flipped = true;
      $('.op-card').classList.add('flipped');
      Sound.reveal(c.rar);
      const big = c.rar === 'legendary' || c.rar === 'epic';
      if (big) { $('.opening').style.setProperty('--burst', RARITIES[c.rar].color); $('.opening').classList.add('flash', 'rays-' + c.rar); buzz(c.rar === 'legendary' ? [60, 60, 120] : [40]); }
      else buzz(15);
      await sleep(450);
      $('#opLabel').innerHTML = `<span class="rar-chip r-${c.rar}">${RARITIES[c.rar].name}</span>${this.news[this.i] ? `<span class="new-chip">${t('newBang')}</span>` : `<span class="dup-chip">x${owned(id)}</span>`}<div class="op-name">${esc(cName(c))} <small>${esc(cRole(c))}</small></div>`;
      $('#opFoot').innerHTML = `<div class="op-hint">${this.i < this.ids.length - 1 ? t('tapNext') : t('tapSummary')}</div>`;
      return;
    }
    $('.opening').classList.remove('rays-legendary', 'rays-epic');
    this.i++;
    if (this.i < this.ids.length) this.renderCard();
    else this.summary();
  },
  summary() {
    this.stage = 'summary';
    $('.opening').classList.remove('flash');
    $('#opStage').innerHTML = `<div class="op-title">${t('fromPack')}</div>
      <div class="op-row">${this.ids.map((id, k) => `<button class="op-mini" data-act="cardInfo" data-id="${id}">${cardHTML(id)}${this.news[k] ? `<span class="new-chip">${t('newTag')}</span>` : ''}</button>`).join('')}</div>
      ${this.autoBuilt ? `<p class="muted center small">${t('autoBuilt')}</p>` : ''}`;
    $('#opFoot').innerHTML = `<div class="stack">
      ${S.packs > 0 ? `<button class="btn btn-wide" data-act="openPack"><span>${t('openAnother', { n: S.packs })}</span></button>` : `<button class="btn btn-wide" data-act="demoOpen"><span>${t('openFreeDemo')}</span></button>`}
      <button class="btn btn-ghost btn-wide" data-act="closeOpening"><span>${t('ok')}</span></button>
    </div>`;
  },
  close() {
    $('#overlay').classList.remove('on');
    $('#overlay').innerHTML = '';
    if (pendingJoin && !deckIssue()) { const code = pendingJoin; pendingJoin = null; askJoin(code); return; }
    refresh();
  },
};

/* ======================= DESTE ======================= */
let deckFilter = 'all';
SCREENS.deck = {
  render() {
    const p = deckPower(S.deck);
    const issue = deckIssue();
    const pct = Math.min(100, (p / DECK_POWER_CAP) * 100);
    const slots = Array.from({ length: DECK_SIZE }, (_, i) => S.deck[i]
      ? `<button class="slotc" data-act="removeAt" data-i="${i}">${cardHTML(S.deck[i])}</button>`
      : `<div class="slotc empty"><span>${i + 1}</span></div>`).join('');
    const chips = ['all', ...FAMILY_ORDER].map(f => `<button class="fchip ${deckFilter === f ? 'on' : ''}" data-act="filter" data-f="${f}" style="--fc:${f === 'all' ? '#ffd60a' : FAMILIES[f].main}">${f === 'all' ? t('all') : glyphIcon(f, 16) + `<span>${upperL(famName(f))}</span>`}</button>`).join('');
    let list = CARDS.slice();
    if (deckFilter !== 'all') list = list.filter(c => c.fam === deckFilter);
    list.sort((a, b) => (owned(b.id) > 0) - (owned(a.id) > 0) || RARITIES[b.rar].order - RARITIES[a.rar].order || cardPower(b) - cardPower(a));
    const grid = list.map(c => {
      const n = owned(c.id);
      if (!n) return `<div class="collc locked"><div class="lockface r-${c.rar}"><span>?</span><small>${RARITIES[c.rar].name}</small></div></div>`;
      const inDeck = countIn(S.deck, c.id);
      return `<button class="collc ${inDeck ? 'indeck' : ''}" data-act="cardInfo" data-id="${c.id}">${cardHTML(c.id)}<span class="cap">${esc(cName(c))}</span><span class="cnt">x${n}</span>${inDeck ? `<span class="indeck-b">${t('inDeck')}${inDeck > 1 ? ' x' + inDeck : ''}</span>` : ''}</button>`;
    }).join('');
    return `${topbar()}
    <div class="page">
      <div class="phead"><h1 class="ptitle">${t('deckTitle')}</h1><div class="phead-btns"><button class="btn btn-sm" data-act="fillDeck" ${S.deck.length > 0 && S.deck.length < DECK_SIZE ? '' : 'disabled'}><span>${t('fill')}</span></button><button class="btn btn-sm btn-ghost" data-act="autoDeck"><span>${t('auto')}</span></button><button class="btn btn-sm btn-ghost" data-act="clearDeck"><span>${t('clear')}</span></button></div></div>
      <div class="meter ${p > DECK_POWER_CAP ? 'over' : ''}">
        <div class="meter-top"><span>${t('totalPower')} <small>${t('hpPlusAtk')}</small></span><b>${p} / ${DECK_POWER_CAP}</b></div>
        <div class="meter-bar"><i style="width:${pct}%"></i></div>
        <div class="meter-sub"><span>${t('nCards', { n: S.deck.length, m: DECK_SIZE })}</span><span class="${issue ? 'warn' : 'ok'}">${issue ? esc(issue) : t('deckReady')}</span></div>
      </div>
      <div class="deckgrid">${slots}</div>
      <div class="phead sub"><h2>${t('collection')} <small>${uniqueOwned()}/${CARDS.length}</small></h2></div>
      <div class="fchips">${chips}</div>
      <div class="collgrid">${grid}</div>
    </div>
    ${navHTML('deck')}`;
  },
};

function cardInfo(id) {
  const c = CARD_BY_ID[id], F = FAMILIES[c.fam];
  const n = owned(id), inDeck = countIn(S.deck, id);
  const canAdd = n > inDeck && S.deck.length < DECK_SIZE;
  const fromDeckScreen = current === 'deck' && !$('.opening');
  openModal(`
    <button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="info-card">${cardHTML(id)}</div>
    <div class="info-body">
      <div class="info-name">${esc(cName(c))}</div>
      <div class="info-role">${esc(cRole(c))} · <span class="rar-chip r-${c.rar}">${RARITIES[c.rar].name}</span></div>
      <div class="info-fam">${famLabel(c.fam)} · ${esc(cClan(c))}</div>
      <div class="info-elem"><span class="good">${t('strongVs')} ${glyphIcon(BEATS[c.fam], 14)} ${esc(famName(BEATS[c.fam]))}</span><span class="bad">${t('weakVs')} ${glyphIcon(beatenBy(c.fam), 14)} ${esc(famName(beatenBy(c.fam)))}</span></div>
      <p class="info-lore">“${esc(cLore(c))}”</p>
      <div class="info-stats"><span>${t('attack')} <b>${c.atk}</b></span><span>${t('health')} <b>${c.hp}</b></span><span>${t('power')} <b>${cardPower(c)}</b></span><span>${t('owned')} <b>x${n}</b></span></div>
      ${fromDeckScreen ? `<div class="stack">
        ${inDeck ? `<button class="btn btn-ghost btn-wide" data-act="deckRemove" data-id="${id}"><span>${t('removeFromDeck')}</span></button>` : ''}
        <button class="btn btn-wide" data-act="deckAdd" data-id="${id}" ${canAdd ? '' : 'disabled'}><span>${n <= inDeck ? t('allCopiesIn') : S.deck.length >= DECK_SIZE ? t('deckFull') : t('addToDeck')}</span></button>
      </div>` : ''}
    </div>`, { cls: 'm-info' });
}

function deckAdd(id) {
  if (S.deck.length >= DECK_SIZE) return toast(t('deckFullToast'));
  if (countIn(S.deck, id) >= owned(id)) return toast(t('noMoreCopies'));
  const p = deckPower(S.deck) + cardPower(CARD_BY_ID[id]);
  if (p > DECK_POWER_CAP) return toast(t('powerCapToast', { p, cap: DECK_POWER_CAP }), 'bad');
  S.deck.push(id); persist(); closeModal(true); go('deck');
}
function deckRemove(id) { const i = S.deck.indexOf(id); if (i >= 0) S.deck.splice(i, 1); persist(); closeModal(true); go('deck'); }

/* ======================= SIRALAMA / GÖREVLER ======================= */
SCREENS.ranks = {
  render() {
    const g = S.stats.w + S.stats.l;
    const rate = g ? Math.round((S.stats.w / g) * 100) : 0;
    return `${topbar()}
    <div class="page">
      <h1 class="ptitle">${t('ranksTitle')} <small>${t('season0')}</small></h1>
      <div class="panel me-rank">
        ${avatarHTML('big')}
        <div><div class="pname">${esc(S.name || t('player'))}</div><div class="muted">${t('deviceStats')}</div></div>
      </div>
      <div class="statgrid">
        <div><b>${S.stats.w}</b><span>${t('wins')}</span></div>
        <div><b>${S.stats.l}</b><span>${t('losses')}</span></div>
        <div><b>${LANG === 'tr' ? '%' + rate : rate + '%'}</b><span>${t('winRate')}</span></div>
        <div><b>${S.gold}</b><span>${t('goldUp')}</span></div>
        <div><b>${uniqueOwned()}/${CARDS.length}</b><span>${t('collUp')}</span></div>
        <div><b>${S.opened}</b><span>${t('packsOpened')}</span></div>
      </div>
      <div class="panel soon">
        <div class="panel-h">${ICON.globe} ${t('onlineBoard')}</div>
        <p class="muted">${t('onlineBoardNote')}</p>
      </div>
    </div>
    ${navHTML('ranks')}`;
  },
};

SCREENS.quests = {
  render() {
    const q = [
      [t('q1t'), t('q1d'), ''],
      [t('q2t'), t('q2d'), ''],
      [t('q3t'), t('q3d'), ''],
    ];
    return `${topbar()}
    <div class="page">
      <h1 class="ptitle">${t('questsTitle')} <small>${t('soonUp')}</small></h1>
      <p class="muted">${t('questsNote')}</p>
      <div class="quests">${q.map(([qt, qd]) => `<div class="quest"><div class="q-box"></div><div class="q-t">${qt}</div><div class="q-d">${qd}</div><div class="q-r">${ICON.pack}<span>${t('plusPack')}</span></div><div class="q-lock">${t('soonUp')}</div></div>`).join('')}</div>
      <button class="btn btn-ghost btn-wide" data-act="demoPack"><span>${t('freeDemoForNow')}</span></button>
    </div>
    ${navHTML('quests')}`;
  },
};

/* ======================= MOD SEÇİMİ / ODA ======================= */
function playMenu() {
  const issue = deckIssue();
  if (issue) { toast(t('finishDeckFirst', { issue })); go('deck'); return; }
  openModal(`
    <div class="sheet-h">${t('chooseMode')}</div>
    <button class="mode" data-act="startBot"><div class="mode-ic">${ICON.bot}</div><div><b>${t('vsBot')}</b><span>${t('vsBotSub')}</span></div></button>
    <button class="mode hot" data-act="hostRoom"><div class="mode-ic">${ICON.qr}</div><div><b>${t('hostRoom')}</b><span>${t('hostRoomSub')}</span></div></button>
    <button class="mode" data-act="joinRoom"><div class="mode-ic">${ICON.key}</div><div><b>${t('joinCode')}</b><span>${t('joinCodeSub')}</span></div></button>
    <button class="mode off" disabled><div class="mode-ic">${ICON.globe}</div><div><b>${t('online')}</b><span>${t('onlineSub')}</span></div></button>
  `, { cls: 'sheet' });
}

let hostState = null;
SCREENS.host = {
  render() {
    return `<div class="page room">
      <div class="phead"><h1 class="ptitle">${t('hostTitle')}</h1><button class="iconbtn" data-act="leaveRoom">${ICON.close}</button></div>
      <div class="qrbox" id="qrbox"><div class="spinner"></div></div>
      <div class="roomcode" id="roomcode">····</div>
      <div class="status" id="roomStatus">${t('opening')}</div>
      <p class="keepopen">${t('keepOpen')}</p>
      <div class="panel small">
        <div class="panel-h">${t('howConnect')}</div>
        <ol class="steps"><li>${t('step1')}</li><li>${t('step2')}</li><li>${t('step3')}</li></ol>
        <p class="muted small" id="roomWarn"></p>
      </div>
    </div>`;
  },
  mount() {
    hostState = { code: null };
    if (isLocalOnlyUrl()) $('#roomWarn').textContent = t('localWarn');
    Net.host({
      onCode(code) {
        hostState.code = code;
        const url = joinUrlFor(code);
        let img = '';
        try { if (typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(url); q.make(); img = `<img alt="QR" src="${q.createDataURL(8, 2)}">`; } } catch (_) {}
        $('#qrbox').innerHTML = img || `<div class="muted small">${t('qrFail')}</div>`;
        $('#roomcode').textContent = code;
        $('#roomStatus').innerHTML = `<span class="pulse"></span> ${t('waitingOpp')}`;
      },
      onConn(conn) {
        $('#roomStatus').textContent = t('someoneJoined');
        conn.on('data', onHostData);
        conn.on('close', () => Online.peerLeft());
        conn.send({ t: 'hello', v: NET_PROTO, name: S.name, deck: S.deck });
      },
      onStatus(st) {
        const el = $('#roomStatus');
        if (!el) return;
        el.innerHTML = st === 'reconnecting' ? `<span class="pulse warn"></span> ${t('hostReconnecting')}` : `<span class="pulse"></span> ${t('waitingOpp')}`;
      },
      onError(msg) { const el = $('#roomStatus'); if (el) el.innerHTML = `<span class="err">${esc(msg)}</span><button class="btn btn-sm" data-act="hostRoom"><span>${t('retry')}</span></button>`; },
    });
    keepAwake(true);
  },
  leave(next) { if (next !== 'battle') { Net.close(); keepAwake(false); } },
};

SCREENS.join = {
  render(p) {
    return `<div class="page room">
      <div class="phead"><h1 class="ptitle">${t('joinTitle')}</h1><button class="iconbtn" data-act="leaveRoom">${ICON.close}</button></div>
      <p class="muted">${t('joinNote')}</p>
      <form class="codeform" data-form="join">
        <input id="codeIn" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${t('codePh')}" value="${esc(p.code || '')}">
        <button class="btn btn-wide" type="submit"><span>${t('join')}</span></button>
      </form>
      <div class="status" id="joinStatus"></div>
    </div>`;
  },
  mount(p) {
    const inp = $('#codeIn');
    inp.addEventListener('input', () => { inp.value = cleanCode(inp.value); });
    if (p.code) doJoin(p.code); else inp.focus();
  },
  leave(next) { if (next !== 'battle') Net.close(); },
};

function doJoin(code) {
  code = cleanCode(code);
  if (code.length !== 4) return toast(t('code4'));
  const st = $('#joinStatus');
  if (st) st.innerHTML = `<span class="pulse"></span> ${t('connectingTo', { code })}`;
  Net.join(code, {
    onStatus(n, m) { const el = $('#joinStatus'); if (el) el.innerHTML = `<span class="pulse"></span> ${t('searchingRoom', { code, n, m })}`; },
    onConn(conn) {
      if ($('#joinStatus')) $('#joinStatus').textContent = t('connected');
      conn.on('data', onGuestData);
      conn.on('close', () => Online.peerLeft());
      const loan = !!deckIssue();
      if (loan) toast(t('loanDeck'));
      conn.send({ t: 'hello', v: NET_PROTO, name: S.name || t('player'), deck: loan ? TUT_DECK : S.deck });
    },
    onError(msg) { const el = $('#joinStatus'); if (el) el.innerHTML = `<span class="err">${esc(msg)}</span><button class="btn btn-sm" data-act="retryJoin" data-code="${esc(code)}"><span>${t('retry')}</span></button>`; else toast(msg, 'bad'); },
  });
}

function askJoin(code) {
  openModal(`<div class="sheet-h">${t('invite')}</div><p>${t('inviteText', { code: esc(code) })}</p>
    <div class="stack"><button class="btn btn-wide" data-act="joinCode" data-code="${esc(code)}"><span>${t('join')}</span></button><button class="btn btn-ghost btn-wide" data-act="closeModal"><span>${t('notNow')}</span></button></div>`, { cls: 'sheet' });
}

/* ---------- online protokol ---------- */
const Online = {
  match: null, oppName: '', wantMe: false, wantOpp: false,
  peerLeft() { if (current === 'battle' && Battle.ctx && Battle.ctx.mode !== 'bot') Battle.peerLeft(); else if (current === 'host' || current === 'join') toast(t('connClosed'), 'bad'); },
};

function cleanName(n) { return String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16) || t('opponent'); }

function onHostData(d) {
  if (!d || typeof d !== 'object') return;
  const m = Online.match;
  if (d.t === 'hello') {
    if (d.v !== NET_PROTO) { Net.send({ t: 'reject', code: 'version' }); return; }
    const bad = validDeckList(d.deck, null);
    if (bad) { Net.send({ t: 'reject', code: 'deck' }); return; }
    Online.oppName = cleanName(d.name);
    Online.oppDeck = d.deck.slice();
    startHostMatch();
  } else if (d.t === 'pick' && m) m.pick(1, d.i | 0);
  else if (d.t === 'ready' && m) m.ready(1);
  else if (d.t === 'rematch') { Online.wantOpp = true; Battle.oppWantsRematch(); maybeRematch(); }
  else if (d.t === 'bye') Online.peerLeft();
}
function startHostMatch() {
  Online.wantMe = Online.wantOpp = false;
  let match;
  match = new Match([{ name: S.name, deck: S.deck.slice() }, { name: Online.oppName, deck: Online.oppDeck }],
    (i, msg) => (i === 0 ? Battle.onMsg(msg) : Net.send({ t: 'm', m: msg })));
  if (Online.match) Online.match.destroy();
  Online.match = match;
  if (current !== 'battle') Battle.begin({ mode: 'host', pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => { Net.send({ t: 'bye' }); const s0 = Net.session; setTimeout(() => { if (Net.session === s0) Net.close(); }, 200); }, rematch: () => { Online.wantMe = true; Net.send({ t: 'rematch' }); maybeRematch(); } });
  else Battle.ctx = { ...Battle.ctx, pick: i => match.pick(0, i), ready: () => match.ready(0) };
  match.start();
}
function maybeRematch() { if (Online.wantMe && Online.wantOpp) startHostMatch(); }

/* Host'tan gelen oyun mesajlarını katı şemaya göre temizle (sayılar sayı, kart id'leri geçerli) */
function sanitizeMsg(m) {
  if (!m || typeof m !== 'object') return null;
  const pub = p => ({ name: cleanName(p && p.name), lives: toInt(p && p.lives, 0, START_LIVES), gold: toInt(p && p.gold, 0, 99999), pile: toInt(p && p.pile, 0, DECK_SIZE) });
  const cid = id => (typeof id === 'string' && CARD_BY_ID[id] ? id : null);
  switch (m.t) {
    case 'start': return { t: 'start', first: m.first === 'me' ? 'me' : 'opp', me: pub(m.me), opp: pub(m.opp) };
    case 'oppPicked': return { t: 'oppPicked' };
    case 'round': {
      const hand = Array.isArray(m.hand) ? m.hand.map(cid) : [];
      if (!hand.length || hand.length > HAND_SIZE || hand.some(x => !x)) return null;
      return { t: 'round', round: toInt(m.round, 1, 9999), hand, secs: toInt(m.secs, 5, 120) || PICK_SECONDS, first: m.first === 'me' ? 'me' : 'opp', me: pub(m.me), opp: pub(m.opp) };
    }
    case 'reveal': {
      const mine = cid(m.mine), theirs = cid(m.theirs);
      if (!mine || !theirs || !Array.isArray(m.steps) || !m.steps.length) return null;
      return {
        t: 'reveal', round: toInt(m.round, 1, 9999), mine, theirs,
        steps: m.steps.slice(0, 40).map(s => ({ me: toInt(s && s.me, 0, 99), opp: toInt(s && s.opp, 0, 99), mine: !!(s && s.mine) })),
        first: m.first === 'me' ? 'me' : 'opp',
        result: ['win', 'lose', 'draw'].includes(m.result) ? m.result : 'draw',
        gain: toInt(m.gain, 0, 99), oppGain: toInt(m.oppGain, 0, 99), me: pub(m.me), opp: pub(m.opp),
        bonus: { me: toInt(m.bonus && m.bonus.me, 0, 1), opp: toInt(m.bonus && m.bonus.opp, 0, 1) },
      };
    }
    case 'end': return { t: 'end', result: m.result === 'win' ? 'win' : 'lose', rounds: toInt(m.rounds, 1, 9999), me: pub(m.me), opp: pub(m.opp) };
    default: return null;
  }
}

function onGuestData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'm') { d = { t: 'm', m: sanitizeMsg(d.m) }; if (!d.m) return; }
  if (d.t === 'reject') { toast(({ version: t('rejVersion'), deck: t('rejDeck'), full: t('rejFull') })[d.code] || t('rejected'), 'bad'); Net.close(); go('home'); }
  else if (d.t === 'hello') { Online.oppName = cleanName(d.name); }
  else if (d.t === 'm' && d.m) {
    if (d.m.t === 'start' && current !== 'battle') {
      Battle.begin({ mode: 'guest', pick: i => Net.send({ t: 'pick', i }), ready: () => Net.send({ t: 'ready' }), leave: () => { Net.send({ t: 'bye' }); const s0 = Net.session; setTimeout(() => { if (Net.session === s0) Net.close(); }, 200); }, rematch: () => Net.send({ t: 'rematch' }) });
    }
    Battle.onMsg(d.m);
  } else if (d.t === 'rematch') Battle.oppWantsRematch();
  else if (d.t === 'bye') Online.peerLeft();
}

/* ======================= SAVAŞ ======================= */
function startBot() {
  closeModal(true);
  const issue = deckIssue();
  if (issue) { toast(issue); go('deck'); return; }
  const botDeck = buildBotDeck(deckPower(S.deck));
  let match;
  const bot = makeBot(() => match, 1);
  match = new Match([{ name: S.name, deck: S.deck.slice() }, { name: t('botName'), deck: botDeck }], (i, m) => (i === 0 ? Battle.onMsg(m) : bot(m)));
  Battle.begin({ mode: 'bot', match, pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => match.destroy(), rematch: () => { match.destroy(); startBot(); } });
  match.start();
}

/* ---------- eğitim maçı ---------- */
const TUT_DECK = ['f2', 's5', 'f7', 'w7', 's7', 'e7', 'l10', 'w9', 's10', 'e8'];   // toplam güç 49
const TUT_BOT = ['f9', 'f10', 'l9', 'l10', 'w10', 'w9', 's9', 's10', 'e9', 'e10']; // zayıf antrenman mankeni
function startTutorial() {
  closeModal(true);
  let match;
  const bot = makeBot(() => match, 1);
  match = new Match([{ name: S.name, deck: TUT_DECK }, { name: t('dummyName'), deck: TUT_BOT }], (i, m) => (i === 0 ? Battle.onMsg(m) : bot(m)), { lives: 3 });
  Battle.begin({ mode: 'tutorial', match, pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => match.destroy(), rematch: () => {} });
  match.start();
}

/* Koç Stick: ekranın bir yerini ışıkla gösterip konuşma balonuyla anlatır */
const DOODLE_COACH = `<svg viewBox="0 0 70 90"><g fill="none" stroke="#1d1a22" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="30" cy="20" r="9" fill="#1d1a22"/><path d="M19 14 Q30 4 41 14 L44 15" stroke-width="4"/><path d="M30 29 L30 58 M30 58 L20 82 M30 58 L40 82 M30 36 L16 48 M30 36 L48 28 L60 22"/>
  <path d="M38 22 L46 26" stroke-width="2.6"/></g><circle cx="47" cy="26" r="3.4" fill="#ffcf40" stroke="#1d1a22" stroke-width="2"/>
  <path d="M61 16 l4 -4 M64 22 l5 0 M61 28 l4 4" stroke="#d63340" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const Coach = {
  res: null, wait: null,
  show(text, { target = null, wait = 'next' } = {}) {
    return new Promise(res => {
      this.clear();
      const bt = $('.battle');
      if (!bt) { res(); return; }
      this.res = res; this.wait = wait;
      const B = bt.getBoundingClientRect();
      let spot = '', low = false;
      const el = target ? (typeof target === 'string' ? $(target) : target) : null;
      if (el) {
        const r = el.getBoundingClientRect(), pad = 6;
        spot = `<div class="spot" style="left:${r.left - B.left - pad}px;top:${r.top - B.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>`;
        low = r.top + r.height / 2 - B.top > B.height / 2;
      }
      const btn = wait === 'next' ? `<button class="btn btn-sm" data-act="coachNext"><span>${t('coachNext')}</span></button>` : `<div class="coach-hint">${t('coachDoIt')}</div>`;
      bt.insertAdjacentHTML('beforeend', `<div class="coach-ov ${wait === 'next' ? 'block' : 'pass'} ${spot ? '' : 'nospot'}" id="coachOv">${spot}
        <div class="coach ${low ? 'at-top' : 'at-bottom'}"><div class="coach-man">${DOODLE_COACH}</div><div class="bubble"><b>${t('coachName')}</b><p>${text}</p>${btn}</div></div></div>`);
      Sound.select();
    });
  },
  done() { const r = this.res; this.res = null; this.wait = null; this.clear(); if (r) r(); },
  clear() { const o = $('#coachOv'); if (o) o.remove(); },
};

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (_) { wakeLock = null; }
}

/* ---------- tur sayacı (60 sn) ---------- */
const Timer = {
  iv: null, end: 0, total: PICK_SECONDS, lastSec: null,
  start(secs) {
    this.stop();
    this.total = secs; this.end = performance.now() + secs * 1000; this.lastSec = null;
    const el = $('#timer'); if (el) el.classList.add('on');
    this.iv = setInterval(() => this.tick(), 100);
    this.tick();
  },
  stop() { clearInterval(this.iv); this.iv = null; const b = $('.battle'); if (b) b.classList.remove('t30', 't10', 't5'); const el = $('#timer'); if (el) el.classList.remove('on'); },
  tick() {
    if (current !== 'battle') { this.stop(); return; }
    const leftMs = Math.max(0, this.end - performance.now());
    const sec = Math.ceil(leftMs / 1000);
    const frac = leftMs / (this.total * 1000);
    const num = $('#timerNum'), ring = $('#timerRing'), bt = $('.battle');
    if (num) num.textContent = sec;
    if (ring) ring.style.strokeDashoffset = String(126 * (1 - frac));
    if (bt) {
      bt.classList.toggle('t30', sec <= 30 && sec > 10);
      bt.classList.toggle('t10', sec <= 10 && sec > 5);
      bt.classList.toggle('t5', sec <= 5);
    }
    Sound.setIntensity(1 - frac);
    if (sec !== this.lastSec) {
      if (this.lastSec !== null && sec <= 10 && sec > 0) Sound.tickSec(sec <= 5);
      if (sec <= 5 && sec > 0 && num) { num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); }
      this.lastSec = sec;
    }
    if (leftMs <= 0) { this.stop(); Battle.timeUp(); }
  },
};

const Battle = {
  ctx: null, q: [], busy: false, st: null, gen: 0,
  begin(ctx) {
    this.ctx = ctx; this.q = []; this.busy = false; this.gen++;
    this.st = { hand: [], sel: null, locked: false, me: null, opp: null, oppName: ctx.mode === 'bot' ? t('botName') : ctx.mode === 'tutorial' ? t('dummyName') : (Online.oppName || t('opponent')), done: false, recorded: false, history: [], maxLives: START_LIVES };
    go('battle');
    keepAwake(true);
  },
  onMsg(m) { this.q.push(m); this.pump(); },
  async pump() {
    if (this.busy) return;
    this.busy = true;
    const g = this.gen;
    while (this.q.length && g === this.gen) {
      const m = this.q.shift();
      try { await this.handle(m); } catch (e) { console.error(e); }
    }
    if (g === this.gen) this.busy = false;
  },
  alive() { return current === 'battle'; },
  async handle(m) {
    if (!this.alive()) return;
    if (m.t === 'start') await this.onStart(m);
    else if (m.t === 'round') await this.onRound(m);
    else if (m.t === 'oppPicked') this.onOppPicked(true);
    else if (m.t === 'reveal') { const g = this.gen; await this.onReveal(m); if (this.alive() && g === this.gen) this.ctx.ready(); }
    else if (m.t === 'end') this.onEnd(m);
  },
  tut() { return this.ctx && this.ctx.mode === 'tutorial'; },
  hearts(n) { return Array.from({ length: this.st.maxLives || START_LIVES }, (_, i) => `<i class="h ${i < n ? '' : 'lost'}">${ICON.heart}</i>`).join(''); },
  setBars(me, opp) {
    this.st.me = me; this.st.opp = opp;
    $('#myHearts').innerHTML = this.hearts(me.lives);
    $('#oppHearts').innerHTML = this.hearts(opp.lives);
    $('#myGold').innerHTML = `${ICON.coin}<span>${toInt(me.gold)}</span>`;
    $('#oppGold').innerHTML = `${ICON.coin}<span>${toInt(opp.gold)}</span>`;
  },
  async onStart(m) {
    this.st.oppName = cleanName(m.opp.name);
    this.st.done = false; this.st.recorded = false; this.st.history = [];
    $('#oppName').textContent = this.st.oppName;
    const eo = $('#endOv'); if (eo) eo.remove();
    this.st.maxLives = toInt(m.me.lives, 1, START_LIVES) || START_LIVES;
    this.renderHistory();
    this.setBars(m.me, m.opp);
    if (this.tut()) await Coach.show(t('tutIntro'));
    await this.coinFlip(m.first === 'me');
    if (this.tut()) await Coach.show(t('tutCoin'));
  },
  async onRound(m) {
    Object.assign(this.st, { hand: m.hand, sel: null, locked: false });
    this.setBars(m.me, m.opp);
    $('#roundNo').textContent = t('round', { n: toInt(m.round) });
    $('#slotMe').innerHTML = `<div class="slot-ph"><span>${t('you')}</span></div>`;
    $('#slotOpp').innerHTML = `<div class="slot-ph"><span>${esc(this.st.oppName)}</span></div>`;
    $('#oppBacks').innerHTML = Array.from({ length: 3 }, () => `<div class="mback">${backSvg()}</div>`).join('');
    $('#pileInfo').textContent = t('pilesLeft', { n: toInt(m.me.pile) });
    $('#hand').innerHTML = m.hand.map((id, i) => `<button class="hcard deal" style="--d:${i * 90}ms" data-act="selCard" data-i="${i}">${cardHTML(id)}</button>`).join('');
    const meFirst = m.first === 'me';
    this.st.meFirst = meFirst;
    const ib = $('#initBadge');
    if (ib) { ib.className = 'init-b ' + (meFirst ? 'me' : 'opp'); ib.textContent = meFirst ? t('initMe') : t('initOpp'); }
    const mf = $('#myFirst'), of = $('#oppFirst');
    if (mf) mf.textContent = meFirst ? t('ftag') : '';
    if (of) of.textContent = meFirst ? '' : t('ftag');
    this.setStatus(`${t('pickChamp')} <small>${meFirst ? t('pickFirstMe') : t('pickFirstOpp')}</small>`, 'pick');
    this.updateLock();
    Sound.pickStart();
    if (!this.tut()) Timer.start(m.secs || PICK_SECONDS);
    else { const tn = $('#timerNum'); if (tn) tn.textContent = '∞'; }
    await sleep(300);
    if (this.tut()) await this.coachRound(toInt(m.round));
  },
  setStatus(t, cls = '') { const el = $('#bStatus'); if (el) { el.className = 'b-status ' + cls; el.innerHTML = t; } },
  updateLock() {
    const b = $('#lockBtn');
    if (!b) return;
    b.disabled = this.st.sel === null || this.st.locked;
    b.querySelector('span').textContent = this.st.locked ? t('locked') : t('fight');
  },
  select(i) {
    if (this.st.locked) return;
    this.st.sel = this.st.sel === i ? null : i;
    $$('#hand .hcard').forEach((el, k) => el.classList.toggle('sel', k === this.st.sel));
    this.updateLock();
    Sound.select();
    buzz(8);
  },
  timeUp() {
    if (this.st.locked || !this.st.hand.length) return;
    if (this.st.sel === null) this.st.sel = Math.floor(Math.random() * this.st.hand.length);
    toast(t('timeUp'), 'bad');
    this.lock();
  },
  lock() {
    if (this.st.locked || this.st.sel === null) return;
    this.st.locked = true;
    const id = this.st.hand[this.st.sel];
    $$('#hand .hcard').forEach((el, k) => { el.classList.add(k === this.st.sel ? 'gone' : 'dim'); });
    $('#slotMe').innerHTML = `<div class="champ drop">${cardHTML(id)}${hpOv(CARD_BY_ID[id].hp)}<div class="dmgs"></div></div>`;
    this.updateLock();
    Sound.lock();
    if (Coach.wait === 'lock') Coach.done();
    this.setStatus(`<span class="pulse"></span> ${t('oppPicking', { name: esc(this.st.oppName) })}`);
    this.ctx.pick(this.st.sel);
  },
  onOppPicked(fromMsg) {
    const slot = $('#slotOpp');
    if (!slot.querySelector('.champ')) {
      slot.innerHTML = `<div class="champ opp drop"><div class="flip"><div class="face back">${backSvg()}</div><div class="face front"></div></div>${hpOv('')}<div class="dmgs"></div></div>`;
      if (fromMsg) Sound.oppLocked();
    }
    const backs = $$('#oppBacks .mback'); if (backs.length) backs[0].classList.add('gone');
    if (!this.st.locked && fromMsg) this.setStatus(`${t('oppPicked', { name: esc(this.st.oppName) })} <small>${this.st.meFirst ? t('pickFirstMe') : t('pickFirstOpp')}</small>`, 'pick hot');
  },
  /* saldıranın kılıcı kartından çıkar, büyür, karşı kartın kalbine saplanır.
     Darbe anında çözülen bir Promise döner. */
  strike(atkC, defC) {
    return new Promise(res => {
      const bt = $('.battle');
      if (!bt || !atkC || !defC) return res();
      const B = bt.getBoundingClientRect(), a = atkC.getBoundingClientRect(), d = defC.getBoundingClientRect();
      const sx = a.left - B.left + a.width * 36 / 250, sy = a.top - B.top + a.height * 298 / 350;
      const tx = d.left - B.left + d.width * 214 / 250, ty = d.top - B.top + d.height * 308 / 350;
      const w = a.width * 0.24, dx = tx - sx, dy = ty - sy;
      const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      const el = document.createElement('div');
      el.className = 'fly-sword';
      el.innerHTML = SWORD_FLY;
      Object.assign(el.style, { left: sx + 'px', top: sy + 'px', width: w + 'px', height: (w * 84 / 56) + 'px' });
      bt.appendChild(el);
      const T = 'translate(-50%,-50%) ';
      const anim = el.animate([
        { transform: T + 'rotate(-12deg) scale(1)', opacity: 0.2 },
        { transform: T + `translate(${-dx * 0.1}px,${-dy * 0.1 - 18}px) rotate(${ang - 55}deg) scale(2.3)`, opacity: 1, offset: 0.38 },
        { transform: T + `translate(${dx}px,${dy}px) rotate(${ang}deg) scale(1.8)`, opacity: 1, offset: 0.78 },
        { transform: T + `translate(${dx}px,${dy}px) rotate(${ang + 8}deg) scale(1.5)`, opacity: 0 },
      ], { duration: 640, easing: 'cubic-bezier(.55,0,.35,1)' });
      setTimeout(res, 640 * 0.78);
      anim.onfinish = () => el.remove();
      setTimeout(() => el.remove(), 1200);
    });
  },
  async coachRound(r) {
    if (r === 1) {
      await Coach.show(t('tutLives'), { target: '.b-bar.me' });
      await Coach.show(t('tutOpp'), { target: '.b-bar.opp' });
      await Coach.show(t('tutTimer'), { target: '#timer' });
      await Coach.show(t('tutHand'), { target: '#hand' });
      await Coach.show(t('tutStats'), { target: '#hand .hcard' });
      await Coach.show(t('tutElement') + `<span class="elem-cycle sm">${elemCycleHTML()}</span>`);
      await Coach.show(t(this.st.meFirst ? 'tutInitMe' : 'tutInitOpp'), { target: this.st.meFirst ? '#myFirst' : '#oppFirst' });
      if (!this.st.locked) await Coach.show(t('tutPick'), { target: '#hand', wait: 'lock' });
    } else if (r === 2) {
      await Coach.show(t('tutRound2'), { target: '#rhist' });
      if (!this.st.locked) await Coach.show(t('tutFree'));
    }
  },
  tutorialEnd(win) {
    S.tutorialDone = true; persist();
    setTimeout(() => Sound.victory(), 250);
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov win" id="endOv">
      <div class="end-burst"></div>
      <div class="coach-man big">${DOODLE_COACH}</div>
      <div class="end-t sm">${t('tutDoneTitle')}</div>
      <div class="end-s">${win ? t('tutDoneWin') : t('tutDoneLose')}</div>
      <p class="tut-sum">${t('tutDoneText')}</p>
      <div class="stack"><button class="btn btn-wide" data-act="tutClaim"><span>${t('tutClaim')}</span></button></div>
    </div>`);
  },
  /* maç başı yazı-tura: üstünde öpücük gönderen stickman olan para */
  async coinFlip(meFirst) {
    const bt = $('.battle');
    if (!bt) return;
    const g = this.gen;
    bt.insertAdjacentHTML('beforeend', `<div class="coin-ov" id="coinOv">
      <div class="coin-t">${t('coinTitle')}</div>
      <div class="coin-stage"><div class="coin ${meFirst ? 'land-kiss' : 'land-back'}">
        <div class="cface kiss">${COIN_KISS}</div><div class="cface back">${COIN_BACK}</div>
      </div><div class="coin-shadow"></div></div>
      <div class="coin-r" id="coinR"></div>
    </div>`);
    Sound.coinFlip();
    await sleep(1700);
    if (g !== this.gen || !$('#coinR')) return;
    $('#coinR').innerHTML = meFirst ? t('coinYou') : t('coinOpp', { name: esc(this.st.oppName) });
    $('#coinR').classList.add('on', meFirst ? 'me' : 'opp');
    Sound.coinLand(meFirst);
    await sleep(1500);
    const ov = $('#coinOv'); if (ov) ov.remove();
  },
  renderHistory() {
    const box = $('#rhist');
    if (!box) return;
    const h = this.st.history;
    box.classList.toggle('empty', !h.length);
    box.innerHTML = `<span class="rh-h">${t('history')}</span>` + h.slice(-5).reverse().map(r =>
      `<i class="rh ${r.result}"><b>${r.round}</b>${r.result === 'win' ? '✓' : r.result === 'lose' ? '✗' : '='}<em style="background:${FAMILIES[CARD_BY_ID[r.mine].fam].main}"></em><em style="background:${FAMILIES[CARD_BY_ID[r.theirs].fam].main}"></em></i>`).join('');
  },
  dmg(slotSel, n) {
    const box = $(slotSel + ' .dmgs');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'dmg';
    el.textContent = '-' + toInt(n);
    box.appendChild(el);
    setTimeout(() => el.remove(), 900);
  },
  async onReveal(m) {
    const g = this.gen, ok = () => current === 'battle' && g === this.gen;
    Timer.stop();
    Sound.toFight();
    this.onOppPicked(false);
    const mine = CARD_BY_ID[m.mine], theirs = CARD_BY_ID[m.theirs];
    const meSlot = $('#slotMe'), opSlot = $('#slotOpp');
    if (!meSlot.querySelector('.champ')) meSlot.innerHTML = `<div class="champ">${cardHTML(m.mine)}${hpOv(CARD_BY_ID[m.mine].hp)}<div class="dmgs"></div></div>`;
    $$('#hand .hcard').forEach(el => { if (!el.classList.contains('gone')) el.classList.add('dim'); el.classList.remove('sel'); });
    opSlot.querySelector('.face.front').innerHTML = cardHTML(m.theirs);
    this.setStatus(t('champsOn'), 'hot');
    $('.battle').classList.add('fighting');
    await sleep(450);
    opSlot.querySelector('.champ').classList.add('flipped');
    Sound.flip();
    buzz(20);
    await sleep(750);
    if (!ok()) return;
    const hpMe = meSlot.querySelector('.hp-ov'), hpOp = opSlot.querySelector('.hp-ov');
    setHp(hpMe, mine.hp); setHp(hpOp, theirs.hp);
    hpMe.classList.add('on'); hpOp.classList.add('on');
    const cMe = meSlot.querySelector('.champ'), cOp = opSlot.querySelector('.champ');
    const firstTxt = m.first === 'me' ? t('youFirst') : t('oppFirst', { name: esc(this.st.oppName) });
    const bMe = toInt(m.bonus && m.bonus.me, 0, 1), bOp = toInt(m.bonus && m.bonus.opp, 0, 1);
    this.setStatus(`${firstTxt} <small>(${t('whyTurn')})</small>`, 'hot');
    await sleep(500);
    if (bMe || bOp) {
      const adv = bMe ? mine : theirs, dis = bMe ? theirs : mine, advC = bMe ? cMe : cOp;
      advC.insertAdjacentHTML('beforeend', `<div class="elem-chip">${glyphIcon(adv.fam, 14)} +1</div>`);
      advC.classList.add('elem-adv');
      this.setStatus(`${t('elemBeats', { a: upperL(famName(adv.fam)), b: upperL(famName(dis.fam)) })} <small>${t('elemPlus')}</small>`, 'hot');
      Sound.select();
      await sleep(1100);
    }
    if (this.tut() && toInt(m.round) === 1) { await Coach.show(t('tutFight'), { target: '.arena' }); if (!ok()) return; }
    for (const s of m.steps) {
      if (!ok()) return;
      const atkC = s.mine ? cMe : cOp, defC = s.mine ? cOp : cMe, defHp = s.mine ? hpOp : hpMe;
      const dmgN = s.mine ? mine.atk + bMe : theirs.atk + bOp;
      atkC.classList.add('windup');
      Sound.whoosh();
      await this.strike(atkC, defC);      // kılıç büyüyüp karşı kalbe saplanır
      if (!ok()) return;
      setHp(hpMe, s.me); setHp(hpOp, s.opp);
      defHp.classList.remove('hit'); void defHp.offsetWidth; defHp.classList.add('hit');
      this.dmg(s.mine ? '#slotOpp' : '#slotMe', dmgN);
      defC.classList.add('shake');
      $('.arena').classList.add('impact');
      Sound.hit(dmgN, (s.mine ? mine : theirs).fam);
      buzz(25);
      await sleep(260);
      atkC.classList.remove('windup'); defC.classList.remove('shake');
      $('.arena').classList.remove('impact');
      await sleep(280);
    }
    const last = m.steps[m.steps.length - 1];
    if (last.me <= 0) cMe.classList.add('dead');
    if (last.opp <= 0) cOp.classList.add('dead');
    Sound.ko((last.me <= 0 ? mine : theirs).fam);
    await sleep(500);
    if (!ok()) return;
    const ban = $('#bBanner');
    const gain = toInt(m.gain), oppGain = toInt(m.oppGain);
    const txt = m.result === 'win' ? `<b>${t('roundWon')}</b>${gain ? `<span>${ICON.coin} ${t('goldOverkill', { n: gain })}</span>` : `<span>${t('noOverkill')}</span>`}`
      : m.result === 'lose' ? `<b>${t('roundLost')}</b><span>${t('minusLife')}${oppGain ? t('oppGold', { n: oppGain }) : ''}</span>`
      : `<b>${t('draw')}</b><span>${t('noLifeLost')}</span>`;
    ban.className = 'b-banner on ' + m.result;
    ban.innerHTML = txt;
    this.st.history.push({ round: toInt(m.round), mine: m.mine, theirs: m.theirs, result: m.result, gain, oppGain });
    this.renderHistory();
    if (m.result === 'win') { Sound.roundWin(); if (gain) setTimeout(() => Sound.coin(), 350); }
    else if (m.result === 'lose') Sound.roundLose();
    buzz(m.result === 'win' ? [30, 40, 30] : m.result === 'lose' ? [80] : [20]);
    this.setBars(m.me, m.opp);
    const lostSide = m.result === 'lose' ? '#myHearts' : m.result === 'win' ? '#oppHearts' : null;
    if (lostSide) { const hs = $$(lostSide + ' .h.lost'); const h = hs[0]; if (h) { h.classList.add('breaking'); setTimeout(() => Sound.heart(), 200); } }
    await sleep(1500);
    if (!ok()) return;
    if (this.tut() && toInt(m.round) === 1) { ban.className = 'b-banner'; await Coach.show(t('tutResult'), { target: '#myGold' }); if (!ok()) return; }
    ban.className = 'b-banner';
    $('.battle').classList.remove('fighting');
    if (this.ctx.mode !== 'bot') this.setStatus(`<span class="pulse"></span> ${t('waitingOppShort')}`);
  },
  record(result, gold) {
    if (this.st.recorded) return;
    this.st.recorded = true;
    S.stats.g++;
    if (result === 'win') S.stats.w++; else S.stats.l++;
    S.gold += toInt(gold, 0, 99999);
    persist();
  },
  onEnd(m) {
    this.st.done = true;
    Timer.stop();
    Sound.stopMusic(0.6);
    keepAwake(false);
    const win = m.result === 'win';
    if (this.tut()) { this.tutorialEnd(win); return; }
    this.record(m.result, m.me.gold);
    setTimeout(() => (win ? Sound.victory() : Sound.defeat()), 250);
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov ${win ? 'win' : 'lose'}" id="endOv">
      <div class="end-burst"></div>
      <div class="end-t">${win ? t('victory') : t('defeat')}</div>
      <div class="end-s">${t('endSub', { r: toInt(m.rounds), l: toInt(m.me.lives) })} · <span class="g">${ICON.coin} ${t('plusGold', { n: toInt(m.me.gold) })}</span></div>
      <div class="end-vs"><span>${esc(S.name)}</span><b>${this.st.maxLives - toInt(m.opp.lives)} – ${this.st.maxLives - toInt(m.me.lives)}</b><span>${esc(this.st.oppName)}</span></div>
      <div class="stack">
        <button class="btn btn-wide" data-act="rematch" id="rmBtn"><span>${t('rematch')}</span></button>
        <button class="btn btn-ghost btn-wide" data-act="battleHome"><span>${t('baseBtn')}</span></button>
      </div>
      <div class="rm-note" id="rmNote"></div>
    </div>`);
  },
  oppWantsRematch() { const n = $('#rmNote'); if (n) n.innerHTML = `<span class="pulse"></span> ${t('oppWantsRematch', { name: esc(this.st.oppName) })}`; },
  peerLeft() {
    if (this.st.done) { const n = $('#rmNote'); if (n) n.textContent = t('oppLeftShort'); const b = $('#rmBtn'); if (b) b.disabled = true; return; }
    this.st.done = true;
    Timer.stop();
    Sound.stopMusic(0.6);
    this.record('win', this.st.me ? this.st.me.gold : 0);
    keepAwake(false);
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov win" id="endOv"><div class="end-t sm">${t('oppLeft')}</div><div class="end-s">${t('countedWin')}</div><div class="stack"><button class="btn btn-wide" data-act="battleHome"><span>${t('baseBtn')}</span></button></div></div>`);
  },
};

SCREENS.battle = {
  render() {
    return `<div class="battle">
      <div class="b-bar opp">
        ${Battle.ctx && Battle.ctx.mode === 'tutorial' ? '' : `<button class="iconbtn sm" data-act="exitBattle" aria-label="${t('exit')}">${ICON.close}</button>`}
        ${avatarHTML('opp')}
        <div class="who"><div class="nm" id="oppName">${esc(Battle.st.oppName)}</div><div class="hearts" id="oppHearts"></div></div>
        <div class="opp-backs" id="oppBacks"></div>
        <span class="ftag" id="oppFirst"></span>
        <div class="gpill" id="oppGold"></div>
        ${soundBtn()}
      </div>
      <div class="arena">
        <div class="slot me" id="slotMe"><div class="slot-ph"><span>${t('you')}</span></div></div>
        <div class="vs">
          <div class="timer" id="timer"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" class="tr-bg"/><circle cx="24" cy="24" r="20" class="tr-fg" id="timerRing"/></svg><b id="timerNum">${PICK_SECONDS}</b></div>
          <b class="vs-t">VS</b><span id="roundNo">${t('round', { n: 1 })}</span><span class="init-b" id="initBadge"></span>
        </div>
        <div class="slot opp" id="slotOpp"><div class="slot-ph"><span>${t('oppLower')}</span></div></div>
        <div class="b-banner" id="bBanner"></div>
        <button class="rhist empty" id="rhist" data-act="roundHistory"></button>
      </div>
      <div class="b-status" id="bStatus">${t('preparing')}</div>
      <div class="hand" id="hand"></div>
      <div class="b-bar me">
        ${avatarHTML('me')}
        <div class="who"><div class="nm">${esc(S.name)}</div><div class="hearts" id="myHearts"></div><div class="pile" id="pileInfo"></div></div>
        <span class="ftag" id="myFirst"></span>
        <div class="gpill" id="myGold"></div>
        <button class="btn btn-lock" id="lockBtn" data-act="lock" disabled><span>${t('fight')}</span></button>
      </div>
    </div>`;
  },
  leave() { Coach.done(); Battle.gen++; Battle.q = []; Battle.busy = false; Timer.stop(); Sound.stopMusic(0.6); keepAwake(false); },
};

function roundHistory() {
  const h = (Battle.st && Battle.st.history) || [];
  const rows = h.slice().reverse().map(r => {
    const a = CARD_BY_ID[r.mine], b = CARD_BY_ID[r.theirs];
    const res = r.result === 'win' ? t('histWon') : r.result === 'lose' ? t('histLost') : t('draw');
    const g = r.result === 'win' && r.gain ? ` · +${r.gain} ${t('gold').toLowerCase()}` : '';
    return `<li class="hrow ${r.result}"><span class="hr-n">${t('round', { n: r.round })}</span><span class="hr-r">${res}${g}</span>
      <span class="hr-c">${esc(cName(a))} <small>${a.atk}/${a.hp}</small> <i>vs</i> ${esc(cName(b))} <small>${b.atk}/${b.hp}</small></span></li>`;
  }).join('');
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">${t('histTitle')}</div>
    ${rows ? `<ul class="hlist">${rows}</ul>` : `<p class="muted">${t('histEmpty')}</p>`}`, { cls: 'sheet' });
}
function exitBattle() {
  if (Battle.st && Battle.st.done) { battleHome(); return; }
  openModal(`<div class="sheet-h">${t('exitQ')}</div><p>${t('exitText')}</p>
    <div class="stack"><button class="btn btn-danger btn-wide" data-act="confirmExit"><span>${t('exit')}</span></button><button class="btn btn-ghost btn-wide" data-act="closeModal"><span>${t('keepPlaying')}</span></button></div>`, { cls: 'sheet' });
}
function battleHome() {
  if (Battle.ctx) Battle.ctx.leave();
  if (Online.match) { Online.match.destroy(); Online.match = null; }
  go('home');
}

/* ======================= PROFİL / KARŞILAMA ======================= */
function profileModal() {
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">${t('profile')}</div>
    <div class="langrow"><span class="lbl">${t('language')}</span>${langSwitch()}</div>
    <form class="stack" data-form="name"><label class="lbl">${t('playerName')}</label><input class="txt" id="nameIn" maxlength="16" value="${esc(S.name)}"><button class="btn btn-wide" type="submit"><span>${t('save')}</span></button></form>
    <div class="sep-line"></div>
    <p class="muted small">${t('resetNote')}</p>
    <button class="btn btn-danger btn-wide" data-act="resetSave"><span>${t('resetBtn')}</span></button>`, { cls: 'sheet' });
}

function onboarding() {
  openModal(`<div class="welcome">
      <div class="langrow center">${langSwitch()}</div>
      <div class="brand big"><div class="brand-t">${t('brandA')} <b>${t('brandB')}</b></div><div class="brand-s">${t('brandSubShort')}</div></div>
      <div class="w-cards">${['f2', 'w1', 's3'].map((id, i) => `<div class="w-c" style="--r:${(i - 1) * 9}deg">${cardHTML(id)}</div>`).join('')}</div>
      <form class="stack" data-form="welcome">
        <label class="lbl">${t('askName')}</label>
        <input class="txt" id="welcomeIn" maxlength="16" placeholder="${t('namePh')}" autocomplete="nickname">
        <button class="btn btn-wide" type="submit"><span>${t('enter')}</span></button>
      </form>
    </div>`, { cls: 'm-welcome', dismiss: false });
  setTimeout(() => { const i = $('#welcomeIn'); if (i) i.focus(); }, 300);
}
function giftModal() {
  openModal(`<div class="gift">
      <div class="gift-t">${t('welcomeName', { name: esc(upperL(S.name)) })}</div>
      <p>${t('giftReady')}</p>
      <div class="gift-packs">${Array.from({ length: STARTER_PACKS }, (_, i) => `<div class="gp" style="--i:${i}">${packSVG()}</div>`).join('')}</div>
      <div class="gift-n">${t('giftCount', { p: STARTER_PACKS, c: STARTER_PACKS * PACK_SIZE })}</div>
      <button class="btn btn-wide" data-act="giftGo"><span>${t('openPacks')}</span></button>
    </div>`, { cls: 'm-gift', dismiss: false });
}

function elemCycleHTML() {
  const order = ['water', 'fire', 'wind', 'earth', 'lightning', 'water'];
  return order.map((f, i) => `<span class="ec" style="--fc:${FAMILIES[f].main}">${glyphIcon(f, 16)} ${esc(famName(f))}</span>${i < order.length - 1 ? '<i>›</i>' : ''}`).join('');
}
function howto() {
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">${t('howTitle')}</div>
    <ol class="rules">${['rule1', 'rule2', 'rule3', 'rule7', 'rule4', 'rule5', 'rule6'].map(k => `<li>${t(k)}</li>`).join('')}</ol>
    <div class="elem-cycle">${elemCycleHTML()}</div>`, { cls: 'sheet' });
}

/* ======================= OLAYLAR ======================= */
const ACTIONS = {
  nav: el => go(el.dataset.to),
  closeModal: () => closeModal(),
  profile: profileModal,
  howto,
  cycleHero: () => { heroIdx++; const hc = $('.hero-card'); if (hc) { hc.classList.add('swap'); setTimeout(() => go('home'), 160); } },
  demoPack: () => { S.packs++; persist(); toast(t('freePackToast'), 'good'); if (current === 'packs') go('packs'); else go('packs'); },
  buyPack: () => { if (S.gold < PACK_PRICE) return toast(t('needGold', { n: PACK_PRICE - S.gold }), 'bad'); S.gold -= PACK_PRICE; S.packs++; persist(); Sound.coin(); toast(t('boughtPack'), 'good'); go('packs'); },
  demoOpen: () => { S.packs++; persist(); PackOpen.start(); },
  openPack: () => PackOpen.start(),
  tearPack: () => PackOpen.tear(),
  flipOp: () => PackOpen.flip(),
  closeOpening: () => PackOpen.close(),
  cardInfo: el => cardInfo(el.dataset.id),
  deckAdd: el => deckAdd(el.dataset.id),
  deckRemove: el => deckRemove(el.dataset.id),
  removeAt: el => { S.deck.splice(+el.dataset.i, 1); persist(); go('deck'); },
  filter: el => { deckFilter = el.dataset.f; go('deck'); },
  autoDeck: () => { const d = autoDeck(S.coll); if (!d) return toast(t('needCards', { n: DECK_SIZE })); S.deck = d; persist(); toast(t('deckReadyToast', { p: deckPower(d), cap: DECK_POWER_CAP }), 'good'); go('deck'); },
  fillDeck: () => {
    if (S.deck.length >= DECK_SIZE) return toast(t('fillFull'));
    const before = S.deck.length;
    const d = fillDeck(S.coll, S.deck);
    if (!d) return toast(t('fillFail', { n: DECK_SIZE - before, p: DECK_POWER_CAP - deckPower(S.deck) }), 'bad');
    S.deck = d; persist();
    toast(t('fillToast', { n: DECK_SIZE - before, p: deckPower(d), cap: DECK_POWER_CAP }), 'good');
    go('deck');
  },
  clearDeck: () => { S.deck = []; persist(); go('deck'); },
  play: playMenu,
  startBot,
  hostRoom: () => { closeModal(true); go('host'); },
  joinRoom: () => { closeModal(true); go('join'); },
  joinCode: el => { closeModal(true); go('join', { code: el.dataset.code }); },
  leaveRoom: () => { Net.close(); go('home'); },
  selCard: el => Battle.select(+el.dataset.i),
  lock: () => Battle.lock(),
  exitBattle,
  retryJoin: el => doJoin(el.dataset.code),
  coachNext: () => Coach.done(),
  tutClaim: () => { battleHome(); giftModal(); },
  roundHistory,
  confirmExit: () => { closeModal(true); if (Battle.st && !Battle.st.done) Battle.record('lose', 0); battleHome(); },
  toggleSound: () => { const m = Sound.toggle(); $$('.snd').forEach(b => { b.innerHTML = m ? ICON.soundOff : ICON.soundOn; }); toast(m ? t('soundOff') : t('soundOn')); },
  setLang: el => setLang(el.dataset.lang),
  battleHome,
  rematch: el => { el.disabled = true; el.querySelector('span').textContent = Battle.ctx.mode === 'bot' ? t('rematch') : t('waitingRematch'); Battle.ctx.rematch(); },
  resetSave: () => { if (!confirm(t('resetConfirm'))) return; S = newSave(); persist(); closeModal(true); heroIdx = 0; go('home'); onboarding(); },
  giftGo: () => { closeModal(true); go('packs'); setTimeout(() => PackOpen.start(), 250); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = ACTIONS[el.dataset.act];
  if (f) {
    e.preventDefault();
    if (!['selCard', 'lock', 'tearPack', 'flipOp', 'toggleSound'].includes(el.dataset.act)) Sound.click();
    f(el, e);
  }
});
document.addEventListener('submit', e => {
  const f = e.target.dataset.form;
  if (!f) return;
  e.preventDefault();
  if (f === 'welcome') {
    const n = cleanName($('#welcomeIn').value);
    if (!$('#welcomeIn').value.trim()) { toast(t('writeName')); return; }
    S.name = n; S.onboarded = true; persist(); closeModal(true);
    if (pendingJoin) { const c = pendingJoin; pendingJoin = null; go('join', { code: c }); } else startTutorial();
  } else if (f === 'name') {
    const v = $('#nameIn').value.trim(); if (!v) return toast(t('nameEmpty'));
    S.name = cleanName(v); persist(); closeModal(true); refresh(); toast(t('saved'), 'good');
  } else if (f === 'join') doJoin($('#codeIn').value);
});

/* ======================= BAŞLAT ======================= */
function boot() {
  injectDefs();
  document.title = t('brandName');
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  if (m) { pendingJoin = cleanCode(m[1]); history.replaceState(null, '', location.pathname + location.search); }
  go('home');
  if (!S.onboarded) { onboarding(); return; }
  if (!S.tutorialDone && !pendingJoin) { startTutorial(); return; }
  if (pendingJoin) { const c = pendingJoin; pendingJoin = null; go('join', { code: c }); }
}
window.addEventListener('hashchange', () => {
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  if (m && S.onboarded && current !== 'battle') { history.replaceState(null, '', location.pathname); go('join', { code: cleanCode(m[1]) }); }
});
boot();
