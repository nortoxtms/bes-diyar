/* ============================================================
   BEŞ DİYAR — Oyun motoru (host yetkili)
   - Her oyuncu 10 kartlık desteyle başlar, 5 canı vardır.
   - Her tur desteden 3 kart çekilir, 1'i şampiyon seçilir.
   - Maç başında yazı-tura: kazanan 1. turda önce vurur, sonra her tur
     sıra değişir (bir o, bir ben). Tur içinde biri düşene kadar SIRAYLA vurulur.
   - Ölen tarafın sahibi 1 can kaybeder.
   - Öldüren vuruştaki taşan hasar kadar altın kazanılır
     (3 canlıya 6 vurdun → 3 altın).
   - Seçilen kart atılır, seçilmeyen 2 kart desteye geri karışır;
     deste 3'ün altına düşerse atılanlar geri karıştırılır.
   ============================================================ */

const PICK_SECONDS = 60;   // her tur seçim süresi
const PICK_GRACE = 4;      // ağ gecikmesi toleransı (host'un zorunlu seçimi)
const PACK_PRICE = 20;     // dükkânda 1 paket = 20 altın

/* Element döngüsü: her aile bir sonrakini yener → her vuruşta +1 hasar
   Su > Ateş > Rüzgar > Toprak > Yıldırım > Su */
const BEATS = { water: 'fire', fire: 'wind', wind: 'earth', earth: 'lightning', lightning: 'water' };
const elemBonus = (a, b) => (BEATS[a.fam] === b.fam ? 1 : 0);
const beatenBy = fam => Object.keys(BEATS).find(k => BEATS[k] === fam);

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* Sıra sıra vuruş: `firstIdx` (0/1) önce vurur. Biri düşene kadar devam eder. */
function duel(a, b, firstIdx = 0) {
  let hp = [a.hp, b.hp];
  const bonus = [elemBonus(a, b), elemBonus(b, a)];
  const atk = [a.atk + bonus[0], b.atk + bonus[1]];
  let turn = firstIdx === 1 ? 1 : 0;
  const first = turn;
  const steps = [];
  let over = 0;
  while (hp[0] > 0 && hp[1] > 0) {
    const t = 1 - turn;
    const left = hp[t] - atk[turn];
    if (left <= 0) over = -left;
    hp[t] = Math.max(0, left);
    steps.push({ by: turn, a: hp[0], b: hp[1] });
    turn = t;
  }
  const winner = hp[0] > 0 ? 0 : 1;
  const gold = [0, 0]; gold[winner] = over;
  return { steps, winner, first, gold, bonus };
}

