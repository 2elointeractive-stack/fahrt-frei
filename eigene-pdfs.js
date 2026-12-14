/* Meine Unterlagen (eigene PDFs) in der Web-App – wie OwnDocs.kt in Android. Getrennt von den Anlagen: eigene Seite OwnWeb (sheet.js).
   Beim Hinzufügen liest pdf.js (Mozilla, lib/pdfjs, nur hier geladen) die PDF einmal: Text jeder Seite + Seitenbilder
   (klein für die Übersicht, groß zum Lesen). Alles bleibt nur auf diesem Gerät (IndexedDB „ff-own“).
   Der Offline-Dienst (sw.js) liefert es der Anlagen-Seite unter denselben Adressen wie Android:
   data/own/<id>.js (Text), data/anl/<id>/p001.jpg (Seite), data/hd/<id>/<seite>/<breite>.jpg (Übersicht/scharf).
   So zeigen Anlagen und Helfer eigene PDFs ohne eigene Sonderwege. */
'use strict';

const OwnDocs = (() => {
  const MAX = 80 * 1024 * 1024, SMALL = 300, LARGE = 1600;
  /* Mitgelieferte Anlagen (gleiche Reihenfolge und Namen wie in anlagen.html / OwnDocs.kt) */
  const BUILTIN = [['r408', 'Ril 408.01–06 Fahrdienstvorschrift'], ['r408e', 'Ril 408 – Aktualisierung 01'], ['r408u', 'Ril 408 – Übersicht Neuherausgabe'],
    ['r301', 'Ril 301 Signalbuch'], ['r4820009', 'Ril 482.0009 Begriffe'], ['r4829009', 'Ril 482.9009 Spurplanstellwerk Sp Dr 60'],
    ['r4829021', 'Ril 482.9021 Selbsttätiger Streckenblock'], ['r4826201', 'Ril 482.6201 Bahnübergangssicherungsanlagen'],
    ['tasten', 'Tasten, Melder und Zählwerke'], ['kleinstadt', 'Stelltisch Kleinstadt'], ['m4a1', 'Modul 4 Anlage 1 – Lageplan Bf Kleinstadt'],
    ['symbole', 'Modul 4 Anlage 2 – Symbole'], ['fachbuch', 'Fachbuch Band 4/14A']];

  /* ---------- Speicher: eine Tabelle, Schlüssel „js/<id>“, „img/<id>/<seite>/s|l“ ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('ff-own', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blob');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('blob', mode), s = t.objectStore('blob'); const out = fn(s); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error); }); };
  const put = (k, v) => tx('readwrite', (s) => s.put(v, k));
  async function dropDoc(id) {
    await tx('readwrite', (s) => s.delete(IDBKeyRange.bound(`img/${id}/`, `img/${id}/￿`)));
    await tx('readwrite', (s) => s.delete('js/' + id));
  }

  /* Liste (schnell, ohne Warten – die Anlagen-Seite fragt beim Laden ab) */
  const list = () => Store.get('ownList', []);
  const hidden = () => Store.get('ownHidden', []);
  const setList = (l) => Store.set('ownList', l);

  /* Anlagen und Helfer neu laden, damit sie die Änderung kennen */
  function changed() {
    for (const s of [window.OwnWeb, window.HelpWeb]) { try { if (s && s.win) s.win.location.reload(); } catch (e) {} }
    if (App.cur === MINE) render(MINE, false);
  }

  /* ---------- pdf.js nur bei Bedarf laden ---------- */
  let lib = null;
  const pdfjs = () => lib || (lib = import('./lib/pdfjs/pdf.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = 'lib/pdfjs/pdf.worker.mjs'; return m; })
    .catch((e) => { lib = null; throw e; }));

  async function render(page, width) {
    const v1 = page.getViewport({ scale: 1 }), sc = width / v1.width, v = page.getViewport({ scale: sc });
    const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: v }).promise;
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', width > 400 ? .82 : .72));
    c.width = c.height = 0;   // Speicher gleich frei (schwache Handys)
    return b;
  }

  let busy = false;
  async function add(file) {
    if (busy) return toast('Eine PDF wird gerade gelesen …');
    if (!file) return;
    if (file.size > MAX) return toast('Die PDF ist zu groß (höchstens 80 MB)');
    let name = (file.name || '').replace(/\.pdf$/i, '').replace(/_/g, ' ').trim().slice(0, 80) || 'Eigene PDF';
    busy = true; toast(`„${name}“ wird gelesen …`);
    const id = 'own' + Date.now().toString(36);
    let task = null;
    try {
      const m = await pdfjs();
      task = m.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
      const doc = await task.promise;
      const n = doc.numPages; if (!n) throw new Error('leer');
      const txt = [];
      for (let p = 1; p <= n; p++) {
        const pg = await doc.getPage(p);
        let t = ''; try { const tc = await pg.getTextContent(); t = tc.items.map((i) => (i.str || '') + (i.hasEOL ? '\n' : '')).join(''); } catch (e) {}
        txt.push(t);
        await put(`img/${id}/${p}/s`, await render(pg, SMALL));
        await put(`img/${id}/${p}/l`, await render(pg, LARGE));
        pg.cleanup();
        if (p % 5 === 0 || p === n) toast(`„${name}“ wird gelesen … ${p} von ${n} Seiten`);
      }
      const has = txt.reduce((s, t) => s + t.trim().length, 0) > n * 40;
      await put('js/' + id, `ANL[${JSON.stringify(id)}]={n:${n},pages:${JSON.stringify(txt)}};`);
      setList(list().concat([{ id, n: name, p: n, text: has, t: Date.now() }]));
      toast(has ? `„${name}“ hinzugefügt – ${n} Seiten, durchsuchbar` : `„${name}“ hinzugefügt – ${n} Seiten. Ohne Text (Scan): nur ansehen, nicht durchsuchen`);
      changed();
    } catch (e) {
      dropDoc(id).catch(() => {});
      const pw = e && (e.name === 'PasswordException' || /password/i.test(e.message || ''));
      toast(!lib && !navigator.onLine ? 'Zum ersten Hinzufügen braucht es einmal Internet' : pw ? 'Die PDF ist mit Passwort geschützt und lässt sich nicht öffnen' : 'Das ist keine lesbare PDF');
    } finally { busy = false; if (task) task.destroy().catch(() => {}); }
    if (open) manage();
  }

  function pick() {
    const i = h(`<input type="file" accept="application/pdf,.pdf" hidden>`);
    i.addEventListener('change', () => { const f = i.files && i.files[0]; i.remove(); add(f); });
    document.body.append(i); i.click();
  }

  /* Scan aus dem Scanner (scanner.js): Seitenbilder sind fertig, der Text ist schon erkannt */
  async function addScan(name, pages) {
    const id = 'own' + Date.now().toString(36), n = pages.length;
    try {
      for (let p = 1; p <= n; p++) {
        const b = new Blob([await pages[p - 1].blob.arrayBuffer()], { type: 'image/jpeg' }), im = await createImageBitmap(b);
        const c = document.createElement('canvas'); c.width = SMALL; c.height = Math.round(SMALL * im.height / im.width); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        await put(`img/${id}/${p}/l`, b); await put(`img/${id}/${p}/s`, await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .78))); im.close(); c.width = c.height = 0;
      }
      const txt = pages.map((p) => String(p.text || '')), has = txt.some((t) => t.trim().length > 20);
      await put('js/' + id, `ANL[${JSON.stringify(id)}]={n:${n},pages:${JSON.stringify(txt)}};`);
      setList(list().concat([{ id, n: String(name).slice(0, 80), p: n, text: has, t: Date.now() }]));
      toast(has ? `„${name}“ gespeichert – durchsuchbar` : `„${name}“ gespeichert`);
      setTimeout(changed, 560);   // erst das Scanner-Fenster hinausgleiten lassen
    } catch (e) { dropDoc(id).catch(() => {}); throw e; }
  }

  async function del(d) {
    await dropDoc(d.id).catch(() => {});
    setList(list().filter((x) => x.id !== d.id));
    toast(`„${d.name || d.n}“ gelöscht`); changed();
  }

  /* ---------- Blatt „Meine Unterlagen“: PDFs hinzufügen und löschen (wie OwnDocs.manage in Android) ---------- */
  let open = false;
  function manage() {
    open = true;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">PDFs hinzufügen oder löschen</h2>`),
        h(`<p class="shnote" style="margin:4px 4px 16px">Eigene PDFs bleiben nur auf diesem Gerät. Mit Text sind sie durchsuchbar, auch beim Helfer; Scans ohne Text kann man nur ansehen.</p>`),
        btn(busy ? 'Wird gelesen …' : 'PDF hinzufügen', '', () => { if (!busy) pick(); }));
      col.append(sec('Meine Unterlagen', 's22'));
      const own = list();
      if (!own.length) col.append(h(`<p class="shnote" style="margin:6px 4px 0">Noch keine. Tipp: Unterlagen aus dem Unterricht als PDF speichern und hier hinzufügen.</p>`));
      own.forEach((d) => {
        const r = h(`<div class="glass ownrow" style="--r:18px"><div class="tx"><b>${esc(d.n)}</b><span>${d.p} ${d.p === 1 ? 'Seite' : 'Seiten'} · ${d.text ? 'durchsuchbar' : 'nur ansehen'}</span></div></div>`);
        r.append(btn('Löschen', 'ghost sm', () => confirmDel(d)));
        col.append(r);
      });
      col.append(btn('Fertig', 'ghost', () => Sheet.close()));
    });
  }
  /* ---------- Blatt „Anlagen ein- und ausblenden“ (OwnDocs.manageBuiltin) ---------- */
  function manageBuiltin() {
    open = false;
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh">Anlagen ein- und ausblenden</h2>`),
        h(`<p class="shnote" style="margin:4px 4px 10px">Ausgeblendete erscheinen nicht in der Liste und der Suche der Anlagen. Der Helfer kennt die Richtlinien trotzdem.</p>`));
      const hid = new Set(hidden());
      BUILTIN.forEach(([id, n], i) => col.append(switchRow(n, hid.has(id) ? 'ausgeblendet' : 'wird angezeigt', !hid.has(id), (on) => {
        const s = new Set(hidden()); if (on) s.delete(id); else s.add(id); Store.set('ownHidden', [...s]);
        try { if (window.AnlWeb && AnlWeb.win) AnlWeb.win.location.reload(); } catch (e) {}
      }, i < BUILTIN.length - 1)));
      col.append(btn('Fertig', 'ghost', () => Sheet.close()));
    });
  }
  function confirmDel(d) {
    Frage.show(`„${d.n}“ löschen?`, 'Die PDF wird aus der App entfernt. Die Originaldatei auf deinem Gerät bleibt, wo sie war.',
      { t: 'Löschen', rot: true, f: () => { open = false; Sheet.close(); del(d).then(() => setTimeout(manage, 320)); } });
  }

  return {
    list, manage, manageBuiltin, add, addScan,
    listJson: () => JSON.stringify(list().map(({ id, n, p, text }) => ({ id, n, p, text }))),
    hiddenJson: () => JSON.stringify(hidden()),
  };
})();
window.OwnDocs = OwnDocs;
