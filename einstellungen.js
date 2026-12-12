/* Einstellungen, Rechtliches, Begrüßung, Tagesüberblick, Speicherstand (Forms.kt, Legal.kt, StudioLogo.kt) */
'use strict';
const VERSION = '0.28.0';   // wie MainActivity.VERSION – beim Veröffentlichen mit erhöhen

extend(Data, {
  get openOn() { return Store.get('open', true); }, set openOn(v) { Store.set('open', v); },
  get nudgeOn() { return Store.get('nudge', true); }, set nudgeOn(v) { Store.set('nudge', v); },
  REM_DAYS: { day: 0, '1d': 1, '1w': 7 },
  /* Einträge, an die die App beim Öffnen erinnern soll */
  appHints() { return this.all().filter(e => { const d = this.daysTo(e.date); return e.app !== false && e.rem !== 'none' && !this.isOver(e) && d <= (this.REM_DAYS[e.rem] ?? -1); }); },
});

/* Glas-Stärke (12.12.2026): drei Stufen, gespeichert als 0 / 0,5 / 1 – Grundeinstellung 0 = Standard (das gewohnte Design). Jeder stellt selbst um.
   Namen beschreiben, wie es aussieht. glas-brechung.js setzt es sofort um. */
const GLAS_WORD = ['Standard', 'Frosted Glass', 'Liquid Glass'];   // Wunsch 12.12.2026: links das gewohnte Design, Mitte Frosted Glass (milchig), rechts klares Liquid Glass
function glasSlider() {
  const box = h(`<div class="glass g4st"><div class="t">Glas-Stärke <b></b></div><input type="range" min="0" max="2" step="1" aria-label="Glas-Stärke">
    <div class="lb">${GLAS_WORD.map((w, i) => `<span data-v="${i}">${w}</span>`).join('')}</div></div>`);
  const r = box.querySelector('input'), b = box.querySelector('b');
  const show = (i) => { r.value = i; r.style.setProperty('--p', i * 50 + '%'); b.textContent = GLAS_WORD[i];
    box.querySelectorAll('.lb span').forEach(s => s.classList.toggle('on', +s.dataset.v === i)); };
  const put = (i) => { show(i); Store.set('glasStark', i / 2); if (window.G4) G4.set({ level: i / 2 }); };
  r.addEventListener('input', () => put(+r.value));
  box.querySelectorAll('.lb span').forEach(s => s.addEventListener('click', () => put(+s.dataset.v)));
  const v = Store.get('glasStark', .5); show(Math.round((typeof v === 'number' ? v : .5) * 2));   // ohne eigene Wahl: Frosted Glass
  return box;
}

