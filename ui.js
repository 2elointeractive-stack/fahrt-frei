/* Bausteine wie in der Android-App (Ui.kt, Sheets.kt, Seg): Blatt von unten, Umschalter mit Gel-Linse, Chips, Rückgängig, Eingabefeld */
'use strict';

/* Umschalter: Linse gleitet wie in der Tab-Leiste (gleiche Feder, gleiche Linse) – Wunsch „alle Umschalter exakt wie die Tab-Leiste“ */
function Seg(labels, on, onPick, icons) {
  const el = h(`<div class="seg${icons ? ' icons' : ''}"><div class="slens"></div></div>`), lens = el.firstChild, bs = [];
  labels.forEach((t, i) => { const b = h(`<button class="sb${i === on ? ' on' : ''}">${icons ? `<svg class="i" viewBox="0 0 30 24"><path d="${icons[i]}"/></svg>` : ''}<span>${esc(t)}</span></button>`); el.append(b); bs.push(b);
    b.addEventListener('click', () => pick(i, true)); });
  let x = 0, w = 0, stop = () => {}, cur = on;
  const paint = () => { lens.style.width = w + 'px'; lens.style.transform = `translateX(${x}px)`; };
  const target = (i) => [bs[i].offsetLeft, bs[i].offsetWidth];
  function pick(i, user) {
    if (i === cur && user) return; cur = i; bs.forEach((b, k) => b.classList.toggle('on', k === i));
    const [tx, tw] = target(i), x0 = x, w0 = w; let p = 0; stop();
    stop = spring(() => p, (v) => { p = v; x = x0 + (tx - x0) * v; w = w0 + (tw - w0) * v; paint(); }, 1, { k: 260, d: 20 });
    if (user) setTimeout(() => onPick(i), 170);   // Linse ist schon unterwegs, dann wechselt der Inhalt
  }
  let geerbt = false;
  requestAnimationFrame(() => { if (geerbt) return; [x, w] = target(cur); paint(); });
  // Neuaufbau mitten in der Bewegung: Linse läuft von der alten Stelle weiter (Weich in app.js)
  el.lage = () => [x, w];
  el.von = (p) => { if (!p || !p[1] || !bs[cur].offsetWidth) return; geerbt = true; [x, w] = p; paint(); pick(cur, false); };
  // Größe ändert sich (Drehen, Fenster): Linse sofort an die neue Stelle, ohne Bewegung
  new ResizeObserver(() => { if (!el.isConnected || !bs[cur].offsetWidth) return; if (geerbt) { geerbt = false; return; } stop(); [x, w] = target(cur); paint(); }).observe(el);
  el.set = (i) => pick(i, false);
  return el;
}

function chip(label, on, f) { return press(h(`<button class="chip${on ? ' on' : ''}">${esc(label)}</button>`), f); }
function field(ph, val = '', multi = false) {
  const el = multi ? h(`<textarea class="fld" rows="3"></textarea>`) : h(`<input class="fld" type="text">`);
  el.placeholder = ph; el.value = val; el.autocapitalize = 'sentences'; return el;
}
function labeled(label, v) { const w = h(`<div class="lbd"><div class="lb">${esc(label)}</div></div>`); w.append(v); return w; }
function btn(label, kind, f) { return press(h(`<button class="btn${kind ? ' ' + kind : ''}">${label}</button>`), f); }

