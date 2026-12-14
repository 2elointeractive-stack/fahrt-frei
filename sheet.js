/* Ganze Seiten wie WebSheet in Anlagen.kt: Chat, Anlagen, Symbole, Helfer – dieselben HTML-Dateien wie in der Android-App.
   Öffnen wie bei iOS: Die Seite schiebt sich deckend von rechts herein, die App darunter weicht ein Viertel nach links
   und wird leicht abgedunkelt. Keine Feder, nur eine ruhige, schnelle Bewegung, die sanft ausläuft (440 / 360 ms).
   Wischen vom linken Rand schließt die Seite (wie Zurück am iPhone). */
'use strict';
const WebSheet = (() => {
  const all = [];
  const CURVE = 'cubic-bezier(.32,.72,0,1)';
  let dim = null, z = 60;
  const under = () => ['#bg', '#pages', '#tabs', '#helpdock', '.wtab'].map(s => $(s)).filter(Boolean);
  /* Abstände oben/unten (Notch, Home-Leiste) – im iframe gibt es env() nicht */
  function insets() {
    const p = h(`<div style="position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)"></div>`);
    document.body.append(p); const cs = getComputedStyle(p), r = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0]; p.remove(); return r;
  }
  class Sheet {
    constructor(file) { this.file = file; this.box = null; this.win = null; this.ready = false; this.pending = null; this.isOpen = false; this.locked = false; this.k = 0;
      /* Chat als Reiter (11.12.2026, wie Anlagen.kt): liegt unter der Leiste und blendet wie ein Seitenwechsel ein */
      this.tab = file.startsWith('chat/'); this.barWant = true; all.push(this); }
    build() {
      if (this.box) return;
      const b = h(`<div class="wsheet${this.tab ? ' wtab' : ''}" hidden><iframe title="Seite" src="${this.file}${this.file.includes('?') ? '&' : '?'}app=1"></iframe><i class="wedge"></i></div>`);
      document.body.append(b); this.box = b; const fr = b.firstChild;
      fr.addEventListener('load', () => {
        this.win = fr.contentWindow; this.ready = true; this.style(); this.shown(this.isOpen);
        if (this.file.startsWith('chat/')) setTimeout(() => window.pushSetup && window.pushSetup(), 600);   // Push-Adresse an den (neu geladenen) Chat
        try { this.win.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back(); }); } catch (e) {}
        if (this.pending) { const p = this.pending; this.pending = null; setTimeout(() => this.js(p), 400); }
      });
      this.edge(b.lastChild);
    }
    js(s) { if (!this.ready) return; try { this.win.eval(s); } catch (e) { console.warn(e); } }
    call(f, ...a) { try { return this.ready && typeof this.win[f] === 'function' ? this.win[f](...a) : undefined; } catch (e) { return undefined; } }
    style() { if (!this.ready) return; const d = this.win.document; this.call('appTheme', Themes.p.light ? '' : 'dark', document.documentElement.dataset.bar || 'vD'); Themes.apply(d.body); const [t, b] = insets(); this.call('appInsets', t, b);
      const tb = $('#tabs'); if (this.tab && tb) this.call('appBar', Math.max(0, Math.round(innerHeight - tb.offsetTop - b))); }
    shown(on) { this.call('appShown', on); }
    /* Leiste unten: über der Chatliste da, im Gespräch/Blatt/bei der Anmeldung weg (meldet der Chat über bridge.js → bar) */
    bar(on) { this.barWant = !!on; this.syncBar(); }
    syncBar() { if (this.tab && this.isOpen) setBar(this.barWant && !this.locked); }
    tabIn(opening) {
      const b = this.box, p = $('#pages'), e = opening ? 'cubic-bezier(.2,.9,.25,1)' : 'cubic-bezier(.22,1,.36,1)', d = reduce ? 0 : opening ? 300 : 220;
      b.style.transition = 'none'; if (opening) { b.style.opacity = 0; b.style.translate = '26px 0'; void b.offsetWidth; }
      b.style.transition = `opacity ${d}ms ${e},translate ${d}ms ${e}`; b.style.opacity = opening ? 1 : 0; b.style.translate = opening ? '' : '26px 0';
      if (p) { p.style.transition = `opacity ${reduce ? 0 : opening ? 220 : 300}ms ${e}`; p.style.opacity = opening ? 0 : ''; }
      clearTimeout(this.tT); if (!opening) this.tT = setTimeout(() => { if (!this.isOpen) b.hidden = true; }, d + 30);
    }
    /* [js] = danach in der Seite ausführen (z. B. eine bestimmte Seite aufschlagen) */
    open(js) {
      this.build();
      if (js) { if (this.ready) this.js(js); else this.pending = js; }
      if (!this.tab) this.box.style.zIndex = ++z;   // Anlagen über den Symbolen, wenn von dort geöffnet
      if (this.isOpen) return;
      this.isOpen = true; HelpDockShow(false);
      if (this.ready) { this.style(); this.shown(true); }
      this.box.hidden = false;
      if (this.tab) { if (typeof Tabs !== 'undefined' && Tabs.bar) Tabs.select('chat'); this.syncBar(); this.tabIn(true); } else this.slide(true);
    }
    /* [quiet] = anderer Reiter getippt: Linse nicht erst zur alten Seite zurückschicken */
    hide(now, quiet) {
      if (!this.box || !this.isOpen || this.locked) return;
      this.isOpen = false; this.shown(false);
      if (this === ChatWeb && !quiet) Tabs.select(App.cur);   // Chat zu: Linse unten zurück zur offenen Seite
      try { this.win.document.activeElement && this.win.document.activeElement.blur(); } catch (e) {}
      if (WebSheet.dirty) { WebSheet.dirty = false; syncFromStore(); setTimeout(() => render(App.cur, false), 380); }
      if (this.tab) { setBar(true); if (now) { this.box.hidden = true; const p = $('#pages'); if (p) p.style.opacity = ''; } else this.tabIn(false); }
      else if (now) { this.box.hidden = true; this.paint(1); } else this.slide(false);
      if (!all.some(s => s.isOpen)) HelpDockShow(true);
    }
    /* Im Hintergrund laden, ohne die Seite zu zeigen (Chat: ungelesene Nachrichten für die Zahl an der Sprechblase) */
    warm() { this.build(); }
    /* Zurück: erst in der Seite zurück (Blatt, Dokument, Suche), dann schließen */
    back() { if (!this.isOpen) return false; if (this.call('appBack') === true) return true; if (!this.locked) this.hide(); return true; }
    /* p = 0 → Seite ganz da, 1 → ganz rechts draußen; darunter weicht die App bis ein Viertel nach links */
    paint(p) {
      this.k = p; this.box.style.transform = p ? `translateX(${p * 100}%)` : '';
      const open = all.filter(s => !s.tab && (s.isOpen || (s.box && !s.box.hidden))), k = Math.max(0, ...open.map(s => 1 - s.k));
      under().forEach(el => { el.style.transform = k ? `translateX(${-25 * k}vw)` : ''; });
      if (!dim) { dim = h(`<div class="wdim"></div>`); document.body.append(dim); }
      dim.style.opacity = k; dim.style.zIndex = Math.min(...open.map(s => +s.box.style.zIndex || 60).concat(60)) - 1;
    }
    slide(opening) {
      cancelAnimationFrame(this.raf);
      const from = this.k || (opening ? 1 : 0), to = opening ? 0 : 1, dur = reduce ? 0 : opening ? 440 : 360, t0 = performance.now();
      const bez = (t) => { /* cubic-bezier(.32,.72,0,1) – y über t (Näherung per Newton) */
        let x = t; for (let i = 0; i < 6; i++) { const cx = 3 * x * (1 - x) * (1 - x) * .32 + 3 * x * x * (1 - x) * 0 + x * x * x - t, dx = 3 * (1 - x) * (1 - x) * .32 + 6 * x * (1 - x) * (0 - .32) + 3 * x * x * (1 - 0); if (Math.abs(dx) < 1e-6) break; x -= cx / dx; }
        return 3 * x * (1 - x) * (1 - x) * .72 + 3 * x * x * (1 - x) * 1 + x * x * x; };
      const step = (now) => {
        const t = dur ? Math.min(1, (now - t0) / dur) : 1; this.paint(from + (to - from) * bez(t));
        if (t < 1) this.raf = requestAnimationFrame(step);
        else if (!opening && !this.isOpen) { this.box.hidden = true; this.k = 1; this.paint(1); }
      };
      this.raf = requestAnimationFrame(step);
    }
    /* Wischen vom linken Rand: Seite folgt dem Finger, loslassen nach > 35 % oder schnell → zu */
    edge(el) {
      let x0 = 0, t0 = 0, on = false, W = 1;
      el.addEventListener('pointerdown', (e) => { if (this.locked || this.tab) return; on = true; x0 = e.clientX; t0 = performance.now(); W = innerWidth; el.setPointerCapture(e.pointerId); cancelAnimationFrame(this.raf); });
      el.addEventListener('pointermove', (e) => { if (on) this.paint(Math.max(0, Math.min(1, (e.clientX - x0) / W))); });
      const end = (e) => { if (!on) return; on = false; const dx = e.clientX - x0, v = dx / Math.max(1, performance.now() - t0);
        if (Math.abs(dx) < 6 && e.type === 'pointerup') {   // nur getippt: an die Seite darunter weitergeben (Knöpfe am Rand)
          this.paint(0); try { const t = this.win.document.elementFromPoint(e.clientX, e.clientY); t && t.click(); } catch (x) {} return; }
        if (dx > W * .35 || v > .6) this.hide(); else this.slide(true); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
  }
  const W = {
    Sheet, all, dirty: false,
    closeFrom(win) { const s = all.find(x => x.win === win); if (s) s.hide(); else if (window.HelpWeb && HelpWeb.win === win) HelpWeb.hide(); },
    restyle() { all.forEach(s => s.style()); },
    top() { return all.filter(s => s.isOpen).sort((a, b) => (+b.box.style.zIndex) - (+a.box.style.zIndex))[0]; },
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (typeof Sheet0 === 'function' && Sheet0()) return; const s = W.top(); if (s) s.back(); } });
  /* App im Hintergrund = Blatt nicht sichtbar (wie onPause in Anlagen.kt): sonst galten Nachrichten als gelesen und es kam kein Banner */
  document.addEventListener('visibilitychange', () => all.forEach(s => { if (s.ready) s.shown(s.isOpen && !document.hidden); }));
  return W;
})();
/* Leiste unten ein-/ausblenden (Chat als Reiter). Eigenes „translate“, damit es sich nicht mit dem Zur-Seite-Weichen (transform) beißt */
function setBar(show) { const t = document.getElementById('tabs'); if (t) t.classList.toggle('away', !show); }
/* Der schwebende Helfer-Knopf verschwindet, solange eine ganze Seite offen ist (HelpDock.show) */
function HelpDockShow(on) { if (window.HelpDock) HelpDock.show(on, 'web'); }

