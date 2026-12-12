const V = '32aaed2af36a';   // von werkzeuge\web_sw.ps1 geschrieben
/* Offline-Betrieb der Web-App: das Grundgerüst (sw-files.json) wird beim Installieren gespeichert,
   Bilder und Anlagen-Seiten beim ersten Ansehen. Der Chat (Supabase) geht immer direkt ins Internet. */
'use strict';
const SHELL = 'ff-shell-' + V, MEDIA = 'ff-media';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const list = await (await fetch('sw-files.json', { cache: 'no-store' })).json();
    const c = await caches.open(SHELL);
    /* einzeln holen: eine fehlende Datei soll nicht alles verhindern; immer frisch vom Server.
       Höchstens 4 gleichzeitig – sonst bremsen 300 Downloads auf dem Handy den ersten Start aus. */
    const todo = ['./'].concat(list);
    const worker = async () => { for (let u; (u = todo.shift());) { try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) await c.put(u, r); } catch (err) { } } };
    await Promise.all([worker(), worker(), worker(), worker()]);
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
  e.respondWith((async () => {
    /* Seitenaufruf (auch mit #… oder ?…): immer die gespeicherte Startseite */
    if (req.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname)) {
      const hit = await caches.match('./', { cacheName: SHELL });
      if (hit) return hit;
    }
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      /* Bilder, Seiten, Emojis: für später merken */
      if (r.ok && /\.(png|jpe?g|webp|gif|svg|json|mp3|m4a|woff2?)$/i.test(url.pathname)) { const c = await caches.open(MEDIA); c.put(req, r.clone()); }
      return r;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

/* Echtes Push vom Server (Teil 9, 10.12.2026): auch wenn die App ganz zu ist.
   Immer eine Mitteilung zeigen: Safari (iPhone) entzieht das Abo, wenn ein Push still bleibt. Ist die App offen,
   schickt der Server ohnehin nichts (push_alive) – höchstens im Übergang ersetzt sie das Banner (gleicher „tag“). */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    await self.registration.showNotification(d.title || 'Fahrt frei', { body: d.body || 'Neue Nachricht', tag: 'chat-' + (d.id || ''), renotify: true,
      icon: 'img/icon-192.png', badge: 'img/icon-192.png', data: { chat: d.id || '' } });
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
