/* Kalender (CalendarPage.kt, MonthGrid.kt, Forms.kt EntrySheet, CalSettings.kt CalSheet):
   Monat (Raster + Tagesliste) oder Liste mit Suche, Einträge anlegen/ändern/löschen, Auswahl mit Rückgängig, Aufräumen. */
'use strict';

/* ---------- Daten (Data.kt) ---------- */
extend(Data, {
  MON: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  EX_T: { written: 'Schriftliche Prüfung', oral: 'Mündliche Prüfung', other: 'Prüfung' },
  rows: [],
  timeRange: (e) => e.time ? e.time + (e.end ? '–' + e.end : '') + ' Uhr' : '',
  get greyPast() { return Store.get('greyPast', true); }, set greyPast(v) { Store.set('greyPast', v); },
  get remDef() { return Store.get('remDef', '1d'); }, set remDef(v) { Store.set('remDef', v); },
  /* Vorgegebene Termine, die gelöscht wurden (zum Zurückholen) */
  missingSeed() { const have = new Set(this.cal.map(e => e.id)); return this.seed(this.rows).filter(e => !have.has(e.id)); },
  /* Löschen mit Rückgängig: gibt den Stand vorher zurück */
  removeWhere(f) { const before = this.cal.slice(); this.cal = this.cal.filter(e => !f(e)); this.saveCal(); return before; },
  restoreCal(before) { this.cal = before.slice(); this.saveCal(); },
});
const CAL = 6;   // Seiten-Nummer wie MainActivity.CAL (Unterseite von Start)

/* Termine haben sich geändert: alles neu zeichnen, was Termine zeigt (a.refreshDates) */
function refreshDates() { render(App.cur, false); }

/* ---------- Kleine Bausteine (Ui.kt, CalSettings.kt) ---------- */
/* Schalter: grün mit weißem Knopf, federt (Toggle) */
function toggle(on, onChange) {
  const el = h(`<button class="tgl${on ? ' on' : ''}" role="switch" aria-checked="${on}"><i></i></button>`);
  el.addEventListener('click', () => { on = !on; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); onChange(on); });
  return el;
}
function switchRow(title, sub, on, onChange, line = true) {
  const r = h(`<div class="swrow${line ? ' line' : ''}"><div class="tx"><span>${esc(title)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`);
  r.append(toggle(on, onChange)); return r;
}
/* Farbiges Feld mit weißem Symbol (TileIcon) */
const tileIcon = (d, c1, c2) => `<span class="tilei" style="background:linear-gradient(180deg,${c1},${c2})"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`;
/* Runder Auswahl-Haken mit Feder (CheckDot) */
const checkDot = () => h(`<span class="ckd"><svg viewBox="0 0 24 24"><path d="M7 12.5l3.6 3.6L17.3 8.9"/></svg></span>`);
/* Schwebende Leiste, deckend wie ein Blatt (floatBg) */
/* Drückfläche, die zusätzlich langes Drücken kennt (LongPress): 450 ms, danach kein zusätzliches Antippen */
function longPress(el, onTap, onLong) {
  let t = 0, fired = false, x0 = 0, y0 = 0;
  press(el, () => { if (!fired) onTap(); });
  el.addEventListener('pointerdown', (e) => { fired = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(t);
    t = setTimeout(() => { fired = true; navigator.vibrate && navigator.vibrate(12); onLong(); }, 450); });
  el.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(t); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => el.addEventListener(k, () => clearTimeout(t)));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}
/* „noch X Tage“ (gelb, wenn es bald so weit ist) */
const badgeEl = (d, soon = 3) => h(cdBadge(d, soon));

