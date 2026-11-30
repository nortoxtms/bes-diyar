/* ============================================================
   BEŞ DİYAR — Arkadaşla oyna (P2P, PeerJS / WebRTC)
   Host bir oda kodu alır, QR'da "...#join=KOD" linki gösterir.
   Arkadaş QR'ı telefon kamerasıyla okutur → link açılır → bağlanır.
   Oyun mantığı host'ta çalışır, misafire sadece mesaj gider.
   ============================================================ */

const NET_PREFIX = 'besdiyar-v1-';
const NET_PROTO = 1;
const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function genCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)];
  return s;
}
function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }

function netErrText(e) {
  switch (e && e.type) {
    case 'peer-unavailable': return t('netNoRoom');
    case 'network': case 'server-error': case 'socket-error': case 'socket-closed': return t('netServer');
    case 'browser-incompatible': return t('netBrowser');
    default: return t('netError') + (e && e.type ? ` (${e.type})` : '');
  }
}

const Net = {
  peer: null,
  conn: null,
  role: null,
  session: 0,        // her host/join çağrısında artar; eski peer'ların geç gelen olayları yok sayılır
  available() { return typeof Peer !== 'undefined'; },
  /* PeerJS async yükleniyor; link ile açılışta hazır olmayabilir → 10 sn'ye kadar bekle */
  ready() {
    return new Promise(res => {
      if (this.available()) return res(true);
      const t0 = Date.now();
      const iv = setInterval(() => { if (this.available() || Date.now() - t0 > 10000) { clearInterval(iv); res(this.available()); } }, 100);
    });
  },

  /* ODA KUR: telefon uyursa / arka plana düşerse sunucu bağlantısı kopar.
     Kopunca AYNI KODLA yeniden açılır, böylece QR geçerli kalır. */
  async host(h) {
    this.close();
    this.role = 'host';
    const sid = ++this.session;
    const live = () => sid === this.session;
    if (!(await this.ready())) { h.onError(t('netNoLib')); return; }
    if (!live()) return;
    let code = null, announced = false, tries = 0;
    const status = s => { if (live() && h.onStatus) h.onStatus(s); };
    const inMatch = () => !!(this.conn && this.conn.open);

    const create = (fresh) => {
      if (!live()) return;
      if (fresh || !code) code = genCode();
      const p = new Peer(NET_PREFIX + code, { debug: 1 });
      this.peer = p;
      p.on('open', () => {
        if (!live() || this.peer !== p) return;
        tries = 0;
        if (!announced) { announced = true; h.onCode(code); } else status('ok');
      });
      p.on('connection', (conn) => {
        if (!live()) return;
        if (inMatch()) {
          conn.on('open', () => { conn.send({ t: 'reject', code: 'full' }); setTimeout(() => conn.close(), 400); });
          return;
        }
        this.conn = conn;
        conn.on('open', () => { if (live()) h.onConn(conn); });
      });
      p.on('error', (e) => {
        if (!live() || this.peer !== p) return;
        if (e.type === 'unavailable-id') {
          try { p.destroy(); } catch (_) {}
          if (!announced) { create(true); return; }                 // kod çakıştı → yeni kod
          if (tries++ < 12) { status('reconnecting'); setTimeout(() => create(false), 2500); return; } // eski oturum sunucudan düşene kadar bekle
          h.onError(t('netServer')); return;
        }
        if (['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(e.type)) { status('reconnecting'); revive(); return; }
        h.onError(netErrText(e));
      });
      p.on('disconnected', () => { if (!live() || this.peer !== p) return; status('reconnecting'); revive(); });
    };

    const revive = () => {
      if (!live()) return;
      clearTimeout(this._revA); clearTimeout(this._revB);
      this._revA = setTimeout(() => {
        if (!live()) return;
        const p = this.peer;
        if (p && p.open && !p.disconnected) { status('ok'); return; }
        try { if (p && !p.destroyed && p.disconnected) p.reconnect(); } catch (_) {}
        // maç sürüyorsa veri kanalı açık: asla yıkma, sadece sinyal bağlantısını tazele
        if (inMatch()) return;
        this._revB = setTimeout(() => {
          if (!live() || inMatch()) return;
          const p2 = this.peer;
          if (p2 && p2.open && !p2.disconnected) { status('ok'); return; }
          try { if (p2) p2.destroy(); } catch (_) {}
          create(false);                                             // aynı kodla sıfırdan
        }, 4000);
      }, 300);
    };

    this._onVis = () => {
      if (document.visibilityState !== 'visible' || !live()) return;
      const p = this.peer;
      if (!p || p.destroyed || p.disconnected || !p.open) { status('reconnecting'); revive(); }
    };
    document.addEventListener('visibilitychange', this._onVis);
    create(true);
  },

  /* KATIL: oda o an bulunamazsa (kuran kişi yeniden bağlanıyor olabilir) birkaç kez tekrar dener */
  async join(code, h) {
    this.close();
    this.role = 'guest';
    const sid = ++this.session;
    const live = () => sid === this.session;
    if (!(await this.ready())) { h.onError(t('netNoLib')); return; }
    if (!live()) return;
    const MAX = 6;
    const p = new Peer({ debug: 1 });
    this.peer = p;
    let opened = false, tries = 0;
    const timer = setTimeout(() => { if (!opened && live()) h.onError(t('netTimeout')); }, 40000);
    const connect = () => {
      if (!live() || opened) return;
      const conn = p.connect(NET_PREFIX + code, { reliable: true });
      this.conn = conn;
      conn.on('open', () => { if (!live()) return; opened = true; clearTimeout(timer); h.onConn(conn); });
    };
    p.on('open', connect);
    p.on('error', (e) => {
      if (!live() || opened) return;
      if (e.type === 'peer-unavailable' && tries < MAX) {
        tries++;
        if (h.onStatus) h.onStatus(tries, MAX);
        setTimeout(connect, 3000);
        return;
      }
      clearTimeout(timer);
      h.onError(netErrText(e));
    });
  },

  send(msg) { try { if (this.conn && this.conn.open) this.conn.send(msg); } catch (_) {} },

  close() {
    this.session++;
    clearTimeout(this._revA); clearTimeout(this._revB);
    if (this._onVis) { document.removeEventListener('visibilitychange', this._onVis); this._onVis = null; }
    try { if (this.conn) this.conn.close(); } catch (_) {}
    try { if (this.peer) this.peer.destroy(); } catch (_) {}
    this.conn = null; this.peer = null; this.role = null;
  },
};

function joinUrlFor(code) {
  return location.origin + location.pathname + '#join=' + code;
}
function isLocalOnlyUrl() {
  return location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}
