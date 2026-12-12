/* Startanimation (Splash.kt), Sperre der ganzen App (AppLock.kt), Offline-Betrieb (sw.js) */
'use strict';

/* ---------- Startanimation passend zum Icon (prototype/start2.html, wie Splash.kt) ----------
   Lichtkugeln blenden ein, das Milchglas-Stellpult schwebt mit Feder herein, die Fahrstraße läuft als „F“, zwei grüne Lichter
   gehen an; „Fahrt frei“ steigt darunter auf und fliegt am Ende genau auf den Titel der Startseite.
   Ruhig gezeichnet: Lichtkugeln, Milchglas und Schatten werden einmal vorgemalt (kein Weichzeichner pro Bild). */
const Splash = {
  T: 2450, END: 3350, hold: null,   // länger seit 11.12.2026 (wie Splash.kt): Weiche stellt um, zweiter Zug
  run(done) {
    if (reduce || App.cur !== 0) return done();
    const cv = h(`<canvas class="splash" aria-hidden="true"></canvas>`); document.body.append(cv);
    const cx = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
    const ein = bez(.2, .9, .25, 1), spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(9.5 * t);   // Feder: schnell rein, leicht nachfedern
    const k = (t, from, dur) => Math.min(1, Math.max(0, (t - from) / dur)), mix = (a, b, f) => a + (b - a) * f;
    const th = Themes.p;
    const rgba = (c) => { if (!c || c === 'transparent') return [0, 0, 0, 0]; if (c.startsWith('#')) { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
      const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
    const BG = rgba(th.bg), TX = rgba(th.text), col = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    /* dunkles Glas: auf hellem Grund Textfarbe, sonst Grundfarbe stark abgedunkelt */
    const CARD = th.light ? col(TX, .42) : `rgba(${Math.round(BG[0] * .3)},${Math.round(BG[1] * .3)},${Math.round(BG[2] * .3)},.5)`;
    const font = getComputedStyle(document.body).fontFamily, word = 'Fahrt frei';
    cx.font = `800 30px ${font}`; cx.letterSpacing = '-.6px';
    const adv = [...word].map((ch, i) => cx.measureText(word.slice(0, i + 1)).width - cx.measureText(word.slice(0, i)).width);
    const ww = adv.reduce((a, b) => a + b, 0);
    let W, H, s, cs, CX, CY, orbs, frost, shadow, pad;
    const P = (x, y) => [CX + (x - 54) * cs, CY + (y - 54) * cs];
    /* „F“ wie das Symbol M10 (prototype/icon-auswahl.html, gewählt 11.12.2026) – wie Splash.kt: Stamm, Bogen oben, Abzweig
       tangential über eine Weiche. Wege als Punktfolgen im Symbol-Raster (F um 60/63), auf das Stellpult (Mitte 54) gesetzt. */
    const FP = (x, y) => P(54 + (x - 60) * .95, 54 + (y - 63) * .95);
    const way = (a, b, c3, d) => { const pts = [[40, 90], a]; for (let i = 1; i <= 16; i++) { const u = i / 16, v = 1 - u; pts.push([v * v * a[0] + 2 * u * v * b[0] + u * u * c3[0], v * v * a[1] + 2 * u * v * b[1] + u * u * c3[1]]); } pts.push(d);
      const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, acc, L: acc[acc.length - 1] }; };
    const W1 = way([40, 50], [40, 36], [54, 36], [82, 36]), W2 = way([40, 74], [40, 62], [52, 62], [66, 62]), STEM = 16;
    /* Stück [a, b] (Länge im Symbol-Raster) eines Wegs als Pfad anlegen */
    const part = (w, a, b) => { if (b <= a) return; cx.beginPath(); let started = false;
      for (let i = 1; i < w.pts.length; i++) { const l0 = w.acc[i - 1], l1 = w.acc[i]; if (l1 < a || l0 > b) continue; const p0 = w.pts[i - 1], p1 = w.pts[i], s0 = Math.max(0, (a - l0) / (l1 - l0)), s1 = Math.min(1, (b - l0) / (l1 - l0));
        if (!started) { cx.moveTo(...FP(p0[0] + (p1[0] - p0[0]) * s0, p0[1] + (p1[1] - p0[1]) * s0)); started = true; } cx.lineTo(...FP(p0[0] + (p1[0] - p0[0]) * s1, p0[1] + (p1[1] - p0[1]) * s1)); } cx.stroke(); };
    const atW = (w, d) => { d = Math.max(0, Math.min(w.L, d)); let i = 1; while (i < w.acc.length - 1 && w.acc[i] < d) i++; const p0 = w.pts[i - 1], p1 = w.pts[i], f = (d - w.acc[i - 1]) / ((w.acc[i] - w.acc[i - 1]) || 1);
      return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, Math.atan2(p1[1] - p0[1], p1[0] - p0[0])]; };
    const inout = (x) => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
    const canvas = (w, hh) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hh)); return c; };
    const size = () => {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
      s = W / 390; cs = 156 / 74 * s; CX = W / 2; CY = H * .36;
      /* Lichtkugeln in den Farben des Designs, einmal weich gemalt (1/4 Größe genügt) */
      const q = 4; orbs = canvas(W / q, H / q); const o = orbs.getContext('2d'); o.scale(1 / q, 1 / q); o.fillStyle = th.bg; o.fillRect(0, 0, W, H);
      const cols = [th.blob1, th.blob2, th.blob3], fall = [th.accent, th.acc2 || th.accBot || th.accent, th.accent], fb = th.light ? [.2, .16, .12] : [.26, .22, .16];
      [[.1, .12, .55], [.95, .5, .6], [.85, .05, .35]].forEach(([px, py, pr], i) => {
        let c = rgba(cols[i]), al;
        if (c[3] < .02) { c = rgba(fall[i]); al = fb[i]; } else al = Math.min(.6, c[3] * (th.light ? 1.1 : 1.5));
        const x = px * W, y = py * H, r = pr * W, soft = 130 * s, R = r + soft;
        const g = o.createRadialGradient(x, y, 0, x, y, R);
        [[0, 1], [Math.max(.01, (r - soft) / R), 1], [Math.max(.02, (r - soft * .4) / R), .82], [r / R, .5], [(r + soft * .5) / R, .18], [1, 0]].forEach(([p, f]) => g.addColorStop(p, col(c, al * f)));
        o.fillStyle = g; o.beginPath(); o.arc(x, y, R, 0, 7); o.fill();
      });
      /* Milchglas: weiter auf 1/32 verkleinert, beim Zeichnen weich hochgezogen */
      frost = canvas(W / 32, H / 32); frost.getContext('2d').drawImage(orbs, 0, 0, frost.width, frost.height);
      /* Schatten unter dem Stellpult */
      const cw = 74 * cs, cr = 22 * cs; pad = 60 * s;
      const d = dpr, off = 10000;   // Schatten-Werte gelten in Bildpunkten (ohne Transformation) → direkt in Gerätepixeln malen
      shadow = canvas((cw + 2 * pad) * d, (cw + 2 * pad) * d); const sc = shadow.getContext('2d');
      sc.shadowColor = 'rgba(0,0,0,.35)'; sc.shadowBlur = 40 * s * d; sc.shadowOffsetY = 14 * s * d + off; sc.fillStyle = '#000';
      sc.beginPath(); sc.roundRect(pad * d, pad * d - off, cw * d, cw * d, cr * d); sc.fill();   // Form außerhalb, nur der Schatten fällt ins Bild
    };
    size();
    /* echter Titel bleibt unsichtbar, solange das Wortzeichen fliegt */
    const title = () => document.querySelector('.page.on .title');
    const hideTitle = (on) => { const t = title(); if (t) t.style.opacity = on ? '0' : ''; };
    hideTitle(true);
    const t0 = performance.now(); let handed = false, finished = false, raf = 0;
    /* Fahrweg von c bis p (Anteile) im Farbverlauf, Leuchten als breite durchscheinende Striche (kein Weichzeichner) */
    const lit = (w, c, p, a) => {
      if (p <= c || a <= 0) return; const fs = .95 * cs, base = cx.globalAlpha, [gx0, gy0] = FP(40, 90), [gx1, gy1] = FP(80, 36);
      const g = cx.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, '#ffb27a'); g.addColorStop(.55, '#ff79a8'); g.addColorStop(1, '#c39bff'); cx.strokeStyle = g;
      [[.12, 15], [.26, 10], [1, 6]].forEach(([al, lw]) => { cx.globalAlpha = base * a * al; cx.lineWidth = lw * fs; part(w, c * w.L, p * w.L); });
      cx.globalAlpha = base;
    };
    /* Lichtzug: Kapsel mit Leuchten, folgt dem Weg */
    const train = (w, d, a) => {
      if (a <= 0) return; const fs = .95 * cs, [x, y, an] = atW(w, d), base = cx.globalAlpha; cx.save(); cx.translate(...FP(x, y)); cx.rotate(an); cx.fillStyle = '#fff';
      [[.22, 6.6, 3.8], [.45, 5.4, 2.9], [1, 4.4, 2.2]].forEach(([al, hw, hh]) => { cx.globalAlpha = base * a * al; cx.beginPath(); cx.roundRect(-hw * fs, -hh * fs, 2 * hw * fs, 2 * hh * fs, hh * fs); cx.fill(); });
      cx.restore(); cx.globalAlpha = base;
    };
    const finish = () => {
      if (finished) return; finished = true; cancelAnimationFrame(raf);
      if (!handed) handOver(); hideTitle(false); cv.remove(); removeEventListener('resize', size); done();
    };
    const handOver = () => { handed = true; if (App.cur === 0) { render(0); hideTitle(true); } };
    const frame = (now) => {
      const t = this.hold != null ? this.hold : now - t0; if (t >= this.T && !handed) handOver();   // hold: Bild anhalten (nur zum Prüfen)
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.globalAlpha = 1;
      /* Abdeckung: Grundfarbe + Lichtkugeln (treiben ganz leicht, nur verschoben), blendet am Ende aus */
      const cover = 1 - ein(k(t, this.T, 600));
      if (cover > 0) {
        cx.fillStyle = col(BG, cover); cx.fillRect(0, 0, W, H);
        const la = ein(k(t, 0, 500)), dr = 10 * s * Math.sin(t / 900);
        if (la > 0) { cx.globalAlpha = cover * la; cx.drawImage(orbs, dr - 16 * s, -dr * .6 - 16 * s, W + 32 * s, H + 32 * s);   /* Überstand: kein wandernder Streifen am Rand (11.12.2026) */ cx.globalAlpha = 1; }
      }
      /* Stellpult: schwebt mit Feder herein, zieht sich am Ende zurück */
      const out = ein(k(t, this.T, 650)), cin = spring(k(t, 80, 900)), ca = ein(k(t, 80, 380)) * (1 - out);
      if (ca > .004) {
        cx.save(); const sc = (.72 + .28 * cin) * (1 - .14 * out); cx.translate(CX, CY - 36 * s * out); cx.scale(sc, sc); cx.translate(-CX, -CY);
        const cx0 = CX - 37 * cs, cy0 = CY - 37 * cs, cw = 74 * cs, cr = 22 * cs;
        cx.globalAlpha = ca; cx.drawImage(shadow, cx0 - pad, cy0 - pad, cw + 2 * pad, cw + 2 * pad);
        cx.beginPath(); cx.roundRect(cx0, cy0, cw, cw, cr); cx.fillStyle = CARD; cx.fill();
        cx.save(); cx.clip(); cx.imageSmoothingEnabled = true; cx.globalAlpha = ca * .55; cx.drawImage(frost, -20 * s, -20 * s, W + 40 * s, H + 40 * s); cx.globalAlpha = ca;
        const sh = cx.createLinearGradient(0, cy0, 0, cy0 + cw); sh.addColorStop(0, 'rgba(255,255,255,.26)'); sh.addColorStop(.42, 'rgba(255,255,255,.03)'); sh.addColorStop(1, 'rgba(255,255,255,.1)');
        cx.fillStyle = sh; cx.fillRect(cx0, cy0, cw, cw); cx.restore();
        const rim = cx.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + cw); rim.addColorStop(0, 'rgba(255,255,255,.95)'); rim.addColorStop(.35, 'rgba(255,255,255,.18)'); rim.addColorStop(.7, 'rgba(255,255,255,.12)'); rim.addColorStop(1, 'rgba(255,255,255,.6)');
        cx.beginPath(); cx.roundRect(cx0 + .7 * s, cy0 + .7 * s, cw - 1.4 * s, cw - 1.4 * s, cr); cx.lineWidth = 1.6 * s; cx.strokeStyle = rim; cx.stroke();
        /* Gleise (schwach) mit Lücke an der Weiche: auf gerade fehlt der Anfang des Abzweigs, umgestellt das Stück Stamm darüber */
        cx.lineCap = 'round'; cx.lineJoin = 'round';
        const tr = ein(k(t, 200, 420)), sw = ein(k(t, 1360, 380)), fs = .95 * cs;
        if (tr > 0) { cx.globalAlpha = ca * tr * .2; cx.strokeStyle = cx.fillStyle = '#fff'; cx.lineWidth = 6 * fs; cx.lineCap = 'butt';   // gerade Enden: an der Weiche kein heller Doppelpunkt
          part(W1, 0, STEM); part(W1, STEM + 3.5 * sw, W1.L); part(W2, STEM + 3.5 * (1 - sw), W2.L); cx.lineCap = 'round';
          [[[40, 90], 0], [[82, 36], -Math.PI / 2], [[66, 62], -Math.PI / 2]].forEach(([[x, y], a0]) => { cx.beginPath(); cx.arc(...FP(x, y), 3 * fs, a0, a0 + Math.PI); cx.fill(); });
          cx.globalAlpha = ca; }
        /* 1. Fahrweg gerade hoch, Lichtzug fährt durch, dahinter löst sich der Fahrweg auf */
        const q1 = inout(k(t, 700, 620)), c1 = t >= 700 ? Math.max(0, q1 - .08) : 0;
        lit(W1, c1, ein(k(t, 380, 520)), 1 - ein(k(t, 1300, 160)));
        if (t >= 700 && t < 1420) train(W1, q1 * W1.L, 1 - Math.max(0, Math.min(1, (q1 - .9) / .1)));
        /* 2. Weiche um, Fahrweg in den Abzweig, zweiter Zug fährt hinein und hält */
        lit(W2, 0, ein(k(t, 1760, 380)), 1);
        if (t >= 2000) train(W2, ein(k(t, 2000, 600)) * (W2.L - 7), 1);
        cx.restore(); cx.globalAlpha = 1;
      }
      /* „2ELO INTERACTIVE“ unten */
      const ba = k(t, 900, 600) * (1 - k(t, this.T, 300));
      if (ba > 0) { cx.font = `600 11.5px ${font}`; cx.letterSpacing = '1.6px'; cx.textAlign = 'center'; cx.fillStyle = col(TX, .4 * ba);
        const sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0; cx.fillText('2ELO INTERACTIVE', W / 2, H - sab - 46); cx.letterSpacing = '0px'; }
      /* Wortzeichen: Buchstaben steigen gestaffelt unter dem Stellpult auf, dann Flug auf den Titel der Startseite */
      const big = 1.35; cx.font = `800 30px ${font}`; cx.textAlign = 'left'; cx.letterSpacing = '-.6px';
      const bx0 = W / 2 - ww * big / 2, by0 = CY + 37 * cs + 70 * s; let bx1 = bx0, by1 = by0, sc1 = big;
      const tt = t >= this.T && title();
      if (tt) { const r = tt.getBoundingClientRect(), st = getComputedStyle(tt); sc1 = parseFloat(st.fontSize) / 30; bx1 = r.left + parseFloat(st.paddingLeft); by1 = r.top + parseFloat(st.paddingTop) + parseFloat(st.fontSize) * .93; }
      const f = ein(k(t, this.T, 800)), sc = mix(big, sc1, f);
      cx.save(); cx.translate(mix(bx0, bx1, f), mix(by0, by1, f)); cx.scale(sc, sc);
      let x = 0;
      for (let i = 0; i < word.length; i++) { const p = ein(k(t, 820 + 38 * i, 620)); if (p > 0) { cx.fillStyle = col(TX, p); cx.fillText(word[i], x, 22 * s * (1 - p) / sc); } x += adv[i]; }
      cx.restore();
      if (t >= this.END) finish(); else raf = requestAnimationFrame(frame);
    };
    addEventListener('resize', size);
    cv.addEventListener('pointerdown', finish);   // Antippen überspringt
    raf = requestAnimationFrame(frame);
  },
};
/* Kubische Bézier-Kurve wie PathInterpolator */
function bez(x1, y1, x2, y2) {
  const X = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3, Y = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } return Y(t); };
}

