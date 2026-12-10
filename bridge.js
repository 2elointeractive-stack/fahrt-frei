/* Brücke für die Web-App: dieselben Befehle, die der Chat in der Android-App an „Android.…“ schickt (Anlagen.kt, ChatWeb),
   hier mit Browser-Mitteln. So läuft der Chat-Code unverändert auf Android und iPhone – eine App für alle.
   Speicher = derselbe wie app.js (localStorage „ff.…“): Karten, Termine, Name. */
(function () {
  'use strict';
  window.WEBAPP = 1;
  const get = (k, d) => { try { const v = localStorage.getItem('ff.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => localStorage.setItem('ff.' + k, JSON.stringify(v));
  const root = location.pathname.replace(/\/(data\/helfer|chat)\/[^/]*$/, '/');
  /* Läuft die Seite als Blatt in der Web-App (iframe)? Dann gehen Schließen, Anlagen usw. an die App (sheet.js) */
  let P = null; try { if (window.parent !== window && window.parent.WebSheet) P = window.parent; } catch (e) {}
  const changed = () => { if (P) P.WebSheet.dirty = true; };
  let base = null;
  /* Mitgelieferte Karten (einmal, synchron – der Chat fragt synchron wie bei Android) */
  function baseCards() {
    if (base) return base;
    try { const x = new XMLHttpRequest(); x.open('GET', root + 'data/karten.json', false); x.send(); base = JSON.parse(x.responseText); } catch (e) { base = []; }
    return base;
  }
  /* Alle Karten wie in app.js (Content.load): gespeicherte Liste „cards“, sonst die mitgelieferten */
  const allCards = () => get('cards', null) || baseCards().map(c => Object.assign({}, c));

  /* Farben des gewählten Designs an den Chat geben (wie Themes.webJs in der Android-App) */
  const PAL = {
    dusk: { page: '#2a2340', bg: '#2a2340', blob1: 'rgba(255,146,96,.36)', blob2: 'rgba(170,110,230,.34)', blob3: 'rgba(255,196,130,.24)', text: '#f7f1ea', muted: 'rgba(247,241,234,.68)', faint: 'rgba(247,241,234,.44)', fg: '247,241,234',
      'g-top': 'rgba(255,255,255,.15)', 'g-bot': 'rgba(255,255,255,.06)', edge1: 'rgba(255,236,220,.7)', edge2: 'rgba(255,255,255,.08)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,220,200,.42)',
      accent: '#ffb48a', 'accent-rgb': '255,180,138', 'on-accent': '#3a1a0a', 'accent-grad': 'linear-gradient(180deg,#ffc6a3,#ff9e6e)', sheet: 'rgba(46,36,66,.97)', shadow: '0 10px 30px rgba(0,0,0,.28)' },
    dark: { page: '#0a1120', bg: '#0a1120', blob1: 'rgba(64,120,255,.38)', blob2: 'rgba(30,190,160,.24)', blob3: 'rgba(120,80,220,.22)', text: '#eef2f7', muted: 'rgba(238,242,247,.64)', faint: 'rgba(238,242,247,.40)', fg: '238,242,247',
      'g-top': 'rgba(255,255,255,.13)', 'g-bot': 'rgba(255,255,255,.06)', edge1: 'rgba(255,255,255,.6)', edge2: 'rgba(255,255,255,.07)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,255,255,.38)',
      accent: '#7cc4ff', 'accent-rgb': '124,196,255', 'on-accent': '#06203a', 'accent-grad': 'linear-gradient(180deg,#8fd0ff,#58aef5)', sheet: 'rgba(24,32,50,.97)', shadow: '0 10px 30px rgba(0,0,0,.25)' },
    light: { page: '#eef2f8', bg: '#eef2f8', blob1: 'rgba(120,160,255,.42)', blob2: 'rgba(100,214,180,.36)', blob3: 'rgba(255,196,150,.34)', text: '#15213a', muted: 'rgba(21,33,58,.64)', faint: 'rgba(21,33,58,.42)', fg: '21,33,58',
      'g-top': 'rgba(255,255,255,.74)', 'g-bot': 'rgba(255,255,255,.46)', edge1: '#ffffff', edge2: 'rgba(255,255,255,.25)', edge3: 'rgba(21,33,58,.05)', edge4: 'rgba(255,255,255,.8)',
      accent: '#3d6ff5', 'accent-rgb': '61,111,245', 'on-accent': '#ffffff', 'accent-grad': 'linear-gradient(180deg,#5b8cff,#3d6ff5)', sheet: 'rgba(248,250,255,.97)', shadow: '0 10px 30px rgba(0,0,0,.12)' },
  };
  const light = () => (P && P.Themes ? P.Themes.p.light : get('theme', 'dusk') === 'light');
  function theme() {
    if (P && P.Themes) { try { if (window.appTheme) window.appTheme(light() ? '' : 'dark'); } catch (e) {} P.Themes.apply(document.body); return; }   // alle Designs aus der App
    const id = get('theme', 'dusk'), v = PAL[id] || PAL.dusk, s = document.body && document.body.style; if (!s) return;
    try { if (window.appTheme) window.appTheme(id === 'light' ? '' : 'dark'); } catch (e) {}
    for (const k in v) s.setProperty('--' + k, v[k]);
    document.body.dataset.design = id;
  }
  addEventListener('load', theme);
  let calBefore = null, fromName = '';

  window.Android = {
    /* Anmeldung des Chats merken (auch über Neustarts) */
    sess: () => JSON.stringify(get('chatSess', null)),
    saveSess: (s) => set('chatSess', JSON.parse(s || 'null')),
    signedIn: (on) => { set('chatOn', !!on); if (P) setTimeout(() => P.Gate.signed(!!on), 0); },
    myName: (n) => { if (n && !get('name', '')) { set('name', String(n).trim()); changed(); } },
    setName: (n) => { if (String(n || '').trim()) { set('name', String(n).trim().slice(0, 40)); changed(); } },
    /* Karten: lesen und aus Nachrichten übernehmen (gleiche Regeln wie saveCards in Anlagen.kt) */
    cards: () => JSON.stringify(allCards().map(c => { const o = { deck: c.deck, kind: c.kind, q: c.q, a: c.a }; if (c.mn) o.mn = c.mn; if (c.look) { o.look = c.look; o.lm = c.lm; } return o; })),
    recvFrom: (n) => { fromName = String(n || '').trim().slice(0, 60); },
    saveCards(json) {
      let arr; try { arr = JSON.parse(json); } catch (e) { return 0; }
      const own = allCards(), key = (q, a) => q.trim() + '\u0001' + a.trim(), have = new Set(own.map(c => key(c.q, c.a)));
      const recv = get('recv', []); let n = 0; const now = Date.now();
      for (const o of (arr || []).slice(0, 1000)) {
        const q = String(o.q || '').trim().slice(0, 2000), a = String(o.a || '').trim().slice(0, 8000);
        if (!q || !a || have.has(key(q, a))) continue; have.add(key(q, a));
        const kind = ['normal', 'wortlaut', 'definition'].includes(o.kind) ? o.kind : 'normal';
        let deck = String(o.deck || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!deck || ['Alle', 'Unsicher', 'Wortgenau'].includes(deck)) deck = 'Aus Chats';
        const c = { id: 'own|' + now + '|' + n, deck, kind, q, a, mn: String(o.mn || '').slice(0, 500), ed: true };
        if (['list', 'lines', 'table', 'mind'].includes(o.look)) { c.look = o.look; c.lm = String(o.lm || '').slice(0, 4000); }
        own.push(c); recv.push({ id: c.id, from: fromName, t: now }); n++;
      }
      if (n) { set('cards', own); set('recv', recv); changed(); } return n;
    },
    /* Termine: eigenen Kalender lesen, empfangene übernehmen, rückgängig */
    cal: () => JSON.stringify(get('cal', [])),
    calAdopt(json) {
      let arr; try { arr = JSON.parse(json); } catch (e) { return 0; }
      const cal = get('cal', []); calBefore = JSON.parse(JSON.stringify(cal)); let n = 0, id = Date.now();
      for (const x of (arr || []).slice(0, 300)) {
        const o = x && x.ev; if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) continue;
        const type = /^[a-z]{1,10}$/.test(o.type || '') ? o.type : 'own', imp = type === 'lek' || type === 'ex';
        let e = 'rid' in x ? cal.find(c => c.id === x.rid) : null;
        if (!e) { e = { id: id++, type, rem: imp ? '1w' : 'none', cd: imp }; cal.push(e); }
        Object.assign(e, { date: o.date, time: String(o.time || '').slice(0, 5), end: String(o.end || '').slice(0, 5), title: String(o.title || '').slice(0, 200), loc: String(o.loc || '').slice(0, 200) });
        if (o.note != null) e.note = String(o.note).slice(0, 2000);
        if (type === 'lek') e.n = parseInt(o.n) || 0; if (type === 'ex') e.sub = String(o.sub || '');
        n++;
      }
      set('cal', cal); if (n) changed(); return n;
    },
    calUndo() { if (!calBefore) return false; set('cal', calBefore); calBefore = null; changed(); return true; },
    /* Sperre der ganzen App (Admin) – die Web-App zeigt dann den Sperr-Bildschirm */
    appLock: (json) => { set('appLock', json ? JSON.parse(json) : null); if (P && P.AppLock) P.AppLock.check(); },
    /* Ungelesene Nachrichten: Zahl am Chat-Knopf und – wenn erlaubt – am App-Symbol */
    unread(n) { set('unread', n | 0); if (P && P.onUnread) P.onUnread(n | 0); try { if (navigator.setAppBadge) n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) {} },
    seen() {}, reqSeen() {}, emojiAnim() {},
    notify(id, title, body) {
      try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(title, { body, tag: 'chat-' + id }); } catch (e) {}
    },
    share(t) {
      if (navigator.share) navigator.share({ text: t }).catch(() => {});
      else { try { navigator.clipboard.writeText(t); } catch (e) {} }
    },
    openUrl: (u) => { if (/^https:\/\/gtvbmnlmlhcucsmwhgfu\.supabase\.co\//.test(u)) window.open(u, '_blank', 'noopener'); },
    close: () => { if (P) P.WebSheet.closeFrom(window); else location.href = root + '#start'; },
    /* Helfer, Symbole, Anlagen (Helper.kt, WebSheet.Bridge) */
    theme: () => light() ? '' : 'dark',
    name: () => get('name', ''),
    learn() {
      const log = get('learnlog', {}), d = new Date(), days = []; let week = 0;
      const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      for (let i = 0; i < 7; i++) { const v = log[iso(d)] || 0; week += v; days.push(v); d.setDate(d.getDate() - 1); }
      const t = iso(new Date()); if (get('helpseen', null) == null) set('helpseen', Date.now());
      const ex = get('cal', []).filter(e => (e.type === 'ex' || e.type === 'lek') && e.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
      const o = { last: get('learnlast', 0), first: get('learnfirst', 0), seen: get('helpseen', Date.now()), pts: get('pts', 0), today: log[t] || 0, week, days };
      if (ex) { o.exam = ex.title; o.examDate = ex.date; }
      return JSON.stringify(o);
    },
    anl: (doc, p, q) => { if (P) P.AnlWeb.open(`appOpen(${JSON.stringify(String(doc))},${p | 0},${JSON.stringify(String(q || ''))})`); },
    ownList: () => (P && P.OwnDocs ? P.OwnDocs.listJson() : '[]'),
    hiddenDocs: () => (P && P.OwnDocs ? P.OwnDocs.hiddenJson() : '[]'),
    manage: () => { if (P && P.OwnDocs) P.OwnDocs.manage(); },
  };
  /* „Eigene Anlagen“ nur, wenn die App sie verwalten kann */
  if (!(P && P.OwnDocs)) delete window.Android.manage;
})();
