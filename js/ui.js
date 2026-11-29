/* ============================================================
   BEŞ DİYAR — Arayüz (ekranlar, paket açma, deste, savaş)
   ============================================================ */

/* ---------- kayıt ---------- */
const SAVE_KEY = 'besdiyar.save.v1';
function newSave() {
  return { v: 1, name: '', gold: 0, packs: STARTER_PACKS, coll: {}, deck: [], stats: { w: 0, l: 0, g: 0 }, onboarded: false, opened: 0 };
}
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return { ...newSave(), ...s }; } catch (_) {}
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
  pack: `<svg viewBox="0 0 24 24" class="ic"><rect x="5" y="2.5" width="14" height="19" rx="2" fill="#2d3256" stroke="#ffd60a" stroke-width="2"/><path d="M5 7h14M5 17h14" stroke="#ffd60a" stroke-width="2"/></svg>`,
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

function topbar() {
  return `<header class="topbar">
    <button class="profile" data-act="profile">${avatarHTML()}<div class="pinfo"><div class="pname">${esc(S.name || 'Oyuncu')}</div><div class="prec">${S.stats.w}G · ${S.stats.l}M</div></div></button>
    <div class="spacer"></div>
    <div class="pill" title="Altın">${ICON.coin}<span>${S.gold}</span></div>
    <button class="pill" data-act="nav" data-to="packs" title="Paketler">${ICON.pack}<span>${S.packs}</span></button>
  </header>`;
}

function navHTML(active) {
  const item = (to, icon, label) => `<button class="nav-it ${active === to ? 'on' : ''} ${to === 'home' ? 'center' : ''}" data-act="nav" data-to="${to}">${icon}<span>${label}</span>${to === 'packs' && S.packs > 0 ? `<i class="dot">${S.packs}</i>` : ''}</button>`;
  return `<nav class="bottomnav">${item('packs', ICON.packs, 'Paketler')}${item('deck', ICON.deck, 'Deste')}${item('home', ICON.home, 'Ana Üs')}${item('ranks', ICON.trophy, 'Sıralama')}${item('quests', ICON.quest, 'Görevler')}</nav>`;
}

