/* Fahrt frei – Web-App (iPhone & jeder Browser). Eine App für alle: gleiche Konten, Gruppen und Chats wie Android.
   Aufbau wie die Android-App: Speicher (Data/Content) → Seiten (HomePage …) → Tab-Leiste mit Glaslinse. */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
/* Element aus HTML bauen. adoptNode: sonst gehört es zum stillen Dokument der Vorlage – dort gestartete Animationen bleiben am ersten Bild stehen */
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return document.adoptNode(t.content.firstElementChild); };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = (d, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
/* Animationen wie in der Android-App IMMER an (Fehler 10.12.2026: „bei iOS fehlen die Animationen“ – viele iPhones haben
   „Bewegung reduzieren“ an, dann schaltete die Web-App jede Bewegung ab. Android schaltet nur bei Animationsfaktor 0 ab,
   dafür gibt es auf dem iPhone keine Entsprechung). matchMedia meldet deshalb „nicht reduzieren“, auch für ui.js, lens.js usw. */
(() => { const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => /prefers-reduced-motion/.test(q) ? mm('not all') : mm(q); })();
const reduce = false;

const ICON = {
  TAB: ['M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    'M7 6h8a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM8 3h9a3 3 0 0 1 3 3v11',
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 12.5l3 3 5-6',
    'M11 2h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM12 16v6M12 5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3zM12 10a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3z',
    'M2 17h20M2 17h5c3 0 4-8 8-8h7M17 3a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
    'M9 4h6a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 5.5H6.5A1.5 1.5 0 0 0 5 7v13a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 20V7a1.5 1.5 0 0 0-1.5-1.5H16M8.5 12h7M8.5 16h5'],
  GEAR: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  CHAT: 'M12 3.5c4.97 0 9 3.36 9 7.5s-4.03 7.5-9 7.5c-1.1 0-2.15-.16-3.12-.46L4 20l1.3-3.9C3.86 14.8 3 13 3 11c0-4.14 4.03-7.5 9-7.5zM8.5 11h.01M12 11h.01M15.5 11h.01',
  SEARCH: 'M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM16 16l4 4',
  CHEV: 'M9.5 5.5L16 12l-6.5 6.5',
  BOX: 'M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8',
  MODS: 'M5 6.5h14M5 12h14M5 17.5h9',
};
/* Leiste unten (10.12.2026): „Wissen“ = Signale, Spurplan, Arbeitsmittel (Seiten 3–5, Umschalter oben); „Chat“ öffnet den Chat */
ICON.BOOK = 'M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2zM12 6.5v13';
const TABS = ['Start', 'Karten', 'Üben', 'Wissen', 'Chat'];
const TAB_ICO = () => [ICON.TAB[0], ICON.TAB[1], ICON.TAB[2], ICON.BOOK, ICON.CHAT];
const WISSEN = ['Signale', 'Spurplan', 'Arbeitsmittel'];

/* ---------- Speicher (wie SharedPreferences „fahrtfrei“ der Android-App) ---------- */
const Store = {
  get(k, d) { try { const v = localStorage.getItem('ff.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('ff.' + k, JSON.stringify(v)); },
};
/* Der Chat (bridge.js) speichert übernommene Karten und Termine direkt in den Speicher. Die App muss sie dann
   neu einlesen – sonst überschreibt sie sie beim nächsten Speichern mit ihrer alten Liste (Fehler 10.12.: „nichts gespeichert“). */
function syncFromStore() {
  if (Content.base) Content.load(Content.base);   // Content/Data sind const – nicht über window. prüfen
  const c = Store.get('cal', null); if (c) Data.cal = c;
}
window.syncFromStore = syncFromStore;

/* ---------- Datum (Data.kt) ---------- */
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dOf = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const Data = {
  todayIso: () => iso(new Date()),
  daysTo: (s) => Math.round((dOf(s) - today0()) / 864e5),
  fmtS: (s) => { const d = dOf(s); return `${WD[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`; },
  left: (n) => n < 0 ? 'vorbei' : n === 0 ? 'heute' : n === 1 ? 'morgen' : `noch ${n} Tage`,
  cal: [],
  all() { return [...this.cal].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); },
  isOver(e) {
    const d = this.daysTo(e.date); if (d !== 0) return d < 0;
    const t = e.end || e.time; if (!t) return false;
    const [hh, mm] = t.split(':').map(Number), n = new Date();
    return n.getHours() * 60 + n.getMinutes() >= hh * 60 + (mm || 0);
  },
  leks() { return this.all().filter(e => e.type === 'lek'); },
  upcoming(n) { return this.all().filter(e => e.cd && !this.isOver(e)).slice(0, n); },
  byDay() { const m = {}; for (const e of this.all()) (m[e.date] ||= []).push(e); return m; },
  lekTopic: (e) => e.title.replace(/^LEK\s*\d+\s*/i, '').replace(/^[+·:–-]\s*/, '').replace(/^Modul\s*\d+$/i, '').trim(),
  headOf: (e) => e.type === 'lek' ? `LEK ${e.n}` : e.title,
  subOf(e) { return e.type === 'lek' ? this.lekTopic(e) : ''; },
  learnLog: () => Store.get('learnlog', {}),
  learnedToday() { return this.learnLog()[this.todayIso()] || 0; },
  streak() {
    const log = this.learnLog(), c = new Date();
    if (!log[iso(c)]) c.setDate(c.getDate() - 1);
    let n = 0; while (log[iso(c)] > 0 && n < 400) { n++; c.setDate(c.getDate() - 1); }
    return n;
  },
};
/* Data um Felder erweitern – mit get/set (Object.assign würde nur den momentanen Wert kopieren, Speichern ginge verloren) */
const extend = (o, add) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(add));
const kindColor = (t) => t === 'lek' ? 'var(--accent)' : t === 'ex' ? 'var(--red)' : t === 'lg' ? '#8cb8ff' : 'var(--green)';   // lg = Termin des Lehrgangs (lehrgang.js)

/* ---------- Karten (Content.kt) ---------- */
const DECKS = ['Modul 1 & 2', 'Modul 3', 'Modul 4', 'Modul 10', 'Modul 5', 'Modul 6', 'Modul 7', 'Modul 8', 'Modul 9', 'Modul 11', 'Modul 12'];
const DECK_COLS = ['#f0a36b', '#ef6f7b', '#5b8cff', '#34c77b', '#b07cff', '#f5c542', '#3cc6d6', '#8a93a6',
  /* nur hinten anhängen: gespeichert ist die Nummer */
  '#f58fb8', '#e06bd0', '#c9a7f5', '#7f7bf0', '#7cc0ff', '#3aa5e8', '#2fb5a0', '#86e0c4', '#7ccf4e', '#b5d94c', '#8fa86a', '#ff8a4c', '#ff6a5c', '#c98d62', '#f7b5a0', '#c9ced8'];
const DECK_ORDER = [1, 20, 19, 0, 22, 5, 17, 16, 3, 15, 14, 6, 12, 13, 2, 11, 4, 10, 9, 8, 21, 18, 7, 23];
const javaHash = (s) => { let x = 0; for (const ch of s) x = (Math.imul(31, x) + ch.charCodeAt(0)) | 0; return x; };
const Content = {
  MODULES: 12, cards: [], sigWeak: [],
  known: (c) => c.seen && !c.weak,
  openCount() { return this.cards.filter(c => !this.known(c)).length; },
  pct(l = this.cards) { return l.length ? Math.floor(l.filter(c => this.known(c)).length * 100 / l.length) : 0; },
  mods: new Map(),
  deckMods(d) { if (!this.mods.has(d)) this.mods.set(d, new Set((d.match(/\d+/g) || []).map(Number))); return this.mods.get(d); },
  modCards(m) { return this.cards.filter(c => this.deckMods(c.orig || c.deck).has(m)); },
  deckColor(d) { return DECK_COLS[this.colIdx(d)]; },
  /* Wie Android: alle Karten (mitgelieferte, geänderte, eigene) liegen als eine Liste unter „cards“.
     Neue mitgelieferte Karten (spätere Lernkartei) kommen dazu, gelöschte (cardsDel) bleiben weg. */
  load(base) {
    this.base = base;   // mitgelieferte Karten (zum Zurückholen)
    const saved = Store.get('cards', null), del = new Set(Store.get('cardsDel', [])), ren = Store.get('deckRen', {}), dd = new Set(Store.get('decksDel', []));
    let list;
    if (!saved) list = base.map(c => Object.assign({}, c));
    else {
      /* Abgleich mit der Lernkartei wie Content.syncKartei (Android), Fehler 10.12.2026:
         ungeänderte Karten bekommen den neuen Inhalt (korrigierter Wortlaut!), geänderte nur Signalbilder/Tasten/Markierung
         (fehlen in Android-Sicherungen), aus der Kartei entfernte fallen weg. Lernstand (seen/weak) bleibt.
         Online startet ohne Lernkartei (karten.json = []) – dann wird nichts entfernt. */
      const ids = new Set(base.map(c => c.id)), have = new Map(saved.filter(c => c.id).map(c => [c.id, c])), merged = [];
      const keep = saved.filter(c => !(base.length && c.id && !c.id.startsWith('own|') && !c.id.startsWith('mein|') && !c.ed && !ids.has(c.id)));   // mein| = eigener Stoff aus dem Konto (Android, Mein.kt)
      base.forEach(k => { const c = have.get(k.id);
        if (!c) { if (!del.has(k.id) && !dd.has(ren[k.deck] || k.deck)) merged.push(Object.assign({}, k, { orig: k.deck })); return; }
        if (c.ed) Object.assign(c, { h: k.h, sig: k.sig, keys: k.keys });
        else Object.assign(c, { deck: k.deck, kind: k.kind, q: k.q, a: k.a, h: k.h, sig: k.sig, keys: k.keys });
        c.orig = k.deck; merged.push(c); });
      list = merged.concat(keep.filter(c => !c.id || !ids.has(c.id)));
    }
    // umbenannte Module: nur Karten der Lernkartei (ein späteres eigenes Modul gleichen Namens bleibt, wie Android)
    const bids = new Set(base.map(c => c.id));
    list.forEach(c => { if (!c.orig && c.id && bids.has(c.id)) c.orig = c.deck; if (c.id && bids.has(c.id) && ren[c.deck]) c.deck = ren[c.deck]; });
    this.cards = list;
    this.sigWeak = Store.get('sigweak301', []);
  },
  save() { Store.set('cards', this.cards); },
  KIND: { definition: ['Definition', 'Wort für Wort'], wortlaut: ['Wortlaut', 'Genau so wiedergeben'] },
  rank(d) { const i = DECKS.indexOf(d); if (i >= 0) return i * 10; if (d === 'Modul 1' || d === 'Modul 2') return 1; return 200 + (parseInt(d.replace(/\D/g, '')) || 99); },
  extra: () => Store.get('decksOwn', Store.get('decksExtra', [])),
  decks() {
    const ex = this.extra(), all = [...new Set(this.cards.map(c => c.deck).concat(ex))];
    return all.sort((a, b) => { const r = (d) => { const k = this.rank(d); return k >= 200 && ex.includes(d) ? 1000 + ex.indexOf(d) : k; }; return r(a) - r(b) || a.localeCompare(b); });
  },
  autoAbbr(d) { const n = d.match(/\d+/g) || []; if (d.startsWith('Modul') && n.length) return 'M' + n.join('/');
    return d.split(/[ \-–]/).filter(w => w && /[\p{L}\p{N}]/u.test(w[0])).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'; },
  abbr(d) { return (Store.get('deckAbbr', {})[d] || '').trim() || this.autoAbbr(d); },
  setAbbr(d, s) { const o = Store.get('deckAbbr', {}), v = String(s || '').trim().slice(0, 4); if (v) o[d] = v; else delete o[d]; Store.set('deckAbbr', o); },
  colIdx(d) { const o = Store.get('deckCol', {}); const i = o[d]; if (i >= 0 && i < DECK_COLS.length) return i; const k = DECKS.indexOf(d); return (k >= 0 ? k : Math.abs(javaHash(d))) % 8; },
  freeCol() { const u = new Set(this.decks().map(d => this.colIdx(d))), i = DECK_COLS.findIndex((_, k) => !u.has(k)); return i >= 0 ? i : this.decks().length % DECK_COLS.length; },
  setCol(d, i) { const o = Store.get('deckCol', {}); if (i == null) delete o[d]; else o[d] = i; Store.set('deckCol', o); },
  addDeck(n, col) { Store.set('decksOwn', this.extra().concat(n)); this.setCol(n, col);
    Store.set('decksDel', Store.get('decksDel', []).filter(x => x !== n)); },   // wie Content.kt
  renameDeck(old, nw, col) {
    if (nw !== old) {
      const o = Store.get('deckRen', {}); for (const k in o) if (o[k] === old) o[k] = nw;
      if (this.cards.some(c => c.orig === old)) o[old] = nw; Store.set('deckRen', o);
      this.cards.forEach(c => { if (c.deck === old) c.deck = nw; });
      Store.set('decksOwn', this.extra().map(x => x === old ? nw : x));
      const a = Store.get('deckAbbr', {}); if (a[old]) { a[nw] = a[old]; delete a[old]; Store.set('deckAbbr', a); }
      this.setCol(old, null);
    }
    this.setCol(nw, col); this.save();
  },
  deleteDeck(d) {
    const gone = this.cards.map((c, i) => [i, c]).filter(([, c]) => c.deck === d), ex = this.extra().includes(d), col = Store.get('deckCol', {})[d];
    this.cards = this.cards.filter(c => c.deck !== d);
    const ids = gone.map(([, c]) => c.id).filter(id => id && !id.startsWith('own|'));
    Store.set('cardsDel', [...new Set(Store.get('cardsDel', []).concat(ids))]); Store.set('decksOwn', this.extra().filter(x => x !== d));
    Store.set('decksDel', [...new Set(Store.get('decksDel', []).concat(d))]);   // wie Content.kt: spätere neue Kartei-Karten dieses Moduls bleiben weg
    this.save();
    return () => { gone.forEach(([i, c]) => this.cards.splice(Math.min(i, this.cards.length), 0, c));
      Store.set('decksDel', Store.get('decksDel', []).filter(x => x !== d));
      Store.set('cardsDel', Store.get('cardsDel', []).filter(x => !ids.includes(x))); if (ex) Store.set('decksOwn', this.extra().concat(d)); if (col != null) this.setCol(d, col); this.save(); };
  },
  deleteCard(c) {
    // alte Kopie der Karte (nach dem Abgleich neu geladen): über die Kennung suchen – sonst löschte splice(-1) die letzte Karte
    let i = this.cards.indexOf(c); if (i < 0 && c.id) i = this.cards.findIndex(x => x.id === c.id); if (i < 0) return () => {};
    c = this.cards[i]; this.cards.splice(i, 1);
    if (c.id && !c.id.startsWith('own|')) Store.set('cardsDel', [...new Set(Store.get('cardsDel', []).concat(c.id))]); this.save();
    return () => { this.cards.splice(Math.min(i, this.cards.length), 0, c); Store.set('cardsDel', Store.get('cardsDel', []).filter(x => x !== c.id)); this.save(); };
  },
};

/* ---------- Feder (wie Spring in der Android-App) ---------- */
/* dieselbe Feder wie --spring in app.css, für element.animate() (dort geht kein var()) */
const FEDER = CSS.supports('transition-timing-function', 'linear(0,1)') ? 'linear(0,0.0107,0.0388,0.0794,0.1284,0.1828,0.2401,0.2984,0.3562,0.4125,0.4666,0.5178,0.5659,0.6107,0.6521,0.6901,0.7248,0.7564,0.7849,0.8106,0.8337,0.8543,0.8727,0.889,0.9034,0.9162,0.9274,0.9373,0.946,0.9536,0.9602,0.9659,0.9709,0.9752,0.9789,0.9822,0.9849,0.9873,0.9893,0.9911,0.9926,0.9938,0.9949,0.9958,0.9965,0.9972,0.9977,0.9982,0.9985,0.9988,0.9991,0.9993,1,1,1,1,1,1,1,1,1)' : 'cubic-bezier(.22,1,.36,1)';
/* cubic-bezier(.4,0,.2,1) als Funktion, für Bewegungen Bild für Bild (Ease.ZU in Liquid.kt) */
function ZU(x) { let a = 0, b = 1, s = x; for (let i = 0; i < 18; i++) { s = (a + b) / 2; const m = 1 - s; if (3 * m * m * s * .4 + 3 * m * s * s * .2 + s * s * s < x) a = s; else b = s; } return 3 * (1 - s) * s * s + s * s * s; }
function spring(get, set, to, { k = 420, d = 24, done } = {}) {
  d = Math.max(d, 1.72 * Math.sqrt(k));   // gleitet aus, statt hin und her zu schwingen (14.12.2026)
  let v = 0, x = get(), last = performance.now(), id;
  const step = (now) => {
    const dt = Math.min(.032, (now - last) / 1000); last = now;
    v += (-k * (x - to) - d * v) * dt; x += v * dt; set(x);
    if (Math.abs(v) < .002 && Math.abs(x - to) < .0005) { set(to); done && done(); return; }
    id = requestAnimationFrame(step);
  };
  if (reduce) { set(to); done && done(); return () => {}; }
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}
/* Drücken: Fläche wölbt sich (bis ≈ 8 %, nach Größe weniger) und federt beim Loslassen nach */
function press(el, onTap) {
  el.classList.add('pr');
  let s = 1, stop = () => {}, down = false, sx = 0, sy = 0, moved = false;
  /* Eigene Eigenschaft „scale“ statt „transform“: andere Bewegungen derselben Fläche (Umdrehen der Vorschau-Karte, Hereingleiten)
     laufen ungestört weiter – wie LiquidPress.put in Android. Fehler 16.12.2026: der Druck überschrieb rotateY, die Vorschau drehte nicht. */
  const set = (x) => { s = x; el.style.scale = x === 1 ? '' : String(x); };
  const big = () => { const r = el.getBoundingClientRect(); return 1 + Math.min(.08, 10 / Math.max(r.width, r.height)); };
  el.addEventListener('pointerdown', (e) => { down = true; moved = false; sx = e.clientX; sy = e.clientY; stop(); stop = spring(() => s, set, big(), { k: 900, d: 40 }); });
  el.addEventListener('pointermove', (e) => { if (down && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { moved = true; down = false; stop(); stop = spring(() => s, set, 1, { k: 300, d: 11 }); } });
  const up = (ok) => { if (!down) return; down = false; stop(); stop = spring(() => s, set, 1, { k: 300, d: 11 }); if (ok && !moved && onTap) onTap(); };
  el.addEventListener('pointerup', () => up(true));
  el.addEventListener('pointercancel', () => up(false));
  el.addEventListener('pointerleave', () => up(false));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap && onTap(); } });
  if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON') el.tabIndex = 0;
  return el;
}
function toast(t) { Kapsel.zeig(t); }   // kapsel.js

/* ---------- Seiten ---------- */
const App = { cur: 0, pages: [] };
/* Nach dem Einblenden Animation freigeben – sonst hält „forwards“ opacity/transform fest und spätere Bewegungen wirken nicht */
document.addEventListener('animationend', (e) => { if (e.animationName === 'rise' && e.target.classList) { e.target.classList.remove('in'); e.target.style.animationDelay = ''; } });
/* Gestaffelt herein wie rise() in Ui.kt: höchstens 6 Stufen à 28 ms – lange Listen „kamen“ sonst über eine Sekunde lang herein
   und die ganze Zeit liefen Dutzende Animationen gleichzeitig (Ruckeln, gemeldet 12.12.2026) */
function stagger(col) { [...col.children].forEach((c, i) => { c.classList.add('in'); c.style.animationDelay = (Math.min(i, 6) * 28) + 'ms'; }); }

const Home = {
  GOAL: 20, wSel: null, modsOpen: false,
  name: () => Store.get('name', ''),
  todo() {
    const karten = (n) => n === 1 ? '1 Karte' : `${n} Karten`;
    /* Online-Version startet ohne Karten: erst anlegen oder im Chat schicken lassen */
    if (!Content.cards.length) return { title: 'Noch keine Karteikarten', why: 'Leg deine ersten an – oder lass dir Karten und Stapel im Chat schicken.', open: 0, weak: 0, n: 0, deck: 'Alle', empty: true };
    const lek = Data.leks().find(e => !Data.isOver(e));
    if (lek && lek.n > 0) {
      const mc = Content.modCards(lek.n).filter(c => !window.Lg || Lg.cardOk(c)), o = mc.filter(c => !Content.known(c)).length;   // gesperrte Module zählen nicht
      if (o > 0) { const k = Math.min(o, this.GOAL), cnt = {};
        mc.filter(c => !Content.known(c)).forEach(c => cnt[c.deck] = (cnt[c.deck] || 0) + 1);
        const deck = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Alle';
        return { title: `${karten(k)} aus Modul ${lek.n}`, why: `Für die LEK ${lek.n} – ${Data.left(Data.daysTo(lek.date))}.`, open: o, weak: mc.filter(c => c.weak).length, n: k, deck }; }
    }
    const C = window.Lg ? Lg.cards() : Content.cards, w = C.filter(c => c.weak).length, o = C.filter(c => !Content.known(c)).length;
    if (w > 0) { const k = Math.min(w, this.GOAL); return { title: `${karten(k)} wiederholen`, why: 'Die du zuletzt nicht sicher wusstest.', open: o, weak: w, n: k, deck: 'Unsicher' }; }
    if (o > 0) { const k = Math.min(o, this.GOAL); return { title: `${karten(k)} lernen`, why: `Noch ${karten(o)} nicht gewusst.`, open: o, weak: 0, n: k, deck: 'Alle' }; }
    return { title: 'Alles gelernt', why: 'Eine Runde zur Sicherheit hält es frisch.', open: 0, weak: 0, n: 10, deck: 'Alle' };
  },
  ring(size, done, goal) {
    const sw = size * 9 / 86, r = (size - sw) / 2 - 1, C = 2 * Math.PI * r, f = Math.min(1, done / goal);
    const el = h(`<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}">
      <defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--green)"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(var(--fg),.1)" stroke-width="${sw}"/>
      <circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#rg)" stroke-width="${sw}" stroke-linecap="round"
        transform="rotate(-90 ${size / 2} ${size / 2})" stroke-dasharray="${C}" stroke-dashoffset="${C}" ${f > 0 ? '' : 'visibility="hidden"'}/></svg>
      <div class="v"><b class="tnum">0</b><small>${done >= goal ? 'Ziel erreicht' : 'von ' + goal}</small></div></div>`);
    const arc = el.querySelector('.arc'), num = el.querySelector('b'), t0 = performance.now() + 150;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => { const t = reduce ? 1 : Math.max(0, Math.min(1, (now - t0) / 1400)), k = ease(t);
      arc.setAttribute('stroke-dashoffset', C * (1 - Math.max(f * k, f > 0 ? .003 : 0)));
      num.textContent = done >= goal && t >= 1 ? '✓' : Math.floor(done * k); if (t < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return el;
  },
  build(col) {
    const hr = new Date().getHours(), nm = this.name();
    const hello = (nm ? `Hey ${nm}` : hr < 11 ? 'Guten Morgen' : hr < 17 ? 'Hallo' : 'Guten Abend');
    const head = h(`<div class="head"><div class="t"><div class="hello">${esc(hello)}</div><div class="title">Fahrt frei</div></div></div>`);
    head.append(press(h(`<button class="ibtn glass" aria-label="Einstellungen">${ico(ICON.GEAR)}</button>`), () => SettingsPage.open()));
    col.append(head);
    col.append(press(h(`<div class="search">${ico(ICON.SEARCH)}<span>Alles durchsuchen …</span></div>`), () => { SearchPage.reset(); go(SEARCH); }));
    if (window.Lg) { Lg.homeCard(col); Lg.keyLine(col); }   // Lehrerzimmer bzw. eigener Lehrgang; Leihschlüssel läuft bald ab (lehrgang.js)

    col.append(h(`<div class="sec s16">Heute</div>`));
    const t = this.todo(), done = Data.learnedToday(), streak = Data.streak(), small = innerWidth < 370;
    const hero = h(`<div class="hero tinted"><div class="row"></div></div>`);
    const tx = h(`<div style="flex:1;min-width:0"><div class="kick">HEUTE DRAN</div><h3>${esc(t.title)}</h3><p>${esc(t.why)}</p>
      </div>`);   // kein Serien-Abzeichen mehr („Leg los“ / „🔥 x Tage am Stück“), Wunsch 12.12.2026: zu kindisch
    hero.firstChild.append(this.ring(small ? 78 : 88, done, this.GOAL), tx);
    const mins = Math.max(1, Math.ceil(t.n * 25 / 60));
    hero.append(h(`<div class="stats"><div><b class="tnum">${t.open}</b><span>offen</span></div><div><b class="tnum">${t.weak}</b><span>unsicher</span></div><div><b class="tnum">${t.empty ? '–' : `~${mins} min`}</b><span>Dauer</span></div></div>`));
    hero.append(t.empty ? press(h(`<button class="btn">Erste Karte anlegen</button>`), () => { Cards.openManage(); go(1); })
      : press(h(`<button class="btn">Jetzt lernen</button>`), () => { Cards.openDeck(t.deck); go(1); }));
    col.append(hero);
    Home.key = Data.upcoming(2).map(e => e.id).join();   // Stand für den Minuten-Takt (Termin vorbei → neu zeichnen)
    Data.upcoming(2).forEach((e, i) => {
      const cd = Data.cdOn ?`<span class="cd" style="color:${kindColor(e.type)}">${Data.left(Data.daysTo(e.date))}</span>` : '';
      col.append(press(h(`<div class="next soft"><i class="bar" style="background:${kindColor(e.type)}"></i>
        <span class="tx">${i === 0 ? 'Als Nächstes: ' : 'Danach: '}<b>${esc(Data.headOf(e))}</b> · ${Data.fmtS(e.date)}</span>${cd}${ico(ICON.CHEV, 'i chev')}</div>`),
        () => this.openEvent(e)));
    });

    col.append(h(`<div class="sec">Weiterlernen</div>`));
    const sw = Content.sigWeak.length;
    const tile = (i, c1, c2, title, sub, f) => press(h(`<div class="tile tinted" style="--hero-a:${c1};--hero-b:${c1}"><div class="chip" style="background:linear-gradient(180deg,${c1},${c2})">${ico(ICON.TAB[i])}</div><h4>${title}</h4><p>${sub}</p></div>`), f);
    const tiles = h(`<div class="tiles"></div>`);
    tiles.append(tile(3, '#e88b6a', '#c9603f', 'Signale', sw > 0 ? `${sw} unsicher – üben` : 'Bilder, Begriffe, Wortlaut', () => sw > 0 && !(window.Lg && Lg.lockOf('wissen:sig')) ? Signals.startWeak() : go(3)),   // wie HomePage.kt: unsichere gleich üben
      tile(4, '#4fd0a6', '#1e9e78', 'Spurplan', 'Tasten und Melder', () => go(4)));
    col.append(tiles);

    col.append(h(`<div class="sec">Diese Woche</div>`));
    const week = h(`<div class="week glass"><div class="days"></div><div class="dlist"></div></div>`);
    col.append(week); this.week = week; this.wSel = Data.todayIso(); this.renderWeek(false);

    const box = h(`<div class="glass" style="margin-top:14px"></div>`);
    const avg = Content.pct();
    const mh = press(h(`<div class="lrow"><div class="lead">${ico(ICON.MODS)}</div><div class="tx"><b>Module</b><span>${Content.MODULES} Module · ${avg} % der Karten gelernt</span></div>${ico(ICON.CHEV, 'i chev')}</div>`), () => this.toggleMods(box));
    const list = h(`<div class="mods"><div class="in2"></div></div>`), leks = Data.leks();
    for (let m = 1; m <= Content.MODULES; m++) {
      const mc = Content.modCards(m), n = mc.length, p = Content.pct(mc);
      const lk = leks.find(e => e.n === m), topic = lk ? Data.lekTopic(lk) : '';
      const cnt = {}; mc.forEach(c => cnt[c.deck] = (cnt[c.deck] || 0) + 1);
      const deck = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || `Modul ${m}`, colr = Content.deckColor(deck);
      const sub = n === 0 ? 'noch keine Karten' : `${n} ${n === 1 ? 'Karte' : 'Karten'} · ${p} % gelernt`;
      list.firstChild.append(h(`<div class="mod soft"><div class="n" style="background:${colr}">${m}</div><div class="tx"><b>${esc(topic || 'Modul ' + m)}</b>
        <span>${topic ? `Modul ${m} · ` : ''}${sub}</span><div class="pbar"><i style="width:${p}%;background:${colr}"></i></div></div></div>`));
    }
    box.append(mh, list); col.append(box);

    const mine = h(`<div class="glass" style="margin-top:10px"></div>`);
    /* Anlagen: fester Platz auf der Startseite (14.12.2026) – standen nur ganz unten in den Einstellungen */
    mine.append(press(h(`<div class="lrow"><div class="lead">${ico(ICON.BOOK)}</div><div class="tx"><b>Anlagen</b><span>Richtlinien lesen und durchsuchen</span></div>${ico(ICON.CHEV, 'i chev')}</div>`), () => { const lk = window.Lg && Lg.lockOf('wissen:anl'); if (lk) toast('Anlagen: ' + lk); else AnlWeb.open(); }));
    const nw = Recv.newCount();   // Merker heißt „nw“ (wie Android Recv) – mit !r.seen blieb „1 neu“ für immer stehen
    mine.append(press(h(`<div class="lrow"><div class="lead">${ico(ICON.BOX)}</div><div class="tx"><b>Meine Sachen</b><span>${Content.cards.length} Karten · Speicherstand</span></div>${nw > 0 ? `<span class="tag">${nw} neu</span>` : ''}${ico(ICON.CHEV, 'i chev')}</div>`), () => go(MINE)));
    const lj = window.Lg && Lg.joinRow(); if (lj) mine.append(lj);   // ohne Lehrgang: mit Code beitreten
    col.append(mine);
    stagger(col);
  },
  toggleMods(box) {
    this.modsOpen = !this.modsOpen;
    const list = box.querySelector('.mods'), chev = box.querySelector('.lrow .chev'), inner = list.firstChild;
    chev.style.transform = this.modsOpen ? 'rotate(90deg)' : '';
    list.style.height = list.offsetHeight + 'px'; list.offsetHeight;
    list.style.height = (this.modsOpen ? inner.offsetHeight : 0) + 'px';
    if (this.modsOpen) { [...inner.children].forEach((c, i) => { c.classList.remove('in'); c.offsetWidth; c.classList.add('in'); c.style.animationDelay = (Math.min(i, 6) * 28) + 'ms'; });
      const fertig = (e) => { if (e.target !== list || e.propertyName !== 'height') return; list.removeEventListener('transitionend', fertig); if (this.modsOpen) list.style.height = 'auto'; };
      list.addEventListener('transitionend', fertig); }
  },
  renderWeek(anim) {
    const bd = Data.byDay(), row = this.week.querySelector('.days'), box = this.week.querySelector('.dlist');
    row.innerHTML = ''; const c = today0(); c.setDate(c.getDate() - ((c.getDay() + 6) % 7));
    const t = Data.todayIso(), wd = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    for (let i = 0; i < 7; i++) {
      const k = iso(c), isT = k === t, isS = k === this.wSel;
      const types = [...new Set((bd[k] || []).map(e => e.type))].slice(0, 3);
      const cell = h(`<div class="day${isT ? ' today' : isS ? ' sel' : ''}"><span class="wd">${wd[i]}</span><span class="dn tnum">${c.getDate()}</span>
        <span class="dots">${types.map(ty => `<i style="background:${isT ? 'var(--on-accent)' : kindColor(ty)}"></i>`).join('')}</span></div>`);
      row.append(press(cell, () => { if (this.wSel !== k) { this.wSel = k; this.renderWeek(true); } }));
      c.setDate(c.getDate() + 1);
    }
    const dd = Data.daysTo(this.wSel);
    box.innerHTML = '';
    const lbl = h(`<div class="dlbl"><span>${Data.fmtS(this.wSel)}${dd === 0 ? ' · heute' : dd === 1 ? ' · morgen' : ''}</span></div>`);
    lbl.append(press(h(`<button>Kalender ›</button>`), () => this.openInCal(this.wSel))); box.append(lbl);
    const day = bd[this.wSel] || [];
    if (!day.length) box.append(h(`<div class="empty">Nichts eingetragen – guter Tag zum Lernen.</div>`));
    day.slice(0, 4).forEach((e, i) => {
      const extra = Data.subOf(e) || e.loc;
      const r = press(h(`<div class="ev"><span class="tm tnum">${esc(e.time || 'Tag')}</span><i class="bar" style="background:${kindColor(e.type)}"></i>
        <span class="tx"><b>${esc(Data.headOf(e))}</b>${extra ? `<small>${esc(extra)}</small>` : ''}</span></div>`), () => this.openInCal(this.wSel, e));
      if (anim && !reduce) { r.classList.add('in'); r.style.animationDelay = (Math.min(i, 6) * 28) + 'ms'; }
      box.append(r);
    });
    if (day.length > 4) box.append(press(h(`<div class="ev"><span class="tm"></span><span class="tx" style="color:var(--muted)">+ ${day.length - 4} weitere</span></div>`), () => this.openInCal(this.wSel)));
  },
  /* Von der Startseite: Termin (auch LEK/Prüfung) im Kalender öffnen – dort stehen Countdown und Ergebnis */
  openEvent(e) { this.openInCal(e.date, e); },
  openInCal(day, e) { CalPage.show(day, true); go(CAL); if (e) setTimeout(() => EntrySheet.open(e, day), 350); },
};

/* Seiten, die als Nächstes portiert werden */
const soon = (name) => ({ build(col) { col.append(h(`<div class="soon"><h2>${name}</h2>Kommt als Nächstes in die Web-App.</div>`)); stagger(col); } });
App.pages = [Home, soon('Karten'), soon('Üben'), soon('Signale'), soon('Spurplan'), soon('Arbeitsmittel')];

/* Seite neu aufbauen; top = false behält die Scroll-Stelle (wie a.rebuild(top = false)) */
/* Am selben Platz bleiben (wie MainActivity.ortZurueck): aus einer Unterseite oder über die Leiste zurück → dort weiter, wo man war */
const Ort = { orte: {}, jetzt: '', reiter: false,
  von(i) { const v = (o) => o.run ? 'run' : o.view === 'home' ? '' : o.view;
    return i + '/' + (i === 1 ? (Cards.listView ? 'verwalten' : '') : i === 2 ? (Exam.run ? 'run' : '') : i === 3 ? v(Signals) : i === 4 ? v(Spurplan) : i === 5 ? (AmPage.run ? 'run' : AmPage.sel || '') : i === SETTINGS ? SettingsPage.sub : ''); },
  stelle(alt, neu) { if (!alt || alt === neu) return 0; const [as, au] = alt.split('/'), [ns, nu] = neu.split('/');
    const zur = as === ns ? !nu && au !== 'verwalten' || nu === 'list' && au === 'item' : this.reiter || ns === '0';
    return zur ? this.orte[neu] || 0 : 0; } };
function render(i, top = true) {
  /* Nur die aktuelle Seite zeichnen. Verzögerte Aufrufe (Umschalter nach der Linsen-Animation, Quiz-Ende …) holten sonst
     eine andere Seite zurück in den Vordergrund, obwohl man schon weiter war (Fehler 10.12.2026: Üben blieb „hängen“). */
  if (i !== App.cur) return;
  const pg = $('#pages'); let el = pg.querySelector(`.page[data-i="${i}"]`);
  if (!el) { el = h(`<section class="page" data-i="${i}"><div class="col"></div></section>`); pg.append(el); }
  const alt = Ort.jetzt, altEl = pg.querySelector('.page.on'); if (alt && altEl) Ort.orte[alt] = altEl.scrollTop;
  const neuOrt = Ort.von(i), zurY = top ? Ort.stelle(alt, neuOrt) : 0; Ort.jetzt = neuOrt;
  const keep = el.scrollTop, col = el.firstChild, weich = Weich.vor(el, col); col.innerHTML = '';
  Help.ctx = null; if (window.Nudge) Nudge.open = false;   // die Seite setzt beides selbst, wenn eine Frage offen ist
  if (!(window.Lg && Lg.gate(i, col))) App.pages[i].build(col);   // vom Lehrgang noch nicht freigegeben → Schloss statt Inhalt
  wissenSeg(i, col);
  if (window.Sym) Sym.walk(col);   // Symbole sofort, sonst hielt Weich jeden Block mit ‹ › ✓ für neu und blendete ihn über
  if (!top) col.querySelectorAll('.in').forEach(c => { c.classList.remove('in'); });
  pg.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p === el));
  el.scrollTop = top ? zurY : keep;
  Weich.nach(weich, el, col, top, keep);
}
/* Neuaufbau derselben Seite: nichts wird hart ausgetauscht. Was sich geändert hat, blendet über; was gleich blieb, steht still; die Linse
   eines Umschalters läuft von ihrer Stelle weiter (14.12.2026: „sieht am Ende abrupt aus“, war bei jedem Umschalten so). */
const Weich = {
  rein: (e) => (e.outerHTML || '').replace(/(class="slens"[^>]*?) style="[^"]*"/g, '$1').replace(/(animation-delay|transition|transform|opacity|will-change):[^;"]*;?\s*/g, '')
    .replace(/ style="\s*"/g, '').replace(/class="([^"]*)"/g, (_, c) => 'class="' + c.split(/\s+/).filter(k => k && k !== 'in').join(' ') + '"'),
  vor(el, col) {
    if (typeof reduce !== 'undefined' && reduce || !el.classList.contains('on') || !col.firstChild || el.classList.contains('pghost')) return null;
    el.querySelectorAll(':scope > .wgeist').forEach(g => g.remove());
    const y = el.scrollTop, hoch = el.clientHeight;
    return { kinder: [...col.children].map(e => ({ e, t: e.offsetTop, l: e.offsetLeft, w: e.offsetWidth, h: e.offsetHeight, s: this.rein(e), da: e.offsetTop + e.offsetHeight > y - 40 && e.offsetTop < y + hoch + 40 })),
      segs: [...col.querySelectorAll('.seg')].filter(s => s.lage).map(s => [s.textContent, s.lage(), s._L]) };
  },
  nach(v, el, col, top, keep) {
    if (!v || !el.isConnected) return;
    const neu = [...col.children], alt = new Map(); v.kinder.forEach(k => alt.set(k.s, (alt.get(k.s) || 0) + 1));
    const gleich = new Set(); neu.forEach(e => { const s = this.rein(e), n = alt.get(s); if (n) { alt.set(s, n - 1); gleich.add(s); } else if (!top) e.classList.add('wneu'); });
    col.querySelectorAll('.seg').forEach(s => { const a = v.segs.find(x => x[0] === s.textContent); if (a && s.von) { s.von(a[1]); s._erbe = a[2]; } });
    if (!top) setTimeout(() => neu.forEach(e => e.classList.remove('wneu')), 320);
    const weg = v.kinder.filter(k => k.da && !k.e.isConnected && !gleich.has(k.s)); if (!weg.length) return;
    const g = document.createElement('div'); g.className = 'wgeist'; g.setAttribute('aria-hidden', 'true'); const dy = top ? -keep : 0;
    g.style.height = Math.max(col.offsetTop + col.offsetHeight, 1) + 'px';
    for (const k of weg) { const e = k.e; e.classList.remove('in'); e.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); e.removeAttribute('id');
      e.style.cssText += `;position:absolute;margin:0;left:${k.l}px;top:${k.t + dy}px;width:${k.w}px;height:${k.h}px;animation:none;opacity:1`; g.append(e); }
    el.append(g); setTimeout(() => g.remove(), 200);
  },
};
/* „Wissen“: über den Übersichten von Signale, Spurplan und Arbeitsmittel der Umschalter (gleiche Gel-Linse wie überall);
   in einem geöffneten Eintrag oder Quiz nicht – dort gibt es „Zurück“ */
