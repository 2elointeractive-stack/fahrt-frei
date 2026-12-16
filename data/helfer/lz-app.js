'use strict';
/* Lehrerzimmer (16.12.2026) – eine Seite für Android (WebSheet) und Web-App (iframe), Aussehen aus lehrerzimmer.html.
   ?m=lz   (Standard) Lehrerzimmer für Leitung, Lehrer, Vertretung und Admin: Heute (+ Pinnwand) · Stoffplan · Klasse (+ Klassenstand) ·
           Termine (+ Aufgaben) · Team
   ?m=mein Lernende und alle ohne Lehrgang: mit Code oder QR-Code beitreten, Anfrage, Mitteilungen, Aufgaben abgeben, Unterlagen,
           eigene Kopien der Lehrgangs-Termine
   Dateien (Unterlagen, Foto/PDF als Abgabe), Rückmeldungen und „Mitteilung zurückholen“ brauchen Server-Teil 21; ohne ihn sagt
   die Seite das in einem Satz, alles andere läuft weiter.
   ?c=<Kopie> öffnet gleich diese Kopie · ?demo=lehrer|leitung|admin|lernend|wartet|ohne|lehrerohne: Test ohne Server (nur Vorschau),
   &ohne26=1: Server-Teil 26 (my_teacher, course_create_own) fehlt
   Was erlaubt ist, entscheidet der Server (server/supabase-chat-teil18-lehrgang.sql). Hier steht nur der öffentliche Schlüssel.
   Quelle: prototype/lz-app.js · Abgleich: werkzeuge/helfer_in_app.ps1 (Android) und web_daten.ps1 (Web). */
const SB = { url: 'https://gtvbmnlmlhcucsmwhgfu.supabase.co', key: 'sb_publishable_GkCF_Anz_7PXEQBGx5PKOA_EGy9JrZY' };
const APP = typeof Android !== 'undefined';
const Q = new URLSearchParams(location.search);
const MODE = Q.get('m') === 'mein' ? 'mein' : 'lz';
const DEMO = Q.get('demo') || '';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= Symbole (App-Symbolsatz, 24er Raster, Linie 1,8) ================= */
const I = {
  chevR: 'M9.5 5.5L16 12l-6.5 6.5', chevL: 'M14.5 5.5L8 12l6.5 6.5', chevD: 'M5.5 9.5L12 16l6.5-6.5', check: 'M5 12.5l4.5 4.5L19 7.5', xmark: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  plus: 'M12 5v14M5 12h14', pencil: 'M15.5 4.5l4 4L9 19H5v-4zM13.5 6.5l4 4', minus: 'M5 12h14',
  lock: 'M8 10.5V8a4 4 0 0 1 8 0v2.5M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12a1.5 1.5 0 0 1 1.5-1.5zM12 14.5v2.5',
  unlock: 'M8 10.5V8a4 4 0 0 1 7.6-1.7M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12a1.5 1.5 0 0 1 1.5-1.5zM12 14.5v2.5',
  cards: 'M8 6h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 16H5.5A1.5 1.5 0 0 1 4 14.5V5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5V6',
  people: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.3c1.8.8 3 2.8 3 5.7',
  person: 'M12 11.5a4 4 0 1 0 0-8a4 4 0 1 0 0 8zM4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5',
  cap: 'M3 8.5l9-4 9 4-9 4zM7 10.5V15c0 1.7 2.2 3 5 3s5-1.3 5-3v-4.5M21 8.5V14',
  cal: 'M7 5h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM4 10h16M9 3v4M15 3v4',
  house: 'M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19z',
  layers: 'M12 4l8.5 4.5L12 13 3.5 8.5zM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.5V12l3 2',
  doc: 'M7 3.5h6.5l5 5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5zM13.5 3.5v5h5M8.5 13h7M8.5 16.5h5',
  shield: 'M12 3.5l7 2.8v5.2c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6.3z', shieldChk: 'M12 3.5l7 2.8v5.2c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6.3zM9 12l2.2 2.2L15.5 10',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01', flag: 'M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11',
  qr: 'M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h2M19.5 14.5v2M14.5 19.5h5M17 17h.01',
  hourglass: 'M7 3.5h10M7 20.5h10M8 3.5c0 4 4 5 4 8.5s-4 4.5-4 8.5M16 3.5c0 4-4 5-4 8.5s4 4.5 4 8.5',
  share: 'M12 14.5V4M8 7.5l4-4 4 4M7 10.5h-.5A1.5 1.5 0 0 0 5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H17',
  signout: 'M14 4.5h3.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H14M10 8l-4 4 4 4M6 12h9',
  copy: 'M9 9h9.5a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 9 19zM15 9V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9',
  info: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 11v5.5M12 7.8h.01',
  camera: 'M4.5 8.5A1.5 1.5 0 0 1 6 7h2l1.5-2h5L16 7h2a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 18 19H6a1.5 1.5 0 0 1-1.5-1.5zM12 16a3 3 0 1 0 0-6a3 3 0 1 0 0 6z',
  scan: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10',
  eye: 'M2.5 12c1-2.5 4.5-7 9.5-7s8.5 4.5 9.5 7c-1 2.5-4.5 7-9.5 7s-8.5-4.5-9.5-7zM12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6z',
  refresh: 'M4.5 12a7.5 7.5 0 0 1 13.2-4.9M19.5 4v4h-4M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 20v-4h4',
  key: 'M8.5 9a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM11.7 10.3L19 3M16.5 5.5l2.5 2.5M14.3 7.7l1.8 1.8',
  book: 'M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2zM12 6.5v13',
  play: 'M8.5 6.2v11.6a1 1 0 0 0 1.52.85l9.3-5.8a1 1 0 0 0 0-1.7l-9.3-5.8A1 1 0 0 0 8.5 6.2z', dot: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  trash: 'M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l.8 11.6A1.5 1.5 0 0 0 8.8 20h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v5M14 11v5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0',
  mega: 'M4.5 10v4a1 1 0 0 0 1 1h2l7 4.5v-15L7.5 9h-2a1 1 0 0 0-1 1zM18 9.5a3.5 3.5 0 0 1 0 5M8 15l1 5',
  task: 'M4.5 6.5L6 8l2.5-2.5M4.5 12.5L6 14l2.5-2.5M4.5 18.5L6 20l2.5-2.5M12 7h7.5M12 13h7.5M12 19h7.5',
  upload: 'M12 15V4.5M7.5 9L12 4.5 16.5 9M5 15.5V18a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18v-2.5',
  undo: 'M9 5L4.5 9.5 9 14M4.5 9.5H14a5 5 0 0 1 0 10h-3',
  pin: 'M9 4.5h6l-1 5 3 3V14H7v-1.5l3-3zM12 14v6',
  send: 'M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5',
  search: 'M11 18a7 7 0 1 0 0-14a7 7 0 1 0 0 14zM16.2 16.2L20.5 20.5',
  metoo: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7zM3 20c0-3.3 2.7-6 6-6 1.5 0 2.9.5 4 1.4M18 13.5v6M15 16.5h6',
  merge: 'M6.5 4v4.5c0 3 5.5 4 5.5 7.5v4M17.5 4v4.5c0 3-5.5 4-5.5 7.5M9 17.5l3 3 3-3',
  anon: 'M3.5 9.5C6 8.5 9 8 12 8s6 .5 8.5 1.5c0 4-1.5 6.5-4.5 6.5-2 0-2.5-1.5-4-1.5s-2 1.5-4 1.5c-3 0-4.5-2.5-4.5-6.5zM7.8 11.6h1.6M14.6 11.6h1.6',
  folder: 'M3.5 7.5a2 2 0 0 1 2-2h3.6l2 2.2h7.4a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
  bubble: 'M5.5 5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5V17a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  bubbles: 'M4 5.5h10a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 14 14.5H8L4.5 17v-2.5A1.5 1.5 0 0 1 3 13V7a1.5 1.5 0 0 1 1-1.5zM18 9h1.5A1.5 1.5 0 0 1 21 10.5v6a1.5 1.5 0 0 1-1.5 1.5V20.5L16.5 18H12a1.5 1.5 0 0 1-1.5-1.5v-.5'
};
const FILL = new Set(['play', 'dot']);
const ic = (k, c = '') => `<svg class="s${FILL.has(k) ? ' fl' : ''}${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k] || ''}"/></svg>`;

/* ================= Datum ================= */
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dOf = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const T0 = () => dOf(iso(new Date()));
const TODAY = () => iso(new Date());
const addD = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return iso(d); };
const diff = (a, b) => Math.round((dOf(b) - dOf(a)) / 864e5);
const dm = s => { const d = dOf(s); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.`; };
const dmy = s => dm(s) + dOf(s).getFullYear();
const wdm = s => `${WD[dOf(s).getDay()]} ${dm(s)}`;
const hm = t => t ? String(t).slice(0, 5) : '';
function rel(s) { const n = diff(TODAY(), s); if (n === 0) return 'heute'; if (n === 1) return 'morgen'; if (n === -1) return 'gestern'; if (n > 1 && n < 7) return wdm(s); return dm(s); }
/* Zeitpunkte vom Server (UTC) in Ortszeit: Tag als „2026-12-16“, Uhrzeit als „08:14“ */
const dLoc = ts => ts ? iso(new Date(ts)) : '';
const tLoc = ts => ts ? new Date(ts).toTimeString().slice(0, 5) : '';
const when = ts => ts ? `${rel(dLoc(ts))}, ${tLoc(ts)}` : '';
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

/* ================= Server ================= */
let SESS = null;
function readSess() {
  try { if (APP && Android.sess) { const a = JSON.parse(Android.sess() || 'null'); if (a && a.rt) return a; } } catch (e) {}
  try { const a = JSON.parse(localStorage.getItem('ff_sess') || 'null'); if (a && a.rt) return a; } catch (e) {}
  return null;
}
const fail = (m, x = {}) => Object.assign(new Error(m), x);
async function token() {
  SESS = readSess(); if (!SESS) throw fail('Bitte zuerst im Chat anmelden.', { auth: true });
  if (Date.now() > (SESS.exp || 0)) {
    let r; try { r = await fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: SESS.rt }) }); }
    catch (e) { throw fail('Keine Internetverbindung', { offline: true }); }
    if (!r.ok) { const s2 = readSess(); if (s2 && s2.rt !== SESS.rt && Date.now() < s2.exp) { SESS = s2; return SESS.at; } throw fail('Bitte im Chat neu anmelden.', { auth: true }); }
    const j = await r.json();
    SESS = { at: j.access_token, rt: j.refresh_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000, uid: (j.user && j.user.id) || SESS.uid };
    try { if (APP && Android.saveSess) Android.saveSess(JSON.stringify(SESS)); } catch (e) {}
  }
  return SESS.at;
}
async function api(path, { method = 'GET', body } = {}) {
  if (DEMO) return Demo.api(path, method, body);
  const go = async () => { const h = { apikey: SB.key, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' };
    try { return await fetch(SB.url + '/rest/v1/' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), keepalive: document.visibilityState === 'hidden' }); }
    catch (e) { throw fail('Keine Internetverbindung', { offline: true }); } };
  let r = await go(); if (r.status === 401 && SESS) { SESS.exp = 0; r = await go(); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) throw fail((j && (j.message || j.hint)) || ('Fehler ' + r.status), { status: r.status });
  return j;
}
const rpc = (fn, a) => api('rpc/' + fn, { method: 'POST', body: a || {} });
const me = () => (DEMO ? 'u-me' : (SESS && SESS.uid) || '');
/* 404 = Funktion fehlt auf dem Server (Teil 21 noch nicht ausgeführt) */
const missing = e => !!e && (e.status === 404 || /could not find the function|schema cache/i.test(e.message || ''));

/* ================= Speicher „course“ (Server-Teil 21): Unterlagen und Abgabe-Dateien ================= */
const NO_STORE = 'Dateien sind auf dem Server noch nicht eingerichtet.';
async function storeFetch(path, init) {
  const go = async () => { try { return await fetch(SB.url + '/storage/v1/object/' + path, Object.assign({}, init, { headers: Object.assign({ apikey: SB.key, Authorization: 'Bearer ' + await token() }, init.headers || {}) })); }
    catch (e) { throw fail('Keine Internetverbindung', { offline: true }); } };
  let r = await go(); if (r.status === 401 && SESS) { SESS.exp = 0; r = await go(); }
  return r;
}
async function storeUp(path, blob) {
  if (DEMO) { await new Promise(r => setTimeout(r, 250)); return path; }
  const r = await storeFetch('course/' + path, { method: 'POST', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob });
  if (!r.ok) { const t = await r.text().catch(() => '');
    throw fail(/bucket not found/i.test(t) ? NO_STORE : r.status === 413 || /too large|exceeded the maximum/i.test(t) ? 'Die Datei ist zu groß, höchstens 25 MB' : /mime|type .* not supported/i.test(t) ? 'Nur PDF und Fotos' : /row-level security|unauthorized|403/i.test(t) ? NO_STORE : 'Hochladen ging nicht', { status: r.status }); }
  return path;
}
async function storeUrl(path) {
  const r = await storeFetch('sign/course/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 600 }) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.signedURL) throw fail(j && /bucket not found/i.test(j.message || j.error || '') ? NO_STORE : 'Die Datei ließ sich nicht öffnen', { status: r.status });
  return SB.url + '/storage/v1' + j.signedURL;
}
const storeDel = path => DEMO || !path ? Promise.resolve() : storeFetch('course/' + path, { method: 'DELETE' }).catch(() => {});
async function openFile(path, name) {
  if (DEMO) { say(`Öffnet „${name}“`); return; }
  try { const u = await storeUrl(path); if (APP && Android.openUrl) Android.openUrl(u, name || 'Datei'); else window.open(u, '_blank', 'noopener'); }
  catch (e) { say(errText(e)); }
}
/* Dateiname für den Speicher: nur Kleinbuchstaben, Ziffern, Bindestrich */
const slug = n => String(n || 'datei').toLowerCase().replace(/\.[a-z0-9]{1,5}$/, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'datei';
const extOf = f => /pdf/.test(f.type) ? 'pdf' : /png/.test(f.type) ? 'png' : /webp/.test(f.type) ? 'webp' : 'jpg';
/* Fotos vor dem Hochladen verkleinern (lange Seite 2000 px), PDFs bleiben, wie sie sind.
   Andere Bildformate als JPEG/PNG/WebP (vor allem HEIC vom iPhone) werden immer in JPEG umgewandelt – der Server nimmt nur
   JPEG, PNG, WebP und PDF. Kann der Browser das Bild nicht lesen, kommt ein Fehler mit Hinweis (pickPhoto zeigt ihn). */
const HEIC_MSG = 'Dieses Foto ist im Format HEIC, das dieser Browser nicht umwandeln kann. Bitte als JPEG speichern oder am iPhone unter Einstellungen › Kamera › Formate „Maximale Kompatibilität“ wählen.';
const isHeic = f => /hei[cf]/i.test(f.type || '') || (!f.type && /\.hei[cf]$/i.test(f.name || ''));
const plainImg = f => /^image\/(jpeg|png|webp)$/i.test(f.type || '');
async function drawable(f) {
  if (window.createImageBitmap) try { return await createImageBitmap(f); } catch (e) {}
  // Safari liest HEIC oft nur über <img>
  const u = URL.createObjectURL(f);
  try { const im = new Image(); im.src = u; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
async function shrink(f) {
  const conv = isHeic(f) || (/^image\//.test(f.type || '') && !plainImg(f));
  if (!conv && (!/^image\//.test(f.type) || f.size < 700000 || !window.createImageBitmap)) return f;
  try { const b = await drawable(f), bw = b.naturalWidth || b.width, bh = b.naturalHeight || b.height, s = Math.min(1, 2000 / Math.max(bw, bh)), c = document.createElement('canvas');
    if (!bw || !bh) throw new Error('leer');
    c.width = Math.round(bw * s); c.height = Math.round(bh * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close();
    const out = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)); if (!out) throw new Error('leer');
    const name = String(f.name || 'foto').replace(/\.[a-z0-9]{1,5}$/i, '') + '.jpg';
    return conv || out.size < f.size ? Object.assign(out, { name }) : f; }
  catch (e) { if (conv) throw fail(isHeic(f) ? HEIC_MSG : 'Dieses Bildformat geht nicht. Bitte ein JPEG- oder PNG-Foto wählen.'); return f; }
}

/* ================= Bereiche der App (Schlüssel wie im Server: karten:m4 · ueben · wissen:sig …) ================= */
const DECKS = ['Modul 1 & 2', 'Modul 3', 'Modul 4', 'Modul 5', 'Modul 6', 'Modul 7', 'Modul 8', 'Modul 9', 'Modul 10', 'Modul 11', 'Modul 12'];
const deckKey = d => { const n = String(d).match(/\d+/g); return n ? 'karten:m' + n.join('u') : null; };
const AREAS = [...DECKS.map(d => ({ k: deckKey(d), n: d, g: 'karten', i: 'cards' })),
  { k: 'ueben', n: 'Üben', g: 'ueben', i: 'check' },
  { k: 'wissen:sig', n: 'Signale', g: 'wissen', i: 'flag' }, { k: 'wissen:tm', n: 'Spurplan', g: 'wissen', i: 'layers' },
  { k: 'wissen:am', n: 'Arbeitsmittel', g: 'wissen', i: 'doc' }, { k: 'wissen:anl', n: 'Anlagen', g: 'wissen', i: 'book' }];
const GRP = [['karten', 'Karten'], ['ueben', 'Üben'], ['wissen', 'Wissen']];
const ALWAYS = ['Start', 'Chat', 'Kalender', 'Eigene Karten', 'Meine Unterlagen'];
const areaName = k => (AREAS.find(a => a.k === k) || { n: k || 'ohne Bereich' }).n;
const ROLE = { leitung: 'Leitung', lehrer: 'Lehrer', vertretung: 'Vertretung', lernend: 'Lernende(r)', admin: 'Admin' };
const KIND = { lek: 'LEK', unterricht: 'Unterricht', pruefung: 'Prüfung', sonstiges: 'Sonstiges' };

/* ================= Zustand ================= */
const LSK = 'ff_lz';
const saved = (() => { try { return JSON.parse(localStorage.getItem(LSK) || '{}'); } catch (e) { return {}; } })();
const S = {
  ready: false, err: '', admin: false, mine: [], adminList: null, users: null,
  cur: saved.cur || null, tab: saved.tab || 0, seg: Object.assign({ stoff: 0, log: 0, klasse: 0, termine: 0, pinn: 0, mein: 0, wm: 0, qf: 0, qt: 0 }, saved.seg || {}),
  /* Wochenplan: Woche relativ zu heute (gilt nur am selben Tag weiter) · Fragen: je Lehrgang { list, ok, at }, Bereich, Suche */
  wk: saved.wkDay === iso(new Date()) ? saved.wk | 0 : 0, qs: {}, qa: saved.qa || '', qq: '', qc: saved.qc || null, endOk: true,
  people: [], areas: [], topics: [], events: [], invites: [], log: null, reach: {}, showPast: false, showHid: false,
  calMonth: null, copies: [], evById: {}, codeInfo: null, codeTyped: '',
  /* Pinnwand, Aufgaben, Unterlagen, Klassenstand (Lehrkräfte: der gewählte Lehrgang) */
  posts: [], counts: {}, reads: new Set(), tasks: [], subs: [], files: [], stats: undefined, fbOk: true,
  /* Lernende: je laufendem Lehrgang { posts, tasks, subs (nur die eigenen), files } */
  lk: {}
};
const keep = () => { try { localStorage.setItem(LSK, JSON.stringify({ cur: S.cur, tab: S.tab, seg: S.seg, wk: S.wk, wkDay: TODAY(), qa: S.qa, qc: S.qc })); } catch (e) {} };
const course = () => S.mine.find(c => c.course_id === S.cur) || (S.adminList || []).find(c => c.course_id === S.cur) || null;
const myRole = () => { const c = S.mine.find(x => x.course_id === S.cur && x.status === 'aktiv'); return c ? c.role : S.admin ? 'admin' : ''; };
const isLead = () => S.admin || myRole() === 'leitung';
/* Eigenen Lehrgang anlegen (course_create_own, Teil 26): jede Lehrkraft (Haken oder Lehrkraft im Lehrgang) und Leitungen; fehlt Teil 26, nur der Admin */
const tchOk = () => !!(S.tch && (S.tch.teacher || S.tch.can_create));
const canOwn = () => !S.admin && tchOk() && !!S.tch.t26;
const canCreate = () => S.admin || canOwn();
const isStaffRole = r => r === 'leitung' || r === 'lehrer' || r === 'vertretung';
const staffCourses = () => S.mine.filter(c => isStaffRole(c.role) && c.status === 'aktiv');
const ended = () => (course() || {}).state === 'beendet';
const learners = () => S.people.filter(p => p.role === 'lernend' && p.status === 'aktiv');
const waiting = () => S.people.filter(p => p.role === 'lernend' && p.status === 'wartet');
const staff = () => S.people.filter(p => isStaffRole(p.role));
function areaState(k) {   // wie course_area_state im Server
  const x = S.areas.find(a => a.area === k);
  if (!x || x.mode === 'offen') return { st: 'offen' };
  if (x.mode === 'zu') return { st: 'zu' };
  if (x.mode === 'datum') return x.open_on <= TODAY() ? { st: 'offen' } : { st: 'geplant', d: x.open_on, how: 'datum' };
  const e = S.events.find(v => v.id === x.event_id);
  if (!e || e.cancelled_at) return { st: 'zu', note: 'Termin fehlt oder abgesagt' };
  if (e.on_date < TODAY()) return { st: 'offen' };
  return { st: 'geplant', d: addD(e.on_date, 1), how: 'termin', ev: e };
}
function areaTag(k) {
  const s = areaState(k);
  if (s.st === 'offen') return ['offen', 't-open'];
  if (s.st === 'zu') return ['zu', 't-zu'];
  return [s.how === 'termin' ? 'nach ' + KIND[s.ev.kind] : 'ab ' + dm(s.d), 't-date'];
}
function areaSub(k) {
  const s = areaState(k), x = S.areas.find(a => a.area === k);
  if (s.st === 'offen') return x && x.mode === 'datum' ? `offen seit ${dm(x.open_on)}` : 'offen für alle';
  if (s.st === 'zu') return s.note || 'zu, bis du es freigibst';
  if (s.how === 'termin') return `öffnet nach „${s.ev.title}“ (${dm(s.ev.on_date)})`;
  return `öffnet am ${wdm(s.d)}`;
}

/* ================= Bausteine ================= */
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const ini = n => String(n || '?').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
const av = (p, cls = '') => `<span class="av c${hash(p.user_id || p.name) % 6}${cls ? ' ' + cls : ''}">${esc(ini(p.name))}</span>`;
const sec = (t, right = '') => `<div class="sec st">${t}${right ? `<span class="sp"></span>${right}` : ''}</div>`;
const infoBox = (t, i = 'info') => `<div class="info st">${ic(i)}<div>${t}</div></div>`;
const empty = (i, t, s, btn = '') => `<div class="glass empty st"><div class="ei">${ic(i)}</div><b>${t}</b>${s ? `<p>${s}</p>` : ''}${btn}</div>`;
const seg = (name, labels, v, cls = '') => `<div class="seg st stay ${cls}" data-seg="${name}"><span class="lens"></span>${labels.map((l, i) => `<button class="f${i === v ? ' on' : ''}" data-a="seg" data-n="${name}" data-v="${i}">${l}</button>`).join('')}</div>`;
const dt = s => `<div class="dt${s === TODAY() ? ' today' : ''}"><b>${dOf(s).getDate()}</b><span>${MON[dOf(s).getMonth()]}</span></div>`;
const fld = (label, inner) => `<div class="fld st"><label>${label}</label>${inner}</div>`;
const shh = (t, s = '') => `<div class="shh"><div class="tx"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div><button class="xb f" data-a="shut" aria-label="Schließen">${ic('xmark')}</button></div>`;
const btn = (label, a, cls = 'pri', extra = '', icon = '') => `<button class="btn ${cls} f st" data-a="${a}" ${extra}>${icon ? ic(icon) : ''}${label}</button>`;
const say = (t, opt) => { try { Kapsel.zeig(t, opt || {}); } catch (e) { console.log(t); } };
const errText = e => e && e.auth ? e.message : e && e.offline ? 'Keine Internetverbindung' : (e && e.message) || 'Ging nicht';

/* ================= Laden ================= */
async function loadBase() {
  const [st, mine] = await Promise.all([rpc('my_state').catch(() => ({})), rpc('my_courses')]);
  S.admin = !!(st && st.is_admin); S.mine = mine || [];
  /* Lehrkraft und „darf eigenen Lehrgang anlegen“ (Server Teil 26). Ohne Teil 26 (404): Haken + Leitung irgendwo, anlegen nur der Admin */
  if (MODE === 'lz') S.tch = await rpc('my_teacher').then(t => Object.assign({}, t, { t26: true }), async e => { if (!missing(e)) throw e;
    const p = await api(`profiles?select=teacher&id=eq.${me()}`).catch(() => []), flag = !!(p && p[0] && p[0].teacher);
    return { teacher: flag, flag, can_create: flag || S.mine.some(c => c.role === 'leitung'), t26: false }; });
  if (S.admin && MODE === 'lz') S.adminList = await rpc('admin_courses').catch(() => []);
  const all = staffCourses().map(c => c.course_id).concat((S.adminList || []).map(c => c.course_id));
  if (MODE === 'lz' && (!S.cur || !all.includes(S.cur))) {
    const run = staffCourses().find(c => c.state === 'laufend') || staffCourses()[0] || (S.adminList || []).find(c => c.state === 'laufend') || (S.adminList || [])[0];
    S.cur = run ? run.course_id : null;
  }
}
async function loadCourse() {
  const c = S.cur; if (!c) { S.people = S.areas = S.topics = S.events = S.invites = S.posts = S.tasks = S.subs = S.files = []; return; }
  const [pp, ar, tp, ev, inv] = await Promise.all([rpc('course_people', { c }), api(`course_areas?select=area,mode,open_on,event_id&course_id=eq.${c}`),
    api(`course_topics?select=id,on_date,title,area&course_id=eq.${c}&order=on_date.asc.nullsfirst,id.asc`),
    loadEvents(c),
    api(`course_invites?select=id,code,kind,member_until,max_uses,uses,expires_at,revoked_at,created_at&course_id=eq.${c}&revoked_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&order=created_at.desc`).catch(() => [])]);
  S.people = pp || []; S.areas = ar || []; S.topics = tp || []; S.events = ev || []; S.invites = (inv || []).filter(i => i.uses < i.max_uses); S.log = null; S.reach = {};
  await Promise.all([loadBoard(c), loadMates(c).then(m => { S.mates = m; })]);
}
/* Termine mit Ende (Server Teil 22, ends_at); ohne die Spalte ohne Ende – der Wochenplan nimmt dann die Standarddauer */
const EVSEL = 'id,for_all,kind,title,on_date,at_time,place,cancelled_at,version', EVORD = 'order=on_date.asc,at_time.asc.nullsfirst';
const loadEvents = c => api(`course_events?select=${EVSEL},ends_at&course_id=eq.${c}&${EVORD}`).then(r => { S.endOk = true; return r; },
  e => { if (e && e.offline) throw e; return api(`course_events?select=${EVSEL}&course_id=eq.${c}&${EVORD}`).then(r => { S.endOk = false; return r; }); });
/* Unsichere Karten aus den Lehrgangs-Modulen (Android: Anlagen.kt, Web-App: bridge.js → Lg.weakCards). Nur Stapel + Frage. */
function weakCards() {
  try { if (APP && Android.weakCards) return JSON.parse(Android.weakCards() || '[]').slice(0, 400); } catch (e) {}
  return DEMO ? [{ deck: 'Modul 4', q: 'Wann ist eine Zugmeldung abzugeben?' }, { deck: 'Modul 3', q: 'Was regelt die Fahrordnung?' }] : [];
}
/* Chat im Lehrgang (Server Teil 21): wen ich ohne Kontaktanfrage anschreiben darf. null = auf dem Server noch nicht eingerichtet */
async function loadMates(c) { try { const r = await rpc('course_chat_people', { c }); return r || []; } catch (e) { return null; } }
/* Pinnwand, Aufgaben mit Abgaben, Unterlagen. Fehlt etwas auf dem Server, bleibt die Liste leer – der Rest läuft weiter. */
const SUBSEL = 'task_id,user_id,done_at,body,file_path';
const TASKSEL = 'id,kind,title,body,due_at,created_at';
/* Aufgaben mit Erinnerungs-Spalten (Teil 21), ohne sie wie bisher */
const loadTasks = c => api(`course_tasks?select=${TASKSEL},remind,reminded_at,deck&course_id=eq.${c}&order=due_at.asc.nullslast,created_at.asc`)
  .catch(() => api(`course_tasks?select=${TASKSEL}&course_id=eq.${c}&order=due_at.asc.nullslast,created_at.asc`)).catch(() => []);
async function loadSubs(q) {
  try { const r = await api(`course_submissions?select=${SUBSEL},feedback,feedback_at&${q}`); S.fbOk = true; return r || []; }
  catch (e) { S.fbOk = false; return await api(`course_submissions?select=${SUBSEL}&${q}`).catch(() => []) || []; }   // ohne Teil 21: keine Rückmeldung
}
async function loadBoard(c) {
  const [po, cn, rd, tk, fi] = await Promise.all([
    api(`course_posts?select=id,author,body,pinned,to_role,created_at,edited_at&course_id=eq.${c}&order=pinned.desc,created_at.desc&limit=100`).catch(() => []),
    rpc('course_post_counts', { c }).catch(() => []),
    api('course_post_reads?select=post_id').catch(() => []),
    loadTasks(c),
    api(`course_files?select=id,name,path,size_bytes,visibility,visible_from,created_at&course_id=eq.${c}&order=created_at.desc`).catch(() => [])]);
  S.posts = po || []; S.counts = {}; (cn || []).forEach(x => { S.counts[x.post_id] = x; }); S.reads = new Set((rd || []).map(x => x.post_id));
  S.tasks = tk || []; S.files = fi || []; S.stats = undefined; S.cards = undefined;
  S.subs = S.tasks.length ? await loadSubs(`task_id=in.(${S.tasks.map(t => t.id).join(',')})`) : [];
}
async function loadMine() {
  const cp = await api('calendar_copies?select=id,event_id,state,kind,title,on_date,at_time,place,cancelled,teacher_changed,event_version&order=on_date.asc,at_time.asc.nullsfirst');
  S.copies = cp || [];
  const ids = S.copies.filter(k => k.teacher_changed && k.event_id).map(k => k.event_id);
  S.evById = {};
  if (ids.length) { const ev = await api(`course_events?select=id,title,on_date,at_time,place&id=in.(${ids.join(',')})`).catch(() => []); (ev || []).forEach(e => { S.evById[e.id] = e; }); }
  await loadLearn();
}
/* Lernende: Mitteilungen, Aufgaben (mit der eigenen Abgabe) und Unterlagen je laufendem Lehrgang */
const learnCourses = () => S.mine.filter(c => c.role === 'lernend' && c.status === 'aktiv' && c.state !== 'beendet');
async function loadLearn() {
  const L = learnCourses(), out = {};
  if (L.length) {
    const rd = await api('course_post_reads?select=post_id').catch(() => []); S.reads = new Set((rd || []).map(x => x.post_id));
    await Promise.all(L.map(async c => {
      const id = c.course_id;
      const [po, tk, fi, pp, mt, ev] = await Promise.all([
        api(`course_posts?select=id,author,body,pinned,to_role,created_at,edited_at&course_id=eq.${id}&order=pinned.desc,created_at.desc&limit=50`).catch(() => []),
        loadTasks(id),
        api(`course_files?select=id,name,path,size_bytes,visibility,visible_from,created_at&course_id=eq.${id}&order=created_at.desc`).catch(() => []),
        rpc('course_people', { c: id }).catch(() => []), loadMates(id), loadEvents(id).catch(() => [])]);
      // „Unsichere Karten mitzählen“ (Teil 21): Stand holen; ist es an, die Liste frisch schicken (null = auf dem Server noch nicht da)
      const share = await rpc('course_share_state', { c: id }).then(r => !!(r && r.on), () => null);
      if (share && c.state !== 'beendet') rpc('course_share_cards', { c: id, p: weakCards() }).catch(() => {});
      const subs = (tk || []).length ? await loadSubs(`user_id=eq.${me()}&task_id=in.(${tk.map(t => t.id).join(',')})`) : [];
      const people = {}; (pp || []).forEach(p => { people[p.user_id] = p.name; });
      // Leute im Lehrgang: mit Teil 21 alle, die ich anschreiben darf; ohne nur die Lehrkräfte (course_people zeigt Lernenden nicht mehr)
      const staffL = (pp || []).filter(p => p.role !== 'lernend' && p.status === 'aktiv' && p.user_id !== me());
      out[id] = { posts: po || [], tasks: tk || [], subs, files: fi || [], people, mates: mt, staffL, share, events: (ev || []).filter(e => e.for_all) };
    }));
  }
  S.lk = out;
}
async function reload(anim) {
  Object.values(S.qs).forEach(o => { o.at = 0; });   // Fragen beim nächsten Zeigen frisch holen
  try { S.err = ''; await loadBase(); if (MODE === 'lz') await loadCourse(); else await loadMine(); S.ready = true; }
  catch (e) { S.err = errText(e); S.ready = true; }
  render(anim);
}

/* ================= Zeichnen ================= */
const LENS = {}, POS = {};
let lastTab = null;
function render(anim) {
  const scr = $('#scr'), key = MODE + (MODE === 'lz' ? S.tab : '');
  if (lastTab !== null && lastTab !== key) POS[lastTab] = scr.scrollTop;
  const y = lastTab === key ? scr.scrollTop : POS[key] || 0; lastTab = key;
  const chx = ($('#qchs') || {}).scrollLeft || 0;
  scr.innerHTML = !S.ready ? `<div class="load"><i></i>Lädt …</div>` : S.err ? errScreen() : MODE === 'mein' ? B.mein() : B.lz();
  scr.classList.toggle('nodock', MODE !== 'lz' || !S.cur);
  dock();
  let i = 0; if (anim) $$('.st', scr).forEach(el => { if (anim === 'seg' && el.classList.contains('stay')) return; el.classList.add('in'); el.style.setProperty('--i', Math.min(i++, 12)); });
  lenses(scr); scr.scrollTop = y;
  const ch = $('#qchs'); if (ch) ch.scrollLeft = chx;
  fitEvents();
}
function errScreen() {
  const auth = /anmelden/i.test(S.err);
  return `${topBar()}<div class="h1 st">${MODE === 'mein' ? 'Lehrgang' : 'Lehrerzimmer'}</div>` + empty(auth ? 'person' : 'refresh', auth ? 'Nicht angemeldet' : 'Keine Verbindung', esc(S.err), auth ? '' : btn('Nochmal versuchen', 'retry', 'gho'));
}
function lenses(root) {
  $$('.seg[data-seg]', root).forEach(s => {
    const l = $('.lens', s), on = $('button.on', s); if (!l || !on) return; const p = LENS[s.dataset.seg];
    if (p) { l.style.transition = 'none'; l.style.transform = `translateX(${p.x}px)`; l.style.width = p.w + 'px'; void l.offsetWidth; l.style.transition = ''; }
    else l.style.transition = 'none';
    l.style.transform = `translateX(${on.offsetLeft}px)`; l.style.width = on.offsetWidth + 'px';
    if (!p) { void l.offsetWidth; l.style.transition = ''; }
    LENS[s.dataset.seg] = { x: on.offsetLeft, w: on.offsetWidth };
  });
}
const DOCK = [['house', 'Heute'], ['layers', 'Stoffplan'], ['people', 'Klasse'], ['cal', 'Termine'], ['cap', 'Team']];
function dock() {
  const d = $('#dock'), show = MODE === 'lz' && S.ready && !S.err && !!S.cur; d.hidden = !show; $('#bf').hidden = !show; if (!show) return;
  if (!d.firstChild) d.innerHTML = `<span class="dl"></span>` + DOCK.map(([k, l], j) => `<button class="f" data-a="tab" data-v="${j}">${ic(k)}${l}</button>`).join('');
  const di = S.tab > 4 ? 0 : S.tab;   // Pinnwand (5) gehört zu „Heute“
  $$('button', d).forEach((b, j) => b.classList.toggle('on', j === di));
  const on = $$('button', d)[di], l = $('.dl', d), first = !l.style.width;
  if (first) l.classList.add('dl0');
  l.style.width = on.offsetWidth + 'px'; l.style.transform = `translateX(${on.offsetLeft}px)`;
  if (first) { void l.offsetWidth; l.classList.remove('dl0'); }
}
addEventListener('resize', () => { if (S.ready) { dock(); lenses(document); } });

/* ---------- Kopfzeile ---------- */
function topBar(withCourse, right = '') {
  const c = course();
  let h = `<div class="top st stay"><button class="chip back f" data-a="close" aria-label="Zurück zur App">${ic('chevL')}<span>App</span></button>`;
  if (withCourse && c) h += `<button class="chip f" data-a="sheet" data-s="kurse" style="min-width:0;overflow:hidden">${ic('cap')}<span style="overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</span>${ic('chevD', 'sm')}</button>`;
  else if (withCourse && S.admin) h += `<button class="chip f" data-a="sheet" data-s="kurse">${ic('cap')}<span>Lehrgänge</span>${ic('chevD', 'sm')}</button>`;
  return h + `<span class="sp"></span>${right}</div>`;
}