function famLabel(fam) { const F = FAMILIES[fam]; return `<span class="famtag" style="--fc:${F.main}">${glyphIcon(fam, 14)} ${trUpper(F.name)} · ${esc(F.region)}</span>`; }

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
}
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
      <div class="hero-glow"></div><div class="hero-band"></div>
      <div class="brand"><div class="brand-t">BEŞ <b>DİYAR</b></div><div class="brand-s">STICKMAN KART DÜELLOSU · SEZON 0</div></div>
      <div class="rail">
        <button class="rail-btn hot" data-act="demoPack"><span>ÜCRETSİZ PAKET</span><em>DEMO</em></button>
        <button class="rail-btn" data-act="nav" data-to="quests"><span>GÜNLÜK GÖREV</span><em>YAKINDA</em></button>
        <button class="rail-btn" data-act="howto"><span>NASIL OYNANIR</span><em>KURALLAR</em></button>
      </div>
      <button class="hero-card ${list.length ? '' : 'locked'}" data-act="cycleHero" aria-label="Öne çıkan kart">${cardHTML(feat.id)}</button>
      <div class="hero-cap">${list.length ? `<b>${esc(trUpper(feat.name))}</b><span>${esc(feat.role)} · ${famLabel(feat.fam)}</span>` : `<b>KOLEKSİYONUN BOŞ</b><span>Hediye paketlerini aç!</span>`}</div>
    </section>
    <section class="playzone">
      <button class="deckline ${issue ? 'bad' : ''}" data-act="nav" data-to="deck">
        <span>DESTE <b>${S.deck.length}/${DECK_SIZE}</b></span><i></i><span>GÜÇ <b>${p}/${DECK_POWER_CAP}</b></span><i></i><span class="go">${issue ? 'TAMAMLA ›' : 'DÜZENLE ›'}</span>
      </button>
      <button class="btn btn-play" data-act="play"><span>OYNA</span><small>BOT · ARKADAŞINLA (QR)</small></button>
    </section>
    ${navHTML('home')}`;
  },
};

/* ======================= PAKETLER ======================= */
SCREENS.packs = {
  render() {
    const odds = ['legendary', 'epic', 'rare', 'uncommon', 'common'].map(r => `<li><i style="background:${RARITIES[r].color}"></i><span>${RARITIES[r].name}</span><b>%${String(RARITIES[r].chance).replace('.', ',')}</b></li>`).join('');
    return `${topbar()}
    <div class="page">
      <h1 class="ptitle">PAKETLER</h1>
      <div class="packstage">
        <div class="packbig ${S.packs ? '' : 'empty'}">${packSVG()}<div class="packcount">x${S.packs}</div></div>
      </div>
      <div class="stack">
        <button class="btn btn-wide" data-act="openPack" ${S.packs ? '' : 'disabled'}><span>PAKETİ AÇ</span></button>
        <button class="btn btn-ghost btn-wide" data-act="demoPack"><span>ÜCRETSİZ PAKET AL · DEMO</span></button>
      </div>
      <div class="panel">
        <div class="panel-h">PAKET İÇERİĞİ · ${PACK_SIZE} KARAKTER KARTI</div>
        <ul class="odds">${odds}</ul>
        <p class="muted small">Yeni paketler ileride günlük gerçek hayat görevleriyle kazanılacak (temizlik, koşu, yeni bir şey öğrenmek…). Şimdilik demo butonu sınırsız paket verir.</p>
      </div>
    </div>
    ${navHTML('packs')}`;
  },
};

/* ---------- paket açma ---------- */
const PackOpen = {
  ids: [], news: [], i: 0, stage: 'pack',
  start() {
    if (S.packs <= 0) { toast('Paketin kalmadı — demo paketi al!'); return; }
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
    $('#opFoot').innerHTML = `<div class="op-hint">PAKETE DOKUN</div>`;
  },
  async tear() {
    if (this.stage !== 'pack') return;
    this.stage = 'tearing';
    const p = $('.op-pack');
    p.classList.add('shake');
    buzz([20, 40, 20]);
    await sleep(650);
    p.classList.add('burst');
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
    $('#opFoot').innerHTML = `<div class="op-hint">KARTI ÇEVİR</div>`;
  },
  async flip() {
    if (this.stage !== 'cards') return;
    const id = this.ids[this.i], c = CARD_BY_ID[id];
    if (!this.flipped) {
      this.flipped = true;
      $('.op-card').classList.add('flipped');
      const big = c.rar === 'legendary' || c.rar === 'epic';
      if (big) { $('.opening').style.setProperty('--burst', RARITIES[c.rar].color); $('.opening').classList.add('flash', 'rays-' + c.rar); buzz(c.rar === 'legendary' ? [60, 60, 120] : [40]); }
      else buzz(15);
      await sleep(450);
      $('#opLabel').innerHTML = `<span class="rar-chip r-${c.rar}">${RARITIES[c.rar].name}</span>${this.news[this.i] ? '<span class="new-chip">YENİ!</span>' : `<span class="dup-chip">x${owned(id)}</span>`}<div class="op-name">${esc(c.name)} <small>${esc(c.role)}</small></div>`;
      $('#opFoot').innerHTML = `<div class="op-hint">${this.i < this.ids.length - 1 ? 'SIRADAKİ İÇİN DOKUN' : 'ÖZET İÇİN DOKUN'}</div>`;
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
    $('#opStage').innerHTML = `<div class="op-title">PAKETTEN ÇIKANLAR</div>
      <div class="op-row">${this.ids.map((id, k) => `<button class="op-mini" data-act="cardInfo" data-id="${id}">${cardHTML(id)}${this.news[k] ? '<span class="new-chip">YENİ</span>' : ''}</button>`).join('')}</div>
      ${this.autoBuilt ? '<p class="muted center small">Destene otomatik olarak en güçlü 10 kart dizildi (toplam güç ≤ 50).</p>' : ''}`;
    $('#opFoot').innerHTML = `<div class="stack">
      ${S.packs > 0 ? `<button class="btn btn-wide" data-act="openPack"><span>BİR TANE DAHA AÇ · ${S.packs} KALDI</span></button>` : `<button class="btn btn-wide" data-act="demoOpen"><span>ÜCRETSİZ DEMO PAKET AÇ</span></button>`}
      <button class="btn btn-ghost btn-wide" data-act="closeOpening"><span>TAMAM</span></button>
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
    const chips = ['all', ...FAMILY_ORDER].map(f => `<button class="fchip ${deckFilter === f ? 'on' : ''}" data-act="filter" data-f="${f}" style="--fc:${f === 'all' ? '#ffd60a' : FAMILIES[f].main}">${f === 'all' ? 'TÜMÜ' : glyphIcon(f, 16) + `<span>${trUpper(FAMILIES[f].name)}</span>`}</button>`).join('');
    let list = CARDS.slice();
    if (deckFilter !== 'all') list = list.filter(c => c.fam === deckFilter);
    list.sort((a, b) => (owned(b.id) > 0) - (owned(a.id) > 0) || RARITIES[b.rar].order - RARITIES[a.rar].order || cardPower(b) - cardPower(a));
    const grid = list.map(c => {
      const n = owned(c.id);
      if (!n) return `<div class="collc locked"><div class="lockface r-${c.rar}"><span>?</span><small>${RARITIES[c.rar].name}</small></div></div>`;
      const inDeck = countIn(S.deck, c.id);
      return `<button class="collc ${inDeck ? 'indeck' : ''}" data-act="cardInfo" data-id="${c.id}">${cardHTML(c.id)}<span class="cnt">x${n}</span>${inDeck ? `<span class="indeck-b">DESTEDE${inDeck > 1 ? ' x' + inDeck : ''}</span>` : ''}</button>`;
    }).join('');
    return `${topbar()}
    <div class="page">
      <div class="phead"><h1 class="ptitle">DESTE</h1><div class="phead-btns"><button class="btn btn-sm" data-act="autoDeck"><span>OTOMATİK</span></button><button class="btn btn-sm btn-ghost" data-act="clearDeck"><span>TEMİZLE</span></button></div></div>
      <div class="meter ${p > DECK_POWER_CAP ? 'over' : ''}">
        <div class="meter-top"><span>TOPLAM GÜÇ <small>(can + saldırı)</small></span><b>${p} / ${DECK_POWER_CAP}</b></div>
        <div class="meter-bar"><i style="width:${pct}%"></i></div>
        <div class="meter-sub"><span>${S.deck.length}/${DECK_SIZE} kart</span><span class="${issue ? 'warn' : 'ok'}">${issue ? esc(issue) : 'Deste hazır ✓'}</span></div>
      </div>
      <div class="deckgrid">${slots}</div>
      <div class="phead sub"><h2>KOLEKSİYON <small>${uniqueOwned()}/${CARDS.length}</small></h2></div>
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
      <div class="info-name">${esc(c.name)}</div>
      <div class="info-role">${esc(c.role)} · <span class="rar-chip r-${c.rar}">${RARITIES[c.rar].name}</span></div>
      <div class="info-fam">${famLabel(c.fam)} · ${esc(c.clan)}</div>
      <p class="info-lore">“${esc(c.lore)}”</p>
      <div class="info-stats"><span>SALDIRI <b>${c.atk}</b></span><span>CAN <b>${c.hp}</b></span><span>GÜÇ <b>${cardPower(c)}</b></span><span>SENDE <b>x${n}</b></span></div>
      ${fromDeckScreen ? `<div class="stack">
        ${inDeck ? `<button class="btn btn-ghost btn-wide" data-act="deckRemove" data-id="${id}"><span>DESTEDEN ÇIKAR</span></button>` : ''}
        <button class="btn btn-wide" data-act="deckAdd" data-id="${id}" ${canAdd ? '' : 'disabled'}><span>${n <= inDeck ? 'TÜM KOPYALAR DESTEDE' : S.deck.length >= DECK_SIZE ? 'DESTE DOLU (10/10)' : 'DESTEYE EKLE'}</span></button>
      </div>` : ''}
    </div>`, { cls: 'm-info' });
}

