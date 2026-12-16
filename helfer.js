/* Helfer (Helper.kt): Chat-Blatt von unten mit helfer.html (dieselbe Datei wie in der Android-App),
   der kleine Glasknopf mit Gesicht auf jeder Seite (HelpDock) und „Brauchst du einen Tipp?“ (Nudge). */
'use strict';

/* Der Helfer (kleines Gesicht) – lebendig wie Fig in Sheets.kt (helfer.html „Leben“): blinzelt unregelmäßig,
   legt den Kopf schief, schaut sich um, grübelt, lächelt mit den Augen, nickt. Gemalt wird nur, solange sich etwas bewegt. */
/* Entgleist (14.12.2026): Solange der Helfer in diesem Modus ist, sieht man es auch außen. Das Gesicht bekommt Brille, rote Augen und Schlafzimmerblick,
   der Knopf (dock) spielt reihum die Figuren aus dem Chat. Brille, Zubehör und Bewegungen liefert helfer-entgleist.js (melden), gemerkt für den nächsten Start. */
const Rau = {
  on: false, f: null, v: 0,
  init() { try { this.on = localStorage.getItem("hRau") === "1"; this.f = JSON.parse(localStorage.getItem("hRauF") || "null"); } catch (e) {}
    this.css(); if (this.on && !this.f) setTimeout(() => HelpWeb.ensure(), 1500); },
  set(on, f) { const neu = JSON.stringify(f || null); if (on === this.on && (!on || neu === JSON.stringify(this.f))) return;
    this.on = on; if (f) { this.f = f; try { localStorage.setItem("hRauF", neu); } catch (e) {} } this.css(); this.v++; document.querySelectorAll(".fig.alive").forEach(s => s._wach && s._wach()); },
  css() { if (!this.f) return; let s = document.getElementById("raucss"); if (!s) { s = document.createElement("style"); s.id = "raucss"; document.head.append(s); }
    s.textContent = this.f.css.replace(/\.req/g, ".fig .req") + "\n.fig .bri{transform:translateY(-12.5px) scale(.94);transform-origin:32px 27px;transition:transform .62s cubic-bezier(.2,.9,.25,1),opacity .25s}.fig.br .bri{transform:none}.fig.sz .bri{opacity:0}.fig .bri .blitz,.fig .gae{display:none}.fig .req{transition:opacity .25s;pointer-events:none}"; },
  beutel: [], zieh() { if (!this.beutel.length) this.beutel = Object.keys(this.f.k).sort(() => Math.random() - .5); return this.beutel.pop(); },
};
window.Rau = Rau; Rau.init();
let figN = 0;
const fig = (size, dock) => { const n = ++figN;
  const el = h(`<svg class="fig alive" style="overflow:visible" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="figg${n}" x1="0" y1="8" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a5280"/><stop offset="1" stop-color="#1c2842"/></linearGradient>
    <mask id="figm${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><circle class="l1" cx="24" cy="45.5" r="7" fill="#000"/><circle class="l2" cx="40" cy="45.5" r="7" fill="#000"/><rect class="u" x="10" y="13" width="44" height="0" fill="#000"/></mask></defs>
  <rect x="29" y="48" width="6" height="11" rx="2" fill="#2a3a58"/>
  <g class="hd"><rect x="9" y="8" width="46" height="40" rx="15" fill="url(#figg${n})"/><rect x="9.5" y="8.5" width="45" height="39" rx="15" fill="none" stroke="rgba(255,255,255,.45)"/>
  <g mask="url(#figm${n})"><ellipse class="e1" cx="24" cy="27" rx="5.5" ry="5.5" fill="#3ddc97"/><ellipse class="e2" cx="40" cy="27" rx="5.5" ry="5.5" fill="#3ddc97"/></g>
  <path class="mo" d="M26 38Q32 42 38 38" fill="none" stroke="#ccffee" stroke-width="2.2" stroke-linecap="round"/><g class="bri"></g></g><g class="req"></g></svg>`);
  figLife(el, dock); return el; };