/* ---------- Logo von 2Elo Interactive: federt herein, dann läuft ein Lichtbogen einmal um den Ring ---------- */
function studioLogo(size = 56) {
  const light = Themes.p.light, cols = light ? ['#E06A3C', '#8B4FD0'] : ['#FF9E6E', '#B27AE6'];
  const el = h(`<div class="slogo" style="width:${size}px;height:${size}px"><img src="img/${light ? 'studio_logo_hell' : 'studio_logo'}.png" alt="2Elo Interactive">
    <svg viewBox="0 0 100 100"><defs><linearGradient id="slg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${cols[0]}" stop-opacity="0"/><stop offset=".6" stop-color="${cols[0]}"/><stop offset="1" stop-color="${cols[1]}"/></linearGradient></defs>
    <circle cx="50" cy="50" r="45" fill="none" stroke="url(#slg)" stroke-width="2.2" stroke-linecap="round" pathLength="360" stroke-dasharray="120 240" transform="rotate(-210 50 50)"/></svg></div>`);
  if (!reduce) {
    el.animate([{ transform: 'scale(.82)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 650, delay: 120, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' });
    const arc = el.querySelector('circle');
    arc.animate([{ transform: 'rotate(-210deg)', opacity: 1 }, { transform: 'rotate(78deg)', opacity: 1, offset: .8 }, { transform: 'rotate(150deg)', opacity: 0 }],
      { duration: 1400, delay: 350, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
  } else el.querySelector('svg').remove();
  return el;
}

/* ---------- Nutzungsbedingungen, Datenschutz, Lizenzen (Legal.kt) ---------- */
const Legal = {
  // VERSION 2 (12.12.2026): Sicherung im Konto – alle bestätigen einmal neu
  VERSION: 2, CONTACT: '2elo.interactive@gmail.com',
  TERMS: [
    ['Worum es geht', '„Fahrt frei“ ist eine kostenlose Lern-App zur Vorbereitung auf die Prüfungen zum Fahrdienstleiter. Herausgeber ist Selman Düm (2Elo Interactive). Die App ist ein privates Lernangebot und steht in keiner Verbindung zur Deutschen Bahn AG oder einem anderen Eisenbahnunternehmen.'],
    ['Keine Gewähr', 'Die Inhalte werden sorgfältig aus den Unterlagen erstellt, trotzdem können Fehler enthalten sein oder Regeln sich ändern. Maßgeblich sind immer die gültigen Richtlinien, Unterlagen und Weisungen deines Unternehmens und deiner Ausbilder. Die App ersetzt weder Ausbildung noch Unterlagen und darf nicht für Entscheidungen im echten Bahnbetrieb verwendet werden.'],
    ['Dein Konto', 'Für die App brauchst du ein Konto mit E-Mail-Adresse. Halte deine Zugangsdaten geheim. Du kannst dein Konto jederzeit löschen lassen (E-Mail an 2elo.interactive@gmail.com).'],
    ['Chat und Lerngruppen', 'Sei respektvoll. Nicht erlaubt sind Beleidigungen, Belästigung, Drohungen, Hetze, Werbung, Spam und alles Rechtswidrige. Teile keine vertraulichen Unterlagen (z. B. Verschlussunterlagen deines Unternehmens) und keine persönlichen Daten anderer ohne deren Erlaubnis. Für deine Nachrichten bist du selbst verantwortlich.'],
    ['Moderation', 'Um den Chat sicher zu halten, können Admins und Moderatoren Nachrichten entfernen, verwarnen, stummschalten und Konten sperren – nur für den Chat oder für die ganze App, befristet oder dauerhaft. Wer gesperrt wird, sieht den Grund in der App.'],
    ['Kostenlos', 'Die App ist kostenlos, ohne Werbung und ohne In-App-Käufe. Es gibt keinen Anspruch darauf, dass die App oder der Chat jederzeit verfügbar ist; Funktionen können sich ändern oder eingestellt werden.'],
    ['Änderungen', 'Ändern sich diese Bedingungen wesentlich, fragt dich die App beim nächsten Start noch einmal nach deiner Zustimmung.']],
  PRIVACY: [
    ['Auf deinem Gerät', 'Lernstand, Karteikarten (auch eigene), Kalender, Ergebnisse und Einstellungen liegen auf deinem Gerät (im Speicher des Browsers bzw. der Web-App). Als Datei werden sie nur gespeichert, wenn du selbst „Speicherstand herunterladen“ wählst.'],
    ['Sicherung im Konto', 'Bist du angemeldet, sichert die App diesen Stand zusätzlich in deinem Konto auf dem Server (Supabase, EU) – damit nach Neu-Installieren oder auf einem neuen Gerät alles wieder da ist. Nur du kannst die Sicherung sehen. Abschalten geht unter Einstellungen › Sicherung im Konto; beim Löschen des Kontos wird sie gelöscht.'],
    ['Auf dem Server', 'Für Konto und Chat speichert die App bei ihrem Server-Anbieter (Supabase): deine E-Mail-Adresse, deinen Namen und dein Profilbild, deinen Kontakt-Code, deine Kontakte und Gruppen sowie deine Nachrichten. Die E-Mail-Adresse sehen andere nur, wenn du die Suche per E-Mail erlaubst; Admins sehen sie zur Verwaltung.'],
    ['Kein Tracking', 'Keine Werbung, keine Analyse-Werkzeuge, keine Weitergabe an Dritte. Anmelde-Codes werden per E-Mail verschickt.'],
    ['Berechtigungen', 'Kamera nur zum Scannen von Kontakt-QR-Codes, Mikrofon nur für Sprachnachrichten – jeweils erst, wenn du es selbst antippst.'],
    ['Deine Rechte', 'Du kannst Auskunft, Berichtigung und Löschung deiner Daten verlangen. Schreib dazu an 2elo.interactive@gmail.com. Beim Löschen des Kontos werden deine Daten auf dem Server entfernt.']],
  LICENSES: [
    ['Noto Emoji (Google)', 'SIL Open Font License 1.1'],
    ['Noto Emoji Animation (Google)', 'Creative Commons BY 4.0'],
    ['lottie-web (Airbnb)', 'MIT License'],
    ['Supabase (Server-Dienst)', 'Nutzung über deren Programmierschnittstelle'],
    ['Richtlinien und Unterlagen (Anlagen)', 'Auszüge aus den Lehrgangsunterlagen, nur zum Lernen']],
  accepted: () => Store.get('legalV', 0) >= Legal.VERSION,
  shown: false,
  /* Beim Start: noch nicht zugestimmt → Seite, die sich nur mit „Akzeptieren“ schließt */
  check(then = () => {}) {
    if (this.shown) return; if (this.accepted()) return then();
    this.shown = true;
    const box = h(`<div class="legal"><div class="lcol"></div></div>`), col = box.firstChild;
    col.append(studioLogo(64), h(`<h1>Bevor es losgeht</h1>`), h(`<p class="lsub">Bitte lies dir kurz durch, wie die App funktioniert und was mit deinen Daten passiert.</p>`));
    [['📘', 'Lernhilfe, kein Ersatz: Maßgeblich sind immer die gültigen Richtlinien und deine Ausbilder.'],
      ['💬', 'Im Chat: respektvoll bleiben, keine vertraulichen Unterlagen teilen. Verstöße können zur Sperre führen.'],
      ['🔒', 'Kein Tracking, keine Werbung. Lernstand liegt auf dem Gerät und wird in deinem Konto gesichert, Konto und Chat liegen auf dem Server.']].forEach(([i, s]) => col.append(h(`<div class="soft lpt"><span>${i}</span><p>${s}</p></div>`)));
    const r = h(`<div class="row2 lrow2"></div>`);
    r.append(btn('Nutzungsbedingungen', 'ghost sm', () => this.read('Nutzungsbedingungen', this.TERMS)), btn('Datenschutz', 'ghost sm', () => this.read('Datenschutz', this.PRIVACY)));
    col.append(r, btn('Akzeptieren und weiter', '', () => {
      Store.set('legalV', this.VERSION); Store.set('legalAt', Date.now());
      const done = () => { box.remove(); this.shown = false; then(); };
      if (reduce) return done();
      box.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 320, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = done;
    }), h(`<p class="lfoot">Mit „Akzeptieren“ stimmst du den Nutzungsbedingungen zu und hast die Datenschutzhinweise gelesen.</p>`));
    document.body.append(box); Themes.apply(box);
    if (!reduce) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.2,.9,.25,1)' });
  },
  /* Ganzer Text in einem Blatt (aus „Über die App“ oder dem Start-Blatt) */
  read(title, parts, back) {
    Sheet.open((col) => {
      col.closest('.shwrap').classList.add('top');   // über dem Start-Blatt
      col.append(h(`<h2 class="shh" style="margin-bottom:4px">${esc(title)}</h2>`), h(`<div class="lstand">Stand: Dezember 2026 · Fahrt frei ${VERSION}</div>`));
      parts.forEach(([t, s]) => col.append(h(`<div class="lpart"><b>${esc(t)}</b><p>${esc(s)}</p></div>`)));
      col.append(btn('Schließen', 'ghost mt16', () => back ? back() : Sheet.close()));
    });
  },
};

/* Zeile „Helfer sagt …“: Gesicht + Sprechblase (a.helperRow) */
function helperRow(html) {
  const r = h(`<div class="hrow"><div class="hbub"></div></div>`); r.prepend(fig(46)); r.lastChild.innerHTML = html; return [r, r.lastChild];
}

/* ---------- Allererster Start: der Helfer begrüßt und fragt nach dem Namen ---------- */
const Welcome = {
  open() {
    Sheet.open((col) => {
      const [row, bub] = helperRow('Hallo und willkommen bei <b>Fahrt frei</b>! Ich bin dein Helfer und begleite dich durch die Fortbildung – bis zur Prüfung. Wie darf ich dich nennen?');
      row.classList.add('mb16'); col.append(row);
      const ask = h(`<div></div>`), name = field('Dein Vorname'); name.enterKeyHint = 'done'; name.autocomplete = 'given-name';
      const ok = btn('Weiter', '', () => {
        const n = name.value.trim(); if (!n) return toast('Namen eintragen – oder „Später“');
        Store.set('name', n); name.blur(); Bridge.nameChanged && Bridge.nameChanged(n);
        bub.innerHTML = `Freut mich, <b>${esc(n)}</b>! Dann legen wir los.`; ask.hidden = true;
        setTimeout(() => { Sheet.close(); refreshDates(); }, 1500);
      });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } });
      const info = h(`<div hidden></div>`); info.append(btn('Alles klar', '', () => Sheet.close()));
      ask.append(name, ok, btn('Später', 'ghost', () => {
        if (!Store.get('info', false)) {   // Hinweis nur ein einziges Mal
          Store.set('info', true); name.blur();
          bub.innerHTML = 'Kein Problem! Du kannst deinen Namen jederzeit eintragen: auf der Startseite oben rechts beim <b>Zahnrad → Dein Name</b>. Bis dahin frage ich beim Start noch einmal.';
          ask.hidden = true; info.hidden = false;
        } else Sheet.close();
      }));
      col.append(ask, info);
    });
  },
};
window.Welcome = Welcome;
/* Name geändert → auch der Chat soll ihn kennen (bridge.js liest ihn bei Bedarf) */
const Bridge = { nameChanged: () => { WebSheet.dirty = true; } };