function deckAdd(id) {
  if (S.deck.length >= DECK_SIZE) return toast('Deste dolu (10/10)');
  if (countIn(S.deck, id) >= owned(id)) return toast('Bu karttan başka kopyan yok');
  const p = deckPower(S.deck) + cardPower(CARD_BY_ID[id]);
  if (p > DECK_POWER_CAP) return toast(`Güç sınırı: ${p}/${DECK_POWER_CAP} olur. Daha zayıf bir kart çıkar.`, 'bad');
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
      <h1 class="ptitle">SIRALAMA <small>SEZON 0</small></h1>
      <div class="panel me-rank">
        ${avatarHTML('big')}
        <div><div class="pname">${esc(S.name || 'Oyuncu')}</div><div class="muted">Bu cihazdaki istatistiklerin</div></div>
      </div>
      <div class="statgrid">
        <div><b>${S.stats.w}</b><span>GALİBİYET</span></div>
        <div><b>${S.stats.l}</b><span>MAĞLUBİYET</span></div>
        <div><b>%${rate}</b><span>KAZANMA</span></div>
        <div><b>${S.gold}</b><span>ALTIN</span></div>
        <div><b>${uniqueOwned()}/${CARDS.length}</b><span>KOLEKSİYON</span></div>
        <div><b>${S.opened}</b><span>AÇILAN PAKET</span></div>
      </div>
      <div class="panel soon">
        <div class="panel-h">${ICON.globe} ONLINE LİDERLİK TABLOSU</div>
        <p class="muted">Online eşleşme ve küresel sıralama sunucu tarafı geldiğinde açılacak. Şimdilik arkadaşınla QR üzerinden oynayabilirsin.</p>
      </div>
    </div>
    ${navHTML('ranks')}`;
  },
};

SCREENS.quests = {
  render() {
    const q = [
      ['Evi topla', '15 dakika temizlik yap', 'TEMİZLİK'],
      ['Koşuya çık', '2 km koş ya da yürü', 'SPOR'],
      ['Yeni bir şey dene', '20 dakika yeni bir şey öğren', 'GELİŞİM'],
    ];
    return `${topbar()}
    <div class="page">
      <h1 class="ptitle">GÜNLÜK GÖREVLER <small>YAKINDA</small></h1>
      <p class="muted">Gerçek hayattaki görevlerini tamamla, paket kazan. Bu sistem bir sonraki adımda gelecek — şimdilik demo paketi kullan.</p>
      <div class="quests">${q.map(([t, d, tag]) => `<div class="quest"><div class="q-tag">${tag}</div><div class="q-t">${t}</div><div class="q-d">${d}</div><div class="q-r">${ICON.pack}<span>+1 PAKET</span></div><div class="q-lock">YAKINDA</div></div>`).join('')}</div>
      <button class="btn btn-ghost btn-wide" data-act="demoPack"><span>ŞİMDİLİK: ÜCRETSİZ DEMO PAKET</span></button>
    </div>
    ${navHTML('quests')}`;
  },
};

/* ======================= MOD SEÇİMİ / ODA ======================= */
function playMenu() {
  const issue = deckIssue();
  if (issue) { toast(issue + ' — önce desteni tamamla'); go('deck'); return; }
  openModal(`
    <div class="sheet-h">MOD SEÇ</div>
    <button class="mode" data-act="startBot"><div class="mode-ic">${ICON.bot}</div><div><b>BOT'A KARŞI</b><span>Antrenman · desten kadar güçlü bir rakip</span></div></button>
    <button class="mode hot" data-act="hostRoom"><div class="mode-ic">${ICON.qr}</div><div><b>ARKADAŞINLA · ODA KUR</b><span>QR göster, arkadaşın kamerayla okutsun</span></div></button>
    <button class="mode" data-act="joinRoom"><div class="mode-ic">${ICON.key}</div><div><b>KODLA KATIL</b><span>Arkadaşının 4 harflik oda kodunu gir</span></div></button>
    <button class="mode off" disabled><div class="mode-ic">${ICON.globe}</div><div><b>ONLINE EŞLEŞME</b><span>Yakında · liderlik tablosuyla birlikte</span></div></button>
  `, { cls: 'sheet' });
}

let hostState = null;
SCREENS.host = {
  render() {
    return `<div class="page room">
      <div class="phead"><h1 class="ptitle">ODA KUR</h1><button class="iconbtn" data-act="leaveRoom">${ICON.close}</button></div>
      <div class="qrbox" id="qrbox"><div class="spinner"></div></div>
      <div class="roomcode" id="roomcode">····</div>
      <div class="status" id="roomStatus">Oda açılıyor…</div>
      <div class="panel small">
        <div class="panel-h">NASIL BAĞLANIR?</div>
        <ol class="steps"><li>Arkadaşın telefonunun <b>kamerasıyla</b> QR'ı okutsun.</li><li>Açılan sayfada adını yazıp desteyi hazırlasın.</li><li>Bağlandığı an maç otomatik başlar.</li></ol>
        <p class="muted small" id="roomWarn"></p>
      </div>
    </div>`;
  },
  mount() {
    hostState = { code: null };
    if (isLocalOnlyUrl()) $('#roomWarn').textContent = 'Not: Oyun şu an "localhost" adresinden açık. Diğer telefonun QR ile açabilmesi için oyunu bilgisayarın ağ adresinden (ör. 192.168.x.x) ya da yayındaki linkten aç. Kodla katılma yine çalışır.';
    Net.host({
      onCode(code) {
        hostState.code = code;
        const url = joinUrlFor(code);
        let img = '';
        try { if (typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(url); q.make(); img = `<img alt="QR" src="${q.createDataURL(8, 2)}">`; } } catch (_) {}
        $('#qrbox').innerHTML = img || `<div class="muted small">QR yüklenemedi — kodu kullan</div>`;
        $('#roomcode').textContent = code;
        $('#roomStatus').innerHTML = `<span class="pulse"></span> Rakip bekleniyor…`;
      },
      onConn(conn) {
        $('#roomStatus').textContent = 'Biri bağlandı, el sıkışılıyor…';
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
      <div class="phead"><h1 class="ptitle">ODAYA KATIL</h1><button class="iconbtn" data-act="leaveRoom">${ICON.close}</button></div>
      <p class="muted">Arkadaşının ekranındaki 4 karakterlik kodu gir. QR okuttuysan bu adım otomatik.</p>
      <form class="codeform" data-form="join">
        <input id="codeIn" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD" value="${esc(p.code || '')}">
        <button class="btn btn-wide" type="submit"><span>KATIL</span></button>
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
  if (code.length !== 4) return toast('Kod 4 karakter olmalı');
  const st = $('#joinStatus');
  if (st) st.innerHTML = `<span class="pulse"></span> ${code} odasına bağlanılıyor…`;
  Net.join(code, {
    onConn(conn) {
      if ($('#joinStatus')) $('#joinStatus').textContent = 'Bağlandı! Maç başlıyor…';
      conn.on('data', onGuestData);
      conn.on('close', () => Online.peerLeft());
      conn.send({ t: 'hello', v: NET_PROTO, name: S.name, deck: S.deck });
    },
    onError(msg) { const el = $('#joinStatus'); if (el) el.innerHTML = `<span class="err">${esc(msg)}</span>`; else toast(msg, 'bad'); },
  });
}

function askJoin(code) {
  openModal(`<div class="sheet-h">DAVET</div><p>Seni <b>${esc(code)}</b> odasına davet ettiler. Katılmak ister misin?</p>
    <div class="stack"><button class="btn btn-wide" data-act="joinCode" data-code="${esc(code)}"><span>KATIL</span></button><button class="btn btn-ghost btn-wide" data-act="closeModal"><span>ŞİMDİ DEĞİL</span></button></div>`, { cls: 'sheet' });
}

/* ---------- online protokol ---------- */
const Online = {
  match: null, oppName: 'Rakip', wantMe: false, wantOpp: false,
  peerLeft() { if (current === 'battle' && Battle.ctx && Battle.ctx.mode !== 'bot') Battle.peerLeft(); else if (current === 'host' || current === 'join') toast('Bağlantı kapandı', 'bad'); },
};

function cleanName(n) { return String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Rakip'; }

function onHostData(d) {
  if (!d || typeof d !== 'object') return;
  const m = Online.match;
  if (d.t === 'hello') {
    if (d.v !== NET_PROTO) { Net.send({ t: 'reject', reason: 'Sürüm uyuşmuyor, sayfayı yenileyin.' }); return; }
    const bad = validDeckList(d.deck, null);
    if (bad) { Net.send({ t: 'reject', reason: 'Desten geçersiz: ' + bad }); return; }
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
  Online.match = match;
  if (current !== 'battle') Battle.begin({ mode: 'host', pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => { Net.send({ t: 'bye' }); setTimeout(() => Net.close(), 200); }, rematch: () => { Online.wantMe = true; Net.send({ t: 'rematch' }); maybeRematch(); } });
  else Battle.ctx = { ...Battle.ctx, pick: i => match.pick(0, i), ready: () => match.ready(0) };
  match.start();
}
function maybeRematch() { if (Online.wantMe && Online.wantOpp) startHostMatch(); }

function onGuestData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'reject') { toast(d.reason || 'Bağlantı reddedildi', 'bad'); Net.close(); go('home'); }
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
  match = new Match([{ name: S.name, deck: S.deck.slice() }, { name: 'Antrenman Botu', deck: botDeck }], (i, m) => (i === 0 ? Battle.onMsg(m) : bot(m)));
  Battle.begin({ mode: 'bot', pick: i => match.pick(0, i), ready: () => match.ready(0), leave: () => {}, rematch: () => startBot() });
  match.start();
}

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (_) { wakeLock = null; }
}

const Battle = {
  ctx: null, q: [], busy: false, st: null, gen: 0,
  begin(ctx) {
    this.ctx = ctx; this.q = []; this.busy = false; this.gen++;
    this.st = { hand: [], sel: null, locked: false, me: null, opp: null, oppName: ctx.mode === 'bot' ? 'Antrenman Botu' : Online.oppName, done: false, recorded: false };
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
    else if (m.t === 'oppPicked') this.onOppPicked();
    else if (m.t === 'reveal') { await this.onReveal(m); if (this.alive()) this.ctx.ready(); }
    else if (m.t === 'end') this.onEnd(m);
  },
  hearts(n) { return Array.from({ length: START_LIVES }, (_, i) => `<i class="h ${i < n ? '' : 'lost'}">${ICON.heart}</i>`).join(''); },
  setBars(me, opp) {
    this.st.me = me; this.st.opp = opp;
    $('#myHearts').innerHTML = this.hearts(me.lives);
    $('#oppHearts').innerHTML = this.hearts(opp.lives);
    $('#myGold').innerHTML = `${ICON.coin}<span>${me.gold}</span>`;
    $('#oppGold').innerHTML = `${ICON.coin}<span>${opp.gold}</span>`;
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
    $('#roundNo').textContent = `TUR ${m.round}`;
    $('#slotMe').innerHTML = `<div class="slot-ph"><span>SEN</span></div>`;
    $('#slotOpp').innerHTML = `<div class="slot-ph"><span>${esc(this.st.oppName)}</span></div>`;
    $('#oppBacks').innerHTML = Array.from({ length: 3 }, () => `<div class="mback">${backSvg()}</div>`).join('');
    $('#pileInfo').textContent = `Destende ${m.me.pile} kart`;
    $('#hand').innerHTML = m.hand.map((id, i) => `<button class="hcard deal" style="--d:${i * 90}ms" data-act="selCard" data-i="${i}">${cardHTML(id)}</button>`).join('');
    this.setStatus(`Şampiyonunu seç`, 'pick');
    this.updateLock();
    await sleep(300);
  },
  setStatus(t, cls = '') { const el = $('#bStatus'); if (el) { el.className = 'b-status ' + cls; el.innerHTML = t; } },
  updateLock() {
    const b = $('#lockBtn');
    if (!b) return;
    b.disabled = this.st.sel === null || this.st.locked;
    b.querySelector('span').textContent = this.st.locked ? 'KİLİTLENDİ' : 'SAVAŞ!';
  },
  select(i) {
    if (this.st.locked) return;
    this.st.sel = this.st.sel === i ? null : i;
    $$('#hand .hcard').forEach((el, k) => el.classList.toggle('sel', k === this.st.sel));
    this.updateLock();
    buzz(8);
  },
  lock() {
    if (this.st.locked || this.st.sel === null) return;
    this.st.locked = true;
    const id = this.st.hand[this.st.sel];
    $$('#hand .hcard').forEach((el, k) => { el.classList.add(k === this.st.sel ? 'gone' : 'dim'); });
    $('#slotMe').innerHTML = `<div class="champ drop">${cardHTML(id)}<div class="live hp"></div><div class="dmgs"></div></div>`;
    this.updateLock();
    this.setStatus(`<span class="pulse"></span> ${esc(this.st.oppName)} seçiyor…`);
    this.ctx.pick(this.st.sel);
  },
  onOppPicked() {
    const slot = $('#slotOpp');
    if (!slot.querySelector('.champ')) slot.innerHTML = `<div class="champ opp drop"><div class="flip"><div class="face back">${backSvg()}</div><div class="face front"></div></div><div class="live hp"></div><div class="dmgs"></div></div>`;
    const backs = $$('#oppBacks .mback'); if (backs.length) backs[0].classList.add('gone');
    if (!this.st.locked) this.setStatus(`${esc(this.st.oppName)} seçti — sıra sende!`, 'pick hot');
  },
  dmg(slotSel, n) {
    const box = $(slotSel + ' .dmgs');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'dmg';
    el.textContent = '-' + n;
    box.appendChild(el);
    setTimeout(() => el.remove(), 900);
  },
  async onReveal(m) {
    this.onOppPicked();
    const mine = CARD_BY_ID[m.mine], theirs = CARD_BY_ID[m.theirs];
    const meSlot = $('#slotMe'), opSlot = $('#slotOpp');
    if (!meSlot.querySelector('.champ')) meSlot.innerHTML = `<div class="champ">${cardHTML(m.mine)}<div class="live hp"></div><div class="dmgs"></div></div>`;
    $('#hand').innerHTML = '';
    opSlot.querySelector('.face.front').innerHTML = cardHTML(m.theirs);
    this.setStatus('ŞAMPİYONLAR SAHNEDE!', 'hot');
    await sleep(250);
    opSlot.querySelector('.champ').classList.add('flipped');
    buzz(20);
    await sleep(750);
    if (!this.alive()) return;
    const lhMe = meSlot.querySelector('.live'), lhOp = opSlot.querySelector('.live');
    lhMe.textContent = mine.hp; lhOp.textContent = theirs.hp;
    lhMe.classList.add('on'); lhOp.classList.add('on');
    const cMe = meSlot.querySelector('.champ'), cOp = opSlot.querySelector('.champ');
    const firstName = m.first === 'me' ? 'Sen' : esc(this.st.oppName);
    const why = mine.atk === theirs.atk ? 'yazı-tura' : 'saldırısı yüksek';
    this.setStatus(`ÖNCE ${firstName} VURUYOR <small>(${why})</small>`, 'hot');
    await sleep(500);
    for (const s of m.steps) {
      if (!this.alive()) return;
      const atkC = s.mine ? cMe : cOp, defC = s.mine ? cOp : cMe;
      atkC.classList.add(s.mine ? 'lunge-r' : 'lunge-l');
      await sleep(190);
      this.dmg(s.mine ? '#slotOpp' : '#slotMe', s.mine ? mine.atk : theirs.atk);
      lhMe.textContent = s.me; lhOp.textContent = s.opp;
      defC.classList.add('hit', 'shake');
      buzz(25);
      await sleep(240);
      atkC.classList.remove('lunge-r', 'lunge-l'); defC.classList.remove('hit', 'shake');
      await sleep(300);
    }
    const last = m.steps[m.steps.length - 1];
    if (last.me <= 0) cMe.classList.add('dead');
    if (last.opp <= 0) cOp.classList.add('dead');
    await sleep(450);
    if (!this.alive()) return;
    const ban = $('#bBanner');
    const txt = m.result === 'win' ? `<b>TURU KAZANDIN</b>${m.gain ? `<span>${ICON.coin} +${m.gain} ALTIN <small>(taşan hasar)</small></span>` : `<span>tam isabet, taşan hasar yok</span>`}`
      : m.result === 'lose' ? `<b>TURU KAYBETTİN</b><span>−1 CAN${m.oppGain ? ` · rakip +${m.oppGain} altın` : ''}</span>`
      : `<b>BERABERE</b><span>İki şampiyon da düştü · can kaybı yok${m.gain ? ` · +${m.gain} altın` : ''}</span>`;
    ban.className = 'b-banner on ' + m.result;
    ban.innerHTML = txt;
    buzz(m.result === 'win' ? [30, 40, 30] : m.result === 'lose' ? [80] : [20]);
    this.setBars(m.me, m.opp);
    const lostSide = m.result === 'lose' ? '#myHearts' : m.result === 'win' ? '#oppHearts' : null;
    if (lostSide) { const hs = $$(lostSide + ' .h.lost'); const h = hs[0]; if (h) h.classList.add('breaking'); }
    await sleep(1500);
    if (!this.alive()) return;
    ban.className = 'b-banner';
    if (this.ctx.mode !== 'bot') this.setStatus(`<span class="pulse"></span> Rakip bekleniyor…`);
  },
  record(result, gold) {
    if (this.st.recorded) return;
    this.st.recorded = true;
    S.stats.g++;
    if (result === 'win') S.stats.w++; else S.stats.l++;
    S.gold += gold || 0;
    persist();
  },
  onEnd(m) {
    this.st.done = true;
    this.record(m.result, m.me.gold);
    keepAwake(false);
    const win = m.result === 'win';
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov ${win ? 'win' : 'lose'}" id="endOv">
      <div class="end-burst"></div>
      <div class="end-t">${win ? 'ZAFER' : 'YENİLGİ'}</div>
      <div class="end-s">${m.rounds} tur · kalan can ${m.me.lives} · <span class="g">${ICON.coin} +${m.me.gold} altın</span></div>
      <div class="end-vs"><span>${esc(S.name)}</span><b>${START_LIVES - m.opp.lives} – ${START_LIVES - m.me.lives}</b><span>${esc(this.st.oppName)}</span></div>
      <div class="stack">
        <button class="btn btn-wide" data-act="rematch" id="rmBtn"><span>RÖVANŞ</span></button>
        <button class="btn btn-ghost btn-wide" data-act="battleHome"><span>ANA ÜS</span></button>
      </div>
      <div class="rm-note" id="rmNote"></div>
    </div>`);
  },
  oppWantsRematch() { const n = $('#rmNote'); if (n) n.innerHTML = `<span class="pulse"></span> ${esc(this.st.oppName)} rövanş istiyor!`; },
  peerLeft() {
    if (this.st.done) { const n = $('#rmNote'); if (n) n.textContent = 'Rakip oyundan ayrıldı.'; const b = $('#rmBtn'); if (b) b.disabled = true; return; }
    this.st.done = true;
    this.record('win', this.st.me ? this.st.me.gold : 0);
    keepAwake(false);
    $('.battle').insertAdjacentHTML('beforeend', `<div class="end-ov win" id="endOv"><div class="end-t sm">RAKİP AYRILDI</div><div class="end-s">Maç senin sayıldı.</div><div class="stack"><button class="btn btn-wide" data-act="battleHome"><span>ANA ÜS</span></button></div></div>`);
  },
};

