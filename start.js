/* Startanimation (Splash.kt), Sperre der ganzen App (AppLock.kt), Offline-Betrieb (sw.js) */
'use strict';

/* ---------- Startanimation „Schlicht“: Signal auf Fahrt, dann läuft die gelbe Fahrstraße; „Fahrt frei“ fliegt auf den Titel ---------- */
const Splash = {
  T: 1450, END: 2350, hold: null,
  run(done) {
    if (reduce || App.cur !== 0) return done();
    const cv = h(`<canvas class="splash" aria-hidden="true"></canvas>`); document.body.append(cv);
    const cx = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
    let W, H, s, y1, y2, route = [], rLen = 0;
    const size = () => {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; s = W / 390; y1 = H * .56; y2 = y1 - 70 * s;
      route = [[40 * s, y1], [150 * s, y1], [210 * s, y2], [350 * s, y2]]; rLen = 0;
      for (let i = 1; i < route.length; i++) rLen += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
    };
    size();
    const ein = bez(.2, .9, .25, 1), weg = bez(.45, 0, .25, 1);
    const k = (t, from, dur) => Math.min(1, Math.max(0, (t - from) / dur)), mix = (a, b, f) => a + (b - a) * f;
    const th = Themes.p, rgb = (c) => { const m = c.match(/\d+(\.\d+)?/g); return c.startsWith('#') ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : m.slice(0, 3).map(Number); };
    const BG = rgb(th.bg), TX = rgb(th.text), col = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const font = getComputedStyle(document.body).fontFamily, word = 'Fahrt frei';
    cx.font = `800 30px ${font}`; const adv = [...word].map((ch, i) => cx.measureText(word.slice(0, i + 1)).width - cx.measureText(word.slice(0, i)).width);
    const ww = adv.reduce((a, b) => a + b, 0);
    /* echter Titel bleibt unsichtbar, solange das Wortzeichen fliegt */
    const title = () => document.querySelector('.page.on .title');
    const hideTitle = (on) => { const t = title(); if (t) t.style.opacity = on ? '0' : ''; };
    hideTitle(true);
    const t0 = performance.now(); let handed = false, finished = false, raf = 0;
    const seg = (d) => {   // Fahrstraße bis Länge d
      cx.beginPath(); cx.moveTo(route[0][0], route[0][1]); let left = d;
      for (let i = 1; i < route.length && left > 0; i++) { const [ax, ay] = route[i - 1], [bx, by] = route[i], l = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / l); cx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); left -= l; }
    };
    const finish = () => {
      if (finished) return; finished = true; cancelAnimationFrame(raf);
      if (!handed) handOver(); hideTitle(false); cv.remove(); removeEventListener('resize', size); done();
    };
    const handOver = () => { handed = true; if (App.cur === 0) { render(0); hideTitle(true); } };
    const frame = (now) => {
      const t = this.hold != null ? this.hold : now - t0; if (t >= this.T && !handed) handOver();   // hold: Bild anhalten (nur zum Prüfen)
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      const cover = 1 - ein(k(t, this.T, 600)); cx.fillStyle = col(BG, cover); cx.fillRect(0, 0, W, H);
      /* Gleis, Signal, Fahrstraße – steigen am Ende leicht nach oben und blenden aus */
      const outF = ein(k(t, this.T, 600)), la = k(t, 0, 300) * (1 - outF);
      if (la > 0) {
        cx.save(); cx.translate(0, -40 * s * outF); cx.lineCap = 'round'; cx.lineJoin = 'round';
        cx.strokeStyle = col(TX, .14 * la); cx.lineWidth = 3 * s; cx.beginPath();
        cx.moveTo(-10 * s, y1); cx.lineTo(400 * s, y1); cx.moveTo(150 * s, y1); cx.lineTo(210 * s, y2); cx.lineTo(400 * s, y2); cx.stroke();
        const g = ein(k(t, 250, 400)), sx = 40 * s, sy = y1 + 18 * s;
        if (g > 0) { const gr = cx.createRadialGradient(sx, sy, 0, sx, sy, 18 * s); gr.addColorStop(0, 'rgba(47,224,138,.9)'); gr.addColorStop(1, 'rgba(47,224,138,0)');
          cx.globalAlpha = .9 * ein(k(t, 250, 600)) * la; cx.fillStyle = gr; cx.beginPath(); cx.arc(sx, sy, 18 * s, 0, 7); cx.fill(); cx.globalAlpha = 1; }
        const dot = (x, y, r, c) => { cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); };
        dot(sx, sy, 7 * s, `rgba(224,62,68,${(1 - k(t, 250, 160)) * la})`); dot(sx, sy, 7 * s, `rgba(47,196,106,${g * la})`);
        dot(350 * s, y2 - 18 * s, 5.5 * s, `rgba(224,62,68,${.8 * la})`);
        const d = rLen * weg(k(t, 450, 900));
        if (d > 0) [[15, `rgba(255,194,26,${.16 * la})`], [9, `rgba(255,194,26,${.28 * la})`], [4.5, `rgba(255,210,58,${la})`], [1.5, `rgba(255,246,200,${la})`]].forEach(([w, c]) => {
          seg(d); cx.strokeStyle = c; cx.lineWidth = w * s; cx.stroke(); });
        cx.restore();
      }
      /* „2ELO INTERACTIVE“ unten */
      const ba = k(t, 900, 600) * (1 - k(t, this.T, 300));
      if (ba > 0) { cx.font = `600 11.5px ${font}`; cx.letterSpacing = '1.6px'; cx.textAlign = 'center'; cx.fillStyle = col(TX, .4 * ba);
        const sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0; cx.fillText('2ELO INTERACTIVE', W / 2, H - sab - 46); cx.letterSpacing = '0px'; }
      /* Wortzeichen: Buchstaben steigen gestaffelt auf, dann Flug auf den Titel der Startseite */
      const big = 1.35; cx.font = `800 30px ${font}`; cx.textAlign = 'left'; cx.letterSpacing = '-.6px';
      const bx0 = W / 2 - ww * big / 2, by0 = H * .36 + 10 * big; let bx1 = bx0, by1 = by0, sc1 = big;
      const tt = t >= this.T && title();
      if (tt) { const r = tt.getBoundingClientRect(), cs = getComputedStyle(tt); sc1 = parseFloat(cs.fontSize) / 30; bx1 = r.left + parseFloat(cs.paddingLeft); by1 = r.top + parseFloat(cs.paddingTop) + parseFloat(cs.fontSize) * .93; }
      const f = ein(k(t, this.T, 800)), sc = mix(big, sc1, f);
      cx.save(); cx.translate(mix(bx0, bx1, f), mix(by0, by1, f)); cx.scale(sc, sc);
      let x = 0;
      for (let i = 0; i < word.length; i++) { const p = ein(k(t, 700 + 38 * i, 620)); if (p > 0) { cx.fillStyle = col(TX, p); cx.fillText(word[i], x, 22 * s * (1 - p) / sc); } x += adv[i]; }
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
