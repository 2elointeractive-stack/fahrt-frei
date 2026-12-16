/* Lehrgang (Lehrerzimmer, Schritt 1) in der Web-App – gleicher Stand wie Lehrgang.kt in der Android-App.
   - Stand vom Server holen (my_state, my_courses, my_course_plan, eigene Kalender-Kopien), merken unter Store „lg“ (gilt auch offline)
   - Startseite: Lehrkräfte sehen das Lehrerzimmer, Lernende ihren Lehrgang, alle anderen „Lehrgang beitreten“
   - Freigaben: Bereiche, die der Lehrgang noch nicht freigegeben hat, zeigen ein Schloss (Karten-Module, Üben, Signale, Spurplan,
     Arbeitsmittel, Anlagen). Eigene Karten, Meine Unterlagen, Chat, Kalender und Start bleiben immer offen. Ohne Lehrgang ist alles offen.
   - Kalender: Kopien der Lehrgangs-Termine stehen mit im Kalender; Antippen öffnet sie im Lehrgang (ändern, löschen, übernehmen)
   Die Seiten selbst: data/helfer/lehrerzimmer-app.html (Quelle prototype/lz-app.js). Rechte prüft der Server (Teil 18). */
'use strict';
const LzWeb = new WebSheet.Sheet('data/helfer/lehrerzimmer-app.html');
const LgWeb = new WebSheet.Sheet('data/helfer/lehrerzimmer-app.html?m=mein');
const Lg = {
  st: Store.get('lg', null),   // { at, uid, admin, mine:[…], plan:{…}, copies:[…] }
  busy: false,
  STAFF: ['leitung', 'lehrer', 'vertretung'],
  ICO: { CAP: 'M3 8.5l9-4 9 4-9 4zM7 10.5V15c0 1.7 2.2 3 5 3s5-1.3 5-3v-4.5M21 8.5V14',
    LOCK: 'M8 10.5V8a4 4 0 0 1 8 0v2.5M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12a1.5 1.5 0 0 1 1.5-1.5zM12 14.5v2.5' },
  /* Bereiche wie im Server (course_areas.area) */
  deckArea(d) { if (!DECKS.includes(d)) return null; const n = d.match(/\d+/g); return n ? 'karten:m' + n.join('u') : null; },
  PAGE: { 2: ['ueben', 'Üben'], 3: ['wissen:sig', 'Signale'], 4: ['wissen:tm', 'Spurplan'], 5: ['wissen:am', 'Arbeitsmittel'] },
  /* Kartenrunde aus dem Lehrgang: Stapel des Bereichs öffnen bzw. die Seite (wie openArea in Anlagen.kt) */
  openArea(a) {
    const d = DECKS.find(x => this.deckArea(x) === a);
    if (d) { Cards.openDeck(d); go(1); return true; }
    const p = Object.keys(this.PAGE).find(k => this.PAGE[k][0] === a); if (p) { go(+p); return true; }
    return false;
  },
  /* „Unsichere Karten mitzählen“: nur unsichere Karten aus Lehrgangs-Modulen (Stapel + Frage), nichts sonst */
  weakCards() { return this.cards().filter(c => c.weak && this.deckArea(c.orig || c.deck)).map(c => ({ deck: c.orig || c.deck, q: String(c.q).slice(0, 300) })); },
  signed: () => !!(Store.get('chatSess', null) || {}).rt,

  async sync() {
    if (!this.signed()) this.pk();   // abgemeldet: Inhalts-Pakete löschen (ohne Netz)
    if (this.busy || !this.signed()) { if (!this.signed() && this.st) { this.st = null; localStorage.removeItem('ff.lg'); render(App.cur, false); } return; }
    this.busy = true;
    try {
      const s = await Konto.token(); if (!s) return;
      const rpc = (f, a) => Konto.api('rpc/' + f, s, { method: 'POST', body: JSON.stringify(a || {}) });
      const [me, mine, plan] = await Promise.all([rpc('my_state').catch(() => ({})), rpc('my_courses'), rpc('my_course_plan')]);
      const copies = await Konto.api('calendar_copies?select=id,event_id,state,kind,title,on_date,at_time,place,cancelled,teacher_changed&order=on_date.asc', s).catch(() => (this.st && this.st.copies) || []);
      // Lehrkraft und „darf eigenen Lehrgang anlegen“ (Server Teil 26, my_teacher). Ohne Teil 26: Haken + Leitung irgendwo, anlegen nur Admin
      let tch = await rpc('my_teacher').then(t => t ? Object.assign(t, { t26: true }) : null, () => null);
      if (!tch) { const p = await Konto.api(`profiles?select=teacher&id=eq.${s.uid}`, s).catch(() => []), flag = !!(p && p[0] && p[0].teacher);
        tch = { teacher: flag, flag, can_create: flag || (mine || []).some(c => c.role === 'leitung'), t26: false }; }
      const key = o => JSON.stringify(o && [o.mine, o.plan && o.plan.courses, o.copies, o.admin, !!(o.tch && o.tch.can_create), !!(o.tch && o.tch.teacher)]);
      const old = key(this.st);
      this.st = { at: Date.now(), uid: s.uid, admin: !!(me && me.is_admin), mine: mine || [], plan: plan || null, copies: copies || [], tch };
      Store.set('lg', this.st);
      if (key(this.st) !== old && typeof render === 'function') render(App.cur, false);
    } catch (e) { /* ohne Netz: letzter Stand bleibt */ }
    finally { this.busy = false; this.pk(); }
  },
  /* Inhalts-Pakete (Schritt 2, pakete.js): Sperre laut Plan sofort, dann Schlüssel erneuern und Pakete holen.
     Ohne Paket auf dem Server (oder ohne Teil 24) ändert sich nichts. */
  async pk() {
    if (!window.Pakete || !this.pkReady) return;
    try {
      await this.pkReady; const before = Pakete.stamp();
      for (const a of Pakete.areas()) { const o = this.opensOn(a); if (o != null) await Pakete.lockFromPlan(a, o || null); }
      await Pakete.sync();
      if (Pakete.stamp() !== before && typeof render === 'function') render(App.cur, false);
    } catch (e) { /* ohne Netz: letzter Stand bleibt */ }
  },
  /* Startseite: ruhige Zeile, wenn ein Leihschlüssel bald abläuft (nur mit Paketen) */
  keyLine(col) {
    if (!window.Pakete || !this.signed()) return;
    const s = Pakete.startLine(); if (s) col.append(h(`<p class="lgkey">${esc(s)}</p>`));
  },
  mine() { const s = this.st; return s && s.uid === (Store.get('chatSess', null) || {}).uid ? s.mine || [] : []; },
  staffCourses() { return this.mine().filter(c => this.STAFF.includes(c.role) && c.status === 'aktiv' && c.state !== 'beendet'); },
  isStaff() { return this.signed() && (this.staffCourses().length > 0 || !!(this.st && this.st.admin)); },
  learnCourses() { return this.mine().filter(c => c.role === 'lernend'); },
  /* Lehrkraft (Haken oder Leitung irgendwo) ohne laufenden Lehrgang: Lehrerzimmer mit „Noch kein Lehrgang“ (beitreten oder anlegen) */
  noCourseTeacher() { const s = this.st; return this.signed() && !!s && !s.admin && s.uid === (Store.get('chatSess', null) || {}).uid && !!(s.tch && (s.tch.can_create || s.tch.teacher)) && !this.staffCourses().length; },

  /* Sperre: null = offen, sonst Text. Mehrere Lehrgänge: offen, sobald einer offen hat (wie course_area_state im Server). */
  lockOf(area) { const o = this.opensOn(area); return o == null ? (area && window.Pakete ? Pakete.lockText(area) : null) : o ? `Gibt dein Lehrgang am ${Data.fmtS(o)} frei.` : 'Noch nicht freigegeben.'; },   // Pakete: nur für Bereiche, die nicht in der App stecken
  /* Satz für den Helfer (statt Auszügen aus einem gesperrten Bereich); leer = offen */
  note(area) { const o = this.opensOn(area); if (o == null) return ''; const s = 'Dieser Bereich ist für deinen Lehrgang noch nicht freigegeben' + (o ? ` – ab ${Data.fmtS(o)}` : ''); return s.endsWith('.') ? s : s + '.'; },
  /* Karten, die gelesen werden dürfen (gesperrte Module fehlen) */
  cards() { return this.signed() ? Content.cards.filter(c => this.cardOk(c)) : Content.cards; },
  /* null = offen, '' = gesperrt ohne Datum, sonst Datum der Freigabe */
  opensOn(area) {
    if (!area || !this.signed()) return null;
    const p = this.st && this.st.plan; if (!p || p.all_open || !Array.isArray(p.courses) || !p.courses.length) return null;
    const t = Data.todayIso(); let best = null, any = false;
    for (const c of p.courses) {
      if (c.ends_on && c.ends_on < t) continue;   // abgelaufen, auch wenn der Stand älter ist
      any = true;
      const a = (c.areas || []).find(x => x.area === area), st = a ? a.state : 'offen';
      if (st === 'offen') return null;
      if (st === 'geplant' && a.opens_on) { if (a.opens_on <= t) return null; if (!best || a.opens_on < best) best = a.opens_on; }
    }
    if (!any) return null;
    return best || '';
  },
  cardOk(c) { return !this.lockOf(this.deckArea(c.orig || c.deck)); },

  /* Seite gesperrt → Titel + Hinweis statt Inhalt (render in app.js) */
  gate(i, col) {
    const p = this.PAGE[i]; if (!p) return false;
    const why = this.lockOf(p[0]); if (!why) return false;
    col.append(titleRow(i >= 3 ? 'Wissen' : p[1]));
    col.append(h(`<div class="glass lglock"><span class="leadi" style="width:44px;height:44px"><svg viewBox="0 0 24 24"><path d="${this.ICO.LOCK}"/></svg></span>
      <b>${esc(p[1])} ist noch zu</b><p>${esc(why)}</p><p class="lgsm">Eigene Karten, Meine Unterlagen, Kalender und Chat sind immer offen.</p></div>`));
    stagger(col);
    return true;
  },

  /* Startseite: Karte für den Lehrgang */
  homeCard(col) {
    if (!this.signed()) return;
    const st = this.staffCourses(), admin = this.st && this.st.admin, act = this.learnCourses().filter(c => c.status === 'aktiv' && c.state !== 'beendet'), wait = this.learnCourses().filter(c => c.status === 'wartet');
    const row = (title, sub, tag, f) => press(h(`<div class="lrow"><div class="lead">${ico(this.ICO.CAP)}</div><div class="tx"><b>${esc(title)}</b><span>${esc(sub)}</span></div>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}${ico(ICON.CHEV, 'i chev')}</div>`), f);
    if (st.length || admin) {
      const c = st.find(x => x.state === 'laufend') || st[0];
      const box = h(`<div class="glass lgcard" style="margin-top:14px"></div>`);
      box.append(row('Lehrerzimmer', c ? `${c.name} · ${ROLE_LG[c.role] || ''}` : 'Admin · alle Lehrgänge', '', () => LzWeb.open())); col.append(box);
      return;
    }
    const lz = this.noCourseTeacher();
    if (act.length || wait.length || lz) {
      const box = h(`<div class="glass lgcard" style="margin-top:14px"></div>`);
      // Lehrkraft ohne laufenden Lehrgang: im Lehrerzimmer mit Code beitreten oder eigenen Lehrgang anlegen
      if (lz) box.append(row('Lehrerzimmer', 'Noch kein Lehrgang', '', () => LzWeb.open()));
      if (act.length || wait.length) {
        const c = act[0] || wait[0], t = Data.todayIso();
        const nx = this.copies().filter(e => e.date >= t && !e.cancelled)[0], ch = ((this.st && this.st.copies) || []).filter(k => k.teacher_changed && k.state === 'geaendert').length;
        const sub = !act.length ? 'Anfrage gesendet · wartet auf Bestätigung' : nx ? `Als Nächstes: ${nx.title} · ${Data.fmtS(nx.date)}` : `${Data.fmtS(c.starts_on)} bis ${Data.fmtS(c.ends_on)}`;
        box.append(row(c.name, sub, ch ? `${ch} geändert` : '', () => LgWeb.open()));
      }
      col.append(box);
    }
  },
  /* „Meine Sachen“-Liste unten: Beitreten (nur ohne Lehrgang) */
  joinRow() {
    if (!this.signed() || this.mine().length || (this.st && this.st.admin) || this.noCourseTeacher()) return null;   // Lehrkraft: Beitreten liegt im Lehrerzimmer
    return press(h(`<div class="lrow"><div class="lead">${ico(this.ICO.CAP)}</div><div class="tx"><b>Lehrgang</b><span>Mit dem Code deines Lehrgangs beitreten</span></div>${ico(ICON.CHEV, 'i chev')}</div>`), () => LgWeb.open());
  },

  /* Kalender: Kopien der Lehrgangs-Termine als Einträge (nur lesen; ändern im Lehrgang) */
  copies() {
    if (!this.signed() || !this.st || this.st.uid !== (Store.get('chatSess', null) || {}).uid) return [];
    return (this.st.copies || []).filter(k => k.state !== 'ausgeblendet').map(k => ({ id: 'lg' + k.id, cid: k.id, type: 'lg', kind: k.kind, date: k.on_date, time: k.at_time ? String(k.at_time).slice(0, 5) : '', end: '',
      title: (k.cancelled ? 'Abgesagt: ' : '') + k.title, loc: k.place || '', note: '', rem: 'none', cd: !k.cancelled && (k.kind === 'lek' || k.kind === 'pruefung'), n: 0, sub: '', cancelled: !!k.cancelled }));
  },
  openCopy(id) { LgWeb.open(`typeof openCopy==='function'&&openCopy(${JSON.stringify(String(id))})`); },
};
const ROLE_LG = { leitung: 'Leitung', lehrer: 'Lehrer', vertretung: 'Vertretung', lernend: 'Lernende(r)' };
window.Lg = Lg; window.LzWeb = LzWeb; window.LgWeb = LgWeb;
/* Inhalts-Pakete einrichten (pakete.js). builtin: Die Web-App bringt Signale, Spurplan, Arbeitsmittel und Anlagen mit –
   Sperr-Texte der Pakete gelten nur, wo das nicht so ist (spätere leere Ausgabe: window.FF_LEER = true). */