/* ---------- Monatsraster (MonthGrid): Tippen wählt einen Tag, Wischen blättert den Monat ---------- */
function MonthGrid(compact, onPick, onSwipe) {
  const el = h(`<div class="mgrid${compact ? ' compact' : ''}"><div class="mwd">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(s => `<span>${s}</span>`).join('')}</div><div class="mcells"></div></div>`);
  const box = el.lastChild;
  el.set = (month, sel, bd) => {
    box.innerHTML = ''; const t = Data.todayIso();
    const lead = (month.getDay() + 6) % 7, start = new Date(month); start.setDate(1 - lead);
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), rows = Math.ceil((lead + days) / 7);
    for (let i = 0; i < rows * 7; i++) {
      const k = iso(start), out = start.getMonth() !== month.getMonth(), kinds = [...new Set((bd[k] || []).map(e => e.type))];
      const c = h(`<button class="mc${k === sel ? ' sel' : k === t ? ' today' : ''}${out ? ' out' : k < t ? ' past' : ''}" data-k="${k}"><b>${start.getDate()}</b>${kinds.length ? `<span class="mdots">${kinds.map(x => `<i class="k-${x}"></i>`).join('')}</span>` : ''}</button>`);
      box.append(c); start.setDate(start.getDate() + 1);
    }
  };
  /* Antippen / Wischen: erst nach 10 px entscheiden, ob gewischt wird */
  let sx = 0, sy = 0, decided = false, swiping = false, pressed = null;
  el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; decided = false; swiping = false; pressed = e.target.closest('.mc'); pressed && pressed.classList.add('dn'); });
  el.addEventListener('pointermove', (e) => { const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!decided && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) { decided = true; swiping = Math.abs(dx) > Math.abs(dy); pressed && pressed.classList.remove('dn'); } });
  el.addEventListener('pointerup', (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; pressed && pressed.classList.remove('dn');
    if (swiping && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
    else if (!decided) { const c = e.target.closest('.mc'); if (c && c === pressed) onPick(c.dataset.k); } pressed = null; });
  el.addEventListener('pointercancel', () => { pressed && pressed.classList.remove('dn'); pressed = null; });
  el.style.touchAction = 'pan-y';
  /* Monatswechsel: gleitet von der Seite herein */
  el.slide = (dir) => { if (!dir || reduce) return; box.animate([{ transform: `translateX(${dir * 30}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.9,.25,1)' }); };
  return el;
}

/* ---------- Kalender-Seite ---------- */
const CalPage = {
  month: null, sel: null, view: 0, past: false, query: '',
  selMode: false, picked: new Set(), rows: new Map(),
  show(day, monthView) { this.sel = day; this.month = dOf(day); this.month.setDate(1); if (monthView) this.view = 0; },
  build(col) {
    if (!this.sel) this.show(Data.todayIso(), true);
    const head = h(`<div class="calhead"><div class="l"></div></div>`); this.head = head;
    head.firstChild.append(chip('‹ Start', false, () => go(0)), h(`<h1>Kalender</h1>`));
    head.append(press(h(`<button class="ibtn glass" aria-label="Termine schicken"><svg class="i" viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6"/></svg></button>`), () => ChatWeb.open("typeof shareEvents==='function'&&shareEvents()")),
      press(h(`<button class="ibtn glass" aria-label="Kalender-Einstellungen">${ico(ICON.GEAR)}</button>`), () => CalSheet.open()),
      press(h(`<button class="ibtn glass" aria-label="Neuer Eintrag"><svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`), () => EntrySheet.open(null, this.sel)));
    col.append(head);
    this.seg = Seg(['Monat', 'Liste'], this.view, (i) => { if (this.selMode && i === 0) this.leaveSel(); this.view = i; this.fillBody(true); });
    col.append(this.seg);
    this.body = h(`<div></div>`); col.append(this.body);
    this.fillBody(false);
    stagger(col);
  },
  refresh(anim) { if (this.selMode) this.leaveSel(); this.fillBody(anim); },
  fillBody(anim) {
    const b = this.body; if (!b) return; b.innerHTML = '';
    const parts = this.view === 0 ? this.monthView(b) : this.listView(b);
    if (anim) parts.forEach((v, i) => rise(v, i));
  },

  /* ---------- Monat ---------- */
  monthView(b) {
    this.listBox = null; this.rows.clear();
    const box = h(`<div class="glass calbox" style="--r:24px"><div class="calnav"></div></div>`), nav = box.firstChild;
    const navBtn = (s, f) => press(h(`<button class="nvb">${s}</button>`), f);
    this.monthLbl = h(`<b></b>`);
    nav.append(navBtn('‹', () => this.step(-1)), this.monthLbl,
      press(h(`<button class="todayb">Heute</button>`), () => { this.sel = Data.todayIso(); const m = today0(); m.setDate(1); const d = Math.sign(m - this.month); this.month = m; this.renderMonth(d); }),
      navBtn('›', () => this.step(1)));
    this.grid = MonthGrid(false, (k) => { const m = dOf(k); m.setDate(1); const d = Math.sign(m - this.month); this.sel = k; this.month = m; this.renderMonth(d); }, (k) => this.step(k));
    box.append(this.grid); b.append(box);
    const legend = h(`<div class="callegend">${[['LEK', 'accent'], ['Prüfung', 'red'], ['Eigener Eintrag', 'green']].map(([t, c]) => `<span><i style="background:var(--${c})"></i>${t}</span>`).join('')}</div>`);
    b.append(legend);
    this.dayBox = h(`<div></div>`); b.append(this.dayBox);
    const upSec = sec('Als Nächstes'); b.append(upSec);
    const up = h(`<div></div>`); b.append(up);
    const list = Data.upcoming(5);
    if (!list.length) up.append(this.empty('Kein Eintrag mit Countdown.'));
    list.forEach(e => up.append(this.evRow(e, () => EntrySheet.open(e, e.date))));
    this.renderMonth(0);
    return [box, legend, this.dayBox, upSec, up];
  },
  step(k) { const m = new Date(this.month); m.setMonth(m.getMonth() + k); this.month = m; this.renderMonth(k); },
  renderMonth(dir) {
    this.monthLbl.textContent = Data.MON[this.month.getMonth()] + ' ' + this.month.getFullYear();
    const bd = Data.byDay();
    this.grid.set(this.month, this.sel, bd); this.grid.slide(Math.max(-1, Math.min(1, dir)));
    const box = this.dayBox; box.innerHTML = '';
    const dd = Data.daysTo(this.sel);
    box.append(sec(Data.fmt(this.sel) + (dd === 0 ? ' · heute' : dd === 1 ? ' · morgen' : '')));
    (bd[this.sel] || []).forEach(e => box.append(this.dayRow(e)));
    box.append(press(h(`<div class="glass caladd" style="--r:20px"><span class="plus">+</span><div class="tx"><b>Eintrag an diesem Tag</b><span>Termin oder Infos zum Tag</span></div></div>`), () => EntrySheet.open(null, this.sel)));
  },
  /* Eintrag am gewählten Tag: Uhrzeit, Farbstreifen, Titel, Thema, Ort, Infos, Countdown. Lange drücken → Auswahl */
  dayRow(e) {
    const d = Data.daysTo(e.date), sub = Data.subOf(e);
    const r = h(`<div class="glass calday" style="--r:18px"><i class="stripe" style="background:${kindColor(e.type)}"></i>
      <div class="tm">${e.time ? `<b>${esc(e.time)}</b>${e.end ? `<span>${esc(e.end)}</span>` : ''}` : '<b>ganzer</b><b>Tag</b>'}</div>
      <div class="tx"><b>${esc(Data.headOf(e))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${e.loc ? `<span>${esc(e.loc)}</span>` : ''}${e.note ? `<span class="nt">${esc(e.note)}</span>` : ''}</div></div>`);
    if (e.cd && Data.cdOn && d >= 0) { const bb = badgeEl(d); bb.classList.add('mt8'); r.querySelector('.tx').append(bb); }
    return longPress(r, () => EntrySheet.open(e, e.date), () => this.enterSel(e.id, e.date < Data.todayIso()));
  },

  /* ---------- Liste ---------- */
  listView(b) {
    const search = field('Suchen: Titel, Ort, Infos …', this.query); search.type = 'search'; search.enterKeyHint = 'search';
    search.addEventListener('input', () => { this.query = search.value; this.fillList(); });
    b.append(search);
    const chips = h(`<div class="chips calchips"></div>`);
    const chipsFill = () => { chips.innerHTML = '';
      chips.append(chip('Ab heute', !this.past, () => { this.past = false; chipsFill(); this.fillList(); }),
        chip('Alle, auch vergangene', this.past, () => { this.past = true; chipsFill(); this.fillList(); })); };
    chipsFill(); b.append(chips);
    this.listBox = h(`<div class="callist"></div>`); b.append(this.listBox);
    this.fillList();
    return [search, chips, this.listBox];
  },
  visible() {
    const q = fold(this.query.trim()), t = Data.todayIso();
    return Data.all().filter(e => (this.past || q || e.date >= t) &&
      (!q || fold([Data.headOf(e), Data.subOf(e), e.title, e.loc, e.note].join(' ')).includes(q)));
  },
  fillList() {
    const box = this.listBox; if (!box) return; box.innerHTML = ''; this.rows.clear();
    const q = fold(this.query.trim()), t = Data.todayIso(), ev = this.visible();
    if (this.selMode) { const ids = new Set(ev.map(e => e.id)); [...this.picked].forEach(id => { if (!ids.has(id)) this.picked.delete(id); }); this.updateSel(); }
    if (!ev.length) { box.append(this.empty(!Data.cal.length ? 'Der Kalender ist leer.\nÜber das Zahnrad oben kannst du die vorgegebenen Termine zurückholen.' : q ? 'Nichts gefunden.' : 'Keine kommenden Termine.')); return; }
    /* Treffer gelb markieren (nur wenn die Stelle eindeutig ist) */
    const mk = (s) => { if (!q) return esc(s); const f = fold(s), i = f.length === s.length ? f.indexOf(q) : -1;
      return i < 0 ? esc(s) : esc(s.slice(0, i)) + `<mark>${esc(s.slice(i, i + q.length))}</mark>` + esc(s.slice(i + q.length)); };
    let lastM = '', mHead = null; const groups = {};
    ev.forEach(e => (groups[e.date] ||= []).push(e));
    Object.keys(groups).sort().forEach(k => {
      const c = dOf(k), m = Data.MON[c.getMonth()] + ' ' + c.getFullYear();
      if (m !== lastM) { mHead = h(`<div class="calm">${m.toUpperCase()}</div>`); box.append(mHead); lastM = m; }
      const dayRow = h(`<div class="calld"><div class="dn"><b${k === t ? ' class="t"' : ''}>${c.getDate()}</b><span>${WD[c.getDay()]}</span></div><div class="evs"></div></div>`);
      dayRow.mHead = mHead;
      groups[k].forEach(e => {
        let info = e.time ? Data.timeRange(e) : 'ganztägig'; const sub = Data.subOf(e);
        info = esc(info) + (sub ? ' · ' + mk(sub) : '') + (e.loc ? ' · ' + mk(e.loc) : '');
        const nl = q && e.note && fold(e.note).includes(q) ? (e.note.split('\n').find(l => fold(l).includes(q)) || '') : '';
        const p = h(`<div class="glass calle${this.picked.has(e.id) ? ' picked' : ''}" style="--r:16px"><i class="stripe" style="background:${kindColor(e.type)}"></i>
          <div class="tx${Data.greyPast && e.date < t ? ' old' : ''}"><b>${mk(Data.headOf(e))}</b><span>${info}</span>${nl ? `<span>${mk(nl)}</span>` : ''}</div></div>`);
        const ck = checkDot(); p.prepend(ck); if (this.selMode) { p.classList.add('selm'); ck.classList.toggle('on', this.picked.has(e.id)); }
        longPress(p, () => this.selMode ? this.toggle(e.id) : EntrySheet.open(e, e.date), () => this.selMode ? this.toggle(e.id) : this.enterSel(e.id, false));
        dayRow.lastChild.append(p);
        this.rows.set(e.id, { p, ck, dayRow });
      });
      box.append(dayRow);
    });
    box.style.paddingBottom = this.selMode ? '84px' : '';
  },

  /* ---------- Auswahl-Modus (mehrere Einträge zusammen löschen) ---------- */
  enterSel(first, all) {
    if (App.cur !== CAL) return;
    if (this.selMode) { if (first != null && !this.picked.has(first)) this.toggle(first); return; }
    this.picked.clear(); if (first != null) this.picked.add(first);
    this.selMode = true;
    if (this.view !== 1 || (all && !this.past)) { this.view = 1; if (all) this.past = true; this.seg.set(1); this.fillBody(true); }
    else {
      [...this.rows.values()].forEach((r, i) => this.slideIn(r, i));
      const r = this.rows.get(first); if (r) { r.ck.classList.add('on'); r.p.classList.add('picked'); }
      this.listBox.style.paddingBottom = '84px';
    }
    this.showBars(); this.updateSel();
  },
  /* Haken gleitet herein, der Inhalt gleitet mit Feder nach */
  slideIn(r, i) {
    r.p.classList.add('selm'); r.ck.classList.remove('on');
    if (reduce) return; const delay = Math.min(i, 14) * 14;
    [...r.p.children].filter(c => c !== r.ck).forEach(v => v.animate([{ transform: 'translateX(-34px)' }, { transform: 'none' }], { duration: 560, delay, easing: 'cubic-bezier(.34,1.3,.64,1)', fill: 'backwards' }));
    r.ck.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: delay + 60, easing: 'cubic-bezier(.34,1.6,.64,1)', fill: 'backwards' });
  },
  toggle(id) {
    const r = this.rows.get(id); if (!r) return;
    if (this.picked.has(id)) this.picked.delete(id); else this.picked.add(id);
    const on = this.picked.has(id); r.ck.classList.toggle('on', on); r.p.classList.toggle('picked', on);
    this.updateSel();
  },
  updateSel() {
    const n = this.picked.size; if (!this.top) return;
    this.top.querySelector('b').textContent = n === 0 ? 'Auswählen' : n === 1 ? '1 ausgewählt' : `${n} ausgewählt`;
    const ids = [...this.rows.keys()];
    this.allBtn.textContent = ids.length && ids.every(id => this.picked.has(id)) ? 'Keine' : 'Alle';
    this.delBtn.textContent = n === 0 ? 'Löschen' : `Löschen (${n})`; this.delBtn.disabled = n === 0; this.delBtn.style.opacity = n > 0 ? 1 : .4;
    this.dock.querySelector('span').innerHTML = n === 0 ? 'Einträge antippen,<br>um sie auszuwählen' : 'Lange drücken wählt<br>auch gleich aus';
  },
  /* Oben „Abbrechen · N ausgewählt · Alle“, unten die Löschleiste – beide gleiten mit Feder herein */
  showBars() {
    this.removeBars();
    const top = h(`<div class="selbar top"><b></b></div>`);
    top.prepend(press(h(`<button class="chip">Abbrechen</button>`), () => this.leaveSel()));
    this.allBtn = press(h(`<button class="chip on">Alle</button>`), () => this.selectAll()); top.append(this.allBtn);
    const dock = h(`<div class="selbar bot"><span></span></div>`);
    this.delBtn = press(h(`<button class="btn danger sm">Löschen</button>`), () => this.deletePicked()); dock.append(this.delBtn);
    document.body.append(top, dock); this.top = top; this.dock = dock;
    HelpDock.show(false, 'sel');
    this.head.classList.remove('in'); this.head.style.animation = 'none';   // die Einblend-Animation hält sonst opacity/transform fest
    this.head.style.transition = 'opacity .26s, transform .26s'; this.head.style.opacity = 0; this.head.style.transform = 'translateY(-12px)';
    if (!reduce) { top.animate([{ transform: 'translateY(-120px)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.34,1.25,.64,1)' });
      dock.animate([{ transform: 'translateY(140px)' }, { transform: 'none' }], { duration: 650, delay: 40, easing: 'cubic-bezier(.34,1.25,.64,1)', fill: 'backwards' }); }
  },
  removeBars() { const had = !!this.dock; this.top && this.top.remove(); this.dock && this.dock.remove(); this.top = this.dock = null; if (had) HelpDock.show(true, 'sel'); },
  selectAll() {
    const ids = [...this.rows.keys()], all = ids.length && ids.every(id => this.picked.has(id));
    ids.forEach(id => { const r = this.rows.get(id); if (all) this.picked.delete(id); else this.picked.add(id); r.ck.classList.toggle('on', !all); r.p.classList.toggle('picked', !all); });
    this.updateSel();
  },
  /* Auswahl beenden: Haken verschwinden, Inhalt gleitet zurück, Leisten gleiten hinaus */
  leaveSel() {
    if (!this.selMode) return; this.selMode = false; this.picked.clear();
    const top = this.top, dock = this.dock; this.top = this.dock = null; HelpDock.show(true, 'sel');
    if (this.head) { this.head.style.transition = 'opacity .52s .12s, transform .52s .12s cubic-bezier(.34,1.3,.64,1)'; this.head.style.opacity = ''; this.head.style.transform = ''; }
    const out = (el, y) => { if (!el) return; if (reduce) return el.remove(); el.animate([{ transform: 'none' }, { transform: `translateY(${y}px)` }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = () => el.remove(); };
    out(top, -120); out(dock, 140);
    [...this.rows.values()].forEach((r, i) => {
      r.p.classList.remove('picked'); r.ck.classList.remove('on');
      if (reduce) { r.p.classList.remove('selm'); return; }
      r.ck.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.3)' }], { duration: 160, delay: Math.min(i, 14) * 10 }).onfinish = () => {
        r.p.classList.remove('selm');
        [...r.p.children].filter(c => c !== r.ck).forEach(v => v.animate([{ transform: 'translateX(34px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.34,1.3,.64,1)' }));
      };
    });
    if (this.listBox) this.listBox.style.paddingBottom = '';
  },
  /* Beim Seitenwechsel: sofort und ohne Animation aufräumen */
  closeSel() { if (!this.selMode) return; this.selMode = false; this.picked.clear(); this.removeBars(); if (this.head) { this.head.style.opacity = ''; this.head.style.transform = ''; } },
  back() { if (!this.selMode) return false; this.leaveSel(); return true; },
  /* Ausgewählte löschen: Zeilen verblassen, die Liste schließt sich weich, unten „Rückgängig“ */
  deletePicked() {
    const ids = new Set(this.picked), n = ids.size; if (!n) return;
    const before = Data.removeWhere(e => ids.has(e.id));
    const gone = [...ids].map(id => this.rows.get(id)).filter(Boolean);
    this.leaveSel();
    const box = this.listBox;
    if (!box || reduce) this.fillList();
    else {
      gone.forEach(r => r.p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 200, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'forwards' }));
      setTimeout(() => {
        if (this.listBox !== box) return;
        const coll = (el) => { const hh = el.offsetHeight, mb = getComputedStyle(el).marginBottom; el.style.overflow = 'hidden';
          el.animate([{ height: hh + 'px', marginBottom: mb }, { height: '0px', marginBottom: '0px' }], { duration: 460, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => el.remove(); };
        const days = new Set(gone.map(r => r.dayRow));
        days.forEach(d => { const rest = [...d.lastChild.children].filter(p => !gone.some(r => r.p === p)); if (!rest.length) coll(d); else gone.filter(r => r.dayRow === d).forEach(r => coll(r.p)); });
        /* leere Monate mit entfernen */
        const heads = new Set([...days].map(d => d.mHead));
        heads.forEach(mh => { const still = [...box.children].some(c => c.mHead === mh && !(days.has(c) && ![...c.lastChild.children].some(p => !gone.some(r => r.p === p)))); if (!still && mh) coll(mh); });
        ids.forEach(id => this.rows.delete(id));
        if (!this.rows.size) setTimeout(() => { if (this.listBox === box) this.fillList(); }, 470);
      }, 190);
    }
    Undo.show(n === 1 ? '1 Eintrag gelöscht' : `${n} Einträge gelöscht`, () => { Data.restoreCal(before); if (App.cur === CAL) this.fillBody(true); else refreshDates(); });
  },

  empty(s) { const e = emptyCard(s); e.style.whiteSpace = 'pre-line'; return e; },
  /* Zeile für „Als Nächstes“: Nummernfeld (LEK n / Prüfung / Tag), Titel, Thema, Datum, Countdown */
  evRow(e, onTap) {
    const d = Data.daysTo(e.date), sub = Data.subOf(e);
    const [txt, col] = e.type === 'lek' ? [`LEK<br>${e.n}`, 'accent'] : e.type === 'ex' ? ['Prü-<br>fung', 'red'] : [String(dOf(e.date).getDate()), 'green'];
    const r = h(`<div class="glass calev" style="--r:18px"><span class="nb${e.type === 'own' ? ' big' : ''}" style="color:var(--${col});background:rgba(255,255,255,.08);background:color-mix(in srgb,var(--${col}) 13%,transparent)">${txt}</span>
      <div class="tx"><b>${esc(Data.headOf(e))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}<span>${Data.fmt(e.date)}${e.time ? ' · ' + esc(Data.timeRange(e)) : ''}</span></div></div>`);
    if (e.type === 'lek' && Data.lekDone(e)) r.querySelector('.tx').append(h(`<div class="mt6">${Exam.resBadge(e.res, true)}</div>`));   // Ergebnis steht jetzt hier (nicht mehr unter „Üben“)
    else if (e.cd && Data.cdOn) { const bb = badgeEl(d); bb.classList.add('mt6'); r.querySelector('.tx').append(bb); }
    return press(r, onTap);
  },
};
App.pages[CAL] = CalPage;

/* ---------- Neuer Eintrag / Eintrag bearbeiten – alles änderbar und löschbar, auch LEKs und Prüfungen ---------- */
const EntrySheet = {
  TYPES: ['own', 'lek', 'ex'], EX: ['written', 'oral', 'other'], REMS: ['none', 'day', '1d', '1w'],
  /* pre: { type, sub } – z. B. aus „Üben“ („LEK eintragen“, „Termin eintragen“) */
  open(e, date, pre = {}) {
    const T = this.TYPES, EX = this.EX, REMS = this.REMS;
    let type = Math.max(0, T.indexOf(e ? e.type : pre.type || 'own'));
    let mod = (e && e.n > 0) ? e.n : ((Data.all().find(x => x.type === 'lek' && !Data.isOver(x)) || {}).n || 5);
    let ex = Math.max(0, EX.indexOf((e && e.sub) || pre.sub || 'written'));
    let day = (e && e.date) || date || Data.todayIso(), from = e ? e.time : '', to = e ? e.end : '', cd = e ? e.cd : false;
    let rem = Math.max(0, REMS.indexOf(e ? e.rem : Data.remDef)), lastAuto = '';
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">${e ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2>`));
      // geschriebene LEK: Ergebnis eintragen (früher unter „Üben → LEKs“)
      if (e && e.type === 'lek' && Data.lekDone(e)) {
        const r = Data.cal.find(x => x.id === e.id) || e;
        const m = mrow(r.res ? 'Ergebnis ändern' : 'Ergebnis eintragen', `${Exam.resBadge(r.res, true)} ${esc(r.res ? resText(r.res) : 'Bestanden? Wie viele Punkte?')}`, () => { Sheet.close(); setTimeout(() => Exam.result(r), 330); });
        m.classList.add('mb14'); col.append(m);
      } else if (e && e.type === 'lek') {
        const m = mrow(`Für LEK ${e.n} üben`, `Fragen aus ${esc(Pool.deckOf(e.n))} – gemischt`, () => { Sheet.close(); Exam.forLek(e); go(2); });
        m.classList.add('mb14'); col.append(m);
      }
      const name = field('z. B. Lerngruppe, Praxistag, Arzttermin', e ? e.title : '');
      const auto = () => T[type] === 'lek' ? `LEK ${mod} · Modul ${mod}` : T[type] === 'ex' ? (Data.EX_T[EX[ex]] || 'Prüfung') : '';
      /* Titel-Vorschlag für LEK / Prüfung – ein eigener Titel bleibt erhalten */
      const autoTitle = () => { const v = name.value; if (!v.trim() || v === lastAuto) { lastAuto = auto(); name.value = lastAuto; } };
      const mods = h(`<div class="chips"></div>`);
      const fillMods = () => { mods.innerHTML = ''; for (let i = 1; i <= 12; i++) mods.append(chip(`Modul ${i}`, i === mod, () => { mod = i; fillMods(); autoTitle(); })); };
      fillMods();
      const lekRow = labeled('Modul (LEK n = Modul n)', mods);
      const exRow = labeled('Welche Prüfung?', Seg(['Schriftlich', 'Mündlich', 'Andere'], ex, (i) => { ex = i; autoTitle(); }));
      const typeUI = () => { lekRow.hidden = T[type] !== 'lek'; exRow.hidden = T[type] !== 'ex'; };
      col.append(labeled('Art', Seg(['Termin', 'LEK', 'Prüfung'], type, (i) => { type = i; typeUI(); autoTitle(); })), lekRow, exRow, labeled('Titel', name));
      /* Datum und Uhrzeit: die Auswahl des Geräts (am iPhone das Rad), sichtbar wie ein Eingabefeld */
      const pick = (kind, val, ph, set, clear) => {
        const w = h(`<label class="fld pickf"><span></span><input type="${kind}"></label>`), sp = w.firstChild, inp = w.lastChild;
        const show = (v) => { sp.textContent = v ? (kind === 'date' ? Data.fmt(v) : v) : ph; w.classList.toggle('empty', !v); };
        inp.value = val; show(val);
        inp.addEventListener('change', () => { if (!inp.value && kind === 'date') { inp.value = val; return; } val = inp.value; set(val); show(val); });
        if (clear) { const x = h(`<button class="pclr" aria-label="Keine Uhrzeit">×</button>`); x.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); inp.value = ''; val = ''; set(''); show(''); }); w.append(x); w.classList.add('has-x'); }
        return w;
      };
      col.append(labeled('Datum', pick('date', day, '', (v) => { day = v; })));
      const times = h(`<div class="row2"></div>`);
      times.append(labeled('Von (freiwillig)', pick('time', from, '–', (v) => { from = v; }, true)), labeled('Bis (freiwillig)', pick('time', to, '–', (v) => { to = v; }, true)));
      col.append(times);
      const loc = field('z. B. Schulungsraum, Stellwerk', e ? e.loc : '');
      col.append(labeled('Ort (freiwillig)', loc));
      const note = field('Was ist an dem Tag? Was soll ich mitbringen? …', e ? e.note : '', true);
      col.append(labeled('Infos zum Tag', note));
      col.append(labeled('Erinnerung', Seg(['Keine', 'Am Tag', '1 Tag vorher', '1 Woche'], rem, (i) => { rem = i; })));
      col.append(switchRow('Countdown', 'Unter „Als Nächstes“ mit „noch X Tage“', cd, (v) => { cd = v; }, false));
      let made = 0;
      col.append(btn('Speichern', 'mt14', () => {
        const title = name.value.trim() || auto();
        if (!title) return toast('Bitte einen Titel eintragen');
        if (from && to && to < from) return toast('„Bis“ liegt vor „Von“');
        const t = T[type];
        // zweiter Tipp auf „Speichern“: denselben neuen Eintrag nehmen, nicht noch einen anlegen
        let target = e ? Data.cal.find(x => x.id === e.id) : made ? Data.cal.find(x => x.id === made) : null;
        if (!target) { made = Date.now(); target = { id: made, type: t, date: day, time: '', end: '', title: '', loc: '', note: '', rem: Data.remDef, app: true, push: true, cd: false, n: 0, sub: '' }; Data.cal.push(target); }
        Object.assign(target, { type: t, date: day, time: from, end: to, title, loc: loc.value.trim(), note: note.value.trim(), cd, rem: REMS[rem], n: t === 'lek' ? mod : 0, sub: t === 'ex' ? EX[ex] : '' });
        Data.saveCal();
        if (App.cur === CAL) CalPage.show(day, false);
        Sheet.close(); refreshDates(); toast('Gespeichert');
      }));
      if (e) {
        const conf = confirmBox('Diesen Eintrag löschen?', 'Das kann man nicht rückgängig machen.', 'Löschen', () => {
          Data.cal = Data.cal.filter(x => x.id !== e.id); Data.saveCal(); Sheet.close(); refreshDates(); toast('Eintrag gelöscht'); });
        col.append(btn('Eintrag löschen', 'link', () => { conf.hidden = false; requestAnimationFrame(() => col.scrollTo({ top: col.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })); }), conf);
      }
      typeUI();
      if (!e) autoTitle();
    });
  },
};
window.EntrySheet = EntrySheet;

