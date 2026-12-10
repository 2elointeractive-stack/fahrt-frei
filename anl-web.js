/* Web-App: Zusatz für anlagen.html (eingebunden von werkzeuge/web_daten.ps1).
   Die Android-App zeichnet die Originalseiten selbst aus den PDFs (scharf in jeder Größe). Die Web-App bekommt
   stattdessen fertige Seitenbilder (werkzeuge/pdfx WebPages.java, 1300 px) und für die Übersicht kleine (t/, 240 px).
   Fehlt ein Seitenbild, öffnet das Dokument im Reiter „Text“ (wie vorher). */
(function () {
  if (!window.WEBAPP) return;
  const PDFDOCS = new Set(['r408', 'r408u', 'r301', 'r4820009', 'r4829009', 'r4829021', 'r4826201', 'symbole', 'fachbuch']);
  const NO = new Set(window.WEB_NOIMG || []);
  let docId = null, userView = 'img';
  document.querySelectorAll('#pSeg button').forEach(b => b.addEventListener('click', () => { userView = b.dataset.v; }));
  const _od = openDoc;
  openDoc = function (id) { docId = id; const r = _od.apply(this, arguments); if (PDFDOCS.has(id)) smallThumbs(); return r; };
  const _op = openPage;
  openPage = function (id, p, hit) {
    const no = NO.has(id), seg = document.getElementById('pSeg');
    seg.style.display = no ? 'none' : '';   // .seg hat display:flex – hidden allein reicht nicht
    const keep = userView; setView(no ? 'txt' : userView); userView = keep;
    return _op.apply(this, arguments);
  };
  /* Übersicht: kleine Bilder statt der großen Seiten (schneller, weniger Daten) */
  function smallThumbs() {
    const th = document.getElementById('thumbs'); if (!th) return;
    const put = () => th.querySelectorAll('img[data-src]:not([data-sm])').forEach(im => { im.dataset.sm = 1; im.dataset.src = im.dataset.src.replace(/\/(p\d{3}\.jpg)$/, '/t/$1'); });
    put(); const mo = new MutationObserver(put); mo.observe(th, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 20000);
  }
  /* Bild fehlt (z. B. noch nicht erzeugt): still auf Text umschalten statt eines leeren Blatts */
  document.addEventListener('error', (e) => {
    const im = e.target; if (!im || im.tagName !== 'IMG') return;
    if (im.closest('#pg')) { NO.add(P.id); document.getElementById('pSeg').style.display = 'none'; setView('txt'); showPage(); }
  }, true);
})();
