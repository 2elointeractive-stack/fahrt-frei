/* Helfer (Helper.kt): Chat-Blatt von unten mit helfer.html (dieselbe Datei wie in der Android-App),
   der kleine Glasknopf mit Gesicht auf jeder Seite (HelpDock) und „Brauchst du einen Tipp?“ (Nudge). */
'use strict';

/* Der Helfer (kleines Gesicht), zwinkert alle 5 s (Fig in Sheets.kt) */
const fig = (size) => h(`<svg class="fig" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="figg" x1="0" y1="8" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a5280"/><stop offset="1" stop-color="#1c2842"/></linearGradient></defs>
  <rect x="9" y="8" width="46" height="40" rx="15" fill="url(#figg)"/><rect x="9.5" y="8.5" width="45" height="39" rx="15" fill="none" stroke="rgba(255,255,255,.45)"/>
  <g class="eyes"><ellipse cx="24" cy="27" rx="5.5" ry="5.5" fill="#3ddc97"/><ellipse cx="40" cy="27" rx="5.5" ry="5.5" fill="#3ddc97"/></g>
  <path d="M26 38Q32 42 38 38" fill="none" stroke="#ccffee" stroke-width="2.2" stroke-linecap="round"/><rect x="29" y="48" width="6" height="11" rx="2" fill="#2a3a58"/></svg>`);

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
  open(ask) {
    this.ensure(); Nudge.hide();
    const c = Help.ctx, js = (w) => { w.appTheme(Themes.p.light ? '' : 'dark'); Themes.apply(w.document.body); w.appOpen(c ? Object.assign({}, c) : null, ask || ''); };
    if (this.ready) this.run(js); else this.pending = js;
    if (this.isOpen) return;
    this.isOpen = true; this.full = false; HelpDock.show(false, 'help');
    const b = this.box, s = this.sheet; b.hidden = false; this.setH(this.targetH());
    if (reduce) { s.style.transform = ''; this.scrim.style.opacity = 1; return; }
    s.style.transition = 'none'; s.style.transform = `translateY(${this.H + 30}px)`; this.scrim.style.transition = 'none'; this.scrim.style.opacity = 0; s.offsetHeight;
    s.style.transition = 'transform .56s cubic-bezier(.34,1.32,.64,1)'; s.style.transform = 'translateY(0)';
    this.scrim.style.transition = 'opacity .32s'; this.scrim.style.opacity = 1;
  },
  hide() {
    if (!this.isOpen) return; this.isOpen = false;
    try { this.win.document.activeElement && this.win.document.activeElement.blur(); } catch (e) {}
    const s = this.sheet, d = reduce ? 0 : 300;
    this.scrim.style.transition = `opacity ${d}ms`; this.scrim.style.opacity = 0;
    s.style.transition = `transform ${d}ms cubic-bezier(.2,.9,.25,1)`; s.style.transform = `translateY(${s.offsetHeight + 30}px)`;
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
      this.sheet.style.transition = 'transform .42s cubic-bezier(.34,1.56,.64,1)'; this.sheet.style.transform = '';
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
    d.prepend(fig(40)); const c = h(`<div id="helpchip" class="glass" style="--r:12px"></div>`);
    document.body.append(c, d); this.d = d; this.c = c;
    d.style.opacity = 0; d.style.scale = '.6';
    this.place(false);
    setTimeout(() => { if (this.visible) this.pop(true); }, 700);
    addEventListener('resize', () => this.place(false));
    this.touch(d);
    document.addEventListener('scroll', (e) => { if (e.target.classList && e.target.classList.contains('page')) this.onScroll(); }, true);
  },
  right: () => Store.get('dockR', true), dy: () => Store.get('dockDy', 0),
  baseY() { const t = $('#tabs .bar'), r = t && t.getBoundingClientRect(); return (r && r.height ? r.top : innerHeight - 108) - this.SIZE - 14; },   // Android: Oberkante der Leisten-Ansicht + 20 dp = Oberkante des Glases
  minY() { return HelpWeb.insetT() + 70; },
  y() { return Math.max(this.minY(), Math.min(this.baseY(), this.baseY() + this.dy())); },
  pos() { const W = innerWidth, R = this.right(); return this.peek ? (R ? W - 22 : -this.SIZE + 22) : R ? W - this.SIZE - 14 : 14; },
  place(anim) {
    const d = this.d; if (!d) return; const x = this.pos(), y = this.y();
    d.style.transition = anim && !reduce ? `translate ${this.peek ? 380 : 560}ms ${this.peek ? 'cubic-bezier(.2,.9,.25,1)' : 'cubic-bezier(.34,1.4,.64,1)'}, opacity .38s` : 'none';
    d.style.translate = `${x}px ${y}px`;
    if (this.visible) d.style.opacity = this.peek ? .75 : 1;
    const c = this.c; c.style.top = (y + (this.SIZE - c.offsetHeight) / 2) + 'px';
    c.style.left = (this.right() ? x - c.offsetWidth - 10 : x + this.SIZE + 10) + 'px';
  },
  pop(on) {
    const d = this.d; if (!d) return;
    d.style.transition = reduce ? 'none' : on ? 'opacity .48s, scale .48s cubic-bezier(.34,1.6,.64,1), translate .56s cubic-bezier(.34,1.4,.64,1)' : 'opacity .22s, scale .22s cubic-bezier(.4,0,1,1)';
    d.style.opacity = on ? (this.peek ? .75 : 1) : 0; d.style.scale = on ? '1' : '.6'; d.style.pointerEvents = on ? '' : 'none';
  },
  /* Mehrere Stellen können den Knopf verstecken (Blatt, Helfer, Auswahl-Leiste, Rückgängig): sichtbar erst, wenn keine mehr will */
  hidden: new Set(),
  show(on, why = 'main') {
    if (on) this.hidden.delete(why); else this.hidden.add(why);
    const v = this.hidden.size === 0; if (v === this.visible) return;
    this.visible = v; this.pop(v); if (!v) this.chipOff();
  },
  topY() { return this.visible && this.d ? this.y() : null; },
  onScroll() {
    if (!this.visible || !this.d) return;
    if (!this.peek) { this.peek = true; this.place(true); this.chipOff(); }
    clearTimeout(this.bt); this.bt = setTimeout(() => { this.peek = false; this.place(true); }, 1100);
  },
  chipOff() { const c = this.c; if (!c) return; clearTimeout(this.ct); c.style.transition = 'opacity .3s, transform .3s'; c.style.opacity = 0; c.style.transform = 'translateY(4px)'; },
  /* Die Seite sagt, worum es gerade geht: Punkt am Knopf, bei Signalen/Tasten/Arbeitsmitteln kurz ein Schild */
  ctx(c) {
    if (!this.d) return; this.d.classList.toggle('ctx', !!c);
    if (!c || !this.visible) return;
    const k = c.kind.split(' ·')[0]; if (!['Signal', 'Arbeitsmittel', 'Spurplan'].includes(k)) return;
    const ch = this.c; ch.textContent = `${k} · ${c.ref}`; clearTimeout(this.ct);
    requestAnimationFrame(() => { this.place(false); ch.style.transition = 'none'; ch.style.opacity = 0; ch.style.transform = 'translateY(6px)'; ch.offsetWidth;
      ch.style.transition = 'opacity .42s, transform .42s cubic-bezier(.2,.9,.25,1)'; ch.style.opacity = 1; ch.style.transform = ''; this.ct = setTimeout(() => this.chipOff(), 1900); });
  },
  /* Eine Blase neben den Knopf setzen und aus ihm herauswachsen lassen */
  beside(b) {
    document.body.append(b); const R = this.right(), x = this.pos(), y = this.y();
    requestAnimationFrame(() => {
      b.style.left = Math.max(8, Math.min(innerWidth - b.offsetWidth - 8, R ? x - b.offsetWidth - 10 : x + this.SIZE + 10)) + 'px';
      b.style.top = Math.max(HelpWeb.insetT() + 8, y + this.SIZE / 2 - b.offsetHeight / 2) + 'px';
      b.style.transformOrigin = R ? 'right center' : 'left center'; b.classList.add('on');
      const d = this.d; if (d && !reduce) d.animate([{ scale: 1 }, { scale: 1.12, offset: .25 }, { scale: 1 }], { duration: 700, easing: 'cubic-bezier(.34,1.6,.64,1)' });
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
      d.style.transition = 'scale .52s cubic-bezier(.34,1.8,.64,1), rotate .52s cubic-bezier(.34,1.8,.64,1)'; d.style.scale = '1'; d.style.rotate = '0deg';
      if (!moved) { if (ok) { this.peek = false; this.place(true); Help.open(); } return; }
      const [tx, ty] = d.style.translate.split(' ').map(parseFloat);
      Store.set('dockR', tx + this.SIZE / 2 > innerWidth / 2);
      Store.set('dockDy', Math.max(this.minY(), Math.min(this.baseY(), ty)) - this.baseY());
      this.peek = false; requestAnimationFrame(() => this.place(true)); };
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
