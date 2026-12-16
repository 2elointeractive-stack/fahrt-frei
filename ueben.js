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

/* ---------- Fragen aus den eigenen Karten (Pool.kt) ----------
   Nichts wird erfunden: Lücken, richtige und falsche Antworten stammen aus dem Wortlaut der Karten.
   Jede Karte mit einer Antwort ergibt eine Frage – ankreuzen, Lückentext, eintippen oder aus dem Kopf. */
const Pool = {
  deckOf: (n) => n <= 2 ? 'Modul 1 & 2' : 'Modul ' + n,

  norm: (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(),
  /* Text der Antwort; Tabellen-Trenner werden zu Gedankenstrichen */
  clean: (c) => plain(c.a).replace(/ \| /g, ' – ').trim(),
  /* zwei Antworten, die sich (fast) decken, dürfen nie als richtig und falsch nebeneinander stehen */
  clash(a, b) {
    const x = this.norm(a), y = this.norm(b); if (!x || !y || x.includes(y) || y.includes(x)) return true;
    const A = new Set(x.split(' ')), B = new Set(y.split(' ')); let n = 0; A.forEach(w => { if (B.has(w)) n++; });
    return n / Math.min(A.size, B.size) > .75;
  },
  mc(q, ans, pool) {
    const f = [];
    for (const p of shuffle([...new Set(pool)])) { if (!this.clash(p, ans) && !f.some(o => this.clash(o, p))) f.push(p); if (f.length === 3) break; }
    if (f.length < 2) return null;
    const o = shuffle([...f, ans]); return { q, o, r: o.indexOf(ans), e: '' };
  },

  /* 1) Zeilen „Begriff – Erklärung“: falsche Antworten stammen aus derselben Karte */
  pairs(c) {
    const P = this.clean(c).split('\n').map(l => l.replace(/^\s*[-•◦]\s*/, '').match(/^(.{1,40}?)\s+[–-]\s+(.{3,160})$/))
      .filter(m => m && m[1].split('(').length === m[1].split(')').length).map(m => [m[1].trim(), m[2].trim()]);
    if (P.length < 3 || new Set(P.map(p => this.norm(p[0]))).size < P.length) return null;
    const p = shuffle(P.slice())[0];
    return this.mc(`${plain(c.q).trim()}\n\nWas gehört zu „${p[0].replace(/^[A-Za-z0-9]{1,2}\s?\.?\)\s*/, '')}“?`, p[1], P.filter(x => x !== p).map(x => x[1]));
  },
  /* 2) Signalkarten: Bedeutung gegen Bedeutung, Beschreibung gegen Beschreibung */
  SIG: [[/Signalbedeutung:\s*([^\n]+)/, 'Was bedeutet dieses Signal?'], [/Signal(?:beschreibung|bild):\s*([^\n]+)/, 'Wie sieht dieses Signal aus?']],
  /* nennt die Antwort das Signal selbst beim Namen, verrät sie die Lösung → nicht zum Ankreuzen */
  sigPart(c, re) {
    const m = this.clean(c).match(re); if (!m || m[1].trim().length > 200) return null;
    const k = (plain(c.q).match(/^\p{Lu}\p{Ll}?\s?\d+[a-z]?/u) || [''])[0].replace(/\s/g, '').toLowerCase();
    return k && m[1].replace(/\s/g, '').toLowerCase().includes(k) ? null : m[1].trim();
  },
  signal(c, all) {
    if (!this.clean(c).startsWith('Signalbedeutung:')) return null;
    for (const [re, t] of shuffle(this.SIG.slice())) {
      const a = this.sigPart(c, re); if (!a) continue;
      const r = this.mc(`${plain(c.q).trim()}\n\n${t}`, a, all.filter(x => x !== c).map(x => this.sigPart(x, re)).filter(Boolean)); if (r) return r;
    }
    return null;
  },
  /* 3) „Was ist …?“: nur gegen andere Erklärungen; der Begriff am Anfang fällt weg, sonst verrät er die Lösung */
  defOf(c) {
    const q = plain(c.q).trim().match(/^(?:Was|Wer) (?:ist|sind) (?:(?:der|die|das|ein|eine|einen) )?(.+?)\??$/i), a = this.clean(c);
    if (!q || a.length > 240 || a.includes('\n')) return null;
    const m = a.match(/^(.{3,70}?)\s+(ist|sind)\s+(.+)$/); if (!m) return null;
    const term = this.norm(q[1]), stem = term.slice(0, 5); if (!stem || !this.norm(m[1]).includes(stem) || this.norm(m[3]).includes(stem)) return null;
    return { v: m[2], s: term.split(' ').filter(w => w.length > 5).map(w => w.slice(0, 6)), t: `… ${m[2]} ${m[3]}` };
  },
  /* verwandte Begriffe (z. B. Bahnübergang mit und ohne Fernüberwachung) nicht gegeneinander stellen – beides könnte stimmen */
  define(c, all) {
    const d = this.defOf(c); if (!d) return null;
    return this.mc(plain(c.q).trim(), d.t, all.filter(x => x !== c).map(x => this.defOf(x)).filter(x => x && x.v === d.v && !x.s.some(w => d.s.includes(w))).map(x => x.t));
  },
  /* 4) Reihen wie „Signale in Kleinstadt: P3“: nur gegen Karten derselben Reihe */
  series(c, all) {
    const m = plain(c.q).match(/^(.{6,40}?):\s*\S/), a = this.clean(c); if (!m || a.length > 240) return null;
    return this.mc(plain(c.q).trim(), a, all.filter(x => x !== c && plain(x.q).startsWith(m[1] + ':')).map(x => this.clean(x)).filter(s => s && s.length <= 240));
  },
  /* 5) Ja/Nein */
  yesno(c) {
    const m = this.clean(c).match(/^(Ja|Nein)(?!\p{L})/u);
    if (!m || !/^(Darf|Dürfen|Muss|Müssen|Kann|Können|Ist|Sind|Gibt|Hat|Haben|Wird|Werden) /.test(plain(c.q).trim())) return null;
    return { q: plain(c.q).trim(), o: ['Ja', 'Nein'], r: m[1] === 'Ja' ? 0 : 1, e: '' };
  },

  /* ---------- Lückentext ---------- */
  STOP: new Set(('Signalbedeutung Signalbeschreibung Signalbild Diese Dieser Dieses Deshalb Dadurch Andernfalls Danach Unter Nach Innerhalb Falls Wird Werden Sonst Beim Damit Durch Dort Auch Alle Eine Einer Einem Einen Kein Keine '
    + 'Form Beispiel Bild Wegen Aufgaben Anzahl Absatz Nicht Welche Wenn Jede Jeder Systeme Elektrischer').split(' ')),
  COL: /^(rot|weiß|gelb|grün|schwarz|blau)(e|er|es|en|em)?$/i, NUM: /^(EINS|ZWEI|DREI|VIER|FÜNF)$/,
  kindOf(w) { return /^\d/.test(w) ? 'z' : this.COL.test(w) ? 'f' : this.NUM.test(w) ? 'n' : 'w'; },
  tokens: (t) => [...t.matchAll(/\p{L}[\p{L}\-]*\p{L}|\d+(?:[.,]\d+)?/gu)].map(m => ({ w: m[0], i: m.index })),
  /* lange Antworten: ein zusammenhängender Ausschnitt */
  piece(t) {
    if (t.length <= 320) return [t, false];
    const nl = t.includes('\n'), L = nl ? t.split('\n') : t.split(/([.!?])\s+(?=\p{Lu})/u).reduce((o, s, i) => { if (i % 2) o[o.length - 1] += s; else o.push(s); return o; }, []), sep = nl ? '\n' : ' ';
    let a = Math.floor(Math.random() * L.length), b = a, out = L[a];
    for (;;) {
      if (b + 1 < L.length && (out + sep + L[b + 1]).length <= 300) out += sep + L[++b];
      else if (a > 0 && (L[a - 1] + sep + out).length <= 300) out = L[--a] + sep + out; else break;
    }
    return [out, true];
  },
  /* eignet sich das Wort als Lücke? */
  fits(t, k, qs) {
    const w = k.w, pre = t.slice(0, k.i), post = t.slice(k.i + w.length);
    if (/^-/.test(post)) return false;   // „Haupt- und …“ nicht zerreißen
    if (/^\d/.test(w)) return w.length < 5 && !/[\p{L}\d]$/u.test(pre) && !/^\p{L}/u.test(post) && !/(Zs|Hp|Sh|Ne|Lf|Ra|Zg|Vr|Ks|Bü|So|El|Gl|Gleis|Zug)\.? ?$/.test(pre) && /\S/.test(pre.split('\n').pop()) && !/^\s?[.)]/.test(post);
    if (this.COL.test(w) || this.NUM.test(w)) return true;
    if (this.STOP.has(w) || /^\p{Lu}+$/u.test(w) || w.length < 4 || !/^\p{Lu}/u.test(w)) return false;
    if (/(^|[.!?:]\s+)$/.test(pre) && /\s\p{Ll}/u.test(t.slice(k.i, k.i + 60)) && w.length < 9) return false;   // Satzanfang: nur lange Hauptwörter
    return !qs.includes(this.norm(w).slice(0, 6));
  },
  words(src, kind) { return [...new Set(src.flatMap(x => { const t = this.clean(x); return this.tokens(t).filter(k => this.kindOf(k.w) === kind && this.fits(t, k, '')).map(k => k.w); }))]; },
  gapOf(c, all) {
    const full = this.clean(c); if (/[\[\]]/.test(full)) return null;
    const [t, cut] = this.piece(full), qs = this.norm(plain(c.q)), T = this.tokens(t), seen = {}; T.forEach(k => { const n = this.norm(k.w); seen[n] = (seen[n] || 0) + 1; });
    const cand = T.filter(k => seen[this.norm(k.w)] === 1 && this.fits(t, k, qs)); if (!cand.length) return null;
    const n = Math.max(1, Math.min(4, Math.round(t.length / 55))), use = [];
    for (const k of shuffle(cand.slice())) { if (use.every(u => Math.abs(u.i - k.i) > 14)) use.push(k); if (use.length === n) break; }
    use.sort((a, b) => a.i - b.i); let s = '', p = 0; use.forEach(k => { s += t.slice(p, k.i) + '[' + k.w + ']'; p = k.i + k.w.length; }); s += t.slice(p);
    /* Füllwörter, bis 4 zur Wahl stehen: gleiche Art, kommen auf der Karte selbst nicht vor */
    const bank = use.map(k => k.w), here = this.norm(full + ' ' + plain(c.q)), five = (w) => this.norm(w).slice(0, 5);
    if (bank.length < 4) {
      const w0 = bank.find(w => this.kindOf(w) === 'w') || bank[0], want = this.kindOf(w0);
      let more = want === 'n' ? ['EINS', 'ZWEI', 'DREI', 'VIER', 'FÜNF'] : want === 'f' ? ['rot', 'weiß', 'gelb', 'grün', 'schwarz', 'blau'].map(x => x + (w0.match(this.COL)[2] || '')) : this.words(all.filter(x => x.deck === c.deck), want);
      if (more.length < 8 && (want === 'w' || want === 'z')) more = [...new Set(more.concat(this.words(all, want)))];   // Modul mit erst wenigen Karten: Wörter aus allen Modulen
      // ähnliche Endung und Länge zuerst, sonst verrät schon die Grammatik die Lösung
      const far = (w) => (w.slice(-2) === w0.slice(-2) ? 0 : 6) + (w.slice(-1) === w0.slice(-1) ? 0 : 4) + Math.abs(w.length - w0.length);
      more = shuffle(more).filter(w => !here.includes(five(w))).sort((a, b) => far(a) - far(b)).slice(0, 10);
      for (const w of shuffle(more)) { if (bank.length >= 4) break; if (!bank.some(x => five(x) === five(w))) bank.push(w); }
    }
    return bank.length < 2 ? null : { q: plain(c.q).trim(), gap: s, bank, cut };   // nur ein Wort zur Wahl wäre keine Frage
  },
  /* Text und Lücken abwechselnd */
  parts: (gap) => gap.split(/\[(.+?)\]/),
  /* Je Lücke richtig/falsch. Punkte derselben Aufzählung („A, B und C“ oder eine Zeile je Punkt) dürfen vertauscht sein – außer bei Schritten und Reihenfolgen */
  gapOk(q, fills) {
    const P = this.parts(q.gap), ans = P.filter((_, i) => i % 2), fest = /Reihenfolge|Ablauf|Schritt|oben nach unten|nacheinander/i.test(q.q);
    const frei = ans.map((_, g) => !fest && /(^|\n|,\s|\sund\s|\soder\s)([-•]\s*)?$/.test(P[g * 2]) && /^\.?\s*($|\n|,|\sund\s|\soder\s)/.test(P[g * 2 + 2]));
    const rest = ans.filter((_, g) => frei[g]);
    return fills.map((f, g) => { if (!frei[g]) return f === ans[g]; const i = rest.indexOf(f); if (i < 0) return false; rest.splice(i, 1); return true; });
  },

  /* Aus jeder Karte wird eine Frage; passt nichts, dann aus dem Kopf antworten und selbst bewerten */
  fromCard(c, all = window.Lg ? Lg.cards() : Content.cards) {   // falsche Antworten nur aus freigegebenen Karten
    const a = this.clean(c), q = plain(c.q).trim(), K = Content.KIND[c.kind]; if (!a || !q) return null;
    const tick = () => this.yesno(c) || this.signal(c, all) || this.pairs(c) || this.series(c, all) || this.define(c, all);
    let r;
    if (K) r = (Math.random() < .5 && this.gapOf(c, all)) || { q: `${K[0]} – schreib Wort für Wort: ${q}`, wl: c.look ? speak(c) : plain(c.a).trim() };
    else r = Math.random() < .2 ? this.gapOf(c, all) || tick() : tick() || this.gapOf(c, all);
    r = r || { q, self: a };
    // Falsch → „Unsicher“. Richtig nimmt „Unsicher“ nur weg, wenn man es wirklich wusste (Lücken, Eintippen, aus dem Kopf), nicht beim Ankreuzen.
    return Object.assign(r, { ex: c.ex, mn: c.mn, ref: c.ref, grp: c.deck, card: c, full: a,
      onAns: (ok) => { if (!ok) c.weak = true; else if (!r.o) c.weak = false; c.seen = true; Content.save(); } });
  },
  /* n Fragen aus einer Kartenliste, gemischt */
  take(cards, n) { const out = []; for (const c of shuffle(cards.slice())) { if (out.length >= n) break; const q = this.fromCard(c); if (q) out.push(q); } return out; },
};