/* Blatt von unten (Sheets.kt): gleitet mit Feder hoch, Wischen nach unten oder Tippen daneben schließt */
const Sheet = {
  open(fill) {
    this.close(true);
    const wrap = h(`<div class="shwrap"><div class="shbg"></div><div class="sheet"><div class="grab"></div><div class="shin"></div></div></div>`);
    document.body.append(wrap); this.el = wrap;
    if (window.WebSheet && WebSheet.all.some(s => s.isOpen && !s.tab)) wrap.classList.add('top');   // über Anlagen/Symbole, sonst läge das Blatt unsichtbar dahinter (13.12.2026)
    if (window.HelpDock) HelpDock.show(false, 'sheet');   // Helfer-Knopf läge sonst über dem Blatt
    const sh = wrap.querySelector('.sheet'), inner = wrap.querySelector('.shin'), bg = wrap.querySelector('.shbg');
    fill(inner);
    let y = 1, stop = () => {};
    const paint = () => { sh.style.transform = `translateY(${y * 100}%)`; bg.style.opacity = String(1 - Math.min(1, y)); };
    paint(); requestAnimationFrame(() => { stop = spring(() => y, (v) => { y = v; paint(); }, 0, { k: 300, d: 26 }); });
    bg.addEventListener('click', () => this.close());
    // nach unten ziehen am Griff / oben, wenn nichts gescrollt ist
    let sy = null, h0 = 0;
    /* Nie auf Flächen mit eigener Geste starten (Knöpfe, press()-Flächen wie die Vorschau-Karte, ⋮⋮-Griffe zum Sortieren):
       Fehler 16.12.2026 – „⋮⋮“ nach unten ziehen zog das ganze Blatt mit und schloss es samt Änderungen (wie Android: nur Griff/freie Fläche) */
    sh.addEventListener('pointerdown', (e) => { if (inner.scrollTop > 0 || e.target.closest('input,textarea,button,.chip,.seg,.pr,.hd,.sort')) return; sy = e.clientY; h0 = sh.offsetHeight; stop(); });
    addEventListener('pointermove', this.mv = (e) => { if (sy == null) return; y = Math.max(0, (e.clientY - sy) / h0); paint(); });
    addEventListener('pointerup', this.up = () => { if (sy == null) return; sy = null; if (y > .25) this.close(); else stop = spring(() => y, (v) => { y = v; paint(); }, 0, { k: 300, d: 24 }); });
    this.anim = (to, done) => { stop(); stop = spring(() => y, (v) => { y = v; paint(); }, to, { k: 260, d: 28, done }); };
    // Zu: sanft anfahren, zügig weg (Ease.ZU). Mit der Feder riss das Blatt los und schlich unten aus (14.12.2026)
    this.zu = (done) => { stop(); let an = 1; stop = () => { an = 0; }; const y0 = y, t0 = performance.now(), D = 340 * Math.max(.55, 1 - y0);
      const f = (t) => { if (!an) return; const q = Math.min(1, (t - t0) / D), e = ZU(q); y = y0 + (1.06 - y0) * e; paint(); q < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); };
    this.inner = inner;
    return inner;
  },
  /* Fester Fuß unten im offenen Blatt (z. B. „Speichern“ immer sichtbar); der Inhalt darüber scrollt */
  foot() {
    const sh = this.el && this.el.querySelector('.sheet'); if (!sh) return null;
    sh.classList.add('hasfoot'); const f = h(`<div class="shfoot"></div>`); sh.append(f); return f;
  },
  close(now) {
    const el = this.el; if (!el) return; this.el = null;
    // sofort nicht mehr antippbar: ein zweiter schneller Tipp während des Ausblendens löste sonst „Löschen“/„Speichern“ doppelt aus (10.12.2026)
    el.style.pointerEvents = 'none';
    const f = this.onClosed; this.onClosed = null; if (f) f();   // a.sheets.onClosed
    if (window.HelpDock) setTimeout(() => { if (!this.el) HelpDock.show(true, 'sheet'); }, now ? 0 : 200);
    removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.up);
    if (document.activeElement) document.activeElement.blur();
    if (now || reduce) el.remove(); else this.zu(() => el.remove());
  },
};

/* Escape bei einem Blatt über den Anlagen: nur das Blatt schließen (sheet.js) */
function Sheet0() { if (!Sheet.el || !Sheet.el.classList.contains('top')) return false; Sheet.close(); return true; }

/* Meldung mit „Rückgängig“ (a.undo.show): dieselbe Kapsel wie toast() */
const Undo = { show(text, f) { Kapsel.zeig(text, { zurueck: f }); } };

/* Gedrückt halten wie bei Apple (12.12.2026, Vorschau druckmenue-vorschau.html abgenommen):
   Fläche hebt sich ab, der Rest wird unscharf, ein Menü federt heraus. Finger nach dem Halten zum Eintrag gleiten und loslassen = ausführen.
   items() liefert [{t: Titel, i: SVG-Pfad, red, sep, fn}] (erst beim Öffnen, damit Texte wie „Als unsicher merken“ stimmen).
   Gleiche Bewegung wie HoldMenu in Ui.kt (Android). */
