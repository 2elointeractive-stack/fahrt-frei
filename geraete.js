/* Konto auf mehreren Geräten (Server Teil 19, server/supabase-chat-teil19-lehrgang-nachtrag.sql) – gleicher Stand wie Geraete.kt.
   - Geraete: höchstens 2 Geräte je Konto. Beim Start und bei Rückkehr in die App meldet sich das Gerät (device_check).
     Meldet sich ein drittes an, meldet der Server das am längsten nicht benutzte ab. Das abgemeldete Gerät zeigt beim nächsten
     Kontakt einen Hinweis über der ganzen App mit „Hier wieder anmelden“. Admin-Konten sind ausgenommen.
     Kennung = Zufall je Installation in localStorage „ffdev“ (nicht „ff.“: gehört nicht in den Speicherstand).
   - Privat: alle eigenen Kalender-Einträge (selbst angelegt, aus dem Chat übernommen, „Nur für mich“ aus dem Lehrerzimmer) liegen
     im Konto (my_events, nur für den Besitzer) und erscheinen auf allen eigenen Geräten (Kennung je Eintrag: pid, Konto: pu).
     Lehrgangs-Kopien kommen vom Server und bleiben außen vor. Ohne Internet bleibt alles hier und wird später abgeglichen.
     Die Konto-Sicherung (konto.js) lässt den Kalender dann weg, damit es nur eine Quelle gibt.
   Fehlt die Server-Funktion (Teil 19 noch nicht ausgeführt) oder gibt es kein Netz, ändert sich nichts: alles bleibt wie vorher. */
