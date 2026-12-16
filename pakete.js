/* Pakete (Lehrerzimmer Schritt 2) – verschlüsselte Inhalte je Bereich mit Leihschlüssel auf 14 Tage. ENTWURF 16.12.2026.
   Gleicher Stand wie Pakete.kt in der Android-App. Läuft im Fenster und im Service Worker (kein DOM nötig).

   WEICHE: Steht ein Bereich nicht in pack_list() (Server, Teil 24), bleibt alles wie bisher: Pakete.file() gibt null,
   und die App nimmt die eingebauten Inhalte. Erst wenn Paket UND gültiger Schlüssel da sind, kommt der Inhalt aus dem Paket.

   Wo was liegt (IndexedDB „ff-pakete“):
     keys   Bereich → { version, key: CryptoKey (NICHT exportierbar, nur „decrypt“), exp, got }
     parts  Bereich|Teil → { version, sha, blob }   – nur Geheimtext; entschlüsselt wird je Datei im Arbeitsspeicher
     kv     „meta“ → { uid, srv (letzte Server-Uhr), list (pack_list), locks { Bereich: { opens_on, device } } }
   „gesperrt“ vom Server (oder laut Plan): Schlüssel, Teile und alles Entschlüsselte des Bereichs werden gelöscht.
   Anderes Konto oder abgemeldet: alles gelöscht.

   Paket-Datei (.ffp, gebaut mit werkzeuge/pakete_bauen.ps1 + PaketeBauen.java):
     "FFP1" | u32 L | IV+AES-GCM(Inhaltsverzeichnis-JSON) | je Datei IV+AES-GCM(Bytes)
     Zusatzdaten: "FFP1|<bereich>|<version>|<teil>|index" bzw. "FFP1|<bereich>|<version>|<pfad>"

   Einrichten:  Pakete.setup({ flavor:'w', uid:()=>…, device:()=>…, rpc:(fn,args)=>…, download:(path)=>ArrayBuffer, now?, fmt? })
                oder Pakete.setup(Pakete.konto(Konto, () => Geraete.id()))  (Web-App)
   Benutzen:    await Pakete.load(); Pakete.sync(); Pakete.state(area); Pakete.note(area); Pakete.startLine();
                await Pakete.file('sig301.json') → Blob | null;  await Pakete.url('sig/hp0.png') → blob:-Adresse | null */
