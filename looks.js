/* Aussehen der Antwort bei eigenen Karten (CardLook.kt): Frei, Aufzählung, Linien, Tabelle, Mindmap.
   Die Antwort bleibt reiner Text (c.a); Zusatzangaben (Tabelle: Kopfzeile, Breiten, Schrift; Mindmap: Seiten) in c.lm. */
'use strict';
const keepKid = (k) => k.t.trim() || k.det.some(d => d.trim());   // Unterpunkt ohne Titel, aber mit Details bleibt (wie LKid.keep)
const Looks = {
  IDS: ['free', 'list', 'lines', 'table', 'mind'],
  NAMES: ['Frei', 'Aufzählung', 'Linien', 'Tabelle', 'Mindmap'],
  ICONS: ['M5 7h20M5 12h17M5 17h12',
    'M4.7 7a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0zM4.7 12a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0zM8.9 17a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0zM10 7h15M10 12h13M14 17h10',
    'M3 7.5h24M3 12.5h24M3 17.5h24M8 3v19',
    'M6 4h18a2.5 2.5 0 0 1 2.5 2.5v11a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1-2.5-2.5v-11A2.5 2.5 0 0 1 6 4zM3.5 9h23M12 4v16M3.5 14.5h23',
    'M11.5 2.5h7a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 10 6V4a1.5 1.5 0 0 1 1.5-1.5zM15 7.5v11M15 12.5H9M15 17.5h6M15 12.5h6M2.5 10.5h6.5v4H2.5zM21 10.5h6.5v4H21zM21 15.5h6.5v4H21z'],
  idx(look) { return Math.max(0, this.IDS.indexOf(look || '')); },
};
const BUL = /^\s*[-•◦]\s*/;
function split2(l) { for (const s of [' | ', ' – ', ' - ', ': ']) { const i = l.indexOf(s); if (i > 0) return [l.slice(0, i).trim(), l.slice(i + s.length).trim()]; } return [l.trim(), '']; }
class LookModel {
  constructor(kind) { this.kind = kind; this.text = ''; this.items = []; this.rows = []; this.head = false; this.w = []; this.fs = 1; this.root = ''; this.kids = []; }
  get cols() { return this.rows[0] ? this.rows[0].length : 2; }
  evenWidths() { const n = this.cols; this.w = Array.from({ length: n }, () => 100 / n); }
  toText() {
    switch (this.kind) {
      case 'list': return this.items.filter(i => i.t.trim()).map(i => (i.sub ? '  ◦ ' : '') + i.t.trim()).join('\n');
      // wie CardLook.kt: mind. ein „|“ je Zeile (sonst teilt split2 „Zug: fährt“ in zwei Zellen), „|“ im Feld → „/“
      case 'table': { const full = this.rows.some(r => r.some(x => x.trim()));   // leere Kopfzeile bleibt stehen (wie CardLook.kt)
        return this.rows.filter((r, i) => (this.head && i === 0 && full) || r.some(x => x.trim())).map(r => { const a = r.map(x => x.trim().replace(/\|/g, '/')); while (a.length && !a[a.length - 1]) a.pop(); if (a.length < 2) a.push(''); return a.join(' | ').trimEnd() || '|'; }).join('\n'); }
      case 'mind': return [this.root.trim()].concat(this.kids.filter(keepKid).flatMap(k => ['- ' + k.t.trim()].concat(k.det.filter(d => d.trim()).map(d => '  - ' + d.trim())))).join('\n').trim();
      default: return this.text.trim();
    }
  }
  meta() {
    if (this.kind === 'table') return JSON.stringify({ head: this.head, w: this.w, fs: this.fs });
    if (this.kind === 'mind') return JSON.stringify({ sides: this.kids.filter(keepKid).map(k => k.side).join('') });
    return '';
  }
  static of(kind, t, q, meta = '') {
    const m = new LookModel(kind), L = String(t || '').split('\n').filter(l => l.trim()); let mo = {}; try { mo = JSON.parse(meta || '{}') || {}; } catch (e) {}
    if (kind === 'list') { L.forEach(l => m.items.push({ t: l.replace(BUL, '').trim(), sub: /^\s{2,}|^\s*◦/.test(l) })); if (!m.items.length) m.items.push({ t: '', sub: false }); }
    else if (kind === 'table') {
      const rows = L.map(l => l.includes('|') ? l.split('|').map(x => x.trim()) : split2(l.replace(BUL, '')));
      const n = Math.min(5, Math.max(2, ...rows.map(r => r.length), Array.isArray(mo.w) ? mo.w.length : 2));   // leere letzte Spalte bleibt (wie CardLook.kt)
      rows.forEach(r => { while (r.length < n) r.push(''); while (r.length > n) { const x = r.pop(); r[r.length - 1] += ' ' + x; } });
      m.rows = rows.length ? rows : [['', ''], ['', '']];
      m.head = !!mo.head; m.fs = Math.max(0, Math.min(3, mo.fs ?? 1));
      if (Array.isArray(mo.w) && mo.w.length === n) m.w = mo.w.slice(); else m.evenWidths();
    } else if (kind === 'mind') {
      if (L.length) {
        if ('sides' in mo || L.some(l => l.startsWith('- '))) { const noRoot = L[0].startsWith('- '); m.root = noRoot ? '' : L[0].trim();
          for (const l of noRoot ? L : L.slice(1)) { if (/^\s{2,}-/.test(l) && m.kids.length) m.kids[m.kids.length - 1].det.push(l.replace(BUL, '')); else m.kids.push({ t: l.replace(BUL, ''), det: [], side: 'l' }); } }
        else { m.root = q.trim().replace(/\?$/, '') || L[0];
          (q.trim() ? L : L.slice(1)).forEach(l => { const p = split2(l.replace(BUL, '')); m.kids.push({ t: p[0], det: p[1] ? [p[1]] : [], side: 'l' }); }); }
      }
      const sides = mo.sides || ''; m.kids.forEach((k, i) => { k.side = (sides[i] === 'l' || sides[i] === 'r') ? sides[i] : (i % 2 ? 'r' : 'l'); });
    } else m.text = t || '';
    return m;
  }
}