'use strict';
const Geraete = {
  PHONE: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2',
  busy: false, at: 0, el: null, list: null, listErr: false,
  st() { try { return JSON.parse(localStorage.getItem('ffdevst') || '{}'); } catch (e) { return {}; } },
  put(o) { localStorage.setItem('ffdevst', JSON.stringify(Object.assign(this.st(), o))); },
  /* Zufällige Kennung dieser Installation (keine Hardware-Kennung) */
  id() {
    let v = localStorage.getItem('ffdev');
    if (!v || !/^[A-Za-z0-9-]{16,64}$/.test(v)) {
      v = crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('ffdev', v);
    }
    return v;
  },
  /* Name in „Deine Geräte“, z. B. „iPhone · Web-App“ */
  label() {
    const u = navigator.userAgent;
    const d = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad'
      : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Browser';
    return d + ' · Web-App';
  },
  uid() { const s = Store.get('chatSess', null); return (s && s.uid) || ''; },
  /* Auf diesem Gerät abgemeldet (vom Server gemeldet, gilt auch ohne Internet) */
  out() { const s = this.st(); return !!s.out && Konto.signedIn() && s.dev === this.id() && s.uid === this.uid(); },

  /* force = „Hier wieder anmelden“. Ergebnis: true = angemeldet, false = abgemeldet, null = keine Verbindung / Server-Funktion fehlt */
  async check(force = false) {
    if (!Konto.signedIn()) { if (this.st().out) this.put({ out: false, uid: '' }); this.show(); return null; }
    this.show();
    if (this.busy) { if (!force) return null; await new Promise(r => setTimeout(r, 1200)); return this.check(force); }
    if (!force && Date.now() - this.at < 60000) return null;
    this.busy = true; this.at = Date.now();
    let r = null, uid = '';
    try {
      const s = await Konto.token(); if (!s) return null;
      uid = s.uid;
      const fresh = this.st().uid !== uid;   // neue Anmeldung auf diesem Gerät zählt wie „Hier wieder anmelden“
      r = await Konto.api('rpc/device_check', s, { method: 'POST', body: JSON.stringify({ p_device: this.id(), p_label: this.label(), p_force: !!(force || fresh) }) });
    } catch (e) { r = null; }
    finally { this.busy = false; }
    if (!r || typeof r.ok !== 'boolean') return null;   // ohne Netz / ohne Teil 19: nichts ändern
    const was = this.out();
    this.put({ uid, dev: this.id(), out: !r.ok && !!r.out, why: r.why || '', admin: !!r.admin });
    this.show();
    if (r.ok) {
      if (was) { toast('Hier wieder angemeldet'); Lg.sync(); Konto.check(true); }
      else if (r.signed_out > 0) toast('Höchstens zwei Geräte je Konto: Das am längsten nicht benutzte ist abgemeldet');
      Privat.sync();
    }
    return r.ok;
  },

  /* Hinweis über der ganzen App (Aussehen wie die Sperre in start.js) */
  show() {
    if (!this.out()) { const v = this.el; if (v) { this.el = null; v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => v.remove(); } return; }
    if (this.el) return;
    const self = this.st().why === 'selbst';
    const box = h(`<div class="alock devout"><div class="alcol">
      <div class="glass alico" style="--r:32px"><svg viewBox="0 0 24 24"><path d="${this.PHONE}"/></svg></div>
      <h1>Hier abgemeldet</h1>
      <p class="alsub">${self ? 'Dieses Gerät wurde unter „Deine Geräte“ abgemeldet.' : 'Dieses Konto ist auf zwei anderen Geräten angemeldet. Hier abgemeldet.'}</p>
      <p class="alnote">Ein Konto gilt auf höchstens zwei Geräten. „Hier wieder anmelden“ meldet das andere Gerät ab, das am längsten nicht benutzt wurde. Karten und Lernstand auf diesem Gerät bleiben erhalten.</p>
      <p class="alnote devinfo"></p>
      <div style="flex:1"></div></div></div>`);
    let going = false;
    box.firstChild.append(btn('Hier wieder anmelden', '', async () => {
      if (going) return; going = true; const i = box.querySelector('.devinfo'); i.textContent = 'Einen Moment …';
      const ok = await this.check(true); going = false;
      i.textContent = ok === true ? '' : ok === false ? 'Hat nicht geklappt. Bitte später nochmal.' : 'Keine Verbindung – später nochmal';
    }));
    Themes.apply(box); document.body.append(box); this.el = box;
    [...box.firstChild.children].forEach((v, i) => { if (!reduce) v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 80 * i, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }); });
  },

  /* ---------- Einstellungen › Deine Geräte ---------- */
  async loadList(after) {
    let l = null;
    try { const s = await Konto.token(); if (s) l = await Konto.api('user_devices?select=device_id,label,last_seen,signed_out_at&order=last_seen.desc', s); } catch (e) { l = null; }
    this.list = Array.isArray(l) ? l : []; this.listErr = !Array.isArray(l);
    if (after) after();
  },
  async signOut(dev) {
    try { const s = await Konto.token(); if (!s) return false; await Konto.api('rpc/device_sign_out', s, { method: 'POST', body: JSON.stringify({ p_device: dev }) }); return true; }
    catch (e) { return false; }
  },
  ago(iso) {
    const t = Date.parse(iso); if (isNaN(t)) return '';
    const m = Math.floor((Date.now() - t) / 60000);
    return m < 2 ? 'gerade aktiv' : m < 60 ? `zuletzt aktiv vor ${m} Min.` : m < 1440 ? `zuletzt aktiv vor ${Math.floor(m / 60)} Std.` : m < 2880 ? 'zuletzt aktiv gestern' : `zuletzt aktiv vor ${Math.floor(m / 1440)} Tagen`;
  },
};