(function (G) {
  'use strict';
  const DBN = 'ff-pakete', DAY = 864e5, WARN = 4 * DAY, SKEW = 10 * 60e3, RENEW = 60 * 60e3, MAGIC = 'FFP1';
  const te = new TextEncoder(), td = new TextDecoder();
  let cfg = null, dbp = null, busy = null, chan = null;
  const M = { meta: { uid: '', srv: 0, list: null, locks: {} }, keys: {}, parts: {}, idx: {}, urls: {}, lastSync: 0 };

  /* ---------- IndexedDB ---------- */
  const idb = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { const d = r.result; ['kv', 'keys', 'parts'].forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (store, mode, f) => { const d = await idb(); return new Promise((ok, no) => {
    const t = d.transaction(store, mode), s = t.objectStore(store); let out; const r = f(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => ok(out); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };
  const put = (s, k, v) => tx(s, 'readwrite', o => o.put(v, k));
  const del = (s, k) => tx(s, 'readwrite', o => o.delete(k));
  const all = async (s) => { const d = await idb(); return new Promise((ok, no) => { const out = {}; const t = d.transaction(s, 'readonly');
    const c = t.objectStore(s).openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out[x.key] = x.value; x.continue(); } };
    t.oncomplete = () => ok(out); t.onerror = () => no(t.error); }); };
  const saveMeta = () => put('kv', 'meta', M.meta);

  /* ---------- Hilfen ---------- */
  const now = () => (cfg && cfg.now ? cfg.now() : Date.now());
  const b64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = (buf) => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  const p2 = (n) => String(n).padStart(2, '0');
  const fmt = (t) => { if (cfg && cfg.fmt) return cfg.fmt(t); const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.`; };
  const iso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]).getTime() : NaN; };
  const ts = (s) => Date.parse(String(s || '').replace(/(\.\d{3})\d+/, '$1'));   // Server liefert Mikrosekunden (älteres Safari kann die nicht)
  const listed = (a) => (M.meta.list || []).find(x => x.area === a) || null;
  const myParts = (L) => (L.parts || []).filter(p => p.part[0] === (cfg ? cfg.flavor : 'w'));
  const tell = () => { try { chan && chan.postMessage('neu'); } catch (e) { } };
  async function gcm(key, u8, off, len, aad) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(off, off + 12), additionalData: te.encode(aad), tagLength: 128 }, key, u8.subarray(off + 12, off + len));
  }
  /* Inhaltsverzeichnis eines Teils lesen (prüft dabei Schlüssel, Bereich, Version und Teil) */
  async function index(blob, key, area, version, part) {
    const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    if (td.decode(head.subarray(0, 4)) !== MAGIC) throw new Error('kein Paket');
    const L = ((head[4] << 24) >>> 0) + (head[5] << 16) + (head[6] << 8) + head[7];
    const ix = new Uint8Array(await blob.slice(8, 8 + L).arrayBuffer());
    const j = JSON.parse(td.decode(await gcm(key, ix, 0, ix.length, `${MAGIC}|${area}|${version}|${part}|index`)));
    if (j.a !== area || j.v !== version || j.p !== part) throw new Error('Paket passt nicht');
    return { base: 8 + L, f: j.f };
  }

  /* ---------- Zustand ---------- */
  function valid(a) {
    const k = M.keys[a]; if (!k) return false; const t = now();
    return t < k.exp && t > (M.meta.srv || 0) - SKEW;   // Uhr zurückgestellt → gilt als abgelaufen
  }
  function complete(a) {
    const L = listed(a), k = M.keys[a]; if (!L || !k || k.version !== L.version) return false;
    const ps = myParts(L); return ps.length > 0 && ps.every(p => { const s = M.parts[a + '|' + p.part]; return s && s.sha === p.sha256 && s.version === L.version && s.ix; });
  }
  /* eingebaut · paket · gesperrt · online („Einmal mit Internet öffnen“) */
  function state(a) {
    if (!listed(a)) return 'eingebaut';
    if (M.meta.locks[a]) return 'gesperrt';
    if (valid(a) && complete(a)) return 'paket';
    return 'online';
  }
  function note(a) {
    const s = state(a);
    if (s === 'gesperrt') { const o = M.meta.locks[a].opens_on; return o ? `Gibt dein Lehrgang am ${fmt(iso(o))} frei.` : 'Noch nicht freigegeben.'; }
    if (s === 'online') return 'Einmal mit Internet öffnen.';
    return '';
  }
  /* Sperr-Text aus den Paketen – nur für Bereiche, die NICHT in der App stecken (cfg.builtin), sonst null (wie bisher) */
  function lockText(a) {
    if (!cfg || !cfg.builtin || cfg.builtin(a)) return null;
    const s = state(a); return s === 'gesperrt' || s === 'online' ? note(a) : null;
  }
  /* Kurzer Stand aller Bereiche (ändert er sich, baut die App die Seite neu auf) */
  const stamp = () => (M.meta.list || []).map(L => L.area + '=' + state(L.area)).join(',');
  /* ruhige Zeile auf Start, wenn ein Leihschlüssel bald abläuft (leer = nichts zeigen) */
  function startLine() {
    let min = Infinity; (M.meta.list || []).forEach(L => { if (state(L.area) === 'paket') min = Math.min(min, M.keys[L.area].exp); });
    if (min === Infinity || min - now() > WARN) return '';
    return min - now() < DAY ? 'Bitte heute einmal mit Internet öffnen.' : `Bitte bis ${fmt(min - DAY)} einmal mit Internet öffnen.`;
  }

  /* ---------- Laden (beim Start, und im Service Worker nach jeder Änderung) ---------- */
  async function load() {
    const kv = await all('kv'), keys = await all('keys'), parts = await all('parts');
    Object.keys(M.urls).forEach(p => { try { URL.revokeObjectURL(M.urls[p]); } catch (e) { } });
    M.meta = Object.assign({ uid: '', srv: 0, list: null, locks: {} }, kv.meta || {}); M.keys = keys; M.parts = {}; M.idx = {}; M.urls = {};
    for (const id of Object.keys(parts)) { const s = parts[id]; M.parts[id] = { version: s.version, sha: s.sha, blob: s.blob, ix: null }; }
    for (const L of M.meta.list || []) await build(L.area);
  }
  /* Verzeichnis eines Bereichs aufbauen (nur mit gültigem Schlüssel) */
  async function build(a) {
    Object.keys(M.idx).forEach(p => { if (M.idx[p].area === a) { delete M.idx[p]; if (M.urls[p]) { URL.revokeObjectURL(M.urls[p]); delete M.urls[p]; } } });
    const L = listed(a), k = M.keys[a]; if (!L || !k || k.version !== L.version || M.meta.locks[a]) return;
    for (const p of myParts(L)) {
      const s = M.parts[a + '|' + p.part]; if (!s || s.version !== L.version) continue;
      try { s.ix = await index(s.blob, k.key, a, L.version, p.part); } catch (e) { s.ix = null; continue; }
      Object.keys(s.ix.f).forEach(path => { const v = s.ix.f[path]; M.idx[path] = { area: a, version: L.version, s, o: v[0], n: v[1], t: v[2] }; });
    }
  }

  /* ---------- Löschen ---------- */
  async function wipe(a, lockInfo) {
    Object.keys(M.idx).forEach(p => { if (M.idx[p].area === a) { delete M.idx[p]; if (M.urls[p]) { URL.revokeObjectURL(M.urls[p]); delete M.urls[p]; } } });
    delete M.keys[a]; await del('keys', a);
    for (const id of Object.keys(M.parts)) if (id.startsWith(a + '|')) { delete M.parts[id]; await del('parts', id); }
    if (lockInfo) M.meta.locks[a] = lockInfo; else delete M.meta.locks[a];
    await saveMeta(); tell();
  }
  async function wipeAll() {
    Object.values(M.urls).forEach(u => { try { URL.revokeObjectURL(u); } catch (e) { } });
    M.keys = {}; M.parts = {}; M.idx = {}; M.urls = {}; M.meta = { uid: '', srv: 0, list: null, locks: {} };
    for (const s of ['kv', 'keys', 'parts']) await tx(s, 'readwrite', o => o.clear());
    tell();
  }
  /* Sperre laut Plan (my_course_plan, Schritt 1) – nur für Bereiche mit Paket; gilt wie „gesperrt“ vom Server */
  async function lockFromPlan(a, opensOn) { if (listed(a) && !M.meta.locks[a]) await wipe(a, { opens_on: opensOn || null, at: now(), plan: true }); }

  /* ---------- Abgleich mit dem Server ---------- */
  function sync(opt = {}) {
    if (busy) return busy;
    busy = (async () => {
      const uid = cfg.uid();
      if (!uid) { if (M.meta.uid || M.meta.list) await wipeAll(); return 'abgemeldet'; }
      if (M.meta.uid && M.meta.uid !== uid) await wipeAll();
      M.meta.uid = uid;
      // Teil 24 fehlt auf dem Server: nur alle 6 Stunden wieder nachsehen (keine Abrufe, keine 404 in der Konsole)
      if (!opt.force && M.meta.no24 && now() - M.meta.no24 < 6 * 3600e3 && !(M.meta.list || []).length) return 'ok';
      let list;
      try { list = await cfg.rpc('pack_list', {}); delete M.meta.no24; }
      catch (e) { if (e && e.status === 404) { list = []; M.meta.no24 = now(); } else return 'offline'; }   // 404 = Teil 24 noch nicht auf dem Server → keine Pakete
      if (!Array.isArray(list)) return 'offline';
      M.meta.list = list; M.lastSync = now();
      // Bereiche, deren Paket es nicht mehr gibt → zurück zu Eingebautem
      const names = new Set(list.map(L => L.area));
      const local = new Set([...Object.keys(M.keys), ...Object.keys(M.meta.locks), ...Object.keys(M.parts).map(id => id.split('|')[0])]);
      for (const a of local) if (!names.has(a)) await wipe(a);
      let res = 'ok';
      for (const L of list) {
        const a = L.area, k = M.keys[a];
        // neu fragen: fehlt, alt, abgelaufen, gesperrt – oder Paket noch nicht vollständig (z. B. Schlüssel passte nicht)
        if (opt.force || !k || k.version !== L.version || !valid(a) || now() - k.got > RENEW || M.meta.locks[a] || !complete(a)) {
          let r; try { r = await cfg.rpc('get_area_key', { p_area: a, p_device: cfg.device() }); } catch (e) { res = 'offline'; break; }
          if (r && r.server_now) M.meta.srv = Math.max(M.meta.srv || 0, ts(r.server_now) || 0);
          if (!r || r.nopack) { await wipe(a); continue; }
          if (r.locked) { await wipe(a, { opens_on: r.opens_on || null, device: r.device || null, at: now() }); continue; }
          if (r.key) {
            const raw = b64(r.key);
            const key = await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']); raw.fill(0);
            M.keys[a] = { version: r.version, key, exp: ts(r.expires_at), got: now() };
            await put('keys', a, M.keys[a]);
            if (M.meta.locks[a]) delete M.meta.locks[a];
          }
        }
        try { await fetchParts(L); } catch (e) { res = 'offline'; }
        await build(a);
      }
      await saveMeta(); tell();
      return res;
    })().finally(() => { busy = null; });
    return busy;
  }
  async function fetchParts(L) {
    const a = L.area, k = M.keys[a]; if (!k || k.version !== L.version || M.meta.locks[a]) return;
    const want = myParts(L), ids = new Set(want.map(p => a + '|' + p.part));
    for (const id of Object.keys(M.parts)) if (id.startsWith(a + '|') && (!ids.has(id) || M.parts[id].version !== L.version)) { delete M.parts[id]; await del('parts', id); }
    for (const p of want) {
      const id = a + '|' + p.part, s = M.parts[id];
      if (s && s.sha === p.sha256 && s.version === L.version) continue;
      const buf = await cfg.download(p.path);
      if (buf.byteLength !== p.size || hex(await crypto.subtle.digest('SHA-256', buf)) !== p.sha256) throw new Error('Paket beschädigt');
      const blob = new Blob([buf], { type: 'application/octet-stream' });
      await index(blob, k.key, a, L.version, p.part);   // passt der Schlüssel? sonst nicht speichern
      M.parts[id] = { version: L.version, sha: p.sha256, blob, ix: null };
      await put('parts', id, { version: L.version, sha: p.sha256, blob });
    }
  }

  /* ---------- Dateien lesen ---------- */
  const entry = (path) => { const e = M.idx[path]; return e && state(e.area) === 'paket' ? e : null; };
  async function file(path) {
    const e = entry(path); if (!e) return null;
    const k = M.keys[e.area];
    const u8 = new Uint8Array(await e.s.blob.slice(e.s.ix.base + e.o, e.s.ix.base + e.o + e.n).arrayBuffer());
    const pt = await gcm(k.key, u8, 0, u8.length, `${MAGIC}|${e.area}|${e.version}|${path}`);
    return new Blob([pt], { type: e.t });
  }
  async function url(path) { if (M.urls[path] && entry(path)) return M.urls[path]; const b = await file(path); if (!b) return null; return (M.urls[path] = URL.createObjectURL(b)); }
  async function json(path) { const b = await file(path); return b ? JSON.parse(await b.text()) : null; }
  /* Für den Service Worker: Antwort aus dem Paket oder null (dann normal weiter). root = „data/“-Ordner der Web-App */
  async function respond(pathname, root) {
    const i = pathname.indexOf(root || '/data/'); if (i < 0) return null;
    const p = decodeURIComponent(pathname.slice(i + (root || '/data/').length));
    const b = await file(p); return b ? new Response(b, { headers: { 'Content-Type': b.type, 'Cache-Control': 'no-store' } }) : null;
  }

  /* ---------- Einrichten ---------- */
  function setup(c) {
    cfg = Object.assign({ flavor: 'w' }, c);
    if (!chan && typeof BroadcastChannel !== 'undefined') { chan = new BroadcastChannel('ff-pakete'); chan.onmessage = () => load().catch(() => { }); }
    return api;
  }
  /* Web-App: Anbindung an Konto (konto.js) und die Geräte-Kennung (geraete.js) */
  function konto(K, devId) {
    const call = async (p, opt) => { const s = await K.token(); if (!s) throw Object.assign(new Error('abgemeldet'), { status: 401 });
      const r = await fetch(K.URL + p, Object.assign({}, opt, { headers: Object.assign({ apikey: K.KEY, Authorization: 'Bearer ' + s.at }, opt.headers || {}) }));
      if (!r.ok) throw Object.assign(new Error('Fehler ' + r.status), { status: r.status }); return r; };
    return {
      flavor: 'w', device: devId,
      uid: () => { try { const s = JSON.parse(localStorage.getItem('ff.chatSess') || 'null'); return (s && s.rt && s.uid) || ''; } catch (e) { return ''; } },
      rpc: async (fn, a) => { const t = await (await call('/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a || {}) })).text(); return t ? JSON.parse(t) : null; },
      download: async (path) => (await call('/storage/v1/object/authenticated/packs/' + path, { method: 'GET' })).arrayBuffer(),
    };
  }
  /* still erneuern, sobald Netz da ist (nur im Fenster) */
  function auto() {
    if (typeof addEventListener === 'undefined' || typeof document === 'undefined') return;
    addEventListener('online', () => sync());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && now() - M.lastSync > 5 * 60e3) sync(); });
    setInterval(() => { if (!document.hidden) sync(); }, 30 * 60e3);
  }

  const close = async () => { if (dbp) { (await dbp).close(); dbp = null; } };
  const api = { setup, konto, load, sync, auto, state, note, startLine, file, url, json, respond, lockFromPlan, wipeAll, close, lockText, stamp,
    areas: () => (M.meta.list || []).map(L => L.area),
    use: (a) => state(a) === 'paket', listed: (a) => !!listed(a), has: (p) => !!entry(p), areaOf: (p) => (M.idx[p] || {}).area || null,
    _M: M };
  G.Pakete = api;
})(typeof self !== 'undefined' ? self : this);
