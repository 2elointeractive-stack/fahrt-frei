/* Fahrt frei – Sicherung im Konto (Wunsch 12.12.2026, Vorschau prototype/konto-sicherung.html) · 2Elo Interactive
   Gleiches Verfahren wie Konto.kt in der Android-App: Karten, Lernstand und Einstellungen liegen zusätzlich
   im eigenen Konto (Supabase, Tabelle user_backup). Inhalt = derselbe Speicherstand wie die Datei (Backup.make).
   Der Kalender liegt einzeln im Konto (my_events, Privat in geraete.js); sobald das hier läuft, bleibt er in der Sicherung draußen.
   Grund: Wer die Web-App vom Home-Bildschirm löscht, verliert sonst alles, was im Browser gespeichert war.
   - Gesichert wird beim Verlassen der App und jede Minute, wenn sich etwas geändert hat; „Jetzt sichern“ in den Einstellungen.
   - Beim Öffnen: neuerer Stand im Konto → leeres Gerät: „Deine Sicherung ist da“ · hier nichts geändert: still übernehmen ·
     beide geändert: selbst wählen. Ein leeres Gerät überschreibt nie eine Sicherung mit Karten.
   Der Abgleich-Stand liegt unter „ffk“ (nicht „ff.“), damit er nicht selbst im Speicherstand landet. */
