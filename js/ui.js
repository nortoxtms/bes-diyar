/* ============================================================
   BEŞ DİYAR — Arayüz (ekranlar, paket açma, deste, savaş)
   ============================================================ */

/* ---------- kayıt ---------- */
const SAVE_KEY = 'besdiyar.save.v1';
function newSave() {
  return { v: 1, name: '', gold: 0, packs: STARTER_PACKS, coll: {}, deck: [], stats: { w: 0, l: 0, g: 0 }, onboarded: false, opened: 0 };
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
const DOODLE_ARROW = `<svg viewBox="0 0 80 50"><path d="M4 8 C 24 4, 48 14, 70 38" fill="none" stroke="#2b59c3" stroke-width="3" stroke-linecap="round"/><path d="M58 38 L71 40 L68 27" fill="none" stroke="#2b59c3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function langBtn() { return `<button class="iconbtn sm lang" data-act="setLang" data-lang="${LANG === 'en' ? 'tr' : 'en'}" aria-label="${t('language')}">${LANG === 'en' ? 'EN' : 'TR'}</button>`; }
function langSwitch() { return `<span class="langsw"><button class="${LANG === 'en' ? 'on' : ''}" data-act="setLang" data-lang="en">English</button><button class="${LANG === 'tr' ? 'on' : ''}" data-act="setLang" data-lang="tr">Türkçe</button></span>`; }
function setLang(l) {
  if (l !== 'en' && l !== 'tr') return;
  LANG = l;
  try { localStorage.setItem(LANG_KEY, l); } catch (_) {}
  document.documentElement.lang = l;
  for (const k of Object.keys(SVG_CACHE)) delete SVG_CACHE[k];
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
  if (name !== 'battle') Sound.menuStart();
}
/* ilk dokunuşta ses açılınca menüdeysek menü müziğini başlat */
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
    <section class="hero" style="--fam:${F.main}">
      <div class="hero-glow"></div>
      <div class="brand"><div class="brand-t">Beş <b>Diyar</b></div><div class="brand-s">${t('brandSub')}</div></div>
      <div class="doodle d-brand">${DOODLE_FIGHTER}</div>
      ${list.length ? `<div class="hero-note">${t('heroNote')}</div><div class="hero-arrow">${DOODLE_ARROW}</div>` : ''}
      <div class="rail">
        <button class="rail-btn hot" data-act="demoPack"><span>${t('railFree')}</span><em>${t('railFreeSub')}</em></button>
        <button class="rail-btn" data-act="nav" data-to="quests"><span>${t('railQuest')}</span><em>${t('railQuestSub')}</em></button>
        <button class="rail-btn" data-act="howto"><span>${t('railHow')}</span><em>${t('railHowSub')}</em></button>
      </div>
      <button class="hero-card ${list.length ? '' : 'locked'}" data-act="cycleHero" aria-label="${t('featured')}"><i class="tape t1"></i><i class="tape t2"></i>${cardHTML(feat.id)}</button>
      <div class="hero-cap">${list.length ? `<b>${esc(upperL(cName(feat)))}</b><span>${esc(cRole(feat))} · ${famLabel(feat.fam)}</span>` : `<b>${t('emptyColl')}</b><span>${t('openGifts')}</span>`}</div>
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
      <div class="phead"><h1 class="ptitle">${t('deckTitle')}</h1><div class="phead-btns"><button class="btn btn-sm" data-act="autoDeck"><span>${t('auto')}</span></button><button class="btn btn-sm btn-ghost" data-act="clearDeck"><span>${t('clear')}</span></button></div></div>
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
      onError(msg) { const el = $('#roomStatus'); if (el) el.innerHTML = `<span class="err">${esc(msg)}</span>`; },
    });
  },
  leave(next) { if (next !== 'battle') Net.close(); },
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
    onConn(conn) {
      if ($('#joinStatus')) $('#joinStatus').textContent = t('connected');
      conn.on('data', onGuestData);
      conn.on('close', () => Online.peerLeft());
      conn.send({ t: 'hello', v: NET_PROTO, name: S.name, deck: S.deck });
    },
    onError(msg) { const el = $('#joinStatus'); if (el) el.innerHTML = `<span class="err">${esc(msg)}</span>`; else toast(msg, 'bad'); },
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
  if (current !== 'battle') Battle.begin({ mode: 'host', pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => { Net.send({ t: 'bye' }); setTimeout(() => Net.close(), 200); }, rematch: () => { Online.wantMe = true; Net.send({ t: 'rematch' }); maybeRematch(); } });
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
    case 'start': return { t: 'start', me: pub(m.me), opp: pub(m.opp) };
    case 'oppPicked': return { t: 'oppPicked' };
    case 'round': {
      const hand = Array.isArray(m.hand) ? m.hand.map(cid) : [];
      if (!hand.length || hand.length > HAND_SIZE || hand.some(x => !x)) return null;
      return { t: 'round', round: toInt(m.round, 1, 9999), hand, secs: toInt(m.secs, 5, 120) || PICK_SECONDS, me: pub(m.me), opp: pub(m.opp) };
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
      Battle.begin({ mode: 'guest', pick: i => Net.send({ t: 'pick', i }), ready: () => Net.send({ t: 'ready' }), leave: () => { Net.send({ t: 'bye' }); setTimeout(() => Net.close(), 200); }, rematch: () => Net.send({ t: 'rematch' }) });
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
    this.st = { hand: [], sel: null, locked: false, me: null, opp: null, oppName: ctx.mode === 'bot' ? t('botName') : (Online.oppName || t('opponent')), done: false, recorded: false };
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
    if (m.t === 'start') this.onStart(m);
    else if (m.t === 'round') await this.onRound(m);
    else if (m.t === 'oppPicked') this.onOppPicked(true);
    else if (m.t === 'reveal') { const g = this.gen; await this.onReveal(m); if (this.alive() && g === this.gen) this.ctx.ready(); }
    else if (m.t === 'end') this.onEnd(m);
  },
  hearts(n) { return Array.from({ length: START_LIVES }, (_, i) => `<i class="h ${i < n ? '' : 'lost'}">${ICON.heart}</i>`).join(''); },
  setBars(me, opp) {
    this.st.me = me; this.st.opp = opp;
    $('#myHearts').innerHTML = this.hearts(me.lives);
    $('#oppHearts').innerHTML = this.hearts(opp.lives);
    $('#myGold').innerHTML = `${ICON.coin}<span>${toInt(me.gold)}</span>`;
    $('#oppGold').innerHTML = `${ICON.coin}<span>${toInt(opp.gold)}</span>`;
  },
  onStart(m) {
    this.st.oppName = cleanName(m.opp.name);
    this.st.done = false; this.st.recorded = false;
    $('#oppName').textContent = this.st.oppName;
    const eo = $('#endOv'); if (eo) eo.remove();
    this.setBars(m.me, m.opp);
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
    this.setStatus(t('pickChamp'), 'pick');
    this.updateLock();
    Sound.pickStart();
    Timer.start(m.secs || PICK_SECONDS);
    await sleep(300);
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
    $('#slotMe').innerHTML = `<div class="champ drop">${cardHTML(id)}<div class="live hp"></div><div class="dmgs"></div></div>`;
    this.updateLock();
    Sound.lock();
    this.setStatus(`<span class="pulse"></span> ${t('oppPicking', { name: esc(this.st.oppName) })}`);
    this.ctx.pick(this.st.sel);
  },
  onOppPicked(fromMsg) {
    const slot = $('#slotOpp');
    if (!slot.querySelector('.champ')) {
      slot.innerHTML = `<div class="champ opp drop"><div class="flip"><div class="face back">${backSvg()}</div><div class="face front"></div></div><div class="live hp"></div><div class="dmgs"></div></div>`;
      if (fromMsg) Sound.oppLocked();
    }
    const backs = $$('#oppBacks .mback'); if (backs.length) backs[0].classList.add('gone');
    if (!this.st.locked && fromMsg) this.setStatus(t('oppPicked', { name: esc(this.st.oppName) }), 'pick hot');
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
    if (!meSlot.querySelector('.champ')) meSlot.innerHTML = `<div class="champ">${cardHTML(m.mine)}<div class="live hp"></div><div class="dmgs"></div></div>`;
    $('#hand').innerHTML = '';
    opSlot.querySelector('.face.front').innerHTML = cardHTML(m.theirs);
    this.setStatus(t('champsOn'), 'hot');
    $('.battle').classList.add('fighting');
    await sleep(450);
    opSlot.querySelector('.champ').classList.add('flipped');
    Sound.flip();
    buzz(20);
    await sleep(750);
    if (!ok()) return;
    const lhMe = meSlot.querySelector('.live'), lhOp = opSlot.querySelector('.live');
    lhMe.textContent = mine.hp; lhOp.textContent = theirs.hp;
    lhMe.classList.add('on'); lhOp.classList.add('on');
    const cMe = meSlot.querySelector('.champ'), cOp = opSlot.querySelector('.champ');
    const firstTxt = m.first === 'me' ? t('youFirst') : t('oppFirst', { name: esc(this.st.oppName) });
    const why = mine.atk === theirs.atk ? t('whyCoin') : t('whyAtk');
    this.setStatus(`${firstTxt} <small>(${why})</small>`, 'hot');
    await sleep(500);
    for (const s of m.steps) {
      if (!ok()) return;
      const atkC = s.mine ? cMe : cOp, defC = s.mine ? cOp : cMe;
      const dmgN = s.mine ? mine.atk : theirs.atk;
      atkC.classList.add(s.mine ? 'lunge-r' : 'lunge-l');
      Sound.whoosh();
      await sleep(190);
      this.dmg(s.mine ? '#slotOpp' : '#slotMe', dmgN);
      lhMe.textContent = s.me; lhOp.textContent = s.opp;
      defC.classList.add('hit', 'shake');
      $('.arena').classList.add('impact');
      Sound.hit(dmgN, (s.mine ? mine : theirs).fam);
      buzz(25);
      await sleep(240);
      atkC.classList.remove('lunge-r', 'lunge-l'); defC.classList.remove('hit', 'shake');
      $('.arena').classList.remove('impact');
      await sleep(300);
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
    if (m.result === 'win') { Sound.roundWin(); if (gain) setTimeout(() => Sound.coin(), 350); }
    else if (m.result === 'lose') Sound.roundLose();
    buzz(m.result === 'win' ? [30, 40, 30] : m.result === 'lose' ? [80] : [20]);
    this.setBars(m.me, m.opp);
    const lostSide = m.result === 'lose' ? '#myHearts' : m.result === 'win' ? '#oppHearts' : null;
    if (lostSide) { const hs = $$(lostSide + ' .h.lost'); const h = hs[0]; if (h) { h.classList.add('breaking'); setTimeout(() => Sound.heart(), 200); } }
    await sleep(1500);
    if (!ok()) return;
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
    this.record(m.result, m.me.gold);
    keepAwake(false);
    const win = m.result === 'win';
    setTimeout(() => (win ? Sound.victory() : Sound.defeat()), 250);
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov ${win ? 'win' : 'lose'}" id="endOv">
      <div class="end-burst"></div>
      <div class="end-t">${win ? t('victory') : t('defeat')}</div>
      <div class="end-s">${t('endSub', { r: toInt(m.rounds), l: toInt(m.me.lives) })} · <span class="g">${ICON.coin} ${t('plusGold', { n: toInt(m.me.gold) })}</span></div>
      <div class="end-vs"><span>${esc(S.name)}</span><b>${START_LIVES - toInt(m.opp.lives)} – ${START_LIVES - toInt(m.me.lives)}</b><span>${esc(this.st.oppName)}</span></div>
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
        <button class="iconbtn sm" data-act="exitBattle" aria-label="${t('exit')}">${ICON.close}</button>
        ${avatarHTML('opp')}
        <div class="who"><div class="nm" id="oppName">${esc(Battle.st.oppName)}</div><div class="hearts" id="oppHearts"></div></div>
        <div class="opp-backs" id="oppBacks"></div>
        <div class="gpill" id="oppGold"></div>
        ${soundBtn()}
      </div>
      <div class="arena">
        <div class="slot me" id="slotMe"><div class="slot-ph"><span>${t('you')}</span></div></div>
        <div class="vs">
          <div class="timer" id="timer"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" class="tr-bg"/><circle cx="24" cy="24" r="20" class="tr-fg" id="timerRing"/></svg><b id="timerNum">${PICK_SECONDS}</b></div>
          <b class="vs-t">VS</b><span id="roundNo">${t('round', { n: 1 })}</span>
        </div>
        <div class="slot opp" id="slotOpp"><div class="slot-ph"><span>${t('oppLower')}</span></div></div>
        <div class="b-banner" id="bBanner"></div>
      </div>
      <div class="b-status" id="bStatus">${t('preparing')}</div>
      <div class="hand" id="hand"></div>
      <div class="b-bar me">
        ${avatarHTML('me')}
        <div class="who"><div class="nm">${esc(S.name)}</div><div class="hearts" id="myHearts"></div><div class="pile" id="pileInfo"></div></div>
        <div class="gpill" id="myGold"></div>
        <button class="btn btn-lock" id="lockBtn" data-act="lock" disabled><span>${t('fight')}</span></button>
      </div>
    </div>`;
  },
  leave() { Battle.gen++; Battle.q = []; Battle.busy = false; Timer.stop(); Sound.stopMusic(0.6); keepAwake(false); },
};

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
      <div class="brand big"><div class="brand-t">Beş <b>Diyar</b></div><div class="brand-s">${t('brandSubShort')}</div></div>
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