/* Antwort im gewählten Aussehen (beim Lernen und als Vorschau im Bearbeiten-Blatt) */
function lookView(m, redF = esc, tune = false, onTune = null) {
  if (m.kind === 'list') return h(`<div class="lk-list">${m.items.filter(i => i.t.trim()).map(i => `<div class="li${i.sub ? ' sub' : ''}"><i></i><span>${redF(i.t)}</span></div>`).join('')}</div>`);
  if (m.kind === 'lines') return h(`<div class="lk-lines">${redF(m.text).replace(/\n/g, '<br>')}</div>`);
  if (m.kind === 'table') {
    const fs = [12, 13.5, 15, 16.5][m.fs] || 13.5;
    const el = h(`<div class="lk-table${tune ? ' tune' : ''}" style="font-size:${fs}px">${m.rows.filter(r => r.some(x => x.trim())).map((r, ri) =>
      `<div class="tr${m.head && ri === 0 ? ' th' : ''}">${r.map((s, ci) => `<div class="td" style="flex:${m.w[ci] ?? 100 / r.length} 1 0">${redF(s)}</div>`).join('')}</div>`).join('')}</div>`);
    if (tune) tableTune(el, m, onTune);
    return el;
  }
  if (m.kind === 'mind') {
    const kids = m.kids.filter(k => k.t.trim());
    const el = h(`<div class="lk-mind"><svg class="mstem"></svg><div class="mroot">${redF(m.root.trim() || 'Oberpunkt')}</div><div class="mcols"><div class="mc l"></div><div class="mc r"></div></div></div>`);
    kids.forEach(k => el.querySelector(k.side === 'l' ? '.mc.l' : '.mc.r').append(h(`<div class="mnode"><b>${redF(k.t)}</b>${k.det.filter(d => d.trim()).map(d => `<span>${redF('– ' + d)}</span>`).join('')}</div>`)));
    // Stamm und Äste nachzeichnen, sobald die Kästchen stehen (wie MindView.dispatchDraw)
    /* Während die Karte sich umdreht (rotateY), ist sie optisch schmal/verzerrt → erst zeichnen, wenn sie wieder flach liegt
       (sonst fehlten die Linien ganz, Fehler 10.12.2026). ResizeObserver merkt Drehungen nicht – daher nachfragen. */
    let tries = 0;
    const draw = () => { if (!el.isConnected) { if (tries++ < 120) requestAnimationFrame(draw); return; }
      const R0 = el.getBoundingClientRect();
      if (el.offsetWidth && Math.abs(R0.width - el.offsetWidth) > 1) { if (tries++ < 240) requestAnimationFrame(draw); return; }
      tries = 0;
      const svg = el.firstChild, R = R0, root = el.querySelector('.mroot').getBoundingClientRect();
      const cx = R.width / 2, top = root.bottom - R.top, rr = 7; let maxY = top, d = '';
      el.querySelectorAll('.mnode').forEach(n => { const b = n.getBoundingClientRect(), y = Math.min(b.top - R.top + 16, b.top - R.top + b.height / 2), left = n.parentElement.classList.contains('l');
        const ex = left ? b.right - R.left : b.left - R.left, dir = left ? -1 : 1; maxY = Math.max(maxY, y);
        d += `M${cx} ${y - rr}Q${cx} ${y} ${cx + dir * rr} ${y}L${ex} ${y}`; });
      if (kids.length) d += `M${cx} ${top}L${cx} ${Math.max(top, maxY - rr)}`;
      svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.innerHTML = `<path d="${d}"/>`; };
    requestAnimationFrame(draw); new ResizeObserver(draw).observe(el);
    return el;
  }
  return h(`<div class="lk-free">${redF(m.text).replace(/\n/g, '<br>')}</div>`);
}
/* Tabelle „Anpassen“: Spaltenbreite an den Strichen ziehen, nie schmaler als 15 % */
function tableTune(el, m, onTune) {
  let drag = -1, x0 = 0, a0 = 0, b0 = 0;
  const near = (x) => { const r = el.querySelector('.tr'); if (!r) return -1; const L = el.getBoundingClientRect().left; const tds = r.children;
    for (let j = 0; j < tds.length - 1; j++) if (Math.abs(tds[j].getBoundingClientRect().right - x) < 16) return j; return -1; };
  el.addEventListener('pointerdown', (e) => { drag = near(e.clientX); if (drag < 0) return; e.stopPropagation(); e.preventDefault(); el.setPointerCapture(e.pointerId); x0 = e.clientX; a0 = m.w[drag]; b0 = m.w[drag + 1]; });
  el.addEventListener('pointermove', (e) => { if (drag < 0) return; const d = (e.clientX - x0) / Math.max(1, el.offsetWidth) * 100, na = Math.max(15, Math.min(a0 + b0 - 15, a0 + d));
    m.w[drag] = na; m.w[drag + 1] = a0 + b0 - na; el.querySelectorAll('.tr').forEach(r => { r.children[drag].style.flexGrow = na; r.children[drag + 1].style.flexGrow = a0 + b0 - na; }); });
  const up = (e) => { if (drag >= 0) { e.stopPropagation(); drag = -1; onTune && onTune(); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* Zeilen per ⋮⋮ verschieben (Aufzählung, Tabelle, Mindmap); lock = so viele oben bleiben fest */
function sortable(box, done, lock = 0) {
  box.querySelectorAll(':scope > .sort').forEach((el, idx) => {
    const hd = el.querySelector('.hd'); if (!hd || idx < lock) return;
    let y0 = 0, to = idx, on = false;
    hd.addEventListener('pointerdown', (e) => { e.preventDefault(); hd.setPointerCapture(e.pointerId); on = true; y0 = e.clientY; to = idx; el.classList.add('lift'); });
    hd.addEventListener('pointermove', (e) => { if (!on) return; const items = [...box.querySelectorAll(':scope > .sort')], dy = e.clientY - y0;
      el.style.transform = `translateY(${dy}px) scale(1.02)`; const mid = items.map(x => x.offsetTop + x.offsetHeight / 2), cy = mid[idx] + dy; to = idx;
      items.forEach((_, j) => { if (j < lock || j === idx) return; if (j > idx && cy > mid[j]) to = Math.max(to, j); if (j < idx && cy < mid[j]) to = Math.min(to, j); });
      const hh = el.offsetHeight + 6; items.forEach((x, j) => { if (j !== idx) x.style.transform = j > idx && j <= to ? `translateY(${-hh}px)` : j >= to && j < idx ? `translateY(${hh}px)` : ''; }); });
    const up = () => { if (!on) return; on = false; box.querySelectorAll(':scope > .sort').forEach(x => { x.style.transform = ''; x.classList.remove('lift'); }); if (to !== idx) done(idx, to); };
    hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
  });
}

/* Bearbeiten-Blatt: „Aussehen der Antwort“ (Gel-Linse mit Symbolen), Vorschau-Karte (antippen = umdrehen), Eingabe je Art */
class LookEd {
  /* split = Umschalter (lookSeg), Vorschau (prev, adj) selbst einsetzen – Bearbeiten-Blatt: Frage und Antwort zuerst (15.12.2026) */
  constructor(col, c, qf, modOf, split) {
    this.col = col; this.qf = qf; this.modOf = modOf;
    this.li = Looks.idx(c && c.look); this.M = LookModel.of(Looks.IDS[this.li], c ? c.a : '', c ? c.q : '', c ? c.lm : '');
    this.back = true; this.tune = false;
    this.prev = h(`<div class="glass lprev" style="--r:22px"></div>`); this.adj = h(`<div class="ladj"></div>`);
    this.ansLab = h(`<div class="lb"></div>`); this.ed = h(`<div class="led"></div>`);
    this.lookSeg = Seg(Looks.NAMES, this.li, (i) => this.switch(i), Looks.ICONS);
    if (!split) { col.append(labeled('Aussehen der Antwort', this.lookSeg));
      col.append(h(`<div class="lb">So sieht die Karte aus · antippen zum Umdrehen</div>`), this.prev, this.adj); }
    press(this.prev, () => { if (!this.tune) this.flip(); });
    qf.addEventListener('input', () => this.card());
  }
  get look() { return this.li === 0 ? '' : Looks.IDS[this.li]; }
  get answer() { return this.M.toText(); }
  get meta() { return this.M.meta(); }
  addAnswer() { this.col.append(this.ansLab, this.ed); this.renderEd(); this.card(); }
  refresh() { this.card(); }
  switch(i) {
    if (i === this.li) return; if (document.activeElement) document.activeElement.blur();
    const t = this.M.toText(); this.li = i; this.M = LookModel.of(Looks.IDS[i], t, this.qf.value, ''); this.tune = false; this.back = true;
    this.renderEd(); this.card(); if (this.onLook) this.onLook(); if (!reduce) this.prev.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
  }
  flip() {
    const p = this.prev; if (reduce) { this.back = !this.back; return this.card(); }
    p.style.transition = 'transform .16s cubic-bezier(.4,0,1,1)'; p.style.transform = 'perspective(1400px) rotateY(90deg)';
    setTimeout(() => { this.back = !this.back; this.card(); p.style.transition = 'none'; p.style.transform = 'perspective(1400px) rotateY(-90deg)'; p.offsetWidth;
      p.style.transition = 'transform .52s var(--spring)'; p.style.transform = 'perspective(1400px) rotateY(0deg)'; setTimeout(() => { p.style.transition = ''; p.style.transform = ''; }, 540); }, 160);
  }
  card() {
    const p = this.prev, q = this.qf.value.trim(), M = this.M; p.innerHTML = '';
    p.append(h(`<div class="tags"><span class="pill">${esc(this.modOf())}</span><span class="pill acc">${this.back ? 'Antwort' : 'Frage'}</span><span style="flex:1"></span><span class="flipl">↻ umdrehen</span></div>`));
    if (this.back) {
      if (q) p.append(h(`<div class="lq">${esc(q)}</div>`));
      if (!M.toText().trim() && M.kind !== 'table') p.append(h(`<div class="lempty">Die Antwort erscheint hier, sobald du sie unten eintippst.</div>`));
      else p.append(lookView(M, esc, this.tune, () => this.card()));
    } else p.append(h(`<div class="lfq">${esc(q || 'Frage')}</div>`), h(`<div class="hint">Antippen zum Umdrehen</div>`));
    const a = this.adj; a.innerHTML = '';
    if (this.back && M.kind === 'table') {
      a.append(chip(this.tune ? 'Fertig' : 'Anpassen', this.tune, () => { this.tune = !this.tune; this.card(); }));
      if (this.tune) a.append(chip('A−', false, () => { M.fs = Math.max(0, M.fs - 1); this.card(); }), chip('A+', false, () => { M.fs = Math.min(3, M.fs + 1); this.card(); }), h(`<span class="tunehint">Striche ziehen = Spaltenbreite</span>`));
    }
  }
  // ---------- Eingabe je Art ----------
  sf(ph, v, cls = '') { const f = field(ph, v); f.classList.add('sf'); if (cls) f.classList.add(cls); return f; }
  ib(label, on, f) { return press(h(`<button class="ib${on ? ' on' : ''}">${label}</button>`), f); }
  addBtn(label, f, small) { return press(h(`<button class="addb${small ? ' sm' : ''}">${label}</button>`), f); }
  hint(s) { return h(`<div class="lhint">${s}</div>`); }
  focusIn(el, last) { if (!el) return; setTimeout(() => { const all = el.querySelectorAll('input,textarea'); const e = last ? all[all.length - 1] : all[0]; if (e) e.focus(); }, 120); }
  redo() { this.renderEd(); this.card(); }
  renderEd() {
    const ed = this.ed; ed.innerHTML = ''; this.ansLab.textContent = 'Antwort · ' + Looks.NAMES[this.li]; const M = this.M;
    if (M.kind === 'list') return this.listEd(); if (M.kind === 'table') return this.tableEd(); if (M.kind === 'mind') return this.mindEd();
    const f = field(M.kind === 'lines' ? 'Antwort – jede Zeile landet auf einer Linie' : 'Antwort (bei Wortlaut genau so, wie er geprüft wird)', M.text, true); f.rows = 4;
    f.addEventListener('input', () => { M.text = f.value; this.card(); });
    ed.append(f, this.hint(M.kind === 'lines' ? 'Jede Zeile landet auf einer Linie, lange Zeilen laufen auf der nächsten weiter.' : 'Text so, wie er auf der Karte stehen soll.'));
  }
  listEd() {
    const M = this.M, box = h(`<div></div>`);
    M.items.forEach((it, i) => {
      const r = h(`<div class="sort lrow2${it.sub ? ' sub' : ''}"><span class="hd">⋮⋮</span></div>`);
      const f = this.sf('Punkt', it.t); f.enterKeyHint = 'next';
      f.addEventListener('input', () => { it.t = f.value; this.card(); });
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); M.items.splice(i + 1, 0, { t: '', sub: it.sub }); this.redo(); this.focusIn(this.ed.firstChild.children[i + 1]); } });   // nach redo() steht eine neue Liste
      r.append(f, this.ib('⇥', it.sub, () => { it.sub = !it.sub; this.redo(); }), this.ib('✕', false, () => { M.items.splice(i, 1); if (!M.items.length) M.items.push({ t: '', sub: false }); this.redo(); }));
      box.append(r);
    });
    this.ed.append(box); sortable(box, (x, y) => { M.items.splice(y, 0, M.items.splice(x, 1)[0]); this.redo(); });
    this.ed.append(this.addBtn('+ Punkt', () => { M.items.push({ t: '', sub: false }); this.redo(); this.focusIn(this.ed.firstChild.lastChild); }),
      this.hint('⇥ macht einen Unterpunkt · „Weiter“ auf der Tastatur = neuer Punkt · ⋮⋮ ziehen zum Verschieben'));
  }
  tableEd() {
    const M = this.M, n = M.cols, box = h(`<div></div>`);
    M.rows.forEach((r, ri) => {
      const H = M.head && ri === 0, rv = h(`<div class="sort trow"><span class="hd"${H ? ' style="opacity:0"' : ''}>⋮⋮</span></div>`);
      r.forEach((s, ci) => { const f = this.sf(H ? 'Überschrift' : '…', s, H ? 'thf' : 'tdf'); f.addEventListener('input', () => { r[ci] = f.value; this.card(); }); rv.append(f); });
      rv.append(this.ib('✕', false, () => { if (M.rows.length > 1) M.rows.splice(ri, 1); this.redo(); }));
      box.append(rv);
    });
    this.ed.append(box); sortable(box, (x, y) => { M.rows.splice(y, 0, M.rows.splice(x, 1)[0]); this.redo(); }, M.head ? 1 : 0);
    const fl = h(`<div class="flow"></div>`);
    fl.append(this.addBtn('+ Zeile', () => { M.rows.push(Array(n).fill('')); this.redo(); this.focusIn(this.ed.firstChild.lastChild); }),
      this.addBtn('+ Spalte', () => { if (n >= 5) return toast('Höchstens 5 Spalten – sonst wird es zu eng'); M.rows.forEach(r => r.push('')); M.evenWidths(); this.redo(); }));
    if (n > 2) fl.append(this.addBtn('− Spalte', () => { M.rows.forEach(r => r.pop()); M.evenWidths(); this.redo(); }));
    fl.append(this.addBtn(M.head ? 'Kopfzeile aus' : 'Kopfzeile an', () => { M.head = !M.head; this.redo(); }));
    this.ed.append(fl, this.hint('Kopfzeile = erste Zeile fett und farbig · ⋮⋮ ziehen zum Verschieben · Spaltenbreite und Schrift: oben „Anpassen“'));
  }
  mindEd() {
    const M = this.M, root = this.sf('Oberpunkt', M.root, 'rootf'); root.addEventListener('input', () => { M.root = root.value; this.card(); });
    this.ed.append(root, h(`<div class="lb" style="margin-top:12px">Unterpunkte</div>`));
    const box = h(`<div></div>`);
    M.kids.forEach((k, i) => {
      const nd = h(`<div class="sort mnd"></div>`), top = h(`<div class="lrow2"><span class="hd">⋮⋮</span></div>`);
      const f = this.sf('Unterpunkt', k.t); f.addEventListener('input', () => { k.t = f.value; this.card(); });
      top.append(f, this.ib(k.side === 'l' ? '◀' : '▶', true, () => { k.side = k.side === 'l' ? 'r' : 'l'; this.redo(); }), this.ib('✕', false, () => { M.kids.splice(i, 1); this.redo(); }));
      nd.append(top);
      k.det.forEach((d, j) => { const r = h(`<div class="lrow2 det"></div>`), g = this.sf('weiterer Punkt', d, 'tdf');
        g.addEventListener('input', () => { k.det[j] = g.value; this.card(); }); r.append(g, this.ib('✕', false, () => { k.det.splice(j, 1); this.redo(); })); nd.append(r); });
      nd.append(this.addBtn('+ weiterer Punkt', () => { k.det.push(''); this.redo(); this.focusIn(this.ed.querySelectorAll('.mnd')[i], true); }, true));
      box.append(nd);
    });
    this.ed.append(box); sortable(box, (x, y) => { M.kids.splice(y, 0, M.kids.splice(x, 1)[0]); this.redo(); });
    this.ed.append(this.addBtn('+ Unterpunkt', () => { const l = M.kids.filter(k => k.side === 'l').length; M.kids.push({ t: '', det: [], side: l > M.kids.length - l ? 'r' : 'l' }); this.redo(); this.focusIn(this.ed.querySelector('.mnd:last-of-type')); }),
      this.hint('◀ ▶ = links oder rechts vom Stamm · ⋮⋮ ziehen zum Verschieben · Kästchen wachsen mit dem Text'));
  }
}
