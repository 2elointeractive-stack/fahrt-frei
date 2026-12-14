/* Anlagen: Stelle markieren → Karteikarte. Läuft in anlagen.html (Web-App und Android). Quelle: prototype/anl-karte.js,
   Abgleich mit werkzeuge/helfer_in_app.ps1 (Android) und web_daten.ps1 (Web).
   „Markieren“ zeigt den Text der Seite; antippen markiert einen Satz oder Punkt, nochmal antippen nimmt ihn weg.
   Griffe an Anfang und Ende: Markierung Wort für Wort verlängern oder kürzen, auch über mehrere Sätze.
   Markierungen bleiben beim Blättern stehen. „Karte machen“ öffnet das Karten-Blatt der App mit Frage, Antwort (Wortlaut) und Fundstelle. */
(function () {
  if (typeof Android === 'undefined' || !Android.newCard) return;   // ohne App (z. B. Seite einzeln geöffnet) gibt es keine Karten
  const css = document.createElement('style');
  css.textContent = `
  .mkbtn{display:flex;align-items:center;gap:6px;height:40px;padding:0 12px;border-radius:14px;background:rgba(var(--fg),.06);font-size:13px;font-weight:600;color:var(--text);flex:none;transition:background .3s,color .3s,transform .4s var(--spring)}
  .mkbtn:active{transform:scale(1.05)}
  .mkbtn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .mkbtn span{min-width:0!important;color:inherit!important;font-size:13px!important;text-align:left!important}
  .mkbtn.on{background:rgba(var(--accent-rgb),.2);color:var(--accent)}
  .ptext .mh{font-weight:700}
  .mkbtn b{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--accent);color:var(--on-accent);font-size:11.5px;line-height:18px;text-align:center}
  .mkbtn.on b,.mkbtn b:empty{display:none}
  .ptext .ms{cursor:pointer}
  .ptext .ms i{font-style:normal}
  .ptext.mk{position:relative;isolation:isolate;overflow:visible}
  .mhl{position:absolute;inset:0;z-index:-1;pointer-events:none}
  .mhl .mb{position:absolute;background:var(--mark);border-radius:6px}
  /* Griffe: Strich am Wortrand mit Punkt, große unsichtbare Fläche zum Anfassen */
  .mg{position:absolute;width:44px;margin-left:-22px;touch-action:none;cursor:grab;z-index:2}
  .mg::before{content:"";position:absolute;left:-2px;right:-2px;top:-12px;bottom:-12px}
  .mg.s::before{right:20px}.mg.e::before{left:20px}
  .mg::after{content:"";position:absolute;left:21px;top:0;bottom:0;width:2px;border-radius:1px;background:var(--accent)}
  .mg u{position:absolute;left:15px;width:14px;height:14px;border-radius:7px;background:var(--accent);box-shadow:0 1px 4px rgba(0,0,0,.25);transition:transform .4s var(--spring)}
  .mg.s u{top:-11px}.mg.e u{bottom:-11px}
  .mg.drag u{transform:scale(1.35)}
  .ptext .mx{color:var(--faint)}
  .ptext.mk{-webkit-user-select:none;user-select:none;line-height:1.75}
  .mkbar{display:flex;align-items:center;gap:10px;margin:0 14px;max-height:0;opacity:0;overflow:hidden;flex:none;transition:max-height .45s var(--ease-in),opacity .3s,margin .45s var(--ease-in)}
  .mking .mkbar{max-height:120px;opacity:1;margin:8px 14px 0;overflow:visible}
  .mkbar span{flex:1;font-size:13px;line-height:1.35;color:var(--muted)}
  .mkbar button{height:44px;padding:0 16px;border-radius:15px;font-weight:600;font-size:14px;flex:none;transition:transform .4s var(--spring),opacity .25s}
  .mkbar button:active{transform:scale(1.05)}
  .mkbar button[hidden]{display:none}
  .mkbar .go{background:var(--accent-grad);color:var(--on-accent)}
  .mkbar .cl{background:rgba(var(--fg),.08);color:var(--text);padding:0 14px}`;
  document.head.append(css);

  const q = (s, r = document) => r.querySelector(s), sheet = q('#sheet');
  const pen = document.createElement('button'); pen.className = 'mkbtn'; pen.setAttribute('aria-pressed', 'false');
  pen.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20h5l10-10-5-5L4 15zM12.5 6.5l5 5M14 20h6"/></svg><span>Markieren</span><b></b>';
  q('#sheet .pnum').append(pen);
  const bar = document.createElement('div'); bar.className = 'mkbar';
  bar.innerHTML = '<span></span><button class="cl">Leeren</button><button class="go">Karte machen</button>';
  q('#sheet .pnum').before(bar);

  let on = false, before = 'img';
  const marks = new Map();   // „Dokument/Seite“ → Set(Wort-Nummern)
  const key = () => P.id + '/' + P.p;
  const count = () => [...marks.values()].reduce((n, m) => n + runs(m).length, 0);

  /* Kopf- und Fußzeilen der Richtlinien gehören nicht auf die Karte: grau und nicht antippbar */
  const EDGE = /^(Fachautor:|Gültig ab|Bekanntgabe|Seite\s+[\dIVXL]+\b|\d{1,4}$|[^\n]{0,60}\b\d{3}\.\d{4}[A-Z\d]*$)/;
  const ABK = /(?:^|[\s(])(?:z|B|d|h|u|a|i|R|o|bzw|ggf|Nr|Abs|Abschn|Anl|vgl|usw|ca|max|min|St|Bf|Dr|bes|einschl|evtl|inkl|Tel|S|Art|Ril|Mod|Pkt|Ziff|\d{1,2}|[A-Za-z])\.$/;
  /* Seitentext → Stücke: {t} = antippbar, {x} = nur Text */
  function pieces(text) {
    const lines = text.split('\n'), out = [];
    // Zeilen, die nur umgebrochen sind, gehören zusammen: weiter, solange kein Satzende/neuer Punkt kommt
    let buf = '';
    const flush = () => { if (!buf) return; const parts = []; let s = '';
      for (const w of buf.split(/(\s+)/)) { s += w; if (/[.!?]["“)]?$/.test(w) && !ABK.test(s)) { parts.push(s); s = ''; } }
      if (s.trim()) parts.push(s);
      parts.forEach(p => { const lead = p.match(/^\s*/)[0]; if (lead) out.push({ x: lead }); out.push({ t: p.slice(lead.length) }); }); out.push({ x: '\n' }); buf = ''; };
    const isNew = (l) => /^\s*([-–•◦*]\s|\(?\d{1,2}\)|\d+(\.\d+)*\s|[a-z]{1,2}\)\s)/.test(l);
    lines.forEach((l, i) => { const s = l.trim(); if (!s) return flush();
      if ((i < 4 || i > lines.length - 4) && EDGE.test(s)) { flush(); out.push({ x: s + '\n', edge: true }); return; }
      // Überschrift: kurze Zeile ohne Satzzeichen, danach beginnt ein neuer Satz mit großem Anfang
      const prev = buf.split('\n').pop();
      if (buf && (isNew(s) || /[.!?:]$/.test(prev) && /^\p{Lu}/u.test(s) || prev.length < 48 && !/[,;–-]$/.test(prev) && /^\p{Lu}/u.test(s))) flush();
      buf += (buf ? ' ' : '') + s; });
    flush(); return out;
  }
  const clean = (t) => t.replace(/\(cid:\d+\)/g, '').replace(/(\p{Ll})-\n(?=\p{Ll})/gu, '$1').replace(/\n(?=\p{Ll})(?!\p{Ll}{1,2}\))/gu, ' ');

  /* Wörter der Seite: jedes Wort hat eine Nummer, g = zu welchem Satz es gehört. Markiert sind Wörter, nicht ganze Sätze. */
  const cache = new Map();
  function words(k) {
    if (cache.has(k)) return cache.get(k);
    const i = k.lastIndexOf('/'), ps = pieces(clean(ANL[k.slice(0, i)].pages[+k.slice(i + 1) - 1] || '')), w = [];
    ps.forEach((p, g) => { if (p.t != null) p.w = p.t.trim().split(/\s+/).map(t => w.push({ t, g }) - 1); });
    const o = { ps, w }; cache.set(k, o); return o;
  }
  /* zusammenhängende Stücke [erstes Wort, letztes Wort] */
  const runs = (m) => { const out = []; [...m].sort((a, b) => a - b).forEach(i => { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); }); return out; };
  const set = (k, m) => { if (m.size) marks.set(k, m); else marks.delete(k); };
  const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (x) {} };

  function paint() {
    const n = count(); pen.classList.toggle('on', on); pen.setAttribute('aria-pressed', on); sheet.classList.toggle('mking', on);
    q('span', pen).textContent = on ? 'Fertig' : 'Markieren'; q('b', pen).textContent = n || '';
    const t = bar.firstChild;
    if (n) { t.innerHTML = '<b></b><br>Enden verschiebbar'; t.firstChild.textContent = n === 1 ? '1 Stelle markiert' : n + ' Stellen markiert'; }
    else t.textContent = P.view === 'txt' ? 'Tippe die Sätze an, die auf die Karte sollen.' : 'Zum Markieren oben „Text“ wählen.';
    bar.querySelectorAll('button').forEach(b => { b.hidden = !n; });
  }
  let box = null, els = [], hl = null;
  const ro = window.ResizeObserver ? new ResizeObserver(() => show()) : null;   // Schriftgröße geändert, Handy gedreht
  function draw() {
    box = q('#pBody .ptext'); els = []; const raw = (ANL[P.id].pages[P.p - 1] || ''); if (!box || !raw.trim()) { box = null; return; }
    const ocr = q('.ocr', box); box.innerHTML = ''; if (ocr) box.append(ocr); box.classList.add('mk');
    const { ps, w } = words(key());
    ps.forEach((p) => { const s = document.createElement('span');
      if (p.x != null) { s.textContent = p.x; if (p.edge) s.className = 'mx'; }
      else { s.className = 'ms' + (p.t.length < 60 && /^[\d\p{Lu}]/u.test(p.t) && !/[.!?:;,]$/.test(p.t.trim()) ? ' mh' : ''); s.dataset.a = p.w[0]; s.dataset.b = p.w[p.w.length - 1];
        p.w.forEach((i, n) => { const e = document.createElement('i'); e.textContent = w[i].t; els[i] = e; if (n) s.append(' '); s.append(e); }); }
      box.append(s); });
    hl = document.createElement('div'); hl.className = 'mhl'; box.append(hl);
    if (ro) { ro.disconnect(); ro.observe(box); }
    show();
  }
  /* Lage eines Wortes im Textfeld; ein getrenntes Wort hat zwei Teile */
  const rects = (i, o) => [...els[i].getClientRects()].map(r => ({ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top }));
  /* Farbe hinter den Wörtern (eine Fläche je Zeile) und zwei Griffe je Stück */
  function show() {
    if (!on || !box || !box.isConnected || !hl) return;
    const o = box.getBoundingClientRect(), m = marks.get(key()) || new Set(), R = runs(m); let h = '';
    const grips = [];
    R.forEach(([a, b]) => { const lines = [];
      for (let i = a; i <= b; i++) rects(i, o).forEach(r => { const l = lines[lines.length - 1]; if (l && Math.abs(l.t - r.t) < (r.b - r.t) / 2) { l.r = Math.max(l.r, r.r); } else lines.push({ ...r }); });
      lines.forEach(l => { h += `<div class="mb" style="left:${l.l - 3}px;top:${l.t - 2}px;width:${l.r - l.l + 6}px;height:${l.b - l.t + 4}px"></div>`; });
      const f = lines[0], z = lines[lines.length - 1];
      if (f) grips.push([a, b, 0, f.l - 3, f.t - 2, f.b - f.t + 4], [a, b, 1, z.r + 3, z.t - 2, z.b - z.t + 4]); });
    hl.innerHTML = h;
    // Griffe wiederverwenden: beim Ziehen darf der gefasste Griff nicht neu entstehen
    const have = [...box.querySelectorAll('.mg:not(.drag)')], held = q('.mg.drag', box);
    grips.forEach(([a, b, end, x, y, H]) => {
      let g = held && drag && drag.end === end && drag.a === a && drag.b === b ? held : have.shift();
      if (!g) { g = document.createElement('span'); g.innerHTML = '<u></u>'; box.append(g); g.addEventListener('pointerdown', grab); }
      g.className = 'mg ' + (end ? 'e' : 's') + (g === held ? ' drag' : ''); g.setAttribute('aria-label', end ? 'Ende der Markierung' : 'Anfang der Markierung');
      g.dataset.a = a; g.dataset.b = b; g.style.cssText = `left:${x}px;top:${y}px;height:${H}px`; });
    have.forEach(g => g.remove());
  }

  /* ---------- Griff ziehen: Anfang oder Ende Wort für Wort verschieben ---------- */
  let drag = null;
  function grab(e) {
    if (drag || e.button) return; e.preventDefault(); e.stopPropagation();
    const g = e.currentTarget, a = +g.dataset.a, b = +g.dataset.b, end = g.classList.contains('e') ? 1 : 0, o = box.getBoundingClientRect(), r = g.getBoundingClientRect();
    const base = new Set(marks.get(key())); for (let i = a; i <= b; i++) base.delete(i);
    const pos = []; els.forEach((x, i) => rects(i, o).forEach(c => pos.push({ i, ...c })));
    // Abstand Finger ↔ Wortmitte merken: Der Finger verdeckt das Wort nicht, es bleibt über ihm
    drag = { g, id: e.pointerId, end, a, b, a0: a, b0: b, base, pos, dx: r.left + r.width / 2 + (end ? -4 : 4) - e.clientX, dy: r.top + r.height / 2 - e.clientY, x: e.clientX, y: e.clientY };
    g.classList.add('drag'); try { g.setPointerCapture(e.pointerId); } catch (x) {}
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', drop); g.addEventListener('pointercancel', drop); edge();
  }
  function move(e) { if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; follow(); }
  function follow() {
    const o = box.getBoundingClientRect(), x = drag.x + drag.dx - o.left, y = drag.y + drag.dy - o.top; let best = null, bd = 1e9;
    // erst die nächste Zeile, darin das nächste Wort
    drag.pos.forEach(p => { const v = y < p.t ? p.t - y : y > p.b ? y - p.b : 0, h = x < p.l ? p.l - x : x > p.r ? x - p.r : 0, d = v * 1000 + h; if (d < bd) { bd = d; best = p; } });
    if (!best) return; const a = drag.end ? drag.a0 : Math.min(best.i, drag.b0), b = drag.end ? Math.max(best.i, drag.a0) : drag.b0;
    if (a === drag.a && b === drag.b) return;
    const m = new Set(drag.base); for (let i = a; i <= b; i++) m.add(i);
    drag.a = a; drag.b = b; set(key(), m);
    const R = runs(m).find(r => r[0] <= a && r[1] >= b); if (R) { drag.a = R[0]; drag.b = R[1]; }   // stößt an ein anderes Stück: verschmilzt
    buzz(4); show(); drag.a = a; drag.b = b; paint();
  }
  /* nahe am Rand rollt der Text mit */
  function edge() { if (!drag) return; const B = q('#pBody'), r = B.getBoundingClientRect(), up = r.top + 46 - drag.y, dn = drag.y - (r.bottom - 46), v = up > 0 ? -up : dn > 0 ? dn : 0;
    if (v) { const s = B.scrollTop; B.scrollTop += Math.max(-9, Math.min(9, v / 4)); if (B.scrollTop !== s) follow(); } requestAnimationFrame(edge); }
  function drop(e) { if (!drag || e.pointerId !== drag.id) return; const g = drag.g; g.classList.remove('drag'); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', drop); g.removeEventListener('pointercancel', drop); drag = null; show(); paint(); }

  const _show = showPage;
  showPage = function () { const r = _show.apply(this, arguments); box = null; if (on) { if (P.view === 'txt') draw(); paint(); } return r; };
  /* „Originalseite“ ansehen, schließen oder „Fertig“ nimmt keine Markierung weg – nur „Leeren“ und das Speichern der Karte */
  function start() { on = true; before = P.view; if (P.view !== 'txt') setView('txt'); showPage(); paint(); }
  function stop(back) { on = false; drag = null; paint(); if (back && before === 'img' && !(window.WEB_NOIMG || []).includes(P.id)) setView('img'); if (back) showPage(); }
  pen.onclick = () => on ? stop(true) : start();
  const _close = closePage; closePage = function () { if (on) stop(); return _close.apply(this, arguments); };
  q('#pClose').onclick = closePage; q('#scrim').onclick = closePage;

  /* Antippen: ganzen Satz markieren; auf eine markierte Stelle: diesen Satz wieder wegnehmen */
  q('#pBody').addEventListener('click', (e) => { const s = e.target.closest('.ms'); if (!on || drag || !s) return;
    const m = new Set(marks.get(key())), a = +s.dataset.a, b = +s.dataset.b, i = e.target.tagName === 'I' ? els.indexOf(e.target) : -1;
    let hit = i >= 0 && m.has(i); if (i < 0) for (let k = a; k <= b; k++) hit = hit || m.has(k);
    for (let k = a; k <= b; k++) if (hit) m.delete(k); else m.add(k);
    set(key(), m); buzz(8); show(); paint(); });
  q('.cl', bar).onclick = () => { marks.clear(); show(); paint(); };

  /* Frage vorschlagen: „X ist/sind …“ → „Was ist/sind X?“; ist die erste Stelle nur eine Überschrift, wird sie zur Frage */
  function card() {
    const cut = (k) => k.lastIndexOf('/');
    const list = [...marks].sort((a, b) => { const d1 = a[0].slice(0, cut(a[0])), d2 = b[0].slice(0, cut(b[0])); return d1 === d2 ? a[0].slice(cut(a[0]) + 1) - b[0].slice(cut(b[0]) + 1) : d1 < d2 ? -1 : 1; });
    let parts = [];
    // je Satz ein Stück; fehlt mitten im Satz etwas, steht dort „…“
    list.forEach(([k, m]) => { const { ps, w } = words(k); ps.forEach(p => { if (p.t == null) return; const r = runs(p.w.filter(i => m.has(i))); if (!r.length) return;
      let t = r.map(([a, b]) => w.slice(a, b + 1).map(x => x.t).join(' ')).join(' … '); if (!m.has(p.w[p.w.length - 1])) t = t.replace(/[,;:–-]+$/, ''); parts.push(t); }); });
    let ask = ''; const head = parts[0];
    if (parts.length > 1 && head.length < 60 && !/[.!?;,]$/.test(head)) { ask = head.replace(/^\(?\d+(\.\d+)*\)?\s+/, '').replace(/:$/, ''); parts = parts.slice(1); }
    // Begriffserklärung nur, wenn danach „der/ein/Hauptwort“ folgt („Wagen sind abgestellt, …“ ist keine) und es zur Überschrift passt
    const d = parts[0].match(/^(?:(Der|Die|Das|Ein|Eine)\s+)?(\p{Lu}[^.,;:]{2,50}?)\s+(ist|sind)\s+(?:der|die|das|ein|eine|alle|\p{Lu})/u);
    if (d && !/^(Es|Dies|Diese|Dieser|Dieses|Dabei|Dazu|Hier|Sie|Er|Ist|Sind|Wenn|Als)\b/.test(d[2]) && (!ask || ask.toLowerCase().includes(d[2].toLowerCase().slice(0, 6)))) ask = `Was ${d[3]} ${d[1] ? d[1].toLowerCase() + ' ' : ''}${d[2]}?`;
    const bullet = /^\s*[-–•◦]\s*/, text = parts.map(p => bullet.test(p) ? '- ' + p.replace(bullet, '') : p).join('\n');
    const by = {}; list.forEach(([k]) => { const [id, p] = k.split('/'); (by[id] ||= []).push(+p); });
    const src = Object.entries(by).map(([id, ps]) => { const n = docOf(id); return (n.own ? 'Eigene Unterlage „' + n.n.slice(0, 40) + '“' : (n.n.match(/^Ril \d{3}(\.\d{4})?/) || [short(n)])[0]) + ', S. ' + [...new Set(ps)].join(', '); }).join(' · ');
    return { q: ask, a: text, src };
  }
  q('.go', bar).onclick = () => { if (!count()) return; Android.newCard(JSON.stringify(card())); };
  /* Die App meldet: Karte gespeichert → Markierungen weg, Seite bleibt offen */
  window.cardSaved = () => { marks.clear(); show(); paint(); };
  window.MarkKarte = { pieces, clean, card, marks, words };
  paint();
})();
