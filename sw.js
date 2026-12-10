const V = 'fbde7623675d';   // von werkzeuge\web_sw.ps1 geschrieben
/* Offline-Betrieb der Web-App: das Grundgerüst (sw-files.json) wird beim Installieren gespeichert,
   Bilder und Anlagen-Seiten beim ersten Ansehen. Der Chat (Supabase) geht immer direkt ins Internet. */
'use strict';
const SHELL = 'ff-shell-' + V, MEDIA = 'ff-media';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const list = await (await fetch('sw-files.json', { cache: 'no-store' })).json();
    const c = await caches.open(SHELL);
    /* einzeln holen: eine fehlende Datei soll nicht alles verhindern; immer frisch vom Server */
    await Promise.all(['./'].concat(list).map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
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