App.wissenHome = (i) => i === 3 ? Signals.view === 'home' && !Signals.run : i === 4 ? Spurplan.view === 'home' && !Spurplan.run : i === 5 ? !AmPage.sel && !AmPage.run : false;
function wissenSeg(i, col) {
  if (i < 3 || i > 5) return;
  if (!App.wissenHome(i)) return;
  /* Wechsel unter den dreien (leiste.js legt App.keepSeg bereit): derselbe Umschalter wandert mit, die Linse läuft weiter;
     Titel und Umschalter stehen still, nur der Inhalt darunter gleitet herein (wie MainActivity.go, gemeldet 12.12.2026 „abrupt“) */
  const keep = App.keepSeg; App.keepSeg = null;
  let s;
  if (keep && keep.isConnected) { const ph = document.createElement('div'); ph.className = 'mb14'; ph.style.height = keep.offsetHeight + 'px'; keep.replaceWith(ph); s = keep;
    if (!keep.querySelectorAll('.sb')[i - 3].classList.contains('on')) keep.set(i - 3); }   // Seite nicht ueber den Umschalter gewechselt: Linse zieht nach
  else { s = Seg(WISSEN, i - 3, (k) => go(3 + k)); s.classList.add('mb14', 'wseg'); }
  const t = col.querySelector('.thead');
  if (t) { t.querySelector('h1').textContent = 'Wissen'; t.after(s); } else col.prepend(s);
  if (keep) { if (t) { t.classList.remove('in'); t.style.animationDelay = ''; }
    // Inhalt: Staffelung beginnt erst unter dem Umschalter
    let k = 0; for (let n = s.nextElementSibling; n; n = n.nextElementSibling) if (n.classList.contains('in')) n.style.animationDelay = (Math.min(k++, 6) * 28) + 'ms'; }
  else if (s.previousElementSibling && s.previousElementSibling.classList.contains('in')) { s.classList.add('in'); s.style.animationDelay = '28ms'; }
}
/* Seiten 6–8 (Kalender, Suche, Meine Sachen) gehören zur Startseite: Leiste bleibt auf „Start“ */
const HASH = ['start', 'karten', 'ueben', 'signale', 'spurplan', 'arbeitsmittel', 'kalender', 'suche', 'meine', 'einstellungen'];
/* „Zurück“ wie onBackPressed (MainActivity.kt) – für die Zurück-Taste/-Geste des Browsers. true = etwas geschlossen */
App.back = function () {
  const qs = document.querySelector('.qrs'); if (qs) { const x = qs.querySelector('.qrx, button'); if (x) x.click(); else qs.remove(); return true; }
  if (typeof Zoom !== 'undefined' && Zoom.cur) { Zoom.cur(); return true; }   // großes Bild liegt über allem
  if (Frage.close()) return true;   // Nachfrage liegt über allem
  if (Sheet.el && Sheet.el.classList.contains('top')) { Sheet.close(); return true; }   // Blatt liegt über den Anlagen: erst das Blatt zu
  const w = window.WebSheet && WebSheet.top(); if (w) { w.back(); return true; }
  if (window.HelpWeb && HelpWeb.isOpen && HelpWeb.back) { HelpWeb.back(); return true; }
  if (Sheet.el) { Sheet.close(); return true; }
  // Signals/Spurplan/AmPage/CalPage sind „const“ (nicht an window) → direkt ansprechen; alle Skripte sind da, wenn jemand zurück wischt
  // läuft ein Quiz/eine Abfrage: Zurück beendet es (wie ✕ und wie Android)
  const run = App.cur === 2 ? Exam.run : App.cur === 3 ? Signals.run : App.cur === 4 ? Spurplan.run : App.cur === 5 ? AmPage.run : null;
  if (run && run.exit) { run.exit(); return true; }
  const busy = Signals.run || AmPage.run || Spurplan.busy;
  if (App.fromSearch && App.cur !== SEARCH && !busy) {   // aus einem Suchtreffer zurück zu den Ergebnissen (Suchwort bleibt)
    App.fromSearch = false; Signals.toHome(); Spurplan.toHome(); AmPage.open(null);
    App.cur = SEARCH; Tabs.select(SEARCH); render(SEARCH); return true; }
  if (App.cur === 3 && Signals.view !== 'home' && !Signals.run) { Signals.view = 'home'; render(3); return true; }
  if (App.cur === 4 && !Spurplan.busy && Spurplan.view !== 'home') { Spurplan.back(); return true; }
  if (App.cur === 5 && AmPage.sel && !AmPage.run) { AmPage.open(null); render(5); return true; }
  if (App.cur === 6 && CalPage.back()) return true;
  if (App.cur === SETTINGS && SettingsPage.back()) return true;
  if (App.cur !== 0) { go(0); return true; }
  return false;
};
/* Browser-Verlauf: ein „Puffer“-Eintrag fängt die Zurück-Geste ab; nur auf der Startseite ohne offenes Blatt verlässt sie die App */
addEventListener('popstate', () => {
  // Anmeldung, App-Sperre, Nutzungsbedingungen: Zurück verlässt die App (wie Android)
  if ((window.Legal && Legal.shown) || (window.AppLock && AppLock.el) || (window.Gate && !Gate.signedIn())) { history.back(); return; }
  if (App.back()) { if (!(history.state && history.state.g)) history.pushState({ g: 1 }, '', '#' + HASH[App.cur]); } else history.back();
});
function go(i) {
  if (i === 'chat') { ChatWeb.open(); askNotify(); Tabs.select('chat'); return; }
  if (ChatWeb.isOpen && !ChatWeb.locked) ChatWeb.hide(false, true);   // Chat als Reiter: anderer Reiter getippt → Chat weicht
  if (i >= 3 && i <= 5) Store.set('wissenLast', i);   // „Wissen“ öffnet beim nächsten Mal wieder diesen Bereich
  if (window.CalPage) CalPage.closeSel();
  if (i === 0 || i === SEARCH) App.fromSearch = false;
  App.cur = i; Tabs.select(i); render(i);
  // Adresse mitführen; fehlt der Puffer für die Zurück-Geste (Start oder nach Zurück ganz vorn), neu anlegen
  if (history.state && history.state.g) history.replaceState(history.state, '', '#' + HASH[i]); else history.pushState({ g: 1 }, '', '#' + HASH[i]);
}