/* ---------- Beim Öffnen: was heute dran ist (fällige Karten, nahe LEK, Erinnerungen aus dem Kalender) ---------- */
const OpenHint = {
  open() {
    if (!Data.openOn) return;
    const l = Data.nextLek(), dl = l ? Data.daysTo(l.date) : 99, w = Data.finalOf('written'), dw = w ? Data.daysTo(w.date) : -1;
    const toExam = l && dl <= 7, nm = Store.get('name', '');
    const hints = Data.appHints().filter(e => !(toExam && e === l)).slice(0, 2).map(e =>
      `<b>${esc(e.type === 'lek' ? 'LEK ' + e.n : e.title)}</b> ${Data.inDays(Data.daysTo(e.date))}` + (e.time ? ` um ${esc(e.time)}` : ''));
    const o = Content.openCount(), none = !Content.cards.length;   // ohne Karten (Online-Start) nicht „alle sitzen“ loben
    const msg = 'Schön, dass du da bist' + (nm ? `, <b>${esc(nm)}</b>` : '') + '! ' + (none ? 'Du hast noch keine Karteikarten – leg deine ersten an oder lass sie dir im Chat schicken.' : o === 0 ? 'Alle Karten sitzen – stark!' : o === 1 ? '<b>1 Karte</b> sitzt noch nicht.' : `<b>${o} Karten</b> sitzen noch nicht.`) +
      (toExam ? ` Und <b>LEK ${l.n}</b> ist ${Data.inDays(dl)} – lass uns dafür üben.` : '') + (hints.length ? ` Denk auch an: ${hints.join(' und ')}.` : '');
    Sheet.open((col) => {
      const [r] = helperRow(msg); r.classList.add('mb14'); col.append(r);
      const facts = h(`<div class="facts"></div>`);
      const fact = (n, s) => h(`<div class="soft fact"><b>${n}</b><span>${s}</span></div>`);
      if (!none) facts.append(fact(`${Content.pct()} %`, 'gelernt'));
      if (Data.cdOn && l && l.cd) facts.append(fact(dl, `Tage bis LEK ${l.n}`));
      if (Data.cdOn && w && w.cd && dw >= 0) facts.append(fact(dw, 'Tage bis Prüfung'));
      col.append(facts);
      col.append(btn(toExam ? `Für LEK ${l.n} üben` : none ? 'Erste Karte anlegen' : 'Los geht’s', 'mt16', () => { Sheet.close(); if (toExam) { Exam.forLek(l); go(2); } else if (none) { Cards.openManage(); go(1); } else go(1); }),
        btn('Später', 'ghost', () => Sheet.close()), h(`<p class="lfoot">Diesen Hinweis kannst du in den Einstellungen ausschalten.</p>`));
    });
  },
};

