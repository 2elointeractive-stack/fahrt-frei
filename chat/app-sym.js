/* Ein Symbolsatz (Vorschau prototype/symbolsatz.html, 15.12.2026): Zeichen wie ‹ › ✓ ✕ ✎ 📖 im Text werden beim Einfügen
   zu gezeichneten Linien-Symbolen – eine Linienstärke, runde Enden, in der Textfarbe. Gleiche Pfade wie Android (Ui.kt `Sym`).
   Eingabefelder bleiben unberührt. window.SYM_NUR_ZEICHEN = true (Chat): nur ‹ › ✓ ✕ ⋯ ＋, Emojis bleiben Emojis. */
(() => {
  const CL = 'M14.5 5.5L8 12l6.5 6.5', BOOK = 'M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2zM12 6.5v13';
  const P = {
    '‹': CL, '◀': CL, '›': 'M9.5 5.5L16 12l-6.5 6.5', '▶': 'M8.5 6.2v11.6a1 1 0 0 0 1.52.85l9.3-5.8a1 1 0 0 0 0-1.7l-9.3-5.8A1 1 0 0 0 8.5 6.2z',
    '✓': 'M5 12.5l4.5 4.5L19 7.5', '✕': 'M6.5 6.5l11 11M17.5 6.5l-11 11', '✎': 'M15.5 4.5l4 4L9 19H5v-4zM13.5 6.5l4 4', '＋': 'M12 5v14M5 12h14',
    '☀': 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2.8v1.9M12 19.3v1.9M2.8 12h1.9M19.3 12h1.9M5.5 5.5l1.35 1.35M17.15 17.15l1.35 1.35M5.5 18.5l1.35-1.35M17.15 6.85l1.35-1.35',
    '☾': 'M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z',
    '⇥': 'M4 5.5h16M11 10h9M11 14h9M4 18.5h16M4.5 9.5L7.5 12l-3 2.5',
    '↻': 'M4.5 11.5a7.5 7.5 0 0 1 13.2-4.6M19.5 12.5a7.5 7.5 0 0 1-13.2 4.6M18.2 3.6v3.6h-3.6M5.8 20.4v-3.6h3.6',
    '⚿': 'M8.5 9a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM11.7 10.3L19 3M16.5 5.5l2.5 2.5M14.3 7.7l1.8 1.8',
    '📖': BOOK, '📘': BOOK,
    '💬': 'M12 3.5c4.97 0 9 3.36 9 7.5s-4.03 7.5-9 7.5c-1.1 0-2.15-.16-3.12-.46L4 20l1.3-3.9C3.86 14.8 3 13 3 11c0-4.14 4.03-7.5 9-7.5z',
    '🔒': 'M8 10.5V8a4 4 0 0 1 8 0v2.5M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12a1.5 1.5 0 0 1 1.5-1.5zM12 14.5v2.5',
    '💡': 'M9.5 18h5M10.3 21h3.4M12 3.2a5.8 5.8 0 0 0-3.4 10.5c.6.45.9 1.1.9 1.8v.5h5v-.5c0-.7.3-1.35.9-1.8A5.8 5.8 0 0 0 12 3.2z',
    '⋯': 'M6 12h.01M12 12h.01M18 12h.01'
  };
  const keys = window.SYM_NUR_ZEICHEN ? ['‹', '›', '✓', '✕', '⋯', '＋'] : Object.keys(P);
  // ‹ › nur als Bedienzeichen (allein oder mit Leerzeichen daneben) – ‹Wort› in Texten bleibt ein Anführungszeichen
  //   (› davor-Prüfung von Hand: ältere iPhones kennen kein „(?<=“ im Suchmuster)
  const RX = new RegExp(['‹(?=\\s|$)', ...keys.filter(z => z !== '‹')].join('|'), 'g'), NS = 'http://www.w3.org/2000/svg';
  const st = document.createElement('style');
  st.textContent = 'svg.sym{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.17em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;overflow:visible;flex:none}' +
    'svg.sym.f{fill:currentColor;stroke:none}svg.sym.d{stroke-width:3.2}b svg.sym,strong svg.sym,.btn svg.sym,h1 svg.sym,h2 svg.sym{stroke-width:2.2}' +
    /* das Original-Zeichen bleibt unsichtbar dahinter: Kopieren/Markieren bleibt wortgetreu, VoiceOver liest es, Code findet es im Text */
    '.symz{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;pointer-events:none}';
  document.head.append(st);
  const svgOf = (z) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'sym' + (z === '▶' ? ' f' : z === '⋯' ? ' d' : ''));
    s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[z]); s.append(p); return s; };
  const mk = (z) => { const f = document.createDocumentFragment(), t = document.createElement('span'); t.className = 'symz'; t.textContent = z; f.append(svgOf(z), t); return f; };
  const skip = (el) => !el || el.closest('input,textarea,select,script,style,svg,[contenteditable="true"],.nosym,.symz');
  function text(n) {
    const v = n.nodeValue; RX.lastIndex = 0; if (!v || !RX.test(v) || skip(n.parentElement)) return;
    const f = document.createDocumentFragment(); let i = 0; RX.lastIndex = 0; let m;
    let hit = false;
    while ((m = RX.exec(v))) {
      if (m[0] === '›' && m.index > 0 && !/\s/.test(v[m.index - 1])) continue;   // ‹Wort› bleibt Text
      if (m.index > i) f.append(v.slice(i, m.index)); f.append(mk(m[0])); i = m.index + m[0].length; hit = true;
    }
    if (!hit) return;
    if (i < v.length) f.append(v.slice(i));
    n.replaceWith(f);
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || skip(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [];
    while (w.nextNode()) L.push(w.currentNode);
    L.forEach(text);
  }
  const go = () => {
    walk(document.body);
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') text(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  // walk: gleich beim Aufbau umsetzen (app.js render vor Weich.nach), damit alter und neuer Inhalt gleich aussehen und nichts überblendet
  window.Sym = { svg: (z) => P[z] ? svgOf(z).outerHTML : z, walk };
})();