/* ---------- Tab-Leiste mit gleitender Glaslinse (TabBar.kt: Linse folgt dem Finger, rastet mit Feder ein) ---------- */
const Tabs = {
  x: 0, w: 0, tabs: [],
  init() {
    const bar = $('#tabs .bar'); this.bar = bar; this.lens = $('#lens');
    TABS.forEach((t, i) => { const b = h(`<button class="tab" aria-label="${t}"${i === 4 ? ' data-chat' : ''}>${ico(TAB_ICO()[i])}<span>${t}</span></button>`); bar.append(b); this.tabs.push(b); });
    onUnread(Store.get('unread', 0));
    this.layout(); addEventListener('resize', () => { this.layout(); this.jump(App.cur); });
    /* Leiste ändert ihre Breite auch ohne „resize“ (Design wechselt Leistenform, Schrift lädt nach, Android-Chrome blendet die
       Adresszeile ein/aus) – sonst sitzen Symbole und Linse daneben (gemeldet 11.12.2026) */
    let bw0 = bar.clientWidth; new ResizeObserver(() => { const w = bar.clientWidth; if (!w || w === bw0) return; bw0 = w; this.layout(); this.jump(App.cur); }).observe(bar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { this.layout(); this.jump(App.cur); });
    let drag = false, x0 = 0, moved = false, stopS = () => {};
    const at = (cx) => { const r = bar.getBoundingClientRect(), x = cx - r.left; let k = this.L.length - 1;
      for (let i = 0; i < this.L.length; i++) if (x < this.L[i] + this.W[i]) { k = i; break; } return k; };
    bar.addEventListener('pointerdown', (e) => { drag = true; moved = false; x0 = e.clientX; try { bar.setPointerCapture(e.pointerId); } catch (_) {} this.stop && this.stop();
      stopS(); stopS = spring(() => this.s || 1, (v) => { this.s = v; this.paint(); }, 1.1, { k: 700, d: 30 }); });
    bar.addEventListener('pointermove', (e) => { if (!drag) return; if (Math.abs(e.clientX - x0) > 6) moved = true; if (!moved) return;
      const r = bar.getBoundingClientRect(), i = at(e.clientX); this.x = Math.max(this.L[0], Math.min(this.L[this.L.length - 1] + this.W[this.W.length - 1] - this.w, e.clientX - r.left - this.w / 2)); this.hover(i); this.paint(); });
    const end = (e, ok) => { if (!drag) return; drag = false; stopS(); stopS = spring(() => this.s || 1, (v) => { this.s = v; this.paint(); }, 1, { k: 320, d: 13 });
      if (ok) { const p = this.pageOf(at(e.clientX)); App.fromSearch = false; if (p !== App.cur) { Ort.reiter = true; go(p); Ort.reiter = false; } else { if (ChatWeb.isOpen && !ChatWeb.locked) ChatWeb.hide(false, true); this.select(p); } } else this.select(App.cur); };   // Tab gewählt = nicht mehr „aus der Suche“ (goTab)
    bar.addEventListener('pointerup', (e) => end(e, true));
    bar.addEventListener('pointercancel', (e) => end(e, false));
    addEventListener('keydown', (e) => { if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      const t = this.tabOf(App.cur); if (!e.altKey) return;
      if (e.key === 'ArrowRight' && t < 3) go(this.pageOf(t + 1)); if (e.key === 'ArrowLeft' && t > 0) go(this.pageOf(t - 1)); });
  },
  /* Breite je Tab nach Wortlänge, Rest gleich verteilt (wie layoutTabs) */
  layout() {
    const inner = 6, avail = this.bar.clientWidth - 2 * inner, m = innerWidth < 370 ? 16 : 20;
    const cv = document.createElement('canvas').getContext('2d'); cv.font = `600 ${innerWidth < 370 ? 10 : 11}px -apple-system,Roboto,sans-serif`;
    const nat = TABS.map(t => Math.max(40, cv.measureText(t).width + m)), sum = nat.reduce((a, b) => a + b, 0);
    this.W = nat.map(n => sum <= avail ? n + (avail - sum) / nat.length : n * avail / sum);
    let x = inner; this.L = this.W.map(w => { const l = x; x += w; return l; });
    this.tabs.forEach((b, i) => { b.style.position = 'absolute'; b.style.left = this.L[i] + 'px'; b.style.width = this.W[i] + 'px'; });
  },
  paint() { const s = this.s || 1; this.lens.style.width = this.w + 'px'; this.lens.style.transform = `translateX(${this.x}px) scale(${s},${1 + (s - 1) * .6})`; },
  hover(i) { this.tabs.forEach((b, k) => b.querySelector('svg').style.transform = k === i ? 'scale(1.12)' : ''); },
  /* Seite ↔ Reiter: 3–5 gehören zu „Wissen“, 6–8 (Kalender, Suche, Meine Sachen) zu „Start“, 'chat' zu „Chat“ */
  tabOf: (p) => (p === 'chat' ? 4 : p > 5 ? 0 : p >= 3 ? 3 : p),
  pageOf: (t) => (t === 4 ? 'chat' : t === 3 ? (App.cur >= 3 && App.cur <= 5 ? App.cur : Store.get('wissenLast', 3)) : t),
  jump(p) { const i = this.tabOf(typeof ChatWeb !== 'undefined' && ChatWeb.isOpen && !ChatWeb.locked ? 'chat' : p); /* Chat offen: Linse bleibt auf „Chat“ */ this.x = this.L[i]; this.w = this.W[i]; this.paint(); },
  select(pg) {
    const i = this.tabOf(pg);
    this.tabs.forEach((b, k) => b.classList.toggle('on', k === i)); this.hover(-1);
    if (!this.w) return this.jump(pg);
    this.stop && this.stop(); const x0 = this.x, w0 = this.w, tx = this.L[i], tw = this.W[i]; let p = 0;
    this.stop = spring(() => p, (v) => { p = v; this.x = x0 + (tx - x0) * v; this.w = w0 + (tw - w0) * v; this.paint(); }, 1, { k: 260, d: 20 });
  },
};