/* ---------- Einstellungen: Name, Termine, Helfer, Aussehen, Nachschlagen, Daten, Über die App ---------- */
const SettingsSheet = {
  // atDesign: nach einem Design-Wechsel öffnet das Blatt wieder bei den Designs statt ganz oben (wie Android, 12.12.2026)
  open(atDesign) {
    const inner = this.build();
    if (atDesign) requestAnimationFrame(() => { const d = inner.querySelector('.dch'); if (d) inner.scrollTop += d.getBoundingClientRect().top - inner.getBoundingClientRect().top - 110; });
  },
  build() {
    return Sheet.open((col) => {
      col.append(h(`<h2 class="shh">Einstellungen</h2>`));
      const name = field('Wie soll dich die App nennen?', Store.get('name', '')); name.enterKeyHint = 'done'; name.autocomplete = 'given-name';
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); name.blur(); } });
      const save = () => { const v = name.value.trim(); if (v !== Store.get('name', '')) { Store.set('name', v); Bridge.nameChanged(v); if (App.cur === 0) refreshDates(); } };
      name.addEventListener('change', save);
      col.append(labeled('Dein Name', name));
      col.append(sec('Termine', 's14'), mrow('Kalender', 'Countdown, Erinnerung, Einträge aufräumen', () => { save(); CalSheet.open(true); }));
      /* Mitteilungen bei neuen Chat-Nachrichten (wie Android „Benachrichtigungen › Chat-Nachrichten“, 10.12.2026).
         iPhone: Push gibt es nur in der App vom Home-Bildschirm (iOS 16.4+), Erlauben nur nach Antippen. */
      col.append(sec('Mitteilungen', 's14'));
      const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
      const can = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
      const info = (t, s) => h(`<div class="glass mrow" style="--r:20px"><div class="tx"><b>${esc(t)}</b><span>${esc(s)}</span></div></div>`);   // nur Hinweis, nicht antippbar
      if (!can) col.append(info('Mitteilungen gibt es hier nicht', ios && !home ? 'Auf dem iPhone nur in der App vom Home-Bildschirm: in Safari unten „Teilen“ → „Zum Home-Bildschirm“, dann von dort öffnen' : 'Dieser Browser kann keine Mitteilungen zeigen'));
      else if (Notification.permission === 'denied') col.append(info('Mitteilungen sind aus', ios ? 'Erlauben in den iPhone-Einstellungen → Mitteilungen → Fahrt frei' : 'Erlauben in den Website-Einstellungen des Browsers'));
      else if (Notification.permission === 'default') col.append(mrow('Mitteilungen erlauben', 'Neue Chat-Nachrichten und Kontaktanfragen auch, wenn die App zu ist', () => {
        Store.set('notifAsked', true);
        Notification.requestPermission().then(p => { if (p === 'granted') { Store.set('remChat', true); pushSetup(); toast('Mitteilungen sind an'); } this.open(); }).catch(() => {});
      }));
      else col.append(switchRow('Chat-Nachrichten', 'Neue Nachrichten in Chats und Gruppen sowie Kontaktanfragen – auch wenn die App zu ist', Store.get('remChat', true), (v) => {
        Store.set('remChat', v);
        if (v) pushSetup(); else {
          try { const w = ChatWeb.win; if (w && w.pushOff) w.pushOff(); } catch (e) {}
          // auch beim Browser abbestellen: dann meldet der Push-Dienst „weg“ und der Server löscht den Eintrag (auch wenn der Chat nicht geladen war)
          navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).then(s => s && s.unsubscribe()).catch(() => {});
        }
      }, false));
      col.append(sec('Helfer', 's14'),
        switchRow('Tagesüberblick beim Start', 'Der Helfer sagt beim Öffnen der App kurz, was heute dran ist', Data.openOn, (v) => { Data.openOn = v; }),
        switchRow('Helfer meldet sich bei Fragen', 'Wenn du 45 Sekunden an einer Karte oder Frage hängst, bietet der Helfer eine Erklärung an – höchstens alle 15 Minuten', Data.nudgeOn, (v) => { Data.nudgeOn = v; }, false));
      col.append(sec('Aussehen', 's14'));
      /* Design wählen, in zwei Gruppen (12.12.2026, Vorschau glas4-vorschau.html):
         „Liquid Glass“ = Designs mit Glasflächen (Auto über die ganze Breite, darunter drei pro Reihe) + Regler Glas-Stärke,
         „Besondere Looks“ = Designs ohne Glas mit eigenem Look. */
      const OWN = ['papier', 'feed', 'neon', 'kreide'];
      const grid = h(`<div class="dgrid"></div>`), own = h(`<div class="dgrid g4own"></div>`);
      Themes.choices().forEach(([id, lbl]) => {
        const on = id === Themes.mode, p = Themes.byId(id);
        const sw = id === 'auto' ? `<i style="background:linear-gradient(180deg,${Themes.byId('light').bg},${Themes.byId('dusk').accent},${Themes.byId('dark').bg});box-shadow:inset 0 0 0 1px rgba(var(--fg),.2)"></i>` : `<i style="background:${p.bg};box-shadow:inset 0 0 0 2.5px ${p.accent}"></i>`;
        (OWN.includes(id) ? own : grid).append(press(h(`<button class="dch${on ? ' on' : ''}">${sw}<span>${esc(lbl)}</span></button>`), () => {
          save(); Store.set('theme', id);
          if (Themes.update()) setTimeout(() => { Sheet.close(); restyleAll(); setTimeout(() => this.open(true), 420); }, 200);
          else { Sheet.close(); setTimeout(() => this.open(true), 420); }
        }));
      });
      /* schmale Geräte: Schrift wird kleiner statt „Dämm…“ (wie setAutoSizeTextTypeUniform 9–13) */
      requestAnimationFrame(() => [grid, own].forEach(g => g.querySelectorAll('.dch span').forEach(s => { let f = 13; while (s.scrollWidth > s.clientWidth + .5 && f > 9) { f -= .5; s.style.fontSize = f + 'px'; } })));
      const sub = (t, s) => h(`<div class="g4sub">${esc(t)}<small>${esc(s)}</small></div>`);
      // Besondere Looks zuerst (Wunsch 13.12.2026): unter dem großen Glas-Block mit Regler gingen sie unter
      col.append(sub('Besondere Looks', 'ohne Glas, jeder mit eigener Handschrift'), own,
        sub('Liquid Glass', 'Flächen aus Glas'), grid, h(`<p class="shnote">Auto: hell am Tag, Standard morgens beim Sonnenaufgang und abends beim Sonnenuntergang, Nacht dazwischen – ohne Internet und ohne Standort berechnet.</p>`),
        glasSlider());
      col.append(sec('Nachschlagen'), mrow('Anlagen', 'Richtlinien und Unterlagen lesen und durchsuchen', () => { save(); Sheet.close(); setTimeout(() => AnlWeb.open(), 260); }));
      // Sicherung im Konto (konto.js, 12.12.2026) – wie Android: Schalter, „Jetzt sichern“, „Zurückholen“
      col.append(sec('Sicherung im Konto'));
      if (Konto.signedIn()) {
        col.append(switchRow('Automatisch sichern', Konto.status(), Konto.on, (v) => { Konto.on = v; if (v) Konto.push(); }),
          mrow('Jetzt sichern', 'Vor einem Handywechsel – danach ist alles im Konto', () => Konto.push(true)),
          mrow('Aus dem Konto zurückholen', 'Stand aus deinem Konto auf dieses Gerät holen', () => { save(); Sheet.close(); setTimeout(() => Konto.check(true, true), 260); }),
          h(`<p class="shnote" style="margin:8px 4px 0">Nur du kannst deine Sicherung sehen. Sie liegt auf dem Server in der EU und wird gelöscht, wenn du dein Konto löschst.</p>`));
        col.children[col.children.length - 3].classList.add('mt8', 'mb8');
      } else col.append(info('Sicherung ist aus', Konto.status()));
      col.append(sec('Deine Daten'), mrow('Speicherstand & Zurückholen', 'Sichern und zurückholen – unter „Meine Sachen“ auf der Startseite', () => { save(); Sheet.close(); setTimeout(() => go(MINE), 260); }));
      // Updates nachholen (11.12.2026): neue Version holen und gleich übernehmen
      col.append(sec('Updates'), mrow(WebUpdate.ready ? 'Update verfügbar' : 'Nach Updates suchen',
        WebUpdate.ready ? 'Neue Version ist geladen – tippen zum Übernehmen' : `Du hast ${VERSION} · tippen zum Nachsehen`,
        () => { save(); Sheet.close(); setTimeout(() => WebUpdate.check(true), 260); }));
      col.append(sec('Über die App'));
      const about = h(`<div class="glass about" style="--r:22px"><div class="arow"><div class="tx"><b>Fahrt frei</b><span>Lern-App Fahrdienstleiter · Version ${VERSION}</span></div></div></div>`);
      about.firstChild.prepend(studioLogo(56));
      [['Herausgeber', 'Selman Düm'], ['Studio', '2Elo Interactive'], ['Kosten', 'Kostenlos · ohne Werbung'], ['Daten', 'Auf dem Gerät, gesichert im Konto · kein Tracking']].forEach(([k, v]) =>
        about.append(h(`<div class="kv"><span>${k}</span><b>${v}</b></div>`)));
      col.append(about);
      const legal = (t, sub, parts) => { const m = mrow(t, sub, () => { save(); Legal.read(t, parts, () => this.open()); }); m.classList.add('mt8'); return m; };
      col.append(legal('Nutzungsbedingungen', 'Regeln für App, Chat und Lerngruppen', Legal.TERMS), legal('Datenschutz', 'Was wo gespeichert wird und welche Rechte du hast', Legal.PRIVACY), legal('Lizenzen', 'Freie Bausteine, die in der App stecken', Legal.LICENSES));
      col.append(btn('Fertig', 'mt20', () => { save(); Sheet.close(); }));
      Sheet.onClosed = save;
    });
  },
};
window.SettingsSheet = SettingsSheet;
/* Design gewechselt: alles neu einfärben (a.restyle) */
function restyleAll() { render(App.cur, false); WebSheet.restyle(); if (HelpWeb.restyle) HelpWeb.restyle(); }

