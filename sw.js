const V = 'd2890f8c2f20';   // von werkzeuge\web_sw.ps1 geschrieben
/* Offline-Betrieb der Web-App: das Grundgerüst (sw-files.json) wird beim Installieren gespeichert,
   Bilder und Anlagen-Seiten beim ersten Ansehen. Der Chat (Supabase) geht immer direkt ins Internet. */
'use strict';
const SHELL = 'ff-shell-' + V, MEDIA = 'ff-media';
/* Inhalts-Pakete des Lehrgangs (pakete.js, Schritt 2): Dateien unter data/ kommen aus dem Paket, wenn es eins mit gültigem
   Leihschlüssel gibt – sonst wie bisher. Fehlt pakete.js oder geht etwas schief, läuft alles wie vorher. */
let PK = null;
try { importScripts('pakete.js'); self.Pakete.setup({ flavor: 'w' }); PK = self.Pakete.load().catch(() => { }); } catch (err) { PK = null; }

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const list = await (await fetch('sw-files.json', { cache: 'no-store' })).json();
    const c = await caches.open(SHELL);
    /* einzeln holen: eine fehlende Datei soll nicht alles verhindern; immer frisch vom Server.
       Höchstens 4 gleichzeitig – sonst bremsen 300 Downloads auf dem Handy den ersten Start aus. */
    const todo = ['./'].concat(list);
    const fehlt = [];
    const worker = async () => { for (let u; (u = todo.shift());) { let ok = false; try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) { await c.put(u, r); ok = true; } } catch (err) { } if (!ok) fehlt.push(u); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    /* Fehlt ein Teil des Programms (Startseite, Skript, Stil), nicht umsteigen: die alte, vollständige Fassung bleibt,
       der Browser versucht es später nochmal – sonst öffnete die App ohne Netz leer (15.12.2026) */
    const kern = fehlt.filter(u => u === './' || /\.(js|css|html)$/.test(u));
    if (kern.length) { await caches.delete(SHELL); throw new Error('Update unvollständig: ' + kern.slice(0, 3).join(', ')); }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ff-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // Chat-Server, Uploads: nicht anfassen
  if (url.pathname.endsWith('/sw-files.json')) return;
  // Update-Info immer frisch vom Server (sonst merkt sich der Speicher die alte Liste „Neu“ für immer – 12.12.2026)
  if (url.pathname.endsWith('/version.json')) return;
  /* Eigene PDFs (eigene-pdfs.js): Text und Seitenbilder liegen nur auf dem Gerät (IndexedDB „ff-own“) */
  const own = url.pathname.match(/\/data\/(?:own\/(own\w+)\.js|anl\/(own\w+)\/p(\d+)\.jpg|hd\/(own\w+)\/(\d+)\/(\d+)\.jpg)$/);
  if (own) { e.respondWith(ownFile(own)); return; }
  e.respondWith((async () => {
    /* Inhalts-Paket (vor dem Speicher: sonst käme die eingebaute Datei) */
    if (PK && url.pathname.includes('/data/')) { try { await PK; const pk = await self.Pakete.respond(url.pathname); if (pk) return pk; } catch (err) { } }
    /* Seitenaufruf (auch mit #… oder ?…): immer die gespeicherte Startseite */
    if (req.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname)) {
      const hit = await caches.match('./', { cacheName: SHELL });
      if (hit) return hit;
    }
    // erst die aktuelle Fassung, dann die gemerkten Bilder – sonst verdeckte eine alte gemerkte Datei die neue für immer
    const hit = await caches.match(req, { cacheName: SHELL, ignoreSearch: true }) || await caches.match(req, { cacheName: MEDIA, ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      /* Bilder, Seiten, Emojis: für später merken */
      if (r.ok && /\.(png|jpe?g|webp|gif|svg|json|mp3|m4a|woff2?|mjs|wasm|onnx)$|\/ocr\//i.test(url.pathname)) { const k = r.clone(); e.waitUntil(caches.open(MEDIA).then(c => c.put(req, k)).catch(() => { })); }
      return r;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

function ownGet(key) {
  return new Promise((ok) => {
    const r = indexedDB.open('ff-own', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blob');
    r.onerror = () => ok(null);
    r.onsuccess = () => { try { const q = r.result.transaction('blob').objectStore('blob').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (err) { ok(null); } };
  });
}
async function ownFile(m) {
  // m[1]: Text · m[2],m[3]: Seite (Übersicht) · m[4],m[5],m[6]: Seite in gewünschter Breite
  const key = m[1] ? 'js/' + m[1] : m[2] ? `img/${m[2]}/${+m[3]}/s` : `img/${m[4]}/${+m[5]}/${+m[6] > 500 ? 'l' : 's'}`;
  const v = await ownGet(key);
  if (v == null) return new Response('', { status: 404 });
  return new Response(v, { headers: { 'Content-Type': m[1] ? 'text/javascript; charset=utf-8' : 'image/jpeg', 'Cache-Control': 'no-store' } });
}

/* Echtes Push vom Server (Teil 9, 10.12.2026): auch wenn die App ganz zu ist.
   Immer eine Mitteilung zeigen: Safari (iPhone) entzieht das Abo, wenn ein Push still bleibt. Ist die App offen,
   schickt der Server ohnehin nichts (push_alive) – höchstens im Übergang ersetzt sie das Banner (gleicher „tag“). */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    // App gerade sichtbar: lautlos zeigen und gleich wieder wegnehmen – die Nachricht steht schon im Chat bzw. im Banner der App
    const da = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).some(c => c.visibilityState === 'visible'), tag = 'chat-' + (d.id || '');
    await self.registration.showNotification(d.title || 'Fahrt frei', { body: d.body || 'Neue Nachricht', tag, renotify: !da, silent: da,
      icon: 'img/icon-192.png', badge: 'img/icon-192.png', data: { chat: d.id || '' } });
    if (da) (await self.registration.getNotifications({ tag })).forEach(n => n.close());
  })());
});

/* Mitteilung „Neue Nachricht" antippen: App nach vorn holen und den Chat öffnen (sheet.js chatBanner, 10.12.2026) */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const chat = (e.notification.data || {}).chat || '';
  e.waitUntil((async () => {
    // nur das Hauptfenster – das Chat-iframe zählt auch als „Fenster“, hört aber nicht auf openChat
    const all = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.frameType !== 'nested' && !/\/chat\//.test(new URL(c.url).pathname));
    for (const c of all) { try { await c.focus(); c.postMessage({ openChat: chat }); return; } catch (err) { } }
    await self.clients.openWindow('./#chat' + (chat ? '=' + encodeURIComponent(chat) : ''));
  })());
});