/* ---------- Start ---------- */
(async function boot() {
  const data = Promise.all([fetch('data/karten.json').then(r => r.json())]);
  /* Erst starten, wenn ALLE Skripte geladen sind: kommen die Daten schneller (Offline-Speicher), fehlten sonst
     themes.js/start.js … – die App blieb leer (Fehler „AppLock/Themes is not defined“, 10.12. auf Android) */
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  const [cards] = await data;
  /* erst nach dem Laden: dann sind alle Skripte da (themes.js, sheet.js …) */
  Themes.update(); /* Automatisch hell/dunkel: nicht mitten im Tippen umbauen (Tastatur ginge zu) – dann bis nach dem Tippen warten */
let themeWarte = false;
const themeUm = () => { const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { if (!themeWarte) { themeWarte = true; a.addEventListener('blur', () => { themeWarte = false; setTimeout(themeUm, 300); }, { once: true }); } return; }
  render(App.cur, false); WebSheet.restyle(); };
setInterval(() => { if (Themes.mode === 'auto' && Themes.update()) themeUm(); }, 60000);
  Content.load(cards);
  // Der Kalender startet leer (Termine kommen vom Lehrgang oder werden selbst angelegt). Bestehende Einträge – auch die früher
  // mitgelieferten – liegen schon gespeichert unter „cal“ und bleiben ganz normale eigene Einträge.
  const saved = Store.get('cal', null); Data.cal = Array.isArray(saved) ? saved : []; if (!saved) Store.set('cal', Data.cal);
  Tabs.init(); HelpDock.init();
  const start = HASH.indexOf(location.hash.slice(1));
  go(start > 0 && App.pages[start] ? start : 0); Tabs.jump(App.cur);
  /* Anmelde-Pflicht: ohne Konto zuerst Registrieren / Anmelden; angemeldet lädt der Chat leise im Hintergrund (Zahl an der Sprechblase) */
  const gate = !Gate.signedIn();
  if (gate) Gate.lock(); else setTimeout(() => ChatWeb.warm(), 1500);
  AppLock.check();
  /* Startanimation, dann die Nutzungsbedingungen (Legal), dann Begrüßung bzw. Tagesüberblick – wie MainActivity */
  /* Start aus einer Mitteilung (App war zu): „#chat=<id>“ → gleich diesen Chat öffnen (sw.js notificationclick) */
  const hc = /^#chat(?:=(.+))?$/.exec(location.hash);
  if (hc) history.replaceState(history.state, '', location.pathname + '#start');   // Puffer (go) behalten
  Splash.run(() => Legal.check(() => {
    if (gate || AppLock.el) return;
    if (hc) { const id = hc[1] ? decodeURIComponent(hc[1]) : '';
      if (id === 'lehrgang' || id === 'lehrerzimmer') { (id === 'lehrgang' ? LgWeb : LzWeb).open(); return; }   // Lehrgangs-Mitteilung (Teil 21)
      ChatWeb.open(id ? `typeof openChatId==='function'&&openChatId(${JSON.stringify(id)})` : ''); return; }
    if (!Store.get('name', '')) setTimeout(() => Welcome.open(), 600);
    else setTimeout(() => { if (!Sheet.el) OpenHint.open(); }, 700);
  }));
  setInterval(() => { if (App.cur === 0 && !document.hidden) { /* Termin vorbei → nächster rückt nach */ const k = Data.upcoming(2).map(e => e.id).join(); if (k !== Home.key) { Home.key = k;
    // wie HomePage.refreshNext: „Als Nächstes“ neu zeichnen – aber nicht beim ersten Mal und nicht mitten in einem offenen Blatt
    if (!Sheet.el && !WebSheet.all.some(s => s.isOpen)) render(0, false); } } }, 60000);
})();