SCREENS.battle = {
  render() {
    return `<div class="battle">
      <div class="b-bar opp">
        <button class="iconbtn sm" data-act="exitBattle" aria-label="Çık">${ICON.close}</button>
        ${avatarHTML('opp')}
        <div class="who"><div class="nm" id="oppName">${esc(Battle.st.oppName)}</div><div class="hearts" id="oppHearts"></div></div>
        <div class="opp-backs" id="oppBacks"></div>
        <div class="gpill" id="oppGold"></div>
      </div>
      <div class="arena">
        <div class="slot me" id="slotMe"><div class="slot-ph"><span>SEN</span></div></div>
        <div class="vs"><b>VS</b><span id="roundNo">TUR 1</span></div>
        <div class="slot opp" id="slotOpp"><div class="slot-ph"><span>RAKİP</span></div></div>
        <div class="b-banner" id="bBanner"></div>
      </div>
      <div class="b-status" id="bStatus">Hazırlanıyor…</div>
      <div class="hand" id="hand"></div>
      <div class="b-bar me">
        ${avatarHTML('me')}
        <div class="who"><div class="nm">${esc(S.name)}</div><div class="hearts" id="myHearts"></div><div class="pile" id="pileInfo"></div></div>
        <div class="gpill" id="myGold"></div>
        <button class="btn btn-lock" id="lockBtn" data-act="lock" disabled><span>SAVAŞ!</span></button>
      </div>
    </div>`;
  },
  leave() { Battle.gen++; Battle.q = []; Battle.busy = false; keepAwake(false); },
};