'use strict';
const Konto = {
  URL: 'https://gtvbmnlmlhcucsmwhgfu.supabase.co', KEY: 'sb_publishable_GkCF_Anz_7PXEQBGx5PKOA_EGy9JrZY',   // nur der öffentliche Schlüssel
  busy: false, checkedAt: 0,
  st() { try { return JSON.parse(localStorage.getItem('ffk') || '{}'); } catch (e) { return {}; } },
  put(o) { localStorage.setItem('ffk', JSON.stringify(Object.assign(this.st(), o))); },
  get on() { return this.st().on !== false; },
  set on(v) { this.put({ on: !!v }); },
  signedIn() { const s = Store.get('chatSess', null); return !!(s && s.rt && s.uid); },

  /* ---------- Stand vergleichen ---------- */
  hash(s) { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return String(x); },
  v(bk, k) { const o = bk && bk.data && bk.data[k]; return o ? String(o.v) : ''; },
  mean(bk) { return this.hash(this.v(bk, 'cards')); },   // nur was zählt: Karten (der Kalender wird einzeln abgeglichen, Privat in geraete.js)
  full(bk) { return this.hash(JSON.stringify(bk.data || {})); },
  cards(bk) { try { return JSON.parse(this.v(bk, 'cards') || '[]').length; } catch (e) { return 0; } },
  empty(bk) { const l = this.v(bk, 'learnfirst'); return this.cards(bk) === 0 && (!l || l === '0'); },
  /* Eigener Stand für die Sicherung im Konto. Läuft der Kalender-Abgleich (Privat.active), bleibt der Kalender draußen:
     eine Quelle (my_events), und Zurückholen überschreibt nie neuere Termine. Die Datei „Speicherstand“ nimmt ihn weiter mit. */
  calOwn() { return !!(window.Privat && Privat.active()); },
  local() { const b = JSON.parse(Backup.make()); if (this.calOwn() && b.data) delete b.data.cal; return b; },
  ct(n) { return n === 1 ? '1 Karte' : `${n} Karten`; },
  when(iso) { const d = new Date(iso); if (isNaN(d)) return 'kürzlich'; const p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}. um ${p(d.getHours())}:${p(d.getMinutes())}`; },

  /* ---------- Server ---------- */
  async token() {
    let s = Store.get('chatSess', null); if (!s || !s.rt || !s.uid) return null;
    if (Date.now() > (s.exp || 0)) {
      const r = await fetch(this.URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: this.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.rt }) });
      if (!r.ok) return null;
      const j = await r.json();
      // gleiche Form wie der Chat (chat-live.js setSess) – der Chat nimmt die neueste Anmeldung über Android.sess()
      s = { at: j.access_token, rt: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, uid: (j.user && j.user.id) || s.uid };
      Store.set('chatSess', s);
    }
    if (this.st().uid !== s.uid) localStorage.setItem('ffk', JSON.stringify({ on: this.on, uid: s.uid }));   // anderes Konto → Abgleich-Stand vergessen
    return s;
  },
  async api(path, s, opt = {}) {
    const h = { apikey: this.KEY, Authorization: 'Bearer ' + s.at, 'Content-Type': 'application/json' }; if (opt.prefer) h.Prefer = opt.prefer;
    const r = await fetch(this.URL + '/rest/v1/' + path, { method: opt.method || 'GET', headers: h, body: opt.body });
    if (!r.ok) throw new Error('Fehler ' + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  },
  head(s) { return this.api(`user_backup?select=updated_at,cards,device&user_id=eq.${s.uid}`, s).then(a => (a && a[0]) || {}); },
  fetchRow(s) { return this.api(`user_backup?select=data,updated_at,cards,device&user_id=eq.${s.uid}`, s).then(a => a && a[0]); },

  /* ---------- Sichern ---------- */
  async push(manual = false) {
    if (!this.signedIn()) { if (manual) toast('Melde dich zuerst im Chat an'); return; }
    if ((!manual && !this.on) || this.busy) return;
    let bk; try { bk = this.local(); } catch (e) { return; }
    const f = this.full(bk); if (!manual && f === this.st().full) return;
    this.busy = true; let msg = null, klaeren = false;
    try {
      const s = await this.token(); if (!s) { msg = 'Keine Verbindung – später nochmal'; return; }
      const hd = await this.head(s);
      if (hd.updated_at && hd.updated_at !== this.st().sync) { klaeren = true; return; }   // anderer Stand im Konto → klären statt überschreiben (erst nach finally, sonst setzte finally busy mitten im Klären zurück)
      if (this.empty(bk) && hd.cards > 0) return;   // leeres Gerät überschreibt nie eine Sicherung mit Karten
      const row = (await this.api('user_backup?on_conflict=user_id', s, { method: 'POST', prefer: 'resolution=merge-duplicates,return=representation',
        body: JSON.stringify({ user_id: s.uid, data: bk, cards: this.cards(bk), device: /iP(hone|ad|od)/.test(navigator.userAgent) ? 'iPhone' : 'Browser' }) }))[0];
      this.put({ sync: row.updated_at, full: f, mean2: this.mean(bk), at: Date.now(), cards: this.cards(bk) });
      if (manual) msg = 'Gesichert – ' + this.ct(this.cards(bk));
    } catch (e) { msg = 'Keine Verbindung – später nochmal'; }
    finally { this.busy = false; if (manual && msg) toast(msg); }
    if (klaeren) return this.check(true);
  },

  /* ---------- Beim Öffnen: liegt im Konto ein neuerer Stand? ---------- */
  async check(force = false, manual = false) {
    if (!this.signedIn() || (!this.on && !manual) || this.busy) return;
    if (!force && Date.now() - this.checkedAt < 60000) return;
    this.checkedAt = Date.now(); this.busy = true;
    let next = null;
    try {
      const s = await this.token(); if (!s) return;
      const hd = await this.head(s);
      if (!hd.updated_at) { next = () => { if (manual) toast('Im Konto liegt noch keine Sicherung'); this.push(); }; return; }
      if (hd.updated_at === this.st().sync && !manual) { next = () => this.push(); return; }
      const row = await this.fetchRow(s); if (!row || !row.data) return;
      next = () => this.decide(row, manual);
    } catch (e) { if (manual) toast('Keine Verbindung – später nochmal'); }
    finally { this.busy = false; if (next) next(); }
  },
  /* Gemerkter Vergleichswert von früher (Karten + Kalender, „mean“) → neue Berechnung (nur Karten, „mean2“).
     Nur wenn sich belegen lässt, dass die Karten seit dem letzten Abgleich gleich sind: Der alte Wert passt zu den Karten
     von jetzt mit dem Kalender von jetzt (auch ohne die Kennungen, die der Kalender-Abgleich ergänzt). Sonst bleibt „mean2“
     leer, und ein echter Unterschied wird weiter gefragt. Gleich wie Konto.kt. */
  migrateMean(bk) {
    const k = this.st(); if ('mean2' in k) return;
    let ok = false;
    if (k.mean) try {
      const all = JSON.parse(Backup.make()), cards = this.v(all, 'cards'), cal = this.v(all, 'cal');
      let bare = cal; try { bare = JSON.stringify(JSON.parse(cal).map(e => { const c = Object.assign({}, e); delete c.pid; delete c.pu; return c; })); } catch (e) {}
      ok = [cal, bare].some(c => this.hash(cards + '|' + c) === k.mean);
    } catch (e) {}
    const n = this.st(); delete n.mean; n.mean2 = ok ? this.mean(bk) : ''; localStorage.setItem('ffk', JSON.stringify(n));
  },
  decide(row, manual) {
    const srv = row.data, u = row.updated_at; let bk; try { bk = this.local(); } catch (e) { return; }
    this.migrateMean(bk);
    const k = this.st();
    if (manual) return this.ask(row, bk, !this.empty(bk));
    if (this.empty(bk)) { if (this.cards(srv) > 0 || !this.empty(srv)) return this.ask(row, bk, false); this.put({ sync: u }); return this.push(); }
    if (this.mean(srv) === this.mean(bk)) { this.put({ sync: u, mean2: this.mean(bk) }); return this.push(); }
    if (k.sync && this.mean(bk) === k.mean2) return this.take(row, true);
    this.ask(row, bk, true);
  },

  /* ---------- Blätter ---------- */
  ask(row, bk, conflict) {
    // nicht unter „Bevor es losgeht“ oder ein anderes Blatt legen – warten, bis frei ist
    if ((Sheet.el && Sheet.el.isConnected) || document.querySelector('.legal')) { setTimeout(() => this.ask(row, bk, conflict), 800); return; }
    const srv = row.data, dev = esc(row.device || 'Gerät'), n = this.cards(srv);
    let nCal = 0; try { nCal = JSON.parse(this.v(srv, 'cal') || '[]').length; } catch (e) {}
    const calTx = srv && srv.data && srv.data.cal ? `, ${nCal} Kalender-Einträge` : '';
    Sheet.open((col) => {
      if (!conflict) {
        col.append(h(`<h2 class="shh">Deine Sicherung ist da</h2>`),
          h(`<p class="shtext">In deinem Konto liegt ein Stand vom ${this.when(row.updated_at)} (${dev}): ${this.ct(n)}${calTx}, dazu Lernstand und Einstellungen.</p>`),
          btn('Alles zurückholen', '', () => { Sheet.close(); this.take(row, false); }),
          btn('Neu anfangen', 'ghost mt10', () => { this.put({ sync: row.updated_at }); Sheet.close(); toast('Deine Sicherung wird ersetzt, sobald du hier etwas lernst'); }));
      } else {
        col.append(h(`<h2 class="shh">Zwei verschiedene Stände</h2>`),
          h(`<p class="shtext">Auf diesem Gerät und in deinem Konto liegen unterschiedliche Karten. Welchen Stand willst du behalten?</p>`),
          h(`<div class="glass mrow mt10" style="--r:18px;display:block"><div class="tx"><b>Dieses Gerät</b><span>${this.ct(this.cards(bk))}</span></div>
             <div class="tx" style="margin-top:10px"><b>Im Konto (${dev})</b><span>${this.ct(n)} · ${this.when(row.updated_at)}</span></div></div>`),
          btn('Stand aus dem Konto nehmen', 'mt18', () => { Sheet.close(); this.take(row, false); }),
          btn('Diesen Stand behalten', 'ghost mt10', () => { this.put({ sync: row.updated_at, full: '' }); Sheet.close(); this.push(true); }));
      }
    });
  },
  /* Stand aus dem Konto übernehmen: wie „Speicherstand hochladen“, danach neu laden */
  take(row, quiet) {
    // Kalender bleibt, wenn er schon einzeln abgeglichen wird oder die Sicherung keinen hat (my_events = die eine Quelle).
    // Eine ältere Sicherung mit Kalender auf einem Gerät ohne Abgleich: übernehmen; Privat verknüpft die Einträge danach
    // über Titel + Datum + Uhrzeit mit dem Konto, ohne Doppelte.
    try {
      const d = JSON.parse(JSON.stringify(row.data));
      if (d.data && (this.calOwn() || !d.data.cal)) { Store.set('cal', Data.cal); d.data.cal = { t: 's', v: JSON.stringify(Data.cal) }; }
      Backup.restore(JSON.stringify(d));
    } catch (e) { toast('Zurückholen hat nicht geklappt'); return; }
    this.put({ sync: row.updated_at, full: '', mean2: this.mean(row.data), at: Date.now(), cards: this.cards(row.data) });
    sessionStorage.setItem('ff.toast', quiet ? 'Neuer Stand aus deinem Konto übernommen' : 'Alles zurückgeholt – ' + this.ct(this.cards(row.data)));
    location.reload();
  },

  /* ---------- Einstellungen ---------- */
  status() {
    if (!this.signedIn()) return 'Melde dich im Chat an – dann wird alles automatisch gesichert';
    if (!this.on) return 'Aus – deine Sachen liegen nur auf diesem Gerät';
    const k = this.st(); if (!k.at) return 'Noch nicht gesichert';
    const m = Math.floor((Date.now() - k.at) / 60000);
    const ago = m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.floor(m / 60)} Std.` : `vor ${Math.floor(m / 1440)} Tagen`;
    return `Gesichert · ${ago} · ${this.ct(k.cards || 0)}`;
  },
  start() {
    setTimeout(() => this.check(), 4000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.push(); else this.check(); });
    window.addEventListener('pagehide', () => this.push());
    setInterval(() => { if (!document.hidden) this.push(); }, 60000);
  },
};
window.Konto = Konto;
