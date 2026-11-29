/* ============================================================
   BEŞ DİYAR — Kart verisi
   5 aile × 10 karakter. Aile başına: 1 Legendary, 2 Epic,
   3 Rare, 2 Uncommon, 2 Common.
   Güç bandı (ATK+HP): C 3-4 · U 4-5 · R 5-6 · E 7-8 · L 9-10
   Deste kuralı: 10 kart, toplam güç ≤ 50
   ============================================================ */

const DECK_SIZE = 10;
const DECK_POWER_CAP = 50;
const START_LIVES = 5;
const HAND_SIZE = 3;
const PACK_SIZE = 3;
const STARTER_PACKS = 5;

const FAMILIES = {
  fire:      { id: 'fire',      name: 'Ateş',     color: 'Kırmızı',    region: 'Kor Dağları',     main: '#ff5a2a', dark: '#7d1707', light: '#ffe2c0', mid: '#ff9a55', edge: '#c5321a' },
  lightning: { id: 'lightning', name: 'Yıldırım', color: 'Sarı',       region: 'Fırtına Zirvesi', main: '#ffc61a', dark: '#6b4b00', light: '#fffbe2', mid: '#ffe073', edge: '#e09a00' },
  wind:      { id: 'wind',      name: 'Rüzgar',   color: 'Yeşil',      region: 'Fısıltı Ormanı',  main: '#3fcf6e', dark: '#0f5a2a', light: '#eaffef', mid: '#93e7a8', edge: '#2a9e52' },
  water:     { id: 'water',     name: 'Su',       color: 'Mavi',       region: 'Derin Mercan',    main: '#2f8cff', dark: '#0a3478', light: '#e6f4ff', mid: '#8cc6ff', edge: '#1f66cf' },
  earth:     { id: 'earth',     name: 'Toprak',   color: 'Kahverengi', region: 'Taş Yürek',       main: '#b0743f', dark: '#46260e', light: '#f7ead8', mid: '#d6ad84', edge: '#80502a' },
};
const FAMILY_ORDER = ['fire', 'lightning', 'wind', 'water', 'earth'];

/* Kullanıcının verdiği oranlar (toplam 100) */
const RARITIES = {
  legendary: { id: 'legendary', name: 'Legendary', chance: 0.8,  order: 5, color: '#ffc93a' },
  epic:      { id: 'epic',      name: 'Epic',      chance: 9.2,  order: 4, color: '#b86bff' },
  rare:      { id: 'rare',      name: 'Rare',      chance: 15,   order: 3, color: '#5fb6ff' },
  uncommon:  { id: 'uncommon',  name: 'Uncommon',  chance: 42.5, order: 2, color: '#d08a4c' },
  common:    { id: 'common',    name: 'Common',    chance: 32.5, order: 1, color: '#9aa3ad' },
};
const RARITY_ORDER = ['legendary', 'epic', 'rare', 'uncommon', 'common'];

/* art: stickman çizim tarifi (art.js okur)
   pose · build · head[] · r (sağ el) · l (sol el) · x (ekstralar) · torso · eyes */
