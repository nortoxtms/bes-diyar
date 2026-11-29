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
    // iki müzik kanalı
    for (const name of ['pick', 'fight']) {
      const g = ctx.createGain(); g.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.8;
      g.connect(lp); lp.connect(musicBus);
      tracks[name] = { name, out: g, lp, on: false, next: 0, step: 0, bar: 0 };
    }
    tracks.pick.bpm = 124; tracks.fight.bpm = 150;
    document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    return true;
  }
  function unlock() { if (init() && ctx.state === 'suspended') ctx.resume(); }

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
        (tr.name === 'pick' ? playPick : playFight)(tr, tr.step, tr.next);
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
    /* yeni tur: seçim müziği alttan başlar */
    pickStart() {
      if (!init()) return;
      intensity = 0;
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
    hit(dmg = 2) {
      if (!init()) return;
      const t = ctx.currentTime, k = Math.min(1, 0.5 + dmg * 0.1);
      tone(t, 140, 0.25, sfxBus, { vol: 0.9 * k, f2: 45 });
      noise(t, 0.12, sfxBus, { type: 'lowpass', f: 3500, vol: 0.6 * k });
      tone(t, 90, 0.12, sfxBus, { type: 'sawtooth', vol: 0.2 * k, dist: true, lp: 900 });
    },
    ko() { if (!init()) return; const t = ctx.currentTime; tone(t, 300, 0.7, sfxBus, { type: 'sawtooth', vol: 0.2, f2: 60, lp: 1500 }); noise(t, 0.6, sfxBus, { type: 'lowpass', f: 1800, f2: 200, vol: 0.4 }); tone(t, 55, 0.6, sfxBus, { vol: 0.8, f2: 30 }); },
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
