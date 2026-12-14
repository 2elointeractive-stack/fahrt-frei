/* Leiste unten (0.18.0, Vorschau vorschau-leiste.html abgenommen 10.12.2026):
   - Gel-Linse wie Android (TabBar.kt + LensTrack/GelShape/GelDraw in Liquid.kt), auf Canvas gezeichnet: Linse hebt sich beim
     Drücken, wird größer (1,14), vergrößert die Symbole darunter, dehnt sich mit dem Schwung, ein Gel-Tropfen zieht nach,
     beim Loslassen blüht Licht auf. Physik 1:1 aus Kotlin (dp = CSS-Pixel, 60 Schritte pro Sekunde).
   - Aussehen der Leiste kommt vom Design (html[data-bar], gesetzt in themes.js): vD Social, vB Glas, vC Kapsel,
     vE Polarlicht, vF Neon, vG Blase, vA Klassik. Keine eigene Einstellung.
   - Chat-Zahl als Gummi-Tropfen (siehe unten, Vorschau prototype/gummi.html).
   - Seitenwechsel wie in der App: neue Seite gleitet aus der Richtung herein, die alte weicht und blendet aus. */
'use strict';
(() => {
  /* ---------- LensTrack (Liquid.kt) ---------- */
  const L = { x: 0, vx: 0, w: 0, tx: 0, tw: 0, scale: 1, dragging: false, bx: 0, bvx: 0, lift: 0, lo: -1e9, hi: 1e9, amp: 1, pressAt: -1, pr: [0, 0, 1, 0] };
  const now = () => performance.now();
  L.press = () => { L.pressAt = now(); };
  function pressStep() {
    const pr = L.pr; pr[0] = 0; pr[1] = 0; pr[2] = 1; pr[3] = 0;
    if (L.pressAt < 0) return false;
    const e = (now() - L.pressAt) / 1000;
    if (e >= 0.75) { L.pressAt = -1; return false; }
    pr[0] = e < 0.1 ? Math.sin(e / 0.1 * Math.PI / 2) : Math.cos(2 * Math.PI * (e - 0.1) / 0.42) * Math.exp(-(e - 0.1) * 10);
    pr[1] = e < 0.09 ? 1 - Math.pow(1 - e / 0.09, 2) : Math.pow(Math.max(0, 1 - (e - 0.09) / 0.6), 1.6);
    pr[2] = 0.3 + 0.85 * (1 - Math.pow(1 - Math.min(1, e / 0.38), 3));
    pr[3] = Math.max(0, 1 - Math.abs(e - 0.3) / 0.18);
    return true;
  }
  function step() {
    const k = L.dragging ? 0.32 : 0.085, d = L.dragging ? 0.55 : 0.6, vmax = 30;
    L.vx = Math.max(-vmax, Math.min(vmax, L.vx * d + (L.tx - L.x) * k)); L.x += L.vx;
    const m = 4;
    if (L.x < L.lo) { L.x = L.lo - m * (1 - Math.exp(-(L.lo - L.x) / m)); if (L.vx < 0) L.vx *= 0.35; }
    if (L.x > L.hi) { L.x = L.hi + m * (1 - Math.exp(-(L.x - L.hi) / m)); if (L.vx > 0) L.vx *= 0.35; }
    L.bvx = L.bvx * 0.6 + (L.tx - L.bx) * (0.04 + 0.08 * (1 - L.amp)); L.bx += L.bvx;
    if (L.bx < L.lo - m) L.bx = L.lo - m; if (L.bx > L.hi + m) L.bx = L.hi + m;
    L.w += (L.tw - L.w) * 0.25;
    const sT = L.dragging ? 1 + 0.14 * L.amp : 1; L.scale += (sT - L.scale) * 0.2;
    const lt = Math.min(1, Math.abs(L.tx - L.x) / 30 + Math.abs(L.vx) / 3 + Math.abs(L.tx - L.bx) / 45 + (L.dragging ? 1 : 0));
    L.lift += (lt - L.lift) * (lt > L.lift ? 0.3 : 0.09);
    const pressing = pressStep();
    return pressing || Math.abs(L.tx - L.x) > 0.05 || Math.abs(L.vx) > 0.05 || Math.abs(L.tx - L.bx) > 0.3 || Math.abs(L.bvx) > 0.05 ||
      Math.abs(L.tw - L.w) > 0.3 || Math.abs(L.scale - sT) > 0.002 || L.lift > 0.003;
  }
  const jump = (x, w) => { L.x = L.tx = L.bx = x; L.bvx = 0; L.w = L.tw = w; L.vx = 0; };

  /* ---------- GelShape: zwei abgerundete Rechtecke, weich vereinigt (smooth-min), spaltenweise abgetastet ---------- */
  const G = {};
  const sd = (px, py, cx, cy, w, h, r) => { const qx = Math.abs(px - cx) - w / 2 + r, qy = Math.abs(py - cy) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  function field(x, y) {
    const a = sd(x, y, G.aX, G.aY, G.aW, G.aH, G.aR); if (!G.hasB) return a;
    const b = sd(x, y, G.bX, G.aY, G.bW, G.bH, G.bR); if (G.bK <= 0.01) return Math.min(a, b);
    const hh = Math.max(G.bK - Math.abs(a - b), 0) / G.bK; return Math.min(a, b) - hh * hh * G.bK * 0.25;
  }
  function half(x, maxH) { if (field(x, G.aY) > 0) return -1; let lo = 0, hi = maxH; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (field(x, G.aY - m) <= 0) lo = m; else hi = m; } return lo; }
  function edge(xa, xb) { let lo = xa, hi = xb; const inLo = field(lo, G.aY) <= 0; for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if ((field(m, G.aY) <= 0) === inLo) lo = m; else hi = m; } return (lo + hi) / 2; }
  function rr(p, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); }
  function build(ax, ay, aw, ah, ar, hb, bx, bw, bh, br, bk, st) {
    Object.assign(G, { aX: ax, aY: ay, aW: aw, aH: ah, aR: Math.min(ar, aw / 2, ah / 2), hasB: hb, bX: bx, bW: bw, bH: bh, bR: Math.min(br, bw / 2, bh / 2), bK: bk });
    const p = new Path2D();
    // G.c = nur die Linse selbst: daran hängen Verläufe/Glanz/Kante, sonst springen sie beim Verschmelzen (Glitch 10.12.2026)
    G.c = [ax - aw / 2, ay - ah / 2, ax + aw / 2, ay + ah / 2]; st *= .5;
    if (!hb) { rr(p, ax - aw / 2, ay - ah / 2, aw, ah, G.aR); G.b = G.c; return p; }
    const x0 = Math.min(ax - aw / 2, bx - bw / 2) - 2, x1 = Math.max(ax + aw / 2, bx + bw / 2) + 2, maxH = Math.max(ah, bh) / 2 + bk;
    let xs = [], hs = [], inside = false, top = 1e9, bot = -1e9, l = 1e9, r = -1e9;
    // weiche Kurve durch die Abtastpunkte (statt Vieleck)
    const flush = () => { const n = xs.length, e = n - 1;
      if (n >= 3) { p.moveTo(xs[0], ay); p.lineTo((xs[0] + xs[1]) / 2, ay - hs[1] / 2);
        for (let i = 1; i < e; i++) p.quadraticCurveTo(xs[i], ay - hs[i], (xs[i] + xs[i + 1]) / 2, ay - (hs[i] + hs[i + 1]) / 2);
        p.lineTo(xs[e], ay); p.lineTo((xs[e] + xs[e - 1]) / 2, ay + hs[e - 1] / 2);
        for (let i = e - 1; i >= 1; i--) p.quadraticCurveTo(xs[i], ay + hs[i], (xs[i] + xs[i - 1]) / 2, ay + (hs[i] + hs[i - 1]) / 2);
        p.closePath(); }
      else if (n === 2) { p.moveTo(xs[0], ay); p.lineTo(xs[1], ay - hs[1]); p.lineTo(xs[1], ay + hs[1]); p.closePath(); }
      xs = []; hs = []; };
    const add = (x, h) => { xs.push(x); hs.push(h); l = Math.min(l, x); r = Math.max(r, x); top = Math.min(top, ay - h); bot = Math.max(bot, ay + h); };
    for (let x = x0; x <= x1; x += st) {
      const hv = half(x, maxH);
      if (hv >= 0) { if (!inside) { add(edge(x - st, x), 0); inside = true; } add(x, hv); }
      else if (inside) { add(edge(x - st, x), 0); flush(); inside = false; }
    }
    if (inside) { add(x1, 0); flush(); }
    G.b = [l, top, r, bot]; return p;
  }
  /* Linse mit nachlaufendem Tropfen (wie GelShape.lens in Liquid.kt): Der Tropfen bleibt über einen dünner werdenden Hals
     verbunden – vorher riss er ab und schnappte beim Zurückkommen sichtbar an (Glitch 10.12.2026) */
  const tailGapOk = (d, aW, aH) => { const f = Math.max(0, 1 - d / (0.87 * aW)), bH = aH * (0.4 + 0.6 * f), bW = Math.max(bH, aW * (0.22 + 0.78 * f));
    return d - aW / 2 - bW / 2 <= 0.35 * (0.29 * aH * Math.min(1, d / (0.26 * aW))); };
  function lensShape(x, bx, aY, aW, aH, rad, st) {
    const d0 = Math.abs(x - bx);
    if (d0 <= st * 0.25) return build(x, aY, aW, aH, rad, false, 0, 0, 0, 0, 0, st);
    let lo = 0, hi = 1.2 * aW; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (tailGapOk(m, aW, aH)) lo = m; else hi = m; }
    const k = 0.6 * lo, d = d0 <= k ? d0 : k + (lo - k) * Math.tanh((d0 - k) / (lo - k));
    const f = Math.max(0, 1 - d / (0.87 * aW)), bH = aH * (0.4 + 0.6 * f), bW = Math.max(bH, aW * (0.22 + 0.78 * f)), bK = 0.29 * aH * Math.min(1, d / (0.26 * aW));
    return build(x, aY, aW, aH, rad, true, x + (bx < x ? -d : d), bW, bH, rad, bK, st);
  }

  /* ---------- Zeichnen (GelDraw) – je Variante etwas anders ---------- */
  const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim();
  const V = () => document.documentElement.dataset.bar || 'vD';
  let cv, ctx, bar, dpr = 1;
  function setup() {
    bar = Tabs.bar; cv = document.createElement('canvas'); cv.id = 'gel'; bar.insertBefore(cv, bar.firstChild); ctx = cv.getContext('2d');
    const st = document.createElement('style');
    st.textContent = `#tabs .lens{opacity:0!important}#gel{position:absolute;left:-30px;top:-30px;z-index:1;pointer-events:none}
      #tabs .tab svg{transition:none}
      .page.dirR .in{transform:translateX(26px)}.page.dirL .in{transform:translateX(-26px)}
      .page.pghost{display:block}.pghost{position:absolute;inset:0;pointer-events:none;z-index:0;transition:opacity .24s cubic-bezier(.2,.9,.25,1),transform .24s cubic-bezier(.2,.9,.25,1)}`;
    document.head.append(st);
    size(); addEventListener('resize', () => setTimeout(size, 50));
    { let s0 = ''; new ResizeObserver(() => { const k = bar.clientWidth + 'x' + bar.clientHeight; if (k !== s0) { s0 = k; setTimeout(size, 0); } }).observe(bar); }   // Leistenform/Breite geändert
  }
  function size() { dpr = devicePixelRatio || 1; const w = bar.clientWidth + 60, h = bar.clientHeight + 60; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; sync(true); paint(); }
  /* Sitz der Linse (14.12.2026): Das Ziel kommt immer frisch aus dem gewählten Reiter (Tabs.sel) und den aktuellen Maßen. Früher wurde es
     nur einmal gemerkt – nach dem Loslassen stand es auf dem Finger, nach einer neuen Ausmessung (Schrift, Drehen) oder bei offenem Chat
     auf dem falschen Platz. snap = ohne Bewegung hinsetzen. */
  function sync(snap) { const i = Math.max(0, Math.min(Tabs.tabs.length - 1, Tabs.sel ?? Tabs.tabOf(App.cur))); L.lo = ctr(0); L.hi = ctr(Tabs.tabs.length - 1);
    if (snap && !L.dragging) jump(ctr(i), Tabs.W[i]); else if (!L.dragging) { L.tx = ctr(i); L.tw = Tabs.W[i]; } }
  const ctr = (i) => Tabs.L[i] + Tabs.W[i] / 2;
  const rgba = (c, a) => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const m = getComputedStyle(d).color.match(/[\d.]+/g); d.remove(); return `rgba(${m[0]},${m[1]},${m[2]},${a})`; };
  let accC = '', accRGB = (a) => '';
  function paint() {
    if (!ctx) return;
    const v = V(), W = cv.width / dpr, H = cv.height / dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const acc = css('--accent') || '#f0a070'; if (acc !== accC) { accC = acc; const base = rgba(acc, 1); accRGB = (a) => base.replace(/[\d.]+\)$/, a + ')'); }
    const bh = bar.clientHeight, cy = 30 + bh / 2;
    // je Stil: Linse in der Leiste (A) oder darüber stehend; F = Neon-Rand, G = runde Blase
    const tall = v !== 'vA', inner = 6, neon = v === 'vF', bubble = v === 'vG', grad = v === 'vD';
    const lh = bubble ? bh + 10 : tall ? bh + (grad ? 14 : neon ? 8 : 18) : bh - 2 * inner, rad0 = tall ? 32 : 24;
    // GelDraw.draw
    const sc = L.scale, lift = Math.min(1, L.lift), sq = L.pr[0], stv = Math.min(0.42 * L.amp, Math.abs(L.vx) * 0.03 * L.amp);
    const aW = (bubble ? Math.min(L.w, lh) : L.w) * sc * (1 + stv) * (1 + 0.06 * sq), aH = lh * sc * (1 - stv * 0.45) * (1 - 0.07 * sq), aY = cy - 2 * lift, rad = rad0 * sc;
    const X = L.x + 30, BX = L.bx + 30, dist = Math.abs(L.x - L.bx);
    const p = lensShape(X, BX, aY, aW, aH, rad, 2);
    const [gl, gt, gr, gb] = G.c, bw = gr - gl, bhh = gb - gt, pl = L.pr[1], rf = L.pr[2], flash = L.pr[3];   // G.c: springt nicht beim Verschmelzen
    // Schatten unter dem Glas (in D immer ein farbiges Leuchten)
    ctx.save();
    if (grad) { ctx.shadowColor = accRGB(0.55); ctx.shadowBlur = 22; ctx.shadowOffsetY = 8; }
    else if (neon) { ctx.shadowColor = accRGB(0.9); ctx.shadowBlur = 16 + 10 * lift + 14 * pl0(); ctx.shadowOffsetY = 0; }
    else { ctx.shadowColor = `rgba(0,0,0,${(tall ? 0.32 : 0.3) * Math.max(lift, tall ? 0.55 : 0)})`; ctx.shadowBlur = 14 * Math.max(lift, tall ? 0.7 : 0); ctx.shadowOffsetY = 5 * Math.max(lift, tall ? 0.8 : 0); }
    // Körper
    if (grad) { const g = ctx.createLinearGradient(gl, gt, gr, gb); g.addColorStop(0, acc); g.addColorStop(1, css('--a2') || '#ff4fa0'); ctx.fillStyle = g; ctx.fill(p); }
    else if (neon) { ctx.fillStyle = accRGB(0.13 + 0.07 * lift); ctx.fill(p); ctx.lineWidth = 2; ctx.strokeStyle = accRGB(0.95); ctx.stroke(p); }
    else if (tall && document.documentElement.dataset.theme === 'light') { ctx.fillStyle = accRGB(0.14 + 0.06 * lift); ctx.fill(p); ctx.lineWidth = 1; ctx.strokeStyle = accRGB(0.3); ctx.stroke(p); }
    else { ctx.fillStyle = tall ? `rgba(255,255,255,${0.1 + 0.06 * lift})` : accRGB(0.14 * (1 - 0.3 * lift)); ctx.fill(p); }   // Designfarbe bleibt beim Gleiten (11.12.2026)
    ctx.restore();
    if (neon) { paintIcons(sc, lift); return; }   // Neon: nur leuchtender Rand, kein Glasglanz
    if (!grad) { ctx.fillStyle = `rgba(255,255,255,${0.09 * lift})`; ctx.fill(p); if (tall) { ctx.fillStyle = accRGB(0.06 * (1 - 0.3 * lift)); ctx.fill(p); } }
    // Glanz von oben
    const gg = ctx.createLinearGradient(0, gt, 0, gb); gg.addColorStop(0, 'rgba(255,255,255,.22)'); gg.addColorStop(0.45, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,.12)');
    ctx.globalAlpha = Math.min(1, 0.6 + 0.4 * lift + 0.5 * flash * pl); ctx.fillStyle = gg; ctx.fill(p); ctx.globalAlpha = 1;
    // Licht: beim Gleiten in Bewegungsrichtung, beim Drücken blüht es auf
    const spd = Math.max(-1, Math.min(1, L.vx / (3.5 * Math.max(1, bw) / 60))), glv = 0.2 * lift * Math.abs(spd) + 0.8 * pl;
    if (glv > 0.004) { const kk = pl > 0 ? rf : 1, cx = X + spd * bw * 0.25, cyy = (gt + gb) / 2 - bhh * 0.1, rx = Math.max(1, bw * 0.5 * kk), ry = Math.max(1, bhh * 0.6 * kk);
      ctx.save(); ctx.clip(p); ctx.translate(cx, cyy); ctx.scale(rx, ry);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(0.45, 'rgba(234,244,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = Math.min(1, glv); ctx.fillStyle = rg; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
    // Lichtkante: oben links / unten rechts heller
    if (!tall) { ctx.lineWidth = 1; ctx.strokeStyle = accRGB(0.28 * (1 - 0.45 * lift)); ctx.stroke(p); }
    const eg = ctx.createLinearGradient(gl, gt, gl + bw * 0.25, gb);
    eg.addColorStop(0, 'rgba(255,255,255,.98)'); eg.addColorStop(0.38, 'rgba(255,255,255,.35)'); eg.addColorStop(0.62, 'rgba(255,255,255,.31)'); eg.addColorStop(1, 'rgba(255,255,255,.88)');
    ctx.globalAlpha = Math.min(1, (tall ? 0.7 : 0.4) * (1 - lift) + lift * Math.min(1, 0.75 + 0.3 * lift) + 0.3 * flash * pl);
    ctx.lineWidth = 1.4 + flash * pl; ctx.strokeStyle = eg; ctx.stroke(p); ctx.globalAlpha = 1;
    paintIcons(sc, lift);
  }
  const pl0 = () => L.pr[1];
  /* Symbole unter der Linse: vergrößert (Lupe) und leicht angehoben */
  function paintIcons(sc, lift) {
    Tabs.tabs.forEach((t, i) => { const c = ctr(i), f = Math.max(0, 1 - Math.abs(c - L.x) / Math.max(1, L.w * 0.9)), s = 1 + (sc - 1) * f, ty = -2 * lift * f;
      const svg = t.querySelector('svg'); if (svg && !t.classList.contains('pop')) svg.style.transform = `translateY(${ty}px) scale(${s})`; });
    gPaint();   // Chat-Zahl wandert mit dem Symbol
  }

  /* ---------- Chat-Zahl „Gummi“ (Vorschau prototype/gummi.html, abgenommen 10.12.2026; wie Gummi in TabBar.kt) ----------
     Neue Nachricht: die Zahl wird wie Gummi schräg nach unten gezogen (am Chat-Symbol vorbei, nicht hinein), ein Hals spannt
     sich, kurz vor dem Loslassen zittert sie. Losgelassen schnellt sie zurück, der Hals zieht sich zusammen; schießt der Kopf
     nach oben über, lösen sich unten kleine Tropfen, die sich wieder sammeln – erst dann steigt die neue Ziffer.
     Gelesen: kurzes Zupfen, Ziffer sinkt. 0: kurz aufblähen, dann zusammenziehen. Viele Nachrichten schnell = EIN Ablauf.
     Alles ist EIN Feld (Metaballs, pro Bildpunkt) auf einer eigenen kleinen Leinwand über dem Reiter; gemalt wird nur, wenn
     sich etwas bewegt hat. Solange etwas ungelesen ist, wabbelt die Zahl alle 5,2 s leise. */
  const chatTab = () => (typeof Tabs !== 'undefined' && Tabs.tabs) ? Tabs.tabs[4] : null;
  const gst = document.createElement('style');
  gst.textContent = '#gum{position:absolute;left:0;top:0;width:70px;height:76px;z-index:4;pointer-events:none}';
  document.head.append(gst);
  const GR = 8.5, GBH = 17, GRED = [255, 59, 107];
  const gClamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const gSmooth = (a, b, x) => { const t = gClamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const gEase = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const gReduce = () => typeof reduce !== 'undefined' && reduce;
  const GS = {
    n: 0, txt: '', old: '', roll: 1, rollUp: true, pendingTxt: null, after: null,
    hx: 0, hy: 0, vx: 0, vy: 0,                 // Kopf relativ zum Ruhepunkt (px)
    s: 0, vs: 0, sT: 0,                         // Größe (Feder)
    tie: 0, beads: [],                          // Gummi-Hals (nur beim Ziehen) und abgerissene Tropfen
    m: [{ a: 0, v: 0, p: 0, k: .12, d: .9, w: .06 }, { a: 0, v: 0, p: 1.3, k: .17, d: .89, w: -.08 }, { a: 0, v: 0, p: 2.1, k: .23, d: .88, w: .1 }],
    ux: 0, uy: -1, script: null, flick: 0, popIn: 0, dirty: true,
  };
  const gLabel = (n) => n > 99 ? '99+' : String(n);
  function gWob(f) { GS.m[0].v += .045 * f; GS.m[1].v += (Math.random() - .5) * .06 * f; GS.m[2].v += (Math.random() - .5) * .04 * f; }
  function gSetRoll(t, up) { if (t === GS.txt) return; GS.old = GS.txt; GS.txt = t; GS.roll = 0; GS.rollUp = up; }
  /** Gummi ziehen: Hals spannt sich, kurz vor dem Loslassen leichtes Zittern */
  function gPull(dx, dy, ms, after) {
    GS.after = after; const x0 = GS.hx, y0 = GS.hy; let t = 0;
    GS.script = () => {
      t = Math.min(1, t + 1000 / 60 / ms); const e = gEase(t);
      const tr = gSmooth(.6, 1, t) * .45 * Math.sin(t * 70);
      const nx = x0 + (dx - x0) * e - dy * .03 * tr, ny = y0 + (dy - y0) * e + dx * .03 * tr;
      GS.vx = nx - GS.hx; GS.vy = ny - GS.hy; GS.hx = nx; GS.hy = ny;
      GS.tie = Math.max(GS.tie, gSmooth(0, .25, t));
      if (t >= 1) { GS.script = null; gRelease(GS.after); }
    };
  }
  /** Loslassen: Kopf schnellt zurück; weit gezogen lösen sich beim Hochschnellen kleine Tropfen */
  function gRelease(txt) {
    GS.script = null;
    GS.flick = Math.hypot(GS.hx, GS.hy) > 14 ? 2 : 0;
    GS.vx *= .3; GS.vy = GS.vy * .3 - 1.2;
    GS.pendingTxt = txt; gWob(.9);
  }
  function gChange(n) {
    const o = GS.n; n = Math.max(0, n); if (n === o) return; GS.n = n;
    if (gReduce()) {   // ohne Animationen: sofort
      Object.assign(GS, { script: null, pendingTxt: null, after: null, beads: [], popIn: 0, flick: 0, tie: 0, hx: 0, hy: 0, vx: 0, vy: 0, vs: 0,
        txt: gLabel(n), old: '', roll: 1, sT: n > 0 ? 1 : 0, s: n > 0 ? 1 : 0, dirty: true });
      GS.m.forEach(q => { q.a = 0; q.v = 0; }); gPaint(); return;
    }
    if (n > 0 && (GS.sT === 0 || GS.popIn > 0)) {          // erste: wächst an Ort und Stelle, federt nach
      const back = GS.popIn > 0; GS.popIn = 0;
      GS.txt = gLabel(n); GS.old = ''; GS.roll = 1; GS.sT = 1; if (!back) GS.vs = .06; GS.pendingTxt = null; gWob(1.4);
    } else if (GS.script || GS.pendingTxt) {               // läuft schon: nicht neu starten, nur Ziel + kleiner Zupfer
      const tgt = { t: gLabel(n), up: n > o };
      if (GS.script) GS.after = tgt; else GS.pendingTxt = tgt;
      GS.vy += 1.1; GS.vx += .4; gWob(.7);
    } else if (n > o) gPull(11, 24, 560, { t: gLabel(n), up: true });    // weitere: Gummi + Sammeln, dann neue Ziffer
    else if (n > 0) gPull(3, 8, 230, { t: gLabel(n), up: false });       // gelesen: kurzes Zupfen, Ziffer sinkt
    else { GS.script = null; GS.vs += .1; GS.popIn = 7; GS.pendingTxt = null; }   // alles gelesen: aufblähen, dann zusammenziehen (im Bildtakt)
    GS.dirty = true; gKick();
  }
  /** ein 60er-Schritt; true, solange sich noch etwas bewegt */
  function gStep() {
    if (GS.script) GS.script();
    else {
      const ovx = GS.vx, ovy = GS.vy;
      GS.vx = (GS.vx - GS.hx * .105) * .8; GS.vy = (GS.vy - GS.hy * .105) * .8;
      GS.hx += GS.vx; GS.hy += GS.vy;
      const acc = Math.hypot(GS.vx - ovx, GS.vy - ovy); if (acc > .35) gWob(acc * .055);
      GS.tie = Math.max(0, GS.tie - .06);                          // Hals zieht sich mit dem Kopf zusammen
    }
    const hx = GS.hx, hy = GS.hy;
    if (GS.flick && !GS.script && hy < -1.5 && GS.vy < -.4) {     // Kopf schießt über: unten lösen sich Tropfen
      const Rh = GR * GS.s;
      for (let i = 0; i < GS.flick; i++) GS.beads.push({ x: hx + (i ? -2.5 : 2), y: hy + Rh + 2.6 + i * 4.2, vx: GS.vx * .2, vy: GS.vy * (.25 - .1 * i), r: 2.6 - .5 * i, rT: 2.6 - .5 * i, k: 1 });
      GS.flick = 0;
    }
    for (const b of GS.beads) {   // laufen zum Kopf und verschmelzen weich (fast kritisch gedämpft)
      b.r += (b.rT - b.r) * .3;
      b.vx = b.vx * .72 + (hx - b.x) * .08; b.vy = b.vy * .72 + (hy - b.y) * .08;
      b.x += b.vx; b.y += b.vy;
      const dist = Math.hypot(hx - b.x, hy - b.y); b.k = gSmooth(1.5, 7, dist);
      if (dist < 1.2) { b.dead = true; GS.vy += .25; gWob(.25); }
    }
    GS.beads = GS.beads.filter(b => !b.dead);
    // erst wenn alles gesammelt ist und der Kopf fast ruht: neue Ziffer steigt
    if (GS.pendingTxt && !GS.beads.length && !GS.script && Math.hypot(GS.hx, GS.hy) < 2.5 && Math.hypot(GS.vx, GS.vy) < .8) {
      GS.flick = 0; gSetRoll(GS.pendingTxt.t, GS.pendingTxt.up); GS.pendingTxt = null; GS.vy -= .9; gWob(.6); }
    if (GS.popIn > 0 && --GS.popIn === 0) { GS.sT = 0; gWob(1.5); }
    GS.vs = (GS.vs + (GS.sT - GS.s) * .13) * .76; GS.s += GS.vs; if (GS.sT === 0 && GS.s < .02 && Math.abs(GS.vs) < .01) { GS.s = 0; GS.vs = 0; }
    let e = 0;
    for (const q of GS.m) { q.v = (q.v - q.a * q.k) * q.d; q.a += q.v; q.p += q.w; e += Math.abs(q.a) + Math.abs(q.v); }
    if (GS.roll < 1) GS.roll = Math.min(1, GS.roll + 1 / 60 / .45);
    const tx = GS.vx + GS.hx * .12, ty = GS.vy + GS.hy * .12, l = Math.hypot(tx, ty);
    if (l > .04) { GS.ux += (tx / l - GS.ux) * .3; GS.uy += (ty / l - GS.uy) * .3; const k = Math.hypot(GS.ux, GS.uy) || 1; GS.ux /= k; GS.uy /= k; }
    const mv = !!GS.script || GS.beads.length > 0 || !!GS.pendingTxt || GS.popIn > 0 || GS.roll < 1 || GS.tie > 0 ||
      Math.abs(GS.hx) + Math.abs(GS.hy) + Math.abs(GS.vx) + Math.abs(GS.vy) > .02 || Math.abs(GS.sT - GS.s) + Math.abs(GS.vs) > .002 || (GS.s > 0 && e > .0006);
    if (mv) GS.dirty = true;
    return mv;
  }
  /* Feld: jeder Bildpunkt fragt „wie voll ist es hier?“ – ab 1 = Tropfen; Kopf, Hals, Rest und Tropfen fließen nahtlos ineinander.
     Koordinaten in px relativ zum Ruhepunkt; Leinwand 70 × 76 px ab (−30, −30), fx/fy = Rest bis zum ganzen Gerätepixel */
  function gField(data, pw, ph, z, bw, RING, fx, fy) {
    const hx = GS.hx, hy = GS.hy, d = Math.hypot(hx, hy);
    const sp = Math.hypot(GS.vx, GS.vy), st = Math.min(.3, sp * .028) + Math.min(.2, d * .0045);
    const ux = GS.ux, uy = GS.uy, ka = 1 / (1 + st), kb = 1 / (1 - .42 * st);
    const Rh = GR * GS.s * (1 - Math.min(.14, d * .0045)), Lc = Math.max(0, (bw - GBH) / 2) * GS.s;
    const soft = (a) => .07 * Math.tanh(a / .07);   // Wellen weich begrenzt (nie Beulen)
    const a0 = soft(GS.m[0].a), a1 = soft(GS.m[1].a), a2 = soft(GS.m[2].a), p0 = GS.m[0].p, p1 = GS.m[1].p, p2 = GS.m[2].p;
    const tie = GS.tie * gSmooth(2, 9, d);
    const ra = GR * .44 * GS.s * tie * (1 - .3 * gSmooth(10, 26, d)), rs = 1.85 * Math.sqrt(10 / Math.max(10, d)) * GS.s * tie;
    const sx = hx, sy = hy, sl2 = sx * sx + sy * sy || 1;
    const beads = GS.beads.map(b => [b.x, b.y, b.r * (b.k ?? 1)]);
    const ringW = 3.2, aa = z;
    for (let py = 0; py < ph; py++) {
      const y = -30 + (py + .5 - fy) / z;
      for (let px = 0; px < pw; px++) {
        const x = -30 + (px + .5 - fx) / z;
        let f = 0;
        if (Rh > .05) {   // Kopf: Kapsel, entlang der Bewegung gedehnt, Rand wellt sich
          const qx = x - hx, qy = y - hy, a = (qx * ux + qy * uy) * ka, b = (-qx * uy + qy * ux) * kb;
          const lx = a * ux - b * uy, ly = a * uy + b * ux;
          const cx = Math.max(Math.abs(lx) - Lc, 0), dd = cx * cx + ly * ly;
          const th = Math.atan2(ly, lx);
          const rw = Rh * (1 + a0 * Math.cos(2 * th + p0) + a1 * Math.cos(3 * th + p1) + a2 * Math.cos(4 * th + p2));
          f += rw * rw / Math.max(dd, 1e-4);
        }
        if (tie > .01) {   // Rest am Ruhepunkt + Hals (dünner, je länger)
          f += ra * ra / Math.max(x * x + y * y, 1e-4);
          const t = gClamp((x * sx + y * sy) / sl2, 0, 1), ex = x - sx * t, ey = y - sy * t;
          f += rs * rs / Math.max(ex * ex + ey * ey, 1e-4) * gSmooth(0, .15, t) * gSmooth(1, .85, t);
        }
        for (let i = 0; i < beads.length; i++) { const bx = x - beads[i][0], by = y - beads[i][1], r = beads[i][2]; f += r * r / Math.max(bx * bx + by * by, 1e-4); }
        const k = (py * pw + px) * 4;
        if (f < .3) { data[k + 3] = 0; continue; }
        const s = 1 / Math.sqrt(f);   // ≈ Abstand zum Rand in „Radien“ (1 = Kante)
        const fa = gClamp((1 - s) * GR * aa + .5, 0, 1);
        const ga = gClamp((1 + ringW / GR - s) * GR * aa + .5, 0, 1);
        const al = fa + (1 - fa) * ga;
        if (al <= 0) { data[k + 3] = 0; continue; }
        const wr = fa / al, wg = 1 - wr;
        data[k] = GRED[0] * wr + RING[0] * wg; data[k + 1] = GRED[1] * wr + RING[1] * wg; data[k + 2] = GRED[2] * wr + RING[2] * wg; data[k + 3] = al * 255;
      }
    }
  }
  // Rand in der Farbe der Leiste (deckend), je Stil wie barFill in TabBar.kt; Klassik/Glas/Kapsel: Seitenhintergrund
  let gRingK = '', gRingV = [12, 10, 22];
  function gRing() {
    const de = document.documentElement, v = V(), light = de.dataset.theme === 'light', k = v + '|' + light + '|' + (de.dataset.design || '');
    if (k !== gRingK) {
      gRingK = k;
      if (v === 'vD' || v === 'vG') gRingV = light ? [255, 255, 255] : v === 'vG' ? [20, 16, 34] : [12, 10, 22];
      else if (v === 'vE') gRingV = [14, 12, 26];
      else if (v === 'vF') gRingV = [6, 6, 12];
      else gRingV = rgba(css('--bg') || '#2a2340', 1).match(/[\d.]+/g).slice(0, 3).map(Number);
    }
    return gRingV;
  }
  let gc = null, gx = null, gimg = null, gKey = '', gFam = '';
  function gPaint() {
    const tab = chatTab(); if (!tab || !Tabs.bar) return;
    if (!gc || !gc.isConnected) { gc = document.createElement('canvas'); gc.id = 'gum'; gc.setAttribute('aria-hidden', 'true'); Tabs.bar.append(gc); gx = gc.getContext('2d'); gimg = null; gKey = ''; }
    if (GS.s < .01 && !GS.beads.length) { if (gc.style.display !== 'none') gc.style.display = 'none'; return; }
    gc.style.display = '';
    // Ruhepunkt = Mitte einer einstelligen Zahl (linke Kante Symbolmitte + 5 px, Mitte 5,5 px unter Symboloberkante)
    const ic = tab.querySelector('svg'); if (!ic) return;
    const br = Tabs.bar.getBoundingClientRect(), r = ic.getBoundingClientRect(), ih = ic.clientHeight || r.height;
    const rx = (r.left + r.right) / 2 - br.left + 5 + 8.5, ry = (r.top + r.bottom) / 2 - ih / 2 - br.top + 5.5;
    const dpr = devicePixelRatio || 1, pw = Math.ceil(70 * dpr), ph = Math.ceil(76 * dpr);
    if (!gimg || gc.width !== pw || gc.height !== ph) { gc.width = pw; gc.height = ph; gimg = gx.createImageData(pw, ph); gKey = ''; }
    const x0 = rx - 30, y0 = ry - 30, ox = Math.floor(x0 * dpr) / dpr, oy = Math.floor(y0 * dpr) / dpr;
    const fx = Math.round((x0 - ox) * dpr * 8) / 8, fy = Math.round((y0 - oy) * dpr * 8) / 8;   // auf ganze Gerätepixel, Rest ins Feld
    gc.style.transform = `translate(${ox}px,${oy}px)`;
    if (!gFam) gFam = getComputedStyle(tab).fontFamily || 'system-ui,sans-serif';
    gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.font = `700 10.5px ${gFam}`;
    const bw = Math.max(GBH, Math.max(gx.measureText(GS.txt).width, GS.roll < 1 ? gx.measureText(GS.old).width : 0) + 10);
    const ring = gRing(), key = `${bw}|${ring}|${fx}|${fy}|${dpr}`;
    if (!GS.dirty && key === gKey) return;   // nichts bewegt: Bild bleibt
    GS.dirty = false; gKey = key;
    gField(gimg.data, pw, ph, dpr, bw, ring, fx, fy); gx.putImageData(gimg, 0, 0);
    if (GS.s < .3) return;
    // Ziffer reitet auf dem Kopf, nur innerhalb des Tropfens sichtbar; steigt (mehr) oder sinkt (weniger)
    gx.save(); gx.translate(30 + fx / dpr + GS.hx, 30 + fy / dpr + GS.hy);
    const sc = Math.min(1, GS.s); gx.scale(sc, sc);
    gx.beginPath(); if (gx.roundRect) gx.roundRect(-bw / 2 + 1, -GR + 1, bw - 2, GBH - 2, GR - 1); else gx.rect(-bw / 2 + 1, -GR + 1, bw - 2, GBH - 2); gx.clip();
    const dd = 13 * (GS.rollUp ? 1 : -1), t = GS.roll, e = t >= 1 ? 1 : 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
    const a = gClamp((GS.s - .3) / .4, 0, 1);
    gx.textAlign = 'center'; gx.fillStyle = `rgba(255,255,255,${a})`; gx.fillText(GS.txt, 0, 3.8 + dd * (1 - e));
    // alte Ziffer gleitet ganz hinaus und blendet aus – immer 13 px Abstand, nie übereinander
    if (t < 1) { gx.fillStyle = `rgba(255,255,255,${a * (1 - gSmooth(.3, .7, t))})`; gx.fillText(GS.old, 0, 3.8 - dd * e); }
    gx.restore();
  }
  let gRun = false;
  function gKick() { if (gRun) return; gRun = true; let acc = 0, last = performance.now();
    const f = (t) => { acc = Math.min(acc + t - last, 100); last = t; let m = true; while (acc >= 1000 / 60) { m = gStep(); acc -= 1000 / 60; } gPaint();
      if (m) requestAnimationFrame(f); else gRun = false; };   // ruhig: Takt hält an
    requestAnimationFrame(f); }
  onUnread = function (n) {
    n = Math.max(0, n | 0); Store.set('unread', n);
    const tab = chatTab();
    if (tab) {   // Zahl für Bildschirmleser im Namen des Reiters
      if (!tab.dataset.lbl) tab.dataset.lbl = tab.getAttribute('aria-label') || 'Chat';
      tab.setAttribute('aria-label', n > 0 ? `${tab.dataset.lbl}, ${n > 99 ? 'über 99' : n} ungelesen` : tab.dataset.lbl);
      const old = tab.querySelector('.badge'); if (old) old.remove();
    }
    gChange(n);
  };
  // solange etwas ungelesen ist: alle 5,2 s leises Nachwabbeln
  setInterval(() => { if (GS.sT && !GS.script && !GS.beads.length && !document.hidden && !gReduce()) { GS.vy -= 1.1; gWob(.9); GS.dirty = true; gKick(); } }, 5200);

  /* ---------- Takt: Physik immer in 60er-Schritten ---------- */
  let running = false, last = 0, acc = 0, alt = null;
  const lies = () => [L.x, L.vx, L.bx, L.w, L.scale, L.lift], setz = a => { [L.x, L.vx, L.bx, L.w, L.scale, L.lift] = a; };
  function frame(t) {
    acc = Math.min(acc + (t - last), 100); last = t; let moving = true;
    sync();
    while (acc >= 1000 / 60) { alt = lies(); moving = step(); acc -= 1000 / 60; }
    if (!moving && !L.dragging) { sync(true); L.scale = 1; L.lift = 0; alt = null; }   // angekommen: genau mittig
    // Zwischenbild für 90/120-Hz-Anzeigen (wie LensTrack.show in Liquid.kt): gezeigt wird der Stand zwischen den letzten beiden Schritten
    const neu = lies(); if (alt) setz(neu.map((v, i) => alt[i] + (v - alt[i]) * Math.min(1, acc * 60 / 1000)));
    paint(); setz(neu);
    if (moving || L.dragging) requestAnimationFrame(frame); else running = false;
  }
  const kick = () => { if (running) return; running = true; last = performance.now(); acc = 0; alt = null; requestAnimationFrame(frame); };

  // erst loslegen, wenn die Leiste gebaut ist (der Start wartet auf die Daten)
  const ready = (f) => { const t = setInterval(() => { if (typeof Tabs !== 'undefined' && Tabs.bar && Tabs.L && Tabs.tabs.length) { clearInterval(t); f(); } }, 50); };
  ready(() => {
    setup();
    // Ziel kommt aus der vorhandenen Leiste (Tippen, Wischen, Seitenwechsel)
    const sel0 = Tabs.select.bind(Tabs);
    Tabs.select = function (pg) { sel0(pg); this.sel = this.tabOf(pg); kick(); };
    // neu ausgemessen (Schrift nachgeladen, Drehen, andere Breite): Linse sitzt sofort wieder auf ihrem Reiter
    const lay0 = Tabs.layout.bind(Tabs); Tabs.layout = function () { lay0(); sync(!running); paint(); };
    Tabs.linse = () => ({ x: L.x, w: L.w, soll: ctr(Tabs.sel ?? Tabs.tabOf(App.cur)), ruht: !running });   // zum Nachmessen
    const b = Tabs.bar;
    b.addEventListener('pointerdown', (e) => { const r = b.getBoundingClientRect(); L.dragging = true; L.tx = Math.max(Tabs.L[0], Math.min(e.clientX - r.left, Tabs.L[Tabs.L.length - 1] + Tabs.W[Tabs.W.length - 1])); kick(); });
    b.addEventListener('pointermove', (e) => { if (!L.dragging) return; const r = b.getBoundingClientRect(); L.tx = e.clientX - r.left; let k = Tabs.L.length - 1; for (let i = 0; i < Tabs.L.length; i++) if (L.tx < Tabs.L[i] + Tabs.W[i]) { k = i; break; } L.tw = Tabs.W[k]; kick(); });
    const up = () => { if (!L.dragging) return; L.dragging = false; L.press(); kick(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    // Design gewechselt (andere Leiste/Farbe): neu ausmessen und zeichnen
    new MutationObserver(() => setTimeout(() => { Tabs.layout(); size(); }, 40)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-bar', 'data-design'] });
    // Social: beim Wechsel springt das Symbol kurz (Feder)
    let lastTab = Tabs.tabOf(App.cur);
    const sel1 = Tabs.select;
    Tabs.select = function (pg) { sel1.call(this, pg); const i = this.tabOf(pg); if (i === lastTab) return; lastTab = i;
      const t = this.tabs[i]; if (!t || V() !== 'vD') return; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); setTimeout(() => t.classList.remove('pop'), 650); };

    // Seitenwechsel wie MainActivity.go(): neue Seite kommt aus der Richtung, alte weicht kurz und blendet aus
    const go1 = go;
    go = function (i) {
      if (i === 'chat' || i === App.cur) return go1(i);
      const t0 = Tabs.tabOf(App.cur), t1 = Tabs.tabOf(i);
      const sub = (p) => p >= 6, dir = sub(i) && !sub(App.cur) ? 1 : sub(App.cur) && i === 0 ? -1 : t1 > t0 ? 1 : t1 < t0 ? -1 : (i > App.cur ? 1 : -1);
      /* Die alte Seite selbst blendet aus (keine Kopie mehr: das Kopieren der ganzen Seite samt Glas kostete bei jedem Wechsel
         viel Zeit, und während des Ausblendens lag alles doppelt da – Ruckeln, gemeldet 12.12.2026) */
      document.querySelectorAll('.page.pghost').forEach(ghostEnd);
      const old = document.querySelector('.page.on');
      // Wechsel unter den drei Wissen-Übersichten: Umschalter wandert mit (app.js wissenSeg), Titel bleibt stehen
      const sib = old && i >= 3 && i <= 5 && App.cur >= 3 && App.cur <= 5 && App.wissenHome(i) && App.wissenHome(App.cur);
      App.keepSeg = sib ? old.querySelector('.wseg') : null;
      if (old) { old.classList.add('pghost'); old.style.pointerEvents = 'none'; }
      go1(i);
      if (sib && old) { const t = old.querySelector('.thead'); if (t) t.style.visibility = 'hidden'; }
      const nw = document.querySelector('.page.on');
      if (sib && nw) { const y = old.scrollTop; nw.scrollTop = y; }
      if (nw) { nw.classList.remove('dirR', 'dirL'); nw.classList.add(dir > 0 ? 'dirR' : 'dirL'); setTimeout(() => nw.classList.remove('dirR', 'dirL'), 900); }
      if (old && old !== nw) requestAnimationFrame(() => { if (!old.classList.contains('pghost')) return; old.style.opacity = '0'; old.style.transform = `translateX(${-dir * 22}px) scale(.985)`; old._gt = setTimeout(() => ghostEnd(old), 260); });
      else if (old) ghostEnd(old);
    };
    function ghostEnd(p) { clearTimeout(p._gt); p.classList.remove('pghost'); p.style.opacity = ''; p.style.transform = ''; p.style.pointerEvents = ''; }
    size();
  });
})();
