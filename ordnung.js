/* Mehr Übersicht (Ordnung.kt): eine Suche für alles – Karten, Signale, Tasten, Arbeitsmittel, Termine –
   und „Meine Sachen“: Module & Karten, Mit dir geteilt, Sichern. */
'use strict';
const SEARCH = 7, MINE = 8;
const ICO = {
  DOC: 'M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5A1.5 1.5 0 0 1 7.5 3.5zM14 3.5V8h4M9 12.5h6M9 16h4',
  CAL: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8.5 3v4M15.5 3v4',
  KEY: 'M7 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM9.5 12h5',
  KEYS: 'M5.5 7h13A2.5 2.5 0 0 1 21 9.5v6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15.5v-6A2.5 2.5 0 0 1 5.5 7zM7 11h.01M11 11h.01M15 11h.01M8 14.5h8',
  SHAPES: 'M7.5 4a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7zM13.5 4.5h6v6h-6zM7.5 13.5l4 6.5h-8zM13.5 17h6',
  UNDO: 'M5 12a7 7 0 1 0 2-4.9M5 4v4h4',
  SAVE: 'M12 4v10.5M7.5 10L12 14.5l4.5-4.5M5 17.5v1A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-1',
};
const icoOf = (k) => k === 'AM' ? ICON.TAB[5] : k === 'SIG' ? ICON.TAB[3] : k === 'CARD' ? ICON.TAB[1] : ICO[k] || ICO.DOC;
/* Symbol in einem ruhigen Kästchen (LeadIcon) */
const leadIcon = (d, size = 38) => `<span class="leadi" style="width:${size}px;height:${size}px"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`;
/* Glas-Liste mit Zeilen: Kästchen · Titel + eine Zeile Info · Pfeil (listRow) */
const glassList = () => h(`<div class="glass glist" style="--r:22px"></div>`);
function listRow(lead, title, sub, onTap, tag, titleLines = 1) {
  return press(h(`<div class="lirow">${lead}<div class="tx"><b class="${titleLines > 1 ? 'l2' : ''}">${title}</b><span>${sub}</span></div>${tag ? `<span class="tag lt">${esc(tag)}</span>` : ''}${ico(ICON.CHEV, 'i chev')}</div>`), onTap);
}

/* ---------- Fehlende Gegenstücke aus Android ---------- */
/* Signale: Treffer für die Suche (SignalsPage.search) */
Signals.search = function (f) {
  return this.sigs.filter(s => hitText(`${s.n} ${s.m}`, f)).map(s => ({ t: s.n, s: (s.m.split('\n').find(l => l.trim()) || ''), icon: 'SIG',
    open: () => { this.openSig(s); this.run = null; go(3); } }))
    .concat(this.know.filter(k => hitText(k.t, f)).map(k => ({ t: k.t, s: k.src, icon: 'SIG', open: () => { this.curKnow = k; this.view = 'know'; this.run = null; go(3); } })));
};
/* Karten: eine Karte zum Lernen öffnen / „Alle Karten“ mit aufgeklapptem Modul */
Cards.openCard = function (c) { this.deck = c.deck; this.listView = false; this.idx = Math.max(0, this.deckCards().indexOf(c)); };
Cards.openManage = function (d) { this.listView = true; this.query = ''; this.fdeck = 'Alle'; if (d) this.openDecks.add(d); };
/* Gelöschte mitgelieferte Karten zurückholen (Content.restoreBuiltin) */
extend(Content, {
  hasDeletedBuiltin() { return Store.get('cardsDel', []).length > 0 || Store.get('decksDel', []).length > 0; },
  restoreBuiltin() {
    // wie Android (syncKartei): über den normalen Abgleich – so kommen die Karten an ihren Platz, mit umbenanntem Modulnamen
    const before = this.cards.length;
    localStorage.removeItem('ff.cardsDel'); localStorage.removeItem('ff.decksDel');
    this.save(); this.load(this.base || []); this.save(); return this.cards.length - before;
  },
});

/* Was man im Chat übernommen hat (Karten, Module, Termine) – für „Meine Sachen › Mit dir geteilt“ */
const Recv = {
  list: () => Store.get('recv', []),
  add(k, t, s, from, deck = '') { Store.set('recv', [{ k, t, s, from, at: Date.now(), deck, nw: true }].concat(this.list()).slice(0, 30)); },
  newCount() { return this.list().filter(r => r.nw).length; },
  seenAll() { const l = this.list(); if (l.some(r => r.nw)) Store.set('recv', l.map(r => Object.assign({}, r, { nw: false }))); },
};