function figLife(svg, dock) {
  const q = (s) => svg.querySelector(s), hd = q('.hd'), e1 = q('.e1'), e2 = q('.e2'), l1 = q('.l1'), l2 = q('.l2'), mo = q('.mo'), u = q('.u'), bri = q('.bri'), req = q('.req'), st = svg.querySelectorAll('stop');
  const x = [0, 0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0, 0], goal = [0, 0, 0, 0, 0, 0], R = Math.random;   // Neigen, Blick x/y, Lächeln, hoch/runter, Oberlid
  /* entgleist: Aussehen, Ruhehaltung und (nur am Knopf) die laufende Figur */
  let rau = false, k = '', kEnd = 0, flach = false;
  const ruhig = () => { goal.fill(0); if (rau) { goal[0] = -3; goal[2] = .5; goal[4] = -.8; goal[5] = .46; } };
  function umziehen(t) { rau = Rau.on && !!Rau.f; figur(''); kEnd = t + 900; bri.innerHTML = rau ? Rau.f.bri : ''; st[0].setAttribute('stop-color', rau ? '#66568c' : '#3a5280'); st[1].setAttribute('stop-color', rau ? '#251d3e' : '#1c2842');
    for (const e of [e1, e2]) e.setAttribute('fill', rau ? '#ff4650' : '#3ddc97'); ruhig(); actEnd = 0; nextAct = t + 1500; }
  function figur(n) { k = n; svg.dataset.k = n; svg.classList.toggle('sz', !!n); svg.classList.remove('br'); req.innerHTML = n ? Rau.f.k[n].s : ''; const aus = n === 'penn' ? 'none' : ''; e1.style.display = e2.style.display = aus;
    /* er springt aus dem Knopf heraus, ist während der Figur größer und sagt ab und zu einen Satz dazu */
    svg.style.transformOrigin = "50% 62%"; svg.style.scale = n ? 1.24 : 1; if (dock) svg.animate([{ scale: n ? .62 : 1.24 }, { scale: n ? 1.24 : 1 }], { duration: n ? 720 : 420, easing: n ? FEDER : "cubic-bezier(.2,.9,.25,1)" });
    if (dock && n) HelpDock.satz(Rau.f.k[n].t, n === "panzer"); }
  svg._szene = () => k; svg._wach = () => { clearTimeout(timer); cancelAnimationFrame(raf); (raf = requestAnimationFrame(frame)); };   // nie zwei Schleifen nebeneinander
  let t0 = performance.now(), last = 0, actEnd = 0, nextAct = t0 + 1800 + R() * 2500, nextBlink = t0 + 1500 + R() * 2000;
  let blinkEnd = 0, blinkLen = 110, blinkMore = 0, blinkDepth = 1, nodUntil = 0, nodPh = 0, timer = 0, raf = 0, seen = false, tries = 0;
  function actRau(t) { const d = R() < .5 ? -1 : 1, r = Math.floor(R() * 4); let ms = 2200; flach = r !== 2;
    if (r === 0) { goal[5] = .66; goal[2] = 1.4; goal[0] = 8; goal[4] = 1; }                                          // null Bock
    else if (r === 1) { goal[5] = .08; goal[1] = 2.8 * d; goal[2] = -2.8; goal[0] = 4 * d; ms = 1200; }               // Augen rollen
    else if (r === 2) { svg.classList.add("br"); goal[0] = -9; goal[4] = -3; ms = 2800; }                             // Brille runter
    else { goal[1] = 3.2 * d; goal[2] = -.6; goal[0] = 8 * d; goal[5] = .5; }                                         // schaut weg
    actEnd = t + ms; nextAct = actEnd + (dock ? 60000 : 2400 + R() * 3500); }
  function act(t) { if (rau) return actRau(t); const d = R() < .5 ? -1 : 1, r = Math.floor(R() * 11); goal.fill(0); let ms = 1500;
    if (r < 3) { goal[0] = 7 * d; goal[1] = 1.6 * d; goal[2] = -.4; goal[3] = .12; ms = 1700 + R() * 1200; }      // Kopf schief, neugierig
    else if (r < 5) { goal[1] = 2.4 * d; goal[2] = (R() - .5) * 1.6; ms = 1100 + R() * 900; }                         // umschauen
    else if (r < 7) { goal[0] = 3; goal[1] = 2; goal[2] = -2.6; ms = 2200 + R() * 1200; }                             // kurz grübeln
    else if (r < 9) { goal[3] = .7; goal[4] = -.8; goal[0] = -2; ms = 1600 + R() * 900; }                             // lächeln mit den Augen
    else if (r < 10) { blinkEnd = t + 110; blinkLen = 110; blinkMore = 1; blinkDepth = 1; ms = 500; }                 // doppelt blinzeln
    else { goal[3] = .35; nodUntil = t + 1100; ms = 1100; }                                                           // nicken
    actEnd = t + ms; nextAct = actEnd + 2600 + R() * 4500; }
  function frame() { timer = 0;
    // noch nicht auf der Seite → kurz später nochmal; war es schon da und ist jetzt weg (Seite neu aufgebaut) → aufhören
    if (!svg.isConnected) { if (!seen && tries++ < 40) timer = setTimeout(frame, 250); return; }
    seen = true;
    const t = performance.now(), dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; let moving = false;
    if (rau !== (Rau.on && !!Rau.f)) umziehen(t);
    /* Knopf: rund eine halbe Minute eine Figur, dann kurz er selbst, dann die nächste */
    /* Pause zwischen zwei Figuren 17 s (vorher 6 s; Wunsch 16.12.: etwas seltener, gleich wie Sheets.kt) */
    if (dock && rau && t > kEnd && !(HelpDock && HelpDock.visible === false)) { if (k) { figur(""); ruhig(); flach = false; kEnd = t + 17000; nextAct = t + 700; actEnd = 0; }
      else { const n = Rau.zieh(), p = Rau.f.k[n].p; figur(n); goal.fill(0); goal[0] = p[3]; goal[1] = p[1]; goal[2] = p[2]; goal[5] = p[0]; kEnd = t + 24000 + R() * 7000; actEnd = 0; nextAct = kEnd + 99999; } }
    if (t > actEnd && actEnd) { ruhig(); flach = false; svg.classList.remove("br"); actEnd = 0; }
    if (t > nextAct) act(t);
    if (t > nextBlink) { const r = R(); blinkLen = r < .12 ? 280 : r < .2 ? 70 : 110 + R() * 50; blinkEnd = t + blinkLen;
      blinkDepth = r > .9 ? .55 : 1; blinkMore = R() < .16 ? 1 : 0; nextBlink = t + 1300 + R() * R() * 7000; }
    if (blinkMore && t > blinkEnd + 80 && t < blinkEnd + 400) { blinkEnd = t + 90; blinkLen = 90; blinkMore--; }
    for (let i = 0; i < 6; i++) { v[i] += (55 * (goal[i] - x[i]) - 9 * v[i]) * dt; x[i] += v[i] * dt; if (Math.abs(goal[i] - x[i]) > .04 || Math.abs(v[i]) > .05) moving = true; }
    nodPh = t < nodUntil ? nodPh + dt * 11 : 0;
    const nod = t < nodUntil ? Math.sin(nodPh) * 1.6 * ((nodUntil - t) / 1100) : 0;
    const bl = t < blinkEnd ? (1 - Math.abs((1 - (blinkEnd - t) / blinkLen) * 2 - 1)) * blinkDepth : 0;
    const s = t / 1000, w = k && Rau.f.k[k].w, wt = w ? Math.sin(s * w[1]) * w[0] : 0, wb = w ? Math.sin(s * w[3]) * w[2] : 0, wx = w ? Math.sin(s * w[5]) * w[4] : 0, ws = w ? Math.sin(s * w[1]) * w[6] : 0;
    hd.setAttribute('transform', `rotate(${(x[0] + wt).toFixed(2)} 32 50) translate(${ws.toFixed(2)} ${(x[4] + nod + wb).toFixed(2)})`);
    const ax = x[1] + wx, up = x[5] + (k === "kiff" ? .12 * Math.sin(s * 1.6) : 0); u.setAttribute("height", Math.max(0, up < .02 ? 0 : 8 + x[2] + up * 12.5).toFixed(2));
    const cy = 27 + x[2], ry = (5.5 * (1 - bl * .92)).toFixed(2), ly = (cy + 12.5 - x[3] * 6).toFixed(2);
    e1.setAttribute('cx', (24 + ax).toFixed(2)); e2.setAttribute('cx', (40 + ax).toFixed(2));
    for (const e of [e1, e2]) { e.setAttribute('cy', cy.toFixed(2)); e.setAttribute('ry', ry); }
    l1.setAttribute('cx', (24 + ax).toFixed(2)); l2.setAttribute('cx', (40 + ax).toFixed(2)); l1.setAttribute('cy', ly); l2.setAttribute('cy', ly);
    const m = x[1] * .4; mo.setAttribute('d', rau ? (flach || k === 'panzer' || k === 'penn' ? 'M27 39.5h10' : 'M27 40.6q5.5 .2 10 -2.6') : `M${(26 + m).toFixed(2)} 38Q${(32 + m).toFixed(2)} ${(42 + x[3] * 2.2).toFixed(2)} ${(38 + m).toFixed(2)} 38`);
    if (k && dock && HelpDock.visible !== false) timer = setTimeout(() => (raf = requestAnimationFrame(frame)), 24);   // Figur läuft: rund 30 Bilder je Sekunde reichen
    else if (moving || t < blinkEnd + 420 || t < nodUntil) (raf = requestAnimationFrame(frame));
    else { last = 0; timer = setTimeout(() => (raf = requestAnimationFrame(frame)), Math.max(16, Math.min(4000, Math.min(nextBlink, nextAct, actEnd || Infinity, dock && rau ? kEnd : Infinity) - t))); }
  }
  // erst loslegen, wenn das Gesicht auf der Seite ist
  setTimeout(() => (raf = requestAnimationFrame(frame)), 60);
}