/* ---------- Fragen-Ablauf (Run.kt): ankreuzen, eintippen, Lückentext, Schritte ordnen, aus dem Kopf ----------
   late = Lösungen erst am Ende (wie in der LEK). Danach die Auswertung mit den eigenen Fehlern.
   Punkte: +10 pro richtige Antwort, ab 3 in Folge +5 Serienbonus, Wortlaut/Reihenfolge +20. */
class Runner {
  constructor(set, title, onExit, late = false) { Object.assign(this, { title, onExit }); this.reset(set, late); }
  reset(set, late) { Object.assign(this, { set, late, qi: 0, pts: 0, ok: 0, streak: 0, finished: false, byGrp: {}, log: [], d: { streak0: 0 } }); }
  exit() { Nudge.open = false; Help.ctx = null; this.onExit(); }
  build(col) { const b = h(`<div class="runbox"></div>`); this.box = b; col.append(b); this.render(); }
  page() { return this.box && this.box.closest('.page'); }
  static sol(q) { return q.o ? q.o[q.r] : q.wl != null ? q.wl : q.gap ? q.gap.replace(/\[(.+?)\]/g, '$1') : q.self != null ? q.self : q.order.map((s, i) => `${i + 1}. ${s}`).join('\n'); }
  render() {
    const b = this.box; if (!b) return; b.innerHTML = ''; Nudge.open = false; this.again = null; const d = this.d;   // d = Stand der offenen Frage, bleibt beim Neuzeichnen erhalten (Run.kt, Draft)
    if (d.done) this.streak = d.streak0;
    const N = this.set.length, q = this.set[this.qi];
    if (!q) return this.summary(b);
    const items = [];
    const top = h(`<div class="rtop"><span class="rt">${esc(this.title)} · ${this.qi + 1}/${N}</span></div>`);
    top.prepend(chip('✕', false, () => this.exit()));
    this.ptsL = h(`<span class="rpts">${this.pts} P</span>`); if (!this.late) top.append(this.ptsL);   // Punkte würden sonst die Lösung verraten
    b.append(top); items.push(top);
    this.bar = Progress((d.done ? this.qi + 1 : this.qi) / N); b.append(this.bar); items.push(this.bar);
    Help.ctx = { kind: this.title, q: q.gap ? q.q + '\n' + q.gap.replace(/\[(.+?)\]/g, '____') : q.q, a: Runner.sol(q), ex: q.ex, mn: q.mn, ref: q.ref };
    if (q.o) this.choice(b, q, items); else if (q.wl != null) this.typeIn(b, q, items); else if (q.gap) this.gap(b, q, items); else if (q.self != null) this.recall(b, q, items); else if (q.order) this.order(b, q, items);
    items.forEach((v, i) => rise(v, i));
    const p = this.page(); if (p) p.scrollTop = 0;
    if ((d.done || d.shown) && this.again) this.again();
    Nudge.open = !d.done;
  }
  qText(s) { return h(`<div class="rq">${esc(s)}</div>`); }
  /* Antwort werten; mine = was angekreuzt/eingetippt wurde (für „Deine Fehler“) */
  done(right, add, mine = '') {
    if (this.d.done) return; this.d.done = true;
    Nudge.open = false; Data.learned();
    const q = this.set[this.qi]; this.log.push({ q, right, mine });
    q.onAns && q.onAns(right);
    if (q.grp) { const g = this.byGrp[q.grp] ||= [0, 0]; g[1]++; if (right) g[0]++; }
    if (right) { this.ok++; this.pts += add; }
    this.ptsL.textContent = this.pts + ' P';
    if (right && !this.late && !reduce) this.ptsL.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .25 }, { transform: 'scale(1)' }], { duration: 420, easing: FEDER });
    this.bar.to((this.qi + 1) / this.set.length);
  }
  next() { this.qi++; this.d = { streak0: this.streak }; this.render(); }
  nextLabel() { return this.qi + 1 < this.set.length ? 'Weiter' : this.late ? 'Abgeben' : 'Ergebnis ansehen'; }
  explain(b, head, good, body, extra) {
    const card = panel(20); card.append(h(`<div class="rex"><b class="${good ? 'g' : 'r'}">${esc(head)}</b> ${body}</div>`)); if (extra) card.append(extra);
    b.append(card); rise(card, 0); this.nextBtn(b);
  }
  nextBtn(b) {
    const n = btn(this.nextLabel(), '', () => this.next());
    b.append(n); rise(n, 1); setTimeout(() => n.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' }), 60);
  }
  /* die ganze Karte zum Nachlesen, wenn die Frage nur einen Teil davon zeigt */
  whole(q) { return q.card && (q.cut || q.o) ? h(`<div class="rfull"><b>Deine Karte</b><p>${esc(q.full)}</p></div>`) : null; }
  hintWeak(q, right) { return q.card && !right ? 'Die Karte liegt jetzt bei „Unsicher“.' : ''; }
  /* Signalbild auf weißem Papier (die Bilder der 301 haben weißen Grund) */
  picture(path, hh) { return h(`<div class="rpic" style="height:${hh}px"><img src="data/${esc(path)}" alt=""></div>`); }
  ansBtn(text) { return h(`<div class="glass abtn" style="--r:18px"><span>${esc(text)}</span></div>`); }
  mark(v, right) { v.classList.add(right ? 'ok' : 'bad'); v.append(h(`<b class="mk">${right ? '✓' : '✕'}</b>`)); }

  choice(b, q, items) {
    const t = this.qText(q.q); b.append(t); items.push(t);
    if (q.img) { const p = this.picture(q.img, 170); p.classList.add('mb16'); b.append(p); items.push(p); }
    const btns = [], acts = []; let answered = false, sel = -1, go = null; const grid = q.oImg ? h(`<div class="pgrid"></div>`) : null;
    q.o.forEach((o, k) => {
      const v = q.oImg ? h(`<div class="glass picb" style="--r:18px"></div>`) : this.ansBtn(o);
      if (q.oImg) v.append(this.picture(q.oImg[k], 120));
      const tap = () => {
        if (answered) return; this.d.sel = k;
        if (this.late) { sel = k; btns.forEach((x, i) => x.classList.toggle('rsel', i === k)); go.classList.remove('roff'); return; }
        answered = true; const right = k === q.r;
        this.mark(btns[q.r], true); if (!right) this.mark(v, false);
        this.streak = right ? this.streak + 1 : 0;
        const bonus = right && this.streak >= 3;
        this.done(right, 10 + (bonus ? 5 : 0), o);
        this.explain(b, right ? 'Richtig!' : 'Leider falsch.', right, esc(q.e || this.hintWeak(q, right)) + (bonus ? ' <b class="y">+5 Serienbonus</b>' : ''), this.whole(q));
      };
      press(v, tap);
      btns.push(v); acts.push(tap); if (grid) grid.append(v); else { b.append(v); items.push(v); }
    });
    if (grid) { b.append(grid); items.push(grid); }
    if (this.late) { go = btn(this.nextLabel(), 'mt6 roff', () => { if (answered) return; if (sel < 0) return toast('Erst eine Antwort wählen'); answered = true; this.done(sel === q.r, 10, q.o[sel]); this.next(); }); b.append(go); items.push(go); if (acts[this.d.sel]) acts[this.d.sel](); }
    else this.again = () => acts[this.d.sel] && acts[this.d.sel]();
  }
  typeIn(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb14'); b.append(t); items.push(t);
    const d = this.d, f = field('Aus dem Kopf eintippen …', d.text || '', true); f.rows = 5; f.addEventListener('input', () => { d.text = f.value; }); b.append(f); items.push(f);
    const check = btn(this.late ? this.nextLabel() : 'Prüfen', '', this.again = () => {
      if (f.disabled) return; if (!f.value.trim()) return toast('Erst etwas eintippen');
      f.blur(); f.disabled = true; const r = Words.compare(q.wl, f.value);
      this.streak = r.ok ? this.streak + 1 : 0; this.done(r.ok, 20, f.value.trim());
      if (this.late) return this.next();
      check.hidden = true; const v = Words.view(r); v.classList.add('mt14'); b.append(v); rise(v, 0); this.nextBtn(b);
    });
    b.append(check); items.push(check);
  }
  gap(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb6'); b.append(t); items.push(t);
    const hint = h(`<div class="rhint">Tippe die Wörter in der richtigen Reihenfolge an. Eine volle Lücke antippen leert sie.${q.cut ? ' Das ist ein Ausschnitt deiner Karte.' : ''}</div>`); b.append(hint); items.push(hint);
    const parts = Pool.parts(q.gap), answers = parts.filter((_, i) => i % 2), fills = this.d.fills ||= answers.map(() => null); let checked = false;
    const text = h(`<div class="gtext"></div>`), card = panel(22); card.append(text); b.append(card); items.push(card);
    const bank = h(`<div class="flow8 mt14"></div>`), chips = {};
    const paint = () => {
      const good = checked ? Pool.gapOk(q, fills) : []; text.innerHTML = '';
      parts.forEach((p, i) => {
        if (i % 2 === 0) return text.append(document.createTextNode(p));
        const g = (i - 1) / 2, fv = fills[g];
        const s = h(`<span class="gap ${!checked ? '' : good[g] ? 'ok' : 'bad'}${fv == null ? ' empty' : ''}">${fv == null ? '&nbsp;'.repeat(9) : checked && !good[g] ? `<s>${esc(fv)}</s> ${esc(answers[g])}` : esc(fv)}</span>`);
        s.onclick = () => { if (checked || fills[g] == null) return; chips[fills[g]].style.visibility = ''; fills[g] = null; paint(); };
        text.append(s);
      });
    };
    (this.d.mix ||= shuffle(q.bank.slice())).forEach(w => { const c = chip(w, false, () => { if (checked) return; const g = fills.indexOf(null); if (g >= 0) { fills[g] = w; c.style.visibility = 'hidden'; paint(); } }); if (fills.includes(w)) c.style.visibility = 'hidden'; chips[w] = c; bank.append(c); });
    b.append(bank); items.push(bank);
    const check = btn(this.late ? this.nextLabel() : 'Prüfen', 'mt16', this.again = () => {
      if (checked) return; if (fills.includes(null)) return toast('Erst alle Lücken füllen');
      checked = true; const right = Pool.gapOk(q, fills).every(Boolean);
      this.streak = right ? this.streak + 1 : 0; this.done(right, 10, fills.join(', '));
      if (this.late) return this.next();
      paint(); check.hidden = true; bank.hidden = true;
      this.explain(b, right ? 'Alles richtig!' : 'Nicht ganz.', right, esc(this.hintWeak(q, right)), this.whole(q));
    });
    b.append(check); items.push(check); paint();
  }
  /* Aus dem Kopf: erst selbst überlegen, dann mit der Karte vergleichen und ehrlich bewerten */
  recall(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb6');
    const hint = h(`<div class="rhint">Überlege dir die Antwort, dann vergleiche mit deiner Karte.</div>`);
    const show = btn('Antwort zeigen', '', this.again = () => {
      show.hidden = true; this.d.shown = true; const c = panel(22); c.append(h(`<div class="rex">${esc(q.self)}</div>`)); let done = false;
      const row = h(`<div class="row2 mt14"></div>`);
      [['Nicht gewusst', false], ['Gewusst', true]].forEach(([s, ok]) => row.append(btn(s, ok ? '' : 'ghost', () => { if (done) return; done = true; this.streak = ok ? this.streak + 1 : 0; this.done(ok, 10); this.next(); })));
      b.append(c, row); rise(c, 0); rise(row, 1);
    });
    b.append(t, hint, show); items.push(t, hint, show);
  }
  order(b, q, items) {
    const t = this.qText(q.q); t.classList.add('mb6'); b.append(t); items.push(t);
    if (q.note) { const n = h(`<div class="rnote">${esc(q.note)}</div>`); b.append(n); items.push(n); }
    const seq = this.d.seq ||= []; let checked = false; const rows = [];
    const paint = () => rows.forEach(([s, v]) => { const i = seq.indexOf(s), nr = v.querySelector('.onr'); nr.textContent = i >= 0 ? i + 1 : ''; nr.classList.toggle('on', i >= 0); });
    (this.d.mix ||= shuffle(q.order.slice())).forEach(s => {
      const v = press(h(`<div class="glass orow" style="--r:18px"><span class="onr"></span><span class="ot">${esc(s)}</span></div>`), () => { if (checked) return; const i = seq.indexOf(s); if (i >= 0) seq.splice(i, 1); else seq.push(s); paint(); });
      rows.push([s, v]); b.append(v); items.push(v);
    });
    paint();
    const check = btn(this.late ? this.nextLabel() : 'Prüfen', 'mt6', this.again = () => {
      if (checked) return; if (seq.length < q.order.length) return toast('Tipp die Schritte der Reihe nach an');
      checked = true; const right = seq.every((s, i) => s === q.order[i]);
      this.done(right, 20, seq.map((s, i) => `${i + 1}. ${s}`).join('\n')); if (this.late) return this.next();
      rows.forEach(([s, v]) => this.mark(v, seq.indexOf(s) === q.order.indexOf(s))); check.hidden = true;
      this.explain(b, right ? 'Reihenfolge richtig!' : 'Die richtige Reihenfolge:', right, '', h(`<div class="olist">${q.order.map((s, i) => `${i + 1}. ${esc(s)}`).join('<br>')}</div>`));
    });
    b.append(check); items.push(check);
  }
  /* Auswertung: Ergebnis, Bereiche, die eigenen Fehler mit der Lösung */
  summary(b) {
    Help.ctx = null; Nudge.open = false;
    const N = this.set.length, pct = Math.round(this.ok * 100 / N), bad = this.log.filter(l => !l.right);
    if (!this.finished) { this.finished = true; Data.points = Data.points + this.pts; }
    const t = h(`<div class="rdone">${bad.length ? 'Auswertung' : 'Alles richtig!'}</div>`), L = [t];
    const card = panel(24, 'rsum'); card.append(h(`<div class="rbig tnum">${this.ok} / ${N}</div>`)); L.push(card);
    const pl = h(`<div class="rpl tnum"></div>`); card.append(pl);
    countUp(this.pts, 1000, (v) => { pl.textContent = `${pct} % richtig · +${v} Punkte`; });
    const G = Object.entries(this.byGrp);
    if (G.length > 1) card.append(h(`<div class="rgrp">${G.map(([g, [o, n]]) => `<div><span>${esc(g)}</span><i><u style="width:${o / n * 100}%"></u></i><b class="tnum">${o}/${n}</b></div>`).join('')}</div>`));
    if (bad.length) {
      L.push(btn(bad.length === 1 ? 'Den Fehler nochmal' : `Die ${bad.length} Fehler nochmal`, 'mt18', () => {
        this.reset(shuffle(bad.map(l => l.q.card ? Pool.fromCard(l.q.card) || l.q : l.q)), false); this.render(); }), sec('Deine Fehler'));
      bad.forEach(({ q, mine }) => {
        const p = panel(20, 'rerr'); p.append(h(`<b>${esc(q.q.replace('\n\n', ' – '))}</b>`)); if (mine) p.append(h(`<div class="mine"><i>✕</i><span>${esc(mine)}</span></div>`));
        p.append(h(`<div class="sol"><i>✓</i><span>${q.gap ? esc(q.gap).replace(/\[(.+?)\]/g, '<b>$1</b>') : esc(Runner.sol(q))}</span></div>`)); L.push(p); });
      const nC = new Set(bad.filter(l => l.q.card).map(l => l.q.card)).size;
      if (nC) L.push(notice(nC === 1 ? 'Diese Karte liegt jetzt unter „Karten → Unsicher“.' : `${nC} Karten liegen jetzt unter „Karten → Unsicher“.`));
    }
    L.push(btn('Fertig', 'ghost mt14', () => this.exit()));
    b.append(...L); L.forEach((v, i) => rise(v, Math.min(i, 8)));
    const p = this.page(); if (p) p.scrollTop = 0;
  }
}
/* Zahl weich hochzählen (Ease.IN) */
function countUp(to, ms, f) {
  if (reduce || !to) return f(to); const t0 = performance.now();
  const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / ms)), e = 1 - Math.pow(1 - p, 3); f(Math.round(to * e)); if (p < 1) requestAnimationFrame(step); };
  f(0); requestAnimationFrame(step);
}