function holdMenu(el, items) {
  let t = 0, sx = 0, sy = 0, held = false;
  const fire = (drag) => { held = true; el.dispatchEvent(new PointerEvent('pointercancel')); HoldMenu.open(el, items(), drag); };   // press() spielt dann keinen Tipp mehr ab
  el.addEventListener('pointerdown', (e) => { held = false; if (e.button > 0 || e.target.closest('.sic')) return; sx = e.clientX; sy = e.clientY; clearTimeout(t); t = setTimeout(() => fire(true), 480); });
  el.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clearTimeout(t); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(x => el.addEventListener(x, (e) => { if (e.isTrusted) clearTimeout(t); }));
  /* Android-Chrome schickt nach dem Halten zusätzlich „contextmenu“: das Menü ist dann schon offen – nicht ein zweites Mal öffnen
     (sonst ging das Hingleiten zum Eintrag verloren, Fehler 16.12.2026) */
  el.addEventListener('contextmenu', (e) => { if (e.target.closest('.sic')) return; e.preventDefault(); clearTimeout(t); if (held) return; fire(false); });
  return el;
}
const HoldMenu = {
  open(el, items, drag) {
    this.close(true);
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
    const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const scr = h(`<div class="hm-s"></div>`), lift = el.cloneNode(true), m = h(`<div class="hm" role="menu"></div>`);
    lift.classList.add('hm-lift'); lift.removeAttribute('id');
    Object.assign(lift.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: '', scale: '' });
    items.forEach((it, i) => { const b = h(`<button class="hmi${it.red ? ' red' : ''}${it.sep ? ' sep' : ''}" role="menuitem"><span class="hic"><svg viewBox="0 0 24 24"><path d="${it.i}"/></svg></span><b>${esc(it.t)}</b></button>`);
      b.style.setProperty('--d', (60 + i * 28) + 'ms'); b._it = it; m.append(b); });
    document.body.append(scr, lift, m);
    el.style.visibility = 'hidden';
    // Menü unter die Fläche, sonst darüber; waagrecht mittig zur Fläche, im Bildschirm
    const mw = m.offsetWidth, mh = m.offsetHeight, sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0;
    const x = Math.max(12, Math.min(W - 12 - mw, r.left + r.width / 2 - mw / 2));
    let y = r.bottom + 10, oy = '0%', shift = 0;
    if (y + mh > H - 16 - sab) { if (r.top - 10 - mh > 16) { y = r.top - 10 - mh; oy = '100%'; }
      else { shift = (H - 16 - sab - mh - 10) - r.bottom; y = r.bottom + shift + 10; } }   // kein Platz oben und unten: Fläche rückt nach oben
    Object.assign(m.style, { left: x + 'px', top: y + 'px' }); m.style.setProperty('--ox', ((r.left + r.width / 2 - x) / mw * 100) + '%'); m.style.setProperty('--oy', oy);
    requestAnimationFrame(() => requestAnimationFrame(() => { scr.classList.add('on'); m.classList.add('on'); lift.classList.add('up'); if (shift) lift.style.translate = `0 ${shift}px`; }));
    let done = false, downIn = false;
    const hit = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest ? t.closest('.hmi') : null; };
    const hot = (b) => m.querySelectorAll('.hmi').forEach(x => x.classList.toggle('hot', x === b));
    const run = (b) => { close(); setTimeout(() => b._it.fn(), 120); };
    // erst nach echtem Ziehen (> 10 px) auswählen: bloßes Loslassen nach dem Halten löst nichts aus (wie bei Apple; Fehler 12.12.2026 im Chat)
    let sx = null, sy = 0, moved = false;
    const mv = (e) => { if (e.pointerType === 'mouse' && !e.buttons) return; if (sx == null) { sx = e.clientX; sy = e.clientY; } else if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) moved = true; if (moved) hot(hit(e)); };
    const up = (e) => { const b = hit(e); hot(null); if (b && !downIn && drag && moved) { run(b); eatClick(); } downIn = false; sx = null; moved = false; };
    const tm = (e) => { if (e.cancelable) e.preventDefault(); };
    const key = (e) => { const bs = [...m.querySelectorAll('.hmi')], i = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); } };
    m.addEventListener('pointerdown', () => { downIn = true; }, true);
    m.querySelectorAll('.hmi').forEach(b => b.addEventListener('click', () => run(b)));
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
    addEventListener('touchmove', tm, { passive: false }); addEventListener('keydown', key);
    scr.addEventListener('pointerdown', (e) => { e.preventDefault(); close(); eatClick(); });
    if (!drag) setTimeout(() => m.querySelector('.hmi').focus({ preventScroll: true }), 60);
    function close(now) {
      if (done) return; done = true; HoldMenu.cur = null;
      removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('touchmove', tm); removeEventListener('keydown', key);
      const gone = () => { scr.remove(); lift.remove(); m.remove(); el.style.visibility = ''; };
      if (now || reduce) return gone();
      m.classList.remove('on'); m.classList.add('out'); scr.classList.remove('on'); lift.classList.remove('up'); lift.style.translate = '';
      setTimeout(gone, 380);
    }
    this.cur = { close };
  },
  close(now) { if (this.cur) this.cur.close(now); },
};
/* Gedreht, aufgeklappt, geteilter Bildschirm: das Menü hängt an einer Stelle, die es nicht mehr gibt → zu (14.12.2026) */
{ let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; HoldMenu.close(true); } }); }
/* Klick, der direkt nach einer Aktion beim Loslassen kommt, schlucken – sonst schließt er das Blatt, das die Aktion öffnet (Geister-Klick) */
function eatClick() { const f = (e) => { e.stopPropagation(); e.preventDefault(); removeEventListener('click', f, true); }; addEventListener('click', f, true); setTimeout(() => removeEventListener('click', f, true), 450); }