/* ---------- Seite „Suchen“: ein Feld für alles. Leer: zuletzt gesucht. ---------- */
const SearchPage = {
  query: '', more: new Set(),
  recent: () => Store.get('recentQ', []),
  remember(q) { const t = q.trim(); if (t.length < 2) return; Store.set('recentQ', [t].concat(this.recent().filter(x => x.toLowerCase() !== t.toLowerCase())).slice(0, 6)); },
  reset() { this.query = ''; this.more.clear(); },
  build(col) {
    Help.ctx = null;
    const head = h(`<div class="subhead"></div>`); head.append(chip('‹ Start', false, () => go(0)), h(`<h1>Suchen</h1>`)); col.append(head);
    const f = field('Karten, Signale, Tasten, Termine …', this.query); f.type = 'search'; f.enterKeyHint = 'search'; f.classList.add('mb6'); col.append(f);
    this.box = h(`<div></div>`); col.append(this.box);
    this.fill(false);
    f.addEventListener('input', () => { this.query = f.value; this.more.clear(); this.fill(true); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.remember(this.query); f.blur(); } });
    /* Gleich lostippen können (am iPhone öffnet sich die Tastatur nur direkt nach einem Tippen – dort reicht der Fokus) */
    setTimeout(() => { if (f.isConnected && !this.query) f.focus({ preventScroll: true }); }, 380);
    stagger(col);
  },
  results(q) {
    const f = fold(q.trim()); if (!f) return [];
    /* Karten: dieselbe Suche wie in „Alle Karten“ (auch mit Tippfehlern); ein Treffer öffnet die Ansicht der Karte, ‹ › blättert durch die Treffer */
    const rk = (c) => { const i = hitAt(fold(plain(c.q)), f); return i === 0 ? 0 : i > 0 ? 1 : 2; };   // gleiche Reihenfolge wie unten angezeigt
    const cl = Fz.find(window.Lg ? Lg.cards() : Content.cards, Fz.toks(q)).sort((a, b) => rk(a) - rk(b)), lbl = `Treffer zu „${q.trim()}“`;
    const cards = cl.map(c => ({
      t: plain(c.q), s: this.snippet(plain(c.a).replace(/\n- /g, ' · ').replace(/^- /, '').replace(/\n/g, ' '), f, hitAt(fold(plain(c.q)), f) >= 0), deck: c.deck,
      open: () => { App.fromSearch = false; Cards.view(c, cl, lbl); } }));
    const terms = Data.all().filter(e => hitText(`${Data.headOf(e)} ${e.title} ${e.loc} ${Data.subOf(e)}`, f)).map(e => ({
      t: Data.headOf(e) + (Data.subOf(e) && e.type === 'lek' ? ' · ' + Data.subOf(e) : ''),
      s: Data.fmtS(e.date) + (e.time ? ' · ' + Data.timeRange(e) : '') + (e.loc ? ' · ' + e.loc : ''), icon: 'CAL', open: () => Home.openInCal(e.date, e) }));
    /* Reihenfolge: Titel beginnt mit dem Suchwort > Titel enthält es > nur im Text. Gruppen mit dem besten Treffer zuerst. */
    const rank = (x) => { const i = hitAt(fold(x.t), f); return i === 0 ? 0 : i > 0 ? 1 : 2; };
    /* Bereiche, die der Lehrgang noch nicht freigegeben hat, fehlen in der Suche */
    const open = (area, l) => (window.Lg && Lg.lockOf(area)) ? [] : l();
    return [['Karten', cards], ['Signale', open('wissen:sig', () => Signals.search(f))], ['Tasten und Melder', open('wissen:tm', () => Spurplan.search(f))], ['Arbeitsmittel', open('wissen:am', () => AmPage.search(f))], ['Termine', terms]]
      .filter(([, l]) => l.length).map(([g, l]) => [g, l.slice().sort((a, b) => rank(a) - rank(b))]).sort((a, b) => rank(a[1][0]) - rank(b[1][0]));
  },
  fill(anim) {
    const b = this.box; if (!b) return; b.innerHTML = ''; const q = this.query.trim();
    if (!q) {
      const r = this.recent();
      b.append(sec(r.length ? 'Zuletzt gesucht' : 'Tipp', 's18'));
      if (!r.length) b.append(h(`<p class="tiptx">Ein Wort reicht, z. B. „Zs 1“, „Rückmeldung“ oder „LEK 6“. Gesucht wird in Karten, Signalen, Tasten, Arbeitsmitteln und Terminen.</p>`));
      else { const fl = h(`<div class="flow"></div>`); r.forEach(s => fl.append(chip(s, false, () => { this.query = s; render(SEARCH, false); }))); b.append(fl); }
      return;
    }
    const groups = this.results(q);
    if (!groups.length) { const e = emptyCard(`Nichts gefunden zu „${q}“.`); e.classList.add('mt12'); b.append(e); return; }
    groups.forEach(([g, hits], k) => {
      const hd = h(`<div class="srh"><b>${esc(g)}</b><span>${hits.length}</span></div>`), list = glassList(), max = this.more.has(g) ? 200 : 8;
      hits.slice(0, max).forEach(x => list.append(listRow(x.deck ? Cards.badge(x.deck) : leadIcon(icoOf(x.icon)), this.mark(x.t, q), this.mark(x.s, q),
        () => { this.remember(q); App.fromSearch = true; x.open(); }, null, 2)));
      /* „Alle zeigen“ klappt die Gruppe auf */
      if (hits.length > max) list.append(press(h(`<div class="srmore">Alle ${hits.length} zeigen</div>`), () => { this.more.add(g); this.fill(false); }));
      b.append(hd, list);
      if (anim && !reduce && k < 6) [hd, list].forEach(v => v.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: k * 40, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }));
    });
  },
  /* Steht das Suchwort nur in der Antwort, zeigt die Info-Zeile genau diese Stelle („… Ersatzsignal Zs 1 bedienen …“) */
  snippet(s, f, inTitle) {
    const i = hitAt(fold(s), f); if (inTitle || i < 0 || i < 40) return s;
    let st = Math.max(0, i - 28); const back = s.lastIndexOf(' ', st), fwd = s.indexOf(' ', st);
    st = back >= 0 && st - back <= 14 ? back + 1 : fwd >= st && fwd < i ? fwd + 1 : st;
    return '… ' + s.slice(st);
  },
  /* Suchwort im Text hervorheben (fett, leicht unterlegt) */
  mark(s, q) {
    const f = fold(q.trim()), t = fold(s), i = hitAt(t, f);
    if (!f || i < 0 || t.length !== s.length) return esc(s);
    return esc(s.slice(0, i)) + `<em class="hit">${esc(s.slice(i, i + f.length))}</em>` + esc(s.slice(i + f.length));
  },
};
App.pages[SEARCH] = SearchPage;

