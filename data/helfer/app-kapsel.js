/* Kurze Meldungen („Kopiert“, „Oben angeheftet“, „Karte gelöscht · Rückgängig“) – EINE Form für App und Chat (Vorschau meldung-neu.html, B, 14.12.2026).
   Kapsel oben, nur so breit wie der Text, Symbol passend zur Aktion. Gleiches Gegenstück auf Android: Toast in Sheets.kt (Arten, Zeiten und Symbole gleich halten).
   Quelle ist diese Datei; der Chat bekommt eine Kopie als app-kapsel.js (werkzeuge/chat_in_app.ps1). */
const Kapsel = {
  I: {
    ok: 'M5 12.5l4.5 4.5L19 7.5',
    nein: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.8v4.9M12 16v.1',
    warten: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.5V12l3 2',
    kopiert: 'M11 9h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3',
    pin: 'M9 4h6l-1 6 3.5 3.5h-11L10 10zM12 13.5V20',
    stift: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3',
    weg: 'M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7',
    raus: 'M5 12h13M12.5 6.5L18 12l-5.5 5.5',
  },
  /* Welche Art Meldung ist das? Reihenfolge zählt */
  art(t) {
    if (/stark!|nicht mehr (unsicher|angeheftet|blockiert)|\bkein \S+ mehr|alte gilt nicht|^Alter Code|erfährt das nicht|gesperrt \(|nur du kannst/i.test(t)) return 'ok';
    if (/…$|wird gerade|wird noch/i.test(t)) return 'warten';
    if (/\bnicht\b|\bkeine?\b|^(Ohne|Erst|Bitte|Höchstens|Mindestens|Wähle|Nichts|Namen eintragen|Tipp die) ?|zuerst|gibt es nur|Passwor|zu groß|zu kurz|war leer|Fehler|ausgeschaltet|gesperrt|vergeben$|gibt es schon|liegt vor|pausiert|Mehr Punkte/i.test(t)) return 'nein';
    if (/kopiert/i.test(t)) return 'kopiert';
    if (/angeheftet|^Gelöst$/i.test(t)) return 'pin';
    if (/gelöscht|entfernt|genommen|zurückgezogen/i.test(t)) return 'weg';
    if (/^Bearbeitet|Änderung gespeichert|Fassung/i.test(t)) return 'stift';
    if (/Weitergeleitet|weitergeleitet|ist raus|steht im Chat|ist beim /i.test(t)) return 'raus';
    return 'ok';
  },
  dauer: (t) => Math.min(5000, 1800 + 45 * t.length),
  /* host: worin die Kapsel liegt · oben: Abstand in px (sonst aus der Gestaltung) · zurueck: Funktion hinter „Rückgängig“ */
  zeig(text, { host = document.body, oben = null, zurueck = null } = {}) {
    const t = String(text).replace(/\s*✓\s*$/, ''), k = this.art(t);
    let el = this.el;
    if (!el || !el.isConnected) { el = this.el = document.createElement('div'); el.className = 'kap'; el.setAttribute('role', 'status'); el.innerHTML = '<svg viewBox="0 0 24 24"><path/></svg><span></span>'; host.append(el); el.offsetWidth; }
    const da = el.classList.contains('on'), w0 = da ? el.offsetWidth : 0, gleich = da && el.dataset.k === k && !zurueck && !el.querySelector('button');
    el.querySelector('button')?.remove();
    el.dataset.k = k; el.querySelector('path').setAttribute('d', this.I[k]); el.querySelector('span').textContent = t;
    el.style.top = oben == null ? '' : oben + 'px';
    if (zurueck) { const b = document.createElement('button'); b.textContent = 'Rückgängig'; b.onclick = (e) => { e.stopPropagation(); this.zu(); zurueck(); }; el.append(b); }
    // steht schon eine da: sie wächst zur neuen Breite, der Inhalt blendet über (beim Zählen „12 von 80“ ändert sich nur der Text)
    const w1 = el.offsetWidth;
    if (da && !gleich && el.animate) {
      if (Math.abs(w1 - w0) > 2) el.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
      for (const c of el.children) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    }
    el.classList.add('on');
    clearTimeout(this.t); this.t = setTimeout(() => this.zu(), zurueck ? 6000 : this.dauer(t));
  },
  zu() { clearTimeout(this.t); if (this.el) this.el.classList.remove('on'); },
};
window.Kapsel = Kapsel;
{
  const s = document.createElement('style');
  s.textContent = `.kap{position:absolute;left:16px;right:16px;top:calc(var(--sat,var(--top,0px)) + 12px);margin:0 auto;z-index:220;box-sizing:border-box;width:fit-content;max-width:440px;min-height:42px;border-radius:21px;padding:5px 17px 5px 13px;display:flex;align-items:center;gap:9px;
overflow:hidden;font-size:14px;font-weight:600;line-height:1.3;text-align:left;color:var(--text);background:linear-gradient(var(--sheet),var(--sheet)),var(--bg);box-shadow:0 8px 28px rgba(0,0,0,.26),inset 0 0 0 1px rgba(var(--fg),.1);
pointer-events:none;opacity:0;visibility:hidden;transform:translateY(-10px) scale(.94);transition:opacity .18s cubic-bezier(.4,0,.2,1),transform .2s cubic-bezier(.4,0,.2,1),visibility 0s .2s}
body>.kap{position:fixed}
.kap.on{opacity:1;visibility:visible;transform:none;transition:opacity .16s,transform .42s var(--spring),visibility 0s}
.kap svg{width:20px;height:20px;flex:none;fill:none;stroke:var(--accent);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.kap[data-k=ok] svg{stroke-width:2.3}.kap[data-k=nein] svg{stroke:#e2962e}.kap[data-k=weg] svg,.kap[data-k=warten] svg{stroke:var(--muted)}
.kap button{flex:none;pointer-events:none;margin:0 -10px 0 5px;height:34px;padding:0 13px;border-radius:17px;font:inherit;font-weight:700;color:var(--accent);background:rgba(var(--fg),.09);border:0}
.kap.on button{pointer-events:auto;cursor:pointer}.kap button:active{background:rgba(var(--fg),.17)}`;
  document.head.append(s);
}