const AnlWeb = new WebSheet.Sheet('data/helfer/anlagen.html');
/* Meine Unterlagen: eigene PDFs und Scans, getrennt von den Anlagen (gleiche Datei, eigene Liste und Suche) */
const OwnWeb = new WebSheet.Sheet('data/helfer/anlagen.html?eigene=1');
const SymWeb = new WebSheet.Sheet('data/helfer/symbole.html');
const ChatWeb = new WebSheet.Sheet('chat/chat-app.html');

/* Anmelde-Pflicht wie bei WhatsApp (Gate in Anlagen.kt): ohne Konto nur Registrieren / Anmelden, danach die ganze App. */
const Gate = {
  /* Vorschau auf dem PC (localhost): nie gesperrt, damit man alles ansehen kann (Wunsch 11.12.2026). Online gilt die Pflicht wie immer. */
  preview: /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
  signedIn: () => Gate.preview || !!Store.get('chatOn', false),
  lock() { if (Gate.preview) return; ChatWeb.locked = true; ChatWeb.open("typeof gateMode==='function'&&gateMode(true)"); },
  done() {
    ChatWeb.js("typeof gateMode==='function'&&gateMode(false)"); ChatWeb.hide();
    // kein „Willkommen bei Fahrt frei!“ mehr (Wunsch 12.12.2026: keine Grüße)
    setTimeout(() => { if (!Store.get('name', '') && window.Welcome) Welcome.open(); }, 600);
  },
  /* vom Chat gemeldet (bridge.js → signedIn) */
  signed(on) {
    if (on && ChatWeb.locked) { ChatWeb.locked = false; Gate.done(); }
    else if (!on && !ChatWeb.locked) Gate.lock();
  },
};
/* für die Seiten in den Blättern (bridge.js greift über window.parent darauf zu; const steht sonst nicht an window) */
Object.assign(window, { WebSheet, AnlWeb, OwnWeb, SymWeb, ChatWeb, Gate, Themes });

