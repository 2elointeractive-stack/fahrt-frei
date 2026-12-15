/* Liquid Glass mit Lichtbrechung (Vorschau prototype/glas4-vorschau.html, abgenommen 12.12.2026) – in den Farben des jeweiligen App-Designs.
   Stufe aus Einstellungen → Aussehen → Glas-Stärke (Store „glasStark“: 0 Standard · 0,5 Frosted Glass · 1 Liquid Glass).
   1. Klares Glas statt Milchglas: kaum Weichzeichnen, wenig Tönung – man sieht hindurch.
   2. Dicke, gewölbte Kante: alles, was hinter dem Glas liegt, wird zur Kante hin kräftig gebogen und vergrößert,
      Rot/Grün/Blau unterschiedlich stark (Prisma). Die Schrift AUF dem Glas bleibt scharf und gerade.
   3. Helle Lichtkante (oben links stark, unten rechts schwächer) in der Lichtfarbe des Designs.
   4. Damit man Brechung überhaupt sieht, braucht der Hintergrund Struktur: ruhiges Muster in den Design-Farben
      (Lichtpunkte oder Lichtwellen), einmal gemalt, steht still – kostet beim Scrollen nichts.
   Nur Designs mit Glas. Papier/Feed (deckend) und Neon/Kreide (eigener Stil) bleiben unverändert.
   Technik: backdrop-filter mit SVG-Verschiebung – Chrome/Android. iPhone braucht später einen eigenen Weg. */