/* ---------- Kalender-Einstellungen: Aufräumen und Anzeige (CalSheet) ---------- */
const CalSheet = {
  SEL: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM8.5 12.2l2.4 2.4 4.8-5',
  CLOCK: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 7.5V12l-3 2',
  BACK: 'M5 12a7 7 0 1 0 2-4.9M5 4v4h4',
  BIN: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  SAVE: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  REM: ['none', 'day', '1d', '1w'],
  row(icon, c1, c2, title, sub, onTap, enabled = true, danger = false) {
    const r = mrow(danger ? `<span style="color:var(--red)">${title}</span>` : title, sub, onTap, tileIcon(icon, c1, c2));
    if (!enabled) { r.classList.add('off'); r.style.pointerEvents = 'none'; }
    r.classList.add('mb8'); return r;
  },
  open(fromSettings = false) {
    const t = Data.todayIso(), nPast = Data.cal.filter(e => e.date < t).length, nAll = Data.cal.length, missing = Data.missingSeed().length;
    let changed = false;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh" style="margin-bottom:4px">Kalender</h2>`), sec('Aufräumen', 's14'));
      col.append(this.row(this.SEL, 'var(--acc-top)', 'var(--acc-bot)', 'Einträge auswählen', 'Mehrere antippen und zusammen löschen', () => {
        Sheet.close(); if (App.cur !== CAL) { go(CAL); setTimeout(() => CalPage.enterSel(null, true), 420); } else setTimeout(() => CalPage.enterSel(null, true), 260); }));
      col.append(this.row(this.CLOCK, 'rgb(154,166,189)', 'rgb(109,122,147)', 'Vergangene Termine löschen', nPast > 0 ? `${nPast} Einträge vor heute` : 'Keine vergangenen Einträge', () => this.confirmPast(fromSettings), nPast > 0));
      col.append(this.row(this.BACK, 'rgb(63,199,154)', 'rgb(23,160,114)', 'Vorgegebene Termine zurückholen',
        missing > 0 ? `${missing} gelöschte Termine aus dem Lehrgangsplan – deine eigenen bleiben` : 'Alle vorgegebenen Termine sind da', () => {
          const add = Data.missingSeed(), before = Data.cal.slice(); Data.cal = Data.cal.concat(add); Data.saveCal();
          this.done(before, add.length === 1 ? '1 Termin zurückgeholt' : `${add.length} Termine zurückgeholt`); }, missing > 0));
      const all = this.row(this.BIN, 'rgb(239,106,106)', 'rgb(216,75,75)', 'Alle Einträge löschen', nAll > 0 ? `${nAll} Einträge – fragt vorher noch einmal nach` : 'Der Kalender ist leer', () => this.confirmAll(fromSettings), nAll > 0, true);
      all.classList.remove('mb8'); col.append(all);
      col.append(sec('Anzeige'));
      col.append(switchRow('Countdown', '„noch 10 Tage“ bei LEKs, Prüfungen und Terminen', Data.cdOn, (v) => { Data.cdOn = v; changed = true; }));
      col.append(switchRow('Vergangene Termine blasser', 'Was vorbei ist, tritt in der Liste zurück', Data.greyPast, (v) => { Data.greyPast = v; changed = true; }, false));
      col.append(sec('Erinnerung für neue Einträge'));
      col.append(Seg(['Keine', 'Am Tag', '1 Tag vorher', '1 Woche'], Math.max(0, this.REM.indexOf(Data.remDef)), (i) => { Data.remDef = this.REM[i]; }));
      col.append(h(`<p class="shnote">Gilt für Einträge, die du neu anlegst: Die App erinnert dich beim Öffnen daran.</p>`));
      col.append(h(`<p class="shnote faint">Der Kalender steckt auch im Speicherstand (Startseite › Meine Sachen).</p>`));
      col.append(btn(fromSettings ? 'Zurück' : 'Fertig', 'ghost', () => { if (fromSettings && window.SettingsSheet) SettingsSheet.open(); else Sheet.close(); }));
    });
    Sheet.onClosed = () => { if (changed) refreshDates(); };
  },
  confirmPast(fromSettings) {
    const t = Data.todayIso(), n = Data.cal.filter(e => e.date < t).length;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">Vergangene Termine löschen?</h2>`), h(`<p class="shtext">${n} Einträge vor dem ${Data.fmt(t)} werden gelöscht. Direkt danach kannst du es unten noch rückgängig machen.</p>`));
      const r = h(`<div class="row2 mt18"></div>`);
      r.append(btn('Abbrechen', 'ghost', () => this.open(fromSettings)), btn('Löschen', 'danger', () => this.done(Data.removeWhere(e => e.date < t), `${n} vergangene Einträge gelöscht`)));
      col.append(r);
    });
  },
  confirmAll(fromSettings) {
    const n = Data.cal.length;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">Alle ${n} Einträge löschen?</h2>`), h(`<p class="shtext">Danach ist der Kalender leer – auch deine eigenen Einträge. Die vorgegebenen Termine kannst du später über „Zurückholen“ wiederbekommen, deine eigenen nicht.</p>`));
      const sv = this.row(this.SAVE, 'var(--acc-top)', 'var(--acc-bot)', 'Vorher Speicherstand herunterladen', 'Sicher ist sicher', () => window.Backup ? Backup.save() : toast('Speicherstand kommt mit „Meine Sachen“'));
      sv.classList.remove('mb8'); sv.classList.add('mt16'); col.append(sv);
      const r = h(`<div class="row2 mt18"></div>`);
      r.append(btn('Abbrechen', 'ghost', () => this.open(fromSettings)), btn('Alle löschen', 'danger', () => this.done(Data.removeWhere(() => true), 'Alle Einträge gelöscht')));
      col.append(r);
    });
  },
  /* Nach dem Ändern: Blatt zu, Seite neu, unten „Rückgängig“ */
  done(before, msg) {
    Sheet.onClosed = null; Sheet.close();
    const re = () => { if (App.cur === CAL) CalPage.refresh(true); else refreshDates(); };
    setTimeout(re, 200);
    Undo.show(msg, () => { Data.restoreCal(before); re(); });
  },
};
window.CalSheet = CalSheet;