/* ---------- Sperre der ganzen App (vom Admin gesetzt) ----------
   Der Chat fragt beim Start den Server und meldet über Android.appLock(...) die Sperre (bridge.js → Store „appLock“).
   Sie gilt auch ohne Internet, bis die Zeit abgelaufen ist; aufgehoben wird sie, sobald der Server „keine Sperre“ meldet. */
const AppLock = {
  el: null, shownFor: '',
  check() {
    const o = Store.get('appLock', null); let until = null, active = false;
    if (o) { until = o.until ? Date.parse(o.until) : null; active = until == null || until > Date.now(); }
    if (!active) { this.shownFor = ''; this.hide(); return; }
    const key = JSON.stringify(o); if (this.el && this.shownFor === key) return;
    this.shownFor = key; this.show(String(o.reason || ''), until);
  },
  hide() {
    const v = this.el; if (!v) return; this.el = null;
    v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => v.remove();
  },
  show(reason, until) {
    if (this.el) this.el.remove();
    const bis = until == null ? 'dauerhaft' : new Date(until).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ' · ' + new Date(until).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
    const box = h(`<div class="alock"><div class="alcol">
      <div class="glass alico" style="--r:32px"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5V17"/></svg></div>
      <h1>Dein Zugang ist gesperrt</h1>
      <p class="alsub">${until == null ? 'Du kannst Fahrt frei nicht mehr benutzen.' : 'Du kannst Fahrt frei im Moment nicht benutzen.'}</p>
      <div class="glass alcard" style="--r:22px">${reason.trim() ? `<div class="alline"><span>Grund</span><b>${esc(reason)}</b></div>` : ''}<div class="alline"><span>Gesperrt bis</span><b>${bis}</b></div></div>
      <p class="alnote">${until == null ? 'Wenn du meinst, dass das ein Fehler ist, wende dich an den Admin der App.' : 'Danach geht alles wieder ganz normal – deine Karten und dein Lernstand bleiben erhalten.'}</p>
      <div style="flex:1"></div></div></div>`);
    /* Web-Apps lassen sich nicht selbst schließen: stattdessen neu prüfen (der Chat fragt beim Start den Server) */
    box.firstChild.append(btn('Erneut prüfen', 'ghost', () => location.reload()));
    Themes.apply(box); document.body.append(box); this.el = box;
    [...box.firstChild.children].forEach((v, i) => { if (!reduce) v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 80 * i, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }); });
  },
};
window.AppLock = AppLock;
setInterval(() => AppLock.check(), 30000);   // befristete Sperre läuft ab

