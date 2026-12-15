/* Glas passend zum Design (Vorschau vorschau-glas.html, abgenommen 10.12.2026; wie Glas.kt in der Android-App).
   1) Umschalter bekommen die Gel-Linse der Leiste (gleiche Feder, Dehnung, nachlaufender Tropfen, Drücken),
      gezeichnet als ruhige Fassung der Leisten-Linse des Designs.
   2) Überall: Licht beim Drücken, Auswahl-Linse in Listen, Einschalten springt auf (siehe unten). */
'use strict';
(() => {
  document.body.classList.add('q');
  // Design gewechselt: alle Linsen neu einfärben
  { const mo = new MutationObserver(() => setTimeout(redrawAll, 30)); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bar', 'data-theme', 'style'] });
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-design', 'data-theme', 'style'] }); }   // Chat: Farben/Design kommen am body an

  /* ---------- Gel-Linse (wie chat/lens.js, 1:1 die Bewegung der Leiste) ---------- */
  const STEP = 1000 / 60, PAD = 16, reduce = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  class Track {
    constructor() { Object.assign(this, { x: 0, vx: 0, w: 0, tx: 0, tw: 0, scale: 1, dragging: false, bx: 0, bvx: 0, lift: 0, pressAt: -1, pr: [0, 0, 1, 0], lo: -1e9, hi: 1e9, amp: .45 }); }
    press() { this.pressAt = performance.now(); }
    pressStep() { const p = this.pr; p[0] = 0; p[1] = 0; p[2] = 1; p[3] = 0; if (this.pressAt < 0) return false;
      const e = (performance.now() - this.pressAt) / 1000; if (e >= .75) { this.pressAt = -1; return false; }
      p[0] = e < .1 ? Math.sin(e / .1 * Math.PI / 2) : Math.cos(2 * Math.PI * (e - .1) / .42) * Math.exp(-(e - .1) * 10);
      p[1] = e < .09 ? 1 - Math.pow(1 - e / .09, 2) : Math.pow(Math.max(0, 1 - (e - .09) / .6), 1.6);
      p[2] = .3 + .85 * (1 - Math.pow(1 - Math.min(1, e / .38), 3)); p[3] = Math.max(0, 1 - Math.abs(e - .3) / .18); return true; }
    /* Zwischenbilder für 90/120-Hz-Anzeigen (wie LensTrack.show in Liquid.kt): gerechnet in 60er-Schritten, gezeigt der Stand dazwischen */
    lies() { return [this.x, this.vx, this.bx, this.w, this.scale, this.lift]; }
    setz(a) { [this.x, this.vx, this.bx, this.w, this.scale, this.lift] = a; }
    show(t) { if (!this.neu) this.neu = this.lies(); const a = this.alt || this.neu, n = this.neu; t = Math.max(0, Math.min(1, t)); this.setz(n.map((v, i) => a[i] + (v - a[i]) * t)); this.pressStep(); }
    step() { if (this.neu) { this.setz(this.neu); this.neu = null; } this.alt = this.lies(); const k = this.dragging ? .32 : .085, d = this.dragging ? .55 : .6;
      this.vx = Math.max(-30, Math.min(30, this.vx * d + (this.tx - this.x) * k)); this.x += this.vx;
      const m = 4; if (this.x < this.lo) { this.x = this.lo - m * (1 - Math.exp(-(this.lo - this.x) / m)); if (this.vx < 0) this.vx *= .35; }
      if (this.x > this.hi) { this.x = this.hi + m * (1 - Math.exp(-(this.x - this.hi) / m)); if (this.vx > 0) this.vx *= .35; }
      this.bvx = this.bvx * .6 + (this.tx - this.bx) * (.04 + .08 * (1 - this.amp)); this.bx += this.bvx; this.bx = Math.max(this.lo - m, Math.min(this.hi + m, this.bx));
      this.w += (this.tw - this.w) * .25; this.scale += ((this.dragging ? 1 + .14 * this.amp : 1) - this.scale) * .2;
      const lt = Math.min(1, Math.abs(this.tx - this.x) / 30 + Math.abs(this.vx) / 3 + Math.abs(this.tx - this.bx) / 45 + (this.dragging ? 1 : 0));
      this.lift += (lt - this.lift) * (lt > this.lift ? .3 : .09);
      const pressing = this.pressStep(); if (reduce()) { this.x = this.bx = this.tx; this.vx = this.bvx = 0; this.w = this.tw; }
      return pressing || Math.abs(this.tx - this.x) > .05 || Math.abs(this.vx) > .05 || Math.abs(this.tx - this.bx) > .3 || Math.abs(this.bvx) > .05 ||
        Math.abs(this.tw - this.w) > .3 || Math.abs(this.scale - (this.dragging ? 1 + .14 * this.amp : 1)) > .002 || this.lift > .003; }
    jump(x, w) { if (this.neu) { this.setz(this.neu); this.neu = null; } this.alt = null; this.x = this.tx = this.bx = x; this.bvx = this.vx = 0; this.w = this.tw = w; }
  }
  function gel(aX, aY, aW, aH, aR, hasB, bX, bW, bH, bR, bK, step) {
    aR = Math.min(aR, aW / 2, aH / 2); bR = Math.min(bR, bW / 2, bH / 2); const P = new Path2D();
    if (!hasB) { P.roundRect(aX - aW / 2, aY - aH / 2, aW, aH, aR); return P; }
    const sd = (px, py, cx, cy, w, h, r) => { const qx = Math.abs(px - cx) - w / 2 + r, qy = Math.abs(py - cy) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
    const field = (x, y) => { const a = sd(x, y, aX, aY, aW, aH, aR), b = sd(x, y, bX, aY, bW, bH, bR); const hh = Math.max(bK - Math.abs(a - b), 0) / bK; return Math.min(a, b) - hh * hh * bK * .25; };
    const half = (x, mx) => { if (field(x, aY) > 0) return -1; let lo = 0, hi = mx; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (field(x, aY - m) <= 0) lo = m; else hi = m; } return lo; };
    const edge = (xa, xb) => { let lo = xa, hi = xb; const inLo = field(lo, aY) <= 0; for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if ((field(m, aY) <= 0) === inLo) lo = m; else hi = m; } return (lo + hi) / 2; };
    let xs = [], hs = []; const flush = () => { const n = xs.length, e = n - 1; if (n >= 3) { P.moveTo(xs[0], aY); P.lineTo((xs[0] + xs[1]) / 2, aY - hs[1] / 2);
        for (let i = 1; i < e; i++) P.quadraticCurveTo(xs[i], aY - hs[i], (xs[i] + xs[i + 1]) / 2, aY - (hs[i] + hs[i + 1]) / 2);
        P.lineTo(xs[e], aY); P.lineTo((xs[e] + xs[e - 1]) / 2, aY + hs[e - 1] / 2);
        for (let i = e - 1; i >= 1; i--) P.quadraticCurveTo(xs[i], aY + hs[i], (xs[i] + xs[i - 1]) / 2, aY + (hs[i] + hs[i - 1]) / 2); P.closePath(); } xs = []; hs = []; };
    const x0 = Math.min(aX - aW / 2, bX - bW / 2) - 2, x1 = Math.max(aX + aW / 2, bX + bW / 2) + 2, mx = Math.max(aH, bH) / 2 + bK; let inside = false;
    for (let x = x0; x <= x1; x += step) { const hv = half(x, mx);
      if (hv >= 0) { if (!inside) { xs.push(edge(x - step, x)); hs.push(0); inside = true; } xs.push(x); hs.push(hv); }
      else if (inside) { xs.push(edge(x - step, x)); hs.push(0); flush(); inside = false; } }
    if (inside) { xs.push(x1); hs.push(0); flush(); }
    return P;
  }
  function lensPath(x, bx, aY, aW, aH, rad) {   // Tropfen bleibt über einen Hals verbunden (wie GelShape.lens)
    const d0 = Math.abs(x - bx); if (d0 <= .5) return gel(x, aY, aW, aH, rad, false);
    const ok = d => { const f = Math.max(0, 1 - d / (.87 * aW)), bH = aH * (.4 + .6 * f), bW = Math.max(bH, aW * (.22 + .78 * f)); return d - aW / 2 - bW / 2 <= .35 * (.29 * aH * Math.min(1, d / (.26 * aW))); };
    let lo = 0, hi = 1.2 * aW; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
    const k = .6 * lo, d = d0 <= k ? d0 : k + (lo - k) * Math.tanh((d0 - k) / (lo - k));
    const f = Math.max(0, 1 - d / (.87 * aW)), bH = aH * (.4 + .6 * f), bW = Math.max(bH, aW * (.22 + .78 * f)), bK = .29 * aH * Math.min(1, d / (.26 * aW));
    return gel(x, aY, aW, aH, rad, true, x + (bx < x ? -d : d), bW, bH, rad, bK, 1);
  }
  const css = (el, v) => getComputedStyle(el).getPropertyValue(v).trim();
  const rgba = (() => { const c = document.createElement('canvas').getContext('2d'); return (col, a) => { c.fillStyle = '#000'; c.fillStyle = col; const s = c.fillStyle;
    if (s.startsWith('#')) { const n = parseInt(s.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
    const m = s.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/); if (m) return `rgba(${m.slice(1, 4).map(v => Math.round(v * 255)).join(',')},${a})`;   // color-mix() liefert color(srgb …)
    return s.replace(/rgba?\(([^,]+),([^,]+),([^,)]+)(,[^)]*)?\)/, `rgba($1,$2,$3,${a})`); }; })();

  /* ruhige Fassung der Leisten-Linse je Leiste */
  function body(g, P, b, light, lift) {
    const bar = document.documentElement.dataset.bar || 'vD', root = document.documentElement;
    const acc = css(document.body, '--accent') || '#ffb48a', rest = 1 - .3 * lift, pillA = 1 - .5 * lift;   // body: im Chat stehen die Farben am body (erbt in der App von html)
    /* 11.12.2026: Die Farbe des Designs bleibt auch beim Gleiten (vorher wurde die Linse angehoben farblos – „altes Design“) */
    const lin = (stops, a) => { const lg = g.createLinearGradient(b.l, b.t, b.r, b.bt); stops.forEach((c, i) => lg.addColorStop(i / (stops.length - 1), rgba(c, a))); return lg; };
    /* 11.12.2026: exakt wie die Android-App (Ui.kt Seg + TabBar.kt GelDraw mit Glas.q1/q2): Glas-Grund, darüber die Leistenfarben des Designs blass, Akzent-Ring */
    const q2 = bar === 'vD' ? mixPink(acc) : bar === 'vE' ? '#7b5cff' : bar === 'vG' ? mixWhite(acc) : acc;
    const pill = light ? 'rgba(255,255,255,.92)' : (css(document.body, '--g-top') || 'rgba(255,255,255,.15)');
    g.save(); g.globalAlpha = pillA; g.fillStyle = pill; g.fill(P); g.restore();
    if (bar === 'vF') { g.fillStyle = rgba(acc, .08 * rest); g.fill(P); }
    else { const lg = g.createLinearGradient(b.l, b.t, b.r, b.bt); lg.addColorStop(0, rgba(acc, (light ? .26 : .32) * rest)); lg.addColorStop(1, rgba(q2, (light ? .16 : .22) * rest)); g.fillStyle = lg; g.fill(P); }
    g.fillStyle = rgba('#fff', (light ? .42 : .09) * lift); g.fill(P);
    g.lineWidth = 1.4; g.strokeStyle = rgba(acc, (bar === 'vF' ? .7 : .5) * (1 - .45 * lift)); g.stroke(P);
    if (bar === 'vF') return 'neon';
  }
  let whC = '', whV = '';
  function mixWhite(acc) { if (acc === whC) return whV; const d = document.createElement('i'); d.style.color = `color-mix(in srgb,${acc} 70%,#fff)`; document.body.append(d); whV = getComputedStyle(d).color; d.remove(); whC = acc; return whV; }
  let pinkC = '', pinkV = '';
  function mixPink(acc) { if (acc === pinkC) return pinkV; const d = document.createElement('i'); d.style.color = `color-mix(in srgb,${acc} 45%,#ff4fa0)`; document.body.append(d); pinkV = getComputedStyle(d).color; d.remove(); pinkC = acc; return pinkV; }

  const all = new Set();
  function redrawAll() { all.forEach(f => f()); }
  function attach(seg) {
    if (seg._q) return; seg._q = 1;
    /* Nur EINE Linse: ältere Linsen im Umschalter (CSS-.lens/.slide/.slens, Gel-Leinwand aus lens.js) ausblenden – sonst lagen
       zwei Pillen übereinander („Knöpfe doppelt“, gemeldet 12.12.2026 im Gruppen-Chat, galt für alle Umschalter) */
    seg.classList.add('q1');
    seg.querySelectorAll(':scope>canvas.glc').forEach(c => c.remove());
    const L = new Track(), cv = document.createElement('canvas'); seg._L = L; cv.className = 'qgl'; cv.style.position = 'absolute'; /* schwebt immer, auch ohne passendes CSS */ seg.insertBefore(cv, seg.firstChild); const g = cv.getContext('2d');
    const btns = () => [...seg.querySelectorAll(':scope>button')].filter(b => b.offsetWidth),   // ausgeblendete Knöpfe zählen nicht (sonst klemmt die Linse am Rand)
      ctr = b => b.offsetLeft + b.offsetWidth / 2;
    let cur = null, ready = false, running = false, last = 0, acc = 0, W = 0, H = 0, dpr = 1;
    const nearest = x => { let best = null, d = 1e9; btns().forEach(b => { const k = Math.abs(ctr(b) - x); if (k < d) { d = k; best = b; } }); return best; };
    function size() { const w = seg.clientWidth, h = seg.clientHeight; if (!w || !h) return false; dpr = Math.min(3, devicePixelRatio || 1);
      if (w !== W || h !== H) { W = w; H = h; cv.style.width = w + 2 * PAD + 'px'; cv.style.height = h + 2 * PAD + 'px'; cv.width = (w + 2 * PAD) * dpr; cv.height = (h + 2 * PAD) * dpr; } return true; }
    function to(b, jump) { if (!b || !size()) return; cur = b; L.tx = ctr(b); L.tw = b.offsetWidth; if (jump || !ready) { L.jump(L.tx, L.tw); ready = true; } kick(); }
    function kick() { const bs = btns(); if (bs.length) { L.lo = ctr(bs[0]); L.hi = ctr(bs[bs.length - 1]); } if (running) return; running = true; last = performance.now(); acc = 0; requestAnimationFrame(frame); }
    function frame(t) { acc = Math.min(acc + (t - last), 100); last = t; let moving = true; while (acc >= STEP) { moving = L.step(); acc -= STEP; } L.show(moving || L.dragging ? acc / STEP : 1); draw();
      if (moving || L.dragging) requestAnimationFrame(frame); else running = false; }
    function draw() {
      if (!size()) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W + 2 * PAD, H + 2 * PAD);
      if (!document.body.classList.contains('q') || !cur) return; g.translate(PAD, PAD);
      const light = document.documentElement.dataset.theme === 'light', sc = L.scale, lift = Math.min(1, L.lift), sq = L.pr[0], st = Math.min(.42 * L.amp, Math.abs(L.vx) * .03 * L.amp);
      const lh = cur.offsetHeight, cy = cur.offsetTop + lh / 2, rad = Math.min(lh / 2, seg.classList.contains('icons') ? 15 : 12) * sc;   // wie Android: 12 dp (mit Symbolen 15)
      const aW = L.w * sc * (1 + st) * (1 + .06 * sq), aH = lh * sc * (1 - st * .45) * (1 - .07 * sq), aY = cy - 2 * lift;
      const P = lensPath(L.x, L.bx, aY, aW, aH, rad), b = { l: L.x - aW / 2, t: aY - aH / 2, r: L.x + aW / 2, bt: aY + aH / 2 }, bw = b.r - b.l, bh = b.bt - b.t, pl = L.pr[1], rf = L.pr[2], flash = L.pr[3];
      const accC = css(document.body, '--accent') || '#ffb48a';
      // weicher Schatten nur beim Anheben (die Leiste hat dazu ihr farbiges Leuchten – hier nicht)
      if (lift > .01) { g.save(); const o = new Path2D(); o.rect(-PAD, -PAD, W + 2 * PAD, H + 2 * PAD); o.addPath(P); g.clip(o, 'evenodd'); g.shadowColor = `rgba(0,0,0,${(light ? .14 : .28) * lift})`; g.shadowBlur = 18 * lift; g.shadowOffsetY = 5 * lift; g.fillStyle = '#000'; g.fill(P); g.restore(); }
      const kind = body(g, P, b, light, lift);
      if (kind === 'neon') { g.save(); g.shadowColor = rgba(accC, .45); g.shadowBlur = 7 + 6 * lift + 8 * pl; g.lineWidth = 1.4; g.strokeStyle = rgba(accC, .7); g.stroke(P); g.restore(); }
      else {
        const lg = g.createLinearGradient(0, b.t, 0, b.bt); lg.addColorStop(0, 'rgba(255,255,255,.24)'); lg.addColorStop(.45, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(255,255,255,.1)');
        g.globalAlpha = Math.min(1, .65 + .35 * lift + .5 * flash * pl); g.fillStyle = lg; g.fill(P); g.globalAlpha = 1;
        const spd = Math.max(-1, Math.min(1, L.vx / (3.5 * Math.max(1, bw) / 60))), gl = .2 * lift * Math.abs(spd) + .8 * pl;
        if (gl > .004) { const k = pl > 0 ? rf : 1; g.save(); g.clip(P); g.translate(L.x + spd * bw * .25, (b.t + b.bt) / 2 - bh * .1); g.scale(Math.max(1, bw * .5 * k), Math.max(1, bh * .6 * k));
          const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, light ? rgba(accC, .3) : 'rgba(255,255,255,.75)'); rg.addColorStop(.45, light ? rgba(accC, .12) : 'rgba(234,244,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
          g.globalAlpha = Math.min(1, gl); g.fillStyle = rg; g.fillRect(-2, -2, 4, 4); g.restore(); g.globalAlpha = 1; }
        const eg = g.createLinearGradient(b.l, b.t, b.l + bw * .25, b.bt); eg.addColorStop(0, light ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,.85)'); eg.addColorStop(.38, 'rgba(255,255,255,.28)'); eg.addColorStop(.62, 'rgba(255,255,255,.24)'); eg.addColorStop(1, 'rgba(255,255,255,.7)');
        g.globalAlpha = Math.min(1, (light ? .6 : .5) * (1 - lift) + lift * .9 + .3 * flash * pl); g.lineWidth = 1.2 + flash * pl; g.strokeStyle = eg; g.stroke(P); g.globalAlpha = 1;
        if (light) { g.lineWidth = 1; g.strokeStyle = rgba(accC, .22 * (1 - lift)); g.stroke(P); }
      }
      btns().forEach(bt => { const f = Math.max(0, 1 - Math.abs(ctr(bt) - L.x) / Math.max(1, L.w * .9)), z = 1 + (sc - 1) * f, ty = -2 * lift * f;
        bt.style.transform = f > 0 && (z > 1.001 || ty < -.05) ? `translateY(${ty}px) scale(${z})` : ''; });
    }
    // Umschalter weg (Blatt neu gefüllt): Beobachter lösen, sonst bleiben alte Leinwände im Speicher
    let mo = null, ro = null;
    const redraw = () => { if (!seg.isConnected) { all.delete(redraw); mo && mo.disconnect(); ro && ro.disconnect(); return; } W = H = 0; draw(); };
    all.add(redraw);
    const sync = jump => { const b = seg.querySelector(':scope>button.on'); if (b && b !== cur) to(b, jump); };
    (mo = new MutationObserver(() => sync(false))).observe(seg, { subtree: true, attributes: true, attributeFilter: ['class'] });
    /* Gedreht/aufgeklappt, während die Linse noch glitt: draw() hatte die neue Breite schon übernommen, der Vergleich nur der Breite ließ die Linse an der alten Stelle stehen. Darum zählt, ob ihr Ziel noch auf dem Knopf liegt. */
    (ro = new ResizeObserver(() => { if (!seg.isConnected) return redraw(); const da = seg.querySelector(':scope>button.on'); if (da && da.offsetWidth) cur = da;
      if (cur && W && seg.clientWidth === W && seg.clientHeight === H && (L.dragging || Math.abs(L.tx - ctr(cur)) < .6 && Math.abs(L.tw - cur.offsetWidth) < .6)) return; W = H = 0; if (cur && size()) { L.jump(ctr(cur), cur.offsetWidth); const bs = btns(); L.lo = ctr(bs[0]); L.hi = ctr(bs[bs.length - 1]); draw(); } else sync(true); })).observe(seg);
    // Seite mitten in der Bewegung neu aufgebaut: Linse läuft von der alten Stelle und mit altem Schwung weiter (Weich in app.js)
    requestAnimationFrame(() => { const e = seg._erbe; seg._erbe = null; if (e && e.w) { Object.assign(L, e, { dragging: false }); ready = true; } sync(!e); draw(); });
    /* Finger (überarbeitet 12.12.2026): Ein TIPP bewegt die Linse nicht mehr sofort zum Finger. Vorher fuhr sie beim Tipp auf
       „Neu“ oder eine Gruppe quer durch die Leiste und wieder zurück, während schon das Blatt/die Gruppe aufging – die
       Bewegung brach mittendrin ab. Jetzt: Tipp = der Knopf drückt sich kurz ein (Feder); wird er dadurch die gewählte Seite,
       gleitet die Linse hin, ist er eine Aktion (Blatt, Gruppe öffnen), bleibt die Linse ruhig stehen.
       Erst wer den Finger über die Leiste ZIEHT, nimmt die Linse mit (wie bisher). */
    let pid = -1, x0 = 0, moved = false, n0 = null; const lx = e => e.clientX - seg.getBoundingClientRect().left;
    const down = (b, v) => { if (b) b.classList.toggle('qdown', v); };
    seg.addEventListener('pointerdown', e => { if (e.button > 0 || !size()) return; pid = e.pointerId; x0 = lx(e); moved = false; n0 = nearest(x0); down(n0, true); });
    seg.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const x = lx(e);
      if (!moved) { if (Math.abs(x - x0) < 8) return; moved = true; down(n0, false); L.dragging = true; }
      L.tx = Math.max(-8, Math.min(W + 8, x)); const n = nearest(L.tx); if (n) L.tw = n.offsetWidth; kick(); });
    /* Geister-Tipp (Fehler 12.12.2026, Chat-Leiste): Beim Finger schickt der Browser NACH dem Loslassen noch einen Klick an die
       Stelle – und zwar an das, was dann dort liegt. Wir handeln schon beim Loslassen: Öffnet das ein Blatt, traf der Klick
       den Schleier dahinter und schloss das Blatt sofort („+ tut nichts“); öffnete es eine Seite (Gruppe), traf er die neue
       Seite mitten im Übergang. Darum den nächsten echten Klick nach einem Finger-Tipp einmal schlucken (höchstens 600 ms). */
    const ghost = () => { const eat = ev => { if (!ev.isTrusted) return; ev.stopImmediatePropagation(); ev.preventDefault(); off(); };
      const off = () => { removeEventListener('click', eat, true); clearTimeout(t); }; const t = setTimeout(off, 600); addEventListener('click', eat, true); };
    const end = (e) => { if (e.pointerId !== pid) return; pid = -1; down(n0, false);
      if (e.type === 'pointercancel') { if (moved) { L.dragging = false; if (cur) { L.tx = ctr(cur); L.tw = cur.offsetWidth; } kick(); } return; } // Scrollen: nichts auslösen
      const n = moved ? nearest(L.tx) : n0; L.dragging = false;
      if (n && n !== cur) { if (e.pointerType !== 'mouse') ghost(); n.click(); }
      if (cur) { L.tx = ctr(cur); L.tw = cur.offsetWidth; }
      if (moved || n === cur) L.press(); kick(); };
    seg.addEventListener('pointerup', end); seg.addEventListener('pointercancel', end);
    // Die Klicks übernimmt end(); Tastatur (Enter) geht durch
    seg.addEventListener('click', e => { if (e.isTrusted && e.detail > 0) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  /* ================= Überall in der App (Wunsch 10.12.: „jeder Bereich“) =================
     A) Drücken: Licht blüht unter dem Finger auf, die Kante leuchtet kurz – auf jedem Knopf, jeder Zeile, Karte, jedem Chip.
     B) Auswahl-Listen (genau eins ist gewählt, z. B. „Für LEK 5 / Alles bisher / Nur Unsichere“, Design-Auswahl …):
        eine ruhige Glaslinse fließt mit Feder vom alten zum neuen Eintrag (dehnt sich in Bewegungsrichtung, staucht beim Ankommen).
     C) Was neu eingeschaltet wird (Chips, Häkchen): springt kurz mit Feder auf. */
  const on = () => document.body.classList.contains('q');
  // window.QSKIP: weitere Bereiche ohne Auswahl-Linse/Licht (der Chat setzt dort seine Blätter, Meldungen und den Kopf)
  const SKIP = el => el.closest('#tabs,#pv,.seg,.l3seg,.wsheet,.hwbox,.m .opt,.rsvp' + (window.QSKIP ? ',' + window.QSKIP : ''));
  const PRESS = '.pr,.btn,.chip,.qpick,.row,.drow,.dch,.glass[role=button],button';
  document.addEventListener('pointerdown', e => {
    if (!on() || e.button > 0) return; const el = e.target.closest(PRESS); if (!el || SKIP(el)) return;
    const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 16) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const fx = document.createElement('span'); fx.className = 'qfx'; const i = document.createElement('i'); const s = Math.max(r.width, r.height) * 1.5;
    i.style.cssText = `left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px;width:${s}px;height:${s}px`; fx.append(i); el.append(fx);
    setTimeout(() => fx.remove(), 900);
  }, true);

  // B) Auswahl-Linse
  const QS = { k: .075, d: .57 };   // etwas ruhiger als die Leiste (die bleibt vorn)
  function lensFor(par) {
    if (par._ql) { if (!par._ql.el.isConnected) par.append(par._ql.el); return par._ql; }
    if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
    const el = document.createElement('i'); el.className = 'qsel'; par.append(el);
    const L = par._ql = { el, x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0, tx: 0, ty: 0, tw: 0, th: 0, a: 0, ta: 0, run: false, hit: -1, r: '20px' };
    let zl = 0, rest = 0;   // 60er-Schritte wie überall: ein Schritt je Bild lief auf 120-Hz-Anzeigen doppelt so schnell
    const step = z => { rest = zl && z - zl < 200 ? rest + z - zl : STEP; zl = z; if (rest < STEP - 1) { requestAnimationFrame(step); return; }
      for (; rest >= STEP - 1; rest -= STEP) { for (const [p, v, t] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty'], ['w', 'vw', 'tw'], ['h', 'vh', 'th']]) { L[v] = L[v] * QS.d + (L[t] - L[p]) * QS.k; L[p] += L[v]; }
      L.a += (L.ta - L.a) * .2; }
      const sp = Math.min(.16, Math.hypot(L.vx, L.vy) * .01), ang = Math.abs(L.vy) > Math.abs(L.vx);   // Dehnung in Bewegungsrichtung
      let sx = ang ? 1 - sp * .5 : 1 + sp, sy = ang ? 1 + sp : 1 - sp * .5;
      if (L.hit >= 0) { const e = (performance.now() - L.hit) / 1000; if (e > .75) L.hit = -1; else { const q = (e < .1 ? Math.sin(e / .1 * Math.PI / 2) : Math.cos(2 * Math.PI * (e - .1) / .42) * Math.exp(-(e - .1) * 10)) * Math.min(1, (.75 - e) / .25); sx *= 1 + .03 * q; sy *= 1 - .05 * q; } }
      el.style.cssText = `left:${L.x}px;top:${L.y}px;width:${L.w}px;height:${L.h}px;opacity:${L.a};border-radius:${L.r};transform:scale(${sx},${sy})`;
      const moving = L.hit >= 0 || Math.abs(L.ta - L.a) > .01 || ['vx', 'vy', 'vw', 'vh'].some(v => Math.abs(L[v]) > .05) || Math.abs(L.tx - L.x) + Math.abs(L.ty - L.y) > .3;
      if (moving) requestAnimationFrame(step); else { L.run = false; zl = 0; }
    };
    L.kick = () => { if (!L.run) { L.run = true; requestAnimationFrame(step); } };
    return L;
  }
  function selGroups() {
    if (!on()) return;
    const pars = new Set(); document.querySelectorAll('.on').forEach(el => { const p = el.parentElement; if (p && p !== document.body && p.id !== 'pages' && !SKIP(el) && !['tab', 'chip', 'page', 'pr0'].some(c => el.classList.contains(c)) && el.offsetHeight > 20) pars.add(p); });
    // auch Listen, in denen gerade nichts gewählt ist (Linse blendet aus)
    document.querySelectorAll('.qsel').forEach(i => i.parentElement && pars.add(i.parentElement));
    pars.forEach(par => {
      const kids = [...par.children].filter(c => c.tagName !== 'I' || !c.classList.contains('qsel')), sel = kids.filter(c => c.classList.contains('on'));
      if (sel.length > 1 || (!sel.length && !par._ql)) return;
      const cls = (sel[0] || kids[0] || {}).classList; if (sel.length && kids.filter(c => c.classList[0] === cls[0]).length < 2) return;
      const L = lensFor(par), t = sel[0];
      if (!t) { L.ta = 0; L.kick(); par._qlast = null; return; }
      const nx = t.offsetLeft, ny = t.offsetTop, nw = t.offsetWidth, nh = t.offsetHeight, key = t.textContent;
      if (L.a < .05) { L.x = nx + nw * .04; L.y = ny + nh * .04; L.w = nw * .92; L.h = nh * .92; }   // erscheint: wächst aus dem Eintrag
      if (par._qlast !== key) L.hit = performance.now() + 260;   // kurz nach dem Ankommen staucht sie sich (wie die Leiste)
      par._qlast = key; L.tx = nx; L.ty = ny; L.tw = nw; L.th = nh; L.ta = 1; L.r = getComputedStyle(t).borderRadius; L.kick();
    });
  }
  // C) eingeschaltet → springt auf (gemerkt am Text, weil die Seiten neu zeichnen)
  const lastOn = new WeakMap();
  function pops() {
    if (!on()) return;
    document.querySelectorAll('.flow8,.chips,[data-qgrp]').forEach(par => {
      const now = new Set([...par.querySelectorAll('.on')].map(e => e.textContent)), before = lastOn.get(par);
      if (before) par.querySelectorAll('.on').forEach(e => { if (!before.has(e.textContent)) { e.classList.remove('qpop'); void e.offsetWidth; e.classList.add('qpop'); } });
      lastOn.set(par, now);
    });
    document.querySelectorAll('.on .ck').forEach(ck => { if (!ck._qp) { ck._qp = 1; if (ck.textContent.trim()) ck.classList.add('qpop'); } });
  }
  let qt = 0; const later = () => { if (qt) return; qt = requestAnimationFrame(() => { qt = 0; selGroups(); pops(); }); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });   // Seiten und Blätter (Einstellungen …)
  addEventListener('resize', later);

  const SEG = '.seg,.l3seg';   // .l3seg = Filter der Chatliste (Chat lädt diese Datei als app-glas.js)
  const scan = root => { if (!root.querySelectorAll) return; (root.matches && root.matches(SEG) ? [root] : []).concat([...root.querySelectorAll(SEG)]).forEach(attach); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)))).observe(document.documentElement, { childList: true, subtree: true });
  scan(document);
})();
