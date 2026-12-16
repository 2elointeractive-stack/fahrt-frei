/* Brücke für die Web-App: dieselben Befehle, die der Chat in der Android-App an „Android.…“ schickt (Anlagen.kt, ChatWeb),
   hier mit Browser-Mitteln. So läuft der Chat-Code unverändert auf Android und iPhone – eine App für alle.
   Speicher = derselbe wie app.js (localStorage „ff.…“): Karten, Termine, Name. */
(function () {
  'use strict';
  window.WEBAPP = 1;
  /* Animationen immer an, wie in der Android-App (siehe app.js, Fehler 10.12.2026: „bei iOS fehlen die Animationen“) */
  { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => /prefers-reduced-motion/.test(q) ? mm('not all') : mm(q); }
  const get = (k, d) => { try { const v = localStorage.getItem('ff.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => localStorage.setItem('ff.' + k, JSON.stringify(v));
  const root = location.pathname.replace(/\/(data\/helfer|chat)\/[^/]*$/, '/');
  /* Läuft die Seite als Blatt in der Web-App (iframe)? Dann gehen Schließen, Anlagen usw. an die App (sheet.js) */
  let P = null; try { if (window.parent !== window && window.parent.WebSheet) P = window.parent; } catch (e) {}
  /* Gleich in die App übernehmen (auch wenn der Chat unsichtbar im Hintergrund läuft), Seite beim Schließen neu zeichnen */
  const changed = () => { if (P) { P.WebSheet.dirty = true; try { P.syncFromStore(); } catch (e) {} } };
  let base = null;
  /* Mitgelieferte Karten (einmal, synchron – der Chat fragt synchron wie bei Android) */
  function baseCards() {
    if (base) return base;
    try { const x = new XMLHttpRequest(); x.open('GET', root + 'data/karten.json', false); x.send(); base = JSON.parse(x.responseText); } catch (e) { base = []; }
    return base;
  }
  /* Alle Karten wie in app.js (Content.load): gespeicherte Liste „cards“, sonst die mitgelieferten */
  const allCards = () => get('cards', null) || baseCards().map(c => Object.assign({}, c));

  /* Farben des gewählten Designs an den Chat geben (wie Themes.webJs in der Android-App) */
  const PAL = {
    dusk: { page: '#2a2340', bg: '#2a2340', blob1: 'rgba(255,146,96,.36)', blob2: 'rgba(170,110,230,.34)', blob3: 'rgba(255,196,130,.24)', text: '#f7f1ea', muted: 'rgba(247,241,234,.68)', faint: 'rgba(247,241,234,.44)', fg: '247,241,234',
      'g-top': 'rgba(255,255,255,.15)', 'g-bot': 'rgba(255,255,255,.06)', edge1: 'rgba(255,236,220,.7)', edge2: 'rgba(255,255,255,.08)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,220,200,.42)',
      accent: '#ffb48a', 'accent-rgb': '255,180,138', 'on-accent': '#3a1a0a', 'accent-grad': 'linear-gradient(180deg,#ffc6a3,#ff9e6e)', sheet: 'rgba(46,36,66,.97)', shadow: '0 10px 30px rgba(0,0,0,.28)' },
    dark: { page: '#0a1120', bg: '#0a1120', blob1: 'rgba(64,120,255,.38)', blob2: 'rgba(30,190,160,.24)', blob3: 'rgba(120,80,220,.22)', text: '#eef2f7', muted: 'rgba(238,242,247,.64)', faint: 'rgba(238,242,247,.40)', fg: '238,242,247',
      'g-top': 'rgba(255,255,255,.13)', 'g-bot': 'rgba(255,255,255,.06)', edge1: 'rgba(255,255,255,.6)', edge2: 'rgba(255,255,255,.07)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,255,255,.38)',
      accent: '#7cc4ff', 'accent-rgb': '124,196,255', 'on-accent': '#06203a', 'accent-grad': 'linear-gradient(180deg,#8fd0ff,#58aef5)', sheet: 'rgba(24,32,50,.97)', shadow: '0 10px 30px rgba(0,0,0,.25)' },
    light: { page: '#eef2f8', bg: '#eef2f8', blob1: 'rgba(120,160,255,.42)', blob2: 'rgba(100,214,180,.36)', blob3: 'rgba(255,196,150,.34)', text: '#15213a', muted: 'rgba(21,33,58,.64)', faint: 'rgba(21,33,58,.42)', fg: '21,33,58',
      'g-top': 'rgba(255,255,255,.74)', 'g-bot': 'rgba(255,255,255,.46)', edge1: '#ffffff', edge2: 'rgba(255,255,255,.25)', edge3: 'rgba(21,33,58,.05)', edge4: 'rgba(255,255,255,.8)',
      accent: '#3d6ff5', 'accent-rgb': '61,111,245', 'on-accent': '#ffffff', 'accent-grad': 'linear-gradient(180deg,#5b8cff,#3d6ff5)', sheet: 'rgba(248,250,255,.97)', shadow: '0 10px 30px rgba(0,0,0,.12)' },
  };
  const light = () => (P && P.Themes ? P.Themes.p.light : get('theme', 'dusk') === 'light');
  function theme() {
    if (P && P.Themes) { try { if (window.appTheme) window.appTheme(light() ? '' : 'dark'); } catch (e) {} P.Themes.apply(document.body); return; }   // alle Designs aus der App
    const id = get('theme', 'dusk'), v = PAL[id] || PAL.dusk, s = document.body && document.body.style; if (!s) return;
    try { if (window.appTheme) window.appTheme(id === 'light' ? '' : 'dark'); } catch (e) {}
    for (const k in v) s.setProperty('--' + k, v[k]);
    document.body.dataset.design = id;
  }
  addEventListener('load', theme);
  /* ---- QR-Code (Byte-Modus, Fehlerkorrektur M, Version 1–6) – gleiche Regeln wie ZXing, also dasselbe Bild wie in der Android-App ---- */
  function qrMatrix(text, force) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const AN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', alnum = text.length > 0 && [...text].every(ch => AN.includes(ch));   // wie ZXing: nur Großbuchstaben/Ziffern → kompakter Modus
    // [EC je Block, Blöcke, Datenwörter je Block] für Stufe M
    const T = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27]], AL = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
    const need = alnum ? 4 + 9 + Math.floor(text.length / 2) * 11 + (text.length % 2) * 6 : 12 + bytes.length * 8;
    let v = 1; while (v <= 6 && T[v][1] * T[v][2] * 8 < need) v++;
    if (v > 6) throw new Error('zu lang');
    const [ecn, nb, dn] = T[v], cap = nb * dn, bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    if (alnum) { put(2, 4); put(text.length, 9); for (let i = 0; i < text.length; i += 2)
      i + 1 < text.length ? put(AN.indexOf(text[i]) * 45 + AN.indexOf(text[i + 1]), 11) : put(AN.indexOf(text[i]), 6); }
    else { put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8)); }
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p ^= 1) data.push(p ? 0x11 : 0xEC);
    // Reed-Solomon über GF(256)
    const EX = [], LG = []; for (let i = 0, x = 1; i < 255; i++) { EX[i] = x; LG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    const mul = (a, b) => a && b ? EX[(LG[a] + LG[b]) % 255] : 0;
    let gen = [1]; for (let i = 0; i < ecn; i++) { const g = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { g[j] ^= c; g[j + 1] ^= mul(c, EX[i]); }); gen = g; }
    const blocks = [], ecs = [];
    for (let b = 0; b < nb; b++) { const d = data.slice(b * dn, (b + 1) * dn), r = d.concat(new Array(ecn).fill(0));
      for (let i = 0; i < dn; i++) { const f = r[i]; if (f) for (let j = 0; j < gen.length; j++) r[i + j] ^= mul(gen[j], f); }
      blocks.push(d); ecs.push(r.slice(dn)); }
    const words = []; for (let i = 0; i < dn; i++) blocks.forEach(d => words.push(d[i])); for (let i = 0; i < ecn; i++) ecs.forEach(e => words.push(e[i]));
    const n = 17 + 4 * v, M = [], F = [];   // M: dunkel?, F: Funktionsfeld (keine Daten)
    for (let y = 0; y < n; y++) { M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
    const fn = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]])
      for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) { const x = fx + dx, y = fy + dy; if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const k = Math.max(Math.abs(dx - 3), Math.abs(dy - 3)); fn(x, y, k !== 2 && k !== 4); }
    for (let i = 8; i < n - 8; i++) { fn(i, 6, i % 2 === 0); fn(6, i, i % 2 === 0); }
    const al = AL[v]; for (const ay of al) for (const ax of al) { if (F[ay][ax]) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    const fmtCells = []; for (let i = 0; i < 9; i++) { fmtCells.push([8, i], [i, 8]); } for (let i = 0; i < 8; i++) fmtCells.push([n - 1 - i, 8], [8, n - 1 - i]);
    fmtCells.forEach(([x, y]) => { if (!F[y][x]) fn(x, y, false); }); fn(8, n - 8, true);
    // Daten im Zickzack von unten rechts
    const pos = []; for (let r = n - 1, up = true; r > 0; r -= 2, up = !up) { if (r === 6) r = 5;
      for (let k = 0; k < n; k++) { const y = up ? n - 1 - k : k; for (const x of [r, r - 1]) if (!F[y][x]) pos.push([x, y]); } }
    const dbits = []; words.forEach(w => { for (let i = 7; i >= 0; i--) dbits.push((w >>> i) & 1); });
    const MK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x * y) % 3 + (x + y) % 2) % 2 === 0];
    const build = (m) => { const G = M.map(r => r.slice());
      pos.forEach(([x, y], i) => { G[y][x] = !!dbits[i] !== MK[m](x, y); });
      let d = m; for (let i = 0; i < 10; i++) d = (d << 1) ^ ((d >>> 9) * 0x537); const f = ((m << 10) | d) ^ 0x5412, bit = (i) => ((f >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) G[i][8] = bit(i); G[7][8] = bit(6); G[8][8] = bit(7); G[8][7] = bit(8); for (let i = 9; i < 15; i++) G[8][14 - i] = bit(i);
      for (let i = 0; i < 8; i++) G[8][n - 1 - i] = bit(i); for (let i = 8; i < 15; i++) G[n - 15 + i][8] = bit(i); G[n - 8][8] = true;
      return G; };
    const penalty = (G) => { let p = 0, dark = 0; const at = (x, y, h) => h ? G[y][x] : G[x][y];
      for (const h of [true, false]) for (let a = 0; a < n; a++) { let run = 1; for (let b = 1; b <= n; b++) { if (b < n && at(b, a, h) === at(b - 1, a, h)) run++; else { if (run >= 5) p += 3 + run - 5; run = 1; } } }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = G[y][x]; if (c === G[y][x + 1] && c === G[y + 1][x] && c === G[y + 1][x + 1]) p += 3; }
      const PAT = [1, 0, 1, 1, 1, 0, 1], white = (h, a, f, t) => { if (f < 0 || t > n) return false; for (let i = f; i < t; i++) if (at(i, a, h)) return false; return true; };
      let k = 0; for (const h of [true, false]) for (let a = 0; a < n; a++) for (let b = 0; b + 6 < n; b++)
        if (PAT.every((q, i) => at(b + i, a, h) === !!q) && (white(h, a, b - 4, b) || white(h, a, b + 7, b + 11))) k++;
      p += k * 40; G.forEach(r => r.forEach(c => { if (c) dark++; }));
      return p + Math.floor(Math.abs(dark * 2 - n * n) * 10 / (n * n)) * 10; };
    if (force != null) return build(force);
    let best = null, bp = Infinity; for (let m = 0; m < 8; m++) { const G = build(m), q = penalty(G); if (q < bp) { bp = q; best = G; } }
    return best;
  }
  function qrSvg(text) {
    const m = qrMatrix(text), n = m.length, s = 8, c = '#0b1020', mid = n / 2;
    const inF = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    let o = `<svg viewBox="0 0 ${n * s} ${n * s}">`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] && !inF(x, y))
      o += `<rect class="qp" style="--d:${Math.round(Math.hypot(x - mid, y - mid) * 22)}ms" x="${x * s + .6}" y="${y * s + .6}" width="${s - 1.2}" height="${s - 1.2}" rx="2" fill="${c}"/>`;
    o += '<g class="fd">';
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]])
      o += `<rect x="${fx * s + s / 2}" y="${fy * s + s / 2}" width="${6 * s}" height="${6 * s}" rx="${s * 1.4}" fill="none" stroke="${c}" stroke-width="${s}"/><rect x="${(fx + 2) * s}" y="${(fy + 2) * s}" width="${3 * s}" height="${3 * s}" rx="${s * .8}" fill="${c}"/>`;
    return o + '</g></svg>';
  }
  window.qrMatrix = qrMatrix;   // für den Vergleichstest mit ZXing

  /* ---- Kamera-Scanner (wie Qr.scan in der Android-App): Vollbild, Rückkamera, Treffer → onQr(text) in chat-kontakte.js ---- */
  let jsqrP = null;
  const loadJsQR = () => jsqrP || (jsqrP = new Promise((ok, no) => { if (window.jsQR) return ok(); const s = document.createElement('script');
    s.src = 'jsQR.js'; s.onload = () => ok(); s.onerror = () => { jsqrP = null; no(new Error('Scanner nicht geladen')); }; document.head.appendChild(s); }));
  function qrScan() {
    const say = (t) => { try { toast(t); } catch (e) {} };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('Die Kamera geht hier nicht – Code bitte eintippen'); return; }
    if (!document.getElementById('qrsStyle')) {
      const st = document.createElement('style'); st.id = 'qrsStyle';
      st.textContent = `.qrs{position:fixed;inset:0;z-index:9999;background:rgba(6,10,20,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;opacity:0;transition:opacity .28s cubic-bezier(.2,.9,.25,1);padding:max(20px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom))}
.qrs.on{opacity:1}.qrs .qv{position:relative;width:min(78vw,340px);aspect-ratio:1;border-radius:28px;overflow:hidden;transform:scale(.92);transition:transform .45s var(--spring,cubic-bezier(.22,1,.36,1));box-shadow:0 0 0 1px rgba(255,255,255,.18),0 20px 60px rgba(0,0,0,.5)}
.qrs.on .qv{transform:none}.qrs video{width:100%;height:100%;object-fit:cover;display:block;background:#000}
.qrs .qf{position:absolute;inset:14%;border-radius:22px;border:3px solid rgba(255,255,255,.9);box-shadow:0 0 0 999px rgba(0,0,0,.28)}
.qrs .qf.hit{border-color:#5be3a0;transition:border-color .15s}.qrs p{margin:0;color:#eef2f7;font:600 16px/1.4 -apple-system,system-ui,sans-serif;text-align:center;max-width:300px}
.qrs button{appearance:none;border:0;border-radius:999px;padding:13px 26px;font:700 16px -apple-system,system-ui,sans-serif;color:#eef2f7;background:rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}`;
      document.head.appendChild(st);
    }
    const ov = document.createElement('div'); ov.className = 'qrs';
    ov.innerHTML = '<div class="qv"><video playsinline muted autoplay></video><i class="qf"></i></div><p>Halte die Kamera auf den Fahrt-frei-Code</p><button type="button">Abbrechen</button>';
    document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
    const v = ov.querySelector('video'), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    let stream = null, done = false, t = 0;
    const close = () => { done = true; clearTimeout(t); if (stream) stream.getTracks().forEach(k => k.stop()); ov.classList.remove('on'); setTimeout(() => ov.remove(), 300); };
    ov.querySelector('button').onclick = close;
    const tick = () => {
      if (done) return;
      if (v.readyState >= 2 && window.jsQR) {
        const s = Math.min(v.videoWidth, v.videoHeight), w = Math.min(640, s);   // mittleres Quadrat, verkleinert: schnell auch auf alten iPhones
        cv.width = cv.height = w; cx.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, w, w);
        const r = window.jsQR(cx.getImageData(0, 0, w, w).data, w, w, { inversionAttempts: 'dontInvert' });
        if (r && r.data) { ov.querySelector('.qf').classList.add('hit'); try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
          const txt = r.data; setTimeout(() => { close(); try { window.onQr && window.onQr(txt); } catch (e) {} }, 220); return; }
      }
      t = setTimeout(tick, 120);
    };
    Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }), loadJsQR()])
      .then(([s]) => { if (done) { s.getTracks().forEach(k => k.stop()); return; } stream = s; v.srcObject = s; v.play().catch(() => {}); tick(); })
      .catch((e) => { close(); say(e && e.name === 'NotAllowedError' ? 'Kamera nicht erlaubt – in den iPhone-Einstellungen bei Safari erlauben oder Code eintippen' : 'Kamera ging nicht – Code bitte eintippen'); });
  }

  let calBefore = null, fromName = '';
  const recvAdd = (k, t, s, deck = '') => set('recv', [{ k, t, s, from: fromName, at: Date.now(), deck, nw: true }].concat(get('recv', [])).slice(0, 30));

  window.Android = {
    /* Anmeldung des Chats merken (auch über Neustarts) */
    sess: () => JSON.stringify(get('chatSess', null)),
    saveSess: (s) => set('chatSess', JSON.parse(s || 'null')),
    signedIn: (on) => { set('chatOn', !!on); if (P) setTimeout(() => P.Gate.signed(!!on), 0);
      // gerade angemeldet (z. B. nach Neu-Installieren): gleich nach der Sicherung im Konto sehen (konto.js)
      if (on && P && P.Konto) setTimeout(() => P.Konto.check(true), 1500); },
    myName: (n) => { if (n && !get('name', '')) { set('name', String(n).trim()); changed(); } },
    setName: (n) => { if (String(n || '').trim()) { set('name', String(n).trim().slice(0, 40)); changed(); } },
    /* Karten: lesen und aus Nachrichten übernehmen (gleiche Regeln wie saveCards in Anlagen.kt) */
    /* gesperrte Module fehlen (lehrgang.js) */
    cards: () => JSON.stringify(allCards().filter(c => !(P && P.Lg) || P.Lg.cardOk(c)).map(c => { const o = { deck: c.deck, kind: c.kind, q: c.q, a: c.a }; if (c.mn) o.mn = c.mn; if (c.look) { o.look = c.look; o.lm = c.lm; } return o; })),
    recvFrom: (n) => { fromName = String(n || '').trim().slice(0, 60); },
    saveCards(json) {
      let arr; try { arr = JSON.parse(json); } catch (e) { return 0; }
      const own = allCards(), key = (q, a) => q.trim() + '\u0001' + a.trim(), have = new Set(own.map(c => key(c.q, c.a)));
      let n = 0; const now = Date.now(), decks = [];
      for (const o of (arr || []).slice(0, 1000)) {
        const q = String(o.q || '').trim().slice(0, 2000), a = String(o.a || '').trim().slice(0, 8000);
        if (!q || !a || have.has(key(q, a))) continue; have.add(key(q, a));
        const kind = ['normal', 'wortlaut', 'definition'].includes(o.kind) ? o.kind : 'normal';
        let deck = String(o.deck || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!deck || ['Alle', 'Unsicher', 'Wortgenau'].includes(deck)) deck = 'Aus Chats';
        const c = { id: 'own|' + now + '|' + n, deck, kind, q, a, mn: String(o.mn || '').slice(0, 500), ed: true };
        if (['list', 'lines', 'table', 'mind'].includes(o.look)) { c.look = o.look; c.lm = String(o.lm || '').slice(0, 4000); }
        own.push(c); if (!decks.includes(deck)) decks.push(deck); n++;
      }
      if (n) {
        set('cards', own);
        /* für „Meine Sachen › Mit dir geteilt“ – gleiches Format wie Recv.add in der Android-App */
        recvAdd('cards', decks.length === 1 ? `„${decks[0]}“` : `${decks.length} Stapel`, n === 1 ? '1 Karte' : `${n} Karten`, decks[0] || '');
        changed();
      }
      return n;
    },
    /* Karten aus dem Chat erst im Blatt „In deine Karten“ der App ansehen (cards.js SaveAsk, wie saveAsk in Anlagen.kt).
       Rückmeldung an den Chat: cardsAsked(id, n) – n > 0 gespeichert, 0 = rückgängig gemacht */
    saveAsk(json, id) {
      let o; try { o = JSON.parse(json); } catch (e) { return false; }
      let at = 0;
      P.cardsAsk(o, fromName, (n, deck) => {
        if (n > 0) { recvAdd('cards', `„${deck}“`, n === 1 ? '1 Karte' : `${n} Karten`, deck); at = get('recv', [])[0].at; }
        else if (at) { set('recv', get('recv', []).filter(r => r.at !== at)); at = 0; }
        changed();
        try { window.cardsAsked(String(id), n); } catch (e) {}
      });
      return true;
    },
    /* Kartei der Gruppe: genau diese Fassung durch die verbesserte ersetzen (wie swapCard in Anlagen.kt) */
    swapCard(oq, oa, nq, na) {
      const q = String(nq || '').trim().slice(0, 2000), a = String(na || '').trim().slice(0, 8000); if (!q || !a) return false;
      const own = allCards(), c = own.find(x => x.q.trim() === String(oq).trim() && x.a.trim() === String(oa).trim()); if (!c) return false;
      if (c.a.trim() !== a) { delete c.look; delete c.lm; }
      c.q = q; c.a = a; c.ed = true; set('cards', own); changed(); return true;
    },
    /* Termine: eigenen Kalender lesen, empfangene übernehmen, rückgängig */
    cal: () => JSON.stringify(get('cal', [])),
    calAdopt(json) {
      let arr; try { arr = JSON.parse(json); } catch (e) { return 0; }
      const cal = get('cal', []); calBefore = JSON.parse(JSON.stringify(cal)); let n = 0, id = Date.now();
      for (const x of (arr || []).slice(0, 300)) {
        const o = x && x.ev; if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) continue;
        const type = /^[a-z]{1,10}$/.test(o.type || '') ? o.type : 'own', imp = type === 'lek' || type === 'ex';
        let e = 'rid' in x ? cal.find(c => c.id === x.rid) : null;
        if (!e) { e = { id: id++, type, rem: imp ? '1w' : 'none', cd: imp }; cal.push(e); }
        Object.assign(e, { date: o.date, time: String(o.time || '').slice(0, 5), end: String(o.end || '').slice(0, 5), title: String(o.title || '').slice(0, 200), loc: String(o.loc || '').slice(0, 200) });
        if (o.note != null) e.note = String(o.note).slice(0, 2000);
        if (type === 'lek') e.n = parseInt(o.n) || 0; if (type === 'ex') e.sub = String(o.sub || '');
        n++;
      }
      set('cal', cal); if (n) { recvAdd('cal', n === 1 ? '1 Termin' : `${n} Termine`, 'in den Kalender übernommen'); changed(); } return n;
    },
    /* Lehrerzimmer „Nur für mich“: eigener Termin, im Konto für alle eigenen Geräte (Privat in geraete.js, wie calPrivate in Anlagen.kt) */
    calPrivate(json) { try { return P && P.Privat ? P.Privat.add(json) : 0; } catch (e) { return 0; } },
    calUndo() { if (!calBefore) return false; set('cal', calBefore); calBefore = null; changed(); return true; },
    /* Sperre der ganzen App (Admin) – die Web-App zeigt dann den Sperr-Bildschirm */
    appLock: (json) => { set('appLock', json ? JSON.parse(json) : null); if (P && P.AppLock) P.AppLock.check(); },
    /* Ungelesene Nachrichten: Zahl am Chat-Knopf und – wenn erlaubt – am App-Symbol */
    unread(n) { set('unread', n | 0); if (P && P.onUnread) P.onUnread(n | 0); try { if (navigator.setAppBadge) n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) {} },
    seen() {}, reqSeen() {}, emojiAnim() {},
    notify(id, title, body) {
      // Banner in der App bzw. Mitteilung über den Service Worker (sheet.js) – new Notification() gibt es auf dem iPhone nicht
      try { if (P && P.chatBanner) P.chatBanner(id, title, body); } catch (e) {}
    },
    /* Gelesene Chats: ihre Mitteilung verschwindet (wie ChatNotify.read/keep in der Android-App) */
    gelesen(id) { try { navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'chat-' + id })).then(l => l.forEach(n => n.close())).catch(() => {}); } catch (e) {} },
    offen(json) { try { if (document.hidden) return; const ids = new Set(JSON.parse(json).map(i => 'chat-' + i));
      navigator.serviceWorker.ready.then(r => r.getNotifications()).then(l => l.forEach(n => { if (/^chat-/.test(n.tag || '') && !ids.has(n.tag)) n.close(); })).catch(() => {}); } catch (e) {} },
    share(t) {
      if (navigator.share) navigator.share({ text: t }).catch(() => {});
      else { try { navigator.clipboard.writeText(t); } catch (e) {} }
    },
    openUrl: (u) => { if (/^https:\/\/gtvbmnlmlhcucsmwhgfu\.supabase\.co\//.test(u)) window.open(u, '_blank', 'noopener'); },
    /* Kontakt-QR wie Qr.svg (Android, ZXing): echter, scanbarer Code – vorher zeigte das iPhone nur ein Muster (10.12.2026) */
    qrSvg: (t) => { try { return qrSvg(String(t)); } catch (e) { return ''; } },
    /* Kontakt-Code mit der Kamera scannen (iPhone: Safari hat keinen eingebauten QR-Leser → jsQR, erst beim ersten Scannen geladen) */
    scanQr() { qrScan(); },
    /* Lehrgang: Chat öffnen, den die Seite gerade beim Server angelegt hat (wie openChat in Anlagen.kt) */
    openChat(id) { id = String(id || ''); if (!P || !P.ChatWeb || P.ChatWeb.win === window || !/^[0-9a-f-]{36}$/.test(id)) return;
      try { P.WebSheet.closeFrom(window); } catch (e) {}
      setTimeout(() => P.ChatWeb.open(`typeof openChatNew==='function'?openChatNew('${id}'):typeof openChatId==='function'&&openChatId('${id}')`), 50); },
    /* Lehrgang: Kartenrunde starten (Lg.openArea) und „Unsichere Karten mitzählen“ (Lg.weakCards) – wie Anlagen.kt */
    openArea(a) { if (!P || !P.Lg) return; try { P.WebSheet.closeFrom(window); } catch (e) {} setTimeout(() => { if (!P.Lg.openArea(String(a || ''))) P.Kapsel && P.Kapsel.zeig && P.Kapsel.zeig('Diesen Bereich gibt es in der App nicht'); }, 50); },
    weakCards: () => { try { return JSON.stringify(P && P.Lg ? P.Lg.weakCards() : []); } catch (e) { return '[]'; } },
    pushOk: () => {},   // Web-App: sheet.js liest window.pushOk im Chat direkt
    /* Chat als Reiter: Leiste unten zeigen (Chatliste) oder weichen lassen (Gespräch, Blatt, Anmeldung) */
    bar: (on) => { try { if (P && P.ChatWeb && P.ChatWeb.win === window) P.ChatWeb.bar(on); } catch (e) {} },
    close: () => { if (P) P.WebSheet.closeFrom(window); else location.href = root + '#start'; },
    /* Helfer, Symbole, Anlagen (Helper.kt, WebSheet.Bridge) */
    theme: () => light() ? '' : 'dark',
    name: () => get('name', ''),
    learn() {
      const log = get('learnlog', {}), d = new Date(), days = []; let week = 0;
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      for (let i = 0; i < 7; i++) { const v = log[iso(d)] || 0; week += v; days.push(v); d.setDate(d.getDate() - 1); }
      const t = iso(new Date()); if (get('helpseen', null) == null) set('helpseen', Date.now());
      const ex = get('cal', []).filter(e => (e.type === 'ex' || e.type === 'lek') && e.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
      const o = { last: get('learnlast', 0), first: get('learnfirst', 0), seen: get('helpseen', Date.now()), pts: get('pts', 0), today: log[t] || 0, week, days };
      if (ex) { o.exam = ex.title; o.examDate = ex.date; }
      return JSON.stringify(o);
    },
    /* Lehrgang: Bereich noch nicht freigegeben → Satz statt Auszügen (leer = offen) */
    lock: (area) => { try { return P && P.Lg ? P.Lg.note(String(area)) : ''; } catch (e) { return ''; } },
    anl: (doc, p, q) => { if (P) (/^own/.test(doc) ? P.OwnWeb : P.AnlWeb).open(`appOpen(${JSON.stringify(String(doc))},${p | 0},${JSON.stringify(String(q || ''))})`); },
    ownList: () => (P && P.OwnDocs ? P.OwnDocs.listJson() : '[]'),
    hiddenDocs: () => (P && P.OwnDocs ? P.OwnDocs.hiddenJson() : '[]'),
    manage: () => { if (P && P.OwnDocs) P.OwnDocs.manageBuiltin(); },
    /* Scanner (scanner.js): fertige Seiten [{blob, text}] in „Meine Unterlagen“ ablegen */
    scanSave: (name, pages) => P.OwnDocs.addScan(name, pages),
    manageOwn: () => { if (P && P.OwnDocs) P.OwnDocs.manage(); },
    /* Markierte Stelle → Karteikarte (anl-karte.js): {q, a, src} im Karten-Blatt der App öffnen */
    newCard: (json) => { if (P && P.cardFrom) P.cardFrom(JSON.parse(json), () => { try { window.cardSaved(); } catch (e) {} }); },
  };
  if (!(P && P.cardFrom)) delete window.Android.newCard;
  if (!(P && P.cardsAsk)) delete window.Android.saveAsk;
  /* „Anlagen ein- und ausblenden“ nur, wenn die App es kann */
  if (!(P && P.OwnDocs)) { delete window.Android.manage; delete window.Android.scanSave; }
})();