/* ---------- Seite „Meine Sachen“: alles Eigene an einem Ort ---------- */
const MinePage = {
  build(col) {
    Help.ctx = null;
    const head = h(`<div class="subhead"></div>`); head.append(chip('‹ Start', false, () => go(0)), h(`<h1>Meine Sachen</h1>`)); col.append(head);
    /* Lernen */
    col.append(sec('Lernen', 's16'));
    const decks = Content.decks(), own = decks.filter(d => !DECKS.includes(d)).length, docs = window.OwnDocs ? OwnDocs.list().length : 0;
    const l1 = glassList();
    l1.append(listRow(leadIcon(ICON.TAB[1]), 'Stapel &amp; Karten', `${decks.length} Stapel · ${Content.cards.length} Karten` + (own > 0 ? ` · ${own} ${own === 1 ? 'eigenes' : 'eigene'}` : ''), () => { Cards.openManage(); go(1); }));
    l1.append(listRow(leadIcon(ICO.DOC), 'Meine Unterlagen', window.OwnDocs ? (docs === 0 ? 'Eigene PDFs hinzufügen' : `${docs} ${docs === 1 ? 'PDF' : 'PDFs'} · nur auf diesem Gerät`) : 'Eigene PDFs gibt es nur in der Android-App',
      () => window.OwnDocs ? OwnWeb.open() : toast('Eigene PDFs gibt es nur in der Android-App')));
    col.append(l1);
    /* Mit dir geteilt (aus Chats übernommen) */
    col.append(sec('Mit dir geteilt'));
    const rv = Recv.list();
    if (!rv.length) col.append(h(`<div class="glass mineempty" style="--r:22px">Noch nichts. Karten, Stapel und Termine, die dir jemand im Chat schickt und du übernimmst, stehen dann hier.</div>`));
    else {
      const l2 = glassList();
      rv.slice(0, 10).forEach(r => {
        const lead = r.k === 'cards' && r.deck ? Cards.badge(r.deck) : leadIcon(r.k === 'cal' ? ICO.CAL : ICON.TAB[1]);
        const sub = [r.s, r.from ? `von ${r.from}` : '', this.ago(r.at)].filter(Boolean).map(esc).join(' · ');
        l2.append(listRow(lead, esc(r.t), sub, () => { if (r.k === 'cal') go(CAL); else { Cards.openManage(Content.decks().includes(r.deck) ? r.deck : null); go(1); } }, r.nw ? 'neu' : null));
      });
      col.append(l2);
      Recv.seenAll();   // „neu“ gilt nur bis zum ersten Ansehen
    }
    /* Sichern */
    col.append(sec('Sichern'));
    const l3 = glassList();
    l3.append(listRow(leadIcon(ICO.SAVE), 'Speicherstand', 'Sichern oder aufs neue Gerät holen', () => BackupSheet.open()));
    if (Content.hasDeletedBuiltin()) l3.append(listRow(leadIcon(ICO.UNDO), 'Mitgelieferte Karten zurückholen', 'Gelöschte Karten und Stapel wiederherstellen', () => {
      const n = Content.restoreBuiltin(); render(MINE, false); toast(n > 0 ? `${n} ${n === 1 ? 'Karte' : 'Karten'} zurückgeholt ✓` : 'Alles wieder da ✓'); }));
    col.append(l3);
    stagger(col);
  },
  ago(t) { if (!t) return ''; const d = Data.daysTo(iso(new Date(t))); return d === 0 ? 'heute' : d === -1 ? 'gestern' : `vor ${-d} Tagen`; },
};
App.pages[MINE] = MinePage;