class Match {
  constructor(players, send, opts = {}) {
    this.send = send;
    const lives = opts.lives || START_LIVES;
    this.p = players.map(pl => ({ name: pl.name, deck: pl.deck.slice(), pile: [], discard: [], hand: [], lives, gold: 0, pick: null, ready: false }));
    this.round = 0;
    this.phase = 'idle';
    this.winner = null;
  }
  pub(i) { const p = this.p[i]; return { name: p.name, lives: p.lives, gold: p.gold, pile: p.pile.length }; }
  start() {
    for (const p of this.p) { p.pile = shuffle(p.deck.slice()); p.discard = []; }
    this.coin = Math.random() < 0.5 ? 0 : 1; // yazı-tura: 1. turda önce vuran
    [0, 1].forEach(i => this.send(i, { t: 'start', first: this.coin === i ? 'me' : 'opp', me: this.pub(i), opp: this.pub(1 - i) }));
    this.nextRound();
  }
  draw(p) {
    if (p.pile.length < HAND_SIZE) { p.pile = shuffle(p.pile.concat(p.discard)); p.discard = []; }
    p.hand = p.pile.splice(0, HAND_SIZE);
  }
  nextRound() {
    this.round++;
    this.phase = 'pick';
    for (const p of this.p) { this.draw(p); p.pick = null; p.ready = false; }
    const firstIdx = (this.coin + this.round - 1) % 2;
    [0, 1].forEach(i => this.send(i, { t: 'round', round: this.round, hand: this.p[i].hand.slice(), secs: PICK_SECONDS, first: firstIdx === i ? 'me' : 'opp', me: this.pub(i), opp: this.pub(1 - i) }));
    // süre koruması: istemci kendi sayacında otomatik seçer; gelmezse host seçer
    clearTimeout(this.pickTimer);
    const r = this.round;
    this.pickTimer = setTimeout(() => {
      if (this.phase !== 'pick' || this.round !== r) return;
      this.p.forEach((p, i) => { if (p.pick === null) this.pick(i, Math.floor(Math.random() * p.hand.length)); });
    }, (PICK_SECONDS + PICK_GRACE) * 1000);
  }
  destroy() { clearTimeout(this.pickTimer); this.phase = 'end'; }
  pick(i, idx) {
    const p = this.p[i];
    if (this.phase !== 'pick' || p.pick !== null || !(idx >= 0 && idx < p.hand.length)) return;
    p.pick = idx;
    this.send(1 - i, { t: 'oppPicked' });
    if (this.p.every(x => x.pick !== null)) this.resolve();
  }
  resolve() {
    clearTimeout(this.pickTimer);
    this.phase = 'reveal';
    const ids = this.p.map(p => p.hand[p.pick]);
    const d = duel(CARD_BY_ID[ids[0]], CARD_BY_ID[ids[1]], (this.coin + this.round - 1) % 2); // bir o, bir ben
    this.p.forEach((p, i) => {
      p.gold += d.gold[i];
      p.discard.push(ids[i]);
      p.pile = shuffle(p.pile.concat(p.hand.filter((_, k) => k !== p.pick)));
      p.hand = [];
    });
    if (d.winner !== -1) this.p[1 - d.winner].lives--;
    const loser = this.p.findIndex(p => p.lives <= 0);
    if (loser !== -1) this.winner = 1 - loser;
    [0, 1].forEach(i => {
      const o = 1 - i;
      this.send(i, {
        t: 'reveal', round: this.round,
        mine: ids[i], theirs: ids[o],
        steps: d.steps.map(s => (i === 0 ? { me: s.a, opp: s.b, mine: s.by === 0 } : { me: s.b, opp: s.a, mine: s.by === 1 })),
        first: d.first === i ? 'me' : 'opp',
        result: d.winner === -1 ? 'draw' : d.winner === i ? 'win' : 'lose',
        gain: d.gold[i], oppGain: d.gold[o],
        bonus: { me: d.bonus[i], opp: d.bonus[o] },
        me: this.pub(i), opp: this.pub(o),
      });
    });
  }
  ready(i) {
    if (this.phase !== 'reveal') return;
    this.p[i].ready = true;
    if (!this.p.every(p => p.ready)) return;
    if (this.winner !== null) {
      this.phase = 'end';
      [0, 1].forEach(i2 => this.send(i2, { t: 'end', result: this.winner === i2 ? 'win' : 'lose', rounds: this.round, me: this.pub(i2), opp: this.pub(1 - i2) }));
    } else this.nextRound();
  }
}

/* ---------- Bot ---------- */
function buildBotDeck(target) {
  target = Math.max(30, Math.min(DECK_POWER_CAP, target || 45));
  const lo = target - 3, hi = Math.min(DECK_POWER_CAP, target + 2);
  // düşük güçlü kartları biraz daha sık seç ki 50 sınırına uysun
  const weighted = CARDS.flatMap(c => (cardPower(c) <= 5 ? [c, c] : [c]));
  let best = null;
  for (let t = 0; t < 600; t++) {
    const picked = []; const used = new Set();
    for (const c of shuffle(weighted.slice())) { if (!used.has(c.id)) { used.add(c.id); picked.push(c); } if (picked.length === DECK_SIZE) break; }
    const p = picked.reduce((a, c) => a + cardPower(c), 0);
    if (p >= lo && p <= hi) return picked.map(c => c.id);
    if (p <= DECK_POWER_CAP && (!best || Math.abs(p - target) < Math.abs(best.p - target))) best = { p, ids: picked.map(c => c.id) };
  }
  return best.ids;
}