(function () {
  if (window.G4) return window.G4.tune();
  const doc = document, html = doc.documentElement, NS = 'http://www.w3.org/2000/svg';
  /* Verbiegen (SVG im backdrop-filter) kann nur Chrome. Safari (jedes iPhone) verwirft sonst den ganzen Filter –
     dort gibt es klares Glas mit Lichtkante und Muster, aber ohne Verbiegen. */
  const canBend = /Chrome\//.test(navigator.userAgent) && !/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /* Glas-Stärke aus den Einstellungen, drei Stufen (Wunsch 12.12.2026):
     0 = Glas wie bisher (nichts geändert) · 1 = neues flüssiges Glas, ein Tick mehr Milchglas · 2 = neues Glas, klar.
     level wird intern als 0 / 0,5 / 1 geführt. Brechung, Muster und Lichtkante sind in Stufe 1 und 2 gleich. */
  let saved = 0;   // Grundeinstellung (Wunsch 13.12.2026): Stufe Standard im Standard-Design; wer die Stärke selbst gewählt hat, behält sie
  try { const s = JSON.parse(localStorage.getItem('ff.glasStark')); if (typeof s === 'number') saved = s; } catch (e) {}
  // Vergleichsseite (prototype/glas-stufen.html): Stufe per Adresse, ohne zu speichern; frost=alt zeigt die alte Frosted-Stufe
  const qp = new URLSearchParams(location.search); if (qp.has('glas')) saved = +qp.get('glas') || 0;
  const IN_APP = qp.get('app') === '1';   // Chat in der Android-App: Glas wie GlasBrechung.kt
  // Blätter aus Glas (abgenommen 13.12.2026, Vorschau webapp/vorschau-blatt.html); ?blatt=alt zeigt das alte deckende Blatt
  if (qp.get('blatt') !== 'alt') html.classList.add('blattglas');
  const opt = Object.assign({ level: saved, pattern: 'wellen', alt: qp.get('frost') === 'alt' }, window.G4opt || {});
  function derive() { const L = opt.level <= .01 ? 0 : opt.level < .99 ? .5 : 1; opt.L = L;
    /* Frosted Glass als echte Mitte (13.12.2026): vorher waren Muster, Kante und Brechung wie bei Liquid Glass –
       es wirkte fast gleich. Jetzt: Muster halb so stark, schmale sanfte Kante, kein Regenbogen, Lichtkante leiser. */
    const mid = L === .5 && !opt.alt;
    opt.K = mid ? .45 : 1.3; opt.a = mid ? .7 : 1; opt.disp = mid ? 0 : 1; opt.pat = mid ? .45 : 1;
    opt.clear = L === 1 ? .9 : .45;          // Frosted Glass: mehr Tönung …
    opt.frost = L === 1 ? 0 : 8; }           // … und deutlich weichgezeichnet (px) – heißt seit 12.12. „Frosted Glass“, soll klar milchig wirken
  derive();

  /* ---------- Aussehen der Glasflächen ---------- */
  const st = doc.createElement('style'); st.id = 'g4css';
  st.textContent = `
html.g4 .glass{background:linear-gradient(180deg,color-mix(in srgb,var(--g-top) var(--g4-tint),transparent),color-mix(in srgb,var(--g-bot) var(--g4-tint),transparent));
  box-shadow:var(--g4-in),0 10px 30px rgba(0,0,0,var(--shadow-a))}
html.g4 .tinted{background:linear-gradient(160deg,color-mix(in srgb,var(--hero-a) calc(var(--g4-tint) * .22),transparent),color-mix(in srgb,var(--hero-b) calc(var(--g4-tint) * .1),transparent)),
  linear-gradient(180deg,color-mix(in srgb,var(--g-top) var(--g4-tint),transparent),color-mix(in srgb,var(--g-bot) var(--g4-tint),transparent));
  box-shadow:var(--g4-in),0 14px 34px rgba(0,0,0,var(--shadow-a))}
html.g4 .glass::before,html.g4 .tinted::before{padding:1.2px;
  background:linear-gradient(135deg,var(--g4-r1),color-mix(in srgb,var(--g4-r1) 18%,transparent) 28%,transparent 50%,color-mix(in srgb,var(--g4-r2) 25%,transparent) 72%,var(--g4-r2))}
html.g4 .glass::after{background:linear-gradient(180deg,var(--g4-gloss),transparent)}
#g4bg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .5s cubic-bezier(.2,.9,.25,1)}`;
  doc.head.appendChild(st);

  const rgba = (c, a) => { const m = (c || '').match(/[\d.]+/g); if (!m) return `rgba(255,255,255,${a})`; return `rgba(${m[0]},${m[1]},${m[2]},${a})`; };
  const hexRgb = h => { h = h.trim(); if (h[0] !== '#') return h; if (h.length === 4) h = '#' + [...h.slice(1)].map(x => x + x).join(''); const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16},${n >> 8 & 255},${n & 255})`; };
  const alphaOf = c => { c = (c || '').trim(); if (!c || c === 'transparent') return 0; if (c[0] === '#') return 1; const m = c.match(/[\d.]+/g); return m && m.length > 3 ? +m[3] : 1; };
  const v = n => getComputedStyle(html).getPropertyValue(n).trim();
  function isGlass() {
    return (alphaOf(v('--g-top')) + alphaOf(v('--g-bot'))) / 2 < .9 && !['neon', 'kreide'].includes(html.dataset.design);
  }
  function style() {
    html.dataset.gl = isGlass() ? String(opt.L) : 'x';   // Glas-Stufe für CSS (Blätter aus Glas); x = Design ohne Glas
    const on = isGlass() && opt.L > 0; html.classList.toggle('g4', on); if (!on) return;
    const light = html.dataset.theme === 'light', set = (k, x) => { if (html.style.getPropertyValue(k) !== x) html.style.setProperty(k, x); };
    // Licht der Kante: weiß, leicht in die Lichtfarbe des Designs getönt; Stärke wächst mit dem Regler
    const e1 = v('--edge1') || 'rgba(255,255,255,.7)', A = n => +(n * opt.a).toFixed(3), mix = (c, p) => `color-mix(in srgb,${c} ${Math.round(p * 100)}%,transparent)`;
    set('--g4-tint', Math.round((1 - opt.clear * .72) * 100) + '%');
    set('--g4-r1', mix(light ? 'rgba(255,255,255,.95)' : `color-mix(in srgb,${e1} 45%,rgba(255,255,255,.9))`, opt.a));
    set('--g4-r2', mix(light ? 'rgba(255,255,255,.7)' : `color-mix(in srgb,${e1} 60%,rgba(255,255,255,.45))`, opt.a));
    set('--g4-gloss', light ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.07)');
    set('--g4-in', [`inset 0 1.5px 0 rgba(255,255,255,${A(light ? .95 : .34)})`, `inset 1px 0 0 rgba(255,255,255,${A(light ? .6 : .14)})`,
      `inset 0 -1px 0 rgba(255,255,255,${A(light ? .55 : .12)})`, `inset 0 -18px 26px -22px rgba(255,255,255,${A(light ? .7 : .22)})`,
      light ? `inset 0 0 22px -10px rgba(40,60,110,${A(.1)})` : `inset 0 0 22px -10px rgba(0,0,0,${A(.28)})`].join(','));
  }

  /* ---------- Hintergrund-Muster in den Design-Farben ---------- */
  let cv = null;
  function rnd(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function pattern() {
    const bg = doc.getElementById('bg'); if (!bg) return;
    if (!cv) { cv = doc.createElement('canvas'); cv.id = 'g4bg'; bg.appendChild(cv); }
    const on = isGlass() && opt.L > 0 && opt.pattern !== 'keins'; cv.style.opacity = on ? opt.pat : 0; if (!on) return;
    if (innerWidth < 2 || innerHeight < 2) return;   // versteckt vorgeladen (Chat in der Web-App): noch keine Größe – beim ersten resize gemalt
    const sig = [opt.pattern, html.dataset.design, html.dataset.theme, innerWidth, innerHeight].join(); if (cv.dataset.sig === sig) return; cv.dataset.sig = sig;   // nur neu malen, wenn nötig (Regler ändert nur die Deckkraft)
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const light = html.dataset.theme === 'light';
    const cols = [v('--blob1'), v('--blob2'), v('--blob3'), hexRgb(v('--accent')), hexRgb(v('--hero-a') || v('--accent')), hexRgb(v('--hero-b') || v('--accent'))];
    const R = rnd(7 + (html.dataset.design || '').length * 131);
    if (opt.pattern === 'wellen') return waves(x, W, H, cols, light);
    // Lichtpunkte (Bokeh): weiche und klare Scheiben, groß und klein, ruhig verteilt
    const n = Math.round(W * H / 10500);
    for (let i = 0; i < n; i++) {
      const r = 5 + Math.pow(R(), 2.4) * 46, px = R() * W, py = R() * H, c = cols[Math.floor(R() * cols.length)];
      const a = (light ? .1 : .1) + R() * (light ? .16 : .2), soft = R() < .6;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, rgba(c, a * .75)); g.addColorStop(soft ? .55 : .86, rgba(c, a)); g.addColorStop(soft ? 1 : .97, rgba(c, soft ? 0 : a * 1.1)); g.addColorStop(1, rgba(c, 0));
      x.filter = soft ? `blur(${4 + R() * 8}px)` : 'none'; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    x.filter = 'none';
  }
  // Lichtwellen (wie Licht am Boden eines Beckens), in Akzent- und Fleckfarben
  function waves(x, W, H, cols, light) {
    const s = 1.5, w = Math.ceil(W / s), h = Math.ceil(H / s), im = x.createImageData(w, h), d = im.data;
    const calm = ['schwarz', 'stellwerk'].includes(html.dataset.design);   // zurückhaltende Designs: leiseres Muster
    const c1 = (cols[3].match(/[\d.]+/g) || [255, 255, 255]).map(Number), c2 = (cols[1].match(/[\d.]+/g) || c1).map(Number);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      // Wasser-Lichtnetz (bekannte „Caustic“-Formel), eine Masche ≈ 300 px
      const px = (i * s / 170) * 6.2832 - 250, py = (j * s / 170) * 6.2832 - 250; let ix = px, iy = py, c = 1;
      for (let k = 0; k < 5; k++) { const t = 2.1 * (1 - 3.5 / (k + 1)); const nx = px + Math.cos(t - ix) + Math.sin(t + iy), ny = py + Math.sin(t - iy) + Math.cos(t + ix); ix = nx; iy = ny;
        c += 1 / Math.hypot(px / (Math.sin(ix + t) / .005), py / (Math.cos(iy + t) / .005)); }
      c /= 5; c = 1.17 - Math.pow(c, 1.4); const val = Math.min(1, Math.pow(Math.abs(c), 8));
      const m = (Math.sin(i * s * .02 + j * s * .013) + 1) / 2, o = (j * w + i) * 4;   // in px gerechnet wie Android (GlasBrechung.kt waves) – gleiche Farbverläufe
      // helle Linien: Design-Farbe, in der Mitte der Linie fast weiß (wie Licht im Wasser)
      const wv = light ? 0 : val * val * .55;
      d[o] = (c1[0] * m + c2[0] * (1 - m)) * (1 - wv) + 255 * wv; d[o + 1] = (c1[1] * m + c2[1] * (1 - m)) * (1 - wv) + 255 * wv; d[o + 2] = (c1[2] * m + c2[2] * (1 - m)) * (1 - wv) + 255 * wv;
      d[o + 3] = Math.round(255 * val * (light ? .32 : calm ? .3 : .5));
    }
    const t = doc.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(im, 0, 0);
    x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, W, H);
  }

  /* ---------- Lichtbrechung: dicke gewölbte Kante ---------- */
  const svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none';
  const defs = doc.createElementNS(NS, 'defs'); svg.appendChild(defs); doc.body.appendChild(svg);
  const cache = new Map();
  /* Verschiebung je Punkt: Mitte ruhig, zur Kante steil (wie ein gerundeter Glasrand) – R/G = x/y, 128 = keine */
  function mapURL(w, h, r, b) {
    const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
    const hx = w / 2, hy = h / 2, ix = hx - r, iy = hy - r;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + .5 - hx, py = j + .5 - hy, ax = Math.abs(px), ay = Math.abs(py), qx = ax - ix, qy = ay - iy;
      let dist, nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; }
      else if (hx - ax < hy - ay) { dist = hx - ax; nx = 1; ny = 0; } else { dist = hy - ay; nx = 0; ny = 1; }
      nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1;
      const t = Math.min(1, Math.max(0, dist / b)), u = 1 - t;
      const f = .55 * u * u + .45 * (1 - Math.sqrt(Math.max(0, 1 - u * u)));   // breite Wölbung + steiler Rand
      const o = (j * w + i) * 4;
      d[o] = 128 + Math.round(-nx * f * 127); d[o + 1] = 128 + Math.round(-ny * f * 127); d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c.toDataURL();
  }
  function filterFor(w, h, r, kind) {
    const K = opt.K, m = Math.min(w, h);
    const b = kind === 'btn' ? m / 2 : kind === 'bar' ? m * .5 : Math.max(16, Math.min(40, m * .26));
    const S = (kind === 'btn' ? m * .7 : kind === 'bar' ? m * .95 : b * 2.2) * K, disp = (kind === 'card' ? .12 : .2) * opt.disp;
    const key = `${w}x${h}r${r}k${K}d${opt.disp}${kind}`; if (cache.has(key)) return cache.get(key);
    const id = 'g4f' + cache.size, f = doc.createElementNS(NS, 'filter');
    f.id = id; for (const [k, x] of [['x', 0], ['y', 0], ['width', w], ['height', h], ['filterUnits', 'userSpaceOnUse'], ['primitiveUnits', 'userSpaceOnUse'], ['color-interpolation-filters', 'sRGB']]) f.setAttribute(k, x);
    const pass = (sc, n, keep) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${sc.toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/>
      <feColorMatrix in="d${n}" type="matrix" values="${keep}" result="${n}"/>`;
    f.innerHTML = `<feImage href="${mapURL(w, h, r, b)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>
      ${pass(S * (1 + disp), 'r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${pass(S, 'g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0')}
      ${pass(S * (1 - disp), 'b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0')}
      <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/><feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>`;
    defs.appendChild(f); cache.set(key, id); return id;
  }
  const FLOAT = '#tabs .bar,#helpdock', SEL = '.glass,.tinted,' + FLOAT;
  const alphaBg = el => { const cs = getComputedStyle(el), a = c => { const m = c.match(/[\d.]+/g); return m ? (m.length > 3 ? +m[3] : 1) : 0; };
    let x = cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? 0 : a(cs.backgroundColor);
    const s = (cs.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(a); if (s.length) x = Math.max(x, Math.min(...s)); return x; };
  const base = new WeakMap();
  // immer ganz zurück auf den Stil der App: Brechung UND eigene Lichtkante (beides unabhängig prüfen)
  // g4b merkt sich „hier steht unser Filter“ (g4 wird bei jedem Design-Wechsel geleert, damit neu gerechnet wird)
  function off(el) { if (el.dataset.g4b) el.style.backdropFilter = el.style.webkitBackdropFilter = '';
    if (/g4-in/.test(el.style.boxShadow || '')) el.style.boxShadow = ''; delete el.dataset.g4; delete el.dataset.g4b; }
  function apply(el) {
    if (!html.classList.contains('g4')) return off(el);
    const kind = el.matches('#helpdock') ? 'btn' : el.matches('#tabs .bar') ? 'bar' : 'card';
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (w < 24 || h < 20) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const key = `${w}x${h}x${Math.round(r)}x${opt.K}x${opt.clear}x${html.dataset.design}`; if (el.dataset.g4 === key) return;
    if (kind === 'bar') { off(el); if (alphaBg(el) > .7) return; }   // fast deckende Leiste (z. B. Peach) ist kein Glas → bleibt
    if (!base.has(el) || kind === 'bar') { if (el.dataset.g4b) el.style.backdropFilter = el.style.webkitBackdropFilter = ''; const b0 = getComputedStyle(el).backdropFilter; base.set(el, b0 && b0 !== 'none' ? b0 : ''); }
    // Milchglas je nach Stufe: Stufe 2 fast klar, Stufe 1 ein Tick weicher
    const blur = ((kind === 'card' ? (1 - opt.clear) * 1.5 : 4) + opt.frost * (kind === 'card' ? 1 : 1.6)).toFixed(1);
    const rest = (base.get(el) || '').replace(/blur\(\s*[\d.]+px\s*\)/, '').trim() || 'saturate(1.35)';
    /* Chat in der Android-App (?app=1, 13.12.2026): kein Biegen – das SVG-Biegen rechnet die WebView bei jedem Bild auf dem
       Prozessor → Chat ruckelte. Liquid Glass dort ohne Filter (klar), Frosted Glass nur Weichzeichnen (Grafikkarte, günstig).
       Web-App und Vorschau bleiben unverändert. */
    let val = (canBend && !IN_APP ? `url(#${filterFor(w, h, Math.round(r), kind)}) ` : '') + `blur(${blur}px) ${rest}`;
    // (Versuch „nur äußere Flächen biegen“ am 13.12.2026 verworfen – Nutzer: lieber ruhig ohne Biegen)
    // Glas in einer Glasfläche (Pillen, Knöpfe) nicht noch einmal weichzeichnen – wie in der App, spart Rechenzeit beim Scrollen
    if (IN_APP) val = opt.frost && !el.parentElement.closest(SEL) ? `blur(${blur}px)` : 'none';
    // Kacheln auf einem Glas-Blatt: das Blatt ist schon Glas. Ein eigener Filter sähe im Browser nur das Blatt ohne den Hintergrund
    // dahinter und würde dadurch grau (helle Designs, Frosted/Liquid) – also ohne Filter, nur Glasfarbe und Lichtkante
    if (html.classList.contains('blattglas') && el.closest('.sheet')) val = 'none';
    el.style.backdropFilter = val; el.style.webkitBackdropFilter = val; el.dataset.g4 = key; el.dataset.g4b = 1;
    // eigener Schatten des Designs bleibt (jedes Mal frisch gelesen – er ändert sich mit dem Design)
    if (kind !== 'card') { el.style.boxShadow = ''; const s0 = getComputedStyle(el).boxShadow; el.style.boxShadow = 'var(--g4-in)' + (s0 && s0 !== 'none' ? ',' + s0 : ''); }
  }
  let pend = false;
  function scan() { pend = false; doc.querySelectorAll(SEL).forEach(apply); }
  function later() { if (!pend) { pend = true; requestAnimationFrame(scan); } }
  const ro = new ResizeObserver(later);
  // nur neu einlesen, wenn wirklich Glas dazukam – reine Text-Änderungen (Zähler, Symbole) liefen sonst jedes Bild durch alle Glasflächen
  new MutationObserver(m => { let neu = false; for (const x of m) x.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches(SEL)) { ro.observe(n); neu = true; } else { const L = n.querySelectorAll(SEL); if (L.length) { neu = true; L.forEach(e => ro.observe(e)); } } }); if (neu) later(); })
    .observe(doc.body, { childList: true, subtree: true });
  function tune() { style(); pattern(); doc.querySelectorAll(SEL).forEach(e => { delete e.dataset.g4; }); later(); }
  new MutationObserver(tune).observe(html, { attributes: true, attributeFilter: ['data-design', 'data-theme'] });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(pattern, 150); });
  doc.querySelectorAll(SEL).forEach(e => ro.observe(e));
  window.G4 = { tune, set(o) { Object.assign(opt, o); derive(); tune(); }, opt, cache };
  tune();
})();
