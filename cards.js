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
};
const Cards = {
  deck: 'Alle', idx: 0, again: [], againDeck: '', fromAgain: false, listView: false, query: '', flipped: false, cur: null, openDecks: new Set(),
  openDeck(d) { this.deck = d; this.idx = 0; this.listView = false; },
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
    col.append(Seg(['Lernen', 'Verwalten'], this.listView ? 1 : 0, (i) => { this.listView = i === 1; render(1, false); }));
    if (this.listView) this.buildList(col); else this.buildLearn(col);
    stagger(col);
  },
  fillChips() {
    const r = this.chips; if (!r) return; r.innerHTML = '';
    const nw = Content.cards.filter(c => c.weak).length;
    ['Alle', 'Unsicher', 'Wortgenau', ...Content.decks()].forEach(d => {
      const lbl = d === 'Unsicher' ? `● Unsicher (${nw})` : d === 'Wortgenau' ? '✎ Wortlaut & Definitionen' : d;
      r.append(chip(lbl, d === this.deck, () => { this.deck = d; this.idx = 0; render(1, false); }));
    });
  },
  // ---------- Lernen ----------
  buildLearn(col) {
    const chips = h(`<div class="chips"></div>`); this.chips = chips; this.fillChips(); col.append(chips);
    requestAnimationFrame(() => { const on = chips.querySelector('.chip.on'); if (on && on.offsetLeft > chips.clientWidth * .6) chips.scrollLeft = on.offsetLeft - chips.clientWidth / 3; });
    this.cnt = h(`<div class="cnt"></div>`); col.append(this.cnt);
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
      this.cur = null; this.cnt.textContent = '0 / 0';
      st.append(h(this.deck === 'Unsicher'
        ? `<div class="glass emptyc"><div style="font-size:44px;color:var(--green)">✓</div><h2>Nichts mehr unsicher!</h2><p>Alles, was du als „Unsicher“ oder „Nochmal“ bewertest, landet hier.</p></div>`
        : `<div class="glass emptyc"><h2>${esc(this.deck)}</h2><p>Hier sind noch keine Karten. Lege oben mit + selbst eine an.</p></div>`));
      return;
    }
    if (this.againDeck !== this.deck) { this.again = []; this.againDeck = this.deck; }
    this.again = this.again.filter(e => list.includes(e.c));
    const due = this.again.find(e => e.n <= 0) || (this.idx >= list.length ? this.again[0] : null);
    if (!due && (this.idx >= list.length || this.idx < 0)) this.idx = 0;
    const c = due ? due.c : list[this.idx]; this.cur = c; this.fromAgain = !!due;
    this.cnt.textContent = due ? `Nochmal  ·  noch ${this.again.length} zum Wiederholen`
      : `Karte ${this.idx + 1} / ${list.length}` + (c.weak ? '  ·  unsicher' : '') + (this.again.length ? `  ·  ${this.again.length} nochmal` : '');
    const minH = Math.max(220, Math.min(320, innerHeight - 420));
    const v = h(`<div class="kcard glass" style="min-height:${minH}px"></div>`); this.cardV = v;
    this.face(v, c, false); st.append(v);
    this.swipe(v, c);
    if (arrive && !reduce) v.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1)' });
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
    if (this.fromAgain) this.again = this.again.filter(e => e.c !== c);
    else if (!(this.deck === 'Unsicher' && d === 'r')) this.idx++;
    this.again.forEach(e => e.n--);
    if (d === 'l') { this.again.push({ c, n: 3 }); toast('Kommt gleich nochmal'); }
    else if (d !== 'r' && !c.toldWeak) { c.toldWeak = true; toast('In „Unsicher“ gemerkt'); }
    this.fillChips();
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
    col.append(h(`<div class="cnt">Stapel und Karten ändern, löschen, neu anlegen.</div>`));
    const f = field('Karten in allen Stapeln suchen …', this.query); f.classList.add('mb12'); col.append(f);
    this.listBox = h(`<div></div>`); col.append(this.listBox);
    col.append(btn('＋  Neuer Stapel', 'ghost mt14', () => this.deckSheet(null)));
    this.fillList(); f.addEventListener('input', () => { this.query = f.value; this.fillList(); });
  },
  fillList() {
    const box = this.listBox; box.innerHTML = '';
    const fold = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), q = fold(this.query.trim());
    const wrap = h(`<div class="glass lwrap"></div>`);
    if (q) { const hits = Content.cards.filter(c => fold(plain(c.q + ' ' + c.a)).includes(q));
      if (!hits.length) return box.append(h(`<div class="glass emptyl">Keine Karte gefunden.</div>`));
      hits.slice(0, 150).forEach((c, i) => wrap.append(this.cardRow(c, true, i > 0))); return box.append(wrap); }
    const decks = Content.decks(); if (!decks.length) return box.append(h(`<div class="glass emptyl">Noch keine Stapel. Leg unten einen an.</div>`));
    decks.forEach(d => wrap.append(this.deckRow(d))); box.append(wrap);
  },
  badge: (d, size = 38) => { const t = Content.abbr(d); return `<span class="mbadge" style="width:${size}px;height:${size}px;background:${Content.deckColor(d)};font-size:${t.length > 3 ? 10.5 : 12}px">${esc(t)}</span>`; },
  deckRow(d) {
    const list = Content.cards.filter(c => c.deck === d), open = this.openDecks.has(d);
    const outer = h(`<div></div>`);
    const head = h(`<div class="drow">${this.badge(d)}<div class="tx"><b>${esc(d)}</b><span>${list.length ? `${list.length} ${list.length === 1 ? 'Karte' : 'Karten'} · ${Content.pct(list)} % gewusst` : 'noch keine Karten'}</span></div>${ico(ICON.CHEV, 'i chev')}</div>`);
    const more = press(h(`<button class="sic" aria-label="Stapel bearbeiten">${ico('M6 12h.01M12 12h.01M18 12h.01')}</button>`), () => this.deckSheet(d));
    more.addEventListener('pointerdown', (e) => e.stopPropagation()); head.append(more);
    const clip = h(`<div class="fold"><div class="fin"></div></div>`), fin = clip.firstChild;
    const fill = () => { fin.innerHTML = ''; list.forEach((c, i) => fin.append(this.cardRow(c, false, i > 0)));
      fin.append(press(h(`<div class="addh">${ico('M12 5v14M5 12h14')}Karte hier</div>`), () => this.edit(null, d))); };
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
    return [
      { t: 'Bearbeiten', i: HM.edit, fn: () => this.edit(c) },
      { t: c.weak ? 'Nicht mehr unsicher' : 'Als unsicher merken', i: HM.flag, fn: () => { c.weak = !c.weak; Content.save(); this.fillList(); toast(c.weak ? 'Als unsicher gemerkt' : 'Nicht mehr unsicher'); } },
      { t: 'In anderen Stapel', i: HM.move, fn: () => this.edit(c) },
      { t: 'Karte löschen', i: HM.trash, red: true, sep: true, fn: () => { const u = Content.deleteCard(c); this.fillList(); Undo.show('Karte gelöscht', () => { u(); this.fillList(); }); } },
    ];
  },
  cardRow(c, showDeck, line) {
    const r = h(`<div class="crow${line ? ' line' : ''}"><div class="tx">${showDeck ? `<div class="cdeck"><i style="background:${Content.deckColor(c.deck)}"></i>${esc(c.deck)}</div>` : ''}
      <b>${red(c.q)}</b><span>${esc(plain(c.a))}</span></div></div>`);
    r.append(press(h(`<button class="sic" aria-label="Ändern">${ico('M15.5 4.5l4 4L9 19H5v-4zM13.5 6.5l4 4')}</button>`), () => this.edit(c)),
      press(h(`<button class="sic" aria-label="Löschen">${ico('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13')}</button>`), () => {
        const u = Content.deleteCard(c); this.fillList(); Undo.show('Karte gelöscht', () => { u(); this.fillList(); }); }));
    holdMenu(r, () => this.cardMenu(c));
    return r;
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
    const kinds = ['normal', 'wortlaut', 'definition']; let kind = Math.max(0, kinds.indexOf(c ? c.kind : 'normal'));
    const all = Content.decks(); let mod = (c && c.deck) || preDeck || (all.includes(this.deck) ? this.deck : all[0] || DECKS[0]);
    const decks = [...new Set(all.concat([c && c.deck, mod].filter(Boolean)))];
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">${c ? 'Karte bearbeiten' : 'Eigene Karte'}</h2>`));
      let le = null;
      /* Modul wählen – oder gleich hier ein neues anlegen (Wunsch 10.12.: nicht erst raus, Modul anlegen, Karte verschieben) */
      const mr = h(`<div class="chips"></div>`), nb = h(`<div class="newdeck" hidden></div>`), nf = field('Name des neuen Stapels'); nf.enterKeyHint = 'done';
      const fill = () => { mr.innerHTML = ''; decks.forEach(d => mr.append(chip(d, d === mod, () => { mod = d; nb.hidden = true; fill(); le && le.refresh(); })));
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
      col.append(labeled('Stapel', mw), labeled('Art', Seg(['Normal', 'Wortlaut', 'Definition'], kind, (i) => { kind = i; })));
      if (pre && pre.src) col.append(h(`<div class="lb">Fundstelle</div>`), h(`<div class="tags" style="margin:0 4px 14px"><span class="pill acc">${esc(pre.src)}</span></div>`));
      const q = field('Frage', c ? c.q : pre ? pre.q : '', true); q.rows = 2;
      const mn = field('Eselsbrücke (freiwillig)', c ? c.mn || '' : '');
      // Aussehen der Antwort mit Vorschau-Karte (looks.js, Vorschau karten-layout.html)
      le = new LookEd(col, c || pre, q, () => mod);
      col.append(labeled('Frage', q)); le.addAnswer(); col.append(labeled('Eselsbrücke', mn));
      col.append(btn(c ? 'Änderung speichern' : 'Speichern', 'mt14', () => {
        // Name im „Neues Modul“-Feld eingetippt, aber nicht „Anlegen“ gedrückt → jetzt anlegen (wie CardsPage.kt)
        if (!nb.hidden && nf.value.trim() && !make()) return;
        const qs = q.value.trim(), as = le.answer, nl = le.look, nmeta = nl ? le.meta : '', nm = mn.value.trim();
        if (!qs || !as) return toast('Bitte Frage und Antwort eintragen');
        let t = c; if (!t) { t = { id: 'own|' + Date.now(), deck: mod, kind: 'normal', q: '', a: '' }; Content.cards.push(t); }
        if (c && c.id && !c.id.startsWith('own|') && (t.deck !== mod || t.kind !== kinds[kind] || t.q !== qs || t.a !== as || (t.mn || '') !== nm || (t.look || '') !== nl || (t.lm || '') !== nmeta)) t.ed = true;
        Object.assign(t, { deck: mod, kind: kinds[kind], q: qs, a: as, mn: nm, look: nl, lm: nmeta }); if (!nl) { delete t.look; delete t.lm; }
        if (pre && pre.src) t.src = pre.src;
        Content.save(); Sheet.close();
        if (pre) { if (pre.done) pre.done(t); toast(`In „${t.deck}“ gespeichert ✓`); if (App.cur < 3) render(App.cur, false); return; }
        if (!c && !this.listView) { this.deck = t.deck; this.idx = Math.max(0, this.deckCards().indexOf(t)); toast('Karte gespeichert ✓'); }
        else if (!c) { this.openDecks.add(t.deck); toast('Karte gespeichert ✓'); } else toast('Änderung gespeichert ✓');
        if (App.cur === 1) render(1, !c); else go(1);
      }));
      if (c) {
        col.append(btn('Karte löschen', 'link', () => Frage.show('Diese Karte löschen?', 'Du kannst es danach kurz rückgängig machen.', { t: 'Löschen', rot: true, f: () => {
          const u = Content.deleteCard(c); Sheet.close(); render(1, false); Undo.show('Karte gelöscht', () => { u(); render(1, false); }); } })));
      }
    });
  },
};
App.pages[1] = Cards;
/* Neue Karte aus den Anlagen (bridge.js newCard) */
window.cardFrom = (pre, done) => Cards.edit(null, null, { q: String(pre.q || ''), a: String(pre.a || ''), src: String(pre.src || ''), done });