/* Der Helfer kennt die Frage, bei der man gerade ist (Help.ctx); der Chat selbst kommt mit helfer.js dazu */
const Help = { ctx: null };

/* Suchtext vereinfachen (Data.fold): klein, ohne Akzente/Umlaut-Punkte */
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
/* Passt der Text zum Suchwort f (schon gefaltet)? Endet f auf einer Zahl, muss die Zahl dort auch enden: „zs 1“ findet nicht Zs 10 (hitText) */
function hitAt(t, f) { if (!f) return -1; let i = t.indexOf(f); if (!/\d$/.test(f)) return i;
  while (i >= 0) { const e = i + f.length; if (e >= t.length || !/\d/.test(t[e])) return i; i = t.indexOf(f, i + 1); } return -1; }
const hitText = (text, f) => hitAt(fold(text), f) >= 0;
const floorMod = (a, n) => ((a % n) + n) % n;

/* ---------- Kleine Bausteine (Learn.kt) ---------- */
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Element erscheint gestaffelt (rise(v, i)) */
function rise(el, i = 0) { if (!el || reduce) return el; el.classList.remove('in'); el.offsetWidth; el.classList.add('in'); el.style.animationDelay = (Math.min(i, 6) * 28) + 'ms'; return el; }   // wie rise() in Ui.kt
const sec = (t, cls = '') => h(`<div class="sec ${cls}">${esc(t)}</div>`);
const titleRow = (t) => h(`<div class="thead"><h1>${esc(t)}</h1></div>`);
/* Glasfläche mit Innenabstand (a.pad) */
const panel = (r = 24, cls = '') => h(`<div class="glass padc ${cls}" style="--r:${r}px"></div>`);
/* Glas-Zeile mit Titel, Untertitel und Pfeil (a.mrow) */
function mrow(title, sub, onTap, lead = '') {
  return press(h(`<div class="glass mrow" style="--r:20px">${lead}<div class="tx"><b>${title}</b><span>${sub}</span></div><span class="gt">›</span></div>`), onTap);
}
const notice = (s) => h(`<div class="notice">${s}</div>`);
const emptyCard = (s) => h(`<div class="glass emptyk" style="--r:22px">${esc(s)}</div>`);
/* Fortschritt im Fragen-Ablauf, gleitet weich zum neuen Wert */
function Progress(f) { const el = h(`<div class="prog"><i></i></div>`); el.firstChild.style.width = (f * 100) + '%'; el.to = (v) => { el.firstChild.style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; }; return el; }

