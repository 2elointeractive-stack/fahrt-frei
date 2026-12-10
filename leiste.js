/* Leiste unten (0.18.0, Vorschau vorschau-leiste.html abgenommen 10.12.2026):
   - Gel-Linse wie Android (TabBar.kt + LensTrack/GelShape/GelDraw in Liquid.kt), auf Canvas gezeichnet: Linse hebt sich beim
     Drücken, wird größer (1,14), vergrößert die Symbole darunter, dehnt sich mit dem Schwung, ein Gel-Tropfen zieht nach,
     beim Loslassen blüht Licht auf. Physik 1:1 aus Kotlin (dp = CSS-Pixel, 60 Schritte pro Sekunde).
   - Aussehen der Leiste kommt vom Design (html[data-bar], gesetzt in themes.js): vD Social, vB Glas, vC Kapsel,
     vE Polarlicht, vF Neon, vG Blase, vA Klassik. Keine eigene Einstellung.
   - Chat-Zahl als flüssiger Tropfen (siehe unten).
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
    pr[0] = e < 0.1 ? Math.sin(e / 0.1 * Math.PI / 2) : Math.cos(2 * Math.PI * (e - 0.1) / 0.34) * Math.exp(-(e - 0.1) * 7.5);
    pr[1] = e < 0.09 ? 1 - Math.pow(1 - e / 0.09, 2) : Math.pow(Math.max(0, 1 - (e - 0.09) / 0.6), 1.6);
    pr[2] = 0.3 + 0.85 * (1 - Math.pow(1 - Math.min(1, e / 0.38), 3));
    pr[3] = Math.max(0, 1 - Math.abs(e - 0.3) / 0.18);
    return true;
  }
  function step() {
    const k = L.dragging ? 0.32 : 0.11, d = L.dragging ? 0.55 : 0.74, vmax = 30;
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
    if (!hb) { rr(p, ax - aw / 2, ay - ah / 2, aw, ah, G.aR); G.b = [ax - aw / 2, ay - ah / 2, ax + aw / 2, ay + ah / 2]; return p; }
    const x0 = Math.min(ax - aw / 2, bx - bw / 2) - 2, x1 = Math.max(ax + aw / 2, bx + bw / 2) + 2, maxH = Math.max(ah, bh) / 2 + bk;
    let xs = [], hs = [], inside = false, top = 1e9, bot = -1e9, l = 1e9, r = -1e9;
    const flush = () => { if (xs.length >= 2) { p.moveTo(xs[0], ay); xs.forEach((x, i) => p.lineTo(x, ay - hs[i])); for (let i = xs.length - 1; i >= 0; i--) p.lineTo(xs[i], ay + hs[i]); p.closePath(); } xs = []; hs = []; };
    const add = (x, h) => { xs.push(x); hs.push(h); l = Math.min(l, x); r = Math.max(r, x); top = Math.min(top, ay - h); bot = Math.max(bot, ay + h); };
    for (let x = x0; x <= x1; x += st) {
      const hv = half(x, maxH);
      if (hv >= 0) { if (!inside) { add(edge(x - st, x), 0); inside = true; } add(x, hv); }
      else if (inside) { add(edge(x - st, x), 0); flush(); inside = false; }
    }
    if (inside) { add(x1, 0); flush(); }
    G.b = [l, top, r, bot]; return p;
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
      .pghost{position:absolute;inset:0;pointer-events:none;z-index:0;transition:opacity .24s cubic-bezier(.2,.9,.25,1),transform .24s cubic-bezier(.2,.9,.25,1)}`;
    document.head.append(st);
    size(); addEventListener('resize', () => setTimeout(size, 50));
  }
  function size() { dpr = devicePixelRatio || 1; const w = bar.clientWidth + 60, h = bar.clientHeight + 60; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; L.lo = ctr(0); L.hi = ctr(Tabs.tabs.length - 1); jump(ctr(Tabs.tabOf(App.cur)), Tabs.W[Tabs.tabOf(App.cur)]); paint(); }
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
    let p;
    if (dist > 0.5) { const f = Math.max(0, 1 - dist / (0.87 * aW)), bH = aH * (0.4 + 0.6 * f), bW = Math.max(bH, aW * (0.22 + 0.78 * f)), bK = 0.29 * aH * Math.min(1, dist / (0.26 * aW));
      p = build(X, aY, aW, aH, rad, true, BX, bW, bH, rad, bK, 2); }
    else p = build(X, aY, aW, aH, rad, false, 0, 0, 0, 0, 0, 2);
    const [gl, gt, gr, gb] = G.b, bw = gr - gl, bhh = gb - gt, pl = L.pr[1], rf = L.pr[2], flash = L.pr[3];
    // Schatten unter dem Glas (in D immer ein farbiges Leuchten)
    ctx.save();
    if (grad) { ctx.shadowColor = accRGB(0.55); ctx.shadowBlur = 22; ctx.shadowOffsetY = 8; }
    else if (neon) { ctx.shadowColor = accRGB(0.9); ctx.shadowBlur = 16 + 10 * lift + 14 * pl0(); ctx.shadowOffsetY = 0; }
    else { ctx.shadowColor = `rgba(0,0,0,${(tall ? 0.32 : 0.3) * Math.max(lift, tall ? 0.55 : 0)})`; ctx.shadowBlur = 14 * Math.max(lift, tall ? 0.7 : 0); ctx.shadowOffsetY = 5 * Math.max(lift, tall ? 0.8 : 0); }
    // Körper
    if (grad) { const g = ctx.createLinearGradient(gl, gt, gr, gb); g.addColorStop(0, acc); g.addColorStop(1, css('--a2') || '#ff4fa0'); ctx.fillStyle = g; ctx.fill(p); }
    else if (neon) { ctx.fillStyle = accRGB(0.13 + 0.07 * lift); ctx.fill(p); ctx.lineWidth = 2; ctx.strokeStyle = accRGB(0.95); ctx.stroke(p); }
    else if (tall && document.documentElement.dataset.theme === 'light') { ctx.fillStyle = accRGB(0.14 + 0.06 * lift); ctx.fill(p); ctx.lineWidth = 1; ctx.strokeStyle = accRGB(0.3); ctx.stroke(p); }
    else { ctx.fillStyle = tall ? `rgba(255,255,255,${0.1 + 0.06 * lift})` : accRGB(0.14 * (1 - lift)); ctx.fill(p); }
    ctx.restore();
    if (neon) { paintIcons(sc, lift); return; }   // Neon: nur leuchtender Rand, kein Glasglanz
    if (!grad) { ctx.fillStyle = `rgba(255,255,255,${0.09 * lift})`; ctx.fill(p); if (tall) { ctx.fillStyle = accRGB(0.06 * (1 - lift)); ctx.fill(p); } }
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
    if (lift < 0.99 && !tall) { ctx.lineWidth = 1; ctx.strokeStyle = accRGB(0.28 * (1 - lift)); ctx.stroke(p); }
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
  }

  /* ---------- Chat-Zahl als flüssiger Tropfen (flach, eine Farbe) ----------
     Rand = Flüssigkeit: Wellen laufen um den Rand, angestoßen von der Bewegung, klingen weich aus.
     Neue Nachricht: aus der Sprechblase löst sich ein kleiner Tropfen, fließt hoch und verschmilzt mit der Zahl
       (Metaball: beide laufen ineinander), dann steigt die neue Ziffer von unten ein wie ein Pegel, alles schwappt.
     Gelesen (in der App erst, wenn der Chat/die Gruppe geöffnet wurde): ein Tropfen löst sich und fließt zurück in die
       Sprechblase, die Ziffer sinkt; bei 0 fließt der ganze Tropfen zurück in die Blase.
     Solange etwas ungelesen ist: alle ~5 s schwappt der Tropfen leise. Läuft nur, solange sich etwas bewegt. */
  const NS = 'http://www.w3.org/2000/svg';
  const J = { b: null, y: 0, vy: 0, ty: 0, vty: 0, s: 1, vs: 0, gone: false, ic: 1, vic: 0, D: null, drain: 0,
    m: [{ a: 0, v: 0, k: 0.11, d: 0.94, p: 0, w: 0.05 }, { a: 0, v: 0, k: 0.16, d: 0.93, p: 1.3, w: -0.07 }, { a: 0, v: 0, k: 0.22, d: 0.92, p: 2.1, w: 0.09 }] };
  const chatTab = () => (typeof Tabs !== 'undefined' && Tabs.tabs) ? Tabs.tabs[4] : null;
  const st = document.createElement('style');
  st.textContent = `#tabs .tab .badge{background:none!important;box-shadow:none!important;overflow:visible;z-index:3;padding:0 5px}
    #tabs .tab .badge>svg.blob{position:absolute;left:-6px;top:-6px;width:calc(100% + 12px);height:calc(100% + 12px);overflow:visible;z-index:-1;pointer-events:none}
    #tabs .tab .badge>svg.blob .fill{fill:#ff3b6b}
    #tabs .tab .badge>svg.blob .ring{fill:none;stroke:rgba(12,10,22,.6);stroke-width:3}
    html[data-theme=light] #tabs .tab .badge>svg.blob .ring{stroke:#fff}
    #tabs .tab .badge>.num{display:grid;height:17px;overflow:hidden;line-height:17px;font-weight:inherit}   /* <b>, nicht <span>: die Leiste blendet <span>-Beschriftungen aus */
    #tabs .tab .badge>.num>i{grid-area:1/1;font-style:normal;text-align:center}`;
  document.head.append(st);
  // Metaball-Filter: weich zeichnen, dann scharf abschneiden → zwei Tropfen laufen ineinander (nur während ein Tropfen fließt)
  const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute';
  defs.innerHTML = '<filter id="ffgoo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.7"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter>';
  document.body.append(defs);

  function parts(b) {
    let sv = b.querySelector('svg.blob');
    if (!sv) { sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'blob');
      sv.innerHTML = '<path class="ring"/><g class="gg"><path class="fill"/><circle class="fill dr" r="0"/></g>'; }
    let num = b.querySelector('.num');
    if (!num) { const t = b.textContent; b.textContent = ''; num = document.createElement('b'); num.className = 'num'; num.innerHTML = `<i>${t}</i>`; b.append(num); }
    if (sv.parentNode !== b) b.prepend(sv);
    return { sv, num, ring: sv.querySelector('.ring'), body: sv.querySelector('.gg>path'), drop: sv.querySelector('.dr'), g: sv.querySelector('.gg') };
  }
  // neue Ziffer steigt (mehr) oder sinkt (weniger) wie ein Pegel
  function roll(num, txt, up) {
    const old = [...num.children], n = document.createElement('i'); n.textContent = txt; num.append(n);
    const e = 'cubic-bezier(.2,.9,.25,1.25)', dy = up ? 9 : -9;
    n.animate([{ transform: `translateY(${dy}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: e });
    old.forEach(o => o.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-dy}px)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }).onfinish = () => o.remove());
  }
  function jStep() {
    const vy0 = J.vy;
    J.vy = J.vy * 0.9 + (0 - J.y) * 0.08; J.y += J.vy;
    const acc = J.vy - vy0;
    J.vty = J.vty * 0.7 + (J.y - J.ty) * 0.25; J.ty += J.vty;
    J.m.forEach((m, i) => { m.v = m.v * m.d + (0 - m.a) * m.k + acc * (i === 0 ? 0.06 : 0.025); m.a += m.v; m.p += m.w * (1 + Math.abs(m.a) * 6); });
    const ts = J.gone ? 0 : 1; J.vs = J.vs * 0.74 + (ts - J.s) * 0.15; J.s += J.vs;
    J.vic = J.vic * 0.75 + (1 - J.ic) * 0.2; J.ic += J.vic;
    if (J.D) { J.D.t += 1 / 60 / J.D.dur; if (J.D.t >= 1) { const f = J.D.done; J.D = null; f(); } }
    const e = J.m.reduce((n, m) => n + Math.abs(m.a) + Math.abs(m.v), 0);
    return !!J.D || Math.abs(J.y) + Math.abs(J.vy) + e * 40 + Math.abs(ts - J.s) + Math.abs(J.vs) + Math.abs(J.ty - J.y) + Math.abs(1 - J.ic) + Math.abs(J.vic) > 0.01;
  }
  function shape(cx, cy, rx, ry) {
    const N = 36, pts = [];
    for (let i = 0; i < N; i++) {
      const th = i / N * Math.PI * 2; let r = 1;
      J.m.forEach((m, k) => { r += m.a * Math.cos((k + 2) * th + m.p); });
      const c = Math.cos(th), s = Math.sin(th), sq = rx > ry * 1.2 ? Math.sign(c) * Math.pow(Math.abs(c), 0.6) : c;
      pts.push([cx + sq * rx * r, cy + s * ry * r]);
    }
    let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    for (let i = 0; i < N; i++) { const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`; }
    return d + 'Z';
  }
  const ease = (t) => 1 - Math.pow(1 - t, 3), inout = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function jPaint() {
    const b = J.b, tab = chatTab();
    const ic = tab && tab.querySelector('svg:not(.blob)'); if (ic) ic.style.scale = `${(2 - J.ic).toFixed(3)} ${J.ic.toFixed(3)}`;
    if (!b || !b.isConnected) return;
    const P = parts(b), w = b.offsetWidth, h = b.offsetHeight, cx = w / 2 + 6, cy = h / 2 + 6;
    // ganzer Tropfen fließt bei 0 zurück in die Blase: Mitte wandert Richtung Symbol, wird kleiner
    let ox = 0, oy = 0, sc = Math.max(0, J.s);
    if (J.drain > 0 && J.home) { const k = inout(J.drain); ox = J.home[0] * k; oy = J.home[1] * k; }
    const d = shape(cx + ox, cy + oy, w / 2 * sc, h / 2 * sc);
    P.body.setAttribute('d', d); P.ring.setAttribute('d', d); P.ring.style.opacity = J.drain > 0 ? 1 - J.drain : 1;
    P.num.style.opacity = J.drain > 0 ? Math.max(0, 1 - J.drain * 2.5) : '';
    // kleiner Tropfen zwischen Sprechblase und Zahl
    if (J.D && J.home) {
      const t = J.D.t, [hx, hy] = J.home, inb = J.D.dir > 0;
      const u = inb ? ease(t) : inout(t), from = inb ? [hx, hy] : [0, 0], to = inb ? [0, 0] : [hx, hy];
      const x = from[0] + (to[0] - from[0]) * u, y = from[1] + (to[1] - from[1]) * u - Math.sin(Math.PI * u) * 5;
      const r = inb ? 4.2 * Math.min(1, t / 0.3) * (1 - 0.2 * t) : 4.2 * (1 - 0.7 * t);
      P.drop.setAttribute('cx', (cx + x).toFixed(2)); P.drop.setAttribute('cy', (cy + y).toFixed(2)); P.drop.setAttribute('r', Math.max(0, r).toFixed(2));
      P.g.setAttribute('filter', 'url(#ffgoo)');
    } else { P.drop.setAttribute('r', 0); if (!(J.drain > 0)) P.g.removeAttribute('filter'); else P.g.setAttribute('filter', 'url(#ffgoo)'); }
    b.style.translate = `0 ${J.ty.toFixed(2)}px`;
    P.sv.style.translate = `0 ${(J.y - J.ty).toFixed(2)}px`;
    if (J.gone && (J.drain >= 1 || J.s < 0.04)) { b.remove(); J.b = null; J.gone = false; J.drain = 0; }
  }
  let jRun = false;
  function jKick() { if (jRun) return; jRun = true; let acc = 0, last = performance.now();
    const f = (t) => { acc = Math.min(acc + t - last, 100); last = t; let m = true; while (acc >= 1000 / 60) { m = jStep(); acc -= 1000 / 60; } jPaint();
      if (m) requestAnimationFrame(f); else { jRun = false; if (J.b) J.b.style.translate = ''; } };
    requestAnimationFrame(f); }
  const slosh = (f) => { J.m[0].v += 0.05 * f; J.m[1].v += (Math.random() - 0.5) * 0.06 * f; J.m[2].v += (Math.random() - 0.5) * 0.04 * f; };
  // Weg von der Zahl zur Sprechblase (Mitte des Chat-Symbols), in Pixeln
  function homeOf(b) { const ic = chatTab().querySelector('svg:not(.blob)'), r = ic.getBoundingClientRect(), q = b.getBoundingClientRect();
    return [r.left + r.width * 0.42 - (q.left + q.width / 2), r.top + r.height * 0.45 - (q.top + q.height / 2) - J.ty]; }
  const txt = (n) => n > 99 ? '99+' : String(n);
  onUnread = function (n) {
    const tab = chatTab(); n = Math.max(0, n | 0); Store.set('unread', n);
    if (!tab) return;
    let b = tab.querySelector('.badge'); const live = b && !J.gone;
    const before = live ? +(b.dataset.n || 0) : 0;
    if (n === before) return;
    if (!live) {   // neue Zahl: entsteht aus einem Tropfen der Sprechblase
      if (b) b.remove();
      b = document.createElement('span'); b.className = 'badge'; b.dataset.n = n; b.innerHTML = `<b class="num"><i>${txt(n)}</i></b>`; tab.append(b);
      J.b = b; J.gone = false; J.drain = 0; J.s = 0; J.vs = 0; J.home = homeOf(b); parts(b);
      J.vic -= 0.12;   // Blase drückt den Tropfen heraus
      J.D = { t: 0, dur: 0.5, dir: 1, done: () => { J.vs = 0.2; J.vy -= 2.4; slosh(2.4); J.vic += 0.06; } };
      jKick(); return;
    }
    b.dataset.n = n; J.home = homeOf(b);
    if (n > before) {   // weitere Nachricht: Tropfen fließt dazu, Pegel steigt
      J.vic -= 0.1;
      J.D = { t: 0, dur: 0.46, dir: 1, done: () => { roll(parts(b).num, txt(n), true); J.vy -= 2.2; slosh(1.8); } };
    } else if (n > 0) {   // gelesen: Tropfen fließt zurück, Pegel sinkt
      roll(parts(b).num, txt(n), false); slosh(1.2);
      J.D = { t: 0, dur: 0.5, dir: -1, done: () => { J.vic -= 0.08; } };
    } else {   // alles gelesen: der ganze Tropfen fließt zurück in die Blase
      J.gone = true; slosh(1.5);
      const t0 = performance.now(), f = () => { J.drain = Math.min(1, (performance.now() - t0) / 520); if (J.drain < 1) requestAnimationFrame(f); else J.vic -= 0.1; jKick(); }; f();
    }
    jKick();
  };
  // solange etwas ungelesen ist: alle ~5 s schwappt der Tropfen leise
  setInterval(() => { if (J.b && J.b.isConnected && !J.gone && !jRun && !document.hidden) { J.vy -= 1.3; slosh(1); jKick(); } }, 5200);

  /* ---------- Takt: Physik immer in 60er-Schritten ---------- */
  let running = false, last = 0, acc = 0;
  function frame(t) {
    acc = Math.min(acc + (t - last), 100); last = t; let moving = true;
    while (acc >= 1000 / 60) { moving = step(); acc -= 1000 / 60; }
    paint();
    if (moving || L.dragging) requestAnimationFrame(frame); else running = false;
  }
  const kick = () => { if (running) return; running = true; last = performance.now(); acc = 0; requestAnimationFrame(frame); };

  // erst loslegen, wenn die Leiste gebaut ist (der Start wartet auf die Daten)
  const ready = (f) => { const t = setInterval(() => { if (typeof Tabs !== 'undefined' && Tabs.bar && Tabs.L && Tabs.tabs.length) { clearInterval(t); f(); } }, 50); };
  ready(() => {
    setup();
    // Ziel kommt aus der vorhandenen Leiste (Tippen, Wischen, Seitenwechsel)
    const sel0 = Tabs.select.bind(Tabs);
    Tabs.select = function (pg) { sel0(pg); const i = this.tabOf(pg); if (!L.dragging) { L.tx = ctr(i); L.tw = this.W[i]; } kick(); };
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
      const old = document.querySelector('.page.on'), pages = document.getElementById('pages');
      let ghost = null;
      if (old) { ghost = old.cloneNode(true); ghost.classList.remove('on'); ghost.classList.add('pghost'); ghost.style.display = 'block'; ghost.scrollTop = old.scrollTop;
        ghost.querySelectorAll('canvas').forEach(c => c.remove()); pages.append(ghost); requestAnimationFrame(() => { ghost.scrollTop = old.scrollTop; }); }
      go1(i);
      const nw = document.querySelector('.page.on');
      if (nw) { nw.classList.remove('dirR', 'dirL'); nw.classList.add(dir > 0 ? 'dirR' : 'dirL'); setTimeout(() => nw.classList.remove('dirR', 'dirL'), 900); }
      if (ghost) requestAnimationFrame(() => { ghost.style.opacity = '0'; ghost.style.transform = `translateX(${-dir * 22}px) scale(.985)`; setTimeout(() => ghost.remove(), 260); });
    };
    size();
  });
})();
