/* Karteikarten (CardsPage.kt): Stapel wählen, antippen zum Umdrehen, „Nochmal / Unsicher / Gewusst“ oder wegwischen.
   Wortlaut und Definitionen selbst eintippen (Wortvergleich). Verwalten: Stapel aufklappen, Karten ändern/löschen, Stapel anlegen. */
'use strict';
const plain = (s) => String(s || '').replace(/\[\[/g, '').replace(/\]\]/g, '');
/* [[…]] = im PDF rot markiert → rot und fett */
const red = (s) => esc(s).replace(/\[\[([\s\S]*?)(\]\]|$)/g, '<b class="rd">$1</b>');
Data.learned = function (n = 1) {
  const log = this.learnLog(), d = this.todayIso(); log[d] = (log[d] || 0) + n;
  const keys = Object.keys(log).sort(); keys.slice(0, Math.max(0, keys.length - 400)).forEach(k => delete log[k]);
  Store.set('learnlog', log); Store.set('learnlast', Date.now()); if (Store.get('learnfirst', null) == null) Store.set('learnfirst', Date.now());
};

/* Wortvergleich (Learn.kt Words): längste gemeinsame Wortfolge, Satzzeichen und Groß/Klein zählen nicht */
const Words = {
  words: (s) => String(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean),
  compare(sol, input) {
    const a = this.words(sol), b = this.words(input), n = a.length, m = b.length;
    const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    const eq = (i, j) => a[i].toLowerCase() === b[j].toLowerCase();
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = eq(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0; const right = [], mine = [];
    while (i < n || j < m) {
      if (i < n && j < m && eq(i, j)) { right.push([a[i], false]); mine.push([b[j], false]); i++; j++; }
      else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { mine.push([b[j], true]); j++; }
      else { right.push([a[i], true]); i++; }
    }
    const hits = L[0][0], errors = (n - hits) + (m - hits), ok = errors === 0;
    return { ok, level: ok ? 'green' : errors <= Math.max(2, Math.round(n * .15)) ? 'yellow' : 'red', right, mine };
  },
  view(r) {
    const c = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)' }[r.level];
    const head = { green: '✓ Wortlaut korrekt', yellow: '≈ Knapp daneben – Wortlaut nicht korrekt', red: '✕ Wortlaut nicht korrekt' }[r.level];
    const diff = (w) => w.length ? w.map(([t, dev]) => dev ? `<mark style="background:rgba(255,128,128,.28);background:color-mix(in srgb,${c} 28%,transparent)">${esc(t)}</mark>` : esc(t)).join(' ') : '–';
    return h(`<div class="glass wres" style="--r:22px"><b style="color:${c}">${head}</b>${r.ok ? '' : `
      <div class="lb2">Richtiger Wortlaut:</div><p>${diff(r.right)}</p><div class="lb2">Deine Antwort:</div><p>${diff(r.mine)}</p>
      <div class="lb2">Markiert = hier weicht deine Antwort ab. Satzzeichen und Groß/Klein zählen nicht – nur die Wörter und ihre Reihenfolge.</div>`}</div>`);
  },
};
/* Gesprochene Fassung der Antwort (Looks.speak) */
const speak = (c) => plain(c.a).split('\n').map(l => l.replace(/^\s*[-•◦]\s*/, '').replace(/ \| /g, ' ')).join('\n');

/* Symbole fürs Gedrückt-halten-Menü (24er-Raster, Linie) */
const HM = {
  learn: 'M4 6h16v12H4zM8 10h8M8 14h5', add: 'M12 5v14M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  move: 'M3 7h7l2 2h9v10H3zM12 13h5M15 11l2 2-2 2', flag: 'M5 21V4M5 4h11l-2 4 2 4H5', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  wl: 'M6 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6', def: 'M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2zM12 6.5v13',
  unmark: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
};
/* weitere Linien-Symbole der Karten-Seite */
const KI = {
  check: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14', pen: 'M15.5 4.5l4 4L9 19H5v-4zM13.5 6.5l4 4', chevD: 'M6 9.5l6 6 6-6',
  play: 'M8.5 6.2v11.6a1 1 0 0 0 1.52.85l9.3-5.8a1 1 0 0 0 0-1.7l-9.3-5.8A1 1 0 0 0 8.5 6.2z', x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  warn: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.8v4.9M12 16v.1', chevL: 'M14.5 5.5L8 12l6.5 6.5',
};
/* Stand einer Karte: gewusst (grün), unsicher (gelb), noch nicht gelernt (grau) */
const KST = { g: 'var(--green)', u: 'var(--yellow)', n: 'rgba(var(--fg),.28)' };
const kst = (c) => c.weak ? 'u' : c.seen ? 'g' : 'n';
const KNAME = { normal: 'Normal', wortlaut: 'Wortlaut', definition: 'Definition' };
const kindOf = (k) => Content.KIND[k] ? k : 'normal';
const nK = (n) => n === 1 ? '1 Karte' : `${n} Karten`;
/* Kleiner Ring fürs Tagesziel (wie Home.ring, ohne Zahl) */
function ringSm(done, goal, s = 38) { const sw = 4, r = (s - sw) / 2 - 1, C = 2 * Math.PI * r, f = Math.min(1, done / goal);
  return `<svg class="rg" width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="rgba(var(--fg),.12)" stroke-width="${sw}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}" transform="rotate(-90 ${s / 2} ${s / 2})"${f > 0 ? '' : ' visibility="hidden"'}/></svg>`; }
