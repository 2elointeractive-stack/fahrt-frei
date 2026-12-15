/* Signale aus der Ril 301 (SignalsPage.kt): Originalbilder und Wortlaut (data/sig301.json).
   Ansichten (Form/Licht/Hand/Hörsignal), Tag/Nacht, weitere Formen, Wortlaut mit passender Stelle hervorgehoben.
   Üben „Wissen“: Fragen aus der 301, Lösung immer mit Wortlaut und Fundstelle. */
'use strict';

const Signals = {
  groups: [], sigs: [], know: [], view: 'home', grp: 'Alle', query: '', cur: null, curKnow: null, vi: 0, night: false, altI: -1, run: null,
  ready: fetch('data/sig301.json').then(r => r.json()).then(o => Signals.init(o)).catch(() => {}),
  init(o) {
    this.groups = o.groups.slice();
    // Ks-Signale als eigene Gruppe (in der 301 eigenes Signalsystem), gleich nach den Vorsignalen. Lichtsignal immer zuerst.
    this.sigs = o.sigs.map(s => Object.assign({}, s, { g: s.k.startsWith('ks') ? 'Ks-Signale' : s.g, v: s.v.slice().sort((a, b) => (b.licht ? 1 : 0) - (a.licht ? 1 : 0)) }));
    if (!this.groups.includes('Ks-Signale')) this.groups.splice(Math.max(1, this.groups.indexOf('Vorsignale') + 1), 0, 'Ks-Signale');
    this.know = o.know || [];
    if (App.cur === 3) render(3, false);
  },
  img: (n) => `data/sig/${n}.png`,
  weak(k) { return Content.sigWeak.includes(k); },
  setWeak(k, on) { const w = Content.sigWeak, i = w.indexOf(k); if (on && i < 0) w.push(k); if (!on && i >= 0) w.splice(i, 1); Store.set('sigweak301', w); },
  toHome() { if (!this.run) this.view = 'home'; },
  openSig(s) { Object.assign(this, { cur: s, vi: 0, night: false, altI: -1, view: 'sig' }); },

  build(col) {
    if (this.run) return this.run.build(col);
    if (this.view === 'sig' && this.cur) this.detail(col); else if (this.view === 'know' && this.curKnow) this.knowPage(col); else this.home(col);
    stagger(col);
  },

  // ---------- Übersicht ----------
  home(col) {
    Help.ctx = null; this.view = 'home';
    col.append(titleRow('Signale'), h(`<div class="sgsub">${this.sigs.filter(s => !s.ms).length} Signale + ${this.sigs.filter(s => s.ms).length} Mastschilder · Bilder und Wortlaut aus der Ril 301</div>`));
    col.append(press(h(`<div class="glass sgquick" style="--r:22px"><span class="play">▶</span><div class="tx"><b>Wissen üben</b><span>10 Fragen aus der 301 – Lösung mit Wortlaut und Fundstelle</span></div></div>`), () => this.startQuiz(false)));
    const nw = Content.sigWeak.filter(k => this.sigs.some(s => s.k === k)).length;
    if (nw) { const m = mrow('Unsichere wiederholen', `${nw} Signal${nw === 1 ? '' : 'e'}, die du falsch hattest`, () => this.startQuiz(true), `<i class="dot" style="background:var(--yellow)"></i>`); m.classList.add('mt10'); col.append(m); }
    const f = field('Signal oder Begriff suchen', this.query); f.type = 'search'; f.classList.add('mt16');
    f.addEventListener('input', () => { this.query = f.value.trim().toLowerCase(); this.fillList(); });
    col.append(f);
    const r = h(`<div class="chips bleed sgch"></div>`);
    // Filter: nur Chips und Liste wechseln (wie Tasten & Melder), nicht die ganze Seite – wirkte abrupt (12.12.2026)
    const fillChips = () => { const x = r.scrollLeft; r.innerHTML = '';
      ['Alle', ...this.groups, 'Allgemeines'].forEach(g => r.append(chip(g === 'Nebensignale (Ne)' ? 'Ne-Signale' : g, g === this.grp, () => { if (g === this.grp) return; this.grp = g; fillChips(); this.refreshList(); })));
      r.scrollLeft = x; };
    fillChips();
    col.append(r);
    this.box = h(`<div></div>`); col.append(this.box); this.fillList();
    requestAnimationFrame(() => { const on = r.querySelector('.chip.on'); if (on) r.scrollLeft = Math.max(0, on.offsetLeft - 40); });
  },
  /* Liste weich wechseln (wie spurplan.js refresh) */
  refreshList() {
    const box = this.box; if (!box) return; if (reduce) return this.fillList();
    box.style.transition = 'opacity .12s, transform .12s'; box.style.opacity = 0; box.style.transform = 'translateY(4px)';
    clearTimeout(this._rt); this._rt = setTimeout(() => {
      this.fillList(); box.style.transition = 'none'; box.style.opacity = 1; box.style.transform = '';
      [...box.children].slice(0, 8).forEach((c, i) => { c.classList.remove('in2'); c.offsetWidth; c.classList.add('in2'); c.style.animationDelay = (i * 30) + 'ms'; });
    }, 120);
  },
  hit(s) { const q = this.query; return !q || `${s.n} ${s.m} ${s.x} ${s.g}`.toLowerCase().includes(q); },
  fillList() {
    const box = this.box; if (!box) return; box.innerHTML = ''; let any = false;
    for (const g of this.grp === 'Alle' ? this.groups : this.groups.filter(x => x === this.grp)) {
      const ss = this.sigs.filter(s => s.g === g && this.hit(s)); if (!ss.length) continue; any = true;
      box.append(sec(g)); const grid = h(`<div class="sggrid"></div>`); ss.forEach(s => grid.append(this.tile(s))); box.append(grid);
    }
    if (this.grp === 'Alle' || this.grp === 'Allgemeines') {
      const kk = this.know.filter(k => !this.query || `${k.t} ${k.x}`.toLowerCase().includes(this.query));
      if (kk.length) { any = true; box.append(sec('Allgemeines aus der 301')); kk.forEach(k => { const m = mrow(esc(k.t), esc(k.src), () => { this.curKnow = k; this.view = 'know'; render(3); }); m.classList.add('mb8'); box.append(m); }); }
    }
    if (!any) box.append(h(`<div class="nofind">Nichts gefunden. Anderes Wort probieren?</div>`));
  },
  tile(s) {
    return press(h(`<div class="glass sgtile" style="--r:20px"><div class="wimg"><img loading="lazy" decoding="async" src="${this.img(s.v[0].d)}" alt=""></div>
      <b class="${s.ms ? 'ms' : ''}">${esc(s.n)}</b><span>${esc(s.m)}</span>${this.weak(s.k) ? '<em>unsicher</em>' : ''}</div>`), () => { this.openSig(s); render(3); });
  },

  // ---------- Ein Signal ----------
  detail(col) {
    const s = this.cur, v = s.v[Math.max(0, Math.min(s.v.length - 1, this.vi))];
    Help.ctx = { kind: 'Signal', q: `Was bedeutet ${s.n}?`, a: s.m, ex: '', mn: '', ref: s.n };
    const top = h(`<div class="sgtop"><span style="flex:1"></span></div>`);
    top.prepend(chip('‹ Signale', false, () => { this.view = 'home'; render(3); }));
    let stage, im;
    // Tag/Nacht nur, wenn das Signal nachts wirklich anders aussieht (Lichtsignale sehen gleich aus)
    if (v.nt) top.append(chip(this.night ? '☾ Nacht' : '☀ Tag', this.night, () => {
      this.night = !this.night; this.altI = -1;
      if (reduce) return render(3, false);
      // weicher Übergang: Hintergrund dimmt, Bild blendet über, dann Seite (Texte) nachziehen
      stage.classList.toggle('dark', this.night);
      im.style.transition = 'opacity .2s, transform .2s'; im.style.opacity = 0; im.style.transform = 'scale(.96)';
      setTimeout(() => { im.src = this.img(this.night ? v.nt : v.d); im.style.transition = 'opacity .38s var(--ease), transform .38s var(--ease)'; im.style.opacity = 1; im.style.transform = '';
        setTimeout(() => render(3, false), 400); }, 200);
    }));
    col.append(top, h(`<div class="sgt">${esc(s.ms ? 'Mastschild' : s.n)}</div>`), h(`<div class="sgm">${esc(s.ms ? `${s.n} – ${s.m}` : s.m)}</div>`));
    const path = this.night && v.nt ? (this.altI >= 0 && this.altI < (v.ntalt || []).length ? this.img(v.ntalt[this.altI].i) : this.img(v.nt))
      : this.altI >= 0 && this.altI < (v.alt || []).length ? this.img(v.alt[this.altI].i) : this.img(v.d);
    let badge = this.night ? 'Nachtzeichen' : v.nt ? 'Tageszeichen' : v.l, hint = '', own = false;
    if (this.night && v.nt && v.ntown) { badge = 'Nachtzeichen · selbst erstellt'; own = true; hint = 'Die 301 hat für dieses Nachtzeichen kein Bild. Gezeichnet nach dem Wortlaut, im Stil der 301.'; }
    if (!this.night && v.licht && !v.nt) hint = 'Lichtsignale zeigen am Tag und in der Nacht dasselbe Signalbild (Ril 301.0003 Abschnitt 1 (2) a: „Lichtsignale mit ein oder zwei Lichtern als Tages- und Nachtzeichen“).';
    if (v.zg) { badge = v.l; hint = 'Zg 1: Tageszeichen „Kein besonderes Signal“. Die Nachtzeichen sind auch bei Tage zu führen (Ril 301.1101 Abschnitt 2 (4)).'; }
    if (v.ton) { badge = 'Hörsignal'; hint = 'Länge der Striche = Länge der Töne, Punkte = kurze Töne (Darstellung wie in der 301).'; }
    if (!hint && !v.nt && !v.licht && !v.ton && !v.zg && !s.ms && v.l === 'Formsignal') hint = 'Für dieses Signal gibt die 301 kein eigenes Nachtzeichen an.';
    stage = h(`<div class="sgstage${this.night ? ' dark' : ''}"><img src="${path}" alt=""><span class="sgbadge${own ? ' own' : ''}">${esc(badge)}</span></div>`);
    let zp = path; im = stage.querySelector('img'); stage.onclick = () => Zoom.open(zp, `${s.n} · ${badge}`);
    col.append(stage);
    /* Ohne eigenes Nachtzeichen (auch Lichtsignale) gibt es keinen Nacht-Modus – sonst bleibt der dunkle Hintergrund stehen */
    if (s.v.length > 1) { const seg = Seg(s.v.map(x => x.l), this.vi, (i) => { this.vi = i; this.altI = -1; if (!s.v[i].nt) this.night = false; render(3, false); }); seg.classList.add('mt12'); col.append(seg); }
    const list = this.night && v.nt ? (v.ntalt || []) : this.night ? [] : (v.alt || []);
    if (list.length) {
      const base = this.night && v.nt ? v.nt : v.d, r = h(`<div class="bleed sgalts"></div>`);
      /* Nur das große Bild und die Markierung tauschen – kein Neuaufbau der Seite (der ließ es flackern) */
      [{ i: base, c: 'Regelbild' }, ...list].forEach((al, j) => r.append(press(h(`<div class="${this.altI === j - 1 ? 'sgalt on' : 'glass sgalt'}" style="--r:16px"><div class="wimg"><img src="${this.img(al.i)}" alt=""></div><span>${esc(al.c)}</span></div>`),
        (el) => { this.altI = j - 1; zp = this.img(al.i); im.src = zp;
          [...r.children].forEach((t, k) => { t.classList.toggle('on', k === j); t.classList.toggle('glass', k !== j); }); })));
      col.append(r);
    }
    if (hint) col.append(h(`<div class="sghint">${esc(hint)}</div>`));
    const mode = this.night ? 'Nachtzeichen' : v.nt ? 'Tageszeichen' : v.l === 'Lichtsignal' ? 'Lichtsignal' : v.l === 'Formsignal' ? 'Formsignal' : '';
    if (s.x) { const w = this.wortlaut(s.x, s.src, 'Wortlaut', mode); w.classList.add('mt16'); col.append(w); }
    if (this.weak(s.k)) col.append(btn('Sitzt jetzt – nicht mehr unsicher', 'ghost mt14', () => { this.setWeak(s.k, false); render(3, false); }));
  },

  /* Wortlaut setzen: Zwischenüberschriften fett, Aufzählungen eingerückt, passende Zeilen (Tag/Nacht/Form/Licht) markiert */
  wortlaut(x, src, title, mode) {
    const keyRx = /^(Tageszeichen|Nachtzeichen|Formsignal|Lichtsignal|\(\d+\) (Formsignal|Lichtsignal|Tageszeichen))/, anyRx = /Tageszeichen|Nachtzeichen|Formsignal|Lichtsignal/;
    const p = panel(20); p.append(h(`<div class="wlt">${esc(title)}</div>`), h(`<div class="wls">📖 ${esc(src)}</div>`));
    let on = false;
    x.split('\n').filter(l => l.trim()).forEach(l => {
      if (anyRx.test(l) && l.length < 70) on = !!mode && l.includes(mode);
      else if (/^\(\d+\)/.test(l) && !/Formsignal|Lichtsignal|Tageszeichen/.test(l)) on = false;
      const self = mode && l.includes(mode + ':') && l.length > mode.length + 3, hl = on || self;
      const key = keyRx.test(l) && l.length < 60, li = /^(- |[a-z]\) )/.test(l);
      p.append(h(`<div class="wl${hl ? ' hl' : ''}${key ? ' key' : ''}"><i></i><span${li ? ' class="li"' : ''}>${esc(l)}</span></div>`));
    });
    return p;
  },

  knowPage(col) {
    const k = this.curKnow; Help.ctx = null;
    const b = chip('‹ Signale', false, () => { this.view = 'home'; render(3); }); b.classList.add('sgback');
    col.append(b, h(`<div class="knt">${esc(k.t)}</div>`), this.wortlaut(k.x, k.src, 'Wortlaut', ''));
  },

  // ---------- Wissen: Fragen aus der 301 ----------
  kindOf(s) {
    const f = s.v.some(v => !v.licht && !v.ton && /Form|Scheibe|Tafel|Zeichen|Fahne|Mastschild/.test(v.l)), l = s.v.some(v => v.licht), hh = s.v.some(v => v.l === 'Handsignal'), t = s.v.some(v => v.ton);
    return hh && t ? 'Handsignal und Hörsignal' : t ? 'Nur Hörsignal' : hh ? 'Handsignal' : f && l ? 'Formsignal und Lichtsignal' : l ? 'Nur Lichtsignal' : 'Nur Formsignal (Tafel/Scheibe)';
  },
  nightText(s) { const m = s.x.match(/Nachtzeichen:?\s*\n?([^\n]+)/); return m ? m[1] : null; },
  descRx: /\(2\)[^\n]*\n?(?:Tageszeichen:\s*\n?|Formsignal:\s*\n?|Lichtsignal:\s*\n?)?([^\n]+)/,
  makeQ(s, all, type) {
    const mark = (ok) => this.setWeak(s.k, !ok);
    // Ablenker: nie dieselbe Bedeutung (Hp 1 und Ks 1 bedeuten beide „Fahrt.“) – sonst wären zwei Antworten richtig
    const others = (n) => { const seen = new Set([s.m]); return shuffle(all.filter(x => x !== s)).filter(x => !seen.has(x.m) && seen.add(x.m)).slice(0, n); };
    const sol = `So steht es in der 301: (1) ${s.m}  · 📖 ${s.src}`;
    if (type === 'night') {
      const zv = s.v.find(v => v.nt); if (!zv) return null;
      const o = shuffle(all.filter(x => x !== s && x.v.some(v => v.nt))).slice(0, 3); if (o.length < 3) return null;
      const opts = shuffle(o.concat(s));
      return { q: `Welches Bild ist das Nachtzeichen von ${s.n}?`, o: opts.map(x => x.n), r: opts.indexOf(s), e: `Nachtzeichen von ${s.n}: ${this.nightText(s) || 'siehe Bild'}  · 📖 ${s.src}`,
        ref: s.n, grp: 'Signale', oImg: opts.map(x => `sig/${x === s ? zv.nt : x.v.find(v => v.nt).nt}.png`), onAns: mark };
    }
    if (type === 'pic') { const opts = shuffle(others(3).concat(s));
      return { q: 'Welches Signal ist das?', o: opts.map(x => x.n), r: opts.indexOf(s), e: `Das ist ${s.n}. ${sol}`, ref: s.n, grp: 'Signale', img: `sig/${s.v[0].d}.png`, onAns: mark }; }
    if (type === 'kind') {
      if (s.k.startsWith('zg') || s.k.startsWith('fz')) return null;
      const all6 = ['Nur Formsignal (Tafel/Scheibe)', 'Nur Lichtsignal', 'Formsignal und Lichtsignal', 'Handsignal und Hörsignal', 'Nur Hörsignal', 'Handsignal'];
      const k = this.kindOf(s), opts = shuffle(shuffle(all6.filter(x => x !== k)).slice(0, 3).concat(k));
      return { q: `Gibt es ${s.n} als Formsignal, als Lichtsignal oder als beides?`, o: opts, r: opts.indexOf(k), e: `${s.n}: ${k} (so in der 301 abgebildet)  · 📖 ${s.src}`, ref: s.n, grp: 'Signale', onAns: mark };
    }
    if (type === 'desc') {
      const m = s.x.match(this.descRx), d = m && m[1].length > 12 ? m[1] : null; if (!d) return null;
      const fake = [...new Set(others(3).map(x => { const mm = x.x.match(this.descRx); return mm && mm[1].length > 12 && mm[1] !== d ? mm[1] : null; }).filter(Boolean))];
      if (fake.length < 2) return null;
      const opts = shuffle(fake.concat(d));
      return { q: `Wie beschreibt die 301 das Signal ${s.n}?`, o: opts, r: opts.indexOf(d), e: `Wortlaut der 301 zu ${s.n}: „${d}“  · 📖 ${s.src}`, ref: s.n, grp: 'Signale', onAns: mark };
    }
    const opts = shuffle(others(3).concat(s));
    return { q: `Was bedeutet ${s.n}?`, o: opts.map(x => x.m), r: opts.indexOf(s), e: sol, ref: s.n, grp: 'Signale', img: `sig/${s.v[0].d}.png`, onAns: mark };
  },
  /* n Fragen; nur Unsichere oder alle Signale (ohne Mastschilder) */
  questions(n, weakOnly) {
    const all = this.sigs.filter(s => !s.ms && s.m), pool = weakOnly ? all.filter(s => this.weak(s.k)) : all;
    if (!pool.length) return [];
    const types = ['mean', 'pic', 'night', 'kind', 'desc'], out = []; let prev = null, guard = 0;
    while (out.length < n && guard++ < n * 20) {
      const s = pool[Math.floor(Math.random() * pool.length)]; if (pool.length > 1 && s === prev) continue;
      const q = this.makeQ(s, all, types[Math.floor(Math.random() * types.length)]); if (q) { out.push(q); prev = s; }
    }
    return out;
  },
  startQuiz(weak) {
    const qs = this.questions(10, weak);
    if (!qs.length) return toast('Gerade ist kein Signal unsicher – stark!');
    this.run = new Runner(qs, weak ? 'Unsichere Signale' : 'Signale · Wissen', () => { this.run = null; render(3); });
    if (App.cur === 3) render(3); else go(3);
  },
  /* Von der Startseite: Unsichere üben */
  startWeak() { this.startQuiz(true); },
};
App.pages[3] = Signals;