/* Neue Nachricht, während der Chat zu ist (wie die Android-Mitteilung bei offener App, 10.12.2026):
   Banner oben gleitet herein, antippen öffnet den Chat. Ist die App im Hintergrund, eine echte Mitteilung (wenn erlaubt). */
function chatBanner(id, title, body) {
  if (document.hidden) {
    // mit aktivem Push meldet der Server – sonst käme es doppelt
    try { if (!(ChatWeb.win && ChatWeb.win.pushOk) && Store.get('remChat', true) && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker)
      navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, tag: 'chat-' + id, icon: 'img/icon-192.png', badge: 'img/icon-192.png', data: { chat: id } })); } catch (e) {}
    return;
  }
  if (ChatWeb.isOpen) return;
  document.querySelectorAll('.cbanner').forEach(e => e.remove());
  const b = h(`<button class="cbanner glass"><b></b><span></span></button>`);
  b.querySelector('b').textContent = title; b.querySelector('span').textContent = body;
  document.body.append(b); requestAnimationFrame(() => b.classList.add('on'));
  const off = () => { b.classList.remove('on'); setTimeout(() => b.remove(), 450); };
  b.onclick = () => { off(); ChatWeb.open(`typeof openChatId==='function'&&openChatId(${JSON.stringify(String(id))})`); };
  setTimeout(off, 4500);
}
/* Mitteilungen erlauben: beim ersten Öffnen des Chats fragen (iPhone: nur in der Home-Bildschirm-App und nur nach Antippen möglich) */
function askNotify() {
  try { if ('Notification' in window && Notification.permission === 'default' && !Store.get('notifAsked', false)) { Store.set('notifAsked', true);
    Notification.requestPermission().then(p => { if (p === 'granted') pushSetup(); }).catch(() => {}); } } catch (e) {}
}
/* Echtes Push (Server Teil 9): Abo beim Browser holen und dem Chat geben – der meldet es mit seinem Konto beim Server an.
   iPhone: geht nur in der App vom Home-Bildschirm (iOS 16.4+). Öffentlicher Schlüssel (VAPID) – der geheime liegt nur auf dem Server. */