if (window.Pakete) {
  Pakete.setup(Object.assign(Pakete.konto(Konto, () => Geraete.id()), { fmt: t => Data.fmtS(iso(new Date(t))), builtin: () => !window.FF_LEER }));
  Lg.pkReady = Pakete.load().catch(() => { });
  addEventListener('online', () => Lg.pk());   // still erneuern, sobald Netz da ist
}

/* Kalender und Startseite: Kopien mitzählen */
Data.all = function () { return [...this.cal, ...Lg.copies()].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); };
{ const sub0 = Data.subOf; Data.subOf = function (e) { return e.type === 'lg' ? 'Lehrgang' : sub0.call(this, e); }; }
/* Antippen eines Lehrgangs-Termins → im Lehrgang öffnen (dort ändern, löschen, übernehmen) */
{ const open0 = EntrySheet.open; EntrySheet.open = function (e, ...a) { if (e && e.type === 'lg') { Lg.openCopy(e.cid); return; } return open0.call(this, e, ...a); }; }
/* Karten: Module, die der Lehrgang noch nicht freigegeben hat, fehlen beim Lernen; ihr Stapel zeigt das Schloss */
{ const dc0 = Cards.deckCards; Cards.deckCards = function () { const l = dc0.call(this); return Lg.signed() ? l.filter(c => Lg.cardOk(c)) : l; }; }
{ const fc0 = Cards.fillChips; Cards.fillChips = function () { fc0.call(this); const r = this.chips; if (!r) return;
  const order = ['Alle', 'Unsicher', 'Wortgenau', ...Content.decks()];   // gleiche Reihenfolge wie fillChips
  [...r.children].forEach((b, i) => { const why = Lg.lockOf(Lg.deckArea(order[i])); if (!why) return;
    b.classList.add('lglk'); const sm = b.querySelector('small'); if (sm) sm.innerHTML = `<svg viewBox="0 0 24 24" class="lgi"><path d="${Lg.ICO.LOCK}"/></svg>`;
    b.addEventListener('pointerup', (e) => { e.stopImmediatePropagation(); toast(`${order[i]}: ${why}`); }, true);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopImmediatePropagation(); e.preventDefault(); toast(`${order[i]}: ${why}`); } }, true); }); }; }
