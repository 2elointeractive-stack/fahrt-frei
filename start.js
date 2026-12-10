/* Startanimation (Splash.kt), Sperre der ganzen App (AppLock.kt), Offline-Betrieb (sw.js) */
'use strict';

/* ---------- Startanimation passend zum Icon (prototype/start2.html, wie Splash.kt) ----------
   Lichtkugeln blenden ein, das Milchglas-Stellpult schwebt mit Feder herein, die Fahrstraße läuft als „F“, zwei grüne Lichter
   gehen an; „Fahrt frei“ steigt darunter auf und fliegt am Ende genau auf den Titel der Startseite.
   Ruhig gezeichnet: Lichtkugeln, Milchglas und Schatten werden einmal vorgemalt (kein Weichzeichner pro Bild). */
const Splash = {
  T: 1450, END: 2350, hold: null,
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
    const pathF1 = () => { cx.moveTo(...P(40, 80)); cx.lineTo(...P(40, 46)); cx.quadraticCurveTo(...P(40, 36), ...P(50, 36)); cx.lineTo(...P(78, 36)); };
    const pathF2 = () => { cx.moveTo(...P(40, 64)); cx.quadraticCurveTo(...P(40, 54), ...P(50, 54)); cx.lineTo(...P(60, 54)); };
    const len1 = 34 + 15.7 + 28, len2 = 15.7 + 10;   // Längen im Icon-Raster (gerade + Viertelbogen)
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
    const stroke = (fn, frac, total, c, w) => {
      if (frac <= 0) return; cx.setLineDash([total * cs * frac, 99999]); cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); fn(); cx.stroke(); cx.setLineDash([]);
    };
    const route = (fn, frac, total) => {   // Leuchten als breite durchscheinende Striche (kein Weichzeichner)
      stroke(fn, frac, total, 'rgba(255,243,214,.12)', 9 * cs + 16 * s); stroke(fn, frac, total, 'rgba(255,243,214,.4)', 9 * cs); stroke(fn, frac, total, '#fff6e2', 5 * cs);
    };
    const light = (x, y, r, a) => {   // grünes Licht, blendet mit dem Stellpult aus (globalAlpha)
      if (a <= 0 || r <= 0) return; const [px, py] = P(x, y), base = cx.globalAlpha, aa = Math.min(1, a);
      const hl = cx.createRadialGradient(px, py, 0, px, py, r * 3.2); hl.addColorStop(0, `rgba(77,255,160,${.6 * aa})`); hl.addColorStop(1, 'rgba(77,255,160,0)');
      cx.fillStyle = hl; cx.beginPath(); cx.arc(px, py, r * 3.2, 0, 7); cx.fill();
      const b = cx.createRadialGradient(px - r * .3, py - r * .35, 0, px, py, r); b.addColorStop(0, '#eafff3'); b.addColorStop(.35, '#7dffb6'); b.addColorStop(1, '#1fd17a');
      cx.globalAlpha = base * aa; cx.fillStyle = b; cx.beginPath(); cx.arc(px, py, r, 0, 7); cx.fill(); cx.globalAlpha = base;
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
        if (la > 0) { cx.globalAlpha = cover * la; cx.drawImage(orbs, dr, -dr * .6, W, H); cx.globalAlpha = 1; }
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
        /* Gleise des Spurplans (schwach) */
        cx.lineCap = 'round'; cx.lineJoin = 'round';
        const ga = ein(k(t, 250, 400));
        if (ga > 0) { cx.globalAlpha = ca * ga; cx.strokeStyle = 'rgba(255,255,255,.2)'; cx.lineWidth = 3.2 * cs; cx.beginPath();
          cx.moveTo(...P(78, 36)); cx.lineTo(...P(84, 36)); cx.moveTo(...P(60, 54)); cx.lineTo(...P(84, 54)); cx.moveTo(...P(40, 80)); cx.lineTo(...P(40, 84)); cx.stroke(); cx.globalAlpha = ca; }
        /* Fahrstraße wird eingestellt: läuft von unten hoch und biegt ab, dann der zweite Arm */
        route(pathF1, ein(k(t, 380, 620)), len1); route(pathF2, ein(k(t, 720, 420)), len2);
        /* grüne Lichter gehen an (Feder), mit kurzem Aufleuchten */
        const l1 = spring(k(t, 960, 500)), l2 = spring(k(t, 1080, 500)), fl = Math.max(0, 1 - Math.abs(t - 1040) / 180);
        light(78, 36, 3.6 * cs * Math.max(.01, l1), Math.min(1, l1 * 1.4) + fl * .3);
        light(60, 54, 2.6 * cs * Math.max(.01, l2), Math.min(1, l2 * 1.4));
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

/* ---------- Offline: Service Worker (nicht auf dem Entwicklungs-Rechner, außer zum Testen mit ff.swdev) ---------- */
if ('serviceWorker' in navigator && (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || localStorage.getItem('ff.swdev'))) {
  /* erst 4 s nach dem Laden: die App soll zuerst sichtbar sein, das Offline-Paket kommt danach */
  addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('sw.js').then((reg) => {
    /* Auf dem iPhone bleibt die Web-App lange im Speicher: beim Zurückkehren nach neuer Version fragen … */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {}), 4000));
  /* … und eine neue Version still übernehmen, sobald man die App das nächste Mal wieder öffnet (nie mitten in einer Eingabe) */
  let fresh = false; const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh = true; });
  document.addEventListener('visibilitychange', () => {
    if (fresh && document.hidden) { fresh = false; sessionStorage.setItem('ff.toast', 'Neue Version geladen'); location.reload(); }
  });
  /* Mitteilung angetippt (sw.js notificationclick) → diesen Chat öffnen */
  navigator.serviceWorker.addEventListener('message', (e) => {
    const id = e.data && e.data.openChat; if (id == null) return;
    ChatWeb.open(`typeof openChatId==='function'&&openChatId(${JSON.stringify(String(id))})`);
  });
}