function howto() {
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">${t('howTitle')}</div>
    <ol class="rules">${['rule1', 'rule2', 'rule3', 'rule4', 'rule5', 'rule6'].map(k => `<li>${t(k)}</li>`).join('')}</ol>`, { cls: 'sheet' });
}

/* ======================= OLAYLAR ======================= */
const ACTIONS = {
  nav: el => go(el.dataset.to),
  closeModal: () => closeModal(),
  profile: profileModal,
  howto,
  cycleHero: () => { heroIdx++; const hc = $('.hero-card'); if (hc) { hc.classList.add('swap'); setTimeout(() => go('home'), 160); } },
  demoPack: () => { S.packs++; persist(); toast(t('freePackToast'), 'good'); if (current === 'packs') go('packs'); else go('packs'); },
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
    S.name = n; S.onboarded = true; persist(); closeModal(true); go('home'); giftModal();
  } else if (f === 'name') {
    const v = $('#nameIn').value.trim(); if (!v) return toast(t('nameEmpty'));
    S.name = cleanName(v); persist(); closeModal(true); refresh(); toast(t('saved'), 'good');
  } else if (f === 'join') doJoin($('#codeIn').value);
});

/* ======================= BAŞLAT ======================= */
function boot() {
  injectDefs();
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  if (m) { pendingJoin = cleanCode(m[1]); history.replaceState(null, '', location.pathname + location.search); }
  go('home');
  if (!S.onboarded) { onboarding(); return; }
  if (pendingJoin) {
    if (!deckIssue()) { const c = pendingJoin; pendingJoin = null; go('join', { code: c }); }
    else toast(t('inviteNeedsDeck'));
  }
}
window.addEventListener('hashchange', () => {
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  if (m && S.onboarded && !deckIssue() && current !== 'battle') { history.replaceState(null, '', location.pathname); go('join', { code: cleanCode(m[1]) }); }
});
boot();
