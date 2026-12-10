/* Üben: gemischte Fragen aus gewählten Modulen und Bereichen; LEK-Ergebnisse (für den Kalender) (ExamPage.kt, Run.kt, Pool.kt) */
'use strict';

/* ---------- Daten, die Üben braucht (Data.kt) ---------- */
extend(Data, {
  fmt: (s) => { const d = dOf(s); return `${WD[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; },
  inDays: (n) => n < 0 ? 'vorbei' : n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`,
  lekDone(e) { return this.isOver(e); },
  nextLek() { return this.leks().find(e => !this.lekDone(e)) || null; },
  finalOf(sub) { return this.all().find(e => e.type === 'ex' && e.sub === sub) || null; },
  saveCal() { Store.set('cal', this.cal); },
  get cdOn() { return Store.get('cd', true); }, set cdOn(v) { Store.set('cd', v); },   // gleicher Schlüssel wie Android („cd“) – Speicherstand passt in beide Richtungen
  get points() { return Store.get('pts', 0); }, set points(v) { Store.set('pts', v); },
  get probes() { return Store.get('probes', []).map(o => [o.d, o.p]); }, set probes(v) { Store.set('probes', v.map(([d, p]) => ({ d, p }))); },
});
const resText = (r) => (r.ok ? 'Bestanden' : 'Nicht bestanden') + (r.pts ? ` · ${r.pts}` + (r.max ? ` von ${r.max}` : '') + ' Punkte' : '') + (r.note ? ` · ${r.note}` : '');
/* Countdown-Etikett (CalendarPage.badge): gelb, wenn es bald ist */
const cdBadge = (d, soon = 3) => `<span class="cdb${d <= soon ? ' soon' : ''}">${Data.left(d)}</span>`;
/* Termin-Blatt kommt aus dem Kalender (kalender.js) */
const openEntry = (ev, date, pre) => window.EntrySheet ? EntrySheet.open(ev, date, pre) : toast('Kalender wird geladen …');

/* ---------- Arbeitsmittel-Fragen (AmPage.allQuestions) ---------- */
const AmData = {
  // nach dem Laden die offene Seite nachzeichnen (sonst „0 Fragen“ / fehlende Suchtreffer)
  list: [], ready: fetch('data/am.json').then(r => r.json()).then(l => { AmData.list = l; setTimeout(() => { AmData.redraw(); }, 0); }).catch(() => {}),
  redraw() { try {
    if (typeof SEARCH !== 'undefined' && App.cur === SEARCH) SearchPage.fill(false);   // nur die Treffer neu (Tastatur bleibt offen)
    else if (App.cur === 2 && !Exam.run && Exam.pb && Exam.pb.isConnected) Exam.fill();   // nur die Auswahl, Seite bleibt stehen
  } catch (e) { } },
  fs: (f) => f ? `${f.r} · ${f.s}` + (f.p > 0 ? ` · S. ${f.p}` : '') : '',
  toQ(m, f) { const idx = shuffle(f.a.map((_, i) => i)); return { q: f.q, o: idx.map(i => f.a[i]), r: idx.indexOf(f.r || 0), e: f.f ? 'Fundstelle: ' + this.fs(f.f) : '', ref: m.n, grp: 'Arbeitsmittel' }; },
  allQuestions() { return this.list.flatMap(m => (m.fragen || []).map(f => this.toQ(m, f))); },
};

/* ---------- Echte Fragen aus den Lerninhalten (Pool.kt) ---------- */
const Pool = {
  MAX_MC: 240,
  deckOf: (n) => n <= 2 ? 'Modul 1 & 2' : 'Modul ' + n,
  inMods(c, mods) { return mods.some(m => c.deck === this.deckOf(m) || c.deck === 'Modul ' + m); },
  cardsFor(mods) { return Content.cards.filter(c => this.inMods(c, mods)); },
  modsWithCards(mods) { return mods.filter(m => this.cardsFor([m]).length); },
  fromCard(c, all = Content.cards) {
    const q = plain(c.q).trim(), ans = plain(c.a).trim(); if (!q || !ans) return null;
    const grp = c.deck, K = Content.KIND[c.kind];
    if (K) return { q: `${K[0]} – schreib Wort für Wort: ${q}`, wl: c.look ? speak(c) : ans, ex: c.ex, mn: c.mn, ref: c.ref, grp };
    if (ans.length > this.MAX_MC) return null;
    // Ablenker: Antworten anderer Karten, möglichst aus demselben Stapel und ähnlich lang
    const cands = (src) => [...new Set(src.filter(x => x !== c && x.kind === 'normal').map(x => plain(x.a).trim()).filter(s => s && s !== ans && s.length <= this.MAX_MC))];
    let others = cands(all.filter(x => x.deck === c.deck));
    if (others.length < 3) others = [...new Set(others.concat(cands(all)))];
    if (others.length < 3) return null;
    const pick = shuffle(others.sort((a, b) => Math.abs(a.length - ans.length) - Math.abs(b.length - ans.length)).slice(0, 7)).slice(0, 3);
    const opts = shuffle(pick.concat(ans));
    return { q, o: opts, r: opts.indexOf(ans), e: `Richtig: „${ans}“ (Lernkartei, ${c.deck})`, ex: c.ex, mn: c.mn, ref: c.ref, grp };
  },
  forMods(mods, n) { return shuffle(this.cardsFor(mods)).map(c => this.fromCard(c)).filter(Boolean).slice(0, n); },
  exam(am, nMc = 24, nText = 4) {
    const all = Content.cards;
    const mc = shuffle(shuffle(all.filter(c => c.kind === 'normal')).map(c => this.fromCard(c)).filter(Boolean).slice(0, Math.floor(nMc * 2 / 3)).concat(shuffle(am)).slice(0, nMc));
    const text = shuffle(all.filter(c => c.kind === 'definition')).map(c => this.fromCard(c)).filter(Boolean).slice(0, nText);
    return mc.concat(text);
  },
};

/* ---------- Fragen-Ablauf (Run.kt): ankreuzen, eintippen, Lückentext, Schritte ordnen ----------
   Punkte: +10 pro richtige Antwort, ab 3 in Folge +5 Serienbonus, Wortlaut/Reihenfolge +20. */
class Runner {
  constructor(set, title, onExit) { Object.assign(this, { set, title, onExit, qi: 0, pts: 0, ok: 0, streak: 0, finished: false, endNote: '', limitSec: 0, onDone: null, byGrp: {}, t0: 0 }); }
  exit() { clearInterval(this.timer); Nudge.open = false; Help.ctx = null; this.onExit(); }
  build(col) { const b = h(`<div class="runbox"></div>`); this.box = b; col.append(b); this.render(); }
  page() { return this.box && this.box.closest('.page'); }
  render() {
    const b = this.box; if (!b) return; b.innerHTML = ''; Nudge.open = false;
    const N = this.set.length, q = this.set[this.qi];
    if (!q) return this.summary(b);
    const items = [];
    const top = h(`<div class="rtop"><span class="rt">${esc(this.title)} · ${this.qi + 1}/${N}</span></div>`);
    top.prepend(chip('✕', false, () => this.exit()));
    if (this.limitSec > 0) {
      if (!this.t0) this.t0 = Date.now();
      this.clock = h(`<span class="rclock tnum"></span>`); top.append(this.clock); clearInterval(this.timer);
      const tick = () => { if (this.finished) return clearInterval(this.timer); const left = this.limitSec - Math.floor((Date.now() - this.t0) / 1000);
        if (left <= 0) { clearInterval(this.timer); toast('Zeit ist um'); this.qi = N; return this.render(); }
        this.clock.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`; this.clock.classList.toggle('low', left <= 60); };
      tick(); this.timer = setInterval(tick, 1000);
    }
    this.ptsL = h(`<span class="rpts">${this.pts} P</span>`); top.append(this.ptsL);
    b.append(top); items.push(top);
    this.bar = Progress(this.qi / N); b.append(this.bar); items.push(this.bar);
    Help.ctx = { kind: this.title, q: q.gap ? q.gap.replace(/\[(.+?)\]/g, '____') : q.q,
      a: q.o ? q.o[q.r] : q.wl != null ? q.wl : q.gap ? q.gap.replace(/\[(.+?)\]/g, '$1') : q.order.map((s, i) => `${i + 1}. ${s}`).join(' · '), ex: q.ex, mn: q.mn, ref: q.ref };
    if (q.o) this.choice(b, q, items); else if (q.wl != null) this.typeIn(b, q, items); else if (q.gap) this.gap(b, q, items); else if (q.order) this.order(b, q, items);
    items.forEach((v, i) => rise(v, i));
    Nudge.open = true;
    const p = this.page(); if (p) p.scrollTop = 0;
  }
  qText(s) { return h(`<div class="rq">${esc(s)}</div>`); }
  done(right, add) {
    Nudge.open = false;
    const q = this.set[this.qi]; q && q.onAns && q.onAns(right);
    if (q && q.grp) { const g = this.byGrp[q.grp] ||= [0, 0]; g[1]++; if (right) g[0]++; }
    if (right) { this.ok++; this.pts += add; }
    this.ptsL.textContent = this.pts + ' P';
    if (right && add > 0 && !reduce) this.ptsL.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .25 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    this.bar.to((this.qi + 1) / this.set.length);
  }
  explain(b, head, good, body, extra) {
    const card = panel(20); card.append(h(`<div class="rex"><b class="${good ? 'g' : 'r'}">${esc(head)}</b> ${body}</div>`)); if (extra) card.append(extra);
    b.append(card); rise(card, 0); this.nextBtn(b);
  }
  nextBtn(b) {
    const n = btn(this.qi + 1 >= this.set.length ? 'Ergebnis ansehen' : 'Weiter', '', () => { this.qi++; this.render(); });
    b.append(n); rise(n, 1); setTimeout(() => n.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' }), 60);
  }
  /* Signalbild auf weißem Papier (die Bilder der 301 haben weißen Grund) */
  picture(path, hh) { return h(`<div class="rpic" style="height:${hh}px"><img src="data/${esc(path)}" alt=""></div>`); }
  ansBtn(text) { return h(`<div class="glass abtn" style="--r:18px"><span>${esc(text)}</span></div>`); }
  mark(v, right) { v.classList.add(right ? 'ok' : 'bad'); v.append(h(`<b class="mk">${right ? '✓' : '✕'}</b>`)); }

  choice(b, q, items) {
    const t = this.qText(q.q); b.append(t); items.push(t);
    if (q.img) { const p = this.picture(q.img, 170); p.classList.add('mb16'); b.append(p); items.push(p); }
    const btns = []; let answered = false; const grid = q.oImg ? h(`<div class="pgrid"></div>`) : null;
    q.o.forEach((o, k) => {
      const v = q.oImg ? h(`<div class="glass picb" style="--r:18px"></div>`) : this.ansBtn(o);
      if (q.oImg) v.append(this.picture(q.oImg[k], 120));
      press(v, () => {
        if (answered) return; answered = true; const right = k === q.r;
        this.mark(btns[q.r], true); if (!right) this.mark(v, false);
        this.streak = right ? this.streak + 1 : 0; Data.learned();
        const bonus = right && this.streak >= 3;
        this.done(right, 10 + (bonus ? 5 : 0));
        this.explain(b, right ? 'Richtig!' : 'Leider falsch.', right, esc(q.e || '') + (bonus ? ' <b class="y">+5 Serienbonus</b>' : ''));
      });
      btns.push(v); if (grid) grid.append(v); else { b.append(v); items.push(v); }
    });
    if (grid) { b.append(grid); items.push(grid); }
  }
  typeIn(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb14'); b.append(t); items.push(t);
    const f = field('Aus dem Kopf eintippen …', '', true); f.rows = 5; b.append(f); items.push(f);
    const check = btn('Prüfen', '', () => {
      if (!f.value.trim()) return toast('Erst etwas eintippen');
      f.blur(); f.disabled = true; const r = Words.compare(q.wl, f.value);
      this.streak = r.ok ? this.streak + 1 : 0; Data.learned(); this.done(r.ok, 20);
      check.hidden = true; const v = Words.view(r); v.classList.add('mt14'); b.append(v); rise(v, 0); this.nextBtn(b);
    });
    b.append(check); items.push(check);
  }
  gap(b, q, items) {
    const hint = h(`<div class="rhint">Lückentext: Tipp die Wörter unten an – sie wandern in die nächste freie Lücke. Lücke antippen macht sie wieder frei.</div>`); b.append(hint); items.push(hint);
    const parts = []; let last = 0; for (const m of q.gap.matchAll(/\[(.+?)\]/g)) { parts.push(q.gap.slice(last, m.index), m[1]); last = m.index + m[0].length; } parts.push(q.gap.slice(last));
    const answers = parts.filter((_, i) => i % 2), fills = answers.map(() => null); let checked = false;
    const text = h(`<div class="gtext"></div>`), card = panel(22); card.append(text); b.append(card); items.push(card);
    const bank = h(`<div class="flow8 mt14"></div>`), chips = {};
    const paint = () => {
      text.innerHTML = '';
      parts.forEach((p, i) => {
        if (i % 2 === 0) return text.append(document.createTextNode(p));
        const g = (i - 1) / 2, fv = fills[g];
        const shown = fv == null ? ' '.repeat(7) : checked && fv !== answers[g] ? `${fv} → ${answers[g]}` : fv;
        const s = h(`<span class="gap ${!checked ? '' : fv === answers[g] ? 'ok' : 'bad'}${fv == null ? ' empty' : ''}">${esc(shown)}</span>`);
        s.onclick = () => { if (checked || fills[g] == null) return; chips[fills[g]].style.visibility = ''; fills[g] = null; paint(); };
        text.append(s);
      });
    };
    shuffle(q.bank).forEach(w => { const c = chip(w, false, () => { if (checked) return; const g = fills.indexOf(null); if (g >= 0) { fills[g] = w; c.style.visibility = 'hidden'; paint(); } }); chips[w] = c; bank.append(c); });
    b.append(bank); items.push(bank);
    const check = btn('Prüfen', 'mt16', () => {
      if (fills.includes(null)) return toast('Erst alle Lücken füllen');
      checked = true; paint(); const right = fills.every((f, i) => f === answers[i]);
      this.streak = right ? this.streak + 1 : 0; Data.learned(); this.done(right, 10);
      check.hidden = true; bank.hidden = true;
      this.explain(b, right ? 'Alles richtig!' : 'Nicht ganz.', right, parts.map((p, i) => i % 2 ? `<b>${esc(p)}</b>` : esc(p)).join(''));
    });
    b.append(check); items.push(check); paint();
  }
  order(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb6'); b.append(t); items.push(t);
    if (q.note) { const n = h(`<div class="rnote">${esc(q.note)}</div>`); b.append(n); items.push(n); }
    const seq = []; let checked = false; const rows = [];
    const paint = () => rows.forEach(([s, v]) => { const i = seq.indexOf(s), nr = v.querySelector('.onr'); nr.textContent = i >= 0 ? i + 1 : ''; nr.classList.toggle('on', i >= 0); });
    shuffle(q.order).forEach(s => {
      const v = press(h(`<div class="glass orow" style="--r:18px"><span class="onr"></span><span class="ot">${esc(s)}</span></div>`), () => { if (checked) return; const i = seq.indexOf(s); if (i >= 0) seq.splice(i, 1); else seq.push(s); paint(); });
      rows.push([s, v]); b.append(v); items.push(v);
    });
    paint();
    const check = btn('Prüfen', 'mt6', () => {
      if (seq.length < q.order.length) return toast('Tipp die Schritte der Reihe nach an');
      checked = true; let right = true;
      rows.forEach(([s, v]) => { const r = seq.indexOf(s) === q.order.indexOf(s); if (!r) right = false; this.mark(v, r); });
      this.done(right, 20); check.hidden = true;
      this.explain(b, right ? 'Reihenfolge richtig!' : 'Die richtige Reihenfolge:', right, '', h(`<div class="olist">${q.order.map((s, i) => `${i + 1}. ${esc(s)}`).join('<br>')}</div>`));
    });
    b.append(check); items.push(check);
  }
  summary(b) {
    Help.ctx = null; Nudge.open = false; clearInterval(this.timer);
    const N = this.set.length, pct = Math.round(this.ok * 100 / N);
    if (!this.finished) { this.finished = true; Data.points = Data.points + this.pts; this.onDone && this.onDone(this.ok, N, this.byGrp); }
    const t = h(`<div class="rdone">Geschafft!</div>`);
    const card = panel(24, 'rsum'); card.append(h(`<div class="rst">${esc(this.title)}</div>`), h(`<div class="rbig tnum">${this.ok} / ${N}</div>`));
    const pl = h(`<div class="rpl tnum">${pct} % richtig · 0 Punkte</div>`); card.append(pl);
    if (this.endNote) card.append(h(`<div class="rend">${esc(this.endNote)}</div>`));
    countUp(this.pts, 1000, (v) => { pl.textContent = `${pct} % richtig · ${v} Punkte`; });
    const again = btn('Nochmal', 'mt18', () => { Object.assign(this, { qi: 0, pts: 0, ok: 0, streak: 0, finished: false, t0: 0, byGrp: {} }); this.render(); });
    const back = btn('Zurück', 'ghost mt10', () => this.exit());
    b.append(t, card, again, back); [t, card, again, back].forEach((v, i) => rise(v, i));
    const p = this.page(); if (p) p.scrollTop = 0;
  }
}
/* Zahl weich hochzählen (Ease.IN) */
function countUp(to, ms, f) {
  if (reduce || !to) return f(to); const t0 = performance.now();
  const step = (t) => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); f(Math.round(to * e)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- Üben (Wunsch 10.12.2026): eine Seite – Module und Kategorien wählen, die Fragen kommen gemischt ----------
   LEK-Termine und -Ergebnisse stehen jetzt im Kalender (Eintrag öffnen → „Ergebnis eintragen“); Probeprüfung/Abschluss entfallen. */
const Quiz = {
  run: null,   // ältere Stellen fragen Quiz.run ab – läuft jetzt alles über Exam.run
  /* Nur Unsichere: die unsicheren Karten als Fragen (Wortlaut/Definition und lange Antworten zum Eintippen) */
  weakSet() {
    return shuffle(Content.cards.filter(c => c.weak).map(c => Pool.fromCard(c) || (plain(c.a).trim() ? { q: 'Schreib die Antwort aus dem Kopf: ' + plain(c.q), wl: plain(c.a).trim(), ex: c.ex, mn: c.mn, ref: c.ref, grp: c.deck } : null)).filter(Boolean));
  },
};

const Exam = {
  SRC: [['sig', 'Signale'], ['tm', 'Tasten & Melder'], ['am', 'Arbeitsmittel']],
  sel: new Set(Store.get('uebenSel', [])), count: Store.get('uebenN', 0), pick: null, run: null,
  saveSel() { Store.set('uebenSel', [...this.sel]); },
  label(k) { return (this.SRC.find(s => s[0] === k) || [k, k])[1]; },
  /* Fragen je Bereich: Karteikarten eines Moduls/Stapels oder Lerninhalte der App */
  qs(k, n) {
    if (k === 'sig') return Signals.questions(n);
    if (k === 'tm') return shuffle(Spurplan.questions(n * 2)).slice(0, n);
    if (k === 'am') return shuffle(AmData.allQuestions());
    return shuffle(Content.cards.filter(c => c.deck === k)).map(c => Pool.fromCard(c)).filter(Boolean);
  },
  picks() {
    const nx = Data.nextLek(), done = [...new Set(Data.leks().filter(e => Data.lekDone(e)).map(e => Pool.deckOf(e.n)))].filter(d => Content.cards.some(c => c.deck === d));
    const nw = Content.cards.filter(c => c.weak).length + Content.sigWeak.length;
    return [
      nx && { id: 'next', t: `Für LEK ${nx.n}`, s: `${Pool.deckOf(nx.n)} · ${Data.fmt(nx.date)} · ${Data.inDays(Data.daysTo(nx.date))}` + (Content.cards.some(c => c.deck === Pool.deckOf(nx.n)) ? '' : ' · noch keine Karten'), keys: [Pool.deckOf(nx.n)] },
      done.length && { id: 'sofar', t: 'Alles bisher', s: done.join(', '), keys: done },
      { id: 'weak', t: 'Nur Unsichere', s: nw ? `${nw} Karten und Signale, die noch nicht sitzen` : 'Gerade sitzt alles', keys: [] },
    ].filter(Boolean);
  },
  /* Von außen (Startseite, Kalender, Erinnerung): Modul der LEK vorauswählen */
  forLek(l) { this.stop(); this.sel = new Set([Pool.deckOf(l.n)]); this.pick = null; this.saveSel(); },
  stop() { if (this.run) { clearInterval(this.run.timer); this.run = null; } },

  build(col) {
    if (this.run) return this.run.build(col);
    Help.ctx = null;
    col.append(titleRow('Üben'), h(`<p class="ubsub">Wähle aus, was drankommen soll – die Fragen kommen gemischt.</p>`));
    col.append(sec('Schnell auswählen', 's0'));
    this.pb = h(`<div></div>`); col.append(this.pb);
    col.append(sec('Module'));
    this.mf = h(`<div class="flow8"></div>`); col.append(this.mf);
    col.append(sec('Aus der App'));
    this.af = h(`<div class="flow8"></div>`); col.append(this.af);
    col.append(sec('Anzahl Fragen'), Seg(['10', '20', '30'], this.count, (i) => { this.count = i; Store.set('uebenN', i); }));
    const pc = panel(22, 'mt22'); pc.append(h(`<div class="qpts"><div class="tx"><b>Deine Punkte</b><span>+10 pro richtige Antwort, Bonus für Serien</span></div><b class="v tnum">${Data.points.toLocaleString('de-DE')}</b></div>`)); col.append(pc);
    this.go = btn('Los geht’s', 'mt18', () => this.start()); col.append(this.go);
    col.append(notice('Alle Fragen kommen aus deinen Karteikarten und den Lerninhalten der App (Signale, Tasten & Melder, Arbeitsmittel) – nichts wird erfunden. LEK-Termine und Ergebnisse stehen im Kalender.'));
    this.fill();
    stagger(col);
  },
  /* Auswahl neu zeichnen, ohne die Seite neu aufzubauen (kein Springen, Animationen der Chips bleiben ruhig) */
  fill() {
    const ps = this.picks();
    if (this.pick && !ps.some(p => p.id === this.pick)) this.pick = null;
    this.pb.innerHTML = '';
    ps.forEach(p => { const on = this.pick === p.id;
      this.pb.append(press(h(`<div class="glass qpick${on ? ' on' : ''}" style="--r:20px"><div class="tx"><b>${esc(p.t)}</b><span>${esc(p.s)}</span></div><span class="ck">${on ? '✓' : ''}</span></div>`), () => {
        if (this.pick === p.id) { this.pick = null; this.sel.clear(); } else { this.pick = p.id; this.sel = new Set(p.keys); }
        this.saveSel(); this.fill(); })); });
    const decks = Content.decks();
    this.mf.innerHTML = '';
    if (decks.length) decks.forEach(d => this.mf.append(chip(d, this.sel.has(d), () => this.toggle(d))));
    else this.mf.append(h(`<p class="ubsub" style="margin:0">Noch keine Karteikarten – leg unter „Karten“ welche an oder lass sie dir im Chat schicken.</p>`));
    this.af.innerHTML = '';
    this.SRC.forEach(([k, t]) => this.af.append(chip(t, this.sel.has(k), () => this.toggle(k))));
    const n = this.sel.size;
    this.go.textContent = this.pick === 'weak' ? 'Los geht’s · Unsichere' : n === 1 ? `Los geht’s · ${this.label([...this.sel][0])}` : n > 1 ? `Los geht’s · ${n} Bereiche gemischt` : 'Los geht’s';
  },
  toggle(k) { if (this.sel.has(k)) this.sel.delete(k); else this.sel.add(k); this.pick = null; this.saveSel(); this.fill(); },

  start() {
    const n = [10, 20, 30][this.count], weak = this.pick === 'weak';
    let set;
    if (weak) set = shuffle(Quiz.weakSet().concat(Signals.questions(Math.min(n, Content.sigWeak.length * 2), true))).slice(0, n);
    else {
      if (!this.sel.size) return toast('Wähle mindestens ein Modul oder einen Bereich');
      // gleichmäßig aus allen gewählten Bereichen nehmen, dann mischen
      const lists = [...this.sel].map(k => this.qs(k, n)), out = [];
      for (let i = 0; out.length < n && lists.some(l => l.length); i++) { const l = lists[i % lists.length]; if (l.length) out.push(l.shift()); }
      set = shuffle(out);
    }
    if (!set.length) {
      if (weak) return toast('Gerade ist nichts unsicher – stark!');
      if ([...this.sel].includes('am') && !AmData.list.length) return toast('Die Arbeitsmittel laden noch – gleich nochmal versuchen');
      return toast('Dazu gibt es noch keine Fragen. Leg Karten unter „Karten“ mit + an.');
    }
    if (set.length < n) toast(`Es gibt ${set.length} passende Fragen – alle sind dabei`);
    this.run = new Runner(set, 'Üben', () => { this.run = null; render(2); });
    render(2);
  },

  badge: (text, c) => `<span class="rbadge" style="--c:var(--${c})">${text}</span>`,
  resBadge(r, long) {
    if (!r) return this.badge(long ? 'geschrieben' : '✓', 'muted');
    if (r.ok) return this.badge('✓' + (long ? ' bestanden' : '') + (r.pts && r.max ? ` ${esc(r.pts)}/${esc(r.max)}` : ''), 'green');
    return this.badge('✕' + (long ? ' nicht bestanden' : ''), 'red');
  },
  /* Ergebnis einer geschriebenen LEK (aus dem Kalender-Eintrag) */
  result(ev) {
    const r = ev.res; let ok = r ? r.ok : true;
    const after = (msg) => { Data.saveCal(); Sheet.close(); refreshDates(); if (App.cur === CAL) CalPage.show(ev.date, false); toast(msg); };
    Sheet.open((col) => {
      col.append(h(`<div class="shh">Ergebnis LEK ${ev.n}</div>`), labeled('Ergebnis', Seg(['Bestanden', 'Nicht bestanden'], ok ? 0 : 1, (i) => { ok = i === 0; })));
      const pts = field('z. B. 42', r ? r.pts : ''), max = field('z. B. 50', r ? r.max : ''); pts.inputMode = max.inputMode = 'decimal';
      const row = h(`<div class="row2"></div>`); row.append(labeled('Punkte (freiwillig)', pts), labeled('von', max)); col.append(row);
      const note = field('z. B. Lückentext war schwer', r ? r.note : ''); col.append(labeled('Notiz (freiwillig)', note));
      col.append(btn('Speichern', 'mt14', () => {
        const p = pts.value.trim().replace(',', '.'), m = max.value.trim().replace(',', '.'), pv = p ? Number(p) : null, mv = m ? Number(m) : null;
        if ((p && isNaN(pv)) || (m && isNaN(mv))) return toast('Bitte nur Zahlen eintragen');
        if (pv != null && mv != null && pv > mv) return toast('Mehr Punkte als möglich?');
        // über die Kennung neu suchen: wurde der Kalender inzwischen neu eingelesen (Chat-Übernahme), ginge es am alten Objekt verloren
        const t = Data.cal.find(x => x.id === ev.id) || ev;
        t.res = { ok, pts: pts.value.trim(), max: max.value.trim(), note: note.value.trim() };
        after('Ergebnis gespeichert');
      }));
      if (r) col.append(btn('Ergebnis entfernen', 'link', () => { const t = Data.cal.find(x => x.id === ev.id) || ev; delete t.res; after('Ergebnis entfernt'); }));
    });
  },
};
Content.modPct = (m) => Content.pct(Content.modCards(m));

/* Verlauf der Probeprüfungen (Linie, 60-%-Grenze gestrichelt) */
function probeChart(v) {
  // in der echten Breite zeichnen, damit Punkte rund bleiben
  const box = h(`<div class="hist"></div>`);
  const draw = () => { if (!box.isConnected || !box.clientWidth) return; box.innerHTML = ''; box.append(probeSvg(v, box.clientWidth)); };
  new ResizeObserver(draw).observe(box); requestAnimationFrame(draw);
  return box;
}
function probeSvg(v, W) {
  const H = 150, x = (i) => v.length === 1 ? W / 2 : 20 + i * (W - 40) / (v.length - 1), y = (pc) => H - 22 - Math.max(0, Math.min(100, pc)) / 100 * (H - 40);
  return h(`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <line x1="10" x2="${W - 10}" y1="${y(60)}" y2="${y(60)}" stroke="var(--yellow)" stroke-opacity=".8" stroke-width="1.2" stroke-dasharray="4 5"/>
    <text x="${W - 12}" y="${y(60) - 6}" text-anchor="end" font-size="11" fill="var(--yellow)">60 %</text>
    <path d="${v.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p)).join('')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
    ${v.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="4.5" fill="var(--${p >= 60 ? 'green' : 'red'})"/><text x="${x(i)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="var(--faint)">${i + 1}.</text>`).join('')}</svg>`);
}

/* Ergebnis-Anzeige der Probeprüfung: Signal zeigt Halt – bei Bestehen springt es auf Fahrt */
const Celebrate = {
  show(pct, best, worst) {
    const pass = pct >= 60;
    const ov = h(`<div class="celeb"><div class="cc"><div class="csig">${SigDraw.svg('Hp0', 1.6)}</div><div class="cpct tnum">0 %</div><div class="ctit"></div><div class="ctx"></div></div></div>`);
    const cc = ov.firstChild; cc.append(btn('Schließen', 'ghost cclose', () => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 250); }));
    document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
    countUp(pct, 1500, (v) => { ov.querySelector('.cpct').textContent = v + ' %'; });
    setTimeout(() => {
      const tit = ov.querySelector('.ctit'), tx = ov.querySelector('.ctx'), sg = ov.querySelector('.csig');
      if (pass) {
        sg.style.transition = 'opacity .18s'; sg.style.opacity = '.3';
        setTimeout(() => { sg.innerHTML = SigDraw.svg('Hp1', 1.6); sg.style.opacity = '1'; const lit = sg.querySelector('.lit'); lit.style.opacity = 0; lit.style.transition = 'opacity .5s'; requestAnimationFrame(() => requestAnimationFrame(() => { lit.style.opacity = 1; })); }, 180);
        tit.textContent = 'Fahrt frei – geschafft!'; tit.style.color = 'var(--green)';
        tx.innerHTML = 'Stark!' + (best ? ` Am sichersten bist du bei <b>${esc(best)}</b>.` : '') + (worst && worst !== best ? `<br>Üben lohnt sich noch bei <b>${esc(worst)}</b>.` : '');
      } else {
        tit.textContent = 'Halt – noch nicht ganz'; tit.style.color = 'var(--red)';
        tx.innerHTML = `Bis zur Übungsgrenze von 60 % fehlen noch ${60 - pct} %.` + (worst ? `<br>Am meisten bringt dir jetzt <b>${esc(worst)}</b>.` : '');
      }
      rise(tit, 0); rise(tx, 0);
    }, reduce ? 0 : 1600);
  },
};

App.pages[2] = Exam;