/* Eigene Kalender-Einträge im Konto (my_events) */
const Privat = {
  busy: false, again: false, quiet: false, t: 0,
  /* Kalender gespeichert: kurz danach abgleichen */
  soon() { if (this.quiet || !Konto.signedIn()) return; clearTimeout(this.t); this.t = setTimeout(() => this.sync(), 4000); },
  /* Neuer Eintrag aus dem Lehrerzimmer („Nur für mich“, über bridge.js calPrivate); angemeldet = mit Kennung fürs Konto */
  add(json) {
    let o; try { o = JSON.parse(json); } catch (e) { return 0; }
    if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) return 0;
    const type = o.type === 'lek' || o.type === 'ex' ? o.type : 'own', imp = type !== 'own';
    const id = Math.max(Date.now(), ...Data.cal.map(e => +e.id || 0).map(n => n + 1));
    const e = { id, type, date: o.date, time: String(o.time || '').slice(0, 5), end: '', title: String(o.title || '').trim().slice(0, 200), loc: String(o.loc || '').slice(0, 200),
      note: '', rem: imp ? '1w' : 'none', app: true, push: true, cd: imp, n: 0, sub: '' };
    const u = Geraete.uid(); if (u && Konto.signedIn()) { e.pid = crypto.randomUUID ? crypto.randomUUID() : this.uuid(); e.pu = u; }
    Data.cal.push(e); Data.saveCal();
    if (typeof refreshDates === 'function') refreshDates();
    render(App.cur, false);
    return 1;
  },
  uuid() { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const x = Array.from(b, v => v.toString(16).padStart(2, '0')).join('');
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`; },
  kind: t => t === 'lek' || t === 'ex' ? t : 'own',
  sig(k, d, t, e, ti, l, n) { return [this.kind(k), d, String(t || '').slice(0, 5), String(e || '').slice(0, 5), (String(ti || '').trim() || 'Termin').slice(0, 200), String(l || '').slice(0, 200), String(n || '').slice(0, 2000)].join('\u0001'); },
  /* Zusatzfelder (Server Teil 20, Spalte extra) – gleiche Grenzen wie der Server (my_events_extra), gleich wie Geraete.kt */
  exOf(e) {
    const o = {}; const rem = String(e.rem == null ? 'none' : e.rem); if (/^[a-z0-9]{1,10}$/.test(rem)) o.rem = rem;
    o.app = e.app !== false; o.push = e.push !== false; o.cd = !!e.cd; o.n = Math.min(9999, Math.max(0, Math.floor(+e.n || 0))); o.sub = String(e.sub || '').slice(0, 20);
    if (e.res && typeof e.res === 'object') o.res = { ok: e.res.ok !== false, pts: String(e.res.pts || '').slice(0, 20), max: String(e.res.max || '').slice(0, 20), note: String(e.res.note || '').slice(0, 500) };
    return o;
  },
  exSig(x) { const o = x && typeof x === 'object' ? x : {}, r = o.res && typeof o.res === 'object' ? o.res : null;
    return [o.rem == null ? 'none' : String(o.rem), o.app !== false, o.push !== false, !!o.cd, Math.floor(+o.n || 0), String(o.sub || ''),
      r ? [r.ok !== false, String(r.pts || ''), String(r.max || ''), String(r.note || '')].join('\u0003') : '-'].join('\u0002'); },
  /* x = Server hat die Spalte extra: Zusatzfelder zählen beim Vergleich mit */
  sigEv(e, x) { return this.sig(e.type, e.date, e.time, e.end, e.title, e.loc, e.note) + (x ? '\u0001' + this.exSig(this.exOf(e)) : ''); },
  sigSrv(o, x) { return this.sig(o.kind, o.on_date, o.at_time, o.end_time, o.title, o.place, o.note) + (x ? '\u0001' + this.exSig(o.extra) : ''); },
  pay(e) { return { id: e.pid, kind: this.kind(e.type), title: (String(e.title || '').trim() || 'Termin').slice(0, 200), date: e.date, time: String(e.time || '').slice(0, 5), end: String(e.end || '').slice(0, 5), loc: String(e.loc || '').slice(0, 200), note: String(e.note || '').slice(0, 2000), extra: this.exOf(e) }; },
  /* Grundfelder aus dem Konto */
  core(e, o) { Object.assign(e, { type: this.kind(o.kind), date: o.on_date, time: o.at_time ? String(o.at_time).slice(0, 5) : '', end: o.end_time ? String(o.end_time).slice(0, 5) : '', title: o.title || '', loc: o.place || '', note: o.note || '' }); },
  /* Zusatzfelder aus dem Konto. keepRes = beim Zusammenführen: Ergebnis, das nur hier steht, bleibt */
  exTake(e, j, keepRes) {
    if (keepRes) {   // zusammenführen: was nur hier vom Üblichen abweicht, bleibt (Konto hat dort den üblichen Wert)
      const imp = this.kind(e.type) !== 'own', def = { rem: imp ? '1w' : 'none', app: true, push: true, cd: imp, n: 0, sub: '' };
      const cur = { rem: e.rem == null ? def.rem : e.rem, app: e.app !== false, push: e.push !== false, cd: !!e.cd, n: +e.n || 0, sub: e.sub || '' };
      Object.keys(def).forEach(k => { if (j[k] !== undefined && (j[k] !== def[k] || cur[k] === def[k])) e[k] = j[k]; });
      if (j.res && typeof j.res === 'object') e.res = { ok: j.res.ok !== false, pts: j.res.pts || '', max: j.res.max || '', note: j.res.note || '' };
      return;
    }
    ['rem', 'app', 'push', 'cd', 'n', 'sub'].forEach(k => { if (j[k] !== undefined) e[k] = j[k]; });
    if (j.res && typeof j.res === 'object') e.res = { ok: j.res.ok !== false, pts: j.res.pts || '', max: j.res.max || '', note: j.res.note || '' }; else if (!keepRes) delete e.res;
  },
  hasEx: o => !!(o && o.extra && typeof o.extra === 'object' && Object.keys(o.extra).length),
  noExtraAt: 0, bulkOk: false,
  /* Zuletzt abgeglichener Stand je Kennung (nur für dieses Konto), unter „ffpv“ (nicht im Speicherstand) */
  known(uid) { try { const o = JSON.parse(localStorage.getItem('ffpv') || '{}'); return o.uid === uid && o.k ? o.k : {}; } catch (e) { return {}; } },
  saveKnown(uid, k) { localStorage.setItem('ffpv', JSON.stringify({ uid, ok: true, k })); },
  /* Abgleich hat hier für das angemeldete Konto schon geklappt: my_events ist die eine Quelle für den Kalender,
     die Konto-Sicherung (konto.js) lässt ihn dann weg – kein zweiter Abgleich, keine Konflikte */
  active() { try { const u = Geraete.uid(), o = JSON.parse(localStorage.getItem('ffpv') || '{}'); return !!u && !!o.ok && o.uid === u && Konto.signedIn(); } catch (e) { return false; } },
  /* Gleicher Termin auf zwei Geräten: Titel + Datum + Uhrzeit */
  key(ti, d, t) { return (String(ti || '').trim() || 'Termin').slice(0, 200).toLowerCase() + '\u0001' + d + '\u0001' + String(t || '').slice(0, 5); },

  /* Abgleich aller eigenen Kalender-Einträge (Lehrgangs-Kopien stehen nicht in Data.cal und bleiben außen vor).
     Einträge ohne Kennung (alte Termine, erster Abgleich, nach dem Zurückholen einer Sicherung) werden zuerst mit dem Konto
     verknüpft: gleicher Titel + Datum + Uhrzeit = derselbe Termin (keine Doppelten). In so einer Runde wird im Konto nichts gelöscht. */
  async sync() {
    if (this.busy) { this.again = true; return; }
    if (!Konto.signedIn() || Geraete.out()) return;
    const uid = Geraete.uid(); if (!uid) return;
    const known = Object.assign({}, this.known(uid)), has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    this.busy = true; this.again = false;
    try {
      const s = await Konto.token(); if (!s || s.uid !== uid) return;
      // mit Zusatzfeldern (Teil 20); fehlt die Spalte, antwortet der Server mit 400 → wie vorher ohne
      const q = 'my_events?select=id,kind,title,on_date,at_time,end_time,place,note';
      let rows = null, x = false, old = Date.now() - this.noExtraAt < 10 * 60000;
      if (!old) { try { rows = await Konto.api(q + ',extra', s); x = true; } catch (e) { if (/Fehler 400/.test(e.message)) { old = true; this.noExtraAt = Date.now(); } else throw e; } }
      if (old) rows = await Konto.api(q, s);
      if (!Array.isArray(rows) || Geraete.uid() !== uid) return;
      const srv = {}, ss = {}; rows.forEach(o => { srv[o.id] = o; ss[o.id] = this.sigSrv(o, x); });
      { const c = Store.get('cal', null); if (Array.isArray(c)) Data.cal = c; }   // neuester Stand (der Chat schreibt direkt in den Speicher)
      const fresh = Data.cal.filter(e => !e.pid), adopt = fresh.length > 0;
      if (adopt) {
        const linked = new Set(Data.cal.filter(e => e.pid && e.pu === uid).map(e => e.pid)), free = {};
        rows.forEach(o => { if (!linked.has(o.id)) { const k = this.key(o.title, o.on_date, o.at_time); (free[k] = free[k] || []).push(o.id); }; });
        fresh.forEach(e => {
          const l = free[this.key(e.title, e.date, e.time)], m = l && l.shift();
          // verknüpft: Stand im Konto gilt (Notiz, Ort, Zusatzfelder …); ein Ergebnis, das nur hier steht, bleibt und wird hochgeladen
          if (m) { const o = srv[m]; e.pid = m; e.pu = uid; this.core(e, o); if (x && this.hasEx(o)) this.exTake(e, o.extra, true);
            known[m] = ss[m]; }
          else { e.pid = crypto.randomUUID ? crypto.randomUUID() : this.uuid(); e.pu = uid; }
        });
        this.quiet = true; try { Data.saveCal(); } finally { this.quiet = false; }
        if (typeof refreshDates === 'function') refreshDates(); render(App.cur, false);
      }
      // Erster Abgleich mit Zusatzfeldern (Teil 20 neu, gemerkter Stand noch ohne): zusammenführen, nichts verlieren.
      // Stehen im Konto schon Zusatzfelder (anderes Gerät war schneller), gelten die; ein Ergebnis, das nur hier steht, bleibt.
      // Danach lädt dieses Gerät hoch, was es mehr hat.
      if (x) { let merged = false;
        Object.keys(known).forEach(p => { const k = known[p]; if (k.includes('\u0002') || !has(srv, p)) return;
          const o = srv[p], e = Data.cal.find(v => v.pid === p && v.pu === uid);
          if (e && this.hasEx(o) && this.sigEv(e, false) === k) { this.exTake(e, o.extra, true); merged = true; }
          known[p] = k + '\u0001' + ss[p].slice(ss[p].lastIndexOf('\u0001') + 1);
        });
        if (merged) { this.quiet = true; try { Data.saveCal(); } finally { this.quiet = false; } }
      }
      const mine = {}, pay = {};
      Data.cal.filter(e => e.pid && e.pu === uid).forEach(e => { mine[e.pid] = this.sigEv(e, x); pay[e.pid] = this.pay(e); });
      // hier gelöscht = war abgeglichen, liegt im Konto, fehlt hier. Fehlt fast alles auf einmal: lieber zurückholen
      let gone = Object.keys(known).filter(p => has(srv, p) && !has(mine, p));
      // ausgenommen: ausdrücklich gelöscht (Auswahl, „Vergangene/Alle löschen“ – Data.removeWhere)
      const lost = !this.bulkOk && gone.length > 3 && gone.length * 2 > Object.keys(known).length; this.bulkOk = false;
      if (lost || adopt) gone = [];
      const push = Object.keys(mine).filter(p => has(ss, p) ? ss[p] !== mine[p] && mine[p] !== known[p] : !has(known, p));
      const pull = Object.keys(srv).filter(p => has(mine, p) ? mine[p] !== ss[p] && mine[p] === known[p] : !gone.includes(p));
      const drop = Object.keys(mine).filter(p => !has(srv, p) && has(known, p));   // auf einem anderen Gerät gelöscht
      let okPush = true, okDel = true;
      for (let i = 0; i < push.length; i += 200) {
        try { await Konto.api('rpc/my_events_put', s, { method: 'POST', body: JSON.stringify({ p: push.slice(i, i + 200).map(p => pay[p]) }) }); } catch (e) { okPush = false; }
      }
      if (gone.length) { try { await Konto.api('rpc/my_events_del', s, { method: 'POST', body: JSON.stringify({ p_ids: gone }) }); } catch (e) { okDel = false; } }
      const nk = {};
      Object.keys(srv).forEach(p => {
        if (gone.includes(p)) { if (!okDel && has(known, p)) nk[p] = known[p]; }
        else if (pull.includes(p)) nk[p] = ss[p];
        else if (push.includes(p)) { if (okPush) nk[p] = mine[p]; else if (has(known, p)) nk[p] = known[p]; }
        else if (mine[p] === ss[p]) nk[p] = ss[p];
        else if (has(known, p)) nk[p] = known[p];
      });
      if (okPush) push.filter(p => !has(srv, p)).forEach(p => { nk[p] = mine[p]; });
      this.take(uid, mine, pull.map(p => srv[p]), drop, x);
      this.saveKnown(uid, nk);
    } catch (e) { /* ohne Netz / ohne Teil 19: nächstes Mal */ }
    finally { this.busy = false; if (this.again) { this.again = false; this.soon(); } }
  },
  /* Änderungen aus dem Konto in den Kalender übernehmen – nur Einträge, die seit dem Lesen niemand angefasst hat */
  take(uid, mine, pull, drop, xs) {
    let changed = false;
    drop.forEach(p => { const e = Data.cal.find(x => x.pid === p && x.pu === uid); if (e && this.sigEv(e, xs) === mine[p]) { Data.cal = Data.cal.filter(x => x !== e); changed = true; } });
    pull.forEach(o => {
      let e = Data.cal.find(x => x.pid === o.id && x.pu === uid);
      if (e && this.sigEv(e, xs) !== mine[o.id]) return;
      const k = this.kind(o.kind), imp = k !== 'own';
      if (!e) { e = { id: Math.max(Date.now(), ...Data.cal.map(x => (+x.id || 0) + 1)), rem: imp ? '1w' : 'none', app: true, push: true, cd: imp, n: 0, sub: '', pid: o.id, pu: uid }; Data.cal.push(e); }
      this.core(e, o);
      // Zusatzfelder nur, wenn im Konto welche stehen (leer = von einer Fassung ohne Zusatzfelder: hier nichts verlieren)
      if (xs && this.hasEx(o)) this.exTake(e, o.extra, false);
      changed = true;
    });
    if (changed) { this.quiet = true; try { Data.saveCal(); } finally { this.quiet = false; } if (typeof refreshDates === 'function') refreshDates(); render(App.cur, false); }
  },
};
window.Geraete = Geraete; window.Privat = Privat;

/* Kalender gespeichert → abgleichen */
{ const sc0 = Data.saveCal; Data.saveCal = function (...a) { const r = sc0.apply(this, a); Privat.soon(); return r; }; }
/* Termine aus dem Chat (bridge.js calAdopt/calUndo) landen direkt im Speicher und kommen über syncFromStore an → auch abgleichen */
{ const sf0 = window.syncFromStore; window.syncFromStore = function (...a) { const r = sf0.apply(this, a); Privat.soon(); return r; }; }
/* Hier abgemeldet: nichts mehr ins Konto schreiben, Lehrgang nicht abgleichen (letzter Stand bleibt) */
{ const s0 = Lg.sync; Lg.sync = function (...a) { if (Geraete.out()) return; return s0.apply(this, a); }; }
{ const p0 = Konto.push; Konto.push = function (...a) { if (Geraete.out()) return; return p0.apply(this, a); }; }
{ const c0 = Konto.check; Konto.check = function (...a) { if (Geraete.out()) return; return c0.apply(this, a); }; }
/* Beim Start, bei Rückkehr in die App (höchstens 1×/Minute) und alle 5 Minuten */
setTimeout(() => Geraete.check(), 1500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Geraete.check(); });
setInterval(() => { if (!document.hidden) Geraete.check(); }, 5 * 60000);
