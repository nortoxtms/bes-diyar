/* ============================================================
   BEŞ DİYAR — Ses motoru (tamamen Web Audio ile sentez, dosya yok)
   - SEÇİM müziği (124 BPM, La minör): süre ilerledikçe katman eklenir,
     filtre açılır, 10 sn'de riser + trampet rulosu, 5 sn'de zirve.
   - DÖVÜŞ müziği (150 BPM, Mi frijyen): distorsiyonlu bas + kırık davul.
   - Geçiş: seçim müziği filtreyle aşağı süzülüp söner, darbe + düşüş
     efektiyle dövüş müziği yükselir.
   - Efektler: tık, seçim, kilit, kart çevirme, savrulma, vuruş, KO,
     altın, saat tıkırtısı, paket sesleri, zafer/yenilgi.
   ============================================================ */

const Sound = (() => {
  const KEY = 'besdiyar.sound';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '0'; } catch (_) {}

  let ctx = null, master, comp, musicBus, sfxBus, noiseBuf, distCurve;
  const tracks = {};
  let schedTimer = null;
  let intensity = 0;

  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    distCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; distCurve[i] = Math.tanh(x * 4); }
    // üç müzik kanalı: menü, seçim, dövüş
    for (const name of ['menu', 'pick', 'fight']) {
      const g = ctx.createGain(); g.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = name === 'menu' ? 5200 : 18000; lp.Q.value = 0.8;
      g.connect(lp); lp.connect(musicBus);
      tracks[name] = { name, out: g, lp, on: false, next: 0, step: 0, bar: 0 };
    }
    tracks.menu.bpm = 98; tracks.pick.bpm = 124; tracks.fight.bpm = 150;
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    return true;
  }
  function unlock() {
    if (!init()) return;
    const p = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    p.then(() => { if (api.onReady) api.onReady(); }).catch(() => {});
  }

  /* ---------- enstrümanlar ---------- */
  function env(g, t, a, peak, dec, sus = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec);
  }
  function noise(t, dur, dest, { type = 'highpass', f = 1000, q = 0.7, vol = 0.5, a = 0.002, f2 = null } = {}) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain(); env(g, t, a, vol, dur);
    s.connect(flt); flt.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05);
  }
  function tone(t, freq, dur, dest, { type = 'sine', vol = 0.4, a = 0.003, f2 = null, lp = null, dist = false, detune = 0 } = {}) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    let node = o;
    if (dist) { const ws = ctx.createWaveShaper(); ws.curve = distCurve; node.connect(ws); node = ws; }
    if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp, t); f.Q.value = 2; node.connect(f); node = f; }
    const g = ctx.createGain(); env(g, t, a, vol, dur);
    node.connect(g); g.connect(dest);
    o.start(t); o.stop(t + a + dur + 0.05);
  }
  const kick = (t, d, v = 0.9) => { tone(t, 160, 0.32, d, { vol: v, f2: 42 }); tone(t, 1200, 0.015, d, { type: 'square', vol: v * 0.15 }); };
  const snare = (t, d, v = 0.5) => { noise(t, 0.17, d, { f: 1400, vol: v }); tone(t, 200, 0.08, d, { type: 'triangle', vol: v * 0.5, f2: 140 }); };
  const clap = (t, d, v = 0.45) => { for (let i = 0; i < 3; i++) noise(t + i * 0.011, i === 2 ? 0.16 : 0.02, d, { type: 'bandpass', f: 1600, q: 1.2, vol: v }); };
  const hat = (t, d, v = 0.18, open = false) => noise(t, open ? 0.22 : 0.045, d, { f: 7500, vol: v });
  const pluck = (t, freq, d, v, cutoff, dur = 0.18) => tone(t, freq, dur, d, { type: 'sawtooth', vol: v, lp: cutoff });
  function pad(t, notes, dur, d, v) {
    for (const n of notes) for (const det of [-9, 9]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = det;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.25); g.gain.setValueAtTime(v, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /* ---------- MENÜ müziği: tatlı, nostaljik, swing'li (98 BPM, Do majör) ----------
     Akorlar: Fmaj7 → Em7 → Am7 → G6 (klasik nostaljik iniş)
     16 ölçülük döngü: 0-3 giriş (davul+akor+bas), 4-11 melodi, 12-15 melodi + parıltı arpej */
  const MENU_PROG = [
    { root: 41, chord: [65, 69, 72, 76] }, // Fmaj7
    { root: 40, chord: [64, 67, 71, 74] }, // Em7
    { root: 45, chord: [64, 67, 69, 72] }, // Am7
    { root: 43, chord: [62, 64, 67, 71] }, // G6
  ];
  const MENU_MEL = [
    { 0: 81, 3: 84, 6: 81, 8: 79, 10: 81, 12: 77 },
    { 0: 79, 3: 76, 6: 79, 8: 83, 10: 81, 12: 79 },
    { 0: 76, 3: 81, 6: 84, 8: 83, 10: 81, 12: 76 },
    { 0: 74, 3: 79, 6: 83, 8: 86, 10: 83, 14: 79 },
  ];
  function keys(t, notes, dur, d, v) { // Rhodes benzeri: sinüs + üçgen, yumuşak atak
    for (const n of notes) {
      tone(t, N(n), dur, d, { type: 'sine', vol: v, a: 0.012 });
      tone(t, N(n) * 2, dur * 0.6, d, { type: 'triangle', vol: v * 0.25, a: 0.01 });
    }
  }
  function playMenu(tr, s, t) {
    const d = tr.out, spb = 60 / tr.bpm / 4;
    const bar = tr.bar % 16, ch = MENU_PROG[tr.bar % 4];
    const sw = s % 4 === 2 ? spb * 0.22 : 0; // swing
    // davul: yumuşak boom-bap
    if (s === 0 || s === 8 || (s === 11 && bar % 2 === 1)) kick(t, d, 0.55);
    if (s === 4 || s === 12) { noise(t, 0.09, d, { type: 'bandpass', f: 2200, q: 1.4, vol: 0.22 }); tone(t, 330, 0.05, d, { type: 'triangle', vol: 0.08 }); }
    if (s % 2 === 0) noise(t + sw, 0.035, d, { f: 8000, vol: s % 4 === 0 ? 0.06 : 0.09 });
    // akorlar: ölçü başı uzun + zıplayan arka vuruşlar
    if (s === 0) keys(t, ch.chord, spb * 7, d, 0.045);
    if (s === 6 || s === 10 || s === 14) keys(t + sw, ch.chord.slice(1), spb * 1.2, d, 0.03);
    // bas
    if (s === 0) tone(t, N(ch.root), spb * 5, d, { type: 'triangle', vol: 0.34, a: 0.01 });
    if (s === 7) tone(t, N(ch.root + 12), spb * 1.5, d, { type: 'triangle', vol: 0.22 });
    if (s === 10) tone(t + sw, N(ch.root + 7), spb * 2.5, d, { type: 'triangle', vol: 0.26 });
    // melodi (kanca)
    if (bar >= 4) {
      const m = MENU_MEL[tr.bar % 4][s];
      if (m) {
        tone(t, N(m), spb * 2.2, d, { type: 'square', vol: 0.032, lp: 2600, a: 0.008 });
        tone(t, N(m - 12), spb * 2.2, d, { type: 'triangle', vol: 0.05, a: 0.008 });
        if (bar >= 12) tone(t + spb * 3, N(m), spb * 1.5, d, { type: 'triangle', vol: 0.018 }); // yankı
      }
    }
    // parıltı arpej
    if (bar >= 12 && s % 2 === 1) tone(t, N(ch.chord[(s >> 1) % 4] + 24), spb * 0.9, d, { type: 'sine', vol: 0.022 });
    // plak cızırtısı
    if (Math.random() < 0.35) noise(t + Math.random() * spb, 0.004, d, { f: 3000, vol: 0.05 + Math.random() * 0.05 });
  }

  /* ---------- SEÇİM müziği ---------- */
  const PICK_PROG = [
    { root: 45, chord: [57, 60, 64] }, // Am
    { root: 41, chord: [53, 57, 60] }, // F
    { root: 48, chord: [60, 64, 67] }, // C
    { root: 43, chord: [55, 59, 62] }, // G
  ];
  function playPick(tr, s, t) {
    const d = tr.out, I = intensity, spb = 60 / tr.bpm / 4;
    const ch = PICK_PROG[tr.bar % 4];
    if (s % 4 === 0) kick(t, d, 0.85);
    if (I > 0.9 && s === 14) kick(t, d, 0.6);
    if (s % 4 === 2) tone(t, N(ch.root), spb * 1.6, d, { type: 'sawtooth', vol: 0.32, lp: 300 + I * 500 });
    if (s === 0) pad(t, ch.chord, spb * 16, d, 0.035 + I * 0.02);
    // hi-hat yoğunluğu süreyle artar
    if (I > 0.15 && s % 4 === 2) hat(t, d, 0.16);
    if (I > 0.5 && s % 2 === 0 && s % 4 !== 2) hat(t, d, 0.1);
    if (I > 0.83 && s % 2 === 1) hat(t, d, 0.08);
    if (I > 0.5 && s % 4 === 2) hat(t, d, 0.07, true);
    if (I > 0.5 && (s === 4 || s === 12)) clap(t, d, 0.42);
    // arpej
    if (I > 0.3) {
      const notes = [...ch.chord, ch.chord[0] + 12];
      pluck(t, N(notes[s % 4] + 12), d, 0.05 + I * 0.07, 700 + I * 4200, 0.14);
    }
    // 10 sn: trampet yükselişi + riser
    if (I > 0.83) {
      const every = I > 0.97 ? 1 : I > 0.92 ? 2 : 4;
      if (s % every === 0) snare(t, d, 0.18 + (I - 0.83) * 1.6);
      if (s === 0) noise(t, spb * 16, d, { type: 'bandpass', f: 500, f2: 9000, q: 2, vol: 0.12 + (I - 0.83), a: spb * 14 });
    }
    // 5 sn: akor vuruşları
    if (I > 0.92 && (s === 0 || s === 3 || s === 6 || s === 10)) for (const n of ch.chord) tone(t, N(n + 12), 0.16, d, { type: 'square', vol: 0.05, lp: 3000 });
  }

  /* ---------- DÖVÜŞ müziği ---------- */
  const FIGHT_BASS = { 0: 40, 3: 40, 6: 43, 8: 40, 10: 41, 11: 40, 14: 38 }; // E F G D
  function playFight(tr, s, t) {
    const d = tr.out, spb = 60 / tr.bpm / 4;
    if (s === 0 || s === 6 || s === 10) kick(t, d, 1);
    if (s === 4 || s === 12) snare(t, d, 0.6);
    if (s === 15 && tr.bar % 2 === 1) snare(t, d, 0.35);
    hat(t, d, s % 2 ? 0.07 : 0.13);
    if (FIGHT_BASS[s] != null) tone(t, N(FIGHT_BASS[s]), spb * 1.7, d, { type: 'sawtooth', vol: 0.3, dist: true, lp: 1400 });
    if (s === 0 && tr.bar % 2 === 0) { for (const n of [52, 59, 64]) tone(t, N(n), 0.5, d, { type: 'sawtooth', vol: 0.06, dist: true, lp: 2600 }); noise(t, 0.9, d, { f: 5000, vol: 0.12 }); }
    if (s === 8 && tr.bar % 4 === 3) noise(t, spb * 8, d, { type: 'bandpass', f: 800, f2: 6000, q: 3, vol: 0.12, a: spb * 7 });
  }

  /* ---------- sıralayıcı ---------- */
  function tick() {
    const ahead = ctx.currentTime + 0.12;
    for (const tr of Object.values(tracks)) {
      if (!tr.on) continue;
      const spb = 60 / tr.bpm / 4;
      while (tr.next < ahead) {
        ({ menu: playMenu, pick: playPick, fight: playFight })[tr.name](tr, tr.step, tr.next);
        tr.next += spb;
        tr.step = (tr.step + 1) % 16;
        if (tr.step === 0) tr.bar++;
      }
    }
  }
  function ensureSched() { if (!schedTimer) schedTimer = setInterval(() => { if (ctx && ctx.state === 'running') tick(); }, 25); }
  function startTrack(name, fadeIn = 1.0, delay = 0) {
    const tr = tracks[name], t = ctx.currentTime + delay;
    if (!tr.on) { tr.on = true; tr.next = t + 0.02; tr.step = 0; tr.bar = 0; }
    clearTimeout(tr.offTimer);
    tr.out.gain.cancelScheduledValues(ctx.currentTime);
    tr.out.gain.setValueAtTime(Math.max(tr.out.gain.value, 0.0001), t);
    tr.out.gain.linearRampToValueAtTime(1, t + fadeIn);
    tr.lp.frequency.cancelScheduledValues(ctx.currentTime);
    if (name === 'fight') tr.lp.frequency.setTargetAtTime(18000, t, 0.1);
    ensureSched();
  }
  function stopTrack(name, fade = 0.8, sweep = false) {
    const tr = tracks[name];
    if (!tr.on) return;
    const t = ctx.currentTime;
    tr.out.gain.cancelScheduledValues(t);
    tr.out.gain.setValueAtTime(tr.out.gain.value, t);
    tr.out.gain.linearRampToValueAtTime(0.0001, t + fade);
    if (sweep) { tr.lp.frequency.cancelScheduledValues(t); tr.lp.frequency.setValueAtTime(tr.lp.frequency.value, t); tr.lp.frequency.exponentialRampToValueAtTime(220, t + fade * 0.9); }
    clearTimeout(tr.offTimer);
    tr.offTimer = setTimeout(() => { tr.on = false; }, (fade + 0.2) * 1000);
  }

  const api = {
    get muted() { return muted; },
    unlock,
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '0' : '1'); } catch (_) {}
      if (init()) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05); }
      return muted;
    },
    /* menü / oyuna giriş müziği (zaten çalıyorsa dokunmaz) */
    menuStart() {
      if (!ctx || ctx.state !== 'running') return;
      stopTrack('pick', 0.8, true); stopTrack('fight', 0.8);
      if (tracks.menu.on && tracks.menu.offTimer === null) return;
      startTrack('menu', 2.0, 0.3);
      tracks.menu.offTimer = null;
    },
    menuStop(fade = 0.9) { if (ctx) stopTrack('menu', fade, true); },
    /* yeni tur: seçim müziği alttan başlar */
    pickStart() {
      if (!init()) return;
      intensity = 0;
      stopTrack('menu', 1.0, true);
      stopTrack('fight', 1.0);
      tracks.pick.lp.frequency.cancelScheduledValues(ctx.currentTime);
      tracks.pick.lp.frequency.setTargetAtTime(650, ctx.currentTime, 0.2);
      startTrack('pick', 1.4, 0.15);
    },
    /* 0..1: sürenin ne kadarı geçti → hype */
    setIntensity(x) {
      if (!ctx) return;
      intensity = Math.max(0, Math.min(1, x));
      if (tracks.pick.on) tracks.pick.lp.frequency.setTargetAtTime(650 + 17000 * Math.pow(intensity, 1.7), ctx.currentTime, 0.4);
    },
    /* tur bitti: süzülerek in, darbe, dövüş müziği */
    toFight() {
      if (!init()) return;
      const t = ctx.currentTime;
      stopTrack('pick', 1.1, true);
      noise(t, 0.9, musicBus, { type: 'bandpass', f: 6000, f2: 300, q: 2, vol: 0.25 });
      tone(t + 0.55, 70, 0.9, musicBus, { vol: 0.7, f2: 30 });
      noise(t + 0.55, 0.6, musicBus, { type: 'lowpass', f: 900, vol: 0.35 });
      startTrack('fight', 0.5, 0.55);
    },
    stopMusic(fade = 0.8) { if (!ctx) return; stopTrack('pick', fade, true); stopTrack('fight', fade); },

    /* ---------- efektler ---------- */
    click() { if (!init()) return; tone(ctx.currentTime, 900, 0.04, sfxBus, { type: 'triangle', vol: 0.12, f2: 600 }); },
    select() { if (!init()) return; const t = ctx.currentTime; tone(t, 660, 0.07, sfxBus, { type: 'triangle', vol: 0.2 }); tone(t + 0.05, 990, 0.09, sfxBus, { type: 'triangle', vol: 0.16 }); },
    lock() { if (!init()) return; const t = ctx.currentTime; tone(t, 220, 0.18, sfxBus, { type: 'square', vol: 0.12, lp: 1200, f2: 110 }); noise(t, 0.08, sfxBus, { type: 'lowpass', f: 1500, vol: 0.3 }); },
    oppLocked() { if (!init()) return; tone(ctx.currentTime, 520, 0.08, sfxBus, { type: 'triangle', vol: 0.12 }); },
    flip() { if (!init()) return; noise(ctx.currentTime, 0.18, sfxBus, { type: 'bandpass', f: 1200, f2: 5000, q: 1.5, vol: 0.3 }); },
    whoosh() { if (!init()) return; noise(ctx.currentTime, 0.2, sfxBus, { type: 'bandpass', f: 500, f2: 3500, q: 2.5, vol: 0.45, a: 0.06 }); },
    /* VURUŞ: saldıranın ailesine göre imza ses + ortak "mürekkep darbesi" gövdesi.
       Hasar büyüdükçe daha dolgun ve sert. */
    hit(dmg = 2, fam = 'fire') {
      if (!init()) return;
      const t = ctx.currentTime, k = Math.min(1, 0.45 + dmg * 0.11), o = sfxBus;
      // ortak gövde: kısa basınç dalgası + kâğıt "şlap"ı
      tone(t, 120 + dmg * 6, 0.18, o, { vol: 0.75 * k, f2: 42 });
      noise(t, 0.05, o, { type: 'bandpass', f: 1800, q: 0.9, vol: 0.45 * k });
      if (fam === 'fire') {
        // alev patlaması: aşağı inen gürültü + çatırtılar
        noise(t, 0.35, o, { type: 'lowpass', f: 4200, f2: 500, vol: 0.5 * k, a: 0.01 });
        for (let i = 0; i < 7; i++) noise(t + 0.03 + Math.random() * 0.3, 0.006, o, { f: 2500 + Math.random() * 4000, vol: 0.35 * k });
        tone(t, 220, 0.22, o, { type: 'sawtooth', vol: 0.12 * k, f2: 70, dist: true, lp: 1600 });
      } else if (fam === 'lightning') {
        // zap: kare dalga basamaklı iniş + cızırtılı elektrik
        for (let i = 0; i < 6; i++) tone(t + i * 0.018, 1800 / (i + 1) + Math.random() * 120, 0.03, o, { type: 'square', vol: 0.12 * k, lp: 6000 });
        tone(t, 2400, 0.16, o, { type: 'sawtooth', vol: 0.09 * k, f2: 120, dist: true });
        noise(t, 0.12, o, { type: 'highpass', f: 5000, vol: 0.35 * k });
      } else if (fam === 'wind') {
        // havayı yaran kesik + ıslık
        noise(t - 0.02, 0.16, o, { type: 'bandpass', f: 900, f2: 7000, q: 4, vol: 0.55 * k, a: 0.03 });
        tone(t, 1400, 0.22, o, { type: 'sine', vol: 0.07 * k, f2: 2600 });
        noise(t + 0.05, 0.09, o, { type: 'highpass', f: 6000, vol: 0.25 * k });
      } else if (fam === 'water') {
        // şapırtı + baloncuk "plop"ları
        noise(t, 0.22, o, { type: 'lowpass', f: 2600, f2: 400, vol: 0.55 * k });
        for (let i = 0; i < 4; i++) tone(t + 0.04 + i * 0.045, 300 + Math.random() * 300, 0.06, o, { type: 'sine', vol: 0.16 * k, f2: 900 + Math.random() * 500 });
      } else {
        // toprak: ağır gümleme + çakıl çıtırtısı
        tone(t, 70, 0.35, o, { vol: 0.9 * k, f2: 32 });
        for (let i = 0; i < 6; i++) noise(t + 0.02 + Math.random() * 0.2, 0.025, o, { type: 'bandpass', f: 700 + Math.random() * 2200, q: 3, vol: 0.4 * k });
      }
    },
    /* ÖLÜM: düşen kartın ailesine göre "son nefes" + mürekkep karalama sonu */
    ko(fam = 'fire') {
      if (!init()) return;
      const t = ctx.currentTime, o = sfxBus;
      if (fam === 'fire') {
        // sönüş: fısss + son kıvılcımlar
        noise(t, 0.9, o, { type: 'bandpass', f: 5000, f2: 600, q: 1.2, vol: 0.35, a: 0.02 });
        for (let i = 0; i < 5; i++) noise(t + 0.1 + i * 0.12, 0.008, o, { f: 3000, vol: 0.3 - i * 0.05 });
        tone(t, 180, 0.7, o, { type: 'triangle', vol: 0.12, f2: 50 });
      } else if (fam === 'lightning') {
        // kısa devre: kekeleyen zap'ler, giderek seyreliyor
        [0, 0.07, 0.12, 0.22, 0.29, 0.45].forEach((d, i) => tone(t + d, 900 - i * 120, 0.04, o, { type: 'square', vol: 0.14 - i * 0.015, lp: 5000, dist: true }));
        tone(t + 0.5, 60, 0.4, o, { type: 'sawtooth', vol: 0.12, f2: 30, lp: 400 });
      } else if (fam === 'wind') {
        // dağılıp gitme: yükselen, incelen hava
        noise(t, 1.0, o, { type: 'bandpass', f: 400, f2: 9000, q: 6, vol: 0.3, a: 0.2 });
        tone(t, 700, 0.9, o, { type: 'sine', vol: 0.06, f2: 2200 });
      } else if (fam === 'water') {
        // batış: lık lık lık
        [0, 0.12, 0.22, 0.34, 0.5].forEach((d, i) => tone(t + d, 500 - i * 60, 0.09, o, { type: 'sine', vol: 0.16, f2: 180 }));
        noise(t, 0.5, o, { type: 'lowpass', f: 1200, f2: 200, vol: 0.3 });
      } else {
        // ufalanma: taşlar dökülüyor
        for (let i = 0; i < 12; i++) noise(t + i * 0.05 + Math.random() * 0.04, 0.03, o, { type: 'bandpass', f: 400 + Math.random() * 1800, q: 4, vol: 0.4 - i * 0.025 });
        tone(t, 55, 0.7, o, { vol: 0.7, f2: 28 });
      }
      // ortak son: kâğıda karalanan mürekkep çizgisi (iki hızlı sürtünme) + yere düşüş
      noise(t + 0.55, 0.09, o, { type: 'bandpass', f: 2600, f2: 1400, q: 2, vol: 0.28 });
      noise(t + 0.66, 0.08, o, { type: 'bandpass', f: 1500, f2: 2800, q: 2, vol: 0.24 });
      tone(t + 0.6, 90, 0.3, o, { vol: 0.45, f2: 40 });
    },
    coinFlip() { if (!init()) return; const t = ctx.currentTime; tone(t, 2400, 0.05, sfxBus, { type: 'square', vol: 0.08, lp: 7000 }); for (let i = 0; i < 9; i++) tone(t + 0.12 + i * 0.16, 1800 + (i % 2) * 400, 0.03, sfxBus, { type: 'triangle', vol: 0.05 }); },
    coinLand(good) { if (!init()) return; const t = ctx.currentTime; tone(t, 1500, 0.08, sfxBus, { type: 'square', vol: 0.07, lp: 5000 }); (good ? [72, 76, 79] : [67, 64, 60]).forEach((n, i) => tone(t + 0.1 + i * 0.09, N(n), 0.22, sfxBus, { type: 'triangle', vol: 0.15 })); if (good) tone(t + 0.4, N(84), 0.15, sfxBus, { type: 'sine', vol: 0.1, f2: N(91) }); },
    coin() { if (!init()) return; const t = ctx.currentTime; tone(t, N(88), 0.12, sfxBus, { type: 'square', vol: 0.08, lp: 5000 }); tone(t + 0.08, N(93), 0.3, sfxBus, { type: 'square', vol: 0.08, lp: 5000 }); },
    roundWin() { if (!init()) return; const t = ctx.currentTime; [72, 76, 79, 84].forEach((n, i) => tone(t + i * 0.08, N(n), 0.25, sfxBus, { type: 'triangle', vol: 0.18 })); },
    roundLose() { if (!init()) return; const t = ctx.currentTime; [64, 60, 57].forEach((n, i) => tone(t + i * 0.12, N(n), 0.3, sfxBus, { type: 'sawtooth', vol: 0.1, lp: 1400 })); },
    heart() { if (!init()) return; const t = ctx.currentTime; noise(t, 0.15, sfxBus, { type: 'highpass', f: 2500, vol: 0.3 }); tone(t, 180, 0.2, sfxBus, { type: 'square', vol: 0.08, f2: 90, lp: 800 }); },
    tickSec(urgent) { if (!init()) return; const t = ctx.currentTime; tone(t, urgent ? 1760 : 1200, 0.05, sfxBus, { type: urgent ? 'square' : 'triangle', vol: urgent ? 0.12 : 0.14, lp: 6000 }); },
    victory() { if (!init()) return; const t = ctx.currentTime; [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((c, i) => c.forEach(n => tone(t + i * 0.18, N(n), i === 3 ? 1.2 : 0.2, sfxBus, { type: 'sawtooth', vol: 0.07, lp: 4000 }))); kick(t + 0.54, sfxBus, 0.8); noise(t + 0.54, 1.2, sfxBus, { f: 6000, vol: 0.15 }); },
    defeat() { if (!init()) return; const t = ctx.currentTime; [[64, 67, 71], [62, 65, 69], [57, 60, 64]].forEach((c, i) => c.forEach(n => tone(t + i * 0.35, N(n), i === 2 ? 1.4 : 0.4, sfxBus, { type: 'triangle', vol: 0.09 }))); tone(t + 0.7, 50, 1.2, sfxBus, { vol: 0.6, f2: 28 }); },
    packShake() { if (!init()) return; const t = ctx.currentTime; for (let i = 0; i < 6; i++) noise(t + i * 0.1, 0.07, sfxBus, { type: 'bandpass', f: 900 + i * 200, q: 1, vol: 0.25 }); noise(t, 0.65, sfxBus, { type: 'bandpass', f: 300, f2: 4000, q: 2, vol: 0.2, a: 0.5 }); },
    packBurst() { if (!init()) return; const t = ctx.currentTime; noise(t, 0.5, sfxBus, { type: 'highpass', f: 800, vol: 0.5 }); tone(t, 90, 0.5, sfxBus, { vol: 0.7, f2: 40 }); },
    reveal(rar) {
      if (!init()) return;
      const t = ctx.currentTime;
      this.flip();
      const sets = { common: [[72]], uncommon: [[72, 76]], rare: [[72, 76, 79]], epic: [[69, 72, 76], [74, 77, 81]], legendary: [[72, 76, 79], [77, 81, 84], [79, 83, 86, 91]] };
      (sets[rar] || sets.common).forEach((c, i) => c.forEach(n => tone(t + 0.1 + i * 0.16, N(n), rar === 'legendary' ? 0.9 : 0.35, sfxBus, { type: 'triangle', vol: 0.09 })));
      if (rar === 'legendary' || rar === 'epic') { noise(t + 0.1, 1.4, sfxBus, { f: 6000, vol: 0.12 }); tone(t + 0.1, 55, 0.8, sfxBus, { vol: 0.5, f2: 35 }); }
    },
  };
  return api;
})();

/* ilk dokunuşta ses bağlamını aç (tarayıcı kuralı) */
document.addEventListener('pointerdown', () => Sound.unlock(), { capture: true });
