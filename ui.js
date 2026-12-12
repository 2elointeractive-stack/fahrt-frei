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
  requestAnimationFrame(() => { [x, w] = target(cur); paint(); });
  // Größe ändert sich (Drehen, Fenster): Linse sofort an die neue Stelle, ohne Bewegung
  new ResizeObserver(() => { if (!el.isConnected || !bs[cur].offsetWidth) return; stop(); [x, w] = target(cur); paint(); }).observe(el);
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
    if (window.HelpDock) HelpDock.show(false, 'sheet');   // Helfer-Knopf läge sonst über dem Blatt
    const sh = wrap.querySelector('.sheet'), inner = wrap.querySelector('.shin'), bg = wrap.querySelector('.shbg');
    fill(inner);
    let y = 1, stop = () => {};
    const paint = () => { sh.style.transform = `translateY(${y * 100}%)`; bg.style.opacity = String(1 - Math.min(1, y)); };
    paint(); requestAnimationFrame(() => { stop = spring(() => y, (v) => { y = v; paint(); }, 0, { k: 300, d: 26 }); });
    bg.addEventListener('click', () => this.close());
    // nach unten ziehen am Griff / oben, wenn nichts gescrollt ist
    let sy = null, h0 = 0;
    sh.addEventListener('pointerdown', (e) => { if (inner.scrollTop > 0 || e.target.closest('input,textarea,button,.chip,.seg')) return; sy = e.clientY; h0 = sh.offsetHeight; stop(); });
    addEventListener('pointermove', this.mv = (e) => { if (sy == null) return; y = Math.max(0, (e.clientY - sy) / h0); paint(); });
    addEventListener('pointerup', this.up = () => { if (sy == null) return; sy = null; if (y > .25) this.close(); else stop = spring(() => y, (v) => { y = v; paint(); }, 0, { k: 300, d: 24 }); });
    this.anim = (to, done) => { stop(); stop = spring(() => y, (v) => { y = v; paint(); }, to, { k: 260, d: 28, done }); };
    this.inner = inner;
    return inner;
  },
  close(now) {
    const el = this.el; if (!el) return; this.el = null;
    // sofort nicht mehr antippbar: ein zweiter schneller Tipp während des Ausblendens löste sonst „Löschen“/„Speichern“ doppelt aus (10.12.2026)
    el.style.pointerEvents = 'none';
    const f = this.onClosed; this.onClosed = null; if (f) f();   // a.sheets.onClosed
    if (window.HelpDock) setTimeout(() => { if (!this.el) HelpDock.show(true, 'sheet'); }, now ? 0 : 200);
    removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.up);
    if (document.activeElement) document.activeElement.blur();
    if (now || reduce) el.remove(); else this.anim(1.05, () => el.remove());
  },
};

/* „Rückgängig“-Leiste (a.undo.show) */
const Undo = {
  show(text, f) {
    let el = $('#undo'); if (!el) { el = h(`<div id="undo"><span></span><button>Rückgängig</button></div>`); document.body.append(el); }
    el.firstChild.textContent = text; el.classList.add('on');
    const dock = (on) => window.HelpDock && HelpDock.show(on, 'undo');   // sonst schaut der Helfer-Knopf hinter der Leiste hervor
    dock(false);
    el.lastChild.onclick = () => { el.classList.remove('on'); clearTimeout(this.t); dock(true); f(); };
    clearTimeout(this.t); this.t = setTimeout(() => { el.classList.remove('on'); dock(true); }, 6000);
  },
};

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

/* Bestätigen im Blatt (rote Fläche wie in der App) */
function confirmBox(title, text, okLabel, onOk) {
  const c = h(`<div class="confirm" hidden><b>${esc(title)}</b><p>${esc(text)}</p><div class="row2"></div></div>`);
  c.lastChild.append(btn('Abbrechen', 'ghost', () => { c.hidden = true; }), btn(okLabel, 'danger', onOk));
  return c;
}