/* ---------- Updates (Update.kt): neue Version → Hinweis-Blatt; nachholen in Einstellungen › Updates ---------- */
const WebUpdate = {
  reg: null, ready: false, later: false, busy: false,
  apply(msg = 'Auf die neueste Version aktualisiert') { this.ready = false; sessionStorage.setItem('ff.toast', msg); location.reload(); },
  async offer() {
    if (!this.ready || this.shown) return;
    if (Sheet.el || document.hidden) { setTimeout(() => this.offer(), 1500); return; }   // erst, wenn kein anderes Blatt offen ist
    this.shown = true;
    // Was ist neu? Dieselbe Liste wie im Android-Update (version.json, schreibt android_update.ps1) – 12.12.2026
    let info = null; try { info = await (await fetch('version.json', { cache: 'no-store' })).json(); } catch (e) {}
    const notes = info && Array.isArray(info.notes) ? info.notes.slice(0, 6) : [];
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh" style="margin-bottom:4px">Update verfügbar${info && info.name ? ' · ' + esc(info.name) : ''}</h2>`),
        h(`<p style="margin:0 0 ${notes.length ? 10 : 18}px;color:var(--muted);font-size:14.5px;line-height:1.4">Eine neue Version von Fahrt frei ist geladen. Dein Lernstand, deine Karten und dein Kalender bleiben erhalten.</p>`));
      if (notes.length) col.append(h(`<ul style="margin:0 0 18px;padding-left:20px;font-size:14.5px;line-height:1.4">${notes.map((n) => `<li style="margin-bottom:4px">${esc(n)}</li>`).join('')}</ul>`));
      col.append(
        btn('Jetzt aktualisieren', '', () => { Sheet.close(); setTimeout(() => this.apply(), 250); }),
        btn('Später', 'ghost upl', () => { this.later = true; Sheet.close(); toast('Du findest das Update in den Einstellungen'); }));
    });
    Sheet.onClosed = () => { this.later = true; };
  },
  /* aus den Einstellungen: nachsehen und gleich übernehmen */
  async check(manual) {
    if (this.ready) { this.apply(); return; }
    if (!this.reg) { if (manual) toast('Updates gibt es nur in der installierten Web-App'); return; }
    if (this.busy) return; this.busy = true;
    if (manual) { toast('Sehe nach …'); this.shown = true; }   // gleich übernehmen, kein zusätzliches Blatt
    try {
      await this.reg.update();
      const w = this.reg.installing || this.reg.waiting;
      if (w) {   // neue Version lädt: warten, bis sie übernommen ist (controllerchange setzt ready)
        await new Promise((ok) => { const t = setTimeout(ok, 30000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); ok(); }, { once: true }); });
        if (this.ready) { this.apply(); return; }
      }
      if (manual) toast(`Du hast die neueste Version (${typeof VERSION !== 'undefined' ? VERSION : ''})`);
    } catch (e) { if (manual) toast('Keine Verbindung – später nochmal versuchen'); }
    finally { this.busy = false; }
  },
};
window.WebUpdate = WebUpdate;
/* Sicherung im Konto (konto.js): beim Öffnen nachsehen, beim Verlassen sichern */
if (window.Konto) Konto.start();