const Cards = {
  deck: 'Alle', idx: 0, again: [], againDeck: '', fromAgain: false, listView: false, query: '', flipped: false, cur: null, openDecks: new Set(),
  sel: null, filt: 0, res: new Map(), chipX: null,   // Mehrfachauswahl (Set) · Suchfilter · Ergebnisse der Runde · Stelle der Stapel-Chips
  openDeck(d) { this.deck = d; this.idx = 0; this.listView = false; this.sel = null; this.res = new Map(); },
  deckCards() {
    const C = Content.cards;
    if (this.deck === 'Alle') return C; if (this.deck === 'Unsicher') return C.filter(c => c.weak);
    if (this.deck === 'Wortgenau') return C.filter(c => Content.KIND[c.kind]); return C.filter(c => c.deck === this.deck);
  },
  build(col) {
    this.col = col;
    const head = h(`<div class="thead"><h1>Karteikarten</h1></div>`);
    head.append(press(h(`<button class="ibtn glass" aria-label="Eigene Karte">${ico('M12 5v14M5 12h14')}</button>`), () => this.edit(null)));
    col.append(head);
    col.append(Seg(['Lernen', 'Verwalten'], this.listView ? 1 : 0, (i) => { this.listView = i === 1; this.sel = null; render(1, false); }));
    if (this.listView) this.buildList(col); else this.buildLearn(col);
    stagger(col);
  },
  /* Stapel-Chips beim Lernen: Farbpunkt wie das Kästchen in „Verwalten“, Anzahl; die gewählte Auswahl rückt in die Mitte */
  fillChips() {
    const r = this.chips; if (!r) return; const keep = r.scrollLeft; r.innerHTML = '';
    const C = window.Lg ? Lg.cards() : Content.cards, per = new Map(); C.forEach(c => per.set(c.deck, (per.get(c.deck) || 0) + 1));   // gesperrte Module zählen nicht mit (lehrgang.js)
    const fix = { Alle: C.length, Unsicher: C.filter(c => c.weak).length, Wortgenau: C.filter(c => Content.KIND[c.kind]).length };
    ['Alle', 'Unsicher', 'Wortgenau', ...Content.decks()].forEach(d => {
      const own = !(d in fix), lbl = d === 'Wortgenau' ? 'Wortlaut & Definitionen' : d;
      r.append(press(h(`<button class="chip${d === this.deck ? ' on' : ''}">${own ? `<span class="cdot2" style="background:${Content.deckColor(d)}"></span>` : ''}${esc(lbl)}<small>${own ? per.get(d) || 0 : fix[d]}</small></button>`),
        () => { this.chipX = r.scrollLeft; this.deck = d; this.idx = 0; this.res = new Map(); render(1, false); }));
    });
    r.style.scrollBehavior = 'auto'; r.scrollLeft = keep; r.style.scrollBehavior = '';
  },
  centerChips() {
    const r = this.chips, on = r && r.querySelector('.chip.on'); if (!on) return;
    const to = r.scrollLeft + on.getBoundingClientRect().left - r.getBoundingClientRect().left - (r.clientWidth - on.offsetWidth) / 2;
    r.style.scrollBehavior = 'auto';
    if (this.chipX != null) { r.scrollLeft = this.chipX; this.chipX = null; r.style.scrollBehavior = ''; r.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' }); }
    else { r.scrollLeft = to; r.style.scrollBehavior = ''; }
  },
  /* Tagesziel wie auf „Start“: Ring, Stand, antippen startet „Heute dran“ */
  fillToday() {
    const el = this.todayEl; if (!el) return;
    const t = Home.todo(), done = Data.learnedToday(), G = Home.GOAL;
    el.innerHTML = `${ringSm(done, G)}<div class="tx"><b>${done >= G ? `Heute ${done} · Tagesziel erreicht` : `Heute ${done} von ${G}`}</b><span>Heute dran: ${esc(t.title)}</span></div>${ico(ICON.CHEV, 'i chev')}`;
  },
  // ---------- Lernen ----------
  buildLearn(col) {
    const t = Home.todo();
    this.todayEl = null;
    if (!t.empty) { const el = h(`<div class="glass ktoday" style="--r:18px"></div>`); this.todayEl = el; this.fillToday();
      col.append(press(el, () => { const d = Home.todo().deck; this.chipX = this.chips ? this.chips.scrollLeft : null; this.openDeck(d); render(1, false); })); }
    const chips = h(`<div class="chips"></div>`); this.chips = chips; this.fillChips(); col.append(chips);
    requestAnimationFrame(() => this.centerChips());
    this.cnt = h(`<div class="krun"><div class="rb2"></div><span></span></div>`); col.append(this.cnt);
    this.stage = h(`<div class="stage"></div>`); col.append(this.stage);
    const rr = h(`<div class="rate"></div>`); this.rateRow = rr;
    [['l', 'Nochmal', 'var(--red)'], ['u', 'Unsicher', 'var(--yellow)'], ['r', 'Gewusst', 'var(--green)']].forEach(([k, s, c]) =>
      rr.append(press(h(`<button class="rb" style="--c:${c}"><i></i>${s}</button>`), () => this.rate(k))));
    col.append(rr);
    this.showCard(false);
  },
  showCard(arrive) {
    const st = this.stage; this.flipped = false; this.rateRow.classList.remove('on');
    const list = this.deckCards(); st.innerHTML = '';
    if (!list.length) {
      this.cur = null; this.runBar(list, null);
      st.append(this.emptyBox());
      return;
    }
    if (this.againDeck !== this.deck) { this.again = []; this.againDeck = this.deck; this.res = new Map(); }
    this.again = this.again.filter(e => list.includes(e.c));
    const due = this.again.find(e => e.n <= 0) || (this.idx >= list.length ? this.again[0] : null);
    if (!due && (this.idx >= list.length || this.idx < 0)) { this.idx = 0; this.res = new Map(); }   // neue Runde
    const c = due ? due.c : list[this.idx]; this.cur = c; this.fromAgain = !!due;
    this.runBar(list, due);
    const minH = Math.max(220, Math.min(320, innerHeight - 420));
    const v = h(`<div class="kcard glass" style="min-height:${minH}px"></div>`); this.cardV = v;
    this.face(v, c, false); st.append(v);
    this.swipe(v, c);
    if (arrive && !reduce) v.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1)' });
  },
  /* Fortschritt der Runde: je Karte ein Stück (grün gewusst, gelb unsicher, rot nochmal), daneben „7 / 26“ */
  runBar(list, due) {
    const bar = this.cnt.firstChild, lab = this.cnt.lastChild, n = list.length, R = this.res;
    if (bar.children.length !== n) bar.innerHTML = '<i></i>'.repeat(n);
    bar.classList.toggle('fine', n > 40);
    const col = { r: 'var(--green)', u: 'var(--yellow)', l: 'var(--red)' };
    [...bar.children].forEach((x, i) => { const k = R.get(list[i]); x.style.background = k ? col[k] : ''; });
    lab.textContent = !n ? '0 / 0' : due ? 'Nochmal' : `${this.idx + 1} / ${n}`;
  },
  /* Leerer Stapel: sachlicher Satz und der passende Knopf direkt in der Fläche */
  emptyBox() {
    const d = this.deck, E = (icon, color, title, text, label, kind, f) => {
      const el = h(`<div class="glass emptyc"><div class="kemi"${color ? ` style="color:${color}"` : ''}>${ico(icon)}</div><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`);
      el.append(btn(label, kind, f)); return el; };
    const all = () => { this.chipX = this.chips ? this.chips.scrollLeft : null; this.openDeck('Alle'); render(1, false); };
    if (d === 'Unsicher') return E(KI.check, 'var(--green)', 'Keine unsicheren Karten', 'Karten, die du mit „Unsicher“ oder „Nochmal“ bewertest, sammeln sich hier.', 'Alle Karten lernen', 'ghost', all);
    if (d === 'Wortgenau') return E(HM.wl, '', 'Wortlaut & Definitionen', 'Karten, die als Wortlaut oder Definition markiert sind, sammeln sich hier.', 'Alle Karten lernen', 'ghost', all);
    if (d === 'Alle') return E(ICON.BOOK, '', 'Noch keine Karten', 'Lege eine eigene Karte an oder speichere Karten aus dem Chat.', 'Karte anlegen', '', () => this.edit(null));
    return E(ICON.BOOK, '', d, 'Noch keine Karten in diesem Stapel.', 'Karte anlegen', '', () => this.edit(null, d));
  },
  face(v, c, back) {
    const K = Content.KIND[c.kind];
    const tags = h(`<div class="tags"></div>`);
    if (!back) tags.append(h(`<span class="dpill"><i style="background:${Content.deckColor(c.deck)}"></i>${esc(c.deck)}</span>`));
    if (K) tags.append(h(`<span class="pill acc">${back ? K[1] : K[0]}</span>`));
    if (c.src && !back) tags.append(h(`<span class="pill">${esc(c.src)}</span>`));
    if (c.h && back) tags.append(h(`<span class="pill rdp">${esc(c.h)}</span>`));
    tags.append(h(`<span style="flex:1"></span>`));
    tags.append(press(h(`<button class="pen" aria-label="Karte ändern">✎</button>`), () => this.edit(c)));
    v.innerHTML = ''; v.append(tags);
    if (back) v.append(h(`<div class="bq">${red(c.q)}</div>`));   // Frage klein oben: beim Bewerten weiß man, was gefragt war
    if (!back) {
      v.append(h(`<div class="grow"></div>`), h(`<div class="q" style="font-size:${c.q.length > 90 ? 19 : 22}px">${red(c.q)}</div>`), h(`<div class="grow"></div>`));
      if (K) v.append(btn('✎ Selbst eintippen', '', () => this.typeIn(c)));
      v.append(h(`<div class="hint">${K ? 'oder antippen zum Umdrehen' : 'Antippen zum Umdrehen'}</div>`), h(`<div class="hint" style="opacity:.8;font-size:11px;margin-top:4px">← Unsicher  ·  wischen  ·  Gewusst →</div>`));
    } else {
      const fs = c.a.length > 260 ? 15 : c.a.length > 80 ? 17 : 21;
      if (!c.look || c.look === 'free') v.append(h(`<div class="ans" style="font-size:${fs}px;font-weight:${c.a.length > 80 ? 500 : 600}">${this.answer(c)}</div>`));
      else { const lv = lookView(LookModel.of(c.look, c.a, c.q, c.lm), red); lv.classList.add('ansl'); v.append(lv); }   // eigenes Aussehen (looks.js)
      if (c.sig && c.sig.length) v.append(h(`<div class="sigs">${c.sig.map(s => `<figure><img src="data/sig/${encodeURIComponent(s.d)}.png" alt=""><figcaption>${esc(s.l || '')}</figcaption></figure>`).join('')}</div>`));
      if (c.keys && c.keys.length) v.append(h(`<div class="keys">${c.keys.map(combo => `<div class="combo">${combo.map((k, i) => {
        const rgb = parseInt(k.c.slice(1), 16), lum = ((rgb >> 16) & 255) * .3 + ((rgb >> 8) & 255) * .59 + (rgb & 255) * .11;
        return (i ? '<span class="plus">+</span>' : '') + `<div class="kc"><span style="background:${k.c};color:${lum > 170 ? '#1d2230' : '#fff'}">${esc(k.a)}</span>${k.n ? `<small>${esc(k.n)}</small>` : ''}</div>`; }).join('')}</div>`).join('')}</div>`));
      v.append(h(`<div class="grow"></div>`));
      if (c.mn) v.append(h(`<div class="mn"><span class="fig">💡</span><div><b>Eselsbrücke</b><p>${esc(c.mn)}</p></div></div>`));
      v.append(h(`<div class="src">${ico('M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M8.5 13h7M8.5 17h5')}<i style="background:${Content.deckColor(c.deck)}"></i><span>${esc((c.src ? c.src + ' · ' : '') + c.deck)}</span></div>`));
    }
  },
  /* Rückseite leichter lesbar: Spiegelstriche als Punkte, rote Stellen unterlegt, gefragter Begriff fett */
  answer(c) {
    let s = red(c.a.split('\n').map(l => l.startsWith('- ') ? '•  ' + l.slice(2) : l).join('\n'));
    const m = plain(c.q).trim().match(/^(Was|Wer|Wie)\s+(sind|ist|bedeutet|bedeuten|versteht man unter|heißt|heißen|nennt man)\s+(der |die |das |ein |eine |einen |unter )?(.+?)\??$/i);
    const term = m && m[4].trim().replace(/[? ]+$/, '');
    if (term && term.length >= 3 && term.length <= 60) {
      const rx = new RegExp('(' + esc(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'gi'); let n = 0;
      s = s.replace(rx, (x) => n++ < 3 ? `<b class="term">${x}</b>` : x);
    }
    return s.replace(/\n/g, '<br>');
  },
  /* Umdrehen: flach zur Seite drehen, Inhalt wechselt in der Mitte, mit Feder zurück */
  flip(v, c) {
    this.flipped = !this.flipped; const to = this.flipped, rr = this.rateRow;
    const swap = () => { this.face(v, c, to); if (to) setTimeout(() => { if (this.flipped) rr.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); }, reduce ? 50 : 480); };
    if (reduce) swap();
    else { v.style.transition = 'transform .16s cubic-bezier(.4,0,1,1)'; v.style.transform = 'perspective(1400px) rotateY(90deg)';
      setTimeout(() => { swap(); v.style.transition = 'none'; v.style.transform = 'perspective(1400px) rotateY(-90deg)'; v.offsetWidth;
        v.style.transition = 'transform .42s var(--spring)'; v.style.transform = 'perspective(1400px) rotateY(0deg)';
        setTimeout(() => { v.style.transition = ''; v.style.transform = ''; }, 440); }, 160); }
    rr.classList.toggle('on', to);
  },
  /* Wegwischen (SwipeCard): Karte hängt am Finger und kippt; ab einem Drittel der Breite oder mit Schwung fliegt sie hinaus */
  swipe(v, c) {
    let x0 = 0, y0 = 0, drag = false, down = false, armed = false, last = [], gone = false, tapOk = true;
    const thresh = () => v.offsetWidth * .33;
    const stamps = [h(`<div class="stamp st-l">Unsicher</div>`), h(`<div class="stamp st-r">✓ Gewusst</div>`)];
    this.stage.append(...stamps);
    const stamp = (p, dx = 0, rot = 0) => { stamps[0].style.opacity = Math.max(0, Math.min(1, -p)); stamps[1].style.opacity = Math.max(0, Math.min(1, p));
      const k = 1 + .08 * Math.min(1, Math.abs(p));
      stamps.forEach((s, i) => s.style.transform = `translate(${dx}px,${Math.abs(dx) * .03}px) rotate(${(i ? -8 : 8) + rot}deg) scale(${(i ? p > 0 : p < 0) ? k : 1})`); };
    const follow = (dx) => { const rot = dx / Math.max(1, v.offsetWidth) * 9; v.style.transform = `translate(${dx}px,${Math.abs(dx) * .03}px) rotate(${rot}deg)`;
      const p = dx / thresh(); const now = Math.abs(p) >= 1; if (now !== armed) { armed = now; if (now && navigator.vibrate) navigator.vibrate(8); } stamp(p, dx, rot); };
    v.style.transformOrigin = '50% 160%';
    v.addEventListener('pointerdown', (e) => { if (gone || this.flipping) return; down = true; drag = false; tapOk = true; x0 = e.clientX; y0 = e.clientY; last = [[e.clientX, e.timeStamp]];
      v.getAnimations().forEach(a => a.cancel()); press0(true); });
    v.addEventListener('pointermove', (e) => { if (!down) return; last.push([e.clientX, e.timeStamp]); if (last.length > 5) last.shift();
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.3 && v.style.transform.indexOf('rotateY') < 0) { drag = true; tapOk = false; press0(false); try { v.setPointerCapture(e.pointerId); } catch (_) {} }
      if (!drag && Math.abs(dy) > 10) { tapOk = false; down = false; press0(false); }
      if (drag) { e.preventDefault(); follow(dx); } });
    const end = (e, ok) => { if (!down) return; down = false;
      if (!drag) { press0(false); if (ok && tapOk && e.target.closest('button') == null) this.flip(v, c); return; }
      drag = false; const dx = e.clientX - x0, [px, pt] = last[0], vx = (e.clientX - px) / Math.max(1, e.timeStamp - pt) * 1000;
      const fling = Math.abs(vx) > 900 && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 24;
      if (ok && (Math.abs(dx) > thresh() || fling)) { gone = true; if (navigator.vibrate) navigator.vibrate(12); this.rate(dx > 0 ? 'r' : 'u', true, dx); }
      else { let p = dx; spring(() => p, (x) => { p = x; follow(x); if (Math.abs(x) < .5) { v.style.transform = ''; stamp(0); } }, 0, { k: 260, d: 14 }); armed = false; } };
    v.addEventListener('pointerup', (e) => end(e, true));
    v.addEventListener('pointercancel', (e) => end(e, false));
    v.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.flip(v, c); } });
    v.tabIndex = 0;
    // Druck-Wölbung der Karte (leicht, sie ist groß)
    let s = 1, stopP = () => {};
    const press0 = (on) => { stopP(); stopP = spring(() => s, (x) => { s = x; if (!drag && !gone) v.style.scale = x === 1 ? '' : String(x); }, on ? 1.025 : 1, on ? { k: 900, d: 40 } : { k: 300, d: 11 }); };
    this.stampFly = (dir) => stamp(dir);
  },
  rate(d, swipe = false, dx = 0) {
    const c = this.cur; if (!c) return; if (!this.flipped && !swipe) return;
    this.flipped = false; this.cur = null;
    this.rateRow.classList.remove('on');
    const v = this.cardV;
    c.weak = d !== 'r'; c.seen = true; Content.save(); Data.learned();
    this.res.set(c, d);
    if (this.fromAgain) this.again = this.again.filter(e => e.c !== c);
    else if (!(this.deck === 'Unsicher' && d === 'r')) this.idx++;
    this.again.forEach(e => e.n--);
    if (d === 'l') { this.again.push({ c, n: 3 }); toast('Kommt gleich nochmal'); }
    else if (d !== 'r' && !c.toldWeak) { c.toldWeak = true; toast('In „Unsicher“ gemerkt'); }
    this.fillChips(); this.fillToday();
    if (reduce || !v) return this.showCard(true);
    let anim;
    if (swipe) { const right = d === 'r', w = v.offsetWidth;
      anim = v.animate([{ transform: getComputedStyle(v).transform }, { transform: `translate(${(right ? 1.35 : -1.35) * w}px,40px) rotate(${right ? 16 : -16}deg)`, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      this.stage.querySelectorAll('.stamp').forEach(s => s.animate([{}, { transform: `translate(${(right ? 1.35 : -1.35) * w}px,40px)`, opacity: 0 }], { duration: 300, fill: 'forwards' }));
    } else { const k = { l: -1.2, r: 1.2, u: 0 }[d] * v.offsetWidth;
      anim = v.animate([{ transform: 'none' }, { transform: `translate(${k}px,${d === 'u' ? 60 : 0}px) rotate(${d === 'l' ? -6 : d === 'r' ? 6 : 0}deg)`, opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }); }
    anim.onfinish = () => this.showCard(true);
  },
  /* Selbst eintippen (Wortlaut / Definition) */
  typeIn(c) {
    const K = Content.KIND[c.kind]; if (!K) return;
    Sheet.open((col) => {
      col.append(h(`<div class="kick" style="font-size:12px">${(K[0] + ' – ' + K[1]).toUpperCase()}</div>`), h(`<div class="sh-q">${red(c.q)}</div>`));
      const f = field('Aus dem Kopf eintippen …', '', true); f.rows = 5; col.append(f);
      const res = h(`<div></div>`);
      const show = btn('Karte umdrehen', 'ghost', () => { Sheet.close(); setTimeout(() => { if (App.cur === 1) { this.fillChips(); if (!this.flipped && this.cur === c) this.flip(this.cardV, c); } }, 300); });
      show.hidden = true;
      const check = btn('Prüfen', '', () => {
        if (!f.value.trim()) return toast('Erst etwas eintippen');
        f.blur(); const r = Words.compare(speak(c), f.value);
        c.weak = !r.ok; c.seen = true; Content.save(); Data.learned();
        res.innerHTML = ''; res.append(Words.view(r)); check.hidden = true; show.hidden = false; if (r.ok) toast('Wortlaut korrekt ✓');
      });
      col.append(check, res, show); setTimeout(() => f.focus(), 350);
    });
  },
  // ---------- Verwalten ----------
  buildList(col) {
    // Kopf: Hinweis und „Auswählen“ – in der Auswahl „N ausgewählt“ und „Fertig“
    const top = h(`<div class="khead"></div>`);
    if (this.sel) { this.selCnt = h(`<b></b>`); top.append(this.selCnt, chip('Fertig', true, () => { this.sel = null; render(1, false); })); }
    else { this.selCnt = null; top.append(h(`<span>Stapel und Karten ändern, löschen, neu anlegen.</span>`), chip('Auswählen', false, () => { this.sel = new Set(); render(1, false); })); }
    col.append(top);
    // Suche mit Löschen-Knopf, Filter und Trefferzahl
    const sb = h(`<div class="ksearch">${ico(ICON.SEARCH)}</div>`), f = field('Karten in allen Stapeln suchen …', this.query);
    f.enterKeyHint = 'search';
    const x = press(h(`<button class="kx" aria-label="Suche leeren">${ico(KI.x)}</button>`), () => { f.value = ''; this.query = ''; upd(); f.focus(); });
    sb.append(f, x); col.append(sb);
    const fw = h(`<div class="kfilt"></div>`); fw.append(Seg(['Alle', 'Unsicher', 'Noch nicht gelernt'], this.filt, (i) => { this.filt = i; this.fillList(); })); col.append(fw);
    const upd = () => { x.hidden = !f.value; fw.hidden = !f.value.trim(); this.fillList(); };
    x.hidden = !f.value; fw.hidden = !f.value.trim();
    this.listBox = h(`<div></div>`); col.append(this.listBox);
    this.actBar = null;
    if (this.sel) {
      const ab = h(`<div class="kact"></div>`); this.actBar = ab;
      [['move', HM.move, 'Verschieben'], ['weak', HM.flag, 'Als unsicher'], ['del', HM.trash, 'Löschen']].forEach(([k, i, t]) =>
        ab.append(press(h(`<button${k === 'del' ? ' class="red"' : ''}>${ico(i)}${t}</button>`), () => this.selAct(k))));
      col.append(ab);
    }
    col.append(btn('＋  Neuer Stapel', 'ghost mt14', () => this.deckSheet(null)));
    this.fillList(); f.addEventListener('input', () => { this.query = f.value; upd(); });
  },
  fillList() {
    const box = this.listBox; if (!box) return; box.innerHTML = '';
    const q = fold(this.query.trim());
    const wrap = h(`<div class="glass lwrap"></div>`);
    if (q) {
      let hits = (window.Lg ? Lg.cards() : Content.cards).filter(c => fold(plain(c.q + ' ' + c.a)).includes(q));
      if (this.filt === 1) hits = hits.filter(c => c.weak); else if (this.filt === 2) hits = hits.filter(c => !c.seen);
      const ds = new Set(hits.map(c => c.deck));
      if (!hits.length) return box.append(h(`<div class="glass emptyl">Keine Karte gefunden.</div>`));
      box.append(h(`<div class="khits">${hits.length === 1 ? '1 Treffer' : hits.length + ' Treffer'}${ds.size === 1 ? ' · ' + esc([...ds][0]) : ` in ${ds.size} Stapeln`}</div>`));
      hits.slice(0, 150).forEach((c, i) => wrap.append(this.cardRow(c, true, i > 0, q)));
      box.append(wrap); [...wrap.children].slice(0, 8).forEach((c, i) => rise(c, i)); this.updSel(); return;
    }
    const decks = Content.decks();
    if (!decks.length) { const e = h(`<div class="glass emptyc"><div class="kemi">${ico(ICON.BOOK)}</div><h2>Noch keine Stapel</h2><p>Ein Stapel sammelt Karten zu einem Thema.</p></div>`);
      e.append(btn('Stapel anlegen', '', () => this.deckSheet(null))); return box.append(e); }
    decks.forEach(d => wrap.append(this.deckRow(d))); box.append(wrap);
    box.append(h(`<div class="ktip">${this.sel ? 'Karten antippen zum Auswählen' : 'Antippen = ändern · gedrückt halten = verschieben, löschen'}</div>`));
    this.updSel();
  },
  /* Suchwort markieren; lange Antworten beginnen kurz vor dem ersten Treffer */
  mark(s, q, cut) {
    s = plain(s); const f = fold(s); if (!q || f.length !== s.length) return esc(s);
    let i = f.indexOf(q); if (i < 0) return esc(s);
    let a = 0; if (cut && i > 60) { const k = s.lastIndexOf(' ', i - 24); a = k > 0 ? k + 1 : i - 24; }
    let o = a ? '… ' : '', p = a;
    while (i >= 0) { o += esc(s.slice(p, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>'; p = i + q.length; i = f.indexOf(q, p); }
    return o + esc(s.slice(p));
  },
  short: (a) => plain(a).trim().replace(/^[-•◦]\s*/, '').replace(/\n\s*[-•◦]\s*/g, ' · ').replace(/\n/g, ' ').replace(/^\s*·\s*/, ''),
  updSel() {
    if (!this.sel) return; const n = this.sel.size;
    if (this.selCnt) this.selCnt.textContent = n === 1 ? '1 ausgewählt' : `${n} ausgewählt`;
    if (this.actBar) this.actBar.classList.toggle('off', !n);
  },
  /* Mehrere Karten: verschieben, als unsicher merken, löschen – jeweils mit „Rückgängig“ */
  selAct(k) {
    const L = [...(this.sel || [])]; if (!L.length) return toast('Erst Karten auswählen');
    if (k === 'move') return this.moveSheet(L);
    if (k === 'weak') {
      const old = L.map(c => [c, c.weak]); L.forEach(c => { c.weak = true; }); Content.save(); this.sel.clear(); this.fillList();
      Undo.show(`${nK(L.length)} als unsicher gemerkt`, () => { old.forEach(([c, w]) => { c.weak = w; }); Content.save(); this.refresh(); });
    } else if (k === 'del') {
      const us = L.map(c => Content.deleteCard(c)); this.sel.clear(); this.fillList();
      Undo.show(`${nK(L.length)} gelöscht`, () => { us.reverse().forEach(u => u()); this.refresh(); });
    }
  },
  /* Nach einer Änderung neu zeichnen, an derselben Stelle */
  refresh() { if (App.cur !== 1) return; if (this.listView && this.listBox && this.listBox.isConnected) this.fillList(); else render(1, false); },
  badge: (d, size = 38) => { const t = Content.abbr(d); return `<span class="mbadge" style="width:${size}px;height:${size}px;background:${Content.deckColor(d)};font-size:${t.length > 3 ? 10.5 : 12}px">${esc(t)}</span>`; },
  /* Kästchen mit fester Farbe (Stapel, der erst angelegt wird) */
  badgeC: (d, col, size = 38) => { const t = Content.decks().includes(d) ? Content.abbr(d) : Content.autoAbbr(d); return `<span class="mbadge" style="width:${size}px;height:${size}px;background:${col};font-size:${t.length > 3 ? 10.5 : 12}px">${esc(t)}</span>`; },
  deckRow(d) {
    /* Vom Lehrgang noch nicht freigegeben: nur Name und Schloss, Karten nicht lesbar (lehrgang.js) */
    const why = window.Lg && Lg.lockOf(Lg.deckArea(d));
    if (why) return press(h(`<div class="drow lglkr">${this.badge(d)}<div class="tx"><b>${esc(d)}</b><span>${esc(why)}</span></div><svg viewBox="0 0 24 24" class="lgi"><path d="${Lg.ICO.LOCK}"/></svg></div>`), () => toast(`${d}: ${why}`));
    const list = (window.Lg ? Lg.cards() : Content.cards).filter(c => c.deck === d), open = this.openDecks.has(d), n = list.length;
    const g = list.filter(c => Content.known(c)).length, u = list.filter(c => c.weak).length;
    const meta = !n ? 'noch keine Karten' : nK(n) + (u ? ` · ${u} unsicher` : g ? ` · ${g} gewusst` : '');   // leerer Balken = noch nicht gelernt
    const outer = h(`<div></div>`);
    // Fortschritt als Balken: gewusst grün, unsicher gelb
    const head = h(`<div class="drow">${this.badge(d)}<div class="tx"><b>${esc(d)}</b><span>${meta}</span>${n ? `<div class="kpb"><i style="width:${g * 100 / n}%;background:var(--green)"></i><i style="width:${u * 100 / n}%;background:var(--yellow)"></i></div>` : ''}</div></div>`);
    if (n) { const pl = press(h(`<button class="kplay">${ico(KI.play, '')}Lernen</button>`), () => { this.openDeck(d); render(1); });
      pl.addEventListener('pointerdown', (e) => e.stopPropagation()); pl.addEventListener('contextmenu', (e) => e.stopPropagation()); head.append(pl); }
    head.insertAdjacentHTML('beforeend', ico(ICON.CHEV, 'i chev'));
    const clip = h(`<div class="fold"><div class="fin"></div></div>`), fin = clip.firstChild;
    const fill = () => { fin.innerHTML = ''; list.forEach((c, i) => fin.append(this.cardRow(c, false, i > 0)));
      const add = h(`<div class="addr"></div>`);
      add.append(press(h(`<button class="addh">${ico(KI.plus)}Karte hier</button>`), () => this.edit(null, d)),
        press(h(`<button class="addn">${ico(KI.pen)}Name und Farbe</button>`), () => this.deckSheet(d)));
      fin.append(add); };
    if (open) { fill(); clip.style.height = 'auto'; head.querySelector('.chev').style.transform = 'rotate(90deg)'; }
    press(head, () => {
      const now = !this.openDecks.has(d); if (now) { this.openDecks.add(d); if (!fin.children.length) fill(); } else this.openDecks.delete(d);
      head.querySelector('.chev').style.transform = now ? 'rotate(90deg)' : '';
      clip.style.transition = `height ${Math.min(650, 380 + list.length * 6)}ms var(--ease)`;
      clip.style.height = clip.offsetHeight + 'px'; clip.offsetHeight; clip.style.height = (now ? fin.offsetHeight : 0) + 'px';
      if (now) { [...fin.children].slice(0, 12).forEach((c, i) => { c.classList.remove('in'); c.offsetWidth; c.classList.add('in'); c.style.animationDelay = i * 30 + 'ms'; });
        clip.addEventListener('transitionend', () => { if (this.openDecks.has(d)) clip.style.height = 'auto'; }, { once: true }); }
    });
    holdMenu(head, () => this.deckMenu(d, list));
    outer.append(head, clip); return outer;
  },
  /* Gedrückt halten auf einem Modul (wie bei Apple, 12.12.2026) */
  deckMenu(d, list) {
    const del = () => { const u = Content.deleteDeck(d); this.openDecks.delete(d); if (this.deck === d) this.deck = 'Alle';
      render(1, false); Undo.show(`„${d}“ gelöscht`, () => { u(); render(1, false); }); };
    return [
      ...(list.length ? [{ t: 'Stapel lernen', i: HM.learn, fn: () => { this.openDeck(d); render(1, false); } }] : []),
      { t: 'Karte hinzufügen', i: HM.add, fn: () => this.edit(null, d) },
      { t: 'Name, Kürzel und Farbe', i: HM.edit, fn: () => this.deckSheet(d) },
      { t: 'Stapel löschen', i: HM.trash, red: true, sep: true, fn: del },
    ];
  },
  /* Gedrückt halten auf einer Karte */
  cardMenu(c) {
    const k = kindOf(c.kind);
    return [
      { t: 'Bearbeiten', i: HM.edit, fn: () => this.edit(c) },
      { t: c.weak ? 'Nicht mehr unsicher' : 'Als unsicher merken', i: HM.flag, fn: () => { c.weak = !c.weak; Content.save(); this.refresh(); toast(c.weak ? 'Als unsicher gemerkt' : 'Nicht mehr unsicher'); } },
      { t: 'In anderen Stapel', i: HM.move, fn: () => this.moveSheet([c]) },
      ...(k !== 'wortlaut' ? [{ t: 'Als Wortlaut markieren', i: HM.wl, fn: () => this.setKind([c], 'wortlaut') }] : []),
      ...(k !== 'definition' ? [{ t: 'Als Definition markieren', i: HM.def, fn: () => this.setKind([c], 'definition') }] : []),
      ...(k !== 'normal' ? [{ t: 'Markierung entfernen', i: HM.unmark, fn: () => this.setKind([c], 'normal') }] : []),
      { t: 'Karte löschen', i: HM.trash, red: true, sep: true, fn: () => { const u = Content.deleteCard(c); this.refresh(); Undo.show('Karte gelöscht', () => { u(); this.refresh(); }); } },
    ];
  },
  /* Art ändern (Wortlaut, Definition oder normale Karte) mit „Rückgängig“ */
  setKind(list, k) {
    const old = list.map(c => [c, c.kind, c.ed]);
    list.forEach(c => { c.kind = k; if (c.id && !c.id.startsWith('own|')) c.ed = true; }); Content.save(); this.refresh();
    Undo.show(k === 'normal' ? 'Markierung entfernt' : k === 'wortlaut' ? 'Als Wortlaut markiert' : 'Als Definition markiert', () => {
      old.forEach(([c, kd, ed]) => { c.kind = kd; if (ed == null) delete c.ed; else c.ed = ed; }); Content.save(); this.refresh(); });
  },
  /* Zeile einer Karte: Punkt für den Stand (grün gewusst, gelb unsicher, grau noch nicht gelernt), antippen = ändern,
     gedrückt halten = Menü. In der Mehrfachauswahl statt des Punkts ein Häkchen. */
  cardRow(c, showDeck, line, q) {
    const sel = this.sel, st = kst(c);
    const r = h(`<div class="crow cr2${line ? ' line' : ''}${sel && sel.has(c) ? ' on' : ''}">${sel ? `<span class="kck">${ico(KI.check, '')}</span>` : `<i class="kst" style="background:${KST[st]}" title="${{ g: 'gewusst', u: 'unsicher', n: 'noch nicht gelernt' }[st]}"></i>`}
      <div class="tx">${showDeck ? `<div class="cdeck"><i style="background:${Content.deckColor(c.deck)}"></i>${esc(c.deck)}</div>` : ''}<b>${q ? this.mark(c.q, q) : red(c.q)}</b><span>${q ? this.mark(c.a, q, true) : esc(this.short(c.a))}</span></div></div>`);
    press(r, () => {
      if (!this.sel) return this.edit(c);
      if (this.sel.has(c)) this.sel.delete(c); else this.sel.add(c);
      r.classList.toggle('on', this.sel.has(c)); this.updSel();
    });
    holdMenu(r, () => this.cardMenu(c));
    return r;
  },
  /* „In anderen Stapel“: kleines Blatt mit den Stapeln; ein Tipp verschiebt, danach Kapsel mit „Rückgängig“ */
  moveSheet(list) {
    const one = list.length === 1, here = one ? list[0].deck : null; let newOpen = false, busy = false;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">In anderen Stapel</h2>`), h(`<div class="ksub">${one ? esc(plain(list[0].q)) : nK(list.length)}</div>`));
      const dl = h(`<div class="kdl"></div>`); col.append(dl);
      const go = (d, made, b) => {
        if (busy) return; if (d === here && !made) return Sheet.close();
        busy = true; dl.querySelectorAll('.kd').forEach(x => x.classList.toggle('on', x === b));
        const old = list.map(c => [c, c.deck, c.ed]);
        list.forEach(c => { c.deck = d; if (c.id && !c.id.startsWith('own|')) c.ed = true; });
        Content.save(); if (this.sel) this.sel.clear();
        setTimeout(() => { Sheet.close(); this.refresh();
          Undo.show(one ? `In „${d}“ verschoben` : `${nK(list.length)} in „${d}“ verschoben`, () => {
            old.forEach(([c, dk, ed]) => { c.deck = dk; if (ed == null) delete c.ed; else c.ed = ed; });
            if (made) { Store.set('decksOwn', Content.extra().filter(x => x !== made)); Content.setCol(made, null); }
            Content.save(); this.refresh(); }); }, 160);
      };
      const fill = () => {
        dl.innerHTML = '';
        Content.decks().forEach(d => { const n = Content.cards.filter(c => c.deck === d).length;
          const b = press(h(`<button class="kd${d === here ? ' on' : ''}">${this.badge(d, 32)}<span class="tx"><b>${esc(d)}</b><span>${nK(n)}${d === here ? ' · jetzt hier' : ''}</span></span>${ico(KI.check, 'i ok')}</button>`), () => go(d, null, b));
          dl.append(b); });
        dl.append(press(h(`<button class="kd"><span class="plus2">${ico(KI.plus)}</span><span class="tx"><b>Neuer Stapel</b><span>Name und Farbe</span></span></button>`),
          () => { newOpen = !newOpen; fill(); if (newOpen) setTimeout(() => { const f = dl.querySelector('.knew input'); if (f) f.focus(); }, 60); }));
        if (newOpen) dl.append(this.newDeckBox('', Content.freeCol(), (n, ci) => {
          const have = Content.decks().find(x => x.toLowerCase() === n.toLowerCase());
          if (!have) Content.addDeck(n, ci);
          go(have || n, have ? null : n, null); }));
      };
      fill();
    });
  },
  /* Neuer Stapel im Blatt: Name, Kästchen mit Kürzel und Farbe (DECK_ORDER), „Übernehmen“. live(col) = Farbe gleich zeigen */
  newDeckBox(name0, col0, take, live) {
    let colI = col0;
    const w = h(`<div class="knew"></div>`), name = field('Name des Stapels', name0); name.enterKeyHint = 'done';
    const prev = h(`<span class="mbadge" style="width:44px;height:44px"></span>`);
    const upd = () => { const t = Content.autoAbbr(name.value.trim() || '?'); prev.textContent = t; prev.style.fontSize = (t.length > 3 ? 10.5 : 12) + 'px'; prev.style.background = DECK_COLS[colI]; };
    const r = h(`<div class="row12"></div>`); r.append(prev, name);
    const dots = h(`<div class="fdots"></div>`);
    const fillDots = () => { dots.innerHTML = ''; DECK_ORDER.forEach(i => dots.append(press(h(`<button class="cdot${i === colI ? ' on' : ''}" style="background:${DECK_COLS[i]}" aria-label="Farbe ${i + 1}"></button>`), () => { colI = i; fillDots(); upd(); if (live) live(colI); }))); };
    const ok = () => { const n = name.value.trim().replace(/\s+/g, ' ');
      if (!n) return toast('Bitte einen Namen eintragen');
      if (['Alle', 'Unsicher', 'Wortgenau'].includes(n)) return toast('Dieser Name ist schon vergeben');
      name.blur(); take(n, colI); };
    name.addEventListener('input', upd);
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    fillDots(); upd();
    w.append(r, dots, btn('Übernehmen', 'ghost mt14', ok));
    return w;
  },
  /* Modul anlegen (d = null) oder umbenennen, Kürzel, Farbe, löschen */
  deckSheet(d) {
    let colI = d != null ? Content.colIdx(d) : Content.freeCol();
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">${d == null ? 'Neuer Stapel' : 'Stapel bearbeiten'}</h2>`));
      const name = field('z. B. Englisch oder Modul 6', d || ''); col.append(labeled('Name', name));
      const ab = field('automatisch', d ? (Store.get('deckAbbr', {})[d] || '') : ''); ab.maxLength = 4;
      const prev = h(`<span class="mbadge" style="width:46px;height:46px"></span>`);
      const upd = () => { const t = ab.value.trim() || Content.autoAbbr(name.value.trim() || '?'); prev.textContent = t; prev.style.fontSize = (t.length > 3 ? 10.5 : 12) + 'px'; prev.style.background = DECK_COLS[colI]; };
      const r = h(`<div class="row12"></div>`); r.append(prev, ab); col.append(labeled('Kürzel im Kästchen', r));
      name.addEventListener('input', upd); ab.addEventListener('input', upd);
      const dots = h(`<div class="fdots"></div>`);
      const fillDots = () => { dots.innerHTML = ''; DECK_ORDER.forEach(i => dots.append(press(h(`<button class="cdot${i === colI ? ' on' : ''}" style="background:${DECK_COLS[i]}"></button>`), () => { colI = i; fillDots(); upd(); }))); };
      fillDots(); upd(); col.append(labeled('Farbe', dots));
      col.append(btn(d == null ? 'Stapel anlegen' : 'Speichern', 'mt14', () => {
        const n = name.value.trim().replace(/\s+/g, ' ');
        if (!n) return toast('Bitte einen Namen eintragen');
        if (['Alle', 'Unsicher', 'Wortgenau'].includes(n)) return toast('Dieser Name ist schon vergeben');
        if (n !== d && Content.decks().some(x => x.toLowerCase() === n.toLowerCase())) return toast('Diesen Stapel gibt es schon');
        if (d == null) { Content.addDeck(n, colI); this.openDecks.add(n); toast('Stapel angelegt ✓'); }
        else { Content.renameDeck(d, n, colI); if (this.deck === d) this.deck = n; if (this.openDecks.delete(d)) this.openDecks.add(n); toast('Gespeichert ✓'); }
        Content.setAbbr(n, ab.value); Sheet.close(); render(1, false);
      }));
      if (d != null) {
        const n = Content.cards.filter(c => c.deck === d).length;
        col.append(btn('Stapel löschen', 'link', () => Frage.show(`„${d}“ löschen?`, n === 0 ? 'Der Stapel ist leer.' : `Auch die ${n} ${n === 1 ? 'Karte' : 'Karten'} darin werden gelöscht. Du kannst es danach kurz rückgängig machen.`, { t: 'Löschen', rot: true, f: () => {
          const u = Content.deleteDeck(d); this.openDecks.delete(d); if (this.deck === d) this.deck = 'Alle';
          Sheet.close(); render(1, false); Undo.show(`„${d}“ gelöscht`, () => { u(); render(1, false); }); } })));
      }
    });
  },
  /* Karte anlegen / ändern / löschen */
  /* pre = {q, a, src, done}: neue Karte aus einer markierten Stelle (anl-karte.js) oder einem Scan – Seite dahinter bleibt offen */
  edit(c, preDeck, pre) {
    const all = Content.decks(); let mod = (c && c.deck) || preDeck || (all.includes(this.deck) ? this.deck : all[0] || DECKS[0]);
    const decks = [...new Set(all.concat([c && c.deck, mod].filter(Boolean)))];
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">${c ? 'Karte bearbeiten' : 'Eigene Karte'}</h2>`));
      let le = null;
      /* Modul wählen – oder gleich hier ein neues anlegen (Wunsch 10.12.: nicht erst raus, Modul anlegen, Karte verschieben) */
      const mr = h(`<div class="chips"></div>`), nb = h(`<div class="newdeck" hidden></div>`), nf = field('Name des neuen Stapels'); nf.enterKeyHint = 'done';
      const dchip = (d) => press(h(`<button class="chip${d === mod ? ' on' : ''}"><span class="cdot2" style="background:${Content.deckColor(d)}"></span>${esc(d)}</button>`), () => { mod = d; nb.hidden = true; fill(); le && le.refresh(); });
      const fill = () => { mr.innerHTML = ''; decks.forEach(d => mr.append(dchip(d)));
        mr.append(chip('＋ Neuer Stapel', !nb.hidden, () => { nb.hidden = false; fill(); nf.focus(); })); };
      const make = () => {
        const n = nf.value.trim().replace(/\s+/g, ' ');
        if (!n) { toast('Bitte einen Namen eintragen'); return false; }
        if (['Alle', 'Unsicher', 'Wortgenau'].includes(n)) { toast('Dieser Name ist schon vergeben'); return false; }
        const have = decks.find(d => d.toLowerCase() === n.toLowerCase());
        if (!have) { Content.addDeck(n, Content.freeCol()); decks.push(n); toast(`Stapel „${n}“ angelegt ✓`); }
        mod = have || n; nf.value = ''; nb.hidden = true; fill(); le && le.refresh();
        requestAnimationFrame(() => { mr.scrollLeft = mr.scrollWidth; });
        return true;
      };
      nf.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); make(); } });
      nb.append(nf, btn('Anlegen', 'auto', make)); fill();
      const mw = h(`<div></div>`); mw.append(mr, nb);
      requestAnimationFrame(() => { const on = mr.querySelector('.chip.on'); if (on) mr.scrollLeft += on.getBoundingClientRect().left - mr.getBoundingClientRect().left - (mr.clientWidth - on.offsetWidth) / 2; });
      col.append(labeled('Stapel', mw));
      if (pre && pre.src) col.append(h(`<div class="lb">Fundstelle</div>`), h(`<div class="tags" style="margin:0 4px 14px"><span class="pill acc">${esc(pre.src)}</span></div>`));
      // Frage und Antwort zuerst, Art/Aussehen und Vorschau zum Aufklappen, „Speichern“ fest unten (15.12.2026)
      const E = this.editBody(col, c || pre, () => mod); le = E.le;
      const q = E.q, mn = E.mn;
      if (c) {
        col.append(btn('Karte löschen', 'link', () => Frage.show('Diese Karte löschen?', 'Du kannst es danach kurz rückgängig machen.', { t: 'Löschen', rot: true, f: () => {
          const u = Content.deleteCard(c); Sheet.close(); render(1, false); Undo.show('Karte gelöscht', () => { u(); render(1, false); }); } })));
      }
      Sheet.foot().append(btn(c ? 'Änderung speichern' : 'Speichern', '', () => {
        // Name im „Neues Modul“-Feld eingetippt, aber nicht „Anlegen“ gedrückt → jetzt anlegen (wie CardsPage.kt)
        if (!nb.hidden && nf.value.trim() && !make()) return;
        const qs = q.value.trim(), as = le.answer, nl = le.look, nmeta = nl ? le.meta : '', nm = mn.value.trim(), nk = E.kind;
        if (!qs || !as) return toast('Bitte Frage und Antwort eintragen');
        let t = c; if (!t) { t = { id: 'own|' + Date.now(), deck: mod, kind: 'normal', q: '', a: '' }; Content.cards.push(t); }
        if (c && c.id && !c.id.startsWith('own|') && (t.deck !== mod || kindOf(t.kind) !== nk || t.q !== qs || t.a !== as || (t.mn || '') !== nm || (t.look || '') !== nl || (t.lm || '') !== nmeta)) t.ed = true;
        Object.assign(t, { deck: mod, kind: nk, q: qs, a: as, mn: nm, look: nl, lm: nmeta }); if (!nl) { delete t.look; delete t.lm; }
        if (pre && pre.src) t.src = pre.src;
        Content.save(); Sheet.close();
        if (pre) { if (pre.done) pre.done(t); toast(`In „${t.deck}“ gespeichert ✓`); if (App.cur < 3) render(App.cur, false); return; }
        if (!c && !this.listView) { this.deck = t.deck; this.idx = Math.max(0, this.deckCards().indexOf(t)); toast('Karte gespeichert ✓'); }
        else if (!c) { this.openDecks.add(t.deck); toast('Karte gespeichert ✓'); } else toast('Änderung gespeichert ✓');
        if (App.cur === 1) render(1, !c); else go(1);
      }));
    });
  },
  /* Bausteine „Karte bearbeiten“ (auch im Blatt „In deine Karten“): Frage, Antwort, Art und Aussehen, Vorschau, Eselsbrücke.
     Liefert {q, le, mn, kind}; kind ändert sich mit den Schaltern „Wortlaut“ / „Definition“ (beide aus = normale Karte). */
  editBody(col, src, modOf) {
    const E = { kind: kindOf(src && src.kind) };
    const q = field('Frage', src ? src.q : '', true); q.rows = 2;
    const le = new LookEd(col, src, q, modOf, true);
    col.append(labeled('Frage', q)); le.addAnswer();
    const sum = () => `${KNAME[E.kind]} · ${Looks.NAMES[le.li]}`;
    const art = h(`<div></div>`);
    art.append(labeled('Art', this.kindChips(E.kind, (k) => { E.kind = k; r1.upd(); })), labeled('Aussehen der Antwort', le.lookSeg));
    const r1 = this.foldRow(sum, 'ändern', art, false);
    le.onLook = () => r1.upd();
    const pv = h(`<div></div>`); pv.append(h(`<div class="lb">Antippen zum Umdrehen</div>`), le.prev, le.adj);
    const r2 = this.foldRow(() => 'Vorschau', 'antippen', pv, true);
    col.append(h(`<div class="lb">Art und Aussehen</div>`), r1.el, r2.el);
    const mn = field('Eselsbrücke (freiwillig)', src ? src.mn || '' : '');
    const lm = labeled('Eselsbrücke', mn); lm.style.marginTop = '14px'; col.append(lm);
    return Object.assign(E, { q, le, mn });
  },
  /* An/aus-Schalter „Wortlaut“ und „Definition“: höchstens einer an, nochmal antippen = aus (normale Karte) */
  kindChips(k0, onK) {
    let k = k0; const w = h(`<div class="kkind"></div>`), bs = [];
    const paint = () => bs.forEach(([b, id]) => { b.classList.toggle('on', k === id); b.setAttribute('aria-pressed', String(k === id)); });
    [['wortlaut', 'Wortlaut'], ['definition', 'Definition']].forEach(([id, t]) => {
      const b = press(h(`<button class="chip kch">${ico(KI.check)}${t}</button>`), () => { k = k === id ? 'normal' : id; paint(); onK(k); });
      bs.push([b, id]); w.append(b); });
    paint(); w.append(h(`<div class="lhint">Beide aus = normale Karte.</div>`));
    return w;
  },
  /* Zeile zum Aufklappen (Art und Aussehen, Vorschau): gleitet weich auf, Pfeil dreht mit */
  foldRow(sumFn, hint, content, down) {
    const w = h(`<div class="kfw"></div>`), row = h(`<button class="krow2${down ? ' down' : ''}"><b></b><span>${esc(hint)}</span>${ico(down ? KI.chevD : ICON.CHEV, 'i chev')}</button>`);
    const fold = h(`<div class="kfold"></div>`); const inn = h(`<div class="kfin"></div>`); inn.append(content); fold.append(inn);
    let open = false;
    press(row, () => {
      open = !open; row.classList.toggle('open', open); row.setAttribute('aria-expanded', String(open));
      const from = fold.offsetHeight; fold.style.height = 'auto'; const to = open ? fold.offsetHeight : 0;
      fold.style.overflow = 'hidden'; fold.style.height = from + 'px'; fold.offsetHeight;
      fold.style.transition = `height ${open ? 460 : 320}ms ${open ? 'cubic-bezier(.2,.9,.25,1)' : 'cubic-bezier(.4,0,.2,1)'}`; fold.style.height = to + 'px';
      if (open) fold.addEventListener('transitionend', () => { if (open) { fold.style.height = 'auto'; fold.style.overflow = 'visible'; } }, { once: true });
    });
    w.append(row, fold);
    const upd = () => { row.firstChild.textContent = sumFn(); }; upd();
    return { el: w, upd };
  },
};
App.pages[1] = Cards;

