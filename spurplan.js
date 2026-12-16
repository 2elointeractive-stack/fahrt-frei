/* Spurplan: Tasten & Melder (SpurplanPage.kt, Daten data/tm.json).
   Ein Bild aus der Tasten-Tabelle = eine Lerneinheit mit allen Tasten/Meldern darauf; ohne Bild = einzeln.
   Erklärt wird nur, was in den Richtlinien 482.9009, 482.9021 und 482.6201 steht (mit Fundstelle). */
'use strict';

const Spurplan = (() => {
  const S = {
    groups: [], items: [], byKey: new Map(), units: [], uOf: new Map(), bildInfo: {},
    view: 'home', filter: 'alle', query: '', gf: 'alle', pt: 'alle', cur: null, focusId: null, trail: [], from: 'list', idx: 0, hide: false, run: null, box: null,
  };
  const GB_IDS = new Set(['BfT', 'BlPrT']);
  const PARTS = [['aussen', 'Außentasten', 'Gruppentastenblöcke am oberen Rand des Stelltisches'], ['gb', 'Gleisbild', 'Tischfelder und Tasten/Melder im Gleisbild']];
  const KURZ = { strom: 'Stromversorgung', block: 'Streckenblock', bue: 'Bahnübergänge', fs: 'Fahrstraßen', sig: 'Signale', w: 'Weichen', gfm: 'Gleisfreimeldung', bf: 'Bahnhof' };
  const KNAME = { T: 'Taste', M: 'Melder', Z: 'Zählwerk', S: 'Schlüsselschalter' };
  const FARBE = { Gelb: '#ffd23a', Rot: '#ff4a4a', Grün: '#3ad06a', Weiß: '#f4f6fa', Blau: '#4a8cff' };
  const FILTERS = [['alle', 'Alle'], ['T', 'Tasten'], ['M', 'Melder'], ['Z', 'Zählwerke']];
  const dunkelG = (g) => ['block', 'tisch', 'bf', 'strom'].includes(g.g);
  const spOk = () => new Set(Store.get('spok', []));
  const setOk = (id, on) => { const s = spOk(); if (on) s.add(id); else s.delete(id); Store.set('spok', [...s]); };

  S.ready = fetch('data/tm.json').then(r => r.json()).then(o => {
    S.groups = o.groups;
    S.items = o.items.map(t => ({ id: t.id, a: t.a, n: t.n, n482: t.n482 || '', k: t.k, g: t.g, bed: t.bed || [], bt: t.bt || '', was: t.was || '', wasQ: t.wasQ || '',
      st: (t.st || []).map(x => ({ farbe: x[0], licht: x[1] || '', was: x[2] || '', q: x[3] || '' })), zw: t.zw || '', tab: t.tab || '', hin: t.hin || [], rl: t.rl || [], achtung: t.achtung || '',
      alias: t.alias || [], vars: (t.var || []).map(v => ({ w: v.w, k: v.k, r: v.r || '', s: v.s || '', p: v.p || 0 })), src: (t.src || []).map(s => ({ r: s.r, p: s.p || 0, n: s.n || '' })),
      img: t.img || '', imgS: t.imgS || '', ks: t.ks || [], p: t.p || 0 }));
    S.items.forEach(t => [t.a, ...t.alias].forEach(k => { if (!S.byKey.has(k)) S.byKey.set(k, t); }));
    // Einheiten: alle Einträge mit demselben Bild gehören zusammen
    const m = new Map(), mk = (k, img) => { if (!m.has(k)) m.set(k, { key: k, img, items: [], auch: [], feldT: null, feldG: null, info: [] }); return m.get(k); };
    S.items.forEach(t => mk(t.img || '#' + t.id, t.img).items.push(t));
    const felder = o.felder || {};
    Object.keys(felder).forEach(k => mk(k, k));   // Tischfelder auch ohne eigene Einträge
    S.units = [...m.values()]; S.units.forEach(u => u.items.forEach(t => S.uOf.set(t.id, u)));
    const byId = (id) => S.items.find(x => x.id === id);
    const ba = o.bildAuch || {};
    S.units.forEach(u => { if (u.img) u.auch = (ba[u.img] || []).map(byId).filter(Boolean); });
    S.units.forEach(u => { const f = felder[u.img]; if (f) { u.feldT = f.t; u.feldG = f.g; u.info = f.info || []; u.auch = (f.auch || []).map(byId).filter(Boolean); } });
    S.bildInfo = o.bildInfo || {};
    if (App.cur === 4) render(4, false);
    else if (typeof SEARCH !== 'undefined' && App.cur === SEARCH) SearchPage.fill(false);   // nur die Treffer neu (Tastatur bleibt offen)
  }).catch(() => {});

  const feld = (u) => u.feldT != null;
  const title = (u) => u.feldT ?? u.items.map(t => t.a).join(' · ');
  const grp = (g) => S.groups.find(x => x.g === g) || S.groups[S.groups.length - 1] || { g: 'tisch', t: '', c: '#888' };
  const ug = (u) => grp(u.feldG || (u.items[0] && u.items[0].g) || 'tisch');
  const partOf = (u) => feld(u) || u.items.every(t => t.g === 'tisch' || GB_IDS.has(t.id)) ? 'gb' : 'aussen';

  // ---------- Bausteine ----------
  /* Tastenkappe: Gruppenfarbe; Feldtasten (im Gleisbild) hell mit Rand */
  function keycap(ab, big) {
    const t = S.byKey.get(ab), g = t ? grp(t.g) : null, fd = !g || g.g === 'tisch', light = g && g.g === 'bue';
    return h(`<span class="kcap${big ? ' big' : ''}${fd ? ' feld' : ''}" style="${fd ? '' : `background:${g.c};`}color:${fd || light ? '#1e222a' : '#fff'}">${esc(ab)}</span>`);
  }
  const combo = (keys) => { const f = h(`<div class="kflow"></div>`); keys.forEach((k, i) => { if (i) f.append(h(`<span class="kplus">+</span>`)); f.append(keycap(k)); }); return f; };
  /* Melder-Lampe: Ruhelicht = voller Punkt; Blinklicht = Punkt geht an/aus + gestrichelter Kranz; Dunkel = leerer Ring */
  function lamp(farbe, licht, size = 18) {
    const c = FARBE[farbe] || '#888', mode = farbe === 'Dunkel' ? 0 : licht === 'Blinklicht' ? 2 : 1, r = 50;
    const inner = mode === 0 ? `<circle cx="50" cy="50" r="${r * .62}" fill="none" stroke="#787e8a" stroke-width="${r * .18}"/>`
      : mode === 1 ? `<circle cx="50" cy="50" r="${r * .72}" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width="${r * .08}"/>`
      : `<circle cx="50" cy="50" r="${r * .9}" fill="none" stroke="${c}" stroke-width="${r * .14}" stroke-dasharray="${r * .32} ${r * .26}"/><circle class="blink" cx="50" cy="50" r="${r * .55}" fill="${c}"/><circle cx="50" cy="50" r="${r * .55}" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="${r * .07}"/>`;
    return h(`<svg class="lamp" width="${size}" height="${size}" viewBox="0 0 100 100">${inner}</svg>`);
  }
  /* Schild „LEUCHTET · Ruhelicht“ / „BLINKT · Blinklicht“ / „AUS“ */
  function lichtTag(farbe, licht) {
    const c = FARBE[farbe] || 'var(--muted)';
    const [txt, full] = farbe === 'Dunkel' ? ['AUS', false] : licht === 'Blinklicht' ? ['BLINKT · Blinklicht', true] : licht === 'Ruhelicht' || licht === 'leuchtet' ? ['LEUCHTET · Ruhelicht', false] : ['', false];
    if (!txt) return h(`<span hidden></span>`);
    const st = full ? `background:${c};color:#14161c` : farbe === 'Dunkel' ? 'background:rgba(var(--fg),.1);color:var(--muted)' : `background:rgba(var(--fg),.1);color:${c};box-shadow:inset 0 0 0 1px ${c}59`;
    return h(`<span class="ltag" style="${st}">${txt}</span>`);
  }
  /* Ein-, Zwei- oder Dreitastenbedienung aus dem Text der Tabelle (nur wenn dort genannt) */
  function bedArt(t) {
    const s = ((t.vars[0] && t.vars[0].w) || '') + ' ' + t.bt;
    return s.includes('Dreitasten') ? [3, 'Dreitastenbedienung'] : s.includes('Zweitasten') ? [2, 'Zweitastenbedienung'] : s.includes('Eintasten') ? [1, 'Eintastenbedienung'] : null;
  }
  const bedBadge = (n, txt, c) => h(`<div class="bedb" style="--c:${c}"><span>${[0, 1, 2].map(i => `<i style="opacity:${i < n ? 1 : .25}"></i>`).join('')}</span><b>${esc(txt)}</b></div>`);
  /* Bild aus der Tasten-Tabelle: ganz zeigen (nicht beschnitten), antippen = groß */
  const origPic = (u, ht) => press(h(`<div class="opic" style="height:${ht}px"><img src="data/tab/${esc(u.img)}" alt="" decoding="async"></div>`),
    () => Zoom.open(`data/tab/${u.img}`, title(u), feld(u) ? 'Stelltisch Kleinstadt' : u.items[0].imgS));
  function sym(t) {
    if (t.k === 'M') { const s = t.st.find(x => x.licht === 'Blinklicht') || t.st.find(x => x.farbe !== 'Dunkel'); return lamp(s ? s.farbe : 'Dunkel', s ? s.licht : '', 22); }
    if (t.k === 'Z') return h(`<span class="zw">00000</span>`);
    if (t.k === 'S') return h(`<span class="sch">⚿</span>`);
    const g = grp(t.g); return h(`<span class="tsym" style="background:${g.g === 'tisch' ? '#f6f7fa' : g.c}"></span>`);
  }
  const symBox = (t) => { const b = h(`<div class="symb"></div>`); b.append(sym(t)); return b; };
  /* Kleines Vorschaubild einer Einheit (Bild oder Symbol). In der Liste blinkt nichts: Melder ohne Bild = grauer Ring. */
  /* Breite Bilder (Seitenverhältnis ab 2,2, z. B. KZT, ZHT): gleiches Feld wie alle (Text-Flucht bleibt), darin ein mittiger
     Ausschnitt, mindestens 7/9 der Innenhöhe hoch (28 px), links und rechts gleich beschnitten (wie Android). Volles Bild: Detailseite. */
  function thumb(u, calm, w = 56, ht = 42) {
    if (u.img) { const b = h(`<div class="thb" style="width:${w}px;height:${ht}px"><img src="data/tab/${esc(u.img)}" alt="" loading="lazy" decoding="async"></div>`), im = b.firstChild;
      const fit = () => { if (!im.naturalHeight || im.naturalWidth / im.naturalHeight < 2.2) return;
        b.classList.add('wide'); im.style.cssText = `width:${w - 6}px;height:${Math.max(Math.round((w - 6) * im.naturalHeight / im.naturalWidth), Math.round((ht - 6) * 7 / 9))}px;max-width:none;object-fit:cover;object-position:center`; };
      if (im.complete) fit(); else im.addEventListener('load', fit, { once: true });
      return b; }
    const t = u.items[0], b = h(`<div class="thb sym" style="width:${w}px;height:${ht}px"></div>`);
    b.append(calm && t.k === 'M' ? lamp('Dunkel', '', 22) : symBox(t)); return b;
  }
  const cite = (s) => h(`<div class="cite">📖 ${esc(s)}</div>`);
  const subT = (c, t) => c.append(h(`<div class="spsub">${esc(t.toUpperCase())}</div>`));
  const warn = (col, html) => h(`<div class="spwarn" style="--c:${col}">${html}</div>`);
  const learnSet = () => S.items.filter(t => t.k === 'T' && t.id === t.a && (t.was || t.bed.length > 1 || t.vars.length) && S.items.filter(x => x.a === t.a).length === 1);

  // ---------- Übersicht ----------
  function home(col) {
    Help.ctx = null;
    col.append(titleRow('Spurplan'));
    const nT = S.items.filter(t => t.k === 'T').length, nM = S.items.filter(t => t.k === 'M').length, nZ = S.items.filter(t => t.k === 'Z').length;
    // kurze Zeile statt Absatz (15.12.2026); die Fundstelle steht an jeder Taste selbst
    col.append(h(`<div class="spintro">${nT} Tasten · ${nM} Melder · ${nZ} Zählwerke</div>`));
    // Taste des Tages: jeden Tag eine andere, bevorzugt eine, die noch nicht sitzt
    const keys = learnSet(), ok = spOk();
    if (keys.length) {
      const day = Math.floor(today0().getTime() / 864e5), open = keys.filter(t => !ok.has(t.id)), pool = open.length ? open : keys;
      // fest am Tag: ab der Tagesstelle die nächste offene Taste (wie Android)
      const st = floorMod(day, keys.length), k = keys.map((_, i) => keys[(st + i) % keys.length]).find(t => pool.includes(t)) || keys[st], n = keys.filter(t => ok.has(t.id)).length, N = keys.length;
      const card = h(`<div class="glass padc tday" style="--r:24px"><div class="trow1"><div class="tx"><div class="kick2">TASTE DES TAGES</div><b>${esc(k.n)}</b></div></div>
        ${k.was ? `<p>${esc(k.was)}</p>` : ''}<div class="tprog"><span>${n} von ${N} Tasten sitzen</span><b>${Math.round(n * 100 / N)} %</b></div><div class="pbar"><i style="width:${n * 100 / N}%;background:var(--green)"></i></div></div>`);
      card.firstChild.prepend(keycap(k.a));
      col.append(press(card, () => openItem(k)));
    }
    // Lernen: Karten und Abfragen in einer Karte (15.12.2026)
    const learn = h(`<div class="glass padc splearn" style="--r:22px"><div class="sprw"><div class="tx"><b>Tasten lernen</b><span>Abkürzung vorne, umdrehen: Name, Bedienung, Wirkung</span></div></div><div class="row2"></div></div>`);
    learn.firstChild.prepend(keycap('WGT'));
    learn.lastChild.append(btn(keys.length ? `${keys.length} Karten` : 'Karten', '', () => { S.idx = 0; S.view = 'cards'; render(4); }), btn('Abfragen', 'ghost', () => startQuiz()));
    if (keys.length && col.lastChild) col.lastChild.classList.add('mb10');
    col.append(learn);
    // Nachschlagen: beide Listen direkt zusammen
    const look = glassList();
    look.append(listRow(leadIcon(ICO.KEYS),'Alle Tasten &amp; Melder', 'Außentasten und Gleisbild, nach Farbe filtern', () => { S.view = 'list'; render(4); }),
      listRow(leadIcon(ICO.SHAPES), 'Lageplan- und Verschlussplansymbole', '150 Symbole aus Modul 4 Anlage 2', () => SymWeb.open(), null, 2));
    col.append(h(`<div class="sec s16">Nachschlagen</div>`), look);
  }

  // ---------- Liste: ein Bild = eine Zeile, nur Bild und Abkürzungen ----------
  function list(col) {
    Help.ctx = null;
    col.append(chip('‹ Spurplan', false, () => { S.view = 'home'; render(4); }), h(`<div class="sph1">Tasten &amp; Melder</div>`));
    col.firstChild.classList.add('sgback');
    const f = field('Abkürzung oder Name, z. B. ErsGT, Weiche', S.query); f.type = 'search'; f.enterKeyHint = 'search';
    f.addEventListener('input', () => { S.query = f.value; fill(); });
    col.append(f);
    const r = h(`<div class="flow spchips"></div>`); chips(r); col.append(r);
    S.box = h(`<div class="splist"></div>`); col.append(S.box); fill();
  }
  /* Art, Teil und Bereich in den Gruppentasten-Farben vom Stelltisch. Nochmal tippen hebt Teil/Bereich auf, „Alle“ setzt alles zurück. */
  function chips(r) {
    r.innerHTML = '';
    const tap = (f) => () => { f(); chips(r); refresh(); };
    FILTERS.forEach(([k, l]) => r.append(chip(l, k === S.filter && (k !== 'alle' || (S.gf === 'alle' && S.pt === 'alle')), tap(() => { S.filter = k; if (k === 'alle') { S.gf = 'alle'; S.pt = 'alle'; } }))));
    PARTS.forEach(([k, l]) => r.append(chip(l, S.pt === k, tap(() => { S.pt = S.pt === k ? 'alle' : k; }))));
    S.groups.filter(g => g.g !== 'tisch').forEach(g => {
      const on = S.gf === g.g, dark = ['block', 'bf'].includes(g.g);
      const ch = chip(KURZ[g.g] || g.t, false, tap(() => { S.gf = S.gf === g.g ? 'alle' : g.g; }));
      if (on) { ch.style.background = g.c; ch.style.color = ['bue', 'strom'].includes(g.g) ? '#1e222a' : '#fff'; ch.style.fontWeight = '700'; ch.style.boxShadow = dark ? 'inset 0 0 0 1px rgba(var(--fg),.35)' : 'none'; }
      // nicht gewählt: Hauch der Gruppenfarbe + kräftigerer Rand („ein Tick mehr Farbe“, 12.12.2026; vorher nur Rand 60 %)
      else { ch.style.background = `color-mix(in srgb,${g.c} 12%,transparent)`; ch.style.boxShadow = `inset 0 0 0 1px color-mix(in srgb,${g.c} 75%,transparent)`; ch.prepend(h(`<i class="gsq" style="background:${g.c};${dark ? 'box-shadow:inset 0 0 0 1px rgba(var(--fg),.4)' : ''}"></i>`)); }
      r.append(ch);
    });
  }
  /* Liste weich wechseln: kurz ausblenden, neu füllen, Gruppen gestaffelt mit Feder-Kurve herein */
  function refresh() {
    const box = S.box; if (!box) return;
    if (reduce) return fill();
    box.style.transition = 'opacity .12s, transform .12s'; box.style.opacity = 0; box.style.transform = 'translateY(4px)';
    clearTimeout(refresh.t); refresh.t = setTimeout(() => {
      fill(); box.style.transition = 'none'; box.style.opacity = 1; box.style.transform = '';
      [...box.children].slice(0, 10).forEach((c, i) => { c.classList.remove('in2'); c.offsetWidth; c.classList.add('in2'); c.style.animationDelay = (i * 30) + 'ms'; });
    }, 120);
  }
  function match(t) {
    if (['T', 'M', 'Z'].includes(S.filter) && t.k !== S.filter && !(S.filter === 'T' && t.k === 'S')) return false;
    const q = fold(S.query.trim()); if (!q) return true;
    return [t.a, t.n, t.n482, t.tab, ...t.alias].some(x => fold(x).includes(q));
  }
  function matchU(u) {
    if (u.items.some(match)) return true;
    if (!feld(u)) return false;
    const q = fold(S.query.trim());
    if (q && fold(title(u)).includes(q)) return S.filter === 'alle' || u.auch.some(t => t.k === S.filter);
    return u.auch.some(match) && (q || !u.items.length);
  }
  function fill() {
    const box = S.box; if (!box) return; box.innerHTML = '';
    const q = fold(S.query.trim()); let any = false;
    PARTS.forEach(([p, pl, pd]) => { if (S.pt !== 'alle' && S.pt !== p) return; let first = true;
      S.groups.forEach(g => {
        if (S.gf !== 'alle' && S.gf !== g.g) return;
        let L = S.units.filter(u => ug(u).g === g.g && partOf(u) === p && matchU(u)); if (!L.length) return;
        if (q) L = L.slice().sort((a, b) => (b.items.some(t => fold(t.a) === q) ? 1 : 0) - (a.items.some(t => fold(t.a) === q) ? 1 : 0));
        any = true;
        if (first) { first = false; box.append(h(`<div class="sppart"><hr><b>${pl}</b><span>${pd}</span></div>`)); }
        box.append(h(`<div class="spgh"><i style="background:${g.c};${['block', 'bf'].includes(g.g) ? 'box-shadow:inset 0 0 0 1px rgba(var(--fg),.35)' : ''}"></i>${esc((g.g === 'tisch' ? 'Weitere im Gleisbild' : g.t).toUpperCase())}  ${L.length}</div>`));
        const card = h(`<div class="glass splcard" style="--r:20px"></div>`);
        L.forEach((u, i) => {
          if (i) card.append(h(`<i class="spdiv"></i>`));
          const row = h(`<div class="sprow"><b>${esc(title(u))}</b><span class="gt">›</span></div>`);
          row.prepend(thumb(u, true));
          card.append(press(row, () => openUnit(u, null)));
        });
        box.append(card);
      }); });
    if (!any) box.append(emptyCard('Nichts gefunden. Versuch es mit einem Teil des Namens, z. B. „Weiche“ oder „Hilfs“.'));
  }

  // ---------- Eine Einheit ----------
  function openItem(t) { const u = S.uOf.get(t.id); if (u) openUnit(u, t.id); }
  function openUnit(u, focus) {
    if (S.view === 'item') { if (S.cur && S.cur !== u) S.trail.push(S.cur); } else { S.trail = []; S.from = S.view; }
    S.cur = u; S.focusId = focus; S.view = 'item'; render(4);
  }
  function back() {
    if (S.view === 'item') { if (S.trail.length) { S.cur = S.trail.pop(); S.focusId = null; } else S.view = S.from; render(4); }
    else { S.view = 'home'; render(4); }
  }
  function scrollToEl(v) { const pg = v.closest('.page'); if (!pg) return; const y = v.getBoundingClientRect().top - pg.getBoundingClientRect().top + pg.scrollTop - 70; pg.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' }); }
  function unitPage(col) {
    const u = S.cur; if (!u) { S.view = 'home'; return home(col); }
    const ft = u.items.find(t => t.id === S.focusId) || u.items[0];
    Help.ctx = ft ? { kind: `Spurplan · ${KNAME[ft.k]}`, q: `Was ist ${ft.a}?`, a: `${ft.a} = ${ft.n}` + (ft.was ? `. ${ft.was}` : ''), ex: '', mn: '', ref: ft.n } : null;
    const lb = S.trail.length ? (feld(S.trail[S.trail.length - 1]) ? title(S.trail[S.trail.length - 1]) : S.trail[S.trail.length - 1].items[0].a) : 'Zurück';
    const b = chip('‹ ' + lb, false, back); b.classList.add('sgback'); col.append(b);
    const blocks = new Map();
    const hero = panel(22);
    hero.append(h(`<div class="sphero${u.items.length > 3 && !feld(u) ? ' small' : ''}">${esc(title(u))}</div>`),
      h(`<div class="spsubt">${esc(feld(u) ? 'Tischfeld · Stelltisch Kleinstadt' : u.img ? u.items[0].imgS : ug(u).t)}</div>`));
    if (u.img) { const p = origPic(u, ['p001_12.png', 'p002_16.png', 'p001_16.png', 'kls_zentralblock.png'].includes(u.img) ? 260 : feld(u) ? 200 : 170); p.classList.add('mt14'); hero.append(p); }
    if (u.items.length > 2) { const f = h(`<div class="flow mt12"></div>`); u.items.forEach(t => f.append(chip(t.a, false, () => { const v = blocks.get(t.id); if (v) scrollToEl(v); }))); hero.append(f); }
    if (u.auch.length) {
      hero.append(h(`<div class="spauch">Auch auf dem Bild:</div>`));
      const f = h(`<div class="flow"></div>`); u.auch.forEach(x => f.append(chip(x.a === x.n ? `${x.a} ›` : `${x.a}  ${x.n} ›`, false, () => openItem(x)))); hero.append(f);
    }
    col.append(hero);
    if (u.items.some(t => t.st.length)) {
      const lg = h(`<div class="splegend"></div>`);
      [['Weiß', 'Ruhelicht', 'leuchtet = Ruhelicht'], ['Weiß', 'Blinklicht', 'blinkt = Blinklicht'], ['Dunkel', '', 'dunkel = aus']].forEach(([f, l, s]) => { const r = h(`<span>${esc(s)}</span>`); r.prepend(lamp(f, l, 16)); lg.append(r); });
      col.append(lg);
    }
    if (u.info.length) {
      const rx = /^([\s\S]*)\s\(((?:Ril|Stelltisch)[^)]*)\)\s*$/, p = panel(22);
      p.append(h(`<div class="spsub2">ZU DIESEM TISCHFELD</div>`));
      u.info.forEach(x => { const m = x.match(rx); p.append(h(`<i class="sphr"></i>`), h(`<div class="sptxt">${esc(m ? m[1] : x)}</div>`), cite(m ? m[2] : 'Stelltisch Kleinstadt')); });
      col.append(p);
    }
    const bi = S.bildInfo[u.img];
    if (bi) {
      const red = '#ff4a4a', p = panel(22);
      p.append(h(`<div class="spsub2">${esc((bi.titel || '').toUpperCase())}</div>`));
      (bi.zeilen || []).forEach(z => {
        const b2 = z[1] || '';
        p.append(h(`<i class="sphr"></i>`), h(`<div class="spbi"><div><span class="ltag" style="background:${red};color:#14161c">${esc(z[0] || '')} blinkt</span><span class="ltag" style="background:rgba(var(--fg),.1);color:${red};box-shadow:inset 0 0 0 1px ${red}59">${esc(b2)} ${b2.includes('+') ? 'leuchten' : 'leuchtet'}</span></div><p>${esc(z[2] || '')}</p></div>`));
      });
      if (bi.fuss) p.append(h(`<div class="spfuss">${esc(bi.fuss)}</div>`));
      if (bi.q) p.append(cite(bi.q));
      col.append(p);
    }
    u.items.forEach(t => { const v = block(t, u); blocks.set(t.id, v); col.append(v); });
    [...col.children].slice(1).forEach(c => c.classList.add('mb12'));
    if (S.focusId && u.items.length > 1 && S.focusId !== u.items[0].id) { const v = blocks.get(S.focusId); if (v) setTimeout(() => scrollToEl(v), 450); }
  }

  /* Alles zu einer Taste / einem Melder – nur Inhalte mit Fundstelle in der Richtlinie */
  function block(t, u) {
    const g = grp(t.g), gc = dunkelG(g) ? '#5b8cff' : g.c, c = h(`<div class="spbody"></div>`);
    const rn = t.n482 && t.n482 !== t.n ? t.n482 : '', vz = [...new Set(t.src.map(s => s.r))].join(', ');
    const head = h(`<div class="sphead"><div class="lead"></div><div class="tx"><b>${esc(t.a)}</b><div class="nm">${esc(t.n)}</div><span>${esc(KNAME[t.k] + (rn ? ` · in der Ril: „${rn}“` : ''))}</span></div></div>`);
    head.firstChild.append(t.k === 'T' ? keycap(t.a) : sym(t));
    if (vz) head.lastChild.append(cite('Abkürzungsverzeichnis ' + vz));
    c.append(head);
    if (t.achtung) c.append(warn('#ff4a4a', `<b>Achtung, Unterschied zur Richtlinie:</b> ${esc(t.achtung)}`));
    const ba = bedArt(t);
    if (t.vars.length) {
      subT(c, 'Bedienung'); if (ba) c.append(bedBadge(ba[0], ba[1], gc));
      t.vars.forEach((v, i) => { if (i) c.append(h(`<i class="sphr"></i>`)); c.append(h(`<div class="spvw">${esc(v.w)}</div>`), combo(v.k)); if (v.r) c.append(cite(`${v.r} ${v.s}`.trim())); });
      c.append(h(`<div class="spnote">Die Tasten werden gemeinsam bedient.</div>`));
    } else if (t.bed.length || t.bt) {
      subT(c, 'Bedienung'); if (ba) c.append(bedBadge(ba[0], ba[1], gc));
      if (t.bed.length) c.append(combo(t.bed));
      if (t.bt && !(ba && t.bt === ba[1])) c.append(h(`<div class="spbt${t.bed.length ? ' mt8' : ''}">${esc(t.bt)}</div>`));
      if (t.bed.length > 1) c.append(h(`<div class="spnote mt6">Die Tasten werden gemeinsam bedient.</div>`));
    }
    if (t.was) {
      subT(c, { T: 'Was sie bewirkt', M: 'Bedeutung', Z: 'Was es zählt', S: 'Was er bewirkt' }[t.k] || 'Was sie bewirkt');
      c.append(h(`<div class="spwas">${esc(t.was)}</div>`)); if (t.wasQ) c.append(cite(t.wasQ));
    }
    if (t.st.length) {
      subT(c, 'Anzeigen');
      t.st.forEach(s => { const r = h(`<div class="spst"><div class="lw"></div><div class="tx"><div class="fr"><b style="color:${FARBE[s.farbe] || 'var(--muted)'}">${esc(s.farbe)}</b></div><p>${esc(s.was)}</p></div></div>`);
        r.firstChild.append(lamp(s.farbe, s.licht, 22)); r.querySelector('.fr').append(lichtTag(s.farbe, s.licht)); if (s.q) r.lastChild.append(cite(s.q)); c.append(r); });
    }
    if (t.ks.length) { subT(c, 'Auf dem Blatt Stelltisch Kleinstadt'); t.ks.forEach(x => { const r = h(`<div class="sprl"><i></i><div><div class="sptxt">${esc(x)}</div></div></div>`); r.lastChild.append(cite('Stelltisch Kleinstadt')); c.append(r); }); }
    if (t.rl.length) {
      subT(c, 'Aus der Richtlinie'); const rx = /^([\s\S]*)\s\((Ril [^)]*)\)\s*$/;
      t.rl.forEach(x => { const m = x.match(rx), r = h(`<div class="sprl"><i></i><div><div class="sptxt">${esc(m ? m[1] : x)}</div></div></div>`); if (m) r.lastChild.append(cite(m[2])); c.append(r); });
    }
    // Zusammenhänge außerhalb dieser Einheit (was auf dem Bild ist, steht ja schon hier)
    const rel = new Set(); if (t.zw) rel.add(t.zw); t.bed.slice(1).forEach(x => rel.add(x));
    S.items.forEach(x => { if (x.zw === t.a) rel.add(x.a); if (x.bed.slice(1).includes(t.a) && x.id !== t.id) rel.add(x.a); });
    if (t.a === 'EAZ') rel.add('FHT');
    const relI = [...new Set([...rel].map(k => S.byKey.get(k)).filter(x => x && x.id !== t.id && !u.items.includes(x)))];
    if (relI.length) {
      subT(c, 'Gehört auch dazu');
      relI.forEach(x => { const r = h(`<div class="sprel"><div class="tx"><b>${esc(x.a)}</b><span>${esc(x.n)}</span></div><span class="gt">›</span></div>`);
        const uu = S.uOf.get(x.id); r.prepend(uu ? thumb(uu, true, 48, 36) : symBox(x)); c.append(press(r, () => openItem(x))); });
    }
    if (t.hin.length) c.append(warn('var(--yellow)', t.hin.map(x => `<div><b>Hinweis:</b> ${esc(x)}</div>`).join('')));
    if (!t.was && !t.st.length && !t.rl.length && !t.ks.length && !t.bed.length && !t.vars.length)
      c.append(h(`<div class="spnone">${(feld(u) && t.p === 0 ? 'Auf dem Blatt Stelltisch Kleinstadt nur beschriftet. ' : '')}Die Richtlinien erklären ${t.k === 'M' ? 'diesen Melder' : t.k === 'Z' ? 'dieses Zählwerk' : 'diese Taste'} nicht näher.</div>`));
    // Karte mit Farbstreifen links in der Gruppenfarbe
    const card = h(`<div class="glass spblock" style="--r:22px"><i class="stripe" style="background:${gc}"></i></div>`); card.append(c);
    return card;
  }

  // ---------- Lernkarten ----------
  function cards(col) {
    const keys = learnSet(); if (!keys.length) { S.view = 'home'; return home(col); }
    S.idx = floorMod(S.idx, keys.length); const k = keys[S.idx];
    const top = h(`<div class="sptop"><span class="cnt">Taste ${S.idx + 1} / ${keys.length}</span></div>`);
    top.prepend(chip('✕', false, () => { S.view = 'home'; render(4); }));
    top.append(chip('Namen verdecken', S.hide, () => { S.hide = !S.hide; render(4, false); }));
    col.append(top);
    Help.ctx = { kind: 'Spurplan · Taste', q: `Was ist die ${k.a} und was bewirkt sie?`, a: `${k.a} = ${k.n}` + (k.was ? `. ${k.was}` : ''), ex: '', mn: '', ref: k.n };
    let flipped = false, shown = !S.hide;
    const card = h(`<div class="glass spcard" style="--r:28px" tabindex="0"></div>`);
    function face() {
      card.innerHTML = ''; card.classList.toggle('back', flipped);
      if (!flipped) {
        card.append(h(`<span class="pill">${esc(grp(k.g).t)}</span>`), h(`<i class="grow"></i>`), keycap(k.a, true));
        const nm = h(`<div class="spcn${shown ? '' : ' hid'}">${esc(shown ? k.n : 'Antippen zum Aufdecken')}</div>`);
        if (!shown) nm.addEventListener('click', (e) => { e.stopPropagation(); shown = true; face(); });
        card.append(nm, h(`<i class="grow"></i>`), h(`<div class="spch">${shown ? '' : 'Namen antippen zum Aufdecken · '}Karte antippen zum Umdrehen</div>`));
      } else {
        const r = h(`<div class="spcb"><b>${esc(k.n)}</b></div>`); r.prepend(keycap(k.a)); card.append(r);
        const bed = (k.vars[0] && k.vars[0].k) || k.bed;
        if (bed.length) { card.append(h(`<div class="spcl">Bedienung</div>`)); const cb = combo(bed); cb.classList.add('mt6'); card.append(cb); }
        if (k.bt) card.append(h(`<div class="spbt mt6">${esc(k.bt)}</div>`));
        if (k.was) card.append(h(`<div class="spcl mt14">Was sie bewirkt</div>`), h(`<div class="spwas mt4">${esc(k.was)}</div>`));
        const okNow = spOk().has(k.id), row = h(`<div class="flow mt16"></div>`);
        row.append(chip(okNow ? '✓ Sitzt' : 'Sitzt? Antippen', okNow, () => { setOk(k.id, !spOk().has(k.id)); face(); }), chip('Alles dazu ›', false, () => openItem(k)));
        card.append(row);
      }
    }
    face();
    const flip = () => {
      flipped = !flipped;
      if (reduce) return face();
      card.style.transition = 'transform .16s cubic-bezier(.4,0,1,1)'; card.style.transform = 'perspective(1400px) rotateY(90deg)';
      setTimeout(() => { face(); card.style.transition = 'none'; card.style.transform = 'perspective(1400px) rotateY(-90deg)'; card.offsetWidth;
        card.style.transition = 'transform .42s var(--spring)'; card.style.transform = 'perspective(1400px) rotateY(0deg)';
        setTimeout(() => { card.style.transition = ''; card.style.transform = ''; }, 440); }, 160);
    };
    press(card, () => {}); card.addEventListener('click', (e) => { if (e.target.closest('.chip') || e.target.closest('.spcn.hid')) return; flip(); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') flip(); });
    col.append(card);
    const nav = h(`<div class="row2 mt14"></div>`);
    nav.append(btn('‹ Zurück', 'ghost', () => { S.idx--; render(4, false); }), btn('Weiter ›', '', () => { S.idx++; render(4, false); }));
    col.append(nav);
  }

  // ---------- Abfragen (nur aus den Daten, nichts dazuerfunden) ----------
  /* Fundstelle nur aus den Richtlinien (Wirkung, sonst Abkürzungsverzeichnis) */
  const src = (t, q = '') => { const s = q || t.wasQ || (t.src[0] ? `Abkürzungsverzeichnis ${t.src[0].r}` : ''); return s ? `  · 📖 ${s}` : ''; };
  function questions(n) {
    const qs = [], I = S.items;
    // Wofür steht …? Nur eindeutige Abkürzungen, falsche Antworten von derselben Art
    I.filter(t => t.k !== 'Z' && t.id === t.a && !t.n.includes('Name nicht') && I.filter(x => x.a === t.a).length === 1).forEach(t => {
      const wrong = shuffle([...new Set(I.filter(x => x.k === t.k && x.n !== t.n && !x.n.includes('Name nicht')).map(x => x.n))]).slice(0, 3);
      if (wrong.length === 3) { const o = shuffle(wrong.concat(t.n)); qs.push({ q: `Wofür steht „${t.a}“?`, o, r: o.indexOf(t.n), e: `${t.a} = ${t.n}` + src(t), ref: t.n, grp: 'Tasten & Melder' }); }
    });
    // Mit welcher Taste wird … bedient?
    const pool = [...new Set(I.filter(t => t.bed.length > 1).map(t => t.bed.slice(1).join(' + ')))];
    I.filter(t => t.bed.length > 1 && !t.vars.length).forEach(t => {
      const right = t.bed.slice(1).join(' + '), wrong = shuffle(pool.filter(x => x !== right)).slice(0, 3);
      if (wrong.length === 3) { const o = shuffle(wrong.concat(right)); qs.push({ q: `Mit welcher Taste wird die ${t.a} (${t.n}) zusammen bedient?`, o, r: o.indexOf(right), e: t.bed.join(' + ') + (t.bt ? ` – ${t.bt}` : '') + src(t), ref: t.n, grp: 'Tasten & Melder' }); }
    });
    // Melder: Was bedeutet diese Anzeige? Nur eindeutige Anzeigen
    I.filter(t => t.st.length > 1).forEach(t => t.st.forEach(s => {
      if (t.st.filter(x => x.was === s.was).length === 1 && t.st.filter(x => x.farbe === s.farbe && x.licht === s.licht).length === 1) {
        const o = shuffle([...new Set(t.st.map(x => x.was))]);
        if (o.length >= 2) qs.push({ q: `${t.a} (${t.n}) zeigt: ${s.farbe}` + (s.farbe === 'Dunkel' ? ' (aus)' : s.licht === 'Blinklicht' ? ' · Blinklicht (blinkt)' : s.licht === 'Ruhelicht' ? ' · Ruhelicht (leuchtet dauerhaft)' : '') + '. Was bedeutet das?',
          o, r: o.indexOf(s.was), e: `${t.a}, ${s.farbe}` + (s.licht ? ` ${s.licht}` : '') + `: ${s.was}` + src(t, s.q), ref: t.n, grp: 'Tasten & Melder' });
      }
    }));
    return shuffle(qs).slice(0, n);
  }
  function startQuiz() {
    const qs = questions(10); if (!qs.length) return toast('Keine Fragen gefunden');
    S.run = new Runner(qs, 'Tasten & Melder', () => { S.run = null; render(4); }); render(4);
  }

  /* Für die Suche auf der Startseite (f = schon mit fold vereinfacht) */
  function search(f) {
    const seen = new Set();
    return S.items.filter(t => ['T', 'M', 'Z'].includes(t.k) && S.uOf.has(t.id) && !seen.has(t.a) && seen.add(t.a))
      .filter(t => hitText(`${t.a} ${t.n} ${t.alias.join(' ')}`, f))
      .map(t => ({ t: !t.n.trim() || fold(t.n) === fold(t.a) ? t.a : `${t.a} – ${t.n}`,
        s: ((t.was || t.bed[0] || '').split('\n')[0]) || ((t.k === 'M' ? 'Melder' : t.k === 'Z' ? 'Zählwerk' : 'Taste') + ' · ' + grp(t.g).t), icon: 'KEY',
        open: () => { const u = S.uOf.get(t.id); if (u) { S.trail = []; S.from = 'home'; S.cur = u; S.focusId = t.id; S.view = 'item'; S.run = null; } go(4); } }));
  }

  return Object.assign(S, {
    keycap, lamp, questions, search, back, openItem,
    toHome() { if (!S.run && S.view === 'item') { S.view = S.from; S.trail = []; } },
    get busy() { return !!S.run; },
    build(col) {
      if (S.run) return S.run.build(col);
      if (S.view === 'list') list(col); else if (S.view === 'item') unitPage(col); else if (S.view === 'cards') cards(col); else home(col);
      stagger(col);
    },
  });
})();
App.pages[4] = Spurplan;