const B = {};
/* ================= Lehrerzimmer ================= */
B.lz = () => {
  if (!S.cur) {
    if (S.admin) return topBar(true) + `<div class="h1 st">Lehrerzimmer</div><div class="sub st">Admin · noch kein Lehrgang ausgewählt</div>` +
      empty('cap', 'Noch kein Lehrgang', 'Lege einen Lehrgang an und wähle die erste Leitung. Sie lädt dann selbst Lehrer ein.', btn('Lehrgang anlegen', 'sheet', 'pri', 'data-s="neu"', 'plus'));
    /* Lehrkraft (Haken oder Leitung irgendwo) ohne laufenden Lehrgang: mit Code beitreten oder eigenen Lehrgang anlegen */
    if (tchOk()) {
      let h = topBar() + `<div class="h1 st">Lehrerzimmer</div><div class="sub st">Noch kein Lehrgang</div>`
        + `<div class="glass list st" style="margin-top:16px"><button class="row f" data-a="joinOpen"><span class="li acc">${ic('qr')}</span><div class="tx"><b>Mit Code beitreten</b><span class="s">Code von der Leitung eines Lehrgangs</span></div><span class="gt" style="transition:transform .5s var(--ease);${S.joinOpen ? 'transform:rotate(90deg)' : ''}">${ic('chevR')}</span></button>`
        + (canOwn() ? `<button class="row f" data-a="sheet" data-s="neu"><span class="li acc">${ic('plus')}</span><div class="tx"><b>Eigenen Lehrgang anlegen</b><span class="s">Du wirst die erste Leitung und lädst Lehrer ein</span></div><span class="gt">${ic('chevR')}</span></button>` : '') + `</div>`;
      if (S.joinOpen) h += joinBox(false);
      return h;
    }
    return topBar() + `<div class="h1 st">Lehrerzimmer</div>` + empty('lock', 'Kein Zugang', 'Das Lehrerzimmer gibt es nur für Leitung, Lehrer und Vertretung eines Lehrgangs.');
  }
  return ([B.heute, B.stoff, B.klasse, B.termine, B.team, B.pinn, B.fragen][S.tab] || B.heute)();
};

function nextItems(n) {
  const t = TODAY(), out = [];
  S.events.filter(e => e.on_date >= t && !e.cancelled_at).forEach(e => out.push({ d: e.on_date, t: e.title, s: `${WD[dOf(e.on_date).getDay()]}${e.at_time ? ' · ' + hm(e.at_time) : ''}${e.place ? ' · ' + esc(e.place) : ''}`, tag: [e.for_all ? KIND[e.kind] : 'nur Lehrkräfte', e.kind === 'lek' || e.kind === 'pruefung' ? 't-acc' : 't-blu'], a: 'evt', id: e.id }));
  AREAS.forEach(a => { const s = areaState(a.k); if (s.st === 'geplant') out.push({ d: s.d, t: `${a.n} öffnet`, s: areaSub(a.k), tag: ['Freigabe', 't-date'], a: 'area', id: a.k }); });
  return out.sort((a, b) => a.d.localeCompare(b.d)).slice(0, n);
}
const pendRow = p => `<div class="row">${av(p)}<div class="tx"><b>${esc(p.name)}</b><span class="s">möchte beitreten · ${rel(String(p.joined_at || TODAY()).slice(0, 10))}</span></div><button class="mini no f" data-a="confirm" data-u="${p.user_id}" data-ok="0" aria-label="Ablehnen">${ic('xmark')}</button><button class="mini ok f" data-a="confirm" data-u="${p.user_id}" data-ok="1" aria-label="Aufnehmen">${ic('check')}</button></div>`;

B.heute = () => {
  const c = course(), t = TODAY(), left = diff(t, c.ends_on), st = c.state;
  const wk = Math.max(1, Math.floor(diff(c.starts_on, t) / 7) + 1), wkAll = Math.max(1, Math.ceil((diff(c.starts_on, c.ends_on) + 1) / 7));
  const d = T0();
  const unread = S.posts.filter(p => p.author && p.author !== me() && !S.reads.has(p.id)).length;
  let h = topBar(true, `<button class="ib f" data-a="tab" data-v="5" aria-label="Pinnwand">${ic('mega')}${unread ? `<i class="badge">${unread}</i>` : ''}</button>`) + `<div class="h1 st">Heute</div><div class="sub st">${WDL[d.getDay()]}, ${d.getDate()}. ${MONL[d.getMonth()]} · ${st === 'beendet' ? 'Lehrgang beendet' : st === 'geplant' ? 'beginnt am ' + dmy(c.starts_on) : `Woche ${wk} von ${wkAll}`} · ${ROLE[myRole()] || ''}</div>`;
  h += `<div class="stats st"><button class="glass f" data-a="tab" data-v="2"><b>${learners().length}</b><span>Lernende</span></button><button class="glass f" data-a="tab" data-v="4"><b>${staff().length}</b><span>Lehrkräfte</span></button><button class="glass f" data-a="tab" data-v="4"><b>${st === 'beendet' ? '–' : Math.max(0, left)}</b><span>Tage übrig</span></button></div>`;
  if (st !== 'beendet' && left <= 14 && left >= 0) h += `<div class="ban glass warn st"><span class="li yel">${ic('hourglass')}</span><div class="tx"><b>Lehrgang endet am ${dmy(c.ends_on)}</b><p>Danach sind Karten, Üben und Wissen für die Lernenden wieder ganz offen.${isLead() ? ' Verlängern geht unter Team.' : ''}</p></div></div>`;
  const w = waiting(), ot = openTasks().filter(a => doneOf(a).length < learners().length), oq = qOpen(S.cur), n = w.length + ot.length + (oq ? 1 : 0);
  setTimeout(() => loadQs(S.cur), 0);
  h += sec('Wartet auf dich', n ? `<span class="cnt">${n}</span>` : '');
  h += n ? `<div class="glass list st">${w.map(pendRow).join('')}${oq ? `<button class="row f" data-a="tab" data-v="6"><span class="li acc">${ic('bubble')}</span><div class="tx"><b>${oq} ${oq === 1 ? 'offene Frage' : 'offene Fragen'}</b><span class="s">von Lernenden, meiste „Habe ich auch“ zuerst</span></div><span class="gt">${ic('chevR')}</span></button>` : ''}${ot.map(a => `<button class="row f" data-a="task" data-id="${a.id}"><span class="li yel">${ic('task')}</span><div class="tx"><b>${doneOf(a).length} von ${learners().length} ${a.kind === 'runde' ? 'erledigt' : 'abgegeben'}</b><span class="s">${esc(a.title)}${a.due_at ? ' · fällig ' + when(a.due_at) : ''}</span></div><span class="gt">${ic('chevR')}</span></button>`).join('')}</div>`
    : empty('check', 'Nichts offen', 'Beitritte und laufende Aufgaben erscheinen hier.');
  const nx = nextItems(4);
  h += sec('Als Nächstes') + (nx.length ? `<div class="glass list st">${nx.map(x => `<button class="row f" data-a="${x.a}" data-id="${esc(x.id)}">${dt(x.d)}<div class="tx"><b>${esc(x.t)}</b><span class="s">${x.s}</span></div><span class="tag ${x.tag[1]}">${x.tag[0]}</span></button>`).join('')}</div>`
    : empty('cal', 'Nichts geplant', 'Termine und Freigaben erscheinen hier, sobald sie anstehen.'));
  h += sec('Klasse', '<em>anonym</em>') + statCard();
  h += sec('Schnell') + `<div class="quick st">${[['qr', 'Einladen', 'invite'], ['mega', 'Mitteilung', 'post'], ['task', 'Aufgabe', 'aufgabe'], ['cal', 'Termin', 'termin']].map(([i, l, s]) => `<button class="glass f" data-a="sheet" data-s="${s}"><span class="qi">${ic(i)}</span>${l}</button>`).join('')}</div>`;
  h += `<div class="glass list st" style="margin-top:12px"><button class="row f" data-a="tab" data-v="5"><span class="li acc">${ic('mega')}</span><div class="tx"><b>Pinnwand</b><span class="s">${S.posts.length} ${S.posts.length === 1 ? 'Mitteilung' : 'Mitteilungen'} · ${S.files.length} ${S.files.length === 1 ? 'Unterlage' : 'Unterlagen'}</span></div>${unread ? `<span class="tag t-acc">${unread} neu</span>` : ''}<span class="gt">${ic('chevR')}</span></button>${fragenRow()}${st === 'beendet' ? '' : staffChatRow()}</div>`;
  setTimeout(loadStats, 0);
  return h;
};
/* Fragen der Lernenden (Server Teil 22): Zeile unter der Pinnwand mit Zahl der offenen */
const fragenRow = () => { const o = S.qs[S.cur], n = qOpen(S.cur);
  return `<button class="row f" data-a="tab" data-v="6"><span class="li blu">${ic('bubble')}</span><div class="tx"><b>Fragen der Lernenden</b><span class="s">${o && o.ok === false ? 'auf dem Server noch nicht eingerichtet' : o && o.list ? `${o.list.length} ${o.list.length === 1 ? 'Frage' : 'Fragen'} · einmal antworten, alle lesen mit` : 'einmal antworten, alle lesen mit'}</span></div>${n ? `<span class="tag t-acc">${n} offen</span>` : ''}<span class="gt">${ic('chevR')}</span></button>`; };
/* Lehrerzimmer-Chat: eine Gruppe aller Lehrkräfte des Lehrgangs (Server Teil 21, course_staff_chat) */
const staffChatRow = () => `<button class="row f" data-a="staffChat"><span class="li acc">${ic('bubbles')}</span><div class="tx"><b>Lehrerzimmer-Chat</b><span class="s">${staff().length} ${staff().length === 1 ? 'Lehrkraft' : 'Lehrkräfte'} · ohne Lernende</span></div><span class="gt">${ic('chevR')}</span></button>`;
/* Aufgaben: laufend = ohne Frist oder Frist heute/später; erledigt zählt nur bei aufgenommenen Lernenden */
const openTasks = () => S.tasks.filter(a => !a.due_at || dLoc(a.due_at) >= TODAY());
const doneOf = a => { const L = new Set(learners().map(p => p.user_id)); return S.subs.filter(s => s.task_id === a.id && L.has(s.user_id)); };
/* Klassenstand (course_class_stats): nur Summen, erst ab 5 Lernenden, die ihre Lernzeit teilen */
let statsBusy = false;
async function loadStats() {
  if (S.stats !== undefined || statsBusy || !S.cur || MODE !== 'lz') return;
  statsBusy = true; try { S.stats = await rpc('course_class_stats', { c: S.cur }).catch(() => null) || null; } finally { statsBusy = false; }
  if ((S.tab === 0 || S.tab === 2) && !SH.cur) render(false);
}
function statCard() {
  const s = S.stats, L = learners().length;
  if (s === undefined) return `<div class="glass big st" style="min-height:92px"><div class="load" style="min-height:0;flex:1"><i></i>Lädt …</div></div>`;
  if (!s || !s.enough) return `<button class="glass big f st" data-a="klst" style="width:100%;--pz:1.02">${ring(0, 60, 'var(--green)', '–')}<div class="tx" style="flex:1;min-width:0"><b>Klassenstand ab 5 Lernenden</b><span>${s ? `Weniger als 5 von ${L} teilen ihre Lernzeit` : 'Noch keine Werte vom Server'}</span></div><span class="gt">${ic('chevR')}</span></button>`;
  const pc = Math.round(s.active_week / Math.max(1, s.counted) * 100);
  return `<button class="glass big f st" data-a="klst" style="width:100%;--pz:1.02">${ring(pc, 60, 'var(--green)')}<div class="tx" style="flex:1;min-width:0"><b>Haben diese Woche gelernt</b><span>${s.active_week} von ${s.counted} · im Schnitt ${s.avg_week_min || 0} Min.</span></div><span class="gt">${ic('chevR')}</span></button>`;
}
function ring(p, sz = 58, col = 'var(--acc)', lbl) {
  const r = (sz - 6) / 2, c = +(2 * Math.PI * r).toFixed(2);
  return `<span class="ring" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 ${sz} ${sz}"><circle class="rb" cx="${sz / 2}" cy="${sz / 2}" r="${r}"/><circle class="rv" cx="${sz / 2}" cy="${sz / 2}" r="${r}" style="stroke:${col};--c:${c};stroke-dasharray:${c};stroke-dashoffset:${(c * (1 - Math.max(0, Math.min(100, p)) / 100)).toFixed(2)}"/></svg><b>${lbl ?? p + '<small>%</small>'}</b></span>`;
}

/* ---------- Stoffplan ---------- */
function cbar() {
  const c = course(), a = c.starts_on, b = c.ends_on, span = Math.max(1, diff(a, b)), pc = s => Math.max(0, Math.min(100, diff(a, s) / span * 100));
  const mo = []; const m = dOf(a); m.setDate(1); m.setMonth(m.getMonth() + 1); while (iso(m) <= b && mo.length < 14) { mo.push(`<span style="left:${pc(iso(m)).toFixed(1)}%">${MON[m.getMonth()]}</span>`); m.setMonth(m.getMonth() + 1); }
  const dots = AREAS.map(x => { const s = areaState(x.k); return s.st === 'geplant' ? `<i class="pt" style="left:${pc(s.d).toFixed(1)}%;background:var(--yellow)"></i>` : ''; }).join('');
  const lek = S.events.filter(e => !e.cancelled_at && (e.kind === 'lek' || e.kind === 'pruefung')).map(e => `<i class="lk" style="left:${pc(e.on_date).toFixed(1)}%"></i>`).join('');
  const now = pc(TODAY()), open = AREAS.filter(x => areaState(x.k).st === 'offen').length;
  return `<div class="glass cbar st"><div class="mo">${mo.join('')}</div><div class="track"><span class="ln"></span><span class="dn" style="width:${now.toFixed(1)}%"></span>${lek}${dots}<span class="nw" style="left:${now.toFixed(1)}%"></span></div>
    <div class="ft"><span>${dm(a)}</span><span><b>${open}</b> von ${AREAS.length} offen</span><span>${dm(b)}</span></div>
    <div class="legend"><span><i style="background:var(--yellow)"></i>öffnet</span><span><i class="lk"></i>LEK / Prüfung</span></div></div>`;
}
B.stoff = () => {
  let h = topBar(true) + `<div class="h1 st">Stoffplan</div><div class="sub st">Was wann für die Lernenden offen ist.</div>` + seg('stoff', ['Zeitplan', 'Freigaben'], S.seg.stoff);
  if (S.seg.stoff === 0) {
    h += cbar();
    const t = TODAY(), rows = [];
    AREAS.forEach(a => { const s = areaState(a.k); if (s.st === 'geplant') rows.push({ d: s.d, k: 'a', a }); });
    S.topics.forEach(x => { if (!x.on_date || x.on_date >= t) rows.push({ d: x.on_date || '', k: 't', x }); });
    S.events.forEach(e => { if (!e.cancelled_at && e.on_date >= t && (e.kind === 'lek' || e.kind === 'pruefung')) rows.push({ d: e.on_date, k: 'e', e }); });
    rows.sort((a, b) => (a.d || '0').localeCompare(b.d || '0'));
    h += sec('Was noch kommt', `<em>${rows.length}</em>`);
    h += rows.length ? `<div class="glass tl st">${rows.map(r => r.k === 'a' ? `<button class="tlr f" data-a="area" data-id="${r.a.k}">${dt(r.d)}<i class="pt" style="background:var(--yellow)"></i><div class="tx"><b>${esc(r.a.n)}</b><span class="s"><em class="g">Freigabe</em> · ${esc(areaSub(r.a.k))}</span></div></button>`
      : r.k === 'e' ? `<button class="mark f" data-a="evt" data-id="${r.e.id}" style="width:100%"><span class="dt">${dm(r.d)}</span><span class="pt"><i></i></span>${r.e.title.toUpperCase().includes(KIND[r.e.kind].toUpperCase()) ? '' : esc(KIND[r.e.kind]) + ': '}${esc(r.e.title)}</button>`
      : `<button class="tlr f" data-a="topic" data-id="${r.x.id}">${r.d ? dt(r.d) : '<div class="dt"><b>–</b><span>offen</span></div>'}<i class="pt" style="background:rgba(var(--fg),.35)"></i><div class="tx"><b>${esc(r.x.title)}</b><span class="s">${esc(r.x.area ? areaName(r.x.area) : 'ohne Bereich')}</span></div></button>`).join('')}</div>`
      : empty('layers', 'Noch kein Zeitplan', 'Übernimm den Stoffplan aus PDF oder Foto, oder gib Bereiche unter „Freigaben“ ab einem Datum frei.');
    h += btn('Aus PDF oder Foto übernehmen', 'sheet', 'pri', 'data-s="imp"', 'scan') + btn('Thema eintragen', 'sheet', 'gho', 'data-s="topic"', 'plus');
  } else {
    h += `<div class="st" style="display:flex;gap:8px;margin-top:14px"><button class="link f" data-a="sheet" data-s="bulk">${ic('lock')}Mehrere auf einmal</button></div>`;
    GRP.forEach(([g, name]) => {
      const xs = AREAS.filter(a => a.g === g), n = xs.filter(a => areaState(a.k).st === 'offen').length;
      h += sec(name, `<em>${n} von ${xs.length} offen</em>`) + `<div class="glass list st">${xs.map(a => { const [tg, cl] = areaTag(a.k); return `<button class="row f" data-a="area" data-id="${a.k}"><span class="li ${cl === 't-open' ? 'grn' : cl === 't-date' ? 'yel' : ''}">${ic(a.i)}</span><div class="tx"><b>${esc(a.n)}</b><span class="s">${esc(areaSub(a.k))}</span></div><span class="tag ${cl}">${tg}</span></button>`; }).join('')}</div>`;
    });
    h += `<div class="glass always st" style="margin-top:14px"><span class="li grn">${ic('unlock')}</span><div class="tx"><b>Immer offen</b><span class="s">Lässt sich nicht sperren</span><div class="pills">${ALWAYS.map(n => `<span class="pill">${ic('check')}${n}</span>`).join('')}</div></div></div>`;
    h += infoBox('Gesperrt ist nur, wer als Lernende(r) in einem laufenden Lehrgang ist. Lehrkräfte, der Admin und alle ohne Lehrgang sehen alles.', 'shield');
  }
  return h;
};

/* ---------- Klasse ---------- */
B.klasse = () => {
  const L = learners(), W = waiting();
  let h = topBar(true) + `<div class="h1 st">Klasse</div><div class="sub st">${L.length} Lernende${W.length ? ` · ${W.length} ${W.length === 1 ? 'wartet' : 'warten'}` : ''}</div>`
    + seg('klasse', [`Lernende${W.length ? `<i class="hot">${W.length}</i>` : ''}`, 'Klassenstand'], S.seg.klasse);
  if (S.seg.klasse === 1) return h + klassenstand();
  if (W.length) h += sec('Warten auf Bestätigung', `<span class="cnt">${W.length}</span>`) + `<div class="glass list st">${W.map(pendRow).join('')}</div>`;
  h += sec('Lernende') + (L.length ? `<div class="glass list st">${L.map(p => `<button class="row f" data-a="person" data-u="${p.user_id}">${av(p)}<div class="tx"><b>${esc(p.name)}</b><span class="s">seit ${dm(String(p.joined_at).slice(0, 10))}</span></div><span class="gt">${ic('chevR')}</span></button>`).join('')}</div>`
    : empty('people', 'Noch niemand', 'Lernende treten mit dem Code des Lehrgangs bei. Ein Lehrer bestätigt jeden Beitritt.'));
  const codes = S.invites.filter(i => i.kind === 'lernend');
  if (codes.length) h += sec('Offene Codes', '<em>gelten 48 h</em>') + `<div class="glass list st">${codes.map(i => `<button class="row f" data-a="showCode" data-id="${i.id}"><span class="li acc">${ic('qr')}</span><div class="tx"><b style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.12em">${esc(i.code)}</b><span class="s">${i.uses} von ${i.max_uses} benutzt · bis ${dm(dLoc(i.expires_at))} ${tLoc(i.expires_at)}</span></div><span class="gt">${ic('chevR')}</span></button>`).join('')}</div>`;
  if (!ended()) h += btn('Lernende einladen', 'sheet', 'pri', 'data-s="invite" data-k="lernend"', 'qr');
  if (!ended() && L.length) h += btn('Gruppe erstellen', 'sheet', 'gho', 'data-s="grp"', 'bubbles');
  h += infoBox('Im Lehrgang können sich alle im Chat ohne Kontaktanfrage anschreiben und Gruppen bilden, außer wer das unter Chat › Privatsphäre abschaltet. Was Lernende an ihren Kalender-Kopien ändern, sieht kein Lehrer.', 'shield');
  return h;
};
/* Klassenstand: nur Summen vom Server (Lernzeit derer, die sie teilen, ab 5) und Abgaben je Aufgabe als Zahl */
function klassenstand() {
  const s = S.stats, L = learners().length;
  let h = `<div class="glass anon st">${ic('shieldChk')}<div><b>Anonym.</b> Nur Werte der ganzen Klasse, erst ab 5 Lernenden, die ihre Lernzeit teilen. Keine Einzelwerte, keine Rangliste, kein „zuletzt aktiv“.</div></div>`;
  if (s === undefined) { setTimeout(loadStats, 0); h += `<div class="load st" style="min-height:120px"><i></i>Lädt …</div>`; }
  else if (!s || !s.enough) h += empty('shield', 'Noch kein Klassenstand', s ? `Weniger als 5 von ${L} Lernenden teilen ihre Lernzeit. Werte gibt es ab 5, damit niemand einzeln erkennbar ist.` : 'Der Server liefert gerade keine Werte.');
  else {
    const pc = Math.round(s.active_week / Math.max(1, s.counted) * 100);
    h += `<div class="glass big st">${ring(pc, 68, 'var(--green)')}<div class="tx"><b>Haben diese Woche gelernt</b><span>${s.active_week} von ${s.counted} Lernenden, die ihre Lernzeit teilen</span></div></div>`;
    h += sec('Diese Woche') + `<div class="glass st" style="padding:4px 0">`
      + `<div class="pk"><div class="l1"><b style="font-weight:600">Lernzeit im Schnitt</b><span>${s.avg_week_min || 0} Min.</span></div><div class="bar"><i class="g" style="width:${Math.min(100, Math.round((s.avg_week_min || 0) / 3))}%"></i></div></div>`
      + `<div class="pk"><div class="l1"><b style="font-weight:600">Teilen ihre Lernzeit</b><span>${s.counted} von ${s.learners}</span></div><div class="bar"><i style="width:${Math.round(s.counted / Math.max(1, s.learners) * 100)}%"></i></div></div></div>`;
  }
  h += cardStats();
  const T = S.tasks.slice().sort((a, b) => (b.due_at || '').localeCompare(a.due_at || '')).slice(0, 6);
  if (T.length) h += sec('Aufgaben', '<em>als Zahl</em>') + `<div class="glass st" style="padding:4px 0">${T.map(a => { const d = doneOf(a).length; return `<div class="pk"><div class="l1"><b style="font-weight:600">${esc(a.title)}</b><span>${d} von ${L}</span></div><div class="bar"><i class="g" style="width:${Math.round(d / Math.max(1, L) * 100)}%"></i></div></div>`; }).join('')}</div>`;
  h += btn('Aufgabe an die Klasse', 'sheet', 'pri', 'data-s="aufgabe"', 'task');
  h += infoBox('Die Lernzeit kommt nur von Lernenden, die im Chat „Lernzeit zeigen“ anhaben, die Karten nur von denen, die „Unsichere Karten mitzählen“ anhaben. Ergebnisse von Kartenrunden bleiben bei den Lernenden. Was gezählt wird, sehen Lernende beim Beitritt.', 'info');
  return h;
}

/* Klassenstand je Karte (Server Teil 21, course_card_stats): nur Summen, erst ab 5 Lernenden, die „Unsichere Karten mitzählen“ anhaben.
   Karten erscheinen erst ab 2 Nennungen; wer welche Karte nicht kann, sieht niemand. */
let cardsBusy = false;
async function loadCards() {
  if (S.cards !== undefined || cardsBusy || !S.cur || MODE !== 'lz') return;
  cardsBusy = true; try { S.cards = await rpc('course_card_stats', { c: S.cur }).then(r => r || { enough: false }, () => null); } finally { cardsBusy = false; }
  if (S.tab === 2 && S.seg.klasse === 1 && !SH.cur) render(false);
}
function cardStats() {
  const s = S.cards;
  let h = sec('Karten', '<em>anonym</em>');
  if (s === undefined) { setTimeout(loadCards, 0); return h + `<div class="load st" style="min-height:90px"><i></i>Lädt …</div>`; }
  if (s === null) return h + infoBox('Der Klassenstand je Karte ist auf dem Server noch nicht eingerichtet.', 'info');
  if (!s.enough) return h + empty('layers', 'Noch keine Karten-Werte', 'Erst wenn mindestens 5 Lernende „Unsichere Karten mitzählen“ anhaben. Darunter wäre erkennbar, wer welche Karte nicht kann.');
  const n = s.sharers, D = s.decks || [], ok = D.filter(d => d.weak_users / n <= .2), W = s.weakest || [];
  h += `<div class="glass anon st">${ic('shieldChk')}<div>Von <b>${n} Lernenden</b>, die mitzählen. Karten erst ab 2 Nennungen, nie mit Namen.</div></div>`;
  h += sec('Schwächste Karten', `<em>${W.length}</em>`) + (W.length ? `<div class="glass list st">${W.map(w => `<div class="row"><span class="li yel">${ic('layers')}</span><div class="tx"><b style="white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(w.q)}</b><span class="s">${esc(w.deck)}</span></div><span class="tag t-acc">${w.n} von ${n}</span></div>`).join('')}</div>`
    : `<p class="hint st">Keine Karte fällt mehr als einer Person schwer.</p>`);
  if (D.length) h += sec('Je Stapel', '<em>unsicher</em>') + `<div class="glass st" style="padding:4px 0">${D.slice(0, 10).map(d => `<div class="pk"><div class="l1"><b style="font-weight:600">${esc(d.deck)}</b><span>${d.weak_users} von ${n}</span></div><div class="bar"><i style="width:${Math.round(d.weak_users / n * 100)}%;background:var(--yellow)"></i></div></div>`).join('')}</div>`;
  if (ok.length) h += sec('Sitzt in der Klasse') + `<div class="glass st" style="padding:10px 12px"><div class="pills" style="margin-top:0">${ok.map(d => `<span class="pill">${ic('check')}${esc(d.deck)}</span>`).join('')}</div></div>`;
  return h;
}