function exitBattle() {
  if (Battle.st && Battle.st.done) { battleHome(); return; }
  openModal(`<div class="sheet-h">MAÇTAN ÇIK?</div><p>Şimdi çıkarsan maç <b>mağlubiyet</b> sayılır.</p>
    <div class="stack"><button class="btn btn-danger btn-wide" data-act="confirmExit"><span>ÇIK</span></button><button class="btn btn-ghost btn-wide" data-act="closeModal"><span>DEVAM ET</span></button></div>`, { cls: 'sheet' });
}
function battleHome() {
  if (Battle.ctx && Battle.ctx.mode !== 'bot') { Battle.ctx.leave(); }
  Online.match = null;
  go('home');
}

/* ======================= PROFİL / KARŞILAMA ======================= */
function profileModal() {
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">PROFİL</div>
    <form class="stack" data-form="name"><label class="lbl">Oyuncu adı</label><input class="txt" id="nameIn" maxlength="16" value="${esc(S.name)}"><button class="btn btn-wide" type="submit"><span>KAYDET</span></button></form>
    <div class="sep-line"></div>
    <p class="muted small">Test için: bu cihazdaki tüm koleksiyonu, desteyi ve istatistikleri sıfırlar, 5 hediye paketle baştan başlatır.</p>
    <button class="btn btn-danger btn-wide" data-act="resetSave"><span>VERİLERİ SIFIRLA</span></button>`, { cls: 'sheet' });
}

function onboarding() {
  openModal(`<div class="welcome">
      <div class="brand big"><div class="brand-t">BEŞ <b>DİYAR</b></div><div class="brand-s">STICKMAN KART DÜELLOSU</div></div>
      <div class="w-cards">${['f2', 'w1', 's3'].map((id, i) => `<div class="w-c" style="--r:${(i - 1) * 9}deg">${cardHTML(id)}</div>`).join('')}</div>
      <form class="stack" data-form="welcome">
        <label class="lbl">Komutan, adın ne?</label>
        <input class="txt" id="welcomeIn" maxlength="16" placeholder="Adını yaz" autocomplete="nickname">
        <button class="btn btn-wide" type="submit"><span>DİYARLARA GİR</span></button>
      </form>
    </div>`, { cls: 'm-welcome', dismiss: false });
  setTimeout(() => { const i = $('#welcomeIn'); if (i) i.focus(); }, 300);
}
function giftModal() {
  openModal(`<div class="gift">
      <div class="gift-t">HOŞ GELDİN, ${esc(trUpper(S.name))}!</div>
      <p>Başlangıç hediyen hazır:</p>
      <div class="gift-packs">${Array.from({ length: STARTER_PACKS }, (_, i) => `<div class="gp" style="--i:${i}">${packSVG()}</div>`).join('')}</div>
      <div class="gift-n">${STARTER_PACKS} KARAKTER PAKETİ · ${STARTER_PACKS * PACK_SIZE} KART</div>
      <button class="btn btn-wide" data-act="giftGo"><span>PAKETLERİ AÇ</span></button>
    </div>`, { cls: 'm-gift', dismiss: false });
}

function howto() {
  openModal(`<button class="mclose" data-act="closeModal">${ICON.close}</button>
    <div class="sheet-h">NASIL OYNANIR</div>
    <ol class="rules">
      <li><b>10 kartlık deste</b> kur. Kartların toplam gücü (can + saldırı) <b>50'yi geçemez</b>.</li>
      <li>Her tur desteden <b>3 kart</b> çekersin, birini <b>şampiyon</b> seçersin. Rakip de aynı anda seçer.</li>
      <li>Şampiyonlar <b>biri düşene kadar sırayla</b> birbirine vurur. <b>Saldırısı yüksek olan önce</b> vurur (eşitse yazı-tura).</li>
      <li>Ölen şampiyonun sahibi <b>1 can</b> kaybeder.</li>
      <li>Öldüren vuruştaki <b>taşan hasar kadar altın</b> kazanırsın (3 canlıya 6 vurursan +3 altın).</li>
      <li>Önce <b>5 canını</b> kaybeden maçı kaybeder.</li>
    </ol>`, { cls: 'sheet' });
}

/* ======================= OLAYLAR ======================= */
const ACTIONS = {
  nav: el => go(el.dataset.to),
  closeModal: () => closeModal(),
  profile: profileModal,
  howto,
  cycleHero: () => { heroIdx++; const hc = $('.hero-card'); if (hc) { hc.classList.add('swap'); setTimeout(() => go('home'), 160); } },
  demoPack: () => { S.packs++; persist(); toast('+1 ücretsiz paket (demo)', 'good'); if (current === 'packs') go('packs'); else go('packs'); },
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
  autoDeck: () => { const d = autoDeck(S.coll); if (!d) return toast(`En az ${DECK_SIZE} kartın olmalı — paket aç!`); S.deck = d; persist(); toast(`Deste hazır · güç ${deckPower(d)}/${DECK_POWER_CAP}`, 'good'); go('deck'); },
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
  confirmExit: () => { closeModal(true); if (Battle.st && !Battle.st.done) Battle.record('lose', 0); if (Battle.ctx) Battle.ctx.leave(); Online.match = null; go('home'); },
  battleHome,
  rematch: el => { el.disabled = true; el.querySelector('span').textContent = Battle.ctx.mode === 'bot' ? 'RÖVANŞ' : 'RAKİP BEKLENİYOR…'; Battle.ctx.rematch(); },
  resetSave: () => { if (!confirm('Tüm veriler silinsin mi?')) return; S = newSave(); persist(); closeModal(true); heroIdx = 0; go('home'); onboarding(); },
  giftGo: () => { closeModal(true); go('packs'); setTimeout(() => PackOpen.start(), 250); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = ACTIONS[el.dataset.act];
  if (f) { e.preventDefault(); f(el, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.dataset.form;
  if (!f) return;
  e.preventDefault();
  if (f === 'welcome') {
    const n = cleanName($('#welcomeIn').value);
    if (!$('#welcomeIn').value.trim()) { toast('Bir ad yaz'); return; }
    S.name = n; S.onboarded = true; persist(); closeModal(true); go('home'); giftModal();
  } else if (f === 'name') {
    const v = $('#nameIn').value.trim(); if (!v) return toast('Ad boş olamaz');
    S.name = cleanName(v); persist(); closeModal(true); refresh(); toast('Kaydedildi', 'good');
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
    else toast('Davete katılmak için önce desteni hazırla (paket aç)');
  }
}
window.addEventListener('hashchange', () => {
  const m = location.hash.match(/join=([A-Za-z0-9]{4})/);
  if (m && S.onboarded && !deckIssue() && current !== 'battle') { history.replaceState(null, '', location.pathname); go('join', { code: cleanCode(m[1]) }); }
});
boot();