/* ---------- Karten aus dem Chat: Blatt „In deine Karten“ vor dem Speichern (Vorschau karte-speichern.html, 15.12.2026) ----------
   Ziel-Stapel wählen (Vorschlag: gleicher Name, sonst zuletzt benutzt), Karten abwählen, vorher ändern (Bausteine aus
   „Karte bearbeiten“), doppelte erkennen, speichern mit „Rückgängig“. done(n, Stapel): n = gespeichert, 0 = rückgängig gemacht. */
const SaveAsk = {
  S: null,
  norm: (s) => plain(s).toLowerCase().replace(/\s+/g, ' ').replace(/[?.!:\s]+$/, '').trim(),
  dupOf(c) { const n = this.norm(c.q), hit = Content.cards.find(o => this.norm(o.q) === n); return hit ? { deck: hit.deck, same: this.norm(hit.a) === this.norm(c.a) } : null; },
  count: (d) => Content.cards.filter(c => c.deck === d).length,
  open(o, from, done) {
    const src = ((o && o.cards) || []).slice(0, 1000).map(x => {
      const look = ['list', 'lines', 'table', 'mind'].includes(x.look) ? x.look : '';
      return { q: String(x.q || '').trim().slice(0, 2000), a: String(x.a || '').trim().slice(0, 8000), kind: kindOf(x.kind), mn: String(x.mn || '').slice(0, 500), look, lm: look ? String(x.lm || '').slice(0, 4000) : '' };
    }).filter(x => x.q && x.a);
    if (!src.length) { done(0, ''); return; }
    const bad = ['Alle', 'Unsicher', 'Wortgenau'];
    let name = String((o && o.name) || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (bad.includes(name)) name = '';
    const decks = Content.decks(), same = name && decks.find(d => d.toLowerCase() === name.toLowerCase()), last = Store.get('lastDeck', '');
    let target, why = '';
    if (same) { target = { n: same, c: Content.colIdx(same), isNew: false }; why = 'gleicher Name'; }
    else if (last && decks.includes(last)) { target = { n: last, c: Content.colIdx(last), isNew: false }; why = 'zuletzt benutzt'; }
    else target = { n: name || 'Aus Chats', c: Content.freeCol(), isNew: !decks.includes(name || 'Aus Chats') };
    if (!target.isNew && !decks.includes(target.n)) target.isNew = true;
    const S = this.S = {
      single: src.length === 1, from: String(from || '').trim(), name: name || 'Aus Chats', done,
      cards: src.map(c => { const d = this.dupOf(c); return Object.assign(c, { dup: d, on: !d, edited: false }); }),
      target, why, sugN: target.n, open: false, newOpen: false, newCol: target.isNew ? target.c : Content.freeCol(), edit: null,
    };
    Sheet.open((inner) => { S.inner = inner; S.foot = Sheet.foot(); this.listPane(0); });
    Sheet.onClosed = () => { if (this.S === S) this.S = null; };
  },
  sub() { const S = this.S, fr = S.from ? ` von ${esc(S.from)}` : '';
    return S.single ? `${S.from ? `Von ${esc(S.from)} · ` : ''}aus „${esc(S.name)}“` : `${S.cards.length} Karten${fr} · „${esc(S.name)}“`; },
  /* Ansicht wechseln: gleitet von rechts (vor) oder links (zurück) herein, wie die Seiten der App */
  swapPane(build, dir) {
    const S = this.S, inner = S.inner;
    const go = () => { inner.innerHTML = ''; const p = h(`<div class="ks-pane"></div>`); inner.append(p); build(p); inner.scrollTop = S.keepTop || 0; S.keepTop = 0;
      if (dir && !reduce) p.animate([{ opacity: 0, transform: `translateX(${dir * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' }); };
    if (!dir || !inner.firstChild || reduce) return go();
    inner.firstChild.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 24}px)` }], { duration: 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = () => { if (this.S === S) go(); };
  },
  listPane(dir, keep) {
    const S = this.S; if (keep) S.keepTop = S.inner.scrollTop;
    this.swapPane((p) => {
      p.append(h(`<h2 class="shh">In deine Karten</h2>`), h(`<div class="ks-sub">${this.sub()}</div>`));
      if (S.single) this.singleBody(p); else this.multiBody(p);
      if (!keep) stagger(p);
      this.foot();   // Fuß erst mit der neuen Ansicht zeigen, sonst springt das Blatt vorher
    }, keep ? 0 : dir);
  },
  /* Ziel-Stapel: eine Zeile, antippen klappt die eigenen Stapel auf */
  targetBox() {
    const S = this.S, box = h(`<div class="lbd"><div class="lb">Stapel</div></div>`);
    const row = press(h(`<button class="ks-tgt glass${S.open ? ' open' : ''}" aria-expanded="${S.open}"></button>`), () => toggle());
    const fill = () => {
      const t = S.target, why = t.isNew ? 'neu' : (t.n === S.sugN ? S.why : '');
      const dp = S.inner.querySelector('.ks-one .dpill'); if (dp) dp.innerHTML = `<i style="background:${DECK_COLS[t.c]}"></i>${esc(t.n)}`;
      row.innerHTML = `${Cards.badgeC(t.n, DECK_COLS[t.c])}<span class="tx"><b>${esc(t.n)}</b><span>${t.isNew ? 'wird angelegt' : nK(this.count(t.n))}</span></span>${why ? `<span class="why">${why}</span>` : ''}${ico(ICON.CHEV, 'i chev')}`;
    };
    const fold = h(`<div class="ks-fold"><div class="kdl"></div></div>`), dl = fold.firstChild;
    const list = () => {
      dl.innerHTML = '';
      Content.decks().forEach(d => dl.append(press(h(`<button class="kd${!S.target.isNew && S.target.n === d ? ' on' : ''}">${Cards.badge(d, 32)}<span class="tx"><b>${esc(d)}</b><span>${nK(this.count(d))}${d === S.sugN && S.why ? ' · ' + S.why : ''}</span></span>${ico(KI.check, 'i ok')}</button>`),
        () => { S.target = { n: d, c: Content.colIdx(d), isNew: false }; S.newOpen = false; fill(); list(); setTimeout(() => toggle(false), 160); this.foot(); })));
      const isN = S.target.isNew;
      dl.append(press(h(`<button class="kd${isN ? ' on' : ''}">${isN ? Cards.badgeC(S.target.n, DECK_COLS[S.target.c], 32) : `<span class="plus2">${ico(KI.plus)}</span>`}<span class="tx"><b>${isN ? esc(S.target.n) : 'Neuer Stapel'}</b><span>${isN ? 'neu · Name und Farbe ändern' : 'Name und Farbe'}</span></span>${ico(KI.check, 'i ok')}</button>`),
        () => { S.newOpen = !S.newOpen; list(); if (S.newOpen) setTimeout(() => { const f = dl.querySelector('.knew input'); if (f) f.focus(); }, 60); }));
      if (S.newOpen) dl.append(Cards.newDeckBox(S.target.isNew ? S.target.n : S.name, S.newCol, (n, ci) => {
        S.newCol = ci; const have = Content.decks().find(d => d.toLowerCase() === n.toLowerCase());
        S.target = have ? { n: have, c: Content.colIdx(have), isNew: false } : { n, c: ci, isNew: true };
        S.newOpen = false; fill(); this.foot(); toggle(false); setTimeout(() => { if (this.S === S) list(); }, 330);
      }, (ci) => { S.newCol = ci; if (S.target.isNew) { S.target.c = ci; fill(); } }));
    };
    function toggle(on = !S.open) {
      S.open = on; row.classList.toggle('open', on); row.setAttribute('aria-expanded', on);
      const from = fold.offsetHeight; fold.style.height = 'auto'; const to = on ? fold.offsetHeight : 0;
      fold.style.overflow = 'hidden'; fold.style.height = from + 'px'; fold.offsetHeight;
      fold.style.transition = `height ${on ? 460 : 320}ms ${on ? 'cubic-bezier(.2,.9,.25,1)' : 'cubic-bezier(.4,0,.2,1)'}`; fold.style.height = to + 'px';
      if (on) { [...dl.children].forEach((c, i) => rise(c, i));
        fold.addEventListener('transitionend', () => { if (S.open) { fold.style.height = 'auto'; fold.style.overflow = 'visible'; } }, { once: true }); }
    }
    fill(); list(); if (S.open) { fold.style.height = 'auto'; fold.style.overflow = 'visible'; }
    box.append(row, fold);
    return box;
  },
  multiBody(p) {
    const S = this.S; p.append(this.targetBox());
    const on = S.cards.filter(c => c.on).length;
    const lh = h(`<div class="ks-lh"><div class="lb">Karten · ${on} von ${S.cards.length} ausgewählt</div></div>`);
    // „Alle“ nimmt die neuen Karten; nur wenn alle schon da sind, alle zusammen
    const any = on > 0, fresh = S.cards.some(c => !c.dup);
    lh.append(press(h(`<button>${any ? 'Keine' : 'Alle'}</button>`), () => { S.cards.forEach(c => { c.on = any ? false : (!c.dup || !fresh); }); this.listPane(0, true); }));
    p.append(lh);
    const L = h(`<div class="glass ks-list"></div>`);
    S.cards.forEach((c, i) => L.append(this.cardRow(c, i)));
    p.append(L, h(`<div class="lhint" style="margin-top:10px">Karte antippen = vor dem Speichern ändern.</div>`));
  },
  cardRow(c, i) {
    const r = h(`<div class="ks-c${c.on ? ' on' : ''}"></div>`);
    const ck = press(h(`<button class="ks-ck" role="checkbox" aria-checked="${c.on}" aria-label="Auswählen">${ico(KI.check, '')}</button>`), () => { c.on = !c.on; this.listPane(0, true); });
    const tg = [`<span class="pill">${KNAME[c.kind]}</span>`];
    if (c.look) tg.push(`<span class="pill">${Looks.NAMES[Looks.idx(c.look)]}</span>`);
    if (c.edited) tg.push(`<span class="pill acc">geändert</span>`);
    const body = press(h(`<div class="body" role="button"><b>${red(c.q)}</b><span>${esc(Cards.short(c.a))}</span><div class="tg">${tg.join('')}</div></div>`), () => this.editPane(i));
    const go = press(h(`<button class="go" aria-label="Ändern">${ico(ICON.CHEV)}</button>`), () => this.editPane(i));
    const mid = h(`<div style="flex:1;min-width:0"></div>`); mid.append(body);
    if (c.dup) {
      mid.append(h(`<div class="ks-dup">${ico(KI.warn)}<span>${c.dup.same ? 'Schon da' : 'Gleiche Frage schon da'} in „${esc(c.dup.deck)}“${c.dup.same ? '' : ' · Antwort weicht ab'}</span></div>`));
      const sg = Seg(['Überspringen', 'Trotzdem'], c.on ? 1 : 0, (k) => { c.on = k === 1; this.listPane(0, true); }); sg.classList.add('mini'); mid.append(sg);
    }
    r.append(ck, mid, go);
    return r;
  },
  singleBody(p) {
    const S = this.S, c = S.cards[0];
    const card = h(`<div class="glass ks-one"><div class="tags"><span class="dpill"><i style="background:${DECK_COLS[S.target.c]}"></i>${esc(S.target.n)}</span><span class="pill acc">${KNAME[c.kind]}</span>${c.edited ? '<span class="pill acc">geändert</span>' : ''}</div>
      <div class="lfq">${red(c.q)}</div><div class="line"></div></div>`);
    card.append(lookView(LookModel.of(c.look || 'free', c.a, c.q, c.lm || ''), red));
    p.append(card, press(h(`<button class="ks-chg">${ico(KI.pen)}Vorher ändern</button>`), () => this.editPane(0)), this.targetBox());
    if (c.dup) p.append(h(`<div class="ks-note">${ico(KI.warn)}<div>${c.dup.same ? 'Diese Karte hast du schon' : 'Diese Frage hast du schon'} in „${esc(c.dup.deck)}“.<small>${c.dup.same ? 'Frage und Antwort sind gleich.' : 'Die Antwort ist anders formuliert.'}</small></div></div>`));
  },
  /* Unten fest: Speichern-Knopf mit Anzahl, darunter das Ziel */
  foot() {
    const S = this.S, f = S && S.foot; if (!f) return; f.innerHTML = '';
    f.hidden = S.edit != null; if (f.hidden) return;
    const n = S.cards.filter(c => c.on).length, t = S.target;
    if (S.single && S.cards[0].dup) {
      const two = h(`<div class="two"></div>`);
      two.append(btn('Schließen', 'ghost', () => Sheet.close()), btn('Trotzdem speichern', '', () => { S.cards[0].on = true; this.save(); }));
      f.append(two);
    } else {
      const label = n === 0 ? (S.cards.every(c => c.dup) ? 'Alle Karten schon da' : 'Keine Karte ausgewählt') : S.single ? 'Karte speichern' : n === 1 ? '1 Karte speichern' : `${n} Karten speichern`;
      f.append(btn(label, n ? '' : 'off', () => this.save()));
    }
    f.append(h(`<div class="where">in „${esc(t.n)}“${t.isNew ? ' · neuer Stapel' : ''}</div>`));
  },
  save() {
    const S = this.S; if (!S || S.saving) return; const t = S.target, list = S.cards.filter(c => c.on); if (!list.length) return;
    S.saving = true;
    let made = null;
    if (t.isNew) { const have = Content.decks().find(d => d.toLowerCase() === t.n.toLowerCase()); if (have) t.n = have; else { Content.addDeck(t.n, t.c); made = t.n; } }
    const now = Date.now(), adds = list.map((c, i) => { const o = { id: 'own|' + now + '|' + i, deck: t.n, kind: c.kind, q: c.q, a: c.a, mn: c.mn || '', ed: true };
      if (c.look) { o.look = c.look; o.lm = c.lm || ''; } return o; });
    Content.cards.push(...adds); Content.save();
    const lastBefore = Store.get('lastDeck', ''); Store.set('lastDeck', t.n);
    const done = S.done; Sheet.close(); done(adds.length, t.n);
    if (App.cur === 1) render(1, false);
    const ids = new Set(adds.map(c => c.id));
    setTimeout(() => Undo.show(adds.length === 1 ? `Karte in „${t.n}“ gespeichert` : `${adds.length} Karten in „${t.n}“ gespeichert`, () => {
      Content.cards = Content.cards.filter(c => !ids.has(c.id)); Content.save();
      if (made) { Store.set('decksOwn', Content.extra().filter(x => x !== made)); Content.setCol(made, null); }
      Store.set('lastDeck', lastBefore); done(0, t.n); if (App.cur === 1) render(1, false); }), 180);
  },
  /* Karte vorher ändern: gleiche Bausteine wie „Karte bearbeiten“ */
  editPane(i) {
    const S = this.S; S.edit = i; S.backTop = S.inner.scrollTop; const c = S.cards[i];
    this.swapPane((p) => {
      this.foot();
      const head = h(`<div class="ks-eh"></div>`);
      head.append(press(h(`<button class="chip">${ico(KI.chevL)}Zurück</button>`), () => this.back(true)));
      if (!S.single) head.append(h(`<span>Karte ${i + 1} von ${S.cards.length}</span>`));
      p.append(head, h(`<h2 class="shh">Vorher ändern</h2>`));
      S.E = Cards.editBody(p, c, () => S.target.n);
      p.append(btn('Fertig', 'mt14', () => this.back(true)));
      setTimeout(() => { if (S.E) S.E.q.focus({ preventScroll: true }); }, 450);
    }, 1);
  },
  back(apply) {
    const S = this.S, i = S.edit, c = S.cards[i], E = S.E;
    if (apply && E) {
      const qs = E.q.value.trim(), as = E.le.answer, nk = E.kind, nl = E.le.look, nm = E.mn.value.trim();
      if (!qs || !as) return toast('Bitte Frage und Antwort eintragen');
      const changed = qs !== c.q || as !== c.a || nk !== c.kind || (c.look || '') !== nl || (c.mn || '') !== nm || (nl && (c.lm || '') !== E.le.meta);
      if (changed) { Object.assign(c, { q: qs, a: as, kind: nk, look: nl, lm: nl ? E.le.meta : '', mn: nm }); c.edited = true;
        const d = this.dupOf(c), was = !!c.dup; c.dup = d; if (!d) c.on = true; else if (!was) c.on = false; }
    }
    S.edit = null; S.E = null; S.keepTop = S.backTop;
    this.listPane(-1);
  },
};
/* vom Chat (bridge.js saveAsk) */
window.cardsAsk = (o, from, done) => SaveAsk.open(o, from, done);
/* Esc: im Ändern zurück, sonst schließt Sheet0/WebSheet wie gewohnt */
addEventListener('keydown', (e) => { if (e.key === 'Escape' && SaveAsk.S && SaveAsk.S.edit != null && !Frage.el) { e.preventDefault(); e.stopImmediatePropagation(); SaveAsk.back(true); } }, true);
/* Neue Karte aus den Anlagen (bridge.js newCard) */
window.cardFrom = (pre, done) => Cards.edit(null, null, { q: String(pre.q || ''), a: String(pre.a || ''), src: String(pre.src || ''), done });