/* ---------- Termine ---------- */
function calBox() {
  const m = S.calMonth || (S.calMonth = (() => { const d = T0(); d.setDate(1); return d; })());
  const y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate();
  const ev = {}; S.events.forEach(e => { if (!e.cancelled_at) (ev[e.on_date] ||= []).push(e); });
  const op = new Set(AREAS.map(a => areaState(a.k)).filter(s => s.st === 'geplant').map(s => s.d));
  let g = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<span class="wd">${w}</span>`).join('');
  for (let i = 0; i < first; i++) g += `<span class="d o"></span>`;
  for (let d = 1; d <= n; d++) { const k = `${y}-${p2(mo + 1)}-${p2(d)}`, e = ev[k] || [];
    g += `<span class="d${e.length ? ' ev' : ''}${e.some(x => x.kind === 'lek' || x.kind === 'pruefung') ? ' lek' : ''}${op.has(k) ? ' op' : ''}${k === TODAY() ? ' td' : ''}${k === (course() || {}).ends_on ? ' end' : ''}">${d}</span>`; }
  return `<div class="glass cal st"><div class="ch"><b>${MONL[mo]} ${y}</b><button class="mini f" data-a="month" data-n="-1" aria-label="Voriger Monat">${ic('chevL')}</button><button class="mini f" data-a="month" data-n="1" aria-label="Nächster Monat">${ic('chevR')}</button></div>
    <div class="gr">${g}</div><div class="calleg"><span><i style="background:var(--acc)"></i>LEK / Prüfung</span><span><i style="background:var(--blue)"></i>Termin</span><span><i style="background:var(--green)"></i>Freigabe</span></div></div>`;
}
function tRow(e) {
  const r = S.reach[e.id], s = `${WD[dOf(e.on_date).getDay()]} · ${e.at_time ? hm(e.at_time) : 'ganztägig'}${e.place ? ' · ' + esc(e.place) : ''}`;
  const reach = e.for_all && r ? `<span class="s inc">${ic('people')}bei ${r.in_calendar} von ${r.total} im Kalender${r.changed ? ` · ${r.changed} geändert` : ''}</span>` : '';
  const tag = e.cancelled_at ? ['abgesagt', 't-red'] : !e.for_all ? ['nur Lehrkräfte', 't-zu'] : [KIND[e.kind], e.kind === 'lek' || e.kind === 'pruefung' ? 't-acc' : 't-blu'];
  return `<button class="row f${e.cancelled_at ? ' lockrow' : ''}" data-a="evt" data-id="${e.id}">${dt(e.on_date)}<div class="tx"><b${e.cancelled_at ? ' style="text-decoration:line-through"' : ''}>${esc(e.title)}</b><span class="s">${s}</span>${reach}</div><span class="tag ${tag[1]}">${tag[0]}</span></button>`;
}
B.termine = () => {
  const t = TODAY(), fut = S.events.filter(e => e.on_date >= t), past = S.events.filter(e => e.on_date < t).reverse();
  const oc = openTasks().filter(a => doneOf(a).length < learners().length).length;
  let h = topBar(true) + `<div class="h1 st">Termine</div><div class="sub st">Lehrgangs-Termine landen bei allen Lernenden als eigene Kopie im Kalender.</div>`
    + seg('termine', ['Termine', 'Woche', `Aufgaben${oc ? `<i class="hot">${oc}</i>` : ''}`], S.seg.termine);
  if (S.seg.termine === 2) return h + aufgaben();
  if (S.seg.termine === 1) return h + weekPart() + (ended() ? '' : btn('Termin anlegen', 'sheet', 'gho', 'data-s="termin"', 'plus'));
  h += calBox();
  h += sec('Kommend', `<em>${fut.length}</em>`) + (fut.length ? `<div class="glass list st">${fut.map(tRow).join('')}</div>` : empty('cal', 'Keine kommenden Termine', 'Lege LEK, Unterricht oder Prüfung an.'));
  if (past.length) h += `<div class="glass list st" style="margin-top:12px"><button class="row f" data-a="past"><span class="li">${ic('clock')}</span><div class="tx"><b>Vergangen</b><span class="s">${past.length} ${past.length === 1 ? 'Termin' : 'Termine'}</span></div><span class="gt" style="transition:transform .5s var(--ease);${S.showPast ? 'transform:rotate(90deg)' : ''}">${ic('chevR')}</span></button>
    <div class="fx${S.showPast ? '' : ' out clip'}"><div>${past.map(tRow).join('')}</div></div></div>`;
  if (!ended()) h += btn('Termin anlegen', 'sheet', 'pri', 'data-s="termin"', 'plus');
  setTimeout(loadReach, 0);
  return h;
};
/* Aufgaben: Kartenrunde (zählt nur „erledigt“) oder Abgabe (Text, Foto oder PDF, namentlich) */
const taskCard = a => { const n = learners().length, d = doneOf(a).length, v = Math.round(d / Math.max(1, n) * 100);
  return `<button class="glass task f st" data-a="task" data-id="${a.id}">${ring(v, 58, n && d >= n ? 'var(--green)' : 'var(--acc)', `${d}<small>/${n}</small>`)}<div class="tx"><div class="k">${ic(a.kind === 'runde' ? 'layers' : 'upload')}${a.kind === 'runde' ? 'Kartenrunde' : 'Abgabe'}</div><b>${esc(a.title)}</b><span class="s">${a.due_at ? 'fällig ' + when(a.due_at) : 'ohne Frist'}</span></div><span class="gt">${ic('chevR')}</span></button>`; };
function aufgaben() {
  const op = openTasks(), past = S.tasks.filter(a => !op.includes(a)).reverse();
  let h = sec('Laufend', `<em>${op.length}</em>`) + (op.length ? op.map(taskCard).join('') : empty('task', 'Keine laufenden Aufgaben', 'Eine Kartenrunde oder Abgabe geht an alle Lernenden dieses Lehrgangs.'));
  if (past.length) h += sec('Abgeschlossen', `<em>${past.length}</em>`) + past.map(taskCard).join('');
  if (!ended()) h += btn('Aufgabe stellen', 'sheet', 'pri', 'data-s="aufgabe"', 'plus');
  h += infoBox('Abgaben stehen mit Namen hier, weil Abgeben eine bewusste Handlung ist. Bei Kartenrunden zählt nur „erledigt“, nie das Ergebnis.', 'shield');
  return h;
}
let reachBusy = false;
async function loadReach() {
  if (reachBusy || S.tab !== 3 || S.seg.termine === 2) return; const ids = S.events.filter(e => e.for_all && !e.cancelled_at && e.on_date >= TODAY() && !S.reach[e.id]).map(e => e.id).slice(0, 12); if (!ids.length) return;
  reachBusy = true; try { const r = await Promise.all(ids.map(id => rpc('course_event_reach', { p_id: id }).catch(() => null))); ids.forEach((id, i) => { S.reach[id] = r[i] || { total: 0, in_calendar: 0, changed: 0 }; }); } finally { reachBusy = false; }
  if (S.tab === 3 && !SH.cur) render(false);
}

/* ---------- Team ---------- */
const RIGHTS = [['Lehrgang', null], ['Lehrer einladen', 1, 0, 0], ['Lehrer herausnehmen', 1, 0, 0], ['Verlängern', 1, 0, 0],
  ['Unterricht', null], ['Freigaben und Stoffplan', 1, 1, 0], ['Termine', 1, 1, 0], ['Lernende einladen und aufnehmen', 1, 1, 0],
  ['Lernen', null], ['Karten, Üben, Wissen (was offen ist)', 1, 1, 1], ['Eigene Kopie der Termine ändern', 0, 0, 1]];
B.team = () => {
  const c = course(), Ls = S.people.filter(p => p.role === 'leitung'), Ts = S.people.filter(p => p.role === 'lehrer' || p.role === 'vertretung');
  const pRow = p => `<button class="row f" data-a="person" data-u="${p.user_id}">${av(p)}<div class="tx"><b>${esc(p.name)}${p.user_id === me() ? ' (du)' : ''}</b><span class="s">${ROLE[p.role]}${p.valid_until ? ' bis ' + dmy(String(p.valid_until).slice(0, 10)) : ''}</span></div><span class="gt">${ic('chevR')}</span></button>`;
  let h = topBar(true) + `<div class="h1 st">Team</div><div class="sub st">${esc(c.name)} · ${dmy(c.starts_on)} bis ${dmy(c.ends_on)}</div>`;
  h += sec('Leitung', `<em>${Ls.length} von 2</em>`) + (Ls.length ? `<div class="glass list st">${Ls.map(pRow).join('')}</div>` : empty('person', 'Keine Leitung', 'Der Admin setzt die Leitung.'));
  if (Ls.length >= 2 && isLead()) h += `<p class="hint st">Höchstens 2 Leitungen je Lehrgang. Für eine neue Leitung gibt eine bisherige ab.</p>`;
  h += sec('Lehrer') + (Ts.length ? `<div class="glass list st">${Ts.map(pRow).join('')}</div>` : empty('person', 'Keine weiteren Lehrer', 'Die Leitungen laden Lehrer mit einem Code ein.'));
  const codes = S.invites.filter(i => i.kind === 'lernend' || isLead());
  if (codes.length) h += sec('Offene Codes') + `<div class="glass list st">${codes.map(i => `<div class="row"><span class="li">${ic('qr')}</span><div class="tx"><b style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.12em">${esc(i.code)}</b><span class="s">${i.kind === 'lernend' ? `Lernende · ${i.uses} von ${i.max_uses} benutzt` : i.member_until ? 'Vertretung bis ' + dmy(String(i.member_until).slice(0, 10)) : 'Lehrer'} · bis ${dm(String(i.expires_at).slice(0, 10))} ${hm(new Date(i.expires_at).toTimeString())}</span></div><button class="link f" data-a="revoke" data-id="${i.id}">Zurückziehen</button></div>`).join('')}</div>`;
  if (isLead() && !ended()) h += btn('Lehrer einladen', 'sheet', 'pri', 'data-s="invite" data-k="lehrer"', 'qr');
  h += sec('Lehrgang') + `<div class="glass list st">${ended() ? '' : staffChatRow()}<button class="row f" data-a="${isLead() ? 'sheet' : 'noop'}" data-s="laufzeit"><span class="li">${ic('hourglass')}</span><div class="tx"><b>Laufzeit</b><span class="s">${dmy(c.starts_on)} bis ${dmy(c.ends_on)} · ${c.state}</span></div>${isLead() ? `<span class="gt">${ic('chevR')}</span>` : ''}</button>`
    + (isLead() && canCreate() ? `<button class="row f" data-a="sheet" data-s="neu" data-k="vorl"><span class="li">${ic('copy')}</span><div class="tx"><b>Als Vorlage für neuen Lehrgang</b><span class="s">Stoffplan, Termine, Freigaben und Unterlagen, ohne Personen</span></div><span class="gt">${ic('chevR')}</span></button>` : '')
    + (myRole() && myRole() !== 'admin' ? `<button class="row f" data-a="sheet" data-s="leave"><span class="li red">${ic('signout')}</span><div class="tx"><b>${myRole() === 'leitung' ? 'Leitung abgeben' : 'Lehrgang verlassen'}</b><span class="s">${myRole() === 'leitung' ? 'Erst mit Nachfolge, wenn du die einzige Leitung bist' : 'Dein Zugang zum Lehrerzimmer endet'}</span></div><span class="gt">${ic('chevR')}</span></button>` : '') + `</div>`;
  const y = `<span class="y">${ic('check')}</span>`, n = `<span class="n">${ic('minus')}</span>`;
  h += sec('Rechte') + `<div class="glass mx st"><table><tr><th></th><th>Leitung</th><th>Lehrer</th><th>Lernende</th></tr>${RIGHTS.map(r => r[1] === null ? `<tr class="grp"><td colspan="4">${r[0]}</td></tr>` : `<tr><td>${r[0]}</td><td>${r[1] ? y : n}</td><td>${r[2] ? y : n}</td><td>${r[3] ? y : n}</td></tr>`).join('')}</table></div>`;
  const F = [['alle', 'Alle'], ['personen', 'Personen'], ['stoff', 'Stoff'], ['termine', 'Termine']], f = F[S.seg.log][0];
  h += sec('Protokoll') + seg('log', F.map(x => x[1]), S.seg.log, 'sm');
  if (S.log === null) { setTimeout(loadLog, 0); h += `<div class="load st" style="min-height:90px"><i></i>Lädt …</div>`; }
  else { const L = S.log.filter(e => f === 'alle' || e.kind === f);
    h += L.length ? `<div class="glass st" style="margin-top:12px">${L.slice(0, 80).map(e => `<div class="lg"><span class="li ${e.by_server ? '' : 'acc'}">${ic(e.kind === 'personen' ? 'person' : e.kind === 'stoff' ? 'layers' : e.kind === 'termine' ? 'cal' : 'cap')}</span><div class="tx"><b>${esc(e.who)}</b> · ${esc(String(e.txt).replace(/\b(karten:m[0-9u]+|wissen:[a-z0-9]+|ueben)\b/g, k => areaName(k)))}<small>${new Date(e.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div></div>`).join('')}</div>` : empty('list', 'Noch nichts', 'Jede Freigabe, jeder Beitritt und jede Rechte-Änderung steht hier.'); }
  h += infoBox('Das Protokoll kann niemand ändern. Was der Server von selbst tut, steht als „Server“ darin.', 'shieldChk');
  return h;
};
/* ---------- Pinnwand (über „Heute“): Mitteilungen und Unterlagen ---------- */
const myName = () => (S.people.find(p => p.user_id === me()) || {}).name || 'Ich';
const authorName = p => !p.author ? 'Server' : p.author === me() ? myName() : (S.people.find(x => x.user_id === p.author) || {}).name || 'Lehrkraft';
const readBar = (rd, tot) => `<div class="rd"><span>gelesen ${rd} von ${tot}</span><div class="bar"><i style="width:${Math.round(rd / Math.max(1, tot) * 100)}%"></i></div></div>`;
function postCard(p, learner) {
  const c = !learner && S.counts[p.id], who = learner ? (p.author ? (learner.people || {})[p.author] || 'Lehrkraft' : 'Lehrgang') : authorName(p), nw = learner && !S.reads.has(p.id);
  return `<${learner ? 'div' : 'button'} class="glass post${learner ? '' : ' f'} st" ${learner ? '' : `data-a="sheet" data-s="postd" data-id="${p.id}"`}><div class="ph1">${av({ name: who, user_id: p.author || 'server' }, 'sm')}<div class="tx"><b>${esc(who)}</b><small>${when(p.created_at)}${p.to_role === 'lehrer' ? ' · nur Lehrkräfte' : ''}${p.edited_at ? ' · geändert' : ''}</small></div>${p.pinned ? `<span class="pinned">${ic('pin')}Angeheftet</span>` : nw ? '<span class="tag t-acc">neu</span>' : ''}</div><p>${esc(p.body)}</p>${c ? readBar(Math.min(c.reads, c.readers), c.readers) : ''}</${learner ? 'div' : 'button'}>`;
}
const visTag = f => f.visibility === 'lehrer' ? '<span class="tag t-blu">nur Lehrkräfte</span>' : f.visibility === 'datum' && f.visible_from > TODAY() ? `<span class="tag t-date">ab ${dm(f.visible_from)}</span>` : '<span class="tag t-open">für alle</span>';
const isPdf = f => /\.pdf$/i.test(f.path || f.name || '');
const fileRow = (f, learner) => `<button class="row f" ${learner ? `data-a="openF" data-p="${esc(f.path)}" data-n="${esc(f.name)}"` : `data-a="sheet" data-s="doc" data-id="${f.id}"`}><span class="li acc">${ic(isPdf(f) ? 'doc' : 'camera')}</span><div class="tx"><b>${esc(f.name)}</b><span class="s">${isPdf(f) ? 'PDF' : 'Bild'} · ${kb(f.size_bytes)} · ${dm(dLoc(f.created_at))}</span></div>${learner ? `<span class="gt">${ic('chevR')}</span>` : visTag(f)}</button>`;
B.pinn = () => {
  let h = `<div class="top st stay"><button class="chip back f" data-a="tab" data-v="0">${ic('chevL')}<span>Heute</span></button><span class="sp"></span></div><div class="h1 st">Pinnwand</div><div class="sub st">Für alle in ${esc(course().name)}.</div>`
    + seg('pinn', ['Mitteilungen', `Unterlagen${S.files.length ? `<i>${S.files.length}</i>` : ''}`], S.seg.pinn);
  if (S.seg.pinn === 0) {
    if (!ended()) h += `<button class="glass comp f st" data-a="sheet" data-s="post">${av({ name: myName(), user_id: me() })}<span class="cp">Mitteilung an die Klasse …</span>${ic('mega')}</button><div style="height:12px"></div>`;
    h += S.posts.length ? S.posts.map(p => postCard(p)).join('') : empty('mega', 'Keine Mitteilungen', 'Mitteilungen erreichen alle Lernenden, angeheftete stehen oben.');
    setTimeout(markRead, 600);
  } else {
    h += infoBox('Unterlagen des Lehrgangs. Die eigenen PDFs der Lernenden bleiben getrennt in „Meine Unterlagen“, die Anlagen unter Wissen.', 'folder');
    h += S.files.length ? `<div class="glass list st" style="margin-top:12px">${S.files.map(f => fileRow(f)).join('')}</div>` : empty('doc', 'Keine Unterlagen', 'PDFs und Fotos für den Lehrgang, sichtbar für alle, ab einem Datum oder nur für Lehrkräfte.');
    if (!ended()) h += btn('Unterlage hochladen', 'sheet', 'gho', 'data-s="upload"', 'upload');
  }
  return h;
};
/* Gelesen melden: alle angezeigten Mitteilungen anderer (der Server zählt nur, Namen sieht niemand) */
let readBusy = false;
async function markRead() {
  if (readBusy) return; const L = MODE === 'lz' ? (S.tab === 5 && S.seg.pinn === 0 ? S.posts : []) : Object.values(S.lk).flatMap(x => x.posts);
  const ids = L.filter(p => p.author && p.author !== me() && !S.reads.has(p.id)).map(p => p.id).slice(0, 30); if (!ids.length) return;
  readBusy = true; try { for (const id of ids) { await rpc('course_post_read', { p_id: id }).then(() => S.reads.add(id)).catch(() => {}); } } finally { readBusy = false; }
}
async function loadLog() { if (S.log !== null) return; try { S.log = await rpc('course_log_list', { c: S.cur, p_limit: 200 }) || []; } catch (e) { S.log = []; } if (S.tab === 4 && !SH.cur) render(false); }

/* ================= Mein Lehrgang (Lernende, ohne Lehrgang) ================= */
B.mein = () => {
  const mine = S.mine, act = mine.filter(c => c.role === 'lernend' && c.status === 'aktiv'), wait = mine.filter(c => c.role === 'lernend' && c.status === 'wartet'), st = mine.filter(c => isStaffRole(c.role) && c.status === 'aktiv');
  let h = topBar() + `<div class="h1 st">Lehrgang</div>`;
  /* Lernende im Lehrgang: Übersicht · Wochenplan · Fragen an die Lehrkräfte */
  if (act.length) {
    h += seg('mein', ['Übersicht', 'Woche', 'Fragen'], S.seg.mein);
    if (S.seg.mein === 1) return h + weekPart();
    if (S.seg.mein === 2) return h + fragenPart();
  }
  if (!mine.length) h += `<div class="sub st">Mit dem Code deines Lehrgangs beitreten.</div>` + joinBox(true);
  wait.forEach(c => { h += `<div class="glass empty st" style="margin-top:16px"><div class="ei" style="color:var(--yellow)">${ic('clock')}</div><b>Anfrage gesendet</b><p>${esc(c.name)}. Ein Lehrer bestätigt den Beitritt.</p>${btn('Anfrage zurückziehen', 'leaveC', 'gho', `data-id="${c.course_id}" data-q="1"`)}</div>`; });
  st.forEach(c => { h += `<div class="glass tint kurs st"><div class="kh"><span class="li acc">${ic('cap')}</span><div class="tx"><b>${esc(c.name)}</b><span>${ROLE[c.role]} · ${dmy(c.starts_on)} bis ${dmy(c.ends_on)}</span></div></div></div>`; });
  if (st.length) h += infoBox('Als Lehrkraft erreichst du den Lehrgang über das Lehrerzimmer auf der Startseite.', 'cap');
  act.forEach(c => {
    const left = diff(TODAY(), c.ends_on);
    h += `<div class="glass tint kurs st"><div class="kh"><span class="li acc">${ic('cap')}</span><div class="tx"><b>${esc(c.name)}</b><span>${c.state === 'beendet' ? 'beendet am ' + dmy(c.ends_on) : `${dmy(c.starts_on)} bis ${dmy(c.ends_on)}`}</span></div></div></div>`;
    if (c.state === 'laufend' && left <= 14 && left >= 0) h += `<div class="ban glass warn st"><span class="li yel">${ic('hourglass')}</span><div class="tx"><b>Lehrgang endet am ${dm(c.ends_on)}</b><p>Danach sind Karten, Üben und Wissen wieder ganz offen. Eigene Karten, Lernstand und Kalender bleiben.</p></div></div>`;
    h += learnBoard(c);
  });
  if (Object.values(S.lk).some(x => x.posts.length)) setTimeout(markRead, 800);
  if (act.length || S.copies.length) h += kalPart();
  if (mine.length) {
    h += sec('Mitgliedschaft') + `<div class="glass list st">` + mine.filter(c => c.status === 'aktiv').map(c => `<button class="row f" data-a="leaveC" data-id="${c.course_id}"><span class="li red">${ic('signout')}</span><div class="tx"><b>${esc(c.name)} verlassen</b><span class="s">${c.role === 'leitung' ? 'Leitung abgeben geht im Lehrerzimmer unter Team' : 'Kalender-Kopien bleiben bei dir'}</span></div></button>`).join('')
      + `<button class="row f" data-a="joinOpen"><span class="li">${ic('qr')}</span><div class="tx"><b>Weiteren Code eingeben oder scannen</b><span class="s">zum Beispiel für einen zweiten Lehrgang</span></div><span class="gt">${ic('chevR')}</span></button></div>`;
    if (S.joinOpen) h += joinBox(false);
  }
  return h;
};
/* Lernende: Aufgaben, Mitteilungen und Unterlagen des Lehrgangs (Unterlagen nie unter Anlagen oder „Meine Unterlagen“) */
const mySub = (x, a) => x.subs.find(s => s.task_id === a.id);
function lTaskRow(a, s, cid) {
  const late = a.due_at && dLoc(a.due_at) < TODAY(), w = a.kind === 'runde' ? 'erledigt' : 'abgegeben';
  const tag = s ? (s.feedback ? '<span class="tag t-blu">Rückmeldung</span>' : `<span class="tag t-open">${w}</span>`) : late ? '<span class="tag t-zu">Frist vorbei</span>' : `<span class="tag t-acc">${a.kind === 'runde' ? 'offen' : 'abgeben'}</span>`;
  return `<button class="row f" data-a="sheet" data-s="submit" data-id="${a.id}" data-k="${cid}"><span class="li ${s ? 'grn' : 'acc'}">${ic(a.kind === 'runde' ? 'layers' : 'upload')}</span><div class="tx"><b>${esc(a.title)}</b><span class="s">${a.kind === 'runde' ? 'Kartenrunde' : 'Abgabe'}${a.due_at ? ' · fällig ' + when(a.due_at) : ''}</span></div>${tag}</button>`;
}
function learnBoard(c) {
  const x = S.lk[c.course_id]; if (!x) return '';
  const t = TODAY(), cur = a => !a.due_at || dLoc(a.due_at) >= t;
  const T = x.tasks.filter(cur).concat(x.tasks.filter(a => !cur(a)).reverse()), todo = x.tasks.filter(a => cur(a) && !mySub(x, a)).length;
  let h = sec('Aufgaben', todo ? `<span class="cnt">${todo}</span>` : `<em>${x.tasks.length}</em>`);
  h += T.length ? `<div class="glass list st">${T.slice(0, 12).map(a => lTaskRow(a, mySub(x, a), c.course_id)).join('')}</div>` : empty('task', 'Keine Aufgaben', 'Aufgaben deines Lehrgangs erscheinen hier.');
  const nw = x.posts.filter(p => !S.reads.has(p.id) && p.author && p.author !== me()).length;
  h += sec('Mitteilungen', nw ? `<span class="cnt">${nw}</span>` : '') + (x.posts.length ? x.posts.slice(0, 20).map(p => postCard(p, x)).join('') : empty('mega', 'Keine Mitteilungen', 'Mitteilungen deiner Lehrkräfte stehen hier.'));
  if (x.files.length) h += sec('Unterlagen des Lehrgangs', `<em>${x.files.length}</em>`) + `<div class="glass list st">${x.files.map(f => fileRow(f, true)).join('')}</div>`;
  if (c.state !== 'beendet') h += matesPart(c, x);
  if (c.state !== 'beendet' && x.share !== null) h += sec('Klassenstand') + `<div class="glass st" style="padding:2px"><button class="opt f${x.share ? ' on' : ''}" data-a="shareT" data-k="${c.course_id}"><div class="tx"><b>Unsichere Karten mitzählen</b><span>Die Lehrkräfte sehen nur, welche Karten der ganzen Klasse schwerfallen – ab 5 Lernenden, nie mit Namen</span></div><span class="tg"></span></button></div>`;
  h += `<div class="glass list st" style="margin-top:12px"><button class="row f" data-a="sheet" data-s="seen"><span class="li">${ic('shield')}</span><div class="tx"><b>Was die Lehrkräfte sehen</b><span class="s">und was nicht</span></div><span class="gt">${ic('chevR')}</span></button></div>`;
  return h;
}
/* Leute im Lehrgang: direkt anschreiben, Lerngruppe bilden (Server Teil 21; ohne ihn nur die Lehrkräfte, mit Hinweis) */
const mateRow = (p, k) => `<div class="row">${av(p)}<div class="tx"><b>${esc(p.name)}</b><span class="s">${ROLE[p.role] || ''}</span></div><button class="link f" data-a="dm" data-u="${p.user_id}" data-k="${k}">${ic('bubble')}Nachricht</button></div>`;
function matesPart(c, x) {
  const M = x.mates, list = M || x.staffL, k = c.course_id, many = list.length > 6 && !S.matesAll;
  let h = sec('Leute im Lehrgang', `<em>${list.length}</em>`);
  if (!list.length) return h + empty('people', 'Noch niemand', 'Wer im Lehrgang ist und Nachrichten ohne Kontaktanfrage zulässt, steht hier.');
  h += `<div class="glass list st">${list.slice(0, many ? 6 : 300).map(p => mateRow(p, k)).join('')}${many ? `<button class="row f" data-a="matesAll"><span class="li">${ic('people')}</span><div class="tx"><b>Alle ${list.length} zeigen</b></div><span class="gt">${ic('chevR')}</span></button>` : ''}</div>`;
  if (M) return h + btn('Lerngruppe erstellen', 'sheet', 'gho', `data-s="grp" data-k="${k}"`, 'bubbles');
  return h + infoBox('Mitlernende ohne Kontaktanfrage anschreiben ist auf dem Server noch nicht eingerichtet. Lehrkräfte erreichst du über eine Kontaktanfrage im Chat.', 'info');
}
/* Offen gesagt, bevor man beitritt (und jederzeit unter „Was die Lehrkräfte sehen“) */
const SEEN_YES = ['Deinen Namen und seit wann du dabei bist', 'Deine Abgaben mit Namen (Text, Foto, PDF) und ob du eine Kartenrunde erledigt hast',
  'Bei Mitteilungen nur, wie viele sie gelesen haben', 'Bei Terminen nur Zahlen: bei wie vielen sie im Kalender stehen, geändert oder ausgeblendet sind',
  'Die Lernzeit der ganzen Klasse als Summe, erst ab 5 Lernenden – und nur, wenn du im Chat „Lernzeit zeigen“ anhast',
  'Welche Karten der ganzen Klasse schwerfallen, als Summe, erst ab 5 Lernenden – und nur, wenn du „Unsichere Karten mitzählen“ anhast'];
const SEEN_NO = ['Ergebnisse von Kartenrunden und Übungen', 'Welche Karten du persönlich kannst oder nicht kannst', 'Wann du zuletzt aktiv warst', 'Was du an deinen Kalender-Kopien änderst', 'Deine eigenen Karten, „Meine Unterlagen“ und Chats, in denen sie nicht sind'];
const seenBox = () => `<div class="keep st" style="margin-top:14px;grid-template-columns:1fr"><div class="glass"><h4 style="color:var(--green)">${ic('eye')}Lehrkräfte sehen</h4><ul>${SEEN_YES.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><div class="glass"><h4 style="color:var(--muted)">${ic('lock')}Sehen nicht</h4><ul>${SEEN_NO.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div>`
  + infoBox('Im Chat sehen alle Mitglieder des Lehrgangs deinen Namen und dein Profilbild und können dich ohne Kontaktanfrage anschreiben. Abschalten geht unter Chat › Privatsphäre › Lehrgang ohne Anfrage.', 'bubble');
function joinBox(first) {
  const i = S.codeInfo;
  let h = `<div class="glass st" style="margin-top:16px;padding:14px 16px 16px"><input class="inp codein" id="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" value="${esc(S.codeTyped)}" aria-label="Lehrgangs-Code">`;
  h += i && i.ok ? `<div class="kurs" style="margin-top:12px;padding:12px;border-radius:16px;background:rgba(var(--acc-rgb),.1)"><div class="kh"><span class="li acc">${ic('cap')}</span><div class="tx"><b>${esc(i.name)}</b><span>${dmy(i.starts_on)} bis ${dmy(i.ends_on)} · als ${ROLE[i.kind] || i.kind}</span></div></div></div>` + `<button class="btn pri f" data-a="join">${ic('check')}Beitreten</button>`
    : `<p class="hint${i && !i.ok ? ' err' : ''}">${i && !i.ok ? esc(i.error || 'Code ungültig oder abgelaufen') : 'Den Code bekommst du von deinem Lehrer. Er gilt 48 Stunden.'}</p><div class="btn2"><button class="btn ${first ? 'pri' : 'gho'} f" data-a="codeCheck">Code prüfen</button><button class="btn gho f" data-a="scan">${ic('qr')}QR-Code</button></div>`;
  h += `</div>`;
  if (i && i.ok && (i.kind === 'lernend' || !i.kind)) h += seenBox();
  if (first) h += infoBox('Lernende treten bei, sobald ein Lehrer bestätigt. Danach stehen die Termine des Lehrgangs in deinem Kalender, und der Lehrgang gibt Karten, Üben und Wissen nach seinem Plan frei. Eigene Karten, Chat und Kalender bleiben immer offen.', 'info');
  return h;
}
function kalPart() {
  const t = TODAY(), vis = S.copies.filter(k => k.state !== 'ausgeblendet'), fut = vis.filter(k => k.on_date >= t), past = vis.filter(k => k.on_date < t).reverse(), hid = S.copies.filter(k => k.state === 'ausgeblendet' && k.on_date >= t);
  let h = '';
  S.copies.filter(k => k.teacher_changed && k.state === 'geaendert').forEach(k => { const e = S.evById[k.event_id];
    h += `<div class="ban glass warn st"><span class="li yel">${ic('cal')}</span><div class="tx"><b>Dein Lehrer hat den Termin geändert</b><p>${esc(k.title)}${e ? `: jetzt ${wdm(e.on_date)}${e.at_time ? ', ' + hm(e.at_time) : ''}` : ''}. Deine Fassung: ${wdm(k.on_date)}${k.at_time ? ', ' + hm(k.at_time) : ''}.</p><div class="acts"><button class="link f" data-a="take" data-id="${k.id}">Übernehmen</button><button class="link f" data-a="keepC" data-id="${k.id}">Behalten</button></div></div></div>`; });
  const row = k => `<button class="row f${k.cancelled ? ' lockrow' : ''}" data-a="copy" data-id="${k.id}">${dt(k.on_date)}<div class="tx"><b${k.cancelled ? ' style="text-decoration:line-through"' : ''}>${esc(k.title)}</b><span class="s">${k.cancelled ? 'vom Lehrgang abgesagt' : `${WD[dOf(k.on_date).getDay()]} · ${k.at_time ? hm(k.at_time) : 'ganztägig'}${k.place ? ' · ' + esc(k.place) : ''}${k.state === 'geaendert' ? ' · deine Fassung' : ''}`}</span></div>${k.cancelled ? '<span class="tag t-red">abgesagt</span>' : `<span class="tag t-acc">${k.state === 'geaendert' ? 'geändert' : 'Lehrgang'}</span>`}</button>`;
  h += sec('Termine des Lehrgangs', `<em>${fut.length}</em>`) + (fut.length ? `<div class="glass list st">${fut.map(row).join('')}</div>` : empty('cal', 'Keine kommenden Termine', 'Termine des Lehrgangs erscheinen hier und in deinem Kalender.'));
  if (past.length) h += `<div class="glass list st" style="margin-top:12px"><button class="row f" data-a="past"><span class="li">${ic('clock')}</span><div class="tx"><b>Vergangen</b><span class="s">${past.length}</span></div><span class="gt" style="transition:transform .5s var(--ease);${S.showPast ? 'transform:rotate(90deg)' : ''}">${ic('chevR')}</span></button><div class="fx${S.showPast ? '' : ' out clip'}"><div>${past.map(row).join('')}</div></div></div>`;
  if (hid.length) h += `<div class="glass list st" style="margin-top:12px"><button class="row f" data-a="hidT"><span class="li">${ic('eye')}</span><div class="tx"><b>Ausgeblendete Lehrgangs-Termine</b><span class="s">${hid.length} von dir gelöscht</span></div><span class="gt" style="transition:transform .5s var(--ease);${S.showHid ? 'transform:rotate(90deg)' : ''}">${ic('chevR')}</span></button>
    <div class="fx${S.showHid ? '' : ' out clip'}"><div>${hid.map(k => `<div class="row">${dt(k.on_date)}<div class="tx"><b>${esc(k.title)}</b><span class="s">${WD[dOf(k.on_date).getDay()]} · ${k.at_time ? hm(k.at_time) : 'ganztägig'}</span></div><button class="link f" data-a="take" data-id="${k.id}">Wieder anzeigen</button></div>`).join('')}</div></div></div>`;
  h += infoBox('Termine mit „Lehrgang“ sind deine eigene Kopie. Ändern und Löschen betrifft nur deinen Kalender. Ändert der Lehrer einen Termin, ziehen unveränderte Kopien mit.', 'cap');
  return h;
}

/* ================= Wochenplan (Lehrerzimmer › Termine › Woche · Lernende › Lehrgang › Woche) ================= */
/* Aus course_events (Ende aus Server-Teil 22, sonst Standarddauer je Art) und course_tasks (Fristen). Lernende sehen dazu ihre eigenen
   Termine aus dem Kalender der App (Android.cal: Anlagen.kt bzw. bridge.js) – die bleiben auf dem Gerät und gehen nie an den Server. */
const DUR = { unterricht: 90, lek: 90, pruefung: 120, sonstiges: 60, intern: 60, eigen: 60 };
const WKK = { unterricht: ['Unterricht', 'blu', 'cal'], lek: ['LEK', 'acc', 'flag'], pruefung: ['Prüfung', 'red', 'flag'], frist: ['Aufgabe', 'yel', 'task'],
  sonstiges: ['Termin', 'grn', 'cal'], intern: ['Nur Lehrkräfte', 'grn', 'people'], eigen: ['Eigener Termin', '', 'person'] };
const mins = t => { const [h, m] = String(t).split(':'); return +h * 60 + (+m || 0); };
const hhmm = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const shortT = t => String(t).split(/\s+[–·|-]\s+|:\s+/)[0].trim() || String(t);
/* Weiche Trennstellen in langen Wörtern (schmale Spalten; nicht jeder Browser trennt Deutsch selbst): vor dem letzten Mitlaut
   zwischen zwei Selbstlauten, Anlaute wie spr, sch, ch, pf, bl … bleiben zusammen (Leh-rer-be-spre-chung, Zug-mel-de-ver-fah-ren) */
const VOW = /[aeiouäöüy]/i, ONS = ['schr', 'spr', 'str', 'sch', 'chr', 'ch', 'ck', 'pf', 'ph', 'th', 'qu', 'bl', 'br', 'dr', 'fl', 'fr', 'gl', 'gr', 'kl', 'kr', 'pl', 'pr', 'tr', 'zw'];
const shy = t => String(t).replace(/[A-Za-zÄÖÜäöüß]{8,}/g, w => {
  const cut = [];
  for (let i = 0; i < w.length - 1; i++) {
    if (!VOW.test(w[i]) || VOW.test(w[i + 1])) continue;
    let j = i + 1; while (j < w.length && !VOW.test(w[j])) j++; if (j >= w.length) break;
    const run = w.slice(i + 1, j).toLowerCase(), on = ONS.find(o => run.endsWith(o)), c = on ? j - on.length : j - 1;
    if (c >= 2 && w.length - c >= 3) cut.push(c); i = j - 1;
  }
  return cut.reduceRight((s, c) => s.slice(0, c) + '­' + s.slice(c), w);
});
const monday = () => { const d = T0(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
function kw(s) { const t = dOf(s); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); const w1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7); }
function ownEvents() {
  let L = [];
  try { if (APP && Android.cal) L = JSON.parse(Android.cal() || '[]'); } catch (e) {}
  if (DEMO && !APP && MODE === 'mein') L = Demo.own();
  const tm = v => /^\d\d?:\d\d/.test(v || '') ? p2(parseInt(v, 10)) + v.slice(v.indexOf(':'), v.indexOf(':') + 3) : '';
  return (Array.isArray(L) ? L : []).filter(e => e && e.type !== 'lg' && /^\d{4}-\d\d-\d\d$/.test(e.date || '')).map(e => ({ id: 'o' + e.id, k: 'eigen', src: 'own',
    title: e.title || (e.type === 'lek' ? 'LEK ' + (e.n || '') : e.type === 'ex' ? 'Prüfung' : 'Termin'), date: e.date, t: tm(e.time), end: tm(e.end), place: e.loc || '' }));
}
const evItem = (e, c) => ({ id: 'e' + e.id, k: e.for_all ? e.kind : 'intern', src: 'ev', ref: e, course: c, title: e.title, date: e.on_date, t: e.at_time ? hm(e.at_time) : '', end: e.ends_at ? hm(e.ends_at) : '', place: e.place || '', cx: !!e.cancelled_at });
const taskItem = (a, c, x) => ({ id: 't' + a.id, k: 'frist', src: 'task', task: true, ref: a, course: c, x, title: a.title, date: dLoc(a.due_at), t: tLoc(a.due_at), end: '', place: '' });
let WKL = [];
function wkItems() {
  if (MODE === 'lz') return S.events.map(e => evItem(e, S.cur)).concat(S.tasks.filter(a => a.due_at).map(a => taskItem(a, S.cur)));
  let L = [];
  learnCourses().forEach(c => { const x = S.lk[c.course_id]; if (!x) return;
    L = L.concat((x.events || []).map(e => evItem(e, c.course_id)), x.tasks.filter(a => a.due_at).map(a => taskItem(a, c.course_id, x))); });
  return L.concat(ownEvents());
}
const endOf = i => { const s = mins(i.t), e = i.end ? mins(i.end) : 0; return e > s ? e : s + (DUR[i.k] || 60); };
function isPast(i) { const t = TODAY(); if (i.date < t) return true; if (i.date > t) return false; return !!i.t && (i.task ? mins(i.t) : endOf(i)) <= nowM(); }
function weekDays(L) {
  const st = addD(monday(), S.wk * 7), out = [];
  for (let i = 0; i < 7; i++) { const d = addD(st, i), evs = L.filter(x => x.date === d); if (i < 5 || evs.length) out.push({ d, evs, i }); }
  return out;
}
function wnav(days) {
  const a = dOf(days[0].d), b = dOf(days[days.length - 1].d);
  const rng = a.getMonth() === b.getMonth() ? `${a.getDate()}.–${b.getDate()}. ${MONL[a.getMonth()]}` : `${a.getDate()}. ${MON[a.getMonth()]} – ${b.getDate()}. ${MON[b.getMonth()]}`;
  const rl = S.wk === 0 ? 'Diese Woche' : S.wk === 1 ? 'Nächste Woche' : S.wk === -1 ? 'Letzte Woche' : S.wk > 1 ? `In ${S.wk} Wochen` : `Vor ${-S.wk} Wochen`;
  return `<div class="wnav glass st stay"><button class="mini f" data-a="wkGo" data-d="-1" aria-label="Woche davor">${ic('chevL')}</button><div class="mid" id="wmid"><b>KW ${kw(days[0].d)} · ${rng}</b><span>${rl}</span></div><button class="mini f" data-a="wkGo" data-d="1" aria-label="Woche danach">${ic('chevR')}</button></div>
    <div class="wtools st stay">${seg('wm', ['Woche', 'Liste'], S.seg.wm, 'sm')}${S.wk ? `<button class="link f" data-a="wkToday">${ic('undo')}Heute</button>` : ''}</div>`;
}
const PXH = 44;
function weekGrid(days) {
  const timed = days.flatMap(x => x.evs.filter(e => e.t && !e.task)), allday = days.some(x => x.evs.some(e => !e.t || e.task));
  let hs = 8, he = 15;
  timed.forEach(e => { hs = Math.min(hs, Math.floor(mins(e.t) / 60)); he = Math.max(he, Math.min(24, Math.ceil(endOf(e) / 60))); });
  const n = days.length, t = TODAY(), tdI = days.findIndex(x => x.d === t);
  let h = `<div class="wk glass${n > 5 ? ' nar' : ''}">`;
  h += `<div class="hrow"><div class="ax"></div>${days.map(x => `<div class="col"><button class="dh f${x.d === t ? ' td' : ''}${x.d < t ? ' ps' : ''}" data-a="wDay" data-d="${x.d}" aria-label="${WDL[dOf(x.d).getDay()]} als Liste"><span>${WD[dOf(x.d).getDay()]}</span><b>${dOf(x.d).getDate()}</b></button></div>`).join('')}</div>`;
  if (allday) h += `<div class="arow"><div class="ax">ganz&shy;tags</div>${days.map(x => `<div class="col">${x.evs.filter(e => !e.t || e.task).map(e =>
    `<button class="wad f k-${e.k}${isPast(e) ? ' past' : ''}${e.cx ? ' cx' : ''}" data-a="wev" data-id="${e.id}" title="${esc(e.title)}"><span>${esc(shy(e.task ? e.title : shortT(e.title)))}</span></button>`).join('')}</div>`).join('')}</div>`;
  if (!timed.length) return h + `<div class="wempty">Keine Termine mit Uhrzeit in dieser Woche.</div></div>`;
  h += `<div class="grid" style="height:${(he - hs) * PXH}px"><div class="ax">`;
  for (let k = hs; k <= he; k++) h += `<span style="top:${(k - hs) * PXH}px">${k}:00</span>`;
  h += `</div>`;
  for (let k = hs; k <= he; k++) h += `<div class="hl" style="top:${(k - hs) * PXH}px"></div>`;
  days.forEach(x => {
    const evs = x.evs.filter(e => e.t && !e.task).sort((a, b) => mins(a.t) - mins(b.t));
    const lanes = []; evs.forEach(e => { const s = mins(e.t); let l = lanes.findIndex(end => end <= s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = endOf(e); e._l = l; });   // überlappend: nebeneinander
    const nl = Math.max(1, lanes.length), w = 100 / nl;
    h += `<div class="col${x.d === t ? ' tdc' : ''}">${evs.map(e => {
      const s = mins(e.t), top = (s - hs * 60) / 60 * PXH + 1, ht = (endOf(e) - s) / 60 * PXH - 2, cut = ht < 44, lines = Math.max(1, Math.floor((ht - 6 - (cut ? 0 : 24)) / 12.4));
      return `<button class="wev f k-${e.k}${isPast(e) ? ' past' : ''}${cut ? ' cut' : ''}${e.cx ? ' cx' : ''}" style="top:${top.toFixed(1)}px;height:${ht.toFixed(1)}px${nl > 1 ? `;left:${e._l * w}%;right:auto;width:calc(${w}% - 2px)` : ''}" data-a="wev" data-id="${e.id}" aria-label="${esc(e.title)}, ${e.t}"><span class="tm">${e.t}</span><span class="tt" style="-webkit-line-clamp:${lines}">${esc(shy(shortT(e.title)))}</span><span class="pl">${esc(e.place)}</span></button>`;
    }).join('')}</div>`;
  });
  const nm = nowM();
  if (tdI >= 0 && nm > hs * 60 && nm < he * 60) { const y = (nm - hs * 60) / 60 * PXH;
    h += `<div class="nowl" style="top:${y}px"><i style="left:calc(${tdI} * ((100% - ${3 * (n - 1)}px) / ${n} + 3px));width:calc((100% - ${3 * (n - 1)}px) / ${n})"></i></div><div class="nowt" style="top:${y}px"><b>${hhmm(nm)}</b></div>`; }
  return h + `</div></div>`;
}
const wleg = () => `<div class="wleg">${[['unterricht', 'Unterricht'], ['lek', 'LEK'], ['pruefung', 'Prüfung'], ['frist', 'Aufgabe fällig'], ['sonstiges', 'Sonstiges'], MODE === 'lz' ? ['intern', 'Nur Lehrkräfte'] : ['eigen', 'Eigener Termin']]
  .map(([k, n]) => `<span><i class="k-${k}"></i>${n}</span>`).join('')}</div>`;
function lrow(i) {
  const lz = MODE === 'lz', a = i.ref;
  const tc = i.task ? `<b>${i.t}</b><span>Frist</span>` : i.t ? `<b>${i.t}</b><span>${i.end || ''}</span>` : `<span>ganztags</span>`;
  const done = i.task && !lz && mySub(i.x, a), w = i.task && a.kind === 'runde' ? 'erledigt' : 'abgegeben';
  const sub = i.cx ? 'abgesagt' : i.task ? (lz ? `${doneOf(a).length} von ${learners().length} ${w}` : done ? (a.kind === 'runde' ? 'Erledigt' : 'Abgegeben') : a.kind === 'runde' ? 'Noch offen' : 'Noch nicht abgegeben')
    : [i.place, !lz && learnCourses().length > 1 && i.src === 'ev' ? (S.mine.find(c => c.course_id === i.course) || {}).name : ''].filter(Boolean).join(' · ') || WKK[i.k][0];
  const tag = i.cx ? '<span class="tag t-red">abgesagt</span>' : i.k === 'lek' ? '<span class="tag t-acc">LEK</span>' : i.k === 'pruefung' ? '<span class="tag t-red">Prüfung</span>'
    : i.task ? (done ? '<span class="tag t-open">erledigt</span>' : '<span class="tag t-date">Frist</span>') : i.k === 'intern' ? '<span class="tag t-open">intern</span>' : '';
  return `<button class="lr f${isPast(i) ? ' past' : ''}${i.k === 'eigen' ? ' eig' : ''}${i.cx ? ' cx' : ''}" data-a="wev" data-id="${i.id}"><span class="tc">${tc}</span><span class="lb b-${i.k}"></span><span class="tx"><b>${esc(i.title)}</b><span class="s">${esc(sub)}</span></span>${tag}</button>`;
}
function weekList(days) {
  const t = TODAY(), nm = nowM(), nowRow = `<div class="nowr"><span class="tc">${hhmm(nm)}</span></div>`;
  return days.map(x => {
    const td = x.d === t, all = x.evs.filter(e => !e.t || e.task), timed = x.evs.filter(e => e.t && !e.task).sort((a, b) => mins(a.t) - mins(b.t));
    const rows = all.map(lrow); let nowDone = !td;
    timed.forEach(e => { if (!nowDone && mins(e.t) > nm) { rows.push(nowRow); nowDone = true; } rows.push(lrow(e)); });
    if (!nowDone && timed.length) rows.push(nowRow);
    return `<div class="wday glass st${td ? ' td' : ''}" id="d-${x.d}"><div class="dhd"><b>${WDL[dOf(x.d).getDay()]}</b><span>${dOf(x.d).getDate()}. ${MONL[dOf(x.d).getMonth()]}</span><span class="sp"></span>${td ? '<span class="tag t-acc">Heute</span>' : ''}</div>${rows.length ? rows.join('') : '<div class="free">Kein Termin</div>'}</div>`;
  }).join('');
}
function weekPart() {
  WKL = wkItems(); const days = weekDays(WKL);
  if (MODE === 'lz') setTimeout(loadReach, 0);
  return wnav(days) + `<div class="wkclip st stay" id="wkclip"><div class="wkmove" id="wkmove">${S.seg.wm ? weekList(days) : weekGrid(days) + wleg()}</div></div>`;
}
/* Kurztitel passt nicht ganz: Ortszeile weglassen und dem Titel eine Zeile mehr geben */
function fitEvents() {
  $$('.wev:not(.cut)').forEach(e => { const t = $('.tt', e); if (!t || t.scrollHeight <= t.clientHeight + 1) return; e.classList.add('nopl'); t.style.webkitLineClamp = +t.style.webkitLineClamp + 1; });
}
function wkChange(d) {
  const n = S.wk + d; if (n < -52 || n > 52) return false;
  S.wk = n; keep(); render(false);
  [$('#wkmove'), $('#wmid')].forEach(x => { if (x) { x.classList.remove('slideL', 'slideR'); void x.offsetWidth; x.classList.add(d > 0 ? 'slideR' : 'slideL'); } });
  return true;
}
const weekShown = () => S.ready && !S.err && (MODE === 'lz' ? !!S.cur && S.tab === 3 && S.seg.termine === 1 : S.seg.mein === 1 && learnCourses().length > 0);
function scrollToEl(el, off = 70) { const sc = $('#scr'); sc.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - off), behavior: 'smooth' }); }
/* Wischen: Woche wechseln (gedämpft mitziehen, ab 60 px weiter, sonst zurückfedern; danach kein Antippen auslösen) */
let SWP = null, SUPPRESS = 0;
document.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('#wkclip'); if (!c || e.button) return; SWP = { x: e.clientX, y: e.clientY, on: false, dx: 0, id: e.pointerId, m: $('#wkmove') }; });
addEventListener('pointermove', e => {
  if (!SWP || e.pointerId !== SWP.id) return; const dx = e.clientX - SWP.x, dy = e.clientY - SWP.y;
  if (!SWP.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { SWP.on = true; $$('.f.down').forEach(x => x.classList.remove('down')); } else if (Math.abs(dy) > 12) { SWP = null; return; } else return; }
  const lim = (dx > 0 && S.wk <= -52) || (dx < 0 && S.wk >= 52);
  SWP.dx = dx; if (SWP.m) { SWP.m.classList.remove('back'); SWP.m.style.transform = `translateX(${(dx * (lim ? .18 : .55)).toFixed(1)}px)`; }
});
function endSwipe() { if (!SWP) return; const s = SWP; SWP = null; if (!s.on) return; SUPPRESS = Date.now();
  if (Math.abs(s.dx) > 60 && wkChange(s.dx < 0 ? 1 : -1)) return; if (s.m) { s.m.classList.add('back'); s.m.style.transform = ''; } }
addEventListener('pointerup', endSwipe); addEventListener('pointercancel', endSwipe);
/* Jetzt-Linie: einmal in der Minute nachziehen */
setInterval(() => { if (weekShown() && S.wk === 0 && !SH.cur && !SWP && !document.hidden) render(false); }, 60000);

/* ================= Fragen an die Lehrkräfte (Server Teil 22) ================= */
const QAREAS = [['signale', 'Signale'], ['zugmeldungen', 'Zugmeldungen'], ['befehle', 'Befehle'], ['stellwerk', 'Stellwerk'], ['bahnuebergaenge', 'Bahnübergänge'], ['rangieren', 'Rangieren'], ['pruefung', 'Prüfung'], ['sonstiges', 'Sonstiges']];
const qaName = k => (QAREAS.find(a => a[0] === k) || QAREAS[7])[1];
const NO_Q = 'Fragen an die Lehrkräfte sind auf dem Server noch nicht eingerichtet.';
/* Lehrgang der Fragen: im Lehrerzimmer der gewählte; Lernende wählen unter ihren Lehrgängen (beendete bleiben zum Nachlesen) */
const qCourses = () => S.mine.filter(c => c.role === 'lernend' && c.status === 'aktiv');
const qCur = () => MODE === 'lz' ? S.cur : ((qCourses().find(c => c.course_id === S.qc) || qCourses().find(c => c.state !== 'beendet') || qCourses()[0] || {}).course_id || null);
const qDone = () => { const c = MODE === 'lz' ? course() : qCourses().find(x => x.course_id === qCur()); return !!c && c.state === 'beendet'; };
const qList = c => (S.qs[c] && S.qs[c].list) || [];
const qOpen = c => qList(c).filter(q => !q.answer).length;
const qShown = () => S.ready && !S.err && (MODE === 'lz' ? S.tab === 6 : S.seg.mein === 2 && qCourses().length > 0);
async function loadQs(c, force) {
  if (!c) return; const o = S.qs[c];
  if (o && (o.busy || (!force && Date.now() - o.at < 20000))) return;
  S.qs[c] = Object.assign(o || { list: null, at: 0 }, { busy: true });
  let n;
  try { const r = await rpc('course_question_list', { c }); n = { list: r || [], ok: true }; }
  catch (e) { n = { list: (o && o.list) || [], ok: !missing(e), err: missing(e) ? '' : errText(e) }; }
  S.qs[c] = Object.assign(n, { at: Date.now(), busy: false });
  if (SH.cur) return;
  if (qShown()) { if (document.activeElement && document.activeElement.id === 'qS') qRefresh(); else render(false); }
  else if (MODE === 'lz' && S.tab === 0) render(false);
}
const QSTOP = new Set('eine einen einem einer eines der die das den dem des und oder wenn dann muss müssen ich wir ihr du auch noch wird werden beim bei mit für von vom zum zur wie was wann warum welche welcher welches welchen gibt kann können darf dürfen soll sollen sind ist nicht nur immer schon erst sich auf aus über unter nach vor habe hat haben zwischen frage genau bitte richtig eigentlich kommt kommen gilt dass man mal ein im in am an zu es er sie so da wo ob als bis um selbst'.split(' '));
const qWords = t => String(t).toLowerCase().replace(/[^a-zäöüß0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !QSTOP.has(w)).map(w => w.length > 5 ? w.slice(0, 5) : w);
function qSim(a, b) { const A = new Set(qWords(a)), B = new Set(qWords(b)); let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n; }
const qText = q => [q.body, q.answer ? q.answer.body : '', ...(q.merged || []).map(m => m.body)].join(' ');
const qWho = q => q.mine ? (q.anon ? 'Du · anonym' : 'Du') : q.anon ? 'Anonym' : q.author || 'Lernende(r)';
function qHl(t) {
  const s = esc(t), ws = S.qq.trim().split(/\s+/).filter(w => w.length >= 2).map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return ws.length ? s.replace(new RegExp(`(${ws.join('|')})`, 'gi'), '<mark>$1</mark>') : s;
}
const QF = ['alle', 'offen', 'beantw', 'meine'], QT = ['offen', 'beantw', 'alle'];
const qFilter = () => MODE === 'lz' ? QT[S.seg.qt] || 'offen' : QF[S.seg.qf] || 'alle';
const qTs = q => Math.max(+new Date(q.created_at), q.answer ? +new Date(q.answer.edited_at || q.answer.at) : 0);
function qMe2(q) {
  const n = `<b>${q.votes}</b>`;
  if (MODE === 'lz') return `<span class="me2 ro">${ic('metoo')}${n}${q.votes === 1 ? 'hat die Frage auch' : 'haben die Frage auch'}</span>`;
  if (q.mine || qDone()) return `<span class="me2 ro">${ic('metoo')}${n}${q.mine ? 'auch gefragt' : q.votes === 1 ? 'hatte die Frage auch' : 'hatten die Frage auch'}</span>`;
  return `<button class="me2 f${q.me_too ? ' on' : ''}" data-a="qVote" data-id="${q.id}" aria-pressed="${!!q.me_too}">${ic(q.me_too ? 'check' : 'metoo')}Habe ich auch ${n}</button>`;
}
function qCard(q) {
  const a = q.answer;
  return `<div class="qc glass f st" data-a="qOpen" data-id="${q.id}" role="button"><div class="qh"><span class="tag t-zu">${qaName(q.area)}</span>${a ? '<span class="tag t-open">beantwortet</span>' : '<span class="tag t-date">offen</span>'}<span class="sp"></span>${q.pinned ? `<span class="pn" title="angeheftet">${ic('pin')}</span>` : ''}</div>
    <span class="qt">${qHl(q.body)}</span><span class="qm">${esc(qWho(q))} · ${rel(dLoc(q.created_at))}</span>
    ${a ? `<div class="qa"><b>${esc(a.by)}</b> · ${rel(dLoc(a.at))}${a.edited_at ? ' · geändert' : ''}<p>${qHl(a.body)}</p></div>` : ''}
    <div class="qf">${qMe2(q)}<span class="sp"></span>${q.merged && q.merged.length ? `<span class="mrg">${ic('merge')}+${q.merged.length}</span>` : ''}</div></div>`;
}
function qListHtml(c) {
  const o = S.qs[c];
  if (!o || o.list === null) return `<div class="load st" style="min-height:120px"><i></i>Lädt …</div>`;
  if (o.ok === false) return infoBox(NO_Q);
  const f = qFilter(), ws = S.qq.trim().toLowerCase().split(/\s+/).filter(Boolean), srch = ws.length > 0;
  let L = qList(c).filter(q => (!S.qa || q.area === S.qa) && (!srch || ws.every(w => qText(q).toLowerCase().includes(w)))
    && !(f === 'offen' && q.answer) && !(f === 'beantw' && !q.answer) && !(f === 'meine' && !(q.mine || q.me_too)));
  if (MODE === 'lz' && f === 'offen') L.sort((a, b) => b.votes - a.votes || String(a.created_at).localeCompare(b.created_at)); else L.sort((a, b) => qTs(b) - qTs(a) || b.votes - a.votes);
  let h = o.err ? infoBox(esc(o.err), 'refresh') : '', any = false;
  if (!srch && !S.qa && f === 'alle') { const P = L.filter(q => q.pinned); if (P.length) { h += sec('Angeheftet') + P.map(qCard).join(''); L = L.filter(q => !q.pinned); any = true; } }
  if (L.length) h += sec(MODE === 'lz' ? (f === 'offen' ? 'Offen, meiste „Habe ich auch“ zuerst' : 'Fragen') : f === 'meine' ? 'Gestellt oder „Habe ich auch“' : 'Fragen', `<em>${L.length}</em>`) + L.map(qCard).join('');
  else if (!any) h += empty(srch ? 'search' : 'bubble', srch ? 'Keine passende Frage' : MODE === 'lz' && f === 'offen' ? 'Alles beantwortet' : 'Keine Fragen',
    srch ? (MODE === 'lz' ? 'Andere Suchwörter versuchen oder den Bereich auf „Alle“ stellen.' : 'Andere Suchwörter versuchen oder die Frage selbst stellen.') : MODE === 'lz' && f === 'offen' ? 'Neue Fragen erscheinen hier, sobald jemand fragt.' : 'In dieser Auswahl gibt es noch keine Fragen.');
  return h;
}
function qRefresh() { const l = $('#ql'); if (!l) { render(false); return; } l.innerHTML = qListHtml(qCur()); }
function fragenPart() {
  const c = qCur(), lz = MODE === 'lz', o = S.qs[c], open = qOpen(c), cs = qCourses(), done = qDone();
  setTimeout(() => loadQs(c), 0);
  let h = '';
  if (o && o.ok === false) return infoBox(NO_Q);   // ohne Server-Teil 22: nur dieser eine Satz
  if (!lz && cs.length > 1) h += `<div class="chs st stay">${cs.map(x => `<button class="f${x.course_id === c ? ' on' : ''}" data-a="qCourse" data-id="${x.course_id}">${esc(x.name)}</button>`).join('')}</div>`;
  h += `<div class="sub st stay">${lz ? `Einmal antworten, alle im Lehrgang lesen mit${o && o.ok && o.list ? ` · ${open} offen` : ''}` : done ? 'Fragen und Antworten des beendeten Lehrgangs zum Nachlesen.' : 'Fragen an die Lehrkräfte. Frage und Antwort sehen alle im Lehrgang.'}</div>`;
  if (!lz && !done) h += `<button class="btn pri f st stay" data-a="qAsk">${ic('plus')}Frage stellen</button>`;
  h += `<label class="srch st stay">${ic('search')}<input id="qS" type="search" placeholder="In Fragen und Antworten suchen" value="${esc(S.qq)}" autocomplete="off" enterkeyhint="search">${S.qq ? `<button class="clr f" data-a="qClr" aria-label="Suche leeren">${ic('xmark')}</button>` : ''}</label>`;
  h += lz ? seg('qt', [`Offen${open ? `<i class="hot">${open}</i>` : ''}`, 'Beantwortet', 'Alle'], S.seg.qt) : seg('qf', ['Alle', 'Offen', 'Beantwortet', 'Meine'], S.seg.qf);
  h += `<div class="chs st stay" id="qchs">${[['', 'Alle Bereiche'], ...QAREAS].map(([k, n]) => `<button class="f${S.qa === k ? ' on' : ''}" data-a="qArea" data-v="${k}">${n}</button>`).join('')}</div>`;
  return h + `<div id="ql">${qListHtml(c)}</div>`;
}
B.fragen = () => `<div class="top st stay"><button class="chip back f" data-a="tab" data-v="0">${ic('chevL')}<span>Heute</span></button><span class="sp"></span></div><div class="h1 st">Fragen</div>` + fragenPart();

/* ================= Blätter ================= */
const SH = { cur: null, o: null, stack: [] };
function openSheet(name, o = {}, push) {
  if (push && SH.cur) SH.stack.push([SH.cur, SH.o]); else if (!push) SH.stack = [];
  SH.cur = name; SH.o = INIT[name] ? INIT[name](o) : Object.assign({}, o);
  drawSheet(true); const w = $('#sw'); if (!w.classList.contains('open')) { void w.offsetWidth; w.classList.add('open'); }
}
function drawSheet(anim) {
  const sh = $('#sh'), y = sh.scrollTop; sh.innerHTML = SHT[SH.cur](SH.o);
  let i = 0; if (anim) $$('.st', sh).forEach(el => { el.classList.add('in'); el.style.setProperty('--i', Math.min(i++, 10)); });
  lenses(sh); if (!anim) sh.scrollTop = y; else sh.scrollTop = 0;
  if ($('[data-qr]', sh)) fillQr(sh);
}
function closeSheet() {
  if (SH.stack.length) { const [n, o] = SH.stack.pop(); SH.cur = n; SH.o = o; drawSheet(true); return; }
  SH.cur = null; $('#sw').classList.remove('open'); try { document.activeElement && document.activeElement.blur(); } catch (e) {}
}
const shutAll = () => { SH.stack = []; closeSheet(); };
const INIT = {}, SHT = {};
const confirmBox = (t, s, a, label) => `<div class="confirm st"><b>${t}</b><p>${s}</p><div class="btn2"><button class="btn gho f" data-a="unask">Abbrechen</button><button class="btn dng f" data-a="${a}">${label}</button></div></div>`;

/* Lehrgänge wechseln · Admin */
SHT.kurse = () => {
  const G = [['laufend', 'Laufend'], ['geplant', 'Geplant'], ['beendet', 'Beendet']];
  let h = shh('Lehrgänge', 'Die Rolle gilt je Lehrgang.');
  G.forEach(([k, l]) => { const ks = staffCourses().filter(c => c.state === k); if (ks.length) h += fld(l, `<div class="glass list">${ks.map(c => `<button class="opt f" data-a="kurs" data-id="${c.course_id}"><span class="li ${c.course_id === S.cur ? 'acc' : ''}">${ic('cap')}</span><div class="tx"><b>${esc(c.name)}</b><span>${ROLE[c.role]} · ${dm(c.starts_on)} bis ${dmy(c.ends_on)}</span></div>${c.course_id === S.cur ? `<span class="gt" style="color:var(--acc)">${ic('check')}</span>` : ''}</button>`).join('')}</div>`); });
  if (S.admin) {
    const al = S.adminList || [];
    h += fld('Alle Lehrgänge · Admin', al.length ? `<div class="glass list">${al.map(c => `<div class="opt"><button class="f" data-a="kurs" data-id="${c.course_id}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0"><span class="li ${c.course_id === S.cur ? 'acc' : ''}">${ic('cap')}</span><span class="tx"><b>${esc(c.name)}</b><span>${c.state} · ${c.leads} Leitung · ${c.staff} Lehrer · ${c.learners} Lernende${c.waiting ? ` · ${c.waiting} ${c.waiting === 1 ? 'wartet' : 'warten'}` : ''}</span></span></button><button class="link f" data-a="sheet" data-s="lead" data-id="${c.course_id}" data-push="1">Leitung wählen</button></div>`).join('')}</div>` : '<p class="hint">Noch kein Lehrgang.</p>');
  }
  if (canCreate()) h += btn('Lehrgang anlegen', 'sheet', 'gho', 'data-s="neu" data-push="1"', 'plus');
  return h;
};
/* Lehrgang anlegen: Admin wählt die erste Leitung (admin_create_course), Lehrkräfte werden selbst Leitung (course_create_own).
   o.tpl = Vorlage (aus Team › „Als Vorlage für neuen Lehrgang“): Stoffplan, Termine, Freigaben und Unterlagen verschoben, ohne Personen */
INIT.neu = o => { const t = o.k === 'vorl' && course(); return { name: '', a: TODAY(), b: addD(TODAY(), 182), lead: null, own: !S.admin, tpl: t ? { id: t.course_id, name: t.name } : null }; };
SHT.neu = o => shh(o.tpl ? 'Neuer Lehrgang aus Vorlage' : 'Lehrgang anlegen', o.own ? 'Du wirst die erste Leitung und lädst danach Lehrer ein.' : 'Die erste Leitung lädt danach selbst Lehrer ein.')
  + (o.tpl ? infoBox(`Vorlage: <b>${esc(o.tpl.name)}</b>. Stoffplan, Termine, Freigaben und Unterlagen kommen mit, um den neuen Beginn verschoben. Personen kommen nicht mit.`, 'copy') : '')
  + fld('Name', `<input class="inp" id="nName" maxlength="80" placeholder="z. B. FDL 2027 Nord" value="${esc(o.name)}">`)
  + `<div class="btn2">${fld('Beginn', `<input class="inp" type="date" id="nA" value="${o.a}">`)}${fld('Ende', `<input class="inp" type="date" id="nB" value="${o.b}">`)}</div>`
  + (o.own ? '' : fld('Erste Leitung', `<button class="opt glass f" data-a="pickLead">${o.lead ? av({ name: o.lead.name, user_id: o.lead.id }) : `<span class="li">${ic('person')}</span>`}<div class="tx"><b>${o.lead ? esc(o.lead.name) : 'Person wählen'}</b><span>${o.lead ? 'wird Leitung' : 'aus allen freigeschalteten Konten'}</span></div><span class="gt">${ic('chevR')}</span></button>`))
  + btn('Anlegen', 'create', 'pri', o.own || o.lead ? '' : 'disabled style="opacity:.45"', 'check');
INIT.lead = o => ({ id: o.id });
SHT.lead = o => { const c = (S.adminList || []).find(x => x.course_id === o.id) || {}, full = (c.leads | 0) >= 2;
  return shh('Leitung wählen', esc(c.name || '') + ` · ${c.leads | 0} von 2 Leitungen`) + (full ? `<p class="hint">Der Lehrgang hat schon 2 Leitungen. Erst gibt eine im Lehrerzimmer unter Team ab, dann geht eine neue.</p>` + btn('Person wählen', 'noop', 'pri', 'disabled style="opacity:.45"', 'person')
    : `<p class="hint">Höchstens 2 Leitungen je Lehrgang. Die Person muss freigeschaltet sein.</p>` + btn('Person wählen', 'pickLead2', 'pri', '', 'person')); };
INIT.wer = o => ({ q: '', then: o.then });
SHT.wer = o => {
  if (!S.users) { loadUsers(); return shh('Person wählen') + `<div class="load" style="min-height:120px"><i></i>Lädt …</div>`; }
  const q = o.q.trim().toLowerCase(), L = S.users.filter(u => !q || u.name.toLowerCase().includes(q)).slice(0, 60);
  return shh('Person wählen', 'Freigeschaltete Konten') + `<input class="inp st" id="werQ" placeholder="Name suchen" value="${esc(o.q)}" style="margin-top:12px">`
    + `<div class="glass list st" style="margin-top:12px">${L.map(u => `<button class="opt f" data-a="werPick" data-id="${u.id}">${av({ name: u.name, user_id: u.id })}<div class="tx"><b>${esc(u.name)}</b><span>${u.is_admin ? 'Admin' : u.role === 'teacher' ? 'Lehrer im Chat' : 'Konto'}</span></div></button>`).join('') || '<p class="hint" style="padding:8px 12px">Niemand gefunden.</p>'}</div>`;
};
async function loadUsers() { try { const r = await rpc('admin_users'); S.users = (r || []).filter(u => !u.banned_until || new Date(u.banned_until) < new Date()).map(u => ({ id: u.id, name: [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Ohne Namen', is_admin: u.is_admin, role: u.role })).sort((a, b) => a.name.localeCompare(b.name, 'de')); } catch (e) { S.users = []; say(errText(e)); } if (SH.cur === 'wer') drawSheet(false); }

/* Freigabe eines Bereichs */
INIT.area = o => { const x = S.areas.find(a => a.area === o.id) || { mode: 'offen' }; return { id: o.id, mode: ['offen', 'datum', 'termin', 'zu'].indexOf(x.mode), d: x.open_on || addD(TODAY(), 7), ev: x.event_id || null, ask: false }; };
SHT.area = o => {
  const a = AREAS.find(x => x.k === o.id) || { n: o.id }, cand = S.events.filter(e => !e.cancelled_at && e.on_date >= TODAY());
  let h = shh(esc(a.n), esc(areaSub(o.id))) + fld('Für die Lernenden', seg('am', ['Offen', 'Ab Datum', 'Nach Termin', 'Zu'], o.mode, 'sm'));
  if (o.mode === 1) h += fld('Offen ab', `<input class="inp" type="date" id="aD" value="${o.d}" min="${TODAY()}">`);
  if (o.mode === 2) h += fld('Öffnet am Tag nach', cand.length ? `<div class="chips" style="margin-top:0">${cand.slice(0, 10).map(e => `<button class="f${o.ev === e.id ? ' on' : ''}" data-a="aEv" data-id="${e.id}">${esc(e.title)} · ${dm(e.on_date)}</button>`).join('')}</div>` : '<p class="hint">Keine kommenden Termine im Lehrgang.</p>');
  if (o.mode === 3) h += infoBox('Zu bleibt zu, bis du den Bereich wieder öffnest.', 'lock');
  h += o.ask ? confirmBox('Offenen Bereich schließen?', 'Lernende kommen dann nicht mehr hinein, bis er wieder öffnet. Eigene Karten und Lernstand bleiben.', 'areaSave2', 'Schließen') : btn('Speichern', 'areaSave', 'pri', '', 'check');
  return h;
};
/* Mehrere auf einmal */
INIT.bulk = () => ({ d: addD(TODAY(), 14), g: { karten: true, ueben: false, wissen: false }, mode: 0, ask: false });
SHT.bulk = o => {
  const hit = AREAS.filter(a => o.g[a.g]), open = hit.filter(a => areaState(a.k).st === 'offen');
  return shh('Mehrere auf einmal', 'Bereiche bis zu einem Datum zu, danach offen.') + fld('Wie', seg('bm', ['Ab Datum offen', 'Ganz zu', 'Alle offen'], o.mode, 'sm'))
    + (o.mode === 0 ? fld('Offen ab', `<input class="inp" type="date" id="bD" value="${o.d}" min="${TODAY()}">`) : '')
    + fld('Gilt für', `<div class="chips" style="margin-top:0">${GRP.map(([g, l]) => `<button class="f${o.g[g] ? ' on' : ''}" data-a="bg" data-v="${g}">${l}</button>`).join('')}</div>`)
    + (hit.length ? `<div class="glass st" style="margin-top:14px;padding:12px 14px"><b style="display:block;font-size:14px">${hit.length} Bereiche</b><div class="pills">${hit.map(x => `<span class="pill">${ic(areaState(x.k).st === 'offen' ? 'unlock' : 'clock')}${esc(x.n)}</span>`).join('')}</div></div>` : '')
    + (o.ask ? confirmBox(`${open.length} ${open.length === 1 ? 'Bereich ist' : 'Bereiche sind'} gerade offen`, 'Sie schließen für die Lernenden, bis sie laut Plan wieder öffnen.', 'bulkSave2', 'Übernehmen') : btn('Übernehmen', 'bulkSave', 'pri', hit.length ? '' : 'disabled style="opacity:.45"', 'check'));
};
/* Thema im Zeitplan */
INIT.topic = o => { const x = S.topics.find(t => String(t.id) === String(o.id)); return x ? { id: x.id, t: x.title, d: x.on_date || '', a: x.area || '' } : { id: null, t: '', d: TODAY(), a: '' }; };
SHT.topic = o => shh(o.id ? 'Thema ändern' : 'Thema eintragen') + fld('Thema', `<input class="inp" id="tT" maxlength="200" value="${esc(o.t)}" placeholder="z. B. Modul 4: Zugmeldungen">`)
  + fld('Datum', `<input class="inp" type="date" id="tD" value="${o.d}">`)
  + fld('Gehört zu', `<div class="chips" style="margin-top:0"><button class="f${!o.a ? ' on' : ''}" data-a="tA" data-v="">ohne Bereich</button>${AREAS.map(a => `<button class="f${o.a === a.k ? ' on' : ''}" data-a="tA" data-v="${a.k}">${esc(a.n)}</button>`).join('')}</div>`)
  + btn('Speichern', 'topicSave', 'pri', '', 'check') + (o.id ? btn('Thema löschen', 'topicDel', 'dng', '', 'xmark') : '')
  + infoBox('Themen ordnen den Zeitplan. Freigeben geht über den Bereich, nicht über das Thema.', 'layers');

/* Einladen */
INIT.invite = o => ({ k: o.k === 'lehrer' && isLead() ? 1 : 0, uses: 30, until: addD(TODAY(), 30), code: null });
SHT.invite = o => {
  const lead = isLead(), labels = lead ? ['Lernende', 'Lehrer', 'Vertretung'] : ['Lernende'];
  let h = shh('Einladen', 'Codes gelten 48 Stunden und lassen sich zurückziehen.') + (lead ? fld('Für', seg('ik', labels, o.k, 'sm')) : '');
  if (o.code) {
    h += `<div class="glass st" style="margin-top:14px;padding:6px 16px 16px;text-align:center"><div class="code flip">${esc(o.code)}</div>${qrBox(o.code)}<p class="hint" style="text-align:center">${o.k === 0 ? `für bis zu ${o.uses} Lernende · Beitritt mit Bestätigung` : o.k === 1 ? 'für einen Lehrer · sofort im Team' : 'für eine Vertretung bis ' + dmy(o.until)}</p>
      <div class="btn2"><button class="btn gho f" data-a="copyCode">${ic('copy')}Kopieren</button><button class="btn gho f" data-a="shareCode">${ic('share')}Teilen</button></div></div>`;
    h += btn('Neuer Code', 'mkCode', 'gho', '', 'refresh');
  } else {
    if (o.k === 0) h += fld('Wie viele dürfen ihn benutzen', `<div class="chips" style="margin-top:0">${[1, 10, 30, 60].map(n => `<button class="f${o.uses === n ? ' on' : ''}" data-a="iUses" data-v="${n}">${n}</button>`).join('')}</div>`);
    if (o.k === 2) h += fld('Vertretung bis', `<input class="inp" type="date" id="iU" value="${o.until}" min="${addD(TODAY(), 1)}">`);
    h += btn('Code erstellen', 'mkCode', 'pri', '', 'qr');
  }
  h += `<div class="flow st">${o.k === 0 ? `<div><span class="li acc">${ic('qr')}</span>Code weitergeben</div><span class="ar">${ic('chevR')}</span><div><span class="li acc">${ic('person')}</span>Lernende scannen oder tippen ihn</div><span class="ar">${ic('chevR')}</span><div><span class="li grn">${ic('check')}</span>Ein Lehrer bestätigt</div>`
    : `<div><span class="li acc">${ic('qr')}</span>Code an eine Person</div><span class="ar">${ic('chevR')}</span><div><span class="li acc">${ic('cap')}</span>Sie scannt oder tippt ihn unter Start › Lehrgang</div><span class="ar">${ic('chevR')}</span><div><span class="li grn">${ic('check')}</span>Sofort im Team</div>`}</div>`;
  return h;
};
/* Termin */
INIT.termin = o => { const e = S.events.find(x => x.id === o.id); return e ? { id: e.id, all: e.for_all ? 1 : 0, kind: ['lek', 'unterricht', 'pruefung', 'sonstiges'].indexOf(e.kind), t: e.title, d: e.on_date, time: hm(e.at_time), end: hm(e.ends_at), end0: hm(e.ends_at), place: e.place || '', opens: S.areas.filter(a => a.mode === 'termin' && a.event_id === e.id).map(a => a.area), ask: false }
  : { id: null, all: 1, kind: 1, t: '', d: addD(TODAY(), 1), time: '08:00', end: '', end0: '', place: '', opens: [], ask: false }; };
SHT.termin = o => {
  const e = S.events.find(x => x.id === o.id);
  let h = shh(o.id ? 'Termin ändern' : 'Termin anlegen', e && e.cancelled_at ? 'abgesagt' : '');
  if (!o.id) h += fld('Für', seg('tf', ['Nur für mich', 'Ganzer Lehrgang'], o.all, 'sm'));
  h += fld('Art', seg('tk', ['LEK', 'Unterricht', 'Prüfung', 'Sonstiges'], o.kind, 'sm'));
  h += fld('Titel', `<input class="inp" id="eT" maxlength="80" value="${esc(o.t)}" placeholder="z. B. LEK 4 · Modul 4">`);
  h += `<div class="btn2">${fld('Datum', `<input class="inp" type="date" id="eD" value="${o.d}">`)}${fld('Uhrzeit', `<input class="inp" type="time" id="eH" value="${esc(o.time)}">`)}</div>`;
  h += `<div class="chips st">${['08:00', '09:45', '13:00'].map(z => `<button class="f${o.time === z ? ' on' : ''}" data-a="eTime" data-v="${z}">${z}</button>`).join('')}<button class="f${!o.time ? ' on' : ''}" data-a="eTime" data-v="">ganztägig</button></div>`;
  /* Ende (Server Teil 22, ends_at): leer = Standarddauer im Wochenplan; „Nur für mich“ geht in den eigenen Kalender */
  if (o.time && (S.endOk || (!o.id && !o.all))) h += `<div class="btn2">${fld('Bis', `<input class="inp" type="time" id="eE" value="${esc(o.end)}">`)}<p class="hint" style="flex:1;align-self:flex-end;margin:0 4px 13px">leer = ${DUR[['lek', 'unterricht', 'pruefung', 'sonstiges'][o.kind]] || 60} Minuten</p></div>`;
  h += fld('Ort', `<input class="inp" id="eP" maxlength="80" value="${esc(o.place)}" placeholder="z. B. Raum 2">`);
  if (o.all) { const cand = AREAS.filter(a => areaState(a.k).st !== 'offen' || o.opens.includes(a.k));
    if (cand.length) h += fld('Danach öffnen', `<div class="chips" style="margin-top:0">${cand.map(a => `<button class="f${o.opens.includes(a.k) ? ' on' : ''}" data-a="eOpen" data-v="${a.k}">${esc(a.n)}</button>`).join('')}</div>`);
    if (o.opens.length) h += infoBox(`${esc(o.opens.map(areaName).join(', '))} ${o.opens.length === 1 ? 'öffnet' : 'öffnen'} am Tag nach dem Termin und ${o.opens.length === 1 ? 'wandert' : 'wandern'} mit, wenn er sich verschiebt.`, 'layers'); }
  else h += infoBox('Steht nur in deinem eigenen Kalender, auf allen Geräten, mit denen du angemeldet bist. Lernende und andere Lehrer sehen ihn nicht.', 'person');
  h += btn(o.id ? 'Speichern' : o.all ? 'Für alle eintragen' : 'In meinen Kalender', 'evSave', 'pri', '', 'check');
  if (e) h += o.ask === 'del' ? confirmBox('Termin löschen?', e.for_all ? 'Er verschwindet bei allen aus dem Kalender, auch dort, wo ihn jemand geändert hat. Absagen lässt ihn dagegen als „abgesagt“ stehen.' : 'Er verschwindet aus dem Lehrgang.', 'evDel2', 'Löschen')
    : o.ask ? confirmBox('Termin absagen?', 'Er bleibt bei allen im Kalender und ist als „abgesagt“ markiert.', 'evCancel2', 'Absagen')
    : (e.cancelled_at ? btn('Absage zurücknehmen', 'evUncancel', 'gho', '', 'undo') : btn('Termin absagen', 'evCancel', 'dng', '', 'xmark')) + btn('Termin löschen', 'evDel', 'gho', '', 'trash');
  return h;
};
/* Wochenplan: Eintrag antippen */
const shhI = (t, s, li, icn, strike) => `<div class="shh"><span class="li ${li}">${ic(icn)}</span><div class="tx"><h2${strike ? ' style="text-decoration:line-through"' : ''}>${t}</h2>${s ? `<p>${s}</p>` : ''}</div><button class="xb f" data-a="shut" aria-label="Schließen">${ic('xmark')}</button></div>`;
const kvBox = kv => kv.length ? `<div class="kv st">${kv.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div>` : '';
SHT.wev = o => {
  const i = WKL.find(x => x.id === o.id); if (!i) return shh('Termin') + infoBox('Diesen Eintrag gibt es nicht mehr.');
  const [kn, li, icn] = WKK[i.k] || WKK.sonstiges, lz = MODE === 'lz', kv = []; let body = '';
  const wh = `${WDL[dOf(i.date).getDay()]}, ${dm(i.date)}${i.task ? ` · bis ${i.t}` : i.t ? ` · ${i.t}${i.end ? '–' + i.end : ''}` : ' · ganztägig'}`;
  if (i.task) { const a = i.ref, runde = a.kind === 'runde';
    kv.push(['Art', runde ? 'Kartenrunde' : 'Abgabe'], ['Frist', `${wdm(i.date)}, ${i.t}`]);
    if (lz) { kv.push([runde ? 'Erledigt' : 'Abgaben', `${doneOf(a).length} von ${learners().length}`]); body = btn(runde ? 'Stand ansehen' : 'Abgaben ansehen', 'wTask', 'gho', `data-id="${a.id}"`, 'task'); }
    else { const s = mySub(i.x, a); kv.push(['Stand', s ? (runde ? 'Erledigt' : 'Abgegeben') : runde ? 'Noch offen' : 'Noch nicht abgegeben']);
      body = btn(s ? 'Aufgabe ansehen' : runde ? 'Aufgabe öffnen' : 'Abgeben', 'wSub', s ? 'gho' : 'pri', `data-id="${a.id}" data-k="${i.course}"`, runde ? 'layers' : 'upload'); }
  } else if (i.k === 'eigen') {
    if (i.place) kv.push(['Ort', i.place]);
    body = infoBox('Aus deinem Kalender. Nur du siehst diesen Termin, im Lehrgang erscheint er nicht.', 'person');
  } else { const e = i.ref;
    if (i.t) kv.push(['Zeit', i.end ? `${i.t} bis ${i.end}` : `ab ${i.t}`]);
    if (i.place) kv.push(['Ort', i.place]);
    if (!lz && learnCourses().length > 1) kv.push(['Lehrgang', (S.mine.find(c => c.course_id === i.course) || {}).name || '']);
    if (lz) { const r = S.reach[e.id]; if (e.for_all && r) kv.push(['Im Kalender', `bei ${r.in_calendar} von ${r.total}`]);
      if (!e.for_all) body += infoBox('Nur für Lehrkräfte. Lernende sehen diesen Termin nicht.', 'people');
      if (!ended()) body += btn('Termin ändern', 'wEdit', 'gho', `data-id="${e.id}"`, 'pencil'); }
    else { const k = S.copies.find(c => c.event_id === e.id && c.state !== 'ausgeblendet');
      body += infoBox(k ? 'Steht als deine Kopie im Kalender. Ändert die Lehrkraft Zeit oder Ort, zieht die Kopie mit, solange du sie nicht selbst geändert hast.' : 'Termin des Lehrgangs.', 'cal');
      if (k) body += btn('Meine Kopie öffnen', 'wCopy', 'gho', `data-id="${k.id}"`, 'cal'); }
  }
  return shhI(esc(i.title), `${i.cx ? 'abgesagt · ' : ''}${kn} · ${wh}`, li, icn, i.cx) + kvBox(kv) + body;
};
/* Fragen: eine Frage (Lehrkräfte antworten, heften an, ändern den Bereich, führen zusammen) */
INIT.frage = o => ({ id: o.id, c: o.c || qCur(), edit: false, draft: null, ask: false, busy: false });
const qOf = (o = SH.o) => qList(o.c).find(x => String(x.id) === String(o.id));
SHT.frage = o => {
  const q = qOf(o); if (!q) return shh('Frage') + infoBox('Diese Frage gibt es nicht mehr.');
  const lz = MODE === 'lz', a = q.answer, done = qDone();
  let h = `<div class="shh"><div class="tx"><div class="qh"><span class="tag t-zu">${qaName(q.area)}</span>${a ? '<span class="tag t-open">beantwortet</span>' : '<span class="tag t-date">offen</span>'}${q.pinned ? '<span class="tag t-acc">angeheftet</span>' : ''}</div><p class="qbig">${esc(q.body)}</p><p>${esc(qWho(q))} · ${rel(dLoc(q.created_at))}</p></div><button class="xb f" data-a="shut" aria-label="Schließen">${ic('xmark')}</button></div>`;
  h += `<div class="st" style="margin-top:10px">${qMe2(q)}</div>`;
  if (q.merged && q.merged.length) h += `<div class="mgd st"><b>Zusammengeführt mit dieser Frage</b>${q.merged.map(m => `<div>${ic('merge')}<span>${esc(m.body)}${lz ? ` · ${esc(m.author || 'Anonym')}` : ''}</span></div>`).join('')}</div>`;
  if (a && !o.edit) { h += `<div class="ans st"><div class="ah">${av({ name: a.by, user_id: a.by }, 'sm')}<div><b>${esc(a.by)}</b><span>Antwort · ${rel(dLoc(a.at))}${a.edited_at ? ` · geändert ${rel(dLoc(a.edited_at))}` : ''}</span></div></div><p>${esc(a.body)}</p></div>`;
    if (lz && !done) h += btn('Antwort ändern', 'qEdit', 'gho', '', 'pencil'); }
  else if (!lz && !a) h += `<div class="wait st">${ic('clock')}<span>${done ? 'Ohne Antwort geblieben.' : q.mine || q.me_too ? 'Noch keine Antwort. Sobald eine Lehrkraft antwortet, kommt eine Mitteilung.' : 'Noch keine Antwort. Mit „Habe ich auch“ kommt eine Mitteilung, sobald geantwortet ist.'}</span></div>`;
  if (lz && !done && (!a || o.edit)) { const v = o.draft != null ? o.draft : a ? a.body : '';
    h += fld(a ? 'Antwort ändern' : 'Antwort', `<textarea class="area" id="aT" maxlength="2000" placeholder="Antwort für alle im Lehrgang">${esc(v)}</textarea>`)
      + (a ? `<div class="glass list st" style="margin-top:12px"><button class="opt f${o.notify ? ' on' : ''}" id="aN" data-a="qNotify"><span class="li">${ic('bell')}</span><div class="tx"><b>Alle benachrichtigen</b><span>Für Korrekturen aus; bei einer inhaltlich neuen Antwort an</span></div><span class="tg"></span></button></div>` : '')
      + `<div class="btn2">${o.edit ? `<button class="btn gho f st" data-a="qEditX">Abbrechen</button>` : ''}<button class="btn pri f st" id="aB" data-a="qAnswer"${v.trim() && !o.busy ? '' : ' disabled'}>${ic('send')}${a ? 'Speichern' : 'Antwort veröffentlichen'}</button></div>`
      + infoBox(a ? 'Alle im Lehrgang sehen die Änderung, die Antwort zeigt „geändert“ mit Datum. Eine Mitteilung geht nur mit „Alle benachrichtigen“ hinaus.' : 'Alle im Lehrgang sehen die Antwort. Wer gefragt oder „Habe ich auch“ gewählt hat, bekommt eine Mitteilung, sobald „Rückgängig“ abgelaufen ist.'); }
  if (lz && !done) h += `<div class="glass list st" style="margin-top:14px"><button class="opt f${q.pinned ? ' on' : ''}" data-a="qPin"><span class="li acc">${ic('pin')}</span><div class="tx"><b>Oben anheften</b><span>Steht für alle ganz oben in der Sammlung</span></div><span class="tg"></span></button>`
    + `<button class="opt f" data-a="qMerge"><span class="li blu">${ic('merge')}</span><div class="tx"><b>Als Doppelfrage zusammenführen</b><span>In eine andere Frage aufnehmen, Zähler werden addiert</span></div><span class="gt">${ic('chevR')}</span></button></div>`
    + fld('Bereich', `<div class="chips" style="margin-top:0">${QAREAS.map(([k, n]) => `<button class="f${q.area === k ? ' on' : ''}" data-a="qSetArea" data-v="${k}">${n}</button>`).join('')}</div>`);
  if (!lz && q.mine && !a && !(q.merged || []).length && !done) h += o.ask ? confirmBox('Frage zurückziehen?', 'Sie verschwindet aus der Sammlung, auch bei allen mit „Habe ich auch“.', 'qDel2', 'Zurückziehen') : btn('Frage zurückziehen', 'qDel', 'gho', '', 'trash');
  return h;
};
/* Fragen: neue Frage (ähnliche Fragen erscheinen beim Tippen; „Habe ich auch“ statt Doppelfrage) */
INIT.qask = () => ({ c: qCur(), text: '', area: S.qa || null, anon: false, sim: [], busy: false });
function qSimBox(o) {
  const L = o.sim.map(id => qList(o.c).find(q => String(q.id) === String(id))).filter(q => q && !q.mine).slice(0, 3);
  return L.length ? `<div class="sim"><div class="simh">Gibt es schon</div>${L.map(q => `<div class="sr"><div class="tx">${esc(q.body)}<span>${q.answer ? 'beantwortet' : 'offen'} · ${q.votes} ${q.votes === 1 ? 'hat' : 'haben'} die Frage</span></div><button class="me2 f${q.me_too ? ' on' : ''}" data-a="qSimMe" data-id="${q.id}">${ic(q.me_too ? 'check' : 'metoo')}${q.me_too ? 'Dabei' : 'Habe ich auch'}</button></div>`).join('')}</div>` : '';
}
SHT.qask = o => shhI('Frage stellen', 'Eine Lehrkraft antwortet. Frage und Antwort sehen alle im Lehrgang.', 'acc', 'bubble')
  + fld('Deine Frage', `<textarea class="area" id="qT" maxlength="400" placeholder="Zum Beispiel: Wann gebe ich die Rückmeldung?">${esc(o.text)}</textarea><div class="cnt2" id="qC">${o.text.length} / 400</div>`)
  + `<div id="qSim">${qSimBox(o)}</div>`
  + fld('Bereich', `<div class="chips" style="margin-top:0">${QAREAS.map(([k, n]) => `<button class="f${o.area === k ? ' on' : ''}" data-a="qAskArea" data-v="${k}">${n}</button>`).join('')}</div>`)
  + `<div class="glass list st" style="margin-top:14px"><button class="opt f${o.anon ? ' on' : ''}" data-a="qAnon"><span class="li">${ic('anon')}</span><div class="tx"><b>Anonym fragen</b><span>Dein Name steht bei niemandem, auch nicht bei den Lehrkräften</span></div><span class="tg"></span></button></div>`
  + `<button class="btn pri f st" id="qB" data-a="qSend"${o.text.trim().length >= 10 && !o.busy ? '' : ' disabled'}>${ic('send')}Frage senden</button>`;
let simT = 0;
function qTyped(t) {
  const o = SH.o; o.text = t.value; const c = $('#qC'); if (c) c.textContent = `${t.value.length} / 400`;
  const b = $('#qB'); if (b) b.disabled = t.value.trim().length < 10;
  clearTimeout(simT); simT = setTimeout(async () => {
    const v = o.text.trim(); let ids = [];
    const local = () => qList(o.c).map(q => ({ id: q.id, s: qSim(v, qText(q)), n: q.votes })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || b.n - a.n).map(x => x.id);
    if (v.length >= 8) { if (DEMO) ids = local(); else { try { ids = (await rpc('course_question_similar', { c: o.c, p_text: v }) || []).map(r => r.id); } catch (e) { ids = local(); } } }
    if (SH.cur !== 'qask' || SH.o !== o) return; o.sim = ids; const box = $('#qSim'); if (box) box.innerHTML = qSimBox(o);
  }, DEMO ? 150 : 350);
}
/* Fragen: Doppelfrage in eine andere aufnehmen (ähnlichste zuerst) */
INIT.qmerge = o => ({ id: o.id, c: o.c, sel: null });
SHT.qmerge = o => {
  const L0 = qList(o.c), src = qOf(o); if (!src) return shh('Zusammenführen') + infoBox('Diese Frage gibt es nicht mehr.');
  const L = L0.filter(q => q.id !== src.id).map(q => ({ q, s: qSim(src.body, qText(q)) })).sort((a, b) => b.s - a.s || b.q.votes - a.q.votes).slice(0, 8);
  if (o.sel == null && L[0] && L[0].s > 0) o.sel = L[0].q.id;
  return shhI('Zusammenführen', `„${esc(src.body)}“ wird Teil der gewählten Frage.`, 'blu', 'merge')
    + (L.length ? sec('Ähnlichste zuerst') + `<div class="glass list mlist st">${L.map(({ q, s }) => `<button class="opt f${String(q.id) === String(o.sel) ? ' on' : ''}" data-a="qmSel" data-id="${q.id}"><span class="sel">${ic('check')}</span><div class="tx"><b>${esc(q.body)}</b><span>${qaName(q.area)} · ${q.answer ? 'beantwortet' : 'offen'} · ${q.votes} ${q.votes === 1 ? 'hat' : 'haben'} die Frage${s > 1 ? ' · sehr ähnlich' : ''}</span></div></button>`).join('')}</div>`
      : empty('bubble', 'Keine andere Frage', 'Zusammenführen geht, sobald es mindestens zwei Fragen gibt.'))
    + infoBox('„Habe ich auch“ wird übernommen, die Person, die gefragt hat, zählt mit. Alle bekommen die Antwort der gewählten Frage. Der Text bleibt unter „Zusammengeführt“ lesbar.')
    + `<button class="btn pri f st" data-a="qmDo"${o.sel != null ? '' : ' disabled'}>${ic('merge')}Zusammenführen</button>`;
};
/* Person */
INIT.person = o => ({ u: o.u, ask: '' });
SHT.person = o => {
  const p = S.people.find(x => x.user_id === o.u); if (!p) return shh('Person');
  const self = p.user_id === me(), lead = isLead(), Ls = S.people.filter(x => x.role === 'leitung');
  let h = `<div class="shh"><div class="tx" style="display:flex;gap:12px;align-items:center">${av(p)}<div><h2>${esc(p.name)}${self ? ' (du)' : ''}</h2><p>${ROLE[p.role]}${p.valid_until ? ' bis ' + dmy(String(p.valid_until).slice(0, 10)) : ''}${p.status === 'wartet' ? ' · wartet' : ''}</p></div></div><button class="xb f" data-a="shut">${ic('xmark')}</button></div>`;
  const acts = [];
  if (!self && p.status === 'aktiv' && !ended()) acts.push(['Nachricht', 'dm', 'bubble', 'acc']);
  if (p.role === 'lernend' && p.status === 'aktiv') acts.push(['Aus dem Lehrgang nehmen', 'askRm', 'signout', 'red']);
  if (!self && lead && (p.role === 'lehrer' || p.role === 'vertretung')) { if (Ls.length < 2) acts.push(['Zur Leitung machen', 'mkLead', 'shieldChk', 'acc']); acts.push(['Aus dem Lehrgang nehmen', 'askRm', 'signout', 'red']); }
  if (!self && S.admin && p.role === 'leitung') acts.push(['Leitung abberufen (Admin)', 'askUnlead', 'signout', 'red']);
  if (acts.length) h += `<div class="glass list st" style="margin-top:12px">${acts.map(([t, a, i, c]) => `<button class="opt f" data-a="${a}" data-u="${p.user_id}"><span class="li ${c}">${ic(i)}</span><div class="tx"><b>${t}</b></div></button>`).join('')}</div>`;
  else h += `<p class="hint">${self ? 'Das bist du.' : 'Hier gibt es für dich nichts zu ändern.'}</p>`;
  if (o.ask === 'rm') h += confirmBox(`${esc(p.name)} herausnehmen?`, p.role === 'lernend' ? 'Der Lehrgang sperrt dann nichts mehr für diese Person. Ihre Kalender-Kopien bleiben bei ihr.' : 'Der Zugang zum Lehrerzimmer endet sofort.', 'rm', 'Herausnehmen');
  if (o.ask === 'unlead') h += confirmBox('Leitung abberufen?', Ls.length < 2 ? 'Sie ist die einzige Leitung – wähle danach sofort eine neue.' : 'Die Person bleibt als Lehrer im Lehrgang.', 'unlead', 'Abberufen');
  return h;
};
/* Laufzeit (Leitung) */
INIT.laufzeit = () => ({ b: (course() || {}).ends_on });
SHT.laufzeit = o => shh('Laufzeit', `${dmy(course().starts_on)} bis ${dmy(course().ends_on)}`) + fld('Neues Ende', `<input class="inp" type="date" id="lB" value="${o.b}" min="${TODAY()}">`)
  + btn('Verlängern', 'extend', 'pri', '', 'check') + infoBox('Am Enddatum schaltet der Server den Lehrgang ab. Danach sind Karten, Üben und Wissen für die Lernenden wieder ganz offen.', 'hourglass');
/* Verlassen / Leitung abgeben */
INIT.leave = () => ({ succ: null });
SHT.leave = o => {
  const lead = myRole() === 'leitung', Ls = S.people.filter(x => x.role === 'leitung'), cand = S.people.filter(x => (x.role === 'lehrer' || x.role === 'vertretung'));
  if (!lead) return shh('Lehrgang verlassen') + confirmBox('Wirklich verlassen?', 'Dein Zugang zum Lehrerzimmer endet sofort. Zurück geht es nur mit einem neuen Code.', 'leave', 'Verlassen');
  const need = Ls.length < 2;
  return shh('Leitung abgeben', need ? 'Du bist die einzige Leitung. Wähle eine Nachfolge aus dem Team.' : 'Die zweite Leitung bleibt. Du wirst Lehrer.')
    + (need ? (cand.length ? fld('Nachfolge', `<div class="glass list">${cand.map(p => `<button class="opt f" data-a="succ" data-id="${p.user_id}">${av(p)}<div class="tx"><b>${esc(p.name)}</b><span>${ROLE[p.role]}</span></div>${o.succ === p.user_id ? `<span class="gt" style="color:var(--acc)">${ic('check')}</span>` : ''}</button>`).join('')}</div>`) : '<p class="hint">Es gibt noch keinen Lehrer, der übernehmen kann. Lade zuerst einen Lehrer ein.</p>') : '')
    + (need && !o.succ ? '' : confirmBox('Leitung abgeben?', 'Du bleibst als Lehrer im Lehrgang.', 'stepDown', 'Abgeben'));
};
/* Kalender-Kopie (Lernende) */
INIT.copy = o => { const k = S.copies.find(x => String(x.id) === String(o.id)) || {}; return { id: k.id, t: k.title || '', d: k.on_date || TODAY(), time: hm(k.at_time), place: k.place || '', ask: false }; };
SHT.copy = o => {
  const k = S.copies.find(x => String(x.id) === String(o.id)); if (!k) return shh('Termin') + '<p class="hint">Nicht mehr da.</p>';
  let h = shh(esc(k.title), k.cancelled ? 'vom Lehrgang abgesagt' : k.state === 'geaendert' ? 'deine Fassung' : 'Termin des Lehrgangs · deine Kopie');
  h += fld('Titel', `<input class="inp" id="kT" maxlength="80" value="${esc(o.t)}">`) + `<div class="btn2">${fld('Datum', `<input class="inp" type="date" id="kD" value="${o.d}">`)}${fld('Uhrzeit', `<input class="inp" type="time" id="kH" value="${esc(o.time)}">`)}</div>`
    + fld('Ort', `<input class="inp" id="kP" maxlength="80" value="${esc(o.place)}">`) + btn('Speichern', 'copySave', 'pri', '', 'check');
  if (k.state === 'geaendert' && k.event_id) h += btn('Wieder wie vom Lehrer', 'take', 'gho', `data-id="${k.id}"`, 'undo');
  h += o.ask ? confirmBox('Aus deinem Kalender löschen?', 'Er steht danach unter „Ausgeblendete Lehrgangs-Termine“ und lässt sich wieder anzeigen.', 'copyHide2', 'Löschen') : btn('Aus meinem Kalender löschen', 'copyHide', 'dng', '', 'xmark');
  return h + infoBox('Änderungen gelten nur für deinen Kalender. Kein Lehrer sieht sie.', 'shield');
};

/* ================= Pinnwand: Mitteilung schreiben, ansehen ================= */
INIT.post = o => { const p = o.id && S.posts.find(x => String(x.id) === String(o.id)); return p ? { id: p.id, to: p.to_role === 'lehrer' ? 1 : 0, pin: p.pinned, text: p.body } : { id: null, to: 0, pin: false, text: '' }; };
function grabPost() { if (SH.cur !== 'post') return; const e = $('#pT'); if (e) SH.o.text = e.value; }
SHT.post = o => shh(o.id ? 'Mitteilung ändern' : 'Mitteilung', o.to ? `An ${staff().length} Lehrkräfte` : `An ${learners().length} Lernende und die Lehrkräfte`)
  + fld('An', seg('pt', ['Alle Lernenden', 'Nur Lehrkräfte'], o.to, 'sm'))
  + fld('Text', `<textarea class="area" id="pT" maxlength="2000" placeholder="z. B. Am Freitag beginnt der Unterricht um 09:45.">${esc(o.text)}</textarea>`)
  + `<div class="glass st" style="margin-top:14px;padding:2px"><button class="opt f${o.pin ? ' on' : ''}" data-a="pPin"><div class="tx"><b>Anheften</b><span>steht oben auf der Pinnwand</span></div><span class="tg"></span></button></div>`
  + btn(o.id ? 'Speichern' : 'Senden', 'postSave', 'pri', '', o.id ? 'check' : 'send');
INIT.postd = o => ({ id: o.id });
SHT.postd = o => {
  const p = S.posts.find(x => String(x.id) === String(o.id)); if (!p) return shh('Mitteilung') + '<p class="hint">Nicht mehr da.</p>';
  const c = S.counts[p.id];
  let h = shh('Mitteilung', `${esc(authorName(p))} · ${when(p.created_at)}${p.to_role === 'lehrer' ? ' · nur Lehrkräfte' : ''}`)
    + `<div class="glass st" style="padding:14px;margin-top:12px"><p style="margin:0;font-size:15px;line-height:1.5;white-space:pre-line">${esc(p.body)}</p></div>`;
  if (c) h += fld('Gelesen', `<div class="glass" style="padding:12px 14px"><div class="pk" style="padding:0"><div class="l1"><b style="font-weight:600">${Math.min(c.reads, c.readers)} von ${c.readers}</b><span>nur als Zahl</span></div><div class="bar"><i style="width:${Math.round(Math.min(c.reads, c.readers) / Math.max(1, c.readers) * 100)}%"></i></div></div></div>`);
  if (ended()) return h + infoBox('Der Lehrgang ist beendet. Mitteilungen lassen sich nicht mehr ändern.', 'lock');
  h += `<div class="glass st" style="margin-top:14px;padding:2px"><button class="opt f${p.pinned ? ' on' : ''}" data-a="postPin"><div class="tx"><b>Angeheftet</b><span>steht oben auf der Pinnwand</span></div><span class="tg"></span></button></div>`;
  if (p.author) h += btn('Ändern', 'sheet', 'gho', `data-s="post" data-id="${p.id}" data-push="1"`, 'pencil');
  return h + btn('Mitteilung löschen', 'postDel', 'dng', '', 'trash');
};

/* ================= Aufgaben: stellen, Stand je Person, Rückmeldung ================= */
INIT.aufgabe = o => { const a = o.id && S.tasks.find(x => x.id === o.id);
  return a ? { id: a.id, kind: a.kind === 'runde' ? 0 : 1, t: a.title, body: a.body || '', d: a.due_at ? dLoc(a.due_at) : '', time: a.due_at ? tLoc(a.due_at) : '12:00', area: a.deck || null, rem: a.remind !== false }
    : { id: null, kind: 1, t: '', body: '', d: addD(TODAY(), 7), time: '12:00', area: null, rem: true }; };
function grabTask() { if (SH.cur !== 'aufgabe') return; const o = SH.o, b = $('#aB'); o.t = val('aT'); if (b) o.body = b.value; o.d = val('aD'); o.time = val('aH'); }
SHT.aufgabe = o => {
  let h = shh(o.id ? 'Aufgabe ändern' : 'Aufgabe stellen', `An alle ${learners().length} Lernenden`) + fld('Art', seg('ak', ['Kartenrunde', 'Abgabe'], o.kind, 'sm'));
  if (o.kind === 0) { const ps = AREAS.filter(a => (a.g === 'karten' || a.g === 'ueben') && (areaState(a.k).st === 'offen' || a.k === o.area));
    h += fld('Karten', ps.length ? `<div class="chips" style="margin-top:0">${ps.map(a => `<button class="f${o.area === a.k ? ' on' : ''}" data-a="aArea" data-v="${a.k}">${esc(a.n)}</button>`).join('')}</div>` : '<p class="hint">Gerade ist kein Karten-Bereich offen.</p>');
    if (o.area) h += `<p class="hint">${S.mates === null ? 'Den Bereich mitzugeben ist auf dem Server noch nicht eingerichtet; die Runde wird ohne ihn gestellt.' : `Lernende öffnen mit einem Tipp genau diesen Stapel: ${esc(areaName(o.area))}.`}</p>`; }
  h += fld('Titel', `<input class="inp" id="aT" maxlength="120" value="${esc(o.t)}" placeholder="${o.kind ? 'z. B. Räumungsprüfung: Meldungen aufschreiben' : 'z. B. Kartenrunde Modul 4'}">`);
  h += fld(o.kind ? 'Was abgeben?' : 'Hinweis', `<textarea class="area" id="aB" maxlength="2000" placeholder="${o.kind ? 'z. B. Schreib die Meldungen auf und lade ein Foto davon hoch.' : 'freiwillig'}">${esc(o.body)}</textarea>`);
  h += `<div class="btn2">${fld('Fällig am', `<input class="inp" type="date" id="aD" value="${o.d}" min="${TODAY()}">`)}${fld('Uhrzeit', `<input class="inp" type="time" id="aH" value="${esc(o.time)}">`)}</div>`;
  if (S.mates !== null) h += `<div class="glass st" style="margin-top:14px;padding:2px"><button class="opt f${o.rem ? ' on' : ''}" data-a="aRem"><div class="tx"><b>Am Vortag erinnern</b><span>wer noch offen ist, bekommt 24 Stunden vor der Frist eine Mitteilung</span></div><span class="tg"></span></button></div>`;
  h += infoBox(o.kind ? 'Lernende geben Text, ein Foto oder eine PDF ab. Abgaben stehen mit Namen im Lehrerzimmer; du kannst zu jeder zurückmelden.' : 'Gezählt wird nur „erledigt“. Das Ergebnis bleibt bei den Lernenden.', 'shield');
  return h + btn(o.id ? 'Speichern' : 'Stellen', 'taskSave', 'pri', '', o.id ? 'check' : 'send');
};
INIT.task = o => ({ id: o.id, tab: 0, ask: false });
SHT.task = o => {
  const a = S.tasks.find(x => x.id === o.id); if (!a) return shh('Aufgabe') + '<p class="hint">Nicht mehr da.</p>';
  const L = learners(), n = L.length, dn = doneOf(a), dU = new Set(dn.map(s => s.user_id)), op = L.filter(p => !dU.has(p.user_id)), w = a.kind === 'runde' ? 'erledigt' : 'abgegeben';
  let h = shh(esc(a.title), `${a.kind === 'runde' ? 'Kartenrunde' + (a.deck ? ' · ' + esc(areaName(a.deck)) : '') : 'Abgabe'}${a.due_at ? ' · fällig ' + wdm(dLoc(a.due_at)) + ', ' + tLoc(a.due_at) : ' · ohne Frist'}`);
  if (a.body) h += `<div class="glass st" style="padding:12px 14px;margin-top:12px"><p style="margin:0;font-size:14px;line-height:1.45;white-space:pre-line;color:var(--muted)">${esc(a.body)}</p></div>`;
  h += `<div class="glass big st">${ring(Math.round(dn.length / Math.max(1, n) * 100), 64, n && dn.length >= n ? 'var(--green)' : 'var(--acc)', `${dn.length}<small>/${n}</small>`)}<div class="tx"><b>${dn.length} von ${n} ${w}</b><span>${op.length ? `${op.length} noch offen` : n ? 'Alle sind fertig.' : 'Noch keine Lernenden.'}</span></div></div>`;
  h += `<div class="st" style="margin-top:14px">${seg('ab', [`${w[0].toUpperCase() + w.slice(1)} <i>${dn.length}</i>`, `Offen <i>${op.length}</i>`], o.tab)}</div>`;
  if (o.tab === 0) h += dn.length ? `<div class="names st">${dn.map(s => { const p = S.people.find(x => x.user_id === s.user_id) || { name: '?', user_id: s.user_id };
      return a.kind === 'abgabe' ? `<button class="nm f" data-a="subOpen" data-u="${s.user_id}">${av(p, 'sm')}<span>${esc(p.name)}</span>${s.feedback ? `<span class="fbd" title="Rückmeldung gegeben">${ic('check')}</span>` : ''}</button>` : `<div>${av(p, 'sm')}<span>${esc(p.name)}</span></div>`; }).join('')}</div>`
    : `<p class="hint st" style="text-align:center;margin-top:14px">Noch niemand.</p>`;
  else h += op.length ? `<div class="names st">${op.map(p => `<div>${av(p, 'sm')}<span>${esc(p.name)}</span></div>`).join('')}</div>` : `<p class="hint st" style="text-align:center;margin-top:14px">Niemand ist mehr offen.</p>`;
  if (a.kind === 'abgabe' && dn.length && o.tab === 0) h += `<p class="hint st">Namen antippen: Abgabe ansehen und zurückmelden.</p>`;
  if (a.kind === 'runde') h += infoBox('Bei Kartenrunden zählt nur „erledigt“, nicht das Ergebnis.', 'shield');
  if (ended()) return h;
  if (op.length && !(a.due_at && new Date(a.due_at) < new Date())) {
    const ra = a.reminded_at && Date.now() - new Date(a.reminded_at) < 216e5;   // höchstens alle 6 Stunden (Server prüft das auch)
    h += ra ? `<p class="hint st" style="text-align:center">${ic('bell')} Erinnert um ${tLoc(a.reminded_at)}. Nochmal geht ab ${tLoc(new Date(new Date(a.reminded_at).getTime() + 216e5).toISOString())}.</p>`
      : btn(`An ${op.length} erinnern`, 'remind', 'pri', '', 'bell');
  }
  h += btn('Ändern', 'sheet', 'gho', `data-s="aufgabe" data-id="${a.id}" data-push="1"`, 'pencil');
  const all = S.subs.filter(s => s.task_id === a.id).length;
  return h + (o.ask ? confirmBox('Aufgabe löschen?', all ? `${all} ${all === 1 ? 'Abgabe geht' : 'Abgaben gehen'} dabei verloren. Das lässt sich nicht rückgängig machen.` : 'Sie verschwindet bei allen Lernenden.', 'taskDel2', 'Löschen') : btn('Aufgabe löschen', 'taskDel', 'dng', '', 'trash'));
};
INIT.sub = o => { const s = S.subs.find(x => x.task_id === o.id && x.user_id === o.u) || {}; return { id: o.id, u: o.u, fb: s.feedback || '' }; };
SHT.sub = o => {
  const s = S.subs.find(x => x.task_id === o.id && x.user_id === o.u), a = S.tasks.find(x => x.id === o.id), p = S.people.find(x => x.user_id === o.u) || { name: '?', user_id: o.u };
  if (!s || !a) return shh('Abgabe') + '<p class="hint">Nicht mehr da.</p>';
  let h = `<div class="shh"><div class="tx" style="display:flex;gap:12px;align-items:center">${av(p)}<div><h2>${esc(p.name)}</h2><p>${esc(a.title)} · abgegeben ${when(s.done_at)}${a.due_at && s.done_at > a.due_at ? ' · nach der Frist' : ''}</p></div></div><button class="xb f" data-a="shut" aria-label="Schließen">${ic('xmark')}</button></div>`;
  h += s.body ? `<div class="glass st" style="padding:14px;margin-top:12px"><p style="margin:0;font-size:14.5px;line-height:1.5;white-space:pre-line">${esc(s.body)}</p></div>` : '';
  if (s.file_path) h += `<div class="file st" style="margin-top:12px"><span class="li acc">${ic(/\.pdf$/i.test(s.file_path) ? 'doc' : 'camera')}</span><div class="tx" style="flex:1"><b>${/\.pdf$/i.test(s.file_path) ? 'PDF' : 'Foto'}</b><span>angehängt</span></div><button class="link f" data-a="openF" data-p="${esc(s.file_path)}" data-n="${esc(p.name)}">Öffnen</button></div>`;
  if (!s.body && !s.file_path) h += `<p class="hint st">Ohne Text und ohne Datei abgegeben.</p>`;
  if (!S.fbOk) return h + infoBox('Rückmelden ist auf dem Server noch nicht eingerichtet.', 'info');
  h += fld(`Rückmeldung an ${esc(p.name.split(' ')[0])}`, `<textarea class="area" id="fT" maxlength="2000" placeholder="Was passt, was fehlt noch?">${esc(o.fb)}</textarea>`);
  if (s.feedback_at) h += `<p class="hint">Gesendet ${when(s.feedback_at)}. Sehen ${esc(p.name.split(' ')[0])} und die Lehrkräfte.</p>`;
  return h + btn(s.feedback ? 'Rückmeldung ändern' : 'Rückmeldung senden', 'fbSave', 'pri', '', 'send');
};

/* ================= Unterlagen des Lehrgangs (nie unter Anlagen oder „Meine Unterlagen“) ================= */
const VIS = ['alle', 'datum', 'lehrer'];
function grabVis() { if (SH.cur !== 'doc' && SH.cur !== 'upload') return; const o = SH.o; o.d = val('fD') || o.d; if (SH.cur === 'upload' && $('#uN')) o.name = val('uN'); }
const visFld = o => fld('Sichtbar', seg('fv', ['Für alle', 'Ab Datum', 'Nur Lehrkräfte'], o.vis, 'sm')) + (o.vis === 1 ? fld('Sichtbar ab', `<input class="inp" type="date" id="fD" value="${o.d}" min="${TODAY()}">`) : '');
INIT.doc = o => { const f = S.files.find(x => x.id === o.id) || {}; return { id: f.id, vis: Math.max(0, VIS.indexOf(f.visibility)), d: f.visible_from || addD(TODAY(), 7) }; };
SHT.doc = o => {
  const f = S.files.find(x => x.id === o.id); if (!f) return shh('Unterlage') + '<p class="hint">Nicht mehr da.</p>';
  let h = shh(esc(f.name), `${isPdf(f) ? 'PDF' : 'Bild'} · ${kb(f.size_bytes)} · ${dmy(dLoc(f.created_at))}`) + btn('Öffnen', 'openF', 'gho', `data-p="${esc(f.path)}" data-n="${esc(f.name)}"`, 'eye');
  if (ended()) return h;
  return h + visFld(o) + btn('Übernehmen', 'docSave', 'pri', '', 'check') + btn('Unterlage löschen', 'docDel', 'dng', '', 'trash');
};
INIT.upload = () => ({ file: null, name: '', vis: 0, d: addD(TODAY(), 7), busy: false });
const pickRows = a => `<div class="glass list st" style="margin-top:0">${[['doc', 'PDF wählen', 'aus Dateien, Mail oder Drive', 'pdf'], ['camera', 'Foto aufnehmen', 'Blatt flach hinlegen, ganze Seite im Bild', 'cam'], ['scan', 'Bild wählen', 'Foto oder Scan aus der Galerie', 'img']].map(([i, t, s, v]) => `<button class="opt f" data-a="${a}" data-v="${v}"><span class="li acc">${ic(i)}</span><div class="tx"><b>${t}</b><span>${s}</span></div><span class="gt">${ic('chevR')}</span></button>`).join('')}</div>`;
const fileBox = (f, a, label = 'Andere') => `<div class="file st"><span class="li acc">${ic(/pdf/.test(f.type) ? 'doc' : 'camera')}</span><div class="tx" style="flex:1;min-width:0"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name || 'Foto')}</b><span>${kb(f.size)}</span></div><button class="link f" data-a="${a}">${label}</button></div>`;
SHT.upload = o => shh('Unterlage hochladen', 'PDF oder Foto für diesen Lehrgang')
  + fld('Datei', o.file ? fileBox(o.file, 'upClear') : pickRows('upPick'))
  + (o.file ? fld('Name', `<input class="inp" id="uN" maxlength="120" value="${esc(o.name)}">`) + visFld(o) : '')
  + (o.file ? btn(o.busy ? 'Wird hochgeladen …' : 'Hochladen', 'upSave', 'pri', o.busy ? 'disabled style="opacity:.6"' : '', 'upload') : '')
  + infoBox('Lernende finden Unterlagen unter Start › Lehrgang, getrennt von Anlagen und „Meine Unterlagen“. Endet der Lehrgang, sind sie für Lernende zu.', 'folder');

/* ================= Code mit QR-Code zeigen (Lernende scannen ihn unter Start › Lehrgang) ================= */
const qrBox = code => `<div class="qr" data-qr="FFLEHRGANG:${esc(code)}"></div>`;
INIT.code = o => { const i = S.invites.find(x => String(x.id) === String(o.id)) || {}; return { id: i.id, code: i.code, k: i.kind === 'lernend' ? 0 : 1 }; };
SHT.code = o => { const i = S.invites.find(x => String(x.id) === String(o.id)); if (!i) return shh('Code') + '<p class="hint">Nicht mehr gültig.</p>';
  return shh(i.kind === 'lernend' ? 'Code für Lernende' : 'Code für Lehrkräfte', `${i.kind === 'lernend' ? `${i.uses} von ${i.max_uses} benutzt · ` : ''}gilt bis ${dm(dLoc(i.expires_at))} ${tLoc(i.expires_at)}`)
    + `<div class="glass st" style="margin-top:14px;padding:6px 16px 16px;text-align:center"><div class="code">${esc(i.code)}</div>${qrBox(i.code)}<p class="hint" style="text-align:center">Mit der Kamera der App scannen oder eintippen: Start › Lehrgang</p>
      <div class="btn2"><button class="btn gho f" data-a="copyCode">${ic('copy')}Kopieren</button><button class="btn gho f" data-a="shareCode">${ic('share')}Teilen</button></div></div>`
    + btn('Code zurückziehen', 'revoke', 'dng', `data-id="${i.id}"`, 'xmark'); };
/* QR-Code zeichnen: Android (ZXing) bzw. Web-App (bridge.js) über Android.qrSvg, in der Vorschau qr.js */
async function fillQr(root) {
  for (const el of $$('[data-qr]', root)) {
    const t = el.dataset.qr; let s = '';
    try { if (APP && Android.qrSvg) s = Android.qrSvg(t); } catch (e) {}
    if (!s) { if (!window.qrSvg) await new Promise(r => { const x = document.createElement('script'); x.src = 'qr.js'; x.onload = x.onerror = r; document.head.append(x); });
      try { if (window.qrSvg) s = window.qrSvg(t); } catch (e) {} }
    if (!el.isConnected) continue; if (s) el.innerHTML = s; else el.remove();
  }
}

/* ================= Lernende: abgeben, „Was die Lehrkräfte sehen“ ================= */
INIT.submit = o => { const x = S.lk[o.k] || { tasks: [], subs: [] }, a = x.tasks.find(t => t.id === o.id) || {}, s = mySub(x, a) || {}; return { id: o.id, c: o.k, text: s.body || '', file: null, keep: !!s.file_path, busy: false }; };
SHT.submit = o => {
  const x = S.lk[o.c], a = x && x.tasks.find(t => t.id === o.id); if (!a) return shh('Aufgabe') + '<p class="hint">Nicht mehr da.</p>';
  const s = mySub(x, a), late = a.due_at && dLoc(a.due_at) < TODAY(), who = s && s.feedback ? 'Rückmeldung' : '';
  let h = shh(esc(a.title), `${a.kind === 'runde' ? 'Kartenrunde' : 'Abgabe'}${a.due_at ? ' · fällig ' + wdm(dLoc(a.due_at)) + ', ' + tLoc(a.due_at) : ''}`);
  if (a.body) h += `<div class="glass st" style="padding:12px 14px;margin-top:12px"><p style="margin:0;font-size:14.5px;line-height:1.45;white-space:pre-line">${esc(a.body)}</p></div>`;
  if (who) h += `<div class="ban glass done st"><span class="li blu">${ic('pencil')}</span><div class="tx"><b>Rückmeldung</b><p style="white-space:pre-line;color:var(--text)">${esc(s.feedback)}</p><p>${when(s.feedback_at)}</p></div></div>`;
  if (a.kind === 'runde' && a.deck) h += btn(`${esc(areaName(a.deck))} lernen`, 'lernArea', s ? 'gho' : 'pri', `data-v="${esc(a.deck)}"`, 'layers');
  if (a.kind === 'runde') return h + (s ? infoBox(`Als erledigt gemeldet ${when(s.done_at)}.`, 'check') : btn('Als erledigt melden', 'subRunde', a.deck ? 'gho' : 'pri', o.busy ? 'disabled' : '', 'check'))
    + infoBox('Gezählt wird nur „erledigt“. Dein Ergebnis bleibt bei dir.', 'shield');
  h += fld('Deine Abgabe', `<textarea class="area" id="sT" maxlength="4000" placeholder="Text, oder nur eine Datei anhängen">${esc(o.text)}</textarea>`);
  h += fld('Datei', o.file ? fileBox(o.file, 'subClear', 'Entfernen') : o.keep && s && s.file_path ? `<div class="file st"><span class="li acc">${ic(/\.pdf$/i.test(s.file_path) ? 'doc' : 'camera')}</span><div class="tx" style="flex:1"><b>${/\.pdf$/i.test(s.file_path) ? 'PDF' : 'Foto'}</b><span>abgegeben</span></div><button class="link f" data-a="openF" data-p="${esc(s.file_path)}" data-n="Abgabe">Öffnen</button><button class="link f" data-a="subClear" style="margin-left:6px">Entfernen</button></div>` : pickRows('subPick'));
  if (late) h += `<p class="hint st">Die Frist ist vorbei. Abgeben geht trotzdem; die Lehrkräfte sehen den Zeitpunkt.</p>`;
  h += btn(o.busy ? 'Wird gesendet …' : s ? 'Abgabe ändern' : 'Abgeben', 'subSave', 'pri', o.busy ? 'disabled style="opacity:.6"' : '', 'send');
  if (s) h += `<p class="hint st">Abgegeben ${when(s.done_at)}.</p>`;
  return h + infoBox('Deine Abgabe sehen nur die Lehrkräfte dieses Lehrgangs, mit deinem Namen.', 'shield');
};
SHT.seen = () => shh('Was die Lehrkräfte sehen', 'und was nicht') + seenBox()
  + infoBox('„Lernzeit zeigen“ stellst du im Chat in den Einstellungen ein. Ist es aus, zählt deine Lernzeit auch im Klassenstand nicht mit.', 'info');

/* ================= Stoffplan aus PDF oder Foto ================= */
INIT.imp = () => ({ step: 0, rows: [], ev: false, msg: '', src: '', edit: -1 });
SHT.imp = o => {
  if (o.step === 0) return shh('Stoffplan übernehmen', 'Aus PDF oder Foto, Texterkennung auf dem Gerät')
    + `<div class="glass list st" style="margin-top:14px">${[['doc', 'PDF wählen', 'aus Dateien, Mail oder Drive', 'pdf'], ['camera', 'Foto aufnehmen', 'Blatt flach hinlegen, ganze Seite im Bild', 'cam'], ['scan', 'Bild wählen', 'Foto oder Scan aus der Galerie', 'img'], ['pencil', 'Von Hand eintragen', 'Zeile für Zeile', 'hand']].map(([i, t, s, v]) => `<button class="opt f" data-a="impSrc" data-v="${v}"><span class="li acc">${ic(i)}</span><div class="tx"><b>${t}</b><span>${s}</span></div><span class="gt">${ic('chevR')}</span></button>`).join('')}</div>`
    + (o.msg ? `<p class="hint err st">${esc(o.msg)}</p>` : '')
    + infoBox('Nichts verlässt das Gerät: Die PDF wird auf dem Gerät gelesen, Fotos erkennt die Texterkennung der App (wie beim Scannen in „Meine Unterlagen“).', 'shield')
    + infoBox('Jede Zeile mit Datum wird zu einem Thema. Unsichere Zuordnungen sind gelb. Übernehmen setzt für jeden Bereich das früheste Datum; schon Offenes bleibt offen.', 'info');
  if (o.step === 1) return shh('Wird gelesen …', o.src) + `<div class="glass st" style="margin-top:16px;padding:22px 18px"><div class="bar"><i class="rd" style="width:100%"></i></div><p class="hint" style="text-align:center;margin-top:14px">${esc(o.msg || 'Text wird erkannt. Beim ersten Mal lädt die Texterkennung (ca. 20 MB).')}</p></div>`;
  if (o.edit >= 0) { const r = o.rows[o.edit];
    return shh('Zeile ändern') + fld('Thema', `<input class="inp" id="rT" maxlength="200" value="${esc(r.t)}">`) + fld('Datum', `<input class="inp" type="date" id="rD" value="${r.d}">`)
      + fld('Gehört zu', `<div class="chips" style="margin-top:0"><button class="f${!r.a && !r.lek ? ' on' : ''}" data-a="rA" data-v="">ohne Bereich</button><button class="f${r.lek ? ' on' : ''}" data-a="rA" data-v="lek">LEK-Termin</button>${AREAS.map(a => `<button class="f${!r.lek && r.a === a.k ? ' on' : ''}" data-a="rA" data-v="${a.k}">${esc(a.n)}</button>`).join('')}</div>`)
      + btn('Fertig', 'rDone', 'pri', '', 'check'); }
  const on = o.rows.filter(r => r.on).length;
  return shh('Gefunden', `${o.rows.length} Zeilen · ${esc(o.src)}`)
    + `<div class="glass st" style="margin-top:12px;padding:2px 6px">${o.rows.map((r, i) => `<div class="ir${r.on ? ' on' : ''}${r.un ? ' un' : ''}"><button class="ck f" data-a="rOn" data-i="${i}" aria-label="Auswählen"><i>${ic('check')}</i></button><button class="ie f" data-a="rEdit" data-i="${i}">${r.d ? `<div class="dt"><b>${dOf(r.d).getDate()}</b><span>${MON[dOf(r.d).getMonth()]}</span></div>` : '<div class="dt"><b>?</b><span>Datum</span></div>'}<div class="tx"><b>${esc(r.t)}</b><span class="s">${r.lek ? 'LEK-Termin' + (r.a ? ' · ' + esc(areaName(r.a)) : '') : r.a ? esc(areaName(r.a)) : 'ohne Bereich – antippen'}${r.dup ? ' · steht schon im Plan' : ''}</span></div></button></div>`).join('')}</div>`
    + `<button class="link f st" data-a="rAdd" style="margin-top:10px">${ic('plus')}Zeile hinzufügen</button>`
    + `<button class="opt f st${o.ev ? ' on' : ''}" data-a="impEv" style="margin-top:8px"><div class="tx"><b>Auch als Termine in den Lehrgangs-Kalender</b><span>LEK als LEK, sonst als Unterricht. Termine lassen sich danach einzeln absagen.</span></div><span class="tg"></span></button>`
    + btn(on === 1 ? '1 Eintrag übernehmen' : `${on} Einträge übernehmen`, 'impSave', 'pri', on ? '' : 'disabled style="opacity:.45"', 'check');
};
/* Text → Zeilen. Datum (TT.MM. oder TT.MM.JJ(JJ)), Rest = Thema; Bereich nach Stichworten, sonst gelb (unsicher). */
function parsePlan(text) {
  const c = course() || { starts_on: TODAY(), ends_on: addD(TODAY(), 365) }, out = [], seen = new Set();
  const have = new Set(S.topics.map(t => (t.on_date || '') + '|' + t.title.trim().toLowerCase()));
  for (let line of String(text).split(/\n+/)) {
    line = line.replace(/\s+/g, ' ').trim(); if (line.length < 4) continue;
    const m = line.match(/(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})(?!\d))?/); if (!m) continue;
    const dd = +m[1], mm = +m[2]; if (dd < 1 || dd > 31 || mm < 1 || mm > 12) continue;
    let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null;
    if (!y) { const y0 = dOf(c.starts_on).getFullYear(); y = [y0, y0 + 1].map(yy => `${yy}-${p2(mm)}-${p2(dd)}`).find(s => s >= addD(c.starts_on, -30) && s <= addD(c.ends_on, 30)) ? +([y0, y0 + 1].find(yy => { const s = `${yy}-${p2(mm)}-${p2(dd)}`; return s >= addD(c.starts_on, -30) && s <= addD(c.ends_on, 30); })) : y0; }
    const d = `${y}-${p2(mm)}-${p2(dd)}`;
    let t = (line.slice(0, m.index) + ' ' + line.slice(m.index + m[0].length)).replace(/^\s*(KW\s*)?\d{1,2}\s+/i, ' ').replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\.?(?=\s|$)/g, ' ').replace(/^[\s,;:|–-]+|[\s,;:|–-]+$/g, '').replace(/\s+/g, ' ').trim();
    if (t.length < 2 || /^(datum|thema|kw|hinweis)$/i.test(t)) continue;
    const k = d + '|' + t.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    const g = guessArea(t), dup = have.has(k);
    out.push({ d, t: t.slice(0, 200), a: g.a, lek: g.lek, un: !g.a && !g.lek, on: !dup && !/ferien|frei\b|feiertag/i.test(t), dup });
  }
  return out;
}
function guessArea(t) {
  const lek = /\bLEK\b|Lernerfolgskontrolle/i.test(t), mm = t.match(/Modul\s*(\d{1,2})(?:\s*(?:&|und|\+|\/|,)\s*(\d{1,2}))?/i);
  if (mm) { const n = +mm[1], n2 = mm[2] ? +mm[2] : null, k = (n === 1 || n === 2 || n2 === 1 || n2 === 2) ? 'karten:m1u2' : 'karten:m' + n; if (AREAS.some(a => a.k === k)) return { a: k, lek }; }
  if (/signal/i.test(t)) return { a: 'wissen:sig', lek };
  if (/spurplan|stellwerk|tasten|melder|bedienung/i.test(t)) return { a: 'wissen:tm', lek };
  if (/arbeitsmittel|vordruck|fahrplan|buchfahrplan/i.test(t)) return { a: 'wissen:am', lek };
  if (/anlage|richtlinie|\bril\b|\b40[18]\b/i.test(t)) return { a: 'wissen:anl', lek };
  if (/üben|wiederholung|prüfungsvorbereitung|probeprüfung/i.test(t)) return { a: 'ueben', lek };
  return { a: null, lek };
}
function pickFile(accept, capture) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', 'environment');
    i.style.display = 'none'; document.body.append(i); i.onchange = () => { res(i.files && i.files[0]); i.remove(); }; i.click(); setTimeout(() => i.remove(), 120000); });
}
async function pdfText(file) {
  if (APP && Android.pdfStart) {   // Android: PdfText.kt liest die PDF auf dem Gerät
    const u = new Uint8Array(await file.arrayBuffer()); Android.pdfStart();
    for (let i = 0; i < u.length; i += 393216) { let s = ''; const p = u.subarray(i, i + 393216); for (let j = 0; j < p.length; j += 32768) s += String.fromCharCode.apply(null, p.subarray(j, j + 32768)); Android.pdfChunk(btoa(s)); }
    return JSON.parse(Android.pdfText() || '[]').join('\n');
  }
  const m = await import(new URL('../../lib/pdfjs/pdf.mjs', location.href).href);   // Web-App: pdf.js (Mozilla) aus webapp/lib
  m.GlobalWorkerOptions.workerSrc = new URL('../../lib/pdfjs/pdf.worker.mjs', location.href).href;
  const doc = await m.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, out = [];
  for (let n = 1; n <= Math.min(doc.numPages, 20); n++) { const pg = await doc.getPage(n), tc = await pg.getTextContent(); let last = null, line = [];
    for (const it of tc.items) { const y = Math.round(it.transform[5]); if (last !== null && Math.abs(y - last) > 3) { out.push(line.join(' ')); line = []; } line.push(it.str); last = y; } if (line.length) out.push(line.join(' ')); }
  return out.join('\n');
}
function ocrReady() {
  if (window.OCR) return Promise.resolve(window.OCR);
  window.OCR_NUR = 1;
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'scanner.js'; s.onload = () => window.OCR ? ok(window.OCR) : no(new Error('Texterkennung fehlt')); s.onerror = () => no(new Error('Texterkennung fehlt')); document.head.append(s); });
}
async function photoText(file) {
  const O = await ocrReady(), src = await O.load(file, 3000), f = O.findSheet(src), c = O.clear(O.warp(src, f.p, 2200), true);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); const t = await O.lesen(blob); O.aufraeumen(); return t;
}

/* ================= Aktionen ================= */
const ACT = {};
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
async function run(f, okMsg, opt) { try { const r = await f(); if (okMsg) say(okMsg, opt); return r; } catch (e) { say(errText(e)); throw e; } }
async function refreshCourse() { try { await loadCourse(); } catch (e) { say(errText(e)); } render(false); }
ACT.close = () => { if (APP && Android.close) Android.close(); else history.back(); };
ACT.retry = () => { S.ready = false; render(false); reload(true); };
ACT.noop = () => {};
ACT.tab = el => { const v = +el.dataset.v; if (v === S.tab) { $('#scr').scrollTo({ top: 0, behavior: 'smooth' }); return; } S.tab = v; keep(); render(true); };
ACT.stoffseg = el => { S.tab = 1; S.seg.stoff = +el.dataset.s; keep(); render(true); };
ACT.seg = el => {
  const n = el.dataset.n, v = +el.dataset.v;
  if (['stoff', 'log', 'klasse', 'termine', 'pinn', 'mein', 'wm', 'qf', 'qt'].includes(n)) { if (S.seg[n] === v) return; S.seg[n] = v; keep(); render('seg');
    if (n === 'wm' && v === 1 && S.wk === 0) { const d = document.getElementById('d-' + TODAY()); if (d) setTimeout(() => scrollToEl(d), 60); }   // Liste dieser Woche: gleich beim heutigen Tag
    return; }
  const o = SH.o; if (!o) return;
  if (n === 'am') { o.mode = v; o.ask = false; } else if (n === 'bm') { o.mode = v; o.ask = false; } else if (n === 'ik') { o.k = v; o.code = null; }
  else if (n === 'tf') o.all = v; else if (n === 'tk') { o.kind = v; grab(); }
  else if (n === 'pt') { grabPost(); o.to = v; } else if (n === 'ak') { grabTask(); o.kind = v; } else if (n === 'ab') o.tab = v;
  else if (n === 'fv') { grabVis(); o.vis = v; }
  drawSheet(false);
};
ACT.sheet = el => { const s = el.dataset.s; if (s === 'imp' && ended()) return say('Der Lehrgang ist beendet'); openSheet(s, { id: el.dataset.id, k: el.dataset.k }, !!el.dataset.push); };
ACT.shut = () => shutAll();
ACT.unask = () => { SH.o.ask = SH.cur === 'person' ? '' : false; drawSheet(false); };
ACT.area = el => openSheet('area', { id: el.dataset.id });
ACT.evt = el => openSheet('termin', { id: el.dataset.id });
ACT.topic = el => openSheet('topic', { id: el.dataset.id });
ACT.person = el => openSheet('person', { u: el.dataset.u });
/* ================= Wochenplan ================= */
ACT.wkGo = el => { wkChange(+el.dataset.d); };
ACT.wkToday = () => { const d = S.wk > 0 ? -1 : 1; S.wk = -d; wkChange(d); };
ACT.wDay = el => { S.seg.wm = 1; keep(); render(false); const c = document.getElementById('d-' + el.dataset.d); if (c) { scrollToEl(c); c.classList.add('in'); } };
ACT.wev = el => openSheet('wev', { id: el.dataset.id });
ACT.wTask = el => openSheet('task', { id: el.dataset.id }, true);
ACT.wSub = el => openSheet('submit', { id: el.dataset.id, k: el.dataset.k }, true);
ACT.wEdit = el => openSheet('termin', { id: el.dataset.id }, true);
ACT.wCopy = el => openSheet('copy', { id: el.dataset.id }, true);
/* ================= Fragen ================= */
async function qRun(f, okMsg, opt) { try { const r = await f(); if (okMsg) say(okMsg, opt); return { r }; } catch (e) { say(missing(e) ? NO_Q : errText(e)); return null; } }
/* nach einer Änderung: Liste frisch holen, offenes Blatt neu zeichnen */
async function qAfter(c) { await loadQs(c, true); if (SH.cur === 'frage' || SH.cur === 'qmerge') drawSheet(false); }
function qRedraw() { if (SH.cur === 'frage') drawSheet(false); if (qShown()) { if ($('#ql') && !SH.cur) qRefresh(); else render(false); } }
ACT.qOpen = el => openSheet('frage', { id: el.dataset.id, c: qCur() });
ACT.qAsk = () => openSheet('qask', {});
ACT.qCourse = el => { if (S.qc === el.dataset.id) return; S.qc = el.dataset.id; keep(); render('seg'); };
ACT.qArea = el => { if (S.qa === el.dataset.v) return; S.qa = el.dataset.v; keep(); const cx = $('#qchs').scrollLeft; render('seg'); const ch = $('#qchs'); if (ch) ch.scrollLeft = cx; };
ACT.qClr = () => { S.qq = ''; const i = $('#qS'); if (i) i.value = ''; const b = $('.srch .clr'); if (b) b.remove(); qRefresh(); };
ACT.qVote = async el => {
  const c = SH.cur && SH.o.c ? SH.o.c : qCur(), q = qList(c).find(x => String(x.id) === el.dataset.id); if (!q) return;
  const on = !q.me_too, was = [q.me_too, q.votes]; q.me_too = on; q.votes += on ? 1 : -1; qRedraw();
  try { const n = await rpc('course_question_vote', { p_q: q.id, p_on: on }); if (typeof n === 'number') q.votes = n; qRedraw(); }
  catch (e) { [q.me_too, q.votes] = was; qRedraw(); say(missing(e) ? NO_Q : errText(e)); return; }
  if (on) say(q.answer ? 'Gezählt. Die Antwort steht schon darunter.' : 'Gezählt. Sobald geantwortet ist, kommt eine Mitteilung.');
};
ACT.qAskArea = el => { const o = SH.o; o.area = o.area === el.dataset.v ? null : el.dataset.v; $$('button', el.parentNode).forEach(b => b.classList.toggle('on', b.dataset.v === o.area)); };
ACT.qAnon = el => { SH.o.anon = !SH.o.anon; el.classList.toggle('on', SH.o.anon); };
ACT.qSimMe = async el => {
  const o = SH.o, q = qList(o.c).find(x => String(x.id) === el.dataset.id); if (!q) return;
  if (q.me_too) { openSheet('frage', { id: q.id, c: o.c }); return; }
  const r = await qRun(() => rpc('course_question_vote', { p_q: q.id, p_on: true })); if (!r) return;
  shutAll(); await loadQs(o.c, true); render(false); say('„Habe ich auch“ gesetzt. Die Antwort kommt als Mitteilung.');
};
ACT.qSend = async () => {
  const o = SH.o, t = (o.text || '').trim(); if (t.length < 10 || o.busy) return; o.busy = true; const b = $('#qB'); if (b) b.disabled = true;
  let id; try { id = await rpc('course_question_ask', { c: o.c, p_body: t, p_area: o.area || 'sonstiges', p_anon: !!o.anon }); }
  catch (e) { o.busy = false; if (b) b.disabled = false; say(missing(e) ? NO_Q : errText(e)); return; }
  shutAll(); S.qq = ''; if (S.seg.qf === 2) S.seg.qf = 0; keep(); await loadQs(o.c, true); render(false);
  say('Frage gestellt. Alle im Lehrgang sehen sie.', { zurueck: async () => { if (await qRun(() => rpc('course_question_del', { p_q: id }), 'Frage zurückgezogen')) { await loadQs(o.c, true); render(false); } } });
};
ACT.qDel = () => { SH.o.ask = true; drawSheet(false); };
ACT.qDel2 = async () => {
  const o = SH.o, q = qOf(); if (!q) return; const k = { body: q.body, area: q.area, anon: q.anon };
  if (!await qRun(() => rpc('course_question_del', { p_q: q.id }))) return; shutAll(); await loadQs(o.c, true); render(false);
  say('Frage zurückgezogen', { zurueck: async () => { if (await qRun(() => rpc('course_question_ask', { c: o.c, p_body: k.body, p_area: k.area, p_anon: k.anon }), 'Frage ist wieder da')) { await loadQs(o.c, true); render(false); } } });
};
ACT.qEdit = () => { Object.assign(SH.o, { edit: true, draft: null, notify: false, notifyTouched: false }); drawSheet(false); const t = $('#aT'); if (t) t.focus(); };
ACT.qEditX = () => { SH.o.edit = false; SH.o.draft = null; drawSheet(false); };
ACT.qNotify = el => { SH.o.notify = !SH.o.notify; SH.o.notifyTouched = true; el.classList.toggle('on', SH.o.notify); };
/* Wesentlich geändert? Mindestens 4 Wörter anders und ein Viertel des Textes – dann ist „Alle benachrichtigen“ vorgewählt, Tippfehler bleiben still */
function bigChange(a, b) {
  const w = s => String(s).toLowerCase().split(/[^a-zäöüß0-9]+/).filter(Boolean), A = w(a), B = w(b), SA = new Set(A), SB = new Set(B);
  const n = B.filter(x => !SA.has(x)).length + A.filter(x => !SB.has(x)).length;
  return n >= 4 && n / Math.max(1, A.length) >= .25;
}
/* Mitteilung zur Antwort erst, wenn „Rückgängig“ abgelaufen ist (Server-Teil 23: course_answer_set speichert still,
   course_answer_announce schickt die Mitteilung). Verlässt man die Seite vorher, geht sie sofort hinaus. */
const ANN = {};
function annLater(id, isNew) { clearTimeout((ANN[id] || {}).t); ANN[id] = { isNew, t: setTimeout(() => annNow(id), 6500) }; }
function annNow(id) { const a = ANN[id]; if (!a) return; clearTimeout(a.t); delete ANN[id]; rpc('course_answer_announce', { p_q: id, p_new: a.isNew }).catch(() => {}); }
const annAll = () => Object.keys(ANN).forEach(annNow);
ACT.qAnswer = async () => {
  const o = SH.o, q = qOf(); if (!q || o.busy) return;
  const t = (o.draft != null ? o.draft : q.answer ? q.answer.body : '').trim(), old = q.answer ? q.answer.body : null, oldEd = q.answer ? q.answer.edited_at || null : null, id = q.id, c = o.c; if (!t) return;
  if (old === t) { o.edit = false; drawSheet(false); return; }
  const notify = !old || !!o.notify;
  o.busy = true; const b = $('#aB'); if (b) b.disabled = true;
  let v23 = true;
  try { await rpc('course_answer_set', { p_q: id, p_body: t, p_undo: false, p_edited: null }); }
  catch (e) {
    if (!missing(e)) { o.busy = false; if (b) b.disabled = false; say(errText(e)); return; }
    v23 = false;   // ohne Teil 23: wie bisher (Mitteilung sofort)
    if (!await qRun(() => rpc('course_answer_save', { p_q: id, p_body: t }))) { o.busy = false; if (b) b.disabled = false; return; }
  }
  if (v23 && notify) annLater(id, !old);
  o.busy = false; o.edit = false; o.draft = null; await qAfter(c);
  say(!old ? 'Antwort veröffentlicht' : notify ? 'Antwort geändert, alle werden benachrichtigt' : 'Antwort geändert, ohne Mitteilung', { zurueck: async () => {
    const pend = !!ANN[id]; if (pend) { clearTimeout(ANN[id].t); delete ANN[id]; }
    const f = !v23 ? () => old ? rpc('course_answer_save', { p_q: id, p_body: old }) : rpc('course_answer_del', { p_q: id })
      : () => old ? rpc('course_answer_set', { p_q: id, p_body: old, p_undo: true, p_edited: oldEd }) : rpc('course_answer_del', { p_q: id });
    if (await qRun(f, old ? 'Vorige Antwort ist wieder da' : 'Antwort zurückgenommen')) qAfter(c);
  } });
};
ACT.qPin = async () => {
  const q = qOf(); if (!q) return; const on = !q.pinned, id = q.id, c = SH.o.c;
  if (!await qRun(() => rpc('course_question_pin', { p_q: id, p_on: on }))) return; await qAfter(c);
  say(on ? 'Angeheftet' : 'Nicht mehr angeheftet', { zurueck: async () => { if (await qRun(() => rpc('course_question_pin', { p_q: id, p_on: !on }))) qAfter(c); } });
};
ACT.qSetArea = async el => {
  const q = qOf(); if (!q || q.area === el.dataset.v) return; const old = q.area, v = el.dataset.v, id = q.id, c = SH.o.c;
  if (!await qRun(() => rpc('course_question_area', { p_q: id, p_area: v }))) return; await qAfter(c);
  say(`Bereich: ${qaName(v)}`, { zurueck: async () => { if (await qRun(() => rpc('course_question_area', { p_q: id, p_area: old }))) qAfter(c); } });
};
ACT.qMerge = () => openSheet('qmerge', { id: SH.o.id, c: SH.o.c }, true);
ACT.qmSel = el => { SH.o.sel = Number(el.dataset.id) || el.dataset.id; drawSheet(false); };
ACT.qmDo = async () => {
  const o = SH.o; if (o.sel == null) return; const src = Number(o.id) || o.id, c = o.c;
  const res = await qRun(() => rpc('course_question_merge', { p_src: src, p_dst: o.sel })); if (!res) return;
  shutAll(); await loadQs(c, true); render(false);
  say(typeof res.r === 'number' ? `Zusammengeführt. „Habe ich auch“ steht bei ${res.r}.` : 'Zusammengeführt', { zurueck: async () => { if (await qRun(() => rpc('course_question_unmerge', { p_src: src }), 'Wieder getrennt')) { await loadQs(c, true); render(false); } } });
};
/* ================= Chat im Lehrgang (Server Teil 21) ================= */
const NO_DM = 'Schreiben ohne Kontaktanfrage ist auf dem Server noch nicht eingerichtet.';
/* Chat in der App öffnen (Android: Anlagen.kt openChat, Web-App: bridge.js); in der Vorschau nur ein Satz */
function chatGo(id, msg) { if (APP && Android.openChat) { try { Android.openChat(String(id)); return; } catch (e) {} } say(msg || 'Chat angelegt. In der App öffnet er sich direkt.'); }
const matesOf = k => k ? (S.lk[k] || {}).mates : S.mates;
ACT.dm = async el => {
  const u = el.dataset.u, M = matesOf(el.dataset.k);
  if (!S.admin || el.dataset.k) {   // Admin darf ohnehin jeden anschreiben
    if (M == null) return say(NO_DM);
    if (!M.some(m => m.user_id === u)) return say('Diese Person nimmt Nachrichten nur von Kontakten an. Eine Kontaktanfrage geht im Chat.');
  }
  let id; try { id = await rpc('start_dm', { other: u }); } catch (e) { say(/Nur mit Kontakten/.test((e && e.message) || '') ? NO_DM : errText(e)); return; }
  shutAll(); chatGo(id);
};
ACT.staffChat = async () => {
  let id; try { id = await rpc('course_staff_chat', { c: S.cur }); } catch (e) { say(missing(e) ? 'Der Lehrerzimmer-Chat ist auf dem Server noch nicht eingerichtet.' : errText(e)); return; }
  chatGo(id, 'Lehrerzimmer-Chat bereit. In der App öffnet er sich direkt.');
};
ACT.matesAll = () => { S.matesAll = true; render(false); };
/* Kartenrunde: genau den Stapel öffnen, den die Lehrkraft gewählt hat */
ACT.lernArea = el => { const a = el.dataset.v;
  if (APP && Android.openArea) { try { Android.openArea(a); return; } catch (e) {} }
  say(`In der App öffnet sich jetzt „${areaName(a)}“`); };
/* „Unsichere Karten mitzählen“ an/aus (aus = alle geteilten Zeilen auf dem Server weg) */
ACT.shareT = async el => { const k = el.dataset.k, x = S.lk[k]; if (!x) return; const on = !x.share;
  x.share = on; render(false);
  try { await rpc('course_share_cards', { c: k, p: on ? weakCards() : null }); say(on ? 'Zählt mit, anonym' : 'Zählt nicht mehr mit, geteilte Karten gelöscht'); }
  catch (e) { x.share = !on; render(false); say(missing(e) ? 'Mitzählen ist auf dem Server noch nicht eingerichtet.' : errText(e)); } };
/* Gruppe aus Mitgliedern des Lehrgangs: Lehrkräfte im Lehrerzimmer (Art „Kurs“), Lernende in ihrer Ansicht (Art „Lerngruppe“) */
const grpCand = k => { const M = matesOf(k); if (M) return M; return !k && S.admin ? S.people.filter(p => p.status === 'aktiv' && p.user_id !== me()) : null; };
INIT.grp = o => { const c = o.k ? S.mine.find(x => x.course_id === o.k) : course(); return { k: o.k || '', sel: [], name: o.k ? 'Lerngruppe ' + ((c || {}).name || '') : (c || {}).name || '' }; };
function grabGrp() { if (SH.cur === 'grp' && $('#gN')) SH.o.name = val('gN'); }
SHT.grp = o => {
  const L = grpCand(o.k);
  let h = shh(o.k ? 'Lerngruppe erstellen' : 'Gruppe erstellen', 'Mitglieder des Lehrgangs, ohne Kontaktanfrage');
  if (!L) return h + infoBox(NO_DM, 'info');
  h += fld('Name', `<input class="inp" id="gN" maxlength="60" value="${esc(o.name)}">`);
  h += fld(`Wer soll rein${o.sel.length ? ` · ${o.sel.length} gewählt` : ''}`, L.length ? `<div class="glass list">${L.map(p => `<button class="opt f" data-a="grpPick" data-u="${p.user_id}">${av(p)}<div class="tx"><b>${esc(p.name)}</b><span>${ROLE[p.role] || ''}</span></div>${o.sel.includes(p.user_id) ? `<span class="gt" style="color:var(--acc)">${ic('check')}</span>` : ''}</button>`).join('')}</div>` : '<p class="hint">Gerade lässt sich niemand ohne Kontaktanfrage hinzufügen.</p>');
  h += btn('Gruppe erstellen', 'grpSave', 'pri', o.sel.length ? '' : 'disabled style="opacity:.45"', 'check');
  return h + infoBox('Wer „Lehrgang ohne Anfrage“ abgeschaltet hat, fehlt in der Liste. Die Gruppe bleibt bestehen, auch wenn jemand den Lehrgang verlässt.', 'shield');
};
ACT.grpPick = el => { grabGrp(); const o = SH.o, u = el.dataset.u; o.sel = o.sel.includes(u) ? o.sel.filter(x => x !== u) : o.sel.concat(u); drawSheet(false); };
ACT.grpSave = async () => {
  grabGrp(); const o = SH.o; if (!o.sel.length) return; const name = (o.name || '').trim(); if (!name) return say('Bitte einen Namen eintragen');
  let id; try { id = await rpc('create_group2', { gname: name.slice(0, 60), gkind: o.k ? 'lern' : 'kurs', gdesc: '', members: o.sel }); } catch (e) { say(errText(e)); return; }
  shutAll(); chatGo(id, 'Gruppe erstellt. In der App öffnet sie sich direkt.');
};
ACT.past = () => { S.showPast = !S.showPast; render(false); };
ACT.hidT = () => { S.showHid = !S.showHid; render(false); };
ACT.month = el => { const m = new Date(S.calMonth); m.setMonth(m.getMonth() + +el.dataset.n); S.calMonth = m; render(false); const g = $('.cal .gr'); if (g) g.classList.add(+el.dataset.n > 0 ? 'slideR' : 'slideL'); };
ACT.kurs = async el => { S.cur = el.dataset.id; keep(); shutAll(); S.ready = false; render(false); try { await loadCourse(); } catch (e) { S.err = errText(e); } S.ready = true; render(true); };
ACT.confirm = async el => {
  const u = el.dataset.u, ok = el.dataset.ok === '1', p = S.people.find(x => x.user_id === u);
  await run(() => rpc('course_confirm', { c: S.cur, u, ok }), ok ? `${p ? p.name.split(' ')[0] : 'Person'} aufgenommen` : 'Beitritt abgelehnt'); refreshCourse();
};
/* Admin */
ACT.pickLead = () => { grabNeu(); openSheet('wer', { then: 'neu' }, true); };
ACT.pickLead2 = () => openSheet('wer', { then: 'lead' }, true);
ACT.werPick = async el => {
  const u = (S.users || []).find(x => x.id === el.dataset.id); if (!u) return; const then = SH.o.then; closeSheet();
  if (then === 'neu') { SH.o.lead = u; drawSheet(false); return; }
  if (then === 'lead') { const c = SH.o.id; await run(() => rpc('admin_set_lead', { c, u: u.id }), `${u.name} ist Leitung`); S.adminList = await rpc('admin_courses').catch(() => S.adminList); closeSheet(); if (c === S.cur) refreshCourse(); }
};
function grabNeu() { if (SH.cur !== 'neu') return; SH.o.name = val('nName'); SH.o.a = val('nA') || SH.o.a; SH.o.b = val('nB') || SH.o.b; }
ACT.create = async () => {
  grabNeu(); const o = SH.o; if (!o.name) return say('Bitte einen Namen eintragen'); if (!o.own && !o.lead) return say('Wähle die erste Leitung'); if (o.b < o.a) return say('Das Ende liegt vor dem Beginn');
  if (o.busy) return; o.busy = true;   // Doppeltippen
  const tpl = o.tpl ? o.tpl.id : null;
  let id;
  try {
    id = o.own ? await rpc('course_create_own', { p_name: o.name, p_start: o.a, p_end: o.b, p_template: tpl })
      : await rpc('admin_create_course', { p_name: o.name, p_start: o.a, p_end: o.b, p_lead: o.lead.id, p_template: tpl });
  } catch (e) {
    o.busy = false;
    // Teil 26 fehlt auf dem Server: Knopf für Lehrkräfte ausblenden
    if (o.own && missing(e)) { if (S.tch) S.tch.t26 = false; shutAll(); render(false); say('Eigene Lehrgänge sind auf dem Server noch nicht eingerichtet.'); return; }
    say(errText(e)); return;
  }
  say('Lehrgang angelegt');
  shutAll(); S.cur = id; S.tab = 0; S.joinOpen = false; keep(); S.ready = false; render(false); reload(true);
};
/* Freigaben */
ACT.aEv = el => { SH.o.ev = el.dataset.id; drawSheet(false); };
function areaPayload(o) { const m = ['offen', 'datum', 'termin', 'zu'][o.mode]; if (m === 'datum') o.d = val('aD') || o.d; return { area: o.id, mode: m, open_on: m === 'datum' ? o.d : null, event_id: m === 'termin' ? o.ev : null }; }
ACT.areaSave = () => {
  const o = SH.o, p = areaPayload(o);
  if (p.mode === 'termin' && !p.event_id) return say('Wähle einen Termin');
  if (p.mode === 'datum' && !p.open_on) return say('Wähle ein Datum');
  const closes = areaState(o.id).st === 'offen' && (p.mode === 'zu' || (p.mode === 'datum' && p.open_on > TODAY()) || p.mode === 'termin');
  if (closes) { o.ask = true; drawSheet(false); return; } ACT.areaSave2();
};
ACT.areaSave2 = async () => {
  const o = SH.o, p = areaPayload(o), before = S.areas.find(a => a.area === o.id), name = areaName(o.id);
  await run(() => rpc('course_areas_set', { c: S.cur, p: [p] })); shutAll(); await refreshCourse();
  say(`${name}: ${p.mode === 'offen' ? 'offen' : p.mode === 'zu' ? 'zu' : p.mode === 'datum' ? 'ab ' + dm(p.open_on) : 'nach Termin'}`, { zurueck: async () => { await run(() => rpc('course_areas_set', { c: S.cur, p: [before ? { area: o.id, mode: before.mode, open_on: before.open_on, event_id: before.event_id } : { area: o.id, mode: 'offen' }] }), 'Rückgängig gemacht'); refreshCourse(); } });
};
ACT.bg = el => { SH.o.g[el.dataset.v] = !SH.o.g[el.dataset.v]; if (SH.o.mode === 0) SH.o.d = val('bD') || SH.o.d; SH.o.ask = false; drawSheet(false); };
ACT.bulkSave = () => { const o = SH.o; if (o.mode === 0) o.d = val('bD') || o.d; const hit = AREAS.filter(a => o.g[a.g]); if (o.mode !== 2 && hit.some(a => areaState(a.k).st === 'offen')) { o.ask = true; drawSheet(false); return; } ACT.bulkSave2(); };
ACT.bulkSave2 = async () => {
  const o = SH.o, hit = AREAS.filter(a => o.g[a.g]), m = ['datum', 'zu', 'offen'][o.mode];
  const before = hit.map(a => { const x = S.areas.find(z => z.area === a.k); return x ? { area: a.k, mode: x.mode, open_on: x.open_on, event_id: x.event_id } : { area: a.k, mode: 'offen' }; });
  const n = await run(() => rpc('course_areas_set', { c: S.cur, p: hit.map(a => ({ area: a.k, mode: m, open_on: m === 'datum' ? o.d : null })) }));
  shutAll(); await refreshCourse();
  say(`${n} ${n === 1 ? 'Bereich' : 'Bereiche'} geändert`, { zurueck: async () => { await run(() => rpc('course_areas_set', { c: S.cur, p: before }), 'Rückgängig gemacht'); refreshCourse(); } });
};
/* Themen */
ACT.tA = el => { SH.o.t = val('tT'); SH.o.d = val('tD'); SH.o.a = el.dataset.v; drawSheet(false); };
ACT.topicSave = async () => { const o = SH.o, t = val('tT'), d = val('tD'); if (!t) return say('Bitte ein Thema eintragen');
  await run(() => rpc('course_topic_save', { c: S.cur, p_id: o.id, p_date: d || null, p_title: t, p_area: o.a || null }), 'Gespeichert'); shutAll(); refreshCourse(); };
ACT.topicDel = async () => { const o = SH.o, x = S.topics.find(t => t.id === o.id); await run(() => rpc('course_topic_del', { p_ids: [o.id] })); shutAll(); await refreshCourse();
  say('Thema gelöscht', { zurueck: async () => { await run(() => rpc('course_topic_save', { c: S.cur, p_id: null, p_date: x.on_date, p_title: x.title, p_area: x.area }), 'Rückgängig gemacht'); refreshCourse(); } }); };
/* Einladen */
ACT.iUses = el => { SH.o.uses = +el.dataset.v; drawSheet(false); };
ACT.mkCode = async () => {
  const o = SH.o, kind = o.k === 0 ? 'lernend' : 'lehrer'; if (o.k === 2) o.until = val('iU') || o.until;
  if (o.k === 2 && !(o.until > TODAY())) return say('Das Datum der Vertretung liegt in der Vergangenheit');
  const code = await run(() => rpc('course_invite_create', { c: S.cur, p_kind: kind, p_uses: o.k === 0 ? o.uses : 1, p_until: o.k === 2 ? new Date(dOf(o.until).getTime() + 86399e3).toISOString() : null }));
  o.code = code; drawSheet(false); loadCourse().then(() => render(false)).catch(() => {});
};
const codeText = () => { const o = SH.o, c = course(); return `${o.k === 0 ? 'Lehrgang' : 'Lehrerzimmer'} „${c.name}“ in Fahrt frei: Start › Lehrgang › Code ${o.code} (48 Stunden gültig)`; };
ACT.copyCode = async () => { try { await navigator.clipboard.writeText(SH.o.code); say('Code kopiert'); } catch (e) { say('Kopieren ging nicht'); } };
ACT.shareCode = () => { try { if (APP && Android.share) Android.share(codeText()); else if (navigator.share) navigator.share({ text: codeText() }); else ACT.copyCode(); } catch (e) {} };
ACT.revoke = async el => { await run(() => rpc('course_invite_revoke', { p_id: +el.dataset.id }), 'Code zurückgezogen'); if (SH.cur === 'code') shutAll(); refreshCourse(); };
/* Termine */
function grab() { if (SH.cur !== 'termin') return; const o = SH.o; o.t = val('eT'); o.d = val('eD') || o.d; o.time = val('eH'); o.place = val('eP'); if ($('#eE')) o.end = val('eE'); }
ACT.eTime = el => { grab(); SH.o.time = el.dataset.v; drawSheet(false); };
ACT.eOpen = el => { grab(); const o = SH.o, k = el.dataset.v; o.opens = o.opens.includes(k) ? o.opens.filter(x => x !== k) : o.opens.concat(k); drawSheet(false); };
ACT.evSave = async () => {
  grab(); const o = SH.o, kind = ['lek', 'unterricht', 'pruefung', 'sonstiges'][o.kind];
  if (!o.t) return say('Bitte einen Titel eintragen'); if (!o.d) return say('Bitte ein Datum wählen');
  if (!o.id && !o.all) {   // Nur für mich: eigener Kalender, im Konto für alle eigenen Geräte (calPrivate, Server Teil 19); ohne calPrivate nur auf diesem Gerät
    const ev = { date: o.d, time: o.time, end: o.time && o.end > o.time ? o.end : '', title: o.t, loc: o.place, type: kind === 'lek' ? 'lek' : kind === 'pruefung' ? 'ex' : 'own' };
    const n = !APP ? 0 : Android.calPrivate ? Android.calPrivate(JSON.stringify(ev)) : Android.calAdopt ? Android.calAdopt(JSON.stringify([{ ev }])) : 0;
    shutAll(); say(n ? 'In deinem Kalender gespeichert' : 'Kalender nicht erreichbar'); return;
  }
  const id = await run(() => rpc('course_event_save', { c: S.cur, p_id: o.id, p_kind: kind, p_title: o.t, p_date: o.d, p_time: o.time || null, p_place: o.place, p_for_all: true }), o.id ? 'Änderung gespeichert' : 'Termin eingetragen');
  const was = S.areas.filter(a => a.mode === 'termin' && a.event_id === id).map(a => a.area), add = o.opens.filter(k => !was.includes(k)), rem = was.filter(k => !o.opens.includes(k));
  if (add.length || rem.length) await run(() => rpc('course_areas_set', { c: S.cur, p: add.map(k => ({ area: k, mode: 'termin', event_id: id })).concat(rem.map(k => ({ area: k, mode: 'zu' }))) })).catch(() => {});
  /* Ende (Teil 22): nur wenn geändert; liegt es nicht nach dem Beginn, leert der Server es selbst */
  const end = o.time && o.end > o.time ? o.end : '';
  if (S.endOk && id && end !== (o.time ? o.end0 : '')) await rpc('course_event_end', { p_id: id, p_end: end || null }).catch(e => say(missing(e) ? 'Gespeichert, ohne Ende: Das Ende ist auf dem Server noch nicht eingerichtet.' : errText(e)));
  shutAll(); refreshCourse();
};
ACT.evCancel = () => { SH.o.ask = true; drawSheet(false); };
ACT.evCancel2 = async () => { const id = SH.o.id; await run(() => rpc('course_event_cancel', { p_id: id, p_cancel: true })); shutAll(); await refreshCourse();
  say('Termin abgesagt', { zurueck: async () => { await run(() => rpc('course_event_cancel', { p_id: id, p_cancel: false }), 'Absage zurückgenommen'); refreshCourse(); } }); };
/* Ganz löschen (Server Teil 19): Kopien bei den Lernenden verschwinden mit; Rückgängig holt Termin, Kopien und Freigaben zurück */
ACT.evDel = () => { SH.o.ask = 'del'; drawSheet(false); };
ACT.evDel2 = async () => { const id = SH.o.id;
  try { await rpc('course_event_delete', { p_id: id }); }
  catch (x) { say(x && x.status === 404 ? 'Löschen ist auf dem Server noch nicht eingerichtet. Absagen geht.' : errText(x)); return; }
  shutAll(); await refreshCourse();
  say('Termin gelöscht', { zurueck: async () => { await run(() => rpc('course_event_restore', { p_id: id }), 'Termin ist wieder da'); refreshCourse(); } }); };
ACT.evUncancel = async () => { await run(() => rpc('course_event_cancel', { p_id: SH.o.id, p_cancel: false }), 'Absage zurückgenommen'); shutAll(); refreshCourse(); };
/* Personen */
ACT.askRm = () => { SH.o.ask = 'rm'; drawSheet(false); };
ACT.askUnlead = () => { SH.o.ask = 'unlead'; drawSheet(false); };
ACT.rm = async () => { await run(() => rpc('course_remove_member', { c: S.cur, u: SH.o.u }), 'Aus dem Lehrgang genommen'); shutAll(); refreshCourse(); };
ACT.mkLead = async () => { await run(() => rpc('course_add_lead', { c: S.cur, u: SH.o.u }), 'Ist jetzt Leitung'); shutAll(); refreshCourse(); };
ACT.unlead = async () => { await run(() => rpc('admin_unset_lead', { c: S.cur, u: SH.o.u, successor: null }), 'Keine Leitung mehr'); shutAll(); refreshCourse(); };
ACT.extend = async () => { const b = val('lB'); if (!b) return; await run(() => rpc('course_extend', { c: S.cur, p_end: b }), 'Bis ' + dmy(b) + ' verlängert'); shutAll(); S.ready = false; render(false); reload(false); };
ACT.succ = el => { SH.o.succ = el.dataset.id; drawSheet(false); };
ACT.stepDown = async () => { await run(() => rpc('course_step_down', { c: S.cur, successor: SH.o.succ }), 'Leitung abgegeben'); shutAll(); reload(false); };
ACT.leave = async () => { await run(() => rpc('course_leave', { c: S.cur }), 'Lehrgang verlassen'); shutAll(); S.cur = null; keep(); reload(true); };
/* Mein Lehrgang */
ACT.codeCheck = async () => {
  const c = val('code').toUpperCase().replace(/[^A-Z0-9]/g, ''); S.codeTyped = c; if (c.length < 6) { S.codeInfo = { ok: false, error: 'Der Code hat 6 Zeichen' }; render(false); return; }
  try { S.codeInfo = await rpc('course_by_code', { p_code: c }); } catch (e) { S.codeInfo = { ok: false, error: errText(e) }; } render(false);
};
ACT.join = async () => {
  const r = await run(() => rpc('course_join', { p_code: S.codeTyped }));
  if (!r || !r.ok) { S.codeInfo = { ok: false, error: (r && r.error) || 'Code ungültig oder abgelaufen' }; render(false); return; }
  S.codeInfo = null; S.codeTyped = ''; S.joinOpen = false;
  say(r.status === 'wartet' ? 'Anfrage gesendet' : `Willkommen im Team von „${r.name}“`); reload(true);
};
ACT.joinOpen = () => { S.joinOpen = !S.joinOpen; S.codeInfo = null; render(false); if (S.joinOpen) setTimeout(() => { const i = $('#code'); if (i) i.focus(); }, 60); };
ACT.leaveC = el => openSheet('leaveC', { id: el.dataset.id, q: el.dataset.q });
INIT.leaveC = o => ({ id: o.id, q: o.q });
SHT.leaveC = o => { const c = S.mine.find(x => x.course_id === o.id) || {}; return shh(o.q ? 'Anfrage zurückziehen' : 'Lehrgang verlassen', esc(c.name || ''))
  + confirmBox(o.q ? 'Anfrage zurückziehen?' : 'Wirklich verlassen?', o.q ? 'Du kannst später mit einem neuen Code wieder anfragen.' : c.role === 'leitung' ? 'Als Leitung gibst du erst im Lehrerzimmer unter Team ab.' : 'Der Lehrgang sperrt dann nichts mehr für dich. Deine Kalender-Kopien bleiben.', 'leaveC2', o.q ? 'Zurückziehen' : 'Verlassen'); };
ACT.leaveC2 = async () => { const c = S.mine.find(x => x.course_id === SH.o.id); if (c && c.role === 'leitung') return say('Als Leitung gibst du im Lehrerzimmer unter Team ab');
  await run(() => rpc('course_leave', { c: SH.o.id }), SH.o.q ? 'Anfrage zurückgezogen' : 'Lehrgang verlassen'); shutAll(); reload(true); };
ACT.copy = el => openSheet('copy', { id: el.dataset.id });
ACT.take = async el => { const id = +(el.dataset.id || SH.o.id); await run(() => rpc('copy_take', { p_copy: id }), 'Wie vom Lehrer'); shutAll(); await loadMine().catch(() => {}); render(false); };
ACT.keepC = async el => { await run(() => rpc('copy_keep', { p_copy: +el.dataset.id }), 'Deine Fassung bleibt'); await loadMine().catch(() => {}); render(false); };
ACT.copySave = async () => { const o = SH.o, t = val('kT'), d = val('kD'); if (!t || !d) return say('Titel und Datum bitte eintragen');
  await run(() => rpc('copy_edit', { p_copy: o.id, p_title: t, p_date: d, p_time: val('kH') || null, p_place: val('kP') }), 'Änderung gespeichert'); shutAll(); await loadMine().catch(() => {}); render(false); };
ACT.copyHide = () => { SH.o.ask = true; drawSheet(false); };
ACT.copyHide2 = async () => { const id = SH.o.id; await run(() => rpc('copy_hide', { p_copy: id })); shutAll(); await loadMine().catch(() => {}); render(false);
  say('Aus deinem Kalender gelöscht', { zurueck: async () => { await run(() => rpc('copy_take', { p_copy: id }), 'Wieder da'); await loadMine().catch(() => {}); render(false); } }); };
/* Import */
ACT.impSrc = async el => {
  const v = el.dataset.v, o = SH.o;
  if (v === 'hand') { o.rows = [{ d: TODAY(), t: 'Neues Thema', a: null, lek: false, un: true, on: true }]; o.src = 'von Hand'; o.step = 2; o.edit = 0; drawSheet(true); return; }
  const f = await pickFile(v === 'pdf' ? 'application/pdf' : 'image/*', v === 'cam'); if (!f) return;
  o.step = 1; o.src = f.name || (v === 'pdf' ? 'PDF' : 'Foto'); o.msg = v === 'pdf' ? 'PDF wird gelesen …' : ''; drawSheet(true);
  let text = '';
  try { text = v === 'pdf' ? await pdfText(f) : await photoText(f); }
  catch (e) { console.warn(e); o.step = 0; o.msg = v === 'pdf' ? 'Diese PDF ließ sich nicht lesen.' : 'Die Texterkennung ging hier nicht. Trag die Themen von Hand ein.'; drawSheet(true); return; }
  const rows = parsePlan(text);
  if (!rows.length) { o.step = 0; o.msg = v === 'pdf' && !text.trim() ? 'In dieser PDF steht kein lesbarer Text (eingescannt?). Fotografiere das Blatt oder trag die Themen von Hand ein.' : 'Keine Zeile mit Datum gefunden. Versuch ein schärferes Foto oder trag die Themen von Hand ein.'; drawSheet(true); return; }
  o.rows = rows; o.step = 2; o.edit = -1; drawSheet(true);
};
ACT.rOn = el => { const r = SH.o.rows[+el.dataset.i]; r.on = !r.on; drawSheet(false); };
ACT.rEdit = el => { SH.o.edit = +el.dataset.i; drawSheet(true); };
ACT.rA = el => { const r = SH.o.rows[SH.o.edit]; r.t = val('rT') || r.t; r.d = val('rD') || r.d; const v = el.dataset.v; if (v === 'lek') { r.lek = !r.lek; } else { r.a = v || null; } r.un = false; drawSheet(false); };
ACT.rDone = () => { const r = SH.o.rows[SH.o.edit]; r.t = val('rT') || r.t; r.d = val('rD'); r.un = r.un && !r.a && !r.lek; r.on = true; SH.o.edit = -1; drawSheet(true); };
ACT.rAdd = () => { SH.o.rows.push({ d: TODAY(), t: 'Neues Thema', a: null, lek: false, un: true, on: true }); SH.o.edit = SH.o.rows.length - 1; drawSheet(true); };
ACT.impEv = () => { SH.o.ev = !SH.o.ev; drawSheet(false); };
ACT.impSave = async () => {
  const o = SH.o, rows = o.rows.filter(r => r.on && r.t.trim()); if (!rows.length) return;
  const ids = await run(() => rpc('course_topics_import', { c: S.cur, p: rows.map(r => ({ on_date: r.d || null, title: r.t.trim(), area: r.a || null })) }));
  const first = {}; rows.forEach(r => { if (r.a && r.d && (!first[r.a] || r.d < first[r.a])) first[r.a] = r.d; });
  const set = Object.keys(first).filter(k => { const s = areaState(k); return s.st !== 'offen' && !(s.st === 'geplant' && s.d <= first[k]); });
  const before = set.map(k => { const x = S.areas.find(z => z.area === k); return x ? { area: k, mode: x.mode, open_on: x.open_on, event_id: x.event_id } : { area: k, mode: 'offen' }; });
  if (set.length) await run(() => rpc('course_areas_set', { c: S.cur, p: set.map(k => ({ area: k, mode: 'datum', open_on: first[k] < TODAY() ? TODAY() : first[k] })) })).catch(() => {});
  let nev = 0; if (o.ev) for (const r of rows) { if (!r.d || r.d < TODAY()) continue; try { await rpc('course_event_save', { c: S.cur, p_id: null, p_kind: r.lek ? 'lek' : 'unterricht', p_title: r.t.trim().slice(0, 80), p_date: r.d, p_time: null, p_place: '', p_for_all: true }); nev++; } catch (e) {} }
  shutAll(); S.tab = 1; S.seg.stoff = 0; keep(); await refreshCourse();
  say(`${rows.length} ${rows.length === 1 ? 'Thema' : 'Themen'} übernommen${set.length ? `, ${set.length} ${set.length === 1 ? 'Freigabe' : 'Freigaben'} gesetzt` : ''}${nev ? `, ${nev} ${nev === 1 ? 'Termin' : 'Termine'}` : ''}`, { zurueck: async () => {
    await run(() => rpc('course_topic_del', { p_ids: ids || [] })); if (before.length) await rpc('course_areas_set', { c: S.cur, p: before }).catch(() => {}); say(nev ? 'Themen zurückgenommen. Termine bitte einzeln absagen.' : 'Rückgängig gemacht'); refreshCourse(); } });
};

/* ================= Pinnwand ================= */
ACT.pPin = () => { grabPost(); SH.o.pin = !SH.o.pin; drawSheet(false); };
ACT.postSave = async () => {
  grabPost(); const o = SH.o, t = (o.text || '').trim(); if (!t) return say('Bitte einen Text eintragen');
  await run(() => rpc('course_post_save', { c: S.cur, p_id: o.id, p_body: t, p_pinned: o.pin, p_to: o.to ? 'lehrer' : 'alle' }), o.id ? 'Änderung gespeichert' : o.to ? 'An die Lehrkräfte gesendet' : 'An die Klasse gesendet');
  shutAll(); if (S.tab !== 5) { S.tab = 5; S.seg.pinn = 0; keep(); } await refreshCourse();
};
ACT.postPin = async () => { const p = S.posts.find(x => String(x.id) === String(SH.o.id)); if (!p) return; const v = !p.pinned;
  try { await rpc('course_post_pin', { p_id: p.id, p_pinned: v }); }
  catch (e) { if (!missing(e)) { say(errText(e)); return; } await run(() => rpc('course_post_save', { c: S.cur, p_id: p.id, p_body: p.body, p_pinned: v, p_to: p.to_role })); }   // ohne Teil 21
  p.pinned = v; say(v ? 'Angeheftet' : 'Nicht mehr angeheftet'); drawSheet(false); refreshCourse(); };
ACT.postDel = async () => { const p = S.posts.find(x => String(x.id) === String(SH.o.id)); if (!p) return;
  await run(() => rpc('course_post_del', { p_id: p.id })); shutAll(); await refreshCourse();
  say('Mitteilung gelöscht', { zurueck: async () => {
    try { await rpc('course_post_restore', { p_id: p.id }); say('Mitteilung ist wieder da'); }
    catch (e) { if (!missing(e)) { say(errText(e)); return; }   // ohne Teil 21: neu anlegen (Lesezähler beginnt bei 0)
      await run(() => rpc('course_post_save', { c: S.cur, p_id: null, p_body: p.body, p_pinned: p.pinned, p_to: p.to_role }), 'Mitteilung ist wieder da'); }
    refreshCourse(); } }); };
/* ================= Aufgaben ================= */
ACT.task = el => openSheet('task', { id: el.dataset.id });
ACT.klst = () => { S.tab = 2; S.seg.klasse = 1; keep(); render(true); };
ACT.aArea = el => { grabTask(); const o = SH.o, a = AREAS.find(x => x.k === el.dataset.v); o.area = o.area === el.dataset.v ? null : el.dataset.v; if (o.area && a && !o.t) o.t = 'Kartenrunde ' + a.n; drawSheet(false); };
ACT.taskSave = async () => {
  grabTask(); const o = SH.o; if (!o.t) return say('Bitte einen Titel eintragen');
  const due = o.d ? new Date(`${o.d}T${o.time || '23:59'}:00`).toISOString() : null;
  const args = { c: S.cur, p_id: o.id, p_kind: o.kind === 0 ? 'runde' : 'abgabe', p_title: o.t, p_body: o.body || '', p_due: due };
  // mit Teil 21: Schalter „Am Vortag erinnern“ (course_task_save2); fehlt er auf dem Server, wie bisher speichern
  await run(() => S.mates === null ? rpc('course_task_save', args) : rpc('course_task_save2', Object.assign({ p_remind: !!o.rem, p_deck: o.kind === 0 ? o.area || null : null }, args)).catch(e => { if (missing(e)) return rpc('course_task_save', args); throw e; }),
    o.id ? 'Änderung gespeichert' : 'Aufgabe gestellt');
  shutAll(); if (!(S.tab === 3 && S.seg.termine === 1) && !(S.tab === 2 && S.seg.klasse === 1)) { S.tab = 3; S.seg.termine = 1; keep(); } await refreshCourse();
};
ACT.aRem = () => { grabTask(); SH.o.rem = !SH.o.rem; drawSheet(false); };
/* „An 3 erinnern“: Mitteilung aufs Handy an alle, die noch offen sind (Server Teil 21) */
ACT.remind = async () => { const a = S.tasks.find(x => x.id === SH.o.id); if (!a) return;
  let n; try { n = await rpc('course_task_remind', { p_task: a.id }); }
  catch (e) { say(missing(e) ? 'Erinnern ist auf dem Server noch nicht eingerichtet.' : errText(e)); return; }
  say(n === 1 ? '1 Person erinnert' : n ? `${n} Personen erinnert` : 'Niemand mehr offen'); await refreshCourse(); if (SH.cur === 'task') drawSheet(false); };
ACT.taskDel = () => { SH.o.ask = true; drawSheet(false); };
ACT.taskDel2 = async () => { const a = S.tasks.find(x => x.id === SH.o.id), subs = S.subs.filter(s => s.task_id === SH.o.id);
  await Promise.all(subs.filter(s => s.file_path).map(s => storeDel(s.file_path)));   // Dateien zuerst: ohne Aufgabe darf sie niemand mehr löschen
  await run(() => rpc('course_task_del', { p_id: SH.o.id })); shutAll(); await refreshCourse();
  if (a && !subs.length) say('Aufgabe gelöscht', { zurueck: async () => { await run(() => rpc('course_task_save', { c: S.cur, p_id: null, p_kind: a.kind, p_title: a.title, p_body: a.body || '', p_due: a.due_at }), 'Aufgabe ist wieder da'); refreshCourse(); } });
  else say('Aufgabe gelöscht'); };
ACT.subOpen = el => openSheet('sub', { id: SH.o.id, u: el.dataset.u }, true);
ACT.fbSave = async () => { const o = SH.o, t = ($('#fT') || {}).value || '';
  try { await rpc('course_feedback', { p_task: o.id, p_user: o.u, p_text: t }); }
  catch (e) { say(missing(e) ? 'Rückmelden ist auf dem Server noch nicht eingerichtet.' : errText(e)); return; }
  say(t.trim() ? 'Rückmeldung gesendet' : 'Rückmeldung zurückgenommen'); await refreshCourse(); if (SH.cur === 'sub') { SH.o.fb = t; drawSheet(false); } };
/* ================= Unterlagen ================= */
ACT.openF = el => openFile(el.dataset.p, el.dataset.n);
ACT.upPick = async el => { grabVis(); const v = el.dataset.v, f = await pickFile(v === 'pdf' ? 'application/pdf' : 'image/*', v === 'cam'); if (!f || SH.cur !== 'upload') return;
  if (!/^image\/|pdf/.test(f.type) && !isHeic(f)) return say('Nur PDF und Fotos'); const o = SH.o;
  try { o.file = await shrink(f); } catch (e) { o.file = null; return say(errText(e)); }
  if (o.file.size > 26214400) { o.file = null; return say('Die Datei ist zu groß, höchstens 25 MB'); }
  o.name = (f.name || '').replace(/\.[a-z0-9]{1,5}$/i, '') || (v === 'pdf' ? 'Unterlage' : 'Foto ' + dm(TODAY())); drawSheet(false); };
ACT.upClear = () => { SH.o.file = null; drawSheet(false); };
ACT.upSave = async () => {
  grabVis(); const o = SH.o, f = o.file; if (!f || o.busy) return; const name = (o.name || '').trim(); if (!name) return say('Bitte einen Namen eintragen');
  if (o.vis === 1 && !(o.d >= TODAY())) return say('Bitte ein Datum ab heute wählen');
  o.busy = true; drawSheet(false);
  const path = `${S.cur}/u/${Date.now().toString(36)}-${slug(name)}.${extOf(f)}`;
  try { await storeUp(path, f); await rpc('course_file_add', { c: S.cur, p_name: name, p_path: path, p_size: f.size, p_vis: VIS[o.vis], p_from: o.vis === 1 ? o.d : null }); }
  catch (e) { o.busy = false; if (SH.cur === 'upload') drawSheet(false); say(errText(e)); if (e && e.message !== NO_STORE) storeDel(path); return; }
  shutAll(); say('Hochgeladen'); S.seg.pinn = 1; keep(); await refreshCourse();
};
ACT.docSave = async () => { grabVis(); const o = SH.o; if (o.vis === 1 && !(o.d >= TODAY())) return say('Bitte ein Datum ab heute wählen');
  await run(() => rpc('course_file_set', { p_id: o.id, p_vis: VIS[o.vis], p_from: o.vis === 1 ? o.d : null }), 'Übernommen'); shutAll(); refreshCourse(); };
/* Löschen: der Eintrag sofort, die Datei erst, wenn „Rückgängig“ abgelaufen ist */
ACT.docDel = async () => { const f = S.files.find(x => x.id === SH.o.id); if (!f) return;
  const path = await run(() => rpc('course_file_del', { p_id: f.id })); shutAll(); await refreshCourse();
  let back = false; const t = setTimeout(() => { if (!back) storeDel(path || f.path); }, 9000);
  say('Unterlage gelöscht', { zurueck: async () => { back = true; clearTimeout(t);
    await run(() => rpc('course_file_add', { c: S.cur, p_name: f.name, p_path: f.path, p_size: f.size_bytes, p_vis: f.visibility, p_from: f.visible_from }), 'Unterlage ist wieder da'); refreshCourse(); } }); };
/* ================= Codes mit QR-Code ================= */
ACT.showCode = el => openSheet('code', { id: el.dataset.id });
/* Beitreten per QR-Code: Kamera der App (Android: Qr.kt, Web-App: bridge.js mit jsQR) */
ACT.scan = () => {
  if (!(APP && Android.scanQr)) { say('Die Kamera gibt es in der App. Hier den Code eintippen.'); return; }
  try { Android.scanQr(); } catch (e) { say('Kamera nicht erreichbar'); }
};
window.onQr = t => {
  const m = String(t || '').trim().toUpperCase().match(/^(?:FFLEHRGANG:)?([A-Z0-9]{6})$/);
  if (!m) { say('Das ist kein Lehrgangs-Code'); return; }
  if (MODE !== 'mein' && S.cur) return;   // Lehrerzimmer: nur ohne Lehrgang („Mit Code beitreten“)
  S.joinOpen = true; S.codeTyped = m[1]; render(false); const i = $('#code'); if (i) i.value = m[1]; ACT.codeCheck();
};
/* ================= Lernende: abgeben ================= */
function grabSub() { if (SH.cur !== 'submit') return; const e = $('#sT'); if (e) SH.o.text = e.value; }
ACT.subPick = async el => { grabSub(); const v = el.dataset.v, f = await pickFile(v === 'pdf' ? 'application/pdf' : 'image/*', v === 'cam'); if (!f || SH.cur !== 'submit') return;
  if (!/^image\/|pdf/.test(f.type) && !isHeic(f)) return say('Nur PDF und Fotos'); let s;
  try { s = await shrink(f); } catch (e) { return say(errText(e)); }
  if (s.size > 26214400) return say('Die Datei ist zu groß, höchstens 25 MB'); SH.o.file = s; SH.o.keep = false; drawSheet(false); };
ACT.subClear = () => { grabSub(); SH.o.file = null; SH.o.keep = false; drawSheet(false); };
async function afterSubmit(msg) { shutAll(); say(msg); await loadLearn().catch(() => {}); render(false); }
ACT.subRunde = async () => { const o = SH.o; await run(() => rpc('course_submit', { p_task: o.id, p_body: null, p_file: null })); afterSubmit('Als erledigt gemeldet'); };
ACT.subSave = async () => {
  grabSub(); const o = SH.o, x = S.lk[o.c], a = x && x.tasks.find(t => t.id === o.id); if (!a || o.busy) return;
  const old = mySub(x, a), text = (o.text || '').trim();
  if (!text && !o.file && !(o.keep && old && old.file_path)) return say('Bitte Text schreiben oder eine Datei anhängen');
  o.busy = true; drawSheet(false);
  let path = o.keep && old ? old.file_path || null : null;
  try {
    if (o.file) { path = `${o.c}/a/${a.id}/${me()}/${Date.now().toString(36)}.${extOf(o.file)}`; await storeUp(path, o.file); }
    await rpc('course_submit', { p_task: a.id, p_body: text || null, p_file: path });
  } catch (e) { o.busy = false; if (SH.cur === 'submit') drawSheet(false); say(errText(e)); if (o.file && path && e.message !== NO_STORE) storeDel(path); return; }
  if (old && old.file_path && old.file_path !== path) storeDel(old.file_path);
  afterSubmit(old ? 'Abgabe geändert' : 'Abgegeben');
};

/* ================= Bedienung ================= */
document.addEventListener('click', e => {
  if (Date.now() - SUPPRESS < 350 && e.target.closest('#wkclip')) return;   // nach dem Wischen kein Antippen
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.classList.contains('scrim')) return;
  const f = ACT[el.dataset.a]; if (f) { e.preventDefault(); Promise.resolve(f(el, e)).catch(x => console.warn(x)); }
});
$('#sw .scrim').addEventListener('click', () => shutAll());
document.addEventListener('pointerdown', e => { const f = e.target.closest('.f'); if (f) f.classList.add('down'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => $$('.f.down').forEach(x => x.classList.remove('down')), true));
document.addEventListener('input', e => { if (e.target.id === 'werQ') { SH.o.q = e.target.value; const pos = e.target.selectionStart; drawSheet(false); const i = $('#werQ'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) {} } }
  if (e.target.id === 'qS') { S.qq = e.target.value; qRefresh(); const s = e.target.parentNode, b = $('.clr', s);
    if (S.qq && !b) s.insertAdjacentHTML('beforeend', `<button class="clr f" data-a="qClr" aria-label="Suche leeren">${ic('xmark')}</button>`); else if (!S.qq && b) b.remove(); }
  if (e.target.id === 'qT' && SH.cur === 'qask') qTyped(e.target);
  if (e.target.id === 'aT' && SH.cur === 'frage') { SH.o.draft = e.target.value; const b = $('#aB'); if (b) b.disabled = !e.target.value.trim();
    const q = qOf(), n = $('#aN'); if (q && q.answer && n && !SH.o.notifyTouched) { SH.o.notify = bigChange(q.answer.body, e.target.value); n.classList.toggle('on', SH.o.notify); } }
  if (e.target.id === 'code') { S.codeTyped = e.target.value; if (S.codeInfo) { S.codeInfo = null; const p = e.target.selectionStart; render(false); const i = $('#code'); if (i) { i.focus(); try { i.setSelectionRange(p, p); } catch (x) {} } } } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SH.cur) { e.preventDefault(); closeSheet(); } if (e.key === 'Enter' && e.target.id === 'code') ACT.codeCheck();
  if ((e.key === 'PageDown' || e.key === 'PageUp') && !SH.cur && weekShown() && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); wkChange(e.key === 'PageDown' ? 1 : -1); } });

/* ================= Anschluss an die App ================= */
window.appTheme = t => { document.documentElement.dataset.theme = t || ''; };
window.appInsets = (t, b) => { const r = document.documentElement.style; r.setProperty('--top', t + 'px'); r.setProperty('--bot', b + 'px'); };
window.appBack = () => { if (SH.cur) { closeSheet(); return true; } if (MODE === 'lz' && (S.tab === 5 || S.tab === 6)) { S.tab = 0; keep(); render(true); return true; } return false; };
/* Kalender der App: Lehrgangs-Termin antippen → diese Kopie öffnen (nach dem Laden) */
window.openCopy = id => { const go = () => { if (S.copies.some(k => String(k.id) === String(id))) openSheet('copy', { id: String(id) }); };
  if (S.ready) loadMine().then(() => { render(false); go(); }).catch(go); else setTimeout(() => window.openCopy(id), 300); };
let shownAt = Date.now();
window.appShown = on => { if (!on) annAll(); if (on &&S.ready && Date.now() - shownAt > 20000) { shownAt = Date.now(); reload(false); } };
try { if (APP && Android.theme) window.appTheme(String(Android.theme()).split("'")[0]); } catch (e) {}
document.addEventListener('visibilitychange', () => { if (!document.hidden) window.appShown(true); });
window.addEventListener('pagehide', () => annAll());

/* ================= Test ohne Server (?demo=…, nur zum Ausprobieren in der Vorschau) ================= */
const Demo = (() => {
  if (!DEMO) return null;
  const t = TODAY(), A = n => addD(t, n), R = DEMO;
  const C = { id: 'c1', name: 'FDL 2026/27 Nord', starts_on: A(-40), ends_on: A(150), closed_at: null };
  const role = R === 'leitung' ? 'leitung' : R === 'lehrer' ? 'lehrer' : R === 'lernend' || R === 'wartet' ? 'lernend' : null;
  const P = [{ user_id: 'u-l2', name: 'Petra Lange', role: 'leitung', status: 'aktiv', joined_at: A(-40) }, { user_id: 'u-t1', name: 'Jonas Weber', role: 'lehrer', status: 'aktiv', joined_at: A(-38) },
    ...['Anna Brandt', 'Ben Keller', 'Clara Vogt', 'David Roth', 'Emma Schulz'].map((n, i) => ({ user_id: 'u-s' + i, name: n, role: 'lernend', status: 'aktiv', joined_at: A(-35 + i) })),
    { user_id: 'u-w1', name: 'Nele Hartmann', role: 'lernend', status: 'wartet', joined_at: t }];
  if (role) P.unshift({ user_id: 'u-me', name: 'Test Person', role, status: R === 'wartet' ? 'wartet' : 'aktiv', joined_at: A(-39) });
  const D = { areas: [{ area: 'karten:m4', mode: 'datum', open_on: A(10) }, { area: 'wissen:tm', mode: 'zu' }, { area: 'karten:m10', mode: 'termin', event_id: 'e2' }],
    topics: [{ id: 1, on_date: A(3), title: 'Modul 4: Zugmeldungen', area: 'karten:m4' }, { id: 2, on_date: A(12), title: 'Spurplan: Tasten', area: 'wissen:tm' }],
    events: [{ id: 'e1', for_all: true, kind: 'unterricht', title: 'Signale Wiederholung', on_date: A(2), at_time: '08:00:00', place: 'Raum 2', cancelled_at: null, version: 1 },
      { id: 'e2', for_all: true, kind: 'lek', title: 'LEK 4 · Modul 4', on_date: A(9), at_time: '09:45:00', place: 'Raum 1', cancelled_at: null, version: 1 },
      { id: 'e0', for_all: true, kind: 'unterricht', title: 'Einführung', on_date: A(-20), at_time: null, place: '', cancelled_at: null, version: 1 }],
    /* Wochenplan: Stundenplan dieser und der nächsten Woche (Mo = M(0)) */
    invites: [], log: [{ id: 1, at: new Date().toISOString(), who: 'Petra Lange', by_server: false, kind: 'stoff', txt: 'karten:m4: ab ' + dmy(A(10)) }, { id: 2, at: new Date(Date.now() - 864e5).toISOString(), who: 'Server', by_server: true, kind: 'personen', txt: 'Nele Hartmann möchte beitreten (wartet auf Bestätigung)' }],
    copies: R === 'lernend' ? [{ id: 11, event_id: 'e1', state: 'unberuehrt', kind: 'unterricht', title: 'Signale Wiederholung', on_date: A(2), at_time: '08:00:00', place: 'Raum 2', cancelled: false, teacher_changed: false },
      { id: 12, event_id: 'e2', state: 'geaendert', kind: 'lek', title: 'LEK 4 · Modul 4', on_date: A(8), at_time: '09:45:00', place: 'Raum 1', cancelled: false, teacher_changed: true },
      { id: 13, event_id: 'e3', state: 'ausgeblendet', kind: 'unterricht', title: 'Praxistag', on_date: A(20), at_time: null, place: '', cancelled: false, teacher_changed: false }] : [] };
  const ago = h => new Date(Date.now() - h * 36e5).toISOString(), at = (n, hh) => new Date(`${A(n)}T${hh}:00`).toISOString();
  const M = n => addD(monday(), n), BL = [['08:00', '09:30'], ['09:45', '11:15'], ['11:45', '13:15'], ['13:30', '15:00']];
  let en = 100; const U = (d, b, title, place, kind = 'unterricht', fa = true) => D.events.push({ id: 'w' + (en++), for_all: fa, kind, title, on_date: M(d), at_time: BL[b][0] + ':00', ends_at: BL[b][1] + ':00', place, cancelled_at: null, version: 1 });
  [[0, 0, 'Ril 408 – Zugfahrten im Bahnhof', 'Raum 2.14'], [0, 1, 'Ril 408 – Zugmeldungen', 'Raum 2.14'], [0, 2, 'Spurplan-Stellwerk: Fahrstraßen', 'Simulator'],
    [1, 0, 'Signale – Hauptsignale und Ersatzsignal', 'Raum 2.14'], [1, 1, 'Signale – Zusatzsignale', 'Raum 2.14'], [1, 2, 'Befehle 1 bis 14 – Anwendung', 'Raum 2.14'], [1, 3, 'Übung: Befehle ausfüllen', 'Raum 2.14'],
    [2, 0, 'Signale – Wiederholung', 'Raum 2.14'], [2, 1, 'Störungen am Bahnübergang', 'Raum 2.14'], [2, 2, 'Simulator: Störfälle', 'Simulator'],
    [3, 1, 'Rangieren – Grundlagen', 'Raum 2.14'], [3, 2, 'Zugmeldeverfahren – Rückmeldung', 'Raum 2.14'], [4, 2, 'Ril 408 – Zugfolge im Bahnhof', 'Raum 2.14'], [4, 1, 'Besprechung der Woche', 'Raum 2.14'],
    [7, 0, 'Befehle – Wiederholung', 'Raum 2.14'], [7, 1, 'Zugmeldeverfahren – Sonderfälle', 'Raum 2.14'], [8, 0, 'Fragestunde', 'Raum 2.14'], [9, 2, 'Simulator: Rangieren', 'Simulator']].forEach(x => U(...x));
  U(3, 0, 'LEK 5 – Signale und Befehle', 'Raum 2.14', 'lek'); U(3, 3, 'Lehrerbesprechung', 'Raum 1.05', 'sonstiges', false); U(10, 0, 'Schriftliche Prüfung', 'Raum 1.02', 'pruefung');
  D.events[D.events.length - 1].ends_at = '11:00:00';
  D.events.push({ id: 'w99', for_all: true, kind: 'sonstiges', title: 'Besichtigung Stellwerk Hauptbahnhof', on_date: M(4), at_time: '13:30:00', ends_at: null, place: 'Haupteingang', cancelled_at: null, version: 1 });
  /* Fragen (Teil 22): wie course_question_list sie liefert; anonym = Name nie heraus */
  const LS = ['u-s0', 'u-s1', 'u-s2', 'u-s3', 'u-s4'], me0 = role === 'lernend' ? 'u-me' : 'u-s3';
  D.qs = [[1, 'pruefung', 'Welche Hilfsmittel dürfen wir in der LEK 5 benutzen?', 'u-s0', false, 72, true], [2, 'pruefung', 'Kommen in der LEK 5 auch Befehle dran oder nur Signale?', 'u-s2', true, 96, true],
    [3, 'zugmeldungen', 'Was ist der Unterschied zwischen Anbieten und Annehmen?', 'u-s1', false, 190], [4, 'zugmeldungen', 'Gibt es für die Rückmeldung einen festen Wortlaut, den wir auswendig können müssen?', 'u-s3', false, 120],
    [5, 'signale', 'Zs 1 und Zs 7: Woran erkenne ich, wann der Fahrdienstleiter welches Signal gibt?', me0, false, 26], [6, 'befehle', 'Muss ich bei Befehl 12 die Uhrzeit selbst eintragen oder macht das der Triebfahrzeugführer?', 'u-s4', true, 22],
    [7, 'bahnuebergaenge', 'Was ist der erste Schritt, wenn ein Bahnübergang als gestört gemeldet wird?', 'u-s1', false, 3], [8, 'stellwerk', 'Warum lässt sich im Simulator die Fahrstraße nicht auflösen, obwohl der Zug durch ist?', 'u-s0', false, 140]]
    .map(([id, area, body, u, anon, h, pin]) => ({ id, area, body, user_id: u, anon, pinned: !!pin, merged_into: null, created_at: ago(h) }));
  D.qs.push({ id: 9, area: 'befehle', body: 'Ist Befehl 12 auch Stoff der LEK 5?', user_id: 'u-s3', anon: false, pinned: false, merged_into: 2, created_at: ago(80) });
  D.ans = { 1: { body: 'Keine. Unterlagen, Handy und Uhr mit Bildschirm bleiben in der Tasche. Einen Stift bitte selbst mitbringen.', author: 'u-l2', created_at: ago(50), edited_at: null },
    2: { body: 'Beides: Signale nach Ril 301 und die Befehle 1 bis 14. Rangieren kommt in der LEK 6.', author: 'u-t1', created_at: ago(70), edited_at: null },
    3: { body: 'Mit dem Anbieten fragst du den Nachbar-Fahrdienstleiter, ob du den Zug schicken darfst. Mit dem Annehmen sagt er, dass der Zug kommen darf.', author: 'u-l2', created_at: ago(170), edited_at: ago(150) },
    4: { body: 'Ja. Der Wortlaut steht unter Karten, Art „Wortlaut“, Karte „Rückmeldung“. Genau so wird er in der Prüfung erwartet.', author: 'u-t1', created_at: ago(100), edited_at: null } };
  D.votes = []; [[1, 4], [2, 5], [3, 2], [4, 3], [5, 2], [6, 3], [7, 1], [8, 2]].forEach(([q, n]) => LS.filter(u => u !== D.qs.find(x => x.id === q).user_id).slice(0, n).forEach(u => D.votes.push({ q, u, via: null })));
  if (role === 'lernend') D.votes.push({ q: 4, u: 'u-me', via: null });
  const nm = u => (P.find(p => p.user_id === u) || {}).name || null, qn = q => D.votes.filter(v => v.q === q).length, findQ = id => { const q = D.qs.find(x => x.id === +id); if (!q) throw new Error('Frage nicht gefunden'); return q; };
  const no22 = () => { if (Q.get('ohne22')) throw fail('Could not find the function public.x in the schema cache', { status: 404 }); };
  D.posts = [{ id: 1, author: 'u-l2', body: 'Am Freitag beginnt der Unterricht erst um 09:45. Bitte Spurplan-Mappe mitbringen.', pinned: true, to_role: 'alle', created_at: ago(20), edited_at: null, deleted: false },
    { id: 2, author: 'u-t1', body: 'Die Folien zu Modul 4 liegen unter Unterlagen.', pinned: false, to_role: 'alle', created_at: ago(50), edited_at: null, deleted: false },
    { id: 3, author: 'u-l2', body: 'Wer übernimmt am Montag die Vertretung in Raum 2?', pinned: false, to_role: 'lehrer', created_at: ago(70), edited_at: null, deleted: false }];
  D.reads = [{ post_id: 3 }]; D.readN = { 1: 4, 2: 3, 3: 1 };
  D.tasks = [{ id: 't1', kind: 'abgabe', title: 'Räumungsprüfung: Meldungen aufschreiben', body: 'Schreib die Meldungen auf und lade ein Foto davon hoch.', due_at: at(3, '12:00'), created_at: ago(30), remind: true, reminded_at: null },
    { id: 't2', kind: 'runde', title: 'Kartenrunde Modul 3', body: '', due_at: at(1, '20:00'), created_at: ago(60), deck: 'karten:m3' },
    { id: 't0', kind: 'abgabe', title: 'Bahnhofsbuch: Fragen', body: '', due_at: at(-6, '12:00'), created_at: ago(300) }];
  D.subs = [{ task_id: 't1', user_id: 'u-s0', done_at: ago(5), body: 'Zugmeldung: „Darf Zug 12345 kommen?“ – „Ja, Zug 12345 darf kommen.“', file_path: 'c1/a/t1/u-s0/a.jpg', feedback: null, feedback_at: null },
    { task_id: 't1', user_id: 'u-s2', done_at: ago(2), body: '', file_path: 'c1/a/t1/u-s2/b.pdf', feedback: 'Gut, bei Meldung 3 fehlt die Uhrzeit.', feedback_at: ago(1) },
    ...['u-s0', 'u-s1', 'u-s3'].map(u => ({ task_id: 't2', user_id: u, done_at: ago(8), body: null, file_path: null, feedback: null, feedback_at: null })),
    ...['u-s0', 'u-s1', 'u-s2', 'u-s3', 'u-s4'].map(u => ({ task_id: 't0', user_id: u, done_at: ago(200), body: 'Erledigt', file_path: null, feedback: null, feedback_at: null }))];
  if (R === 'lernend') D.subs.push({ task_id: 't0', user_id: 'u-me', done_at: ago(190), body: 'Antworten siehe Foto', file_path: 'c1/a/t0/u-me/c.jpg', feedback: 'Vollständig, danke.', feedback_at: ago(150) });
  D.files = [{ id: 'f1', name: 'Modul 4 – Folien', path: 'c1/u/m4.pdf', size_bytes: 2400000, visibility: 'alle', visible_from: null, created_at: ago(48) },
    { id: 'f2', name: 'Spurplan Kleinstadt', path: 'c1/u/sp.jpg', size_bytes: 820000, visibility: 'datum', visible_from: A(5), created_at: ago(24) },
    { id: 'f3', name: 'Lösungen LEK 3', path: 'c1/u/lek3.pdf', size_bytes: 310000, visibility: 'lehrer', visible_from: null, created_at: ago(10) }];
  let joined = R !== 'ohne';
  const mine = () => { const m = P.find(p => p.user_id === 'u-me'); return joined && m ? [{ course_id: C.id, name: C.name, starts_on: C.starts_on, ends_on: C.ends_on, state: 'laufend', role: m.role, status: m.status }] : []; };
  const F = {
    my_state: () => ({ is_admin: R === 'admin' }), my_courses: mine, admin_courses: () => [{ course_id: C.id, name: C.name, starts_on: C.starts_on, ends_on: C.ends_on, state: 'laufend', leads: 1, staff: 1, learners: 5, waiting: 1 }],
    course_people: () => P, course_log_list: () => D.log, course_event_reach: () => ({ total: 5, in_calendar: 4, changed: 1, hidden: 1 }),
    course_confirm: a => { const p = P.find(x => x.user_id === a.u); if (a.ok) p.status = 'aktiv'; else P.splice(P.indexOf(p), 1); },
    course_areas_set: a => { a.p.forEach(x => { const i = D.areas.findIndex(z => z.area === x.area); const v = { area: x.area, mode: x.mode, open_on: x.open_on || null, event_id: x.event_id || null }; if (i >= 0) D.areas[i] = v; else D.areas.push(v); }); return a.p.length; },
    course_topic_save: a => { if (a.p_id) Object.assign(D.topics.find(x => x.id === a.p_id), { on_date: a.p_date, title: a.p_title, area: a.p_area }); else D.topics.push({ id: Date.now(), on_date: a.p_date, title: a.p_title, area: a.p_area }); },
    course_topic_del: a => { D.topics = D.topics.filter(x => !a.p_ids.includes(x.id)); },
    course_topics_import: a => a.p.map((x, i) => { const id = Date.now() + i; D.topics.push({ id, on_date: x.on_date, title: x.title, area: x.area }); return id; }),
    course_event_save: a => { if (a.p_id) { Object.assign(D.events.find(x => x.id === a.p_id), { kind: a.p_kind, title: a.p_title, on_date: a.p_date, at_time: a.p_time, place: a.p_place }); return a.p_id; } const id = 'e' + Date.now(); D.events.push({ id, for_all: a.p_for_all, kind: a.p_kind, title: a.p_title, on_date: a.p_date, at_time: a.p_time, place: a.p_place, cancelled_at: null }); return id; },
    course_event_cancel: a => { D.events.find(x => x.id === a.p_id).cancelled_at = a.p_cancel ? new Date().toISOString() : null; },
    course_event_delete: a => { const i = D.events.findIndex(x => x.id === a.p_id); if (i < 0) throw new Error('Termin nicht gefunden'); D.trash = D.trash || {}; D.trash[a.p_id] = D.events.splice(i, 1)[0]; },
    course_event_restore: a => { const e = (D.trash || {})[a.p_id]; if (!e) throw new Error('Der Termin lässt sich nicht mehr zurückholen'); D.events.push(e); delete D.trash[a.p_id]; },
    course_invite_create: a => { const code = 'K7M' + Math.random().toString(36).slice(2, 5).toUpperCase().replace(/[01IO]/g, 'X'); D.invites.unshift({ id: Date.now(), code, kind: a.p_kind, member_until: a.p_until, max_uses: a.p_uses, uses: 0, expires_at: new Date(Date.now() + 1728e5).toISOString() }); return code; },
    course_invite_revoke: a => { D.invites = D.invites.filter(x => x.id !== a.p_id); },
    course_remove_member: a => { P.splice(P.findIndex(x => x.user_id === a.u), 1); }, course_add_lead: a => { P.find(x => x.user_id === a.u).role = 'leitung'; },
    course_extend: a => { C.ends_on = a.p_end; }, course_leave: () => { joined = false; const i = P.findIndex(p => p.user_id === 'u-me'); if (i >= 0) P.splice(i, 1); }, course_step_down: () => {},
    course_by_code: a => a.p_code === 'TEST42' ? { ok: true, name: C.name, starts_on: C.starts_on, ends_on: C.ends_on, kind: 'lernend' } : { ok: false, error: 'Code ungültig oder abgelaufen' },
    course_join: () => { joined = true; P.unshift({ user_id: 'u-me', name: 'Test Person', role: 'lernend', status: 'wartet', joined_at: t }); return { ok: true, course_id: C.id, name: C.name, role: 'lernend', status: 'wartet' }; },
    copy_take: a => { const k = D.copies.find(x => x.id === a.p_copy); Object.assign(k, { state: 'unberuehrt', teacher_changed: false }); if (k.id === 12) k.on_date = A(9); },
    copy_keep: a => { D.copies.find(x => x.id === a.p_copy).teacher_changed = false; }, copy_hide: a => { D.copies.find(x => x.id === a.p_copy).state = 'ausgeblendet'; },
    copy_edit: a => { Object.assign(D.copies.find(x => x.id === a.p_copy), { title: a.p_title, on_date: a.p_date, at_time: a.p_time, place: a.p_place, state: 'geaendert', teacher_changed: false }); },
    admin_users: () => [{ id: 'u-x1', first_name: 'Karl', last_name: 'Neumann', role: 'teacher' }, { id: 'u-x2', first_name: 'Lea', last_name: 'Fischer' }],
    admin_set_lead: () => {}, admin_create_course: a => { D.created = a; return C.id; }, admin_unset_lead: () => {},
    /* Teil 26: ?demo=lehrerohne = Lehrkraft (Haken) ohne Lehrgang · &ohne26=1 = Teil 26 fehlt auf dem Server */
    my_teacher: () => { if (Q.get('ohne26')) throw fail('Could not find the function public.my_teacher in the schema cache', { status: 404 });
      return { teacher: !!role && role !== 'lernend' || R === 'lehrerohne', flag: R === 'lehrerohne', can_create: R === 'lehrerohne' || R === 'leitung' || R === 'lehrer' }; },
    course_create_own: a => { if (Q.get('ohne26')) throw fail('Could not find the function public.course_create_own in the schema cache', { status: 404 });
      D.created = a; if (!P.some(p => p.user_id === 'u-me')) { joined = true; P.unshift({ user_id: 'u-me', name: 'Test Person', role: 'leitung', status: 'aktiv', joined_at: t }); Object.assign(C, { name: a.p_name, starts_on: a.p_start, ends_on: a.p_end }); }
      return C.id; },
    /* Pinnwand */
    course_post_save: a => { if (a.p_id) { Object.assign(D.posts.find(x => x.id === a.p_id), { body: a.p_body, pinned: a.p_pinned, to_role: a.p_to, edited_at: new Date().toISOString() }); return a.p_id; }
      const id = Date.now(); D.posts.push({ id, author: 'u-me', body: a.p_body, pinned: !!a.p_pinned, to_role: a.p_to, created_at: new Date().toISOString(), edited_at: null, deleted: false }); D.readN[id] = 0; return id; },
    course_post_pin: a => { D.posts.find(x => x.id === a.p_id).pinned = a.p_pinned; },
    course_post_del: a => { D.posts.find(x => x.id === a.p_id).deleted = true; }, course_post_restore: a => { D.posts.find(x => x.id === a.p_id).deleted = false; },
    course_post_read: a => { if (!D.reads.some(r => r.post_id === a.p_id)) D.reads.push({ post_id: a.p_id }); },
    course_post_counts: () => D.posts.filter(p => !p.deleted).map(p => ({ post_id: p.id, reads: D.readN[p.id] || 0, readers: p.to_role === 'lehrer' ? 2 : 7 })),
    /* Aufgaben */
    course_task_save: a => { if (a.p_id) { Object.assign(D.tasks.find(x => x.id === a.p_id), { kind: a.p_kind, title: a.p_title, body: a.p_body, due_at: a.p_due }); return a.p_id; }
      const id = 't' + Date.now(); D.tasks.push({ id, kind: a.p_kind, title: a.p_title, body: a.p_body, due_at: a.p_due, created_at: new Date().toISOString() }); return id; },
    course_task_del: a => { D.tasks = D.tasks.filter(x => x.id !== a.p_id); D.subs = D.subs.filter(s => s.task_id !== a.p_id); },
    course_submit: a => { const k = D.tasks.find(x => x.id === a.p_task), s = D.subs.find(x => x.task_id === a.p_task && x.user_id === 'u-me'), v = { task_id: a.p_task, user_id: 'u-me', done_at: new Date().toISOString(), body: k.kind === 'abgabe' ? a.p_body : null, file_path: k.kind === 'abgabe' ? a.p_file : null, feedback: s ? s.feedback : null, feedback_at: s ? s.feedback_at : null };
      if (s) Object.assign(s, v); else D.subs.push(v); },
    course_feedback: a => { const s = D.subs.find(x => x.task_id === a.p_task && x.user_id === a.p_user), v = (a.p_text || '').trim() || null; s.feedback = v; s.feedback_at = v ? new Date().toISOString() : null; },
    /* Unterlagen, Klassenstand */
    course_file_add: a => { const id = 'f' + Date.now(); D.files.unshift({ id, name: a.p_name, path: a.p_path, size_bytes: a.p_size, visibility: a.p_vis, visible_from: a.p_from, created_at: new Date().toISOString() }); return id; },
    course_file_set: a => { Object.assign(D.files.find(x => x.id === a.p_id), { visibility: a.p_vis, visible_from: a.p_vis === 'datum' ? a.p_from : null }); },
    course_file_del: a => { const f = D.files.find(x => x.id === a.p_id); D.files = D.files.filter(x => x !== f); return f && f.path; },
    course_class_stats: () => ({ enough: true, learners: 5, counted: 5, active_week: 4, avg_week_min: 42, sum_week_min: 210 }),
    /* Chat im Lehrgang, Erinnern, Lehrerzimmer-Chat (Teil 21) – Clara hat „Lehrgang ohne Anfrage“ aus */
    course_chat_people: () => P.filter(p => p.status === 'aktiv' && p.user_id !== 'u-me' && p.user_id !== 'u-s2').map(p => ({ user_id: p.user_id, name: p.name, avatar_path: null, role: p.role })),
    start_dm: () => '00000000-0000-4000-8000-000000000001', course_staff_chat: () => '00000000-0000-4000-8000-000000000002', create_group2: () => '00000000-0000-4000-8000-000000000003',
    course_task_save2: a => { const id = F.course_task_save(a); Object.assign(D.tasks.find(x => x.id === id), { remind: a.p_remind, deck: a.p_kind === 'runde' ? a.p_deck : null }); return id; },
    course_share_state: () => ({ on: !!D.share }), course_share_cards: a => { D.share = a.p !== null; },
    /* Wochenplan + Fragen (Teil 22) */
    course_event_end: a => { no22(); D.events.find(x => x.id === a.p_id).ends_at = a.p_end ? a.p_end + ':00' : null; },
    course_question_list: () => { no22(); const st = role !== 'lernend';
      return D.qs.filter(q => !q.merged_into).map(q => { const an = D.ans[q.id];
        return { id: q.id, area: q.area, body: q.body, anon: q.anon, mine: q.user_id === 'u-me', author: q.anon ? null : nm(q.user_id), created_at: q.created_at, pinned: q.pinned,
          votes: qn(q.id), me_too: D.votes.some(v => v.q === q.id && v.u === 'u-me'),
          answer: an ? { body: an.body, by: nm(an.author) || 'Lehrkraft', at: an.created_at, edited_at: an.edited_at } : null,
          merged: D.qs.filter(m => m.merged_into === q.id).map(m => ({ id: m.id, body: m.body, author: m.anon || !st ? null : nm(m.user_id) })) }; }); },
    course_question_ask: a => { no22(); if (role !== 'lernend') throw new Error('Fragen stellen dürfen Lernende des Lehrgangs'); const v = (a.p_body || '').trim(); if (v.length < 10) throw new Error('Bitte die Frage etwas genauer schreiben');
      const id = Math.max(...D.qs.map(q => q.id)) + 1; D.qs.push({ id, area: a.p_area, body: v, user_id: 'u-me', anon: !!a.p_anon, pinned: false, merged_into: null, created_at: new Date().toISOString() }); return id; },
    course_question_del: a => { no22(); const q = findQ(a.p_q); if (q.user_id !== 'u-me') throw new Error('Zurückziehen kann nur, wer gefragt hat'); D.qs = D.qs.filter(x => x !== q); D.votes = D.votes.filter(v => v.q !== q.id); },
    course_question_vote: a => { no22(); let q = findQ(a.p_q); if (q.merged_into) q = findQ(q.merged_into); if (q.user_id === 'u-me') throw new Error('Das ist deine eigene Frage');
      D.votes = D.votes.filter(v => !(v.q === q.id && v.u === 'u-me')); if (a.p_on) D.votes.push({ q: q.id, u: 'u-me', via: null }); return qn(q.id); },
    course_answer_save: a => { no22(); const q = findQ(a.p_q), o = D.ans[q.id]; if (!o || o.body !== a.p_body) (D.notes = D.notes || []).push({ q: q.id, kind: o ? 'geändert' : 'neu', alt: true }); if (o) { o.body = a.p_body; o.edited_at = new Date().toISOString(); } else D.ans[q.id] = { body: a.p_body, author: 'u-me', created_at: new Date().toISOString(), edited_at: null }; },
    course_answer_del: a => { no22(); delete D.ans[+a.p_q]; },
    /* Teil 23: still speichern, Mitteilung getrennt (D.notes zeigt im Test, was verschickt wurde) */
    course_answer_set: a => { no22(); if (Q.get('ohne23')) throw fail('Could not find the function public.course_answer_set in the schema cache', { status: 404 });
      const q = findQ(a.p_q), o = D.ans[q.id]; if (o) { o.body = a.p_body; o.edited_at = a.p_undo ? a.p_edited : new Date().toISOString(); } else D.ans[q.id] = { body: a.p_body, author: 'u-me', created_at: new Date().toISOString(), edited_at: null }; },
    course_answer_announce: a => { if (!D.ans[+a.p_q]) return false; (D.notes = D.notes || []).push({ q: +a.p_q, kind: a.p_new ? 'neu' : 'geändert' }); return true; },
    course_question_pin: a => { no22(); findQ(a.p_q).pinned = !!a.p_on; },
    course_question_area: a => { no22(); findQ(a.p_q).area = a.p_area; },
    course_question_merge: a => { no22(); const s = findQ(a.p_src), d = findQ(a.p_dst);
      D.votes.filter(v => v.q === s.id && v.u !== d.user_id && !D.votes.some(w => w.q === d.id && w.u === v.u)).forEach(v => D.votes.push({ q: d.id, u: v.u, via: s.id }));
      if (s.user_id !== d.user_id && !D.votes.some(w => w.q === d.id && w.u === s.user_id)) D.votes.push({ q: d.id, u: s.user_id, via: s.id });
      D.qs.forEach(m => { if (m.merged_into === s.id) m.merged_into = d.id; }); s.merged_into = d.id; if (s.pinned) { d.pinned = true; s.pinned = false; } return qn(d.id); },
    course_question_unmerge: a => { no22(); const s = findQ(a.p_src); D.votes = D.votes.filter(v => v.via !== s.id); s.merged_into = null; },
    course_card_stats: () => ({ enough: true, sharers: 6, decks: [{ deck: 'Modul 4', weak_users: 4 }, { deck: 'Modul 3', weak_users: 2 }, { deck: 'Modul 1 & 2', weak_users: 1 }],
      weakest: [{ deck: 'Modul 4', q: 'Wann ist eine Zugmeldung abzugeben?', n: 4 }, { deck: 'Modul 4', q: 'Wie lautet die Rückmeldung bei Zugschluss?', n: 3 }, { deck: 'Modul 3', q: 'Was regelt die Fahrordnung?', n: 2 }] }),
    course_task_remind: a => { const k = D.tasks.find(x => x.id === a.p_task); if (k.reminded_at && Date.now() - new Date(k.reminded_at) < 216e5) throw new Error('Schon erinnert');
      k.reminded_at = new Date().toISOString(); const L = P.filter(p => p.role === 'lernend' && p.status === 'aktiv'); return L.filter(p => !D.subs.some(s => s.task_id === k.id && s.user_id === p.user_id)).length; }
  };
  /* eigener Kalender (Vorschau ohne App): wie Android.cal() */
  const own = () => [{ id: 1, type: 'own', date: M(2), time: '15:30', end: '16:30', title: 'Signalbilder üben', loc: 'zu Hause' },
    { id: 2, type: 'own', date: M(5), time: '10:00', end: '12:00', title: 'Lerngruppe Prüfungsvorbereitung', loc: 'Bibliothek' },
    { id: 3, type: 'lg', date: M(1), time: '08:00', title: 'Kopie (bleibt außen vor)' }];
  return { own, D, async api(path, method, body) {   // D nur zum Nachsehen beim Testen (Demo-Daten)
    await new Promise(r => setTimeout(r, 120));
    if (Q.get('ohne22') && /ends_at/.test(path)) throw fail('column course_events.ends_at does not exist', { status: 400 });
    if (path.startsWith('rpc/')) { const f = F[path.slice(4)]; if (!f) throw fail('Demo: ' + path); const r = f(body || {}); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }
    const tb = path.split('?')[0], m = { course_areas: D.areas, course_topics: D.topics, course_events: D.events, course_invites: D.invites, calendar_copies: D.copies }[tb];
    if (tb === 'course_events' && path.includes('id=in.')) return JSON.parse(JSON.stringify(D.events));
    const staff = role !== 'lernend', cp = x => JSON.parse(JSON.stringify(x));
    if (tb === 'course_posts') return cp(D.posts.filter(p => !p.deleted && (staff || p.to_role === 'alle')).sort((a, b) => (b.pinned - a.pinned) || b.created_at.localeCompare(a.created_at)));
    if (tb === 'course_post_reads') return cp(D.reads);
    if (tb === 'profiles') return [{ teacher: R === 'lehrerohne' || R === 'lehrer' }];
    if (tb === 'course_tasks') return cp(D.tasks.slice().sort((a, b) => (a.due_at || '9').localeCompare(b.due_at || '9')));
    if (tb === 'course_submissions') return cp(D.subs.filter(s => staff || s.user_id === 'u-me'));
    if (tb === 'course_files') return cp(D.files.filter(f => staff || f.visibility === 'alle' || (f.visibility === 'datum' && f.visible_from <= t)));
    return JSON.parse(JSON.stringify(m || []));
  } };
})();

/* ================= Start ================= */
render(false);
reload(true).then(() => { const c = Q.get('c'); if (MODE === 'mein' && c) setTimeout(() => { if (S.copies.some(k => String(k.id) === c)) openSheet('copy', { id: c }); }, 350); });