function makeBot(getMatch, idx) {
  return (m) => {
    if (m.t === 'round') {
      const hand = m.hand.map(id => CARD_BY_ID[id]);
      let pick;
      if (Math.random() < 0.6) pick = hand.reduce((bi, c, i) => (cardPower(c) > cardPower(hand[bi]) ? i : bi), 0);
      else pick = Math.floor(Math.random() * hand.length);
      setTimeout(() => getMatch().pick(idx, pick), 700 + Math.random() * 1300);
    } else if (m.t === 'reveal') {
      setTimeout(() => getMatch().ready(idx), 50);
    }
  };
}

/* ---------- Deste yardımcıları ---------- */
const deckPower = d => d.reduce((a, id) => a + cardPower(CARD_BY_ID[id]), 0);
const countIn = (d, id) => d.filter(x => x === id).length;

function validDeckList(d, ownedFn) {
  if (!Array.isArray(d) || d.length !== DECK_SIZE) return t('errDeckCount', { n: Array.isArray(d) ? d.length : 0, m: DECK_SIZE });
  if (d.some(id => !CARD_BY_ID[id])) return t('errUnknown');
  if (deckPower(d) > DECK_POWER_CAP) return t('errPower', { p: deckPower(d), cap: DECK_POWER_CAP });
  if (ownedFn) for (const id of new Set(d)) if (countIn(d, id) > ownedFn(id)) return t('errNotOwned');
  return null;
}

/* Elimizdeki kartlardan tam K tanesini, toplam güç ≤ P olacak şekilde
   en güçlü seçen DP. Eşit güçte daha yüksek rarity tercih edilir. */
function autoDeck(coll) {
  const items = [];
  for (const [id, n] of Object.entries(coll)) for (let i = 0; i < n; i++) if (CARD_BY_ID[id]) items.push(id);
  if (items.length < DECK_SIZE) return null;
  return bestPick(items, DECK_SIZE, DECK_POWER_CAP);
}

/* Oyuncunun seçtiği kartlar kalır; kalan slotlar, kalan güç bütçesiyle
   koleksiyondaki (destede olmayan kopyalardan) en mantıklı şekilde doldurulur. */
function fillDeck(coll, deck) {
  const left = { ...coll };
  for (const id of deck) left[id] = (left[id] || 0) - 1;
  const items = [];
  for (const [id, n] of Object.entries(left)) for (let i = 0; i < n; i++) if (CARD_BY_ID[id]) items.push(id);
  const K = DECK_SIZE - deck.length, P = DECK_POWER_CAP - deckPower(deck);
  if (K <= 0) return deck.slice();
  if (items.length < K || P < K) return null;
  const add = bestPick(items, K, P);
  return add ? deck.concat(add) : null;
}

function bestPick(items, K, P) {
  let dp = Array.from({ length: K + 1 }, () => Array(P + 1).fill(null));
  dp[0][0] = { s: 0, list: [] };
  for (const id of items) {
    const c = CARD_BY_ID[id], w = cardPower(c), sc = RARITIES[c.rar].order;
    for (let k = K; k >= 1; k--) for (let p = P; p >= w; p--) {
      const prev = dp[k - 1][p - w];
      if (!prev) continue;
      const s = prev.s + sc;
      if (!dp[k][p] || dp[k][p].s < s) dp[k][p] = { s, list: prev.list.concat(id) };
    }
  }
  for (let p = P; p >= 0; p--) if (dp[K][p]) return dp[K][p].list;
  return null;
}
