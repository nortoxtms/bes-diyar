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
    case 'peer-unavailable': return 'Oda bulunamadı. Kodu kontrol et ya da arkadaşın odayı yeniden kursun.';
    case 'network': case 'server-error': case 'socket-error': case 'socket-closed': return 'Bağlantı sunucusuna ulaşılamadı. İnterneti kontrol et.';
    case 'browser-incompatible': return 'Bu tarayıcı P2P bağlantıyı desteklemiyor.';
    default: return 'Bağlantı hatası' + (e && e.type ? ` (${e.type})` : '');
  }
}

const Net = {
  peer: null,
  conn: null,
  role: null,
  available() { return typeof Peer !== 'undefined'; },
  /* PeerJS async yükleniyor; link ile açılışta hazır olmayabilir → 10 sn'ye kadar bekle */
  ready() {
    return new Promise(res => {
      if (this.available()) return res(true);
      const t0 = Date.now();
      const iv = setInterval(() => { if (this.available() || Date.now() - t0 > 10000) { clearInterval(iv); res(this.available()); } }, 100);
    });
  },

  async host(h) {
    this.close();
    this.role = 'host';
    if (!(await this.ready())) { h.onError('Bağlantı kütüphanesi yüklenemedi. İnternet bağlantını kontrol et.'); return; }
    const attempt = (n) => {
      const code = genCode();
      const p = new Peer(NET_PREFIX + code, { debug: 1 });
      this.peer = p;
      p.on('open', () => h.onCode(code));
      p.on('connection', (conn) => {
        if (this.conn && this.conn.open) {
          conn.on('open', () => { conn.send({ t: 'reject', reason: 'Oda dolu.' }); setTimeout(() => conn.close(), 400); });
          return;
        }
        this.conn = conn;
        conn.on('open', () => h.onConn(conn));
      });
      p.on('error', (e) => {
        if (e.type === 'unavailable-id' && n < 4) { p.destroy(); attempt(n + 1); return; }
        h.onError(netErrText(e));
      });
      p.on('disconnected', () => { try { if (!p.destroyed) p.reconnect(); } catch (_) {} });
    };
    attempt(0);
  },

  async join(code, h) {
    this.close();
    this.role = 'guest';
    if (!(await this.ready())) { h.onError('Bağlantı kütüphanesi yüklenemedi. İnternet bağlantını kontrol et.'); return; }
    const p = new Peer({ debug: 1 });
    this.peer = p;
    let opened = false;
    const timer = setTimeout(() => { if (!opened) h.onError('Bağlantı zaman aşımına uğradı. İkiniz de internette misiniz?'); }, 15000);
    p.on('open', () => {
      const conn = p.connect(NET_PREFIX + code, { reliable: true });
      this.conn = conn;
      conn.on('open', () => { opened = true; clearTimeout(timer); h.onConn(conn); });
    });
    p.on('error', (e) => { clearTimeout(timer); h.onError(netErrText(e)); });
  },

  send(msg) { try { if (this.conn && this.conn.open) this.conn.send(msg); } catch (_) {} },

  close() {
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