/* ---------- Speicherstand: alles als Datei herunterladen oder wieder hochladen ----------
   Gleiches Format wie die Android-App (Data.backup): { app, version, saved, data: { schlüssel: { t, v } } } – die Datei passt in beide Richtungen. */
const Backup = {
  /* Android speichert Zahlen mit Typ: diese Schlüssel sind Long bzw. Float, alle anderen Zahlen Int */
  LONG: ['learnlast', 'learnfirst', 'helpseen', 'legalAt'], FLOAT: ['dockDy'],
  /* Web-eigene Schlüssel, die nicht in die Datei gehören (Anmeldung, Sitzung) */
  // bleibt beim Laden einer Sicherung erhalten (Zustimmung zu den Bedingungen liegt bei Android getrennt – sonst kam „Bevor es losgeht“ erneut)
  SKIP: ['chatSess', 'chatOn', 'appLock', 'legalV', 'legalAt'],
  make() {
    Store.set('cal', Data.cal);   // Kalender immer mitnehmen
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k.startsWith('ff.')) continue; const key = k.slice(3); if (this.SKIP.includes(key)) continue;
      let v; try { v = JSON.parse(localStorage.getItem(k)); } catch { continue; }
      if (typeof v === 'boolean') data[key] = { t: 'b', v: String(v) };
      else if (typeof v === 'number') data[key] = { t: this.FLOAT.includes(key) ? 'f' : this.LONG.includes(key) || !Number.isInteger(v) || Math.abs(v) > 2147483647 ? (Number.isInteger(v) ? 'l' : 'f') : 'i', v: String(v) };
      else data[key] = { t: 's', v: typeof v === 'string' ? v : JSON.stringify(v) };
    }
    // Android setzt ohne „look2“ das Design auf Dämmerung zurück (Data.kt) → mitgeben, damit das gewählte Design bleibt
    if (!data.look2) data.look2 = { t: 'b', v: 'true' };
    return JSON.stringify({ app: 'Fahrt frei', version: 1, saved: Data.todayIso(), data }, null, 1);
  },
  save() {
    const name = `Fahrt-frei-Speicherstand-${Data.todayIso()}.json`, txt = this.make();
    /* iPhone (App vom Home-Bildschirm): ein Download-Link tut dort oft nichts oder öffnet die Datei ohne Zurück →
       „Teilen“-Menü mit der Datei („In Dateien sichern“, Mail, Cloud). Sonst wie bisher herunterladen. */
    try {
      const file = new File([txt], name, { type: 'application/json' });
      if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {   // nur Handy/Tablet; am PC normal herunterladen
        navigator.share({ files: [file], title: 'Fahrt frei – Speicherstand' }).then(() => toast('Speicherstand gespeichert'))
          .catch((e) => { if (!e || e.name !== 'AbortError') this.download(txt, name); });
        return;
      }
    } catch (e) {}
    this.download(txt, name);
  },
  download(txt, name) {
    const blob = new Blob([txt], { type: 'application/json' }), url = URL.createObjectURL(blob);
    const a = h(`<a download="${name}" href="${url}"></a>`); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000); toast('Speicherstand gespeichert');
  },
  /* Prüft eine Sicherung: [Datum, Einträge, Karten] oder null */
  info(s) {
    try { const j = JSON.parse(s); if (j.app !== 'Fahrt frei' || !j.data) return null;
      const len = (k) => { const o = j.data[k]; try { return o ? JSON.parse(o.v).length : 0; } catch { return 0; } };
      return [String(j.saved || ''), len('cal'), len('cards')]; } catch { return null; }
  },
  restore(s) {
    const d = JSON.parse(s).data, keep = {};
    this.SKIP.forEach(k => { const v = localStorage.getItem('ff.' + k); if (v != null) keep[k] = v; });   // angemeldet bleiben
    Object.keys(localStorage).filter(k => k.startsWith('ff.')).forEach(k => localStorage.removeItem(k));
    for (const k in d) { const o = d[k]; let v = o.v;
      if (o.t === 'b') v = v === 'true'; else if (o.t === 'i' || o.t === 'l' || o.t === 'f') v = Number(v);
      else if (/^\s*[[{]/.test(v)) { try { v = JSON.parse(v); } catch { } }
      localStorage.setItem('ff.' + k, JSON.stringify(v)); }
    for (const k in keep) localStorage.setItem('ff.' + k, keep[k]);
  },
  load() {
    document.querySelectorAll('input.bkin').forEach(x => x.remove());   // von einer abgebrochenen Auswahl übrig
    const inp = h(`<input class="bkin" type="file" accept=".json,application/json" hidden>`); document.body.append(inp);
    inp.addEventListener('change', () => { const f = inp.files[0]; inp.remove(); if (!f) return;
      f.text().then(t => { const i = this.info(t); if (!i) return toast('Das ist kein Speicherstand von Fahrt frei'); this.confirm(t, i); }); });
    inp.click();
  },
  /* Sicherung einspielen – vorher genau sagen, was passiert */
  confirm(txt, [saved, nCal, nCards]) {
    Sheet.open((col) => {
      // nur ein echtes Datum formatieren (kaputtes „saved“ ergab „Vom undefined, NaN.NaN.NaN“)
      const d = /^\d{4}-\d\d-\d\d/.test(saved) ? Data.fmt(saved.slice(0, 10)) : 'unbekanntem Datum';
      col.append(h(`<h2 class="shh">Speicherstand hochladen?</h2>`), h(`<p class="shtext">Vom ${esc(d)}: ${nCal} Kalender-Einträge, ${nCards > 0 ? nCards : 'die vorgegebenen'} Karteikarten, dazu Lernstand, Ergebnisse und Einstellungen.<br><br>Die App übernimmt danach alles automatisch. Dein jetziger Stand wird dadurch ersetzt – lade ihn vorher herunter, wenn du ihn behalten willst.</p>`));
      const r = h(`<div class="row2 mt18"></div>`);
      r.append(btn('Abbrechen', 'ghost', () => Sheet.close()), btn('Hochladen', 'danger', () => {
        let ok = true; try { this.restore(txt); } catch (e) { ok = false; }
        Sheet.close(); if (ok) { sessionStorage.setItem('ff.toast', 'Speicherstand übernommen'); location.reload(); } else toast('Hochladen hat nicht geklappt');
      }));
      col.append(r);
    });
  },
};
window.Backup = Backup;
const BackupSheet = {
  open() {
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh" style="margin-bottom:8px">Speicherstand</h2>`), h(`<p class="shnote" style="margin:0 4px 14px">Darin steckt alles: deine Karteikarten – auch die selbst erstellten, mit Reihenfolge und Lernstand –, Kalender-Einträge, Übungsergebnisse und Einstellungen. Die Datei bleibt bei dir; die App schickt nichts ins Internet. Sie passt auch in die Android-App.</p>`));
      const a = mrow('Herunterladen', 'Jetzigen Stand als Datei speichern – z. B. in „Dateien“ oder in deiner Cloud', () => Backup.save()); a.classList.add('mb10');
      col.append(a, mrow('Hochladen', 'Gespeicherte Datei auswählen – die App übernimmt danach alles automatisch', () => Backup.load()));
      col.append(btn('Zurück', 'ghost mt20', () => Sheet.close()));
    });
  },
};
/* Nach dem Hochladen neu gestartet: Meldung zeigen */
(() => { const t = sessionStorage.getItem('ff.toast'); if (t) { sessionStorage.removeItem('ff.toast'); setTimeout(() => toast(t), 900); } })();