/* Anlagen, die der Lehrgang noch nicht freigegeben hat: von nirgends zu öffnen (Start, Helfer, Chat, Symbole, Bilder) */
{ const open0 = AnlWeb.open.bind(AnlWeb); AnlWeb.open = (...a) => { const why = !AnlWeb.isOpen && Lg.lockOf('wissen:anl'); if (why) { toast('Anlagen: ' + why); return; } return open0(...a); }; }
/* Nach dem Schließen der Lehrgangs-Seiten gleich neu holen (Beitritt, Freigaben, Kopien) */
[LzWeb, LgWeb].forEach(w => { const hide0 = w.hide.bind(w); w.hide = (...a) => { hide0(...a); setTimeout(() => Lg.sync(), 300); }; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && (!Lg.st || Date.now() - Lg.st.at > 60000)) Lg.sync(); });
setTimeout(() => Lg.sync(), 1200);
setInterval(() => { if (!document.hidden) Lg.sync(); }, 15 * 60000);   // Freigabe ab Datum: um Mitternacht offen, auch ohne Neustart

/* Aussehen (wie die übrigen Karten der Startseite) */
document.head.append(h(`<style>
.lglock{margin-top:14px;padding:26px 20px 22px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;--r:22px}
.lglock b{font-size:17px;margin-top:6px}.lglock p{margin:0;color:var(--muted);font-size:14.5px;line-height:1.4;max-width:320px}.lglock .lgsm{font-size:13px;color:var(--faint);margin-top:6px}
.lglock .leadi svg,.lgi{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.lgkey{margin:10px 4px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.chip.lglk{opacity:.55}.chip.lglk .lgi{width:13px;height:13px;vertical-align:-2px}
.drow.lglkr{opacity:.6}.drow.lglkr>.lgi{width:18px;height:18px;flex:none;margin-right:4px;color:var(--faint)}
</style>`));