/* ---------- Offline: Service Worker (nicht auf dem Entwicklungs-Rechner, außer zum Testen mit ff.swdev) ---------- */
if ('serviceWorker' in navigator && (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || localStorage.getItem('ff.swdev'))) {
  /* erst 4 s nach dem Laden: die App soll zuerst sichtbar sein, das Offline-Paket kommt danach */
  addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('sw.js').then((reg) => {
    WebUpdate.reg = reg;
    /* Auf dem iPhone bleibt die Web-App lange im Speicher: beim Zurückkehren nach neuer Version fragen … */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {}), 4000));
  /* … neue Version da (11.12.2026): Hinweis-Blatt „Jetzt aktualisieren / Später“. „Später“ übernimmt sie still,
     sobald man die App das nächste Mal verlässt; in den Einstellungen › Updates geht es jederzeit sofort. */
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { WebUpdate.ready = true; WebUpdate.offer(); } });
  document.addEventListener('visibilitychange', () => {
    if (WebUpdate.ready && WebUpdate.later && document.hidden) WebUpdate.apply('Neue Version geladen');
  });
  /* Mitteilung angetippt (sw.js notificationclick) → diesen Chat öffnen */
  navigator.serviceWorker.addEventListener('message', (e) => {
    const id = e.data && e.data.openChat; if (id == null) return;
    ChatWeb.open(`typeof openChatId==='function'&&openChatId(${JSON.stringify(String(id))})`);
  });
}