const CARDS = [
  /* ---------------- ATEŞ · Kor Dağları ---------------- */
  { id: 'f1', fam: 'fire', rar: 'legendary', name: 'Ignar', role: 'Volkan Titanı', clan: 'Volkan Soyu', atk: 6, hp: 4,
    lore: 'Dağın kalbi uyandığında Ignar da uyanır.',
    art: { build: 'titan', pose: 'raise', torso: 'lava', eyes: true, head: ['flamehair'], r: 'fireorb', l: 'fireorb', x: ['pauldrons', 'embers'] } },
  { id: 'f2', fam: 'fire', rar: 'epic', name: 'Azra', role: 'Ejder Şövalyesi', clan: 'Kül Lejyonu', atk: 5, hp: 3,
    lore: 'Kılıcı bir ejderin son nefesiyle dövüldü.',
    art: { pose: 'ready', head: ['helmet', 'plume'], r: 'flamesword', l: 'shieldKite', x: ['cape', 'pauldrons'] } },
  { id: 'f3', fam: 'fire', rar: 'epic', name: 'Mazhar', role: 'Kor Büyücüsü', clan: 'Alev Tarikatı', atk: 6, hp: 1,
    lore: 'Yaktığı her büyü, ondan da bir parça alır.',
    art: { pose: 'cast', head: ['wizard'], r: 'staff', l: 'fireorb', x: ['robe', 'embers'] } },
  { id: 'f4', fam: 'fire', rar: 'rare', name: 'Gorrak', role: 'Lav Devi', clan: 'Volkan Soyu', atk: 2, hp: 4,
    lore: 'Yavaş yürür, ama durdurulamaz.',
    art: { build: 'heavy', pose: 'twohand', torso: 'lava', eyes: true, r: 'club' } },
  { id: 'f5', fam: 'fire', rar: 'rare', name: 'Tula', role: 'Alev Şamanı', clan: 'Alev Tarikatı', atk: 3, hp: 3,
    lore: 'Ateşin dilini konuşan son kişi.',
    art: { pose: 'staff', head: ['feathers'], r: 'totem', l: 'fireorb', x: ['skirt'] } },
  { id: 'f6', fam: 'fire', rar: 'rare', name: 'Sera', role: 'Kül Okçusu', clan: 'Kül Lejyonu', atk: 4, hp: 1,
    lore: 'Okları hedefe varmadan tutuşur.',
    art: { pose: 'bow', head: ['hood'], x: ['quiver'] } },
  { id: 'f7', fam: 'fire', rar: 'uncommon', name: 'Kül Askeri', role: 'Mızraklı Asker', clan: 'Kül Lejyonu', atk: 3, hp: 2,
    lore: 'Lejyonun ilk sırası, ilk düşen.',
    art: { pose: 'hold', head: ['helmet'], r: 'spear', l: 'shieldRound' } },
  { id: 'f8', fam: 'fire', rar: 'uncommon', name: 'Zibo', role: 'Kıvılcım İmpi', clan: 'Cehennem Sürüsü', atk: 4, hp: 1,
    lore: 'Küçük, sinsi ve her zaman aç.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['horns'], r: 'pitchfork', x: ['tail', 'batwings'] } },
  { id: 'f9', fam: 'fire', rar: 'common', name: 'Ocak Çırağı', role: 'Çırak', clan: 'Alev Tarikatı', atk: 2, hp: 2,
    lore: 'Henüz sadece meşaleyi yakmayı biliyor.',
    art: { pose: 'hold', head: ['cap'], r: 'torch' } },
  { id: 'f10', fam: 'fire', rar: 'common', name: 'Kömür İmpi', role: 'İmp', clan: 'Cehennem Sürüsü', atk: 3, hp: 1,
    lore: 'Avuçlarında sönmeyen bir kor taşır.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['horns'], l: 'fireorb', x: ['tail'] } },

  /* ---------------- YILDIRIM · Fırtına Zirvesi ---------------- */
  { id: 'l1', fam: 'lightning', rar: 'legendary', name: 'Voltar', role: 'Fırtına Titanı', clan: 'Bulut Devleri', atk: 7, hp: 2,
    lore: 'Gök gürlediğinde, adını söyler.',
    art: { build: 'titan', pose: 'raise', eyes: true, head: ['spikes', 'crown'], r: 'bolt', l: 'boltorb', x: ['pauldrons', 'cape', 'sparks'] } },
  { id: 'l2', fam: 'lightning', rar: 'epic', name: 'Ayaz', role: 'Şimşek Şövalyesi', clan: 'Gök Muhafızları', atk: 4, hp: 4,
    lore: 'Zırhı her darbede şimşek saçar.',
    art: { pose: 'ready', head: ['helmet', 'wings'], r: 'boltsword', l: 'shieldKite', x: ['cape', 'pauldrons'] } },
  { id: 'l3', fam: 'lightning', rar: 'epic', name: 'Nur', role: 'Fırtına Kâhini', clan: 'Şimşek Kâhinleri', atk: 5, hp: 2,
    lore: 'Fırtınayı gelmeden önce görür.',
    art: { pose: 'float', head: ['hood', 'halo'], r: 'staff', l: 'boltorb', x: ['robe', 'sparks'] } },
  { id: 'l4', fam: 'lightning', rar: 'rare', name: 'Gök Mızrakçısı', role: 'Mızrakçı', clan: 'Gök Muhafızları', atk: 3, hp: 3,
    lore: 'Mızrağı bulutları deler.',
    art: { pose: 'thrust', head: ['helmet', 'plume'], r: 'spear', x: ['pauldrons'] } },
  { id: 'l5', fam: 'lightning', rar: 'rare', name: 'Boran', role: 'Yıldırım Şamanı', clan: 'Şimşek Kâhinleri', atk: 4, hp: 2,
    lore: 'Davulu çaldığında gök cevap verir.',
    art: { pose: 'staff', head: ['feathers'], r: 'totem', l: 'drum', x: ['skirt'] } },
  { id: 'l6', fam: 'lightning', rar: 'rare', name: 'Volt', role: 'Suikastçı', clan: 'Kara Bulut', atk: 4, hp: 1,
    lore: 'Önce ışık, sonra hançer.',
    art: { pose: 'dual', head: ['mask'], r: 'dagger', l: 'dagger', x: ['scarf'] } },
  { id: 'l7', fam: 'lightning', rar: 'uncommon', name: 'Statik Cini', role: 'Cin', clan: 'Statik Sürü', atk: 3, hp: 1,
    lore: 'Dokunduğun an saçların diken diken olur.',
    art: { build: 'tiny', pose: 'float', eyes: true, head: ['spikes'], x: ['sparks', 'wisp'] } },
  { id: 'l8', fam: 'lightning', rar: 'uncommon', name: 'Bulut Gözcüsü', role: 'Gözcü', clan: 'Gök Muhafızları', atk: 2, hp: 3,
    lore: 'Zirvede fenerini hiç söndürmez.',
    art: { pose: 'hold', head: ['helmet'], r: 'lantern', x: ['cape'] } },
  { id: 'l9', fam: 'lightning', rar: 'common', name: 'Kıvılcık', role: 'İmp', clan: 'Statik Sürü', atk: 2, hp: 1,
    lore: 'Tek bir kıvılcımdan doğdu.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['spikes'], x: ['tail', 'sparks'] } },
  { id: 'l10', fam: 'lightning', rar: 'common', name: 'Fırtına Acemisi', role: 'Acemi Asker', clan: 'Gök Muhafızları', atk: 1, hp: 3,
    lore: 'Kalkanı kendinden büyük.',
    art: { pose: 'hold', head: ['cap'], r: 'sword', l: 'shieldRound' } },

  /* ---------------- RÜZGAR · Fısıltı Ormanı ---------------- */
  { id: 'w1', fam: 'wind', rar: 'legendary', name: 'Sylvara', role: 'Kasırga Kraliçesi', clan: 'Yaprak Elfleri', atk: 5, hp: 5,
    lore: 'Oku rüzgârın kendisidir.',
    art: { build: 'slim', pose: 'bow', head: ['elfears', 'crown'], x: ['cape', 'leaves', 'swirl'] } },
  { id: 'w2', fam: 'wind', rar: 'epic', name: 'Elora', role: 'Kasırga Druidi', clan: 'Rüzgar Druidleri', atk: 3, hp: 5,
    lore: 'Ormanın nefesi onun asasında.',
    art: { pose: 'staff', head: ['antlers'], r: 'leafstaff', l: 'windorb', x: ['robe', 'leaves'] } },
  { id: 'w3', fam: 'wind', rar: 'epic', name: 'Yel', role: 'Rüzgar Kılıççısı', clan: 'Yaprak Elfleri', atk: 5, hp: 2,
    lore: 'İki kılıç, tek bir esinti.',
    art: { build: 'slim', pose: 'dual', head: ['elfears', 'bandana'], r: 'sword', l: 'sword', x: ['scarf'] } },
  { id: 'w4', fam: 'wind', rar: 'rare', name: 'Lirien', role: 'Elf Okçusu', clan: 'Yaprak Elfleri', atk: 4, hp: 2,
    lore: 'Hiç ıskalamaz. Hiç.',
    art: { build: 'slim', pose: 'bow', head: ['elfears', 'hood'], x: ['quiver'] } },
  { id: 'w5', fam: 'wind', rar: 'rare', name: 'Meşe Devi', role: 'Dev', clan: 'Meşe Soyu', atk: 2, hp: 4,
    lore: 'Yüz yıl uyur, bir gün savaşır.',
    art: { build: 'heavy', pose: 'idle', torso: 'bark', eyes: true, head: ['leafcrown'], r: 'log' } },
  { id: 'w6', fam: 'wind', rar: 'rare', name: 'Yaprak Şamanı', role: 'Şaman', clan: 'Rüzgar Druidleri', atk: 3, hp: 2,
    lore: 'Yaprakların fısıltısını okur.',
    art: { pose: 'staff', head: ['feathers'], r: 'totem', l: 'windorb', x: ['skirt', 'leaves'] } },
  { id: 'w7', fam: 'wind', rar: 'uncommon', name: 'Orman Gözcüsü', role: 'İzci', clan: 'Yaprak Elfleri', atk: 3, hp: 2,
    lore: 'Onu görmezsin, o seni görür.',
    art: { build: 'slim', pose: 'ready', head: ['hood', 'elfears'], r: 'dagger', x: ['scarf'] } },
  { id: 'w8', fam: 'wind', rar: 'uncommon', name: 'Rüzgar Perisi', role: 'Peri', clan: 'Esinti Perileri', atk: 2, hp: 2,
    lore: 'Kanat çırpışı fırtına başlatır.',
    art: { build: 'tiny', pose: 'float', head: ['elfears'], r: 'wand', x: ['fairywings', 'wisp', 'leaves'] } },
  { id: 'w9', fam: 'wind', rar: 'common', name: 'Fidan Çırağı', role: 'Çırak', clan: 'Rüzgar Druidleri', atk: 1, hp: 3,
    lore: 'Asası daha yeni filizlendi.',
    art: { pose: 'hold', head: ['leafcrown'], r: 'sapling' } },
  { id: 'w10', fam: 'wind', rar: 'common', name: 'Esinti İmpi', role: 'İmp', clan: 'Esinti Perileri', atk: 2, hp: 1,
    lore: 'Şapkanı uçuran şey o.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['horns'], x: ['tail', 'swirl'] } },

  /* ---------------- SU · Derin Mercan ---------------- */
  { id: 's1', fam: 'water', rar: 'legendary', name: 'Nerun', role: 'Derinlerin Kralı', clan: 'Leviathan Soyu', atk: 4, hp: 6,
    lore: 'Okyanusun dibinde bir taht, üstünde bir dev.',
    art: { build: 'titan', pose: 'hold', eyes: true, head: ['crown'], r: 'trident', l: 'waterorb', x: ['cape', 'pauldrons', 'bubbles'] } },
  { id: 's2', fam: 'water', rar: 'epic', name: 'Kaptan Marlo', role: 'Gelgit Kaptanı', clan: 'Gelgit Korsanları', atk: 5, hp: 3,
    lore: 'Dalgalar onun emriyle kabarır.',
    art: { pose: 'ready', head: ['tricorn'], r: 'cutlass', x: ['cape', 'beard'] } },
  { id: 's3', fam: 'water', rar: 'epic', name: 'Meriss', role: 'Mercan Cadısı', clan: 'Mercan Kâhinleri', atk: 3, hp: 4,
    lore: 'Şarkısı gemileri kayalıklara çeker.',
    art: { pose: 'cast', head: ['shellcrown'], r: 'staff', l: 'waterorb', x: ['robe', 'bubbles'] } },
  { id: 's4', fam: 'water', rar: 'rare', name: 'Derinlik Şövalyesi', role: 'Şövalye', clan: 'Derinlik Muhafızları', atk: 2, hp: 4,
    lore: 'Kabuk zırhı hiçbir mızrağa geçit vermez.',
    art: { pose: 'ready', head: ['shellhelm'], r: 'sword', l: 'shieldTower', x: ['pauldrons'] } },
  { id: 's5', fam: 'water', rar: 'rare', name: 'Zıpkıncı Oran', role: 'Zıpkıncı', clan: 'Gelgit Korsanları', atk: 4, hp: 2,
    lore: 'Leviathan avına çıkan tek deli.',
    art: { pose: 'thrust', head: ['bandana'], r: 'harpoon' } },
  { id: 's6', fam: 'water', rar: 'rare', name: 'Dalga Şamanı', role: 'Şaman', clan: 'Mercan Kâhinleri', atk: 2, hp: 3,
    lore: 'Gelgiti çağırır, gelgit gelir.',
    art: { pose: 'staff', head: ['feathers'], r: 'totem', l: 'waterorb', x: ['skirt', 'bubbles'] } },
  { id: 's7', fam: 'water', rar: 'uncommon', name: 'Korsan Tayfası', role: 'Tayfa', clan: 'Gelgit Korsanları', atk: 3, hp: 2,
    lore: 'Altın için her şeyi yapar.',
    art: { pose: 'hold', head: ['bandana'], r: 'cutlass', x: ['eyepatch'] } },
  { id: 's8', fam: 'water', rar: 'uncommon', name: 'Köpük İmpi', role: 'İmp', clan: 'Leviathan Soyu', atk: 2, hp: 2,
    lore: 'Dalgaların köpüğünden kıkırdar.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['fins'], x: ['tail', 'bubbles'] } },
  { id: 's9', fam: 'water', rar: 'common', name: 'Ağ Atıcı', role: 'Balıkçı', clan: 'Gelgit Korsanları', atk: 1, hp: 3,
    lore: 'Ağına bazen balık, bazen bela takılır.',
    art: { pose: 'hold', head: ['cap'], l: 'net', r: 'spear' } },
  { id: 's10', fam: 'water', rar: 'common', name: 'Kabuk Muhafızı', role: 'Muhafız', clan: 'Derinlik Muhafızları', atk: 1, hp: 2,
    lore: 'Kabuğuna çekilmeyi iyi bilir.',
    art: { pose: 'hold', head: ['shellhelm'], r: 'spear', l: 'shieldRound' } },

  /* ---------------- TOPRAK · Taş Yürek ---------------- */
  { id: 'e1', fam: 'earth', rar: 'legendary', name: 'Gorath', role: 'Dağ Titanı', clan: 'Dağ Devleri', atk: 3, hp: 7,
    lore: 'Sırtında bir dağ taşır; dağ da onu.',
    art: { build: 'titan', pose: 'idle', torso: 'rock', eyes: true, head: ['crystalcrown'], x: ['pauldrons', 'rocks'] } },
  { id: 'e2', fam: 'earth', rar: 'epic', name: 'Granit Golem', role: 'Golem', clan: 'Golem Ustaları', atk: 2, hp: 6,
    lore: 'Tek bir emir için yüz yıl bekler.',
    art: { build: 'heavy', pose: 'idle', torso: 'rock', eyes: true, x: ['rocks'] } },
  { id: 'e3', fam: 'earth', rar: 'epic', name: 'Demirsakal', role: 'Cüce Savaş Ustası', clan: 'Granit Cüceleri', atk: 4, hp: 3,
    lore: 'Çekici iner, kayalar yarılır.',
    art: { pose: 'twohand', head: ['hornhelm', 'beard'], r: 'hammer', x: ['pauldrons'] } },
  { id: 'e4', fam: 'earth', rar: 'rare', name: 'Toprak Şamanı', role: 'Şaman', clan: 'Golem Ustaları', atk: 2, hp: 4,
    lore: 'Taşa can veren eller.',
    art: { pose: 'staff', head: ['feathers'], r: 'totem', l: 'earthorb', x: ['skirt', 'rocks'] } },
  { id: 'e5', fam: 'earth', rar: 'rare', name: 'Kaya Devi', role: 'Dev', clan: 'Dağ Devleri', atk: 3, hp: 3,
    lore: 'Bir kaya fırlatır, bir köy susar.',
    art: { build: 'heavy', pose: 'twohand', eyes: true, r: 'stoneclub' } },
  { id: 'e6', fam: 'earth', rar: 'rare', name: 'Kristal Büyücü', role: 'Büyücü', clan: 'Kristal Mağaraları', atk: 3, hp: 2,
    lore: 'Mağaranın ışığı onun asasından gelir.',
    art: { pose: 'cast', head: ['wizard'], r: 'crystalstaff', l: 'earthorb', x: ['robe'] } },
  { id: 'e7', fam: 'earth', rar: 'uncommon', name: 'Madenci Cüce', role: 'Madenci', clan: 'Granit Cüceleri', atk: 2, hp: 3,
    lore: 'Kazdığı her tünel bir hazine.',
    art: { pose: 'twohand', head: ['minehelm', 'beard'], r: 'pickaxe' } },
  { id: 'e8', fam: 'earth', rar: 'uncommon', name: 'Çakıl İmpi', role: 'İmp', clan: 'Kristal Mağaraları', atk: 1, hp: 3,
    lore: 'Taş kadar inatçı.',
    art: { build: 'tiny', pose: 'crouch', eyes: true, head: ['horns'], x: ['rocks', 'tail'] } },
  { id: 'e9', fam: 'earth', rar: 'common', name: 'Taş Kalkanlı', role: 'Muhafız', clan: 'Granit Cüceleri', atk: 1, hp: 3,
    lore: 'Önce kalkan, sonra soru.',
    art: { pose: 'hold', head: ['helmet', 'beard'], r: 'axe', l: 'shieldTower' } },
  { id: 'e10', fam: 'earth', rar: 'common', name: 'Çamur Çırağı', role: 'Çırak', clan: 'Golem Ustaları', atk: 1, hp: 2,
    lore: 'İlk golemi hâlâ ayakta durmuyor.',
    art: { pose: 'hold', head: ['cap'], r: 'shovel' } },
];

const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
const cardPower = c => c.atk + c.hp;
const trUpper = s => s.toLocaleUpperCase('tr-TR');

/* Paket çekimi: önce rarity zarı, sonra o rarity'den rastgele kart */
function rollRarity(rng = Math.random) {
  const r = rng() * 100;
  let acc = 0;
  for (const id of ['legendary', 'epic', 'rare', 'uncommon', 'common']) {
    acc += RARITIES[id].chance;
    if (r < acc) return id;
  }
  return 'common';
}
function rollCard(rng = Math.random) {
  const rar = rollRarity(rng);
  const pool = CARDS.filter(c => c.rar === rar);
  return pool[Math.floor(rng() * pool.length)];
}
function openPack() {
  const out = [];
  for (let i = 0; i < PACK_SIZE; i++) out.push(rollCard().id);
  return out;
}
