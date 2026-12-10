/* Arbeitsmittel (AmPage.kt): Zugmeldebuch, Befehle, Vordrucke, Verschlussunterlagen …
   Daten data/am.json (AmData in ueben.js), Bilder data/am/. Jede Regel hat eine Fundstelle. Nichts ist ausgedacht. */
'use strict';
const AmPage = {
  sel: null, run: null,
  /* Von außen: direkt ein Arbeitsmittel öffnen (z. B. „bef“) */
  open(k) { this.sel = k; this.run = null; },
  /* Für die Suche auf der Startseite (f = schon mit fold vereinfacht) */
  search(f) { return AmData.list.filter(m => hitText(`${m.n} ${m.kurz || ''}`, f)).map(m => ({ t: m.n, s: m.kurz || '', icon: 'AM', open: () => { this.open(m.k); go(5); } })); },
  farbe: (m) => m.offen ? 'var(--muted)' : m.farbe === 'r' ? 'var(--red)' : m.farbe === 'g' ? 'var(--green)' : 'var(--accent)',
  sub(m) {
    if (m.offen) return 'Was noch fehlt';
    const n = (m.teile || []).reduce((s, t) => s + (t.pts || []).length, 0), b = (m.muster || []).length + (m.vordruck || []).length, fr = (m.fragen || []).length;
    return `${n} Regeln` + (b > 0 ? ` · ${b} ${b === 1 ? 'Beispiel' : 'Beispiele'}` : '') + (fr ? ` · ${fr} Fragen` : '');
  },
  build(col) {
    if (this.run) return this.run.build(col);
    if (!AmData.list.length) AmData.ready.then(() => { if (App.cur === 5 && AmData.list.length) render(5, false); });
    const m = AmData.list.find(x => x.k === this.sel);
    if (m) this.detail(col, m); else this.list(col);
    stagger(col);
  },

  // ---------- Übersicht ----------
  list(col) {
    Help.ctx = null; this.sel = null;
    col.append(titleRow('Arbeitsmittel'), h(`<div class="amintro">Bücher, Befehle, Vordrucke und Unterlagen: wozu sie da sind, was du bei Schichtübernahme prüfst, wie du einträgst – mit Beispielen aus der Ril 408 und Fundstelle.</div>`));
    const groups = new Map(); AmData.list.forEach(m => { if (!groups.has(m.g)) groups.set(m.g, []); groups.get(m.g).push(m); });
    groups.forEach((ms, g) => {
      col.append(sec(g, 'am18'));
      const box = h(`<div class="glass amlist" style="--r:22px"></div>`);
      ms.forEach((m, i) => {
        if (i) box.append(h(`<i class="amdiv"></i>`));
        const c = this.farbe(m), ic = m.ic || '';
        box.append(press(h(`<div class="amrow"><span class="amic" style="--c:${c};font-size:${ic.length > 2 ? 11 : 13}px">${esc(ic)}</span><div class="tx"><b>${esc(m.n)}</b><span>${esc(this.sub(m))}</span></div><span class="gt">›</span></div>`),
          () => { this.sel = m.k; render(5); }));
      });
      col.append(box);
    });
  },

  // ---------- Ein Arbeitsmittel ----------
  detail(col, m) {
    Help.ctx = { kind: 'Arbeitsmittel', q: m.n, a: m.kurz || '', ex: '', mn: '', ref: m.n };
    const head = h(`<div class="amhead"><h2>${esc(m.n)}</h2></div>`);
    head.prepend(press(h(`<button class="amback" aria-label="Zurück">‹</button>`), () => { this.sel = null; render(5); }));
    col.append(head);
    if (m.kurz) { const k = panel(22); k.append(h(`<div class="amkurz">${esc(m.kurz)}</div>`)); col.append(k); }
    const fr = m.fragen || [];
    if (fr.length) col.append(btn(`${fr.length} Fragen dazu üben`, '', () => this.startQuiz(m)));
    (m.teile || []).forEach(t => {
      col.append(sec(t.h, 'am20'));
      const box = panel(22);
      (t.pts || []).forEach((p, i) => {
        if (i) box.append(h(`<i class="amhr"></i>`));
        box.append(h(`<div class="ampt${p.w ? ' w' : ''}"><i style="${p.w ? '' : `background:${this.farbe(m)};background:color-mix(in srgb,${this.farbe(m)} 50%,transparent)`}"></i><div>${p.w ? '<em>WICHTIG</em>' : ''}<p>${esc(p.t)}</p>${p.f ? `<span>📖 ${esc(AmData.fs(p.f))}</span>` : ''}</div></div>`));
      });
      col.append(box);
    });
    this.bilder(col, 'Beispiele', m.muster || []);
    this.bilder(col, 'Vordrucke', m.vordruck || []);
    if (fr.length) { const b = btn(`${fr.length} Fragen dazu üben`, 'ghost', () => this.startQuiz(m)); b.style.marginTop = '18px'; col.append(b); }
  },
  bilder(col, title, bs) {
    if (!bs.length) return;
    col.append(sec(`${title} (${bs.length})`, 'am20'));
    bs.forEach(b => col.append(press(h(`<div class="glass ambild" style="--r:20px"><div class="ph"><img src="data/am/${esc(b.img)}" alt="" loading="lazy" decoding="async"></div><b>${esc(b.cap || '')}</b></div>`),
      () => Zoom.open(`data/am/${b.img}`, b.cap || ''))));
  },
  startQuiz(m) {
    this.run = new Runner(shuffle((m.fragen || []).map(f => AmData.toQ(m, f))), m.n, () => { this.run = null; render(5); });
    render(5);
  },
};
App.pages[5] = AmPage;