/* Worum es auf der Seite gerade geht – der Helfer-Knopf zeigt es kurz an (Help.ctx in Learn.kt) */
(() => { let cur = null;
  Object.defineProperty(Help, 'ctx', { get: () => cur, set(v) { const old = cur; cur = v;
    if (!window.HelpDock) return;
    if (v == null) { if (old != null) HelpDock.ctx(null); } else if (old == null || old.q !== v.q || old.kind !== v.kind) HelpDock.ctx(v); } });
  Help.open = (ask) => HelpWeb.open(ask);
})();

/* ---------- Helfer-Blatt: halb hoch (Seite bleibt sichtbar), Griff hochziehen = ganz, runter oder daneben = zu ---------- */
const HelpWeb = {
  isOpen: false, ready: false, pending: null, full: false, win: null,
  ensure() {
    if (this.box) return;
    const b = h(`<div class="hwbox" hidden><div class="hwscrim"></div><div class="hwsheet"><div class="hwgrab"><i></i></div><iframe title="Helfer" src="data/helfer/helfer.html?app=1"></iframe></div></div>`);
    document.body.append(b); this.box = b; this.sheet = b.querySelector('.hwsheet'); this.scrim = b.firstChild;
    const fr = b.querySelector('iframe');
    fr.addEventListener('load', () => { this.win = fr.contentWindow; this.ready = true; this.style();
      try { this.win.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back(); }); } catch (e) {}
      if (this.pending) { const p = this.pending; this.pending = null; this.run(p); } });
    this.scrim.addEventListener('click', () => this.hide());
    this.grab(b.querySelector('.hwgrab'));
  },
  run(f) { try { f(this.win); } catch (e) { console.warn(e); } },
  style() { if (!this.ready) return; this.run(w => { w.appTheme(Themes.p.light ? '' : 'dark'); Themes.apply(w.document.body); w.appInsets && w.appInsets(0, Math.round(this.insetB())); }); },
  insetB() { const p = h(`<div style="position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom,0px)"></div>`); document.body.append(p); const v = parseFloat(getComputedStyle(p).paddingBottom) || 0; p.remove(); return v; },
  insetT() { const p = h(`<div style="position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px)"></div>`); document.body.append(p); const v = parseFloat(getComputedStyle(p).paddingTop) || 0; p.remove(); return v; },
  /* Höhe: halb (60 %, mind. 280) oder ganz (bis unter die Statusleiste); Tastatur: visualViewport */
  vh: () => (window.visualViewport ? visualViewport.height : innerHeight),
  avail() { return this.vh() - this.insetT() - 8; },
  halfH() { return Math.max(280, Math.min(innerHeight * .6, this.avail())); },
  targetH() { return this.full || (this.ime && this.halfH() < 360) ? this.avail() : this.halfH(); },
  setH(px) { this.sheet.style.height = px + 'px'; this.H = px; },
  animH(to) {
    cancelAnimationFrame(this.hr); const from = this.H || to;
    if (reduce) return this.setH(to);
    let p = 0; const stop = spring(() => p, (v) => { p = v; this.setH(from + (to - from) * v); }, 1, { k: 300, d: 20 }); this.stopH = stop;
  },
  open(ask, figur) {   // figur = was der Knopf außen gerade spielt, läuft im Chat weiter
    this.ensure(); Nudge.hide();
    const c = Help.ctx, js = (w) => { w.appTheme(Themes.p.light ? '' : 'dark'); Themes.apply(w.document.body); w.appOpen(c ? Object.assign({}, c) : null, ask || '', figur || ''); };
    if (this.ready) this.run(js); else this.pending = js;
    if (this.isOpen) return;
    this.isOpen = true; this.full = false; HelpDock.show(false, 'help');
    const b = this.box, s = this.sheet; b.hidden = false; this.setH(this.targetH());
    if (reduce) { s.style.transform = ''; this.scrim.style.opacity = 1; return; }
    s.style.transition = 'none'; s.style.transform = `translateY(${this.H + 30}px)`; this.scrim.style.transition = 'none'; this.scrim.style.opacity = 0; s.offsetHeight;
    s.style.transition = 'transform .56s var(--spring)'; s.style.transform = 'translateY(0)';
    this.scrim.style.transition = 'opacity .32s'; this.scrim.style.opacity = 1;
  },
  hide() {
    if (!this.isOpen) return; this.isOpen = false;
    try { this.win.document.activeElement && this.win.document.activeElement.blur(); } catch (e) {}
    const s = this.sheet, d = reduce ? 0 : 300;
    this.scrim.style.transition = `opacity ${d}ms`; this.scrim.style.opacity = 0;
    s.style.transition = `transform ${d}ms var(--zu)`; s.style.transform = `translateY(${s.offsetHeight + 30}px)`;
    clearTimeout(this.ht); this.ht = setTimeout(() => { if (!this.isOpen) { this.box.hidden = true; s.style.transform = ''; } }, d + 20);
    HelpDock.show(true, 'help');
  },
  back() { if (!this.isOpen) return false; let r = false; this.run(w => { r = w.appBack && w.appBack() === true; }); if (!r) this.hide(); return true; },
  /* Griff: ziehen = Höhe ändern, tippen = halb ↔ ganz */
  grab(g) {
    let y0 = 0, h0 = 0, moved = false, lastY = 0, lastT = 0, vel = 0, on = false;
    g.addEventListener('pointerdown', (e) => { on = true; g.setPointerCapture(e.pointerId); this.stopH && this.stopH(); this.sheet.style.transition = 'none';
      y0 = e.clientY; h0 = this.sheet.offsetHeight; moved = false; lastY = e.clientY; lastT = e.timeStamp; vel = 0; });
    g.addEventListener('pointermove', (e) => { if (!on) return; const d = e.clientY - y0; if (Math.abs(d) > 6) moved = true;
      if (e.timeStamp > lastT) { vel = (e.clientY - lastY) / (e.timeStamp - lastT); lastY = e.clientY; lastT = e.timeStamp; }
      const nh = h0 - d;
      if (nh >= this.halfH()) { this.sheet.style.transform = ''; this.setH(Math.min(nh, this.avail())); }
      else { this.setH(this.halfH()); this.sheet.style.transform = `translateY(${Math.max(0, this.halfH() - nh)}px)`; } });
    const up = () => { if (!on) return; on = false;
      if (!moved) { this.full = !this.full; return this.animH(this.targetH()); }
      const ty = parseFloat((this.sheet.style.transform.match(/translateY\(([-\d.]+)px/) || [0, 0])[1]) || 0, cur = this.sheet.offsetHeight - ty;
      if (ty > this.halfH() * .3 || (vel > 1.4 && ty > 0)) return this.hide();
      this.sheet.style.transition = 'transform .42s var(--spring)'; this.sheet.style.transform = '';
      if (vel < -1.2 || cur > (this.halfH() + this.avail()) / 2) { this.full = true; this.animH(this.avail()); } else { this.full = false; this.animH(this.halfH()); } };
    g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  },
  /* Tastatur am iPhone: Blatt bleibt über der Tastatur */
  onVV() { if (!this.box) return; const vv = window.visualViewport; if (!vv) return;
    const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); this.ime = kb > 80;
    this.box.style.paddingBottom = this.ime ? kb + 'px' : ''; if (this.isOpen) this.setH(this.targetH()); },
  restyle() { this.style(); },
};
if (window.visualViewport) { visualViewport.addEventListener('resize', () => HelpWeb.onVV()); visualViewport.addEventListener('scroll', () => HelpWeb.onVV()); }
window.HelpWeb = HelpWeb;