/* ---------- Signale, flach gezeichnet (SigDraw) ---------- */
const SigDraw = {
  SPEC: {
    Hp0: [56, 104, [[28, 24, '0'], [28, 52, 'r'], [28, 80, '0']]], Hp1: [56, 104, [[28, 24, 'g'], [28, 52, '0'], [28, 80, '0']]],
    Hp2: [56, 104, [[28, 24, 'g'], [28, 52, '0'], [28, 80, 'y']]],
    Vr0: [72, 72, [[20, 52, 'y'], [52, 20, 'y'], [20, 20, '0'], [52, 52, '0']]], Vr1: [72, 72, [[20, 52, 'g'], [52, 20, 'g'], [20, 20, '0'], [52, 52, '0']]],
    Ks1: [56, 104, [[28, 24, 'g'], [28, 52, '0'], [28, 80, '0']]], Ks2: [56, 104, [[28, 24, '0'], [28, 52, 'y'], [28, 80, '0']]],
    Zs1: [64, 60, [[32, 16, 'w'], [16, 44, 'w'], [48, 44, 'w']]], Sh1: [64, 64, [[18, 46, 'w'], [46, 18, 'w']]],
    Zs2: [60, 60, [], ['M', 'w']], Zs3: [60, 60, [], ['6', 'w']], Zs3v: [60, 60, [], ['6', 'y']],
  },
  col: (c) => ({ r: '#ff4d4d', g: '#33e08f', y: '#ffc233' }[c] || '#f4f7ff'),
  /* SVG mit Mast; Lampen liegen in <g class="lit">, damit sie weich an- und ausgehen können */
  svg(k, scale = 1) {
    const s = this.SPEC[k]; if (!s) return ''; const [w, H, lamps, txt] = s, rr = Math.min(16, w / 3);
    let lit = '', base = '';
    for (const [x, y, c] of lamps) { base += `<circle cx="${x}" cy="${y}" r="9" fill="#06080c"/>`;
      if (c !== '0') { const lc = this.col(c); lit += `<circle cx="${x}" cy="${y}" r="15" fill="url(#gl${c})"/><circle cx="${x}" cy="${y}" r="7.5" fill="${lc}"/>`; } }
    if (txt) { const lc = this.col(txt[1]); lit += `<text x="${w / 2}" y="${H / 2 + 13}" text-anchor="middle" font-size="38" font-weight="700" fill="${lc}" style="filter:drop-shadow(0 0 4px ${lc}88)">${txt[0]}</text>`; }
    const grads = ['r', 'g', 'y', 'w'].map(c => `<radialGradient id="gl${c}"><stop offset="0" stop-color="${this.col(c)}" stop-opacity=".45"/><stop offset="1" stop-color="${this.col(c)}" stop-opacity="0"/></radialGradient>`).join('');
    return `<svg class="sigv" width="${w * scale}" height="${(H + 18) * scale}" viewBox="0 0 ${w} ${H + 18}"><defs>${grads}</defs>
      <rect x="${w / 2 - 3}" y="${H - 4}" width="6" height="22" rx="2" fill="#4a5262"/>
      <rect x="1" y="1" width="${w - 2}" height="${H - 2}" rx="${rr}" fill="#161a21"/><rect x="1.5" y="1.5" width="${w - 3}" height="${H - 3}" rx="${rr}" fill="none" stroke="rgba(255,255,255,.25)"/>
      ${base}<g class="lit">${lit}</g></svg>`;
  },
};

/* Nachfrage in der Mitte (wie #frg im Chat und Frage.kt in Android): Titel, ein Satz, Antworten als Textknöpfe rechts.
   L = [{ t: Text, f: Aktion, rot, bleibt }, …]; „Abbrechen“ kommt von selbst dazu, ab zwei Antworten untereinander. Ein offenes Blatt bleibt darunter stehen. */
const Frage = {
  el: null,
  show(titel, text, ...L) {
    this.close();
    const viele = L.length > 1, el = h(`<div class="frg"><div class="frg-k" role="alertdialog" aria-modal="true" tabindex="-1"><b class="frg-t">${esc(titel)}</b>${text ? `<p>${esc(text)}</p>` : ""}<div class="frg-a${viele ? " viele" : ""}"></div></div></div>`);
    const knopf = ({ t, f, rot, bleibt }) => { const b = h(`<button${rot ? ` class="rot"` : ""}>${esc(t)}</button>`);
      b.onclick = () => { if (this.el !== el) return; if (!bleibt) this.close(); if (f) f(); }; return b; };   // zweiter schneller Tipp: Fenster schon zu, nichts passiert doppelt
    const ab = knopf({ t: "Abbrechen" }), ja = L.map(knopf);
    el.querySelector(".frg-a").append(...(viele ? [...ja, ab] : [ab, ...ja]));
    el.addEventListener("click", (e) => { if (e.target === el) this.close(); });
    if (document.activeElement) document.activeElement.blur();
    document.body.append(el); this.el = el; el.offsetWidth; el.classList.add("on"); el.firstChild.focus({ preventScroll: true });
  },
  close() { const el = this.el; if (!el) return false; this.el = null; el.classList.remove("on"); setTimeout(() => el.remove(), reduce ? 0 : 260); return true; },
};
addEventListener("keydown", (e) => { if (e.key === "Escape" && Frage.el) { e.stopImmediatePropagation(); Frage.close(); } }, true);