/* ---------- Üben (Wunsch 10.12.2026): eine Seite – Module und Kategorien wählen, die Fragen kommen gemischt ----------
   Ein eigenes Quiz und eine eigene Probe-LEK gibt es nicht: „Lösung zeigen: Erst am Ende“ ist die Übung wie in der LEK (13.12.2026).
   LEK-Termine und -Ergebnisse stehen im Kalender (Eintrag öffnen → „Ergebnis eintragen“). */
const Exam = {
  SRC: [['sig', 'Signale'], ['tm', 'Tasten & Melder'], ['am', 'Arbeitsmittel']],
  sel: new Set(Store.get('uebenSel', [])), count: Store.get('uebenN', 0), late: Store.get('uebenLate', 0), pick: null, run: null,
  saveSel() { Store.set('uebenSel', [...this.sel]); },
  label(k) { return (this.SRC.find(s => s[0] === k) || [k, k])[1]; },
  /* Fragen je Bereich: Karteikarten eines Moduls/Stapels oder Lerninhalte der App */
  qs(k, n) {
    if (this.lk(k)) return [];
    if (k === 'sig') return Signals.questions(n);
    if (k === 'tm') return shuffle(Spurplan.questions(n * 2)).slice(0, n);
    if (k === 'am') return shuffle(AmData.allQuestions());
    return Pool.take(this.C().filter(c => c.deck === k), n);
  },
  /* Vom Lehrgang noch nicht freigegeben (Modul oder Bereich der App): Grund, sonst null (lehrgang.js) */
  lk(k) { return window.Lg ? Lg.lockOf({ sig: 'wissen:sig', tm: 'wissen:tm', am: 'wissen:am' }[k] || Lg.deckArea(k)) : null; },
  C: () => window.Lg ? Lg.cards() : Content.cards,
  picks() {
    const C = this.C(), nx = Data.nextLek(), done = [...new Set(Data.leks().filter(e => Data.lekDone(e)).map(e => Pool.deckOf(e.n)))].filter(d => C.some(c => c.deck === d));
    const nw = C.filter(c => c.weak).length + (this.lk('sig') ? 0 : Content.sigWeak.length);
    return [
      nx && { id: 'next', t: `Für LEK ${nx.n}`, s: `${Pool.deckOf(nx.n)} · ${Data.fmt(nx.date)} · ${Data.inDays(Data.daysTo(nx.date))}` + (this.lk(Pool.deckOf(nx.n)) ? ' · noch nicht freigegeben' : C.some(c => c.deck === Pool.deckOf(nx.n)) ? '' : ' · noch keine Karten'), keys: [Pool.deckOf(nx.n)] },
      done.length && { id: 'sofar', t: 'Alles bisher', s: done.join(', '), keys: done },
      { id: 'weak', t: 'Nur Unsichere', s: nw ? `${nw} Karten und Signale, die noch nicht sitzen` : 'Gerade sitzt alles', keys: [] },
    ].filter(Boolean);
  },
  /* Von außen (Startseite, Kalender, Erinnerung): Modul der LEK vorauswählen */
  forLek(l) { this.stop(); this.sel = new Set([Pool.deckOf(l.n)]); this.pick = null; this.saveSel(); },
  stop() { this.run = null; },

  build(col) {
    if (this.run) return this.run.build(col);
    Help.ctx = null;
    col.append(titleRow('Üben'), h(`<p class="ubsub">Wähle aus, was drankommen soll – die Fragen kommen gemischt.</p>`));
    col.append(sec('Schnell auswählen', 's16'));
    this.pb = h(`<div></div>`); col.append(this.pb);
    col.append(sec('Stapel'));
    this.mf = h(`<div class="flow8"></div>`); col.append(this.mf);
    col.append(sec('Aus der App'));
    this.af = h(`<div class="flow8"></div>`); col.append(this.af);
    col.append(sec('Anzahl Fragen'), Seg(['10', '20', '30'], this.count, (i) => { this.count = i; Store.set('uebenN', i); }));
    const ls = h(`<p class="ubsub late"></p>`), lt = () => { ls.textContent = this.late ? 'Wie in der LEK: erst alle Fragen, dann die Auswertung.' : 'Du siehst sofort, ob es stimmt, und die ganze Karte dazu.'; }; lt();
    col.append(sec('Lösung zeigen'), Seg(['Nach jeder Frage', 'Erst am Ende'], this.late, (i) => { this.late = i; Store.set('uebenLate', i); lt(); }), ls);
    const pc = panel(22, 'mt22'); pc.append(h(`<div class="qpts"><div class="tx"><b>Deine Punkte</b><span>+10 pro richtige Antwort, Bonus für Serien</span></div><b class="v tnum">${Data.points.toLocaleString('de-DE')}</b></div>`)); col.append(pc);
    this.go = btn('Los geht’s', 'mt18', () => this.start()); col.append(this.go);
    col.append(notice('Alle Fragen entstehen aus dem Wortlaut deiner Karten und den Lerninhalten der App. Was du falsch hast, kommt zu „Unsicher“.'));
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
    // LEK-Modul gewählt, aber noch ohne Karten: gleich sagen, woran es liegt
    const nx = Data.nextLek(), nd = nx && Pool.deckOf(nx.n);
    if (nd && this.sel.has(nd) && !this.lk(nd) && !Content.cards.some(c => c.deck === nd)) {
      const e = panel(20, 'ubnone'); e.append(h(`<div class="rex">Zu ${esc(nd)} hast du noch keine Karten. Sobald du welche anlegst, entstehen daraus die Fragen.</div>`), btn('Zu den Karten', 'ghost mt14', () => go(1))); this.pb.append(e); }
    const decks = Content.decks();
    this.mf.innerHTML = '';
    if (decks.length) decks.forEach(d => this.mf.append(this.lkChip(d, d) || chip(d, this.sel.has(d), () => this.toggle(d))));
    else this.mf.append(h(`<p class="ubsub" style="margin:0">Noch keine Karteikarten – leg unter „Karten“ welche an oder lass sie dir im Chat schicken.</p>`));
    this.af.innerHTML = '';
    this.SRC.forEach(([k, t]) => this.af.append(this.lkChip(k, t) || chip(t, this.sel.has(k), () => this.toggle(k))));
    const n = this.sel.size;
    this.go.textContent = this.pick === 'weak' ? 'Los geht’s · Unsichere' : n === 1 ? `Los geht’s · ${this.label([...this.sel][0])}` : n > 1 ? `Los geht’s · ${n} Bereiche gemischt` : 'Los geht’s';
  },
  toggle(k) { if (this.sel.has(k)) this.sel.delete(k); else this.sel.add(k); this.pick = null; this.saveSel(); this.fill(); },
  /* Gesperrter Stapel/Bereich: blasser Chip mit Schloss, Antippen sagt warum (wie die Stapel-Chips unter „Karten“) */
  lkChip(k, t) { const why = this.lk(k); if (!why) return null;
    const c = chip(t, false, () => toast(`${t}: ${why}`)); c.classList.add('lglk'); c.insertAdjacentHTML('beforeend', ` <svg viewBox="0 0 24 24" class="lgi"><path d="${Lg.ICO.LOCK}"/></svg>`); return c; },

  start() {
    const n = [10, 20, 30][this.count], weak = this.pick === 'weak';
    let set;
    if (weak) set = shuffle(Pool.take(this.C().filter(c => c.weak), n).concat(this.lk('sig') ? [] : Signals.questions(Math.min(n, Content.sigWeak.length * 2), true))).slice(0, n);
    else {
      if (!this.sel.size) return toast('Wähle mindestens einen Stapel oder einen Bereich');
      // gleichmäßig aus allen gewählten Bereichen nehmen, dann mischen
      const lists = [...this.sel].map(k => this.qs(k, n)), out = [];
      for (let i = 0; out.length < n && lists.some(l => l.length); i++) { const l = lists[i % lists.length]; if (l.length) out.push(l.shift()); }
      set = shuffle(out);
    }
    if (!set.length) {
      if (weak) return toast('Gerade ist nichts unsicher – stark!');
      if ([...this.sel].every(k => this.lk(k))) return toast('Das Gewählte ist für deinen Lehrgang noch nicht freigegeben.');
      if ([...this.sel].includes('am') && !AmData.list.length) return toast('Die Arbeitsmittel laden noch – gleich nochmal versuchen');
      return toast('Dazu gibt es noch keine Fragen. Leg Karten unter „Karten“ mit + an.');
    }
    if (set.length < n) toast(`Es gibt ${set.length} passende Fragen – alle sind dabei`);
    this.run = new Runner(set, 'Üben', () => { this.run = null; render(2); }, this.late === 1);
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

App.pages[2] = Exam;