/* ---------- Der Helfer-Knopf auf jeder Seite ----------
   Klein, Glas, unten rechts über der Leiste. Beim Scrollen weicht er an den Rand aus, in Ruhe kommt er zurück.
   Verschiebbar, schnappt an den linken oder rechten Rand. Zeigt kurz, worum es gerade geht. */
const HelpDock = {
  SIZE: 54, peek: false, visible: true,
  init() {
    const d = h(`<button id="helpdock" class="glass" style="--r:19px" aria-label="Helfer öffnen"><i class="hdot"></i></button>`);
    const f = fig(40, true); d.prepend(f); this.figur = () => f._szene(); const c = h(`<div id="helpchip" class="glass" style="--r:12px"></div>`);
    document.body.append(c, d); this.d = d; this.c = c;
    d.style.opacity = 0; d.style.scale = '.6';
    this.place(false);
    setTimeout(() => { if (this.visible) this.pop(true); }, 700);
    addEventListener('resize', () => { this.place(false); this.look(); });
    new MutationObserver(() => this.look()).observe($('#pages'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    document.addEventListener('animationend', (e) => { if (e.animationName === 'rise') this.look(); });
    this.touch(d);
    document.addEventListener('scroll', (e) => { if (e.target.classList && e.target.classList.contains('page')) this.onScroll(); }, true);
  },
  right: () => Store.get('dockR', true), dy: () => Store.get('dockDy', 0),
  baseY() { const t = $('#tabs .bar'), r = t && t.getBoundingClientRect(); return (r && r.height ? r.top : innerHeight - 108) - this.SIZE - 14; },   // Android: Oberkante der Leisten-Ansicht + 20 dp = Oberkante des Glases
  minY() { return HelpWeb.insetT() + 70; },
  y() { return Math.max(this.minY(), Math.min(this.baseY(), this.baseY() + this.dy())); },
  /* Nichts verdecken (14.12.2026, wie Helper.kt): liegt an seinem Platz Text, ein Bild oder ein Knopf, bleibt er als Griff am Rand */
  blocked: false,
  look() { clearTimeout(this.lt); this.lt = setTimeout(() => { const w = this.blocked; this.blocked = this.covers(); if (w !== this.blocked && !this.peek) this.place(true); }, 160); },
  covers() {
    const pg = document.querySelector('#pages .page.on'); if (!pg) return false;
    const x = this.right() ? innerWidth - this.SIZE - 14 : 14, y = this.y(), S = this.SIZE;
    const hit = (b) => b.width > 0 && b.height > 0 && b.left < x + S && b.right > x && b.top < y + S && b.bottom > y;
    const go = (e) => { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return false;
      const b = e.getBoundingClientRect(); if (b.height && (b.bottom < y - 60 || b.top > y + S + 60)) return false;
      if (/^(img|svg|canvas|input|textarea|video)$/i.test(e.tagName)) return hit(b);
      for (const k of e.childNodes) {
        if (k.nodeType === 1) { if (go(k)) return true; }
        else if (k.nodeType === 3 && k.data.trim()) { const r = document.createRange(); r.selectNodeContents(k); if ([...r.getClientRects()].some(hit)) return true; } }
      return b.width < 90 && b.height < 70 && !e.childElementCount && c.backgroundColor !== 'rgba(0, 0, 0, 0)' && hit(b); };   // kleine Schalter und Punkte ohne Text
    return go(pg.firstElementChild || pg);
  },
  pos() { const W = innerWidth, R = this.right(); return this.peek || this.blocked ? (R ? W - 22 : -this.SIZE + 22) : R ? W - this.SIZE - 14 : 14; },
  place(anim) {
    const d = this.d; if (!d) return; const x = this.pos(), y = this.y(), peek = this.peek || this.blocked;
    d.style.transition = anim && !reduce ? `translate ${peek ? 380 : 560}ms ${peek ? 'cubic-bezier(.2,.9,.25,1)' : FEDER}, opacity .38s` : 'none';
    d.style.translate = `${x}px ${y}px`;
    if (this.visible) d.style.opacity = peek ? .75 : 1;
    const c = this.c; c.style.top = (y + (this.SIZE - c.offsetHeight) / 2) + 'px';
    c.style.left = (this.right() ? x - c.offsetWidth - 10 : x + this.SIZE + 10) + 'px';
  },
  pop(on) {
    const d = this.d; if (!d) return;
    d.style.transition = reduce ? 'none' : on ? 'opacity .48s, scale .48s var(--spring), translate .56s var(--spring)' : 'opacity .22s, scale .22s cubic-bezier(.4,0,1,1)';
    d.style.opacity = on ? (this.peek || this.blocked ? .75 : 1) : 0; d.style.scale = on ? '1' : '.6'; d.style.pointerEvents = on ? '' : 'none';
  },
  /* Mehrere Stellen können den Knopf verstecken (Blatt, Helfer, Auswahl-Leiste, Rückgängig): sichtbar erst, wenn keine mehr will */
  hidden: new Set(),
  show(on, why = 'main') {
    if (on) this.hidden.delete(why); else this.hidden.add(why);
    const v = this.hidden.size === 0; if (v === this.visible) return;
    this.visible = v; this.pop(v); if (!v) this.chipOff(); else { const s = this.d && this.d.querySelector(".fig"); s && s._wach(); }
  },
  topY() { return this.visible && this.d ? this.y() : null; },
  onScroll() {
    if (!this.visible || !this.d) return;
    if (!this.peek) { this.peek = true; this.place(true); this.chipOff(); }
    clearTimeout(this.bt); this.bt = setTimeout(() => { this.peek = false; this.blocked = this.covers(); this.place(true); }, 1100);
  },
  chipOff() { const c = this.c; if (!c) return; clearTimeout(this.ct); c.style.transition = 'opacity .3s, transform .3s'; c.style.opacity = 0; c.style.transform = 'translateY(4px)'; },
  /* Entgleist: kurzer Satz neben dem Knopf, bei jeder zweiten Figur; nie, wenn er am Rand sitzt oder gerade eine Frage offen ist */
  satzN: 0, satz(t, immer) { if (!t || !t.length || !this.visible || this.peek || this.blocked || Nudge.open || (this.satzN++ % 2 && !immer)) return; setTimeout(() => { if (this.visible && !this.peek && !this.blocked) this.schild(t[Math.floor(Math.random() * t.length)], 3000); }, 500); },
  /* Die Seite sagt, worum es gerade geht: Punkt am Knopf, bei Signalen/Tasten/Arbeitsmitteln kurz ein Schild */
  ctx(c) {
    if (!this.d) return; this.d.classList.toggle('ctx', !!c);
    if (!c || !this.visible) return;
    const k = c.kind.split(' ·')[0]; if (!['Signal', 'Arbeitsmittel', 'Spurplan'].includes(k)) return;
    this.schild(`${k} · ${c.ref}`, 1900);
  },
  schild(text, ms) { const ch = this.c; ch.textContent = text; clearTimeout(this.ct);
    requestAnimationFrame(() => { this.place(false); ch.style.transition = 'none'; ch.style.opacity = 0; ch.style.transform = 'translateY(6px)'; ch.offsetWidth;
      ch.style.transition = 'opacity .42s, transform .42s cubic-bezier(.2,.9,.25,1)'; ch.style.opacity = 1; ch.style.transform = ''; this.ct = setTimeout(() => this.chipOff(), ms); });
  },
  /* Eine Blase neben den Knopf setzen und aus ihm herauswachsen lassen */
  beside(b) {
    document.body.append(b); const R = this.right(), x = this.pos(), y = this.y();
    requestAnimationFrame(() => {
      b.style.left = Math.max(8, Math.min(innerWidth - b.offsetWidth - 8, R ? x - b.offsetWidth - 10 : x + this.SIZE + 10)) + 'px';
      b.style.top = Math.max(HelpWeb.insetT() + 8, y + this.SIZE / 2 - b.offsetHeight / 2) + 'px';
      b.style.transformOrigin = R ? 'right center' : 'left center'; b.classList.add('on');
      const d = this.d; if (d && !reduce) d.animate([{ scale: 1 }, { scale: 1.12, offset: .25 }, { scale: 1 }], { duration: 700, easing: FEDER });
    });
  },
  /* Antippen öffnet, Ziehen verschiebt (schnappt an den Rand), beim Ziehen leicht in Bewegungsrichtung geneigt */
  touch(d) {
    let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, lx = 0, rot = 0, on = false;
    d.addEventListener('pointerdown', (e) => { on = true; d.setPointerCapture(e.pointerId); clearTimeout(this.bt);
      const [tx, ty] = (d.style.translate || '0px 0px').split(' ').map(parseFloat); ox = tx; oy = ty; sx = e.clientX; sy = e.clientY; lx = e.clientX; moved = false; rot = 0;
      d.style.transition = 'scale .16s cubic-bezier(.2,.9,.25,1)'; d.style.scale = '1.08'; });
    d.addEventListener('pointermove', (e) => { if (!on) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; this.chipOff(); d.style.transition = 'scale .22s'; d.style.scale = '1.14'; }
      if (moved) { const tilt = Math.max(-14, Math.min(14, (e.clientX - lx) * .9)); rot += (tilt - rot) * .35; lx = e.clientX;
        d.style.translate = `${ox + dx}px ${oy + dy}px`; d.style.rotate = rot + 'deg'; } });
    const up = (e, ok) => { if (!on) return; on = false;
      d.style.transition = 'scale .52s var(--spring), rotate .52s var(--spring)'; d.style.scale = '1'; d.style.rotate = '0deg';
      if (!moved) { if (ok) { this.peek = false; this.place(true); HelpWeb.open('', this.figur()); } return; }
      const [tx, ty] = d.style.translate.split(' ').map(parseFloat);
      Store.set('dockR', tx + this.SIZE / 2 > innerWidth / 2);
      Store.set('dockDy', Math.max(this.minY(), Math.min(this.baseY(), ty)) - this.baseY());
      this.peek = false; this.blocked = this.covers(); requestAnimationFrame(() => this.place(true)); };
    d.addEventListener('pointerup', (e) => up(e, true)); d.addEventListener('pointercancel', (e) => up(e, false));
  },
};
window.HelpDock = HelpDock;

/* ---------- Helfer bietet Hilfe an ----------
   Nur wenn man wirklich festhängt: 45 s an einer Frage ohne jede Eingabe. Höchstens alle 15 Minuten,
   nie wenn ein Blatt offen ist, in den Einstellungen abschaltbar. Weg nach 9 s oder bei der nächsten Eingabe. */
const Nudge = {
  WAIT: 45000, GAP: 15 * 60000, last: -Infinity, armed: false, _open: false, view: null,
  get open() { return this._open; },
  set open(v) { this._open = v; if (v) this.arm(); else { this.cancel(); this.hide(); } },
  arm() { clearTimeout(this.t); this.armed = false; if (this._open && Store.get('nudge', true)) { this.t = setTimeout(() => this.showNow(), this.WAIT); this.armed = true; } },
  cancel() { clearTimeout(this.t); this.armed = false; },
  poke() { if (this.view) this.hide(); if (this.armed) this.arm(); },
  hide() { const v = this.view; if (!v) return; this.view = null; clearTimeout(this.ah); v.classList.remove('on'); v.classList.add('off'); setTimeout(() => v.remove(), 260); },
  showNow() {
    this.armed = false;
    if (!this._open || document.querySelector('.shwrap') || HelpWeb.isOpen || WebSheet.top() || document.hidden || !document.hasFocus() || Date.now() - this.last < this.GAP) return;
    this.last = Date.now();
    const box = h(`<div class="nudge"><div class="nrow"><b>Brauchst du einen Tipp?</b></div><div class="row2"></div></div>`);
    box.firstChild.prepend(fig(34));
    box.lastChild.append(btn('Ja, gern', 'sm', () => { this.hide(); Help.open(); }), btn('Nein, danke', 'ghost sm', () => this.hide()));
    this.view = box; HelpDock.beside(box);
    this.ah = setTimeout(() => this.hide(), 9000);
  },
  isMine(t) { return this.view && this.view.contains(t); },
};
window.Nudge = Nudge;
/* Jede Berührung und jede Taste: Uhr neu stellen, Blase weg */
addEventListener('pointerdown', (e) => { if (!Nudge.isMine(e.target)) Nudge.poke(); }, true);
addEventListener('keydown', () => Nudge.poke(), true);