const VAPID = 'BA_q3WVoqdrcSf5rZp58vzrgSVGyICwaoXj8K9UD2Ea1oJHuKoLH4AkCHf6r8-lN_Y3ZGYTDuachqNUx8iG3Tdg';
let pushBusy = false;
async function pushSetup() {
  if (pushBusy) return; pushBusy = true;
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || Notification.permission !== 'granted') return;
    if (!Store.get('remChat', true)) return;   // in den Einstellungen ausgeschaltet
    const reg = await navigator.serviceWorker.ready;
    const key = Uint8Array.from(atob(VAPID.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))) !== btoa(String.fromCharCode(...key))) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const j = sub.toJSON(), o = { k: 'web', ep: j.endpoint, p: j.keys.p256dh, a: j.keys.auth };
    for (let i = 0; i < 20; i++) { const w = ChatWeb.ready && ChatWeb.win; if (w && typeof w.setPush === 'function') { w.setPush(o); break; } await new Promise(r => setTimeout(r, 1500)); }
  } catch (e) { } finally { pushBusy = false; }
}
Object.assign(window, { chatBanner, pushSetup });
addEventListener('load', () => setTimeout(pushSetup, 2500));

/* Ungelesene Nachrichten: Zahl am Reiter „Chat“ unten */
function onUnread(n) {
  document.querySelectorAll('[data-chat]').forEach(b => {
    let s = b.querySelector('.badge'); if (n > 0) { if (!s) { s = h(`<span class="badge"></span>`); b.append(s); } s.textContent = n > 99 ? '99+' : n; } else if (s) s.remove();
  });
}