/* ---------- Bild groß zeigen (Pics.zoom): zwei Finger oder doppelt tippen zum Vergrößern, einmal tippen schließt ---------- */
const Zoom = {
  open(src, title, sub = '') {
    const ov = h(`<div class="zoomov"><div class="zstage"><img src="${esc(src)}" alt=""></div><div class="zbar"><div class="tx"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}<span>Zwei Finger oder doppelt tippen zum Vergrößern · einmal tippen schließt</span></div></div></div>`);
    document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
    const st = ov.firstChild, im = st.firstChild; let s = 1, x = 0, y = 0, anim = false;
    const paint = () => { im.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
    const clamp = () => { const r = st.getBoundingClientRect(), mx = Math.max(0, (im.offsetWidth * s - r.width) / 2), my = Math.max(0, (im.offsetHeight * s - r.height) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
    const to = (ns, nx, ny) => { anim = true; im.style.transition = 'transform .35s var(--ease)'; s = ns; x = nx; y = ny; clamp(); paint(); setTimeout(() => { im.style.transition = ''; anim = false; }, 360); };
    const close = () => { if (Zoom.cur === close) Zoom.cur = null; ov.classList.remove('on'); setTimeout(() => ov.remove(), 220); };
    Zoom.cur = close;   // Zurück-Wischen/Escape schließt erst das große Bild (App.back)
    const pts = new Map(); let d0 = 0, s0 = 1, moved = false, lastTap = 0, tapT = 0, px = 0, py = 0;
    st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false; px = e.clientX; py = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); s0 = s; } });
    st.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId) || anim) return; const p = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; s = Math.max(1, Math.min(6, s0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / d0)); moved = true; clamp(); paint(); }
      else if (Math.hypot(e.clientX - px, e.clientY - py) > 8) { moved = true; if (s > 1) { x += e.clientX - p[0]; y += e.clientY - p[1]; clamp(); paint(); } } });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size || moved) return;
      const now = Date.now();
      if (now - lastTap < 300) { clearTimeout(tapT); lastTap = 0; const r = st.getBoundingClientRect(), cx = e.clientX - r.left - r.width / 2, cy = e.clientY - r.top - r.height / 2;
        if (s > 1.05) to(1, 0, 0); else to(2.5, -cx * 1.5, -cy * 1.5); }
      else { lastTap = now; tapT = setTimeout(close, 300); } };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
    st.addEventListener('wheel', (e) => { e.preventDefault(); s = Math.max(1, Math.min(6, s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); clamp(); paint(); }, { passive: false });
  },
};
