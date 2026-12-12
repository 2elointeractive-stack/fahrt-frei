/* Designs wie Theme.kt: Hell, Dämmerung, Nacht und die weiteren (designs.html, abgenommen 09.12.2026).
   „Auto“: hell am Tag, Dämmerung um Sonnenauf-/-untergang, Nacht danach (Sonne über Köln, ohne Internet). */
'use strict';
const Themes = (() => {
  const P = (o) => o;
  const BASE = {
    light: P({ id: 'light', light: true, bg: '#eef2f8', blob1: 'rgba(120,160,255,.42)', blob2: 'rgba(100,214,180,.36)', blob3: 'rgba(255,196,150,.34)', text: '#15213a', fg: '21,33,58', muted: 'rgba(21,33,58,.64)', faint: 'rgba(21,33,58,.42)',
      gTop: 'rgba(255,255,255,.74)', gBot: 'rgba(255,255,255,.46)', edge1: '#ffffff', edge2: 'rgba(255,255,255,.25)', edge3: 'rgba(21,33,58,.05)', edge4: 'rgba(255,255,255,.8)',
      accent: '#3d6ff5', onAccent: '#ffffff', accTop: '#5b8cff', accBot: '#3d6ff5', green: '#119c66', yellow: '#c98a00', red: '#e03e44', sheet: 'rgb(248,250,255)', shadowA: .12 }),
    dark: P({ id: 'dark', bg: '#0a1120', blob1: 'rgba(64,120,255,.38)', blob2: 'rgba(30,190,160,.24)', blob3: 'rgba(120,80,220,.22)', text: '#eef2f7', fg: '238,242,247', muted: 'rgba(238,242,247,.64)', faint: 'rgba(238,242,247,.40)',
      gTop: 'rgba(255,255,255,.13)', gBot: 'rgba(255,255,255,.06)', edge1: 'rgba(255,255,255,.6)', edge2: 'rgba(255,255,255,.07)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,255,255,.38)',
      accent: '#7cc4ff', onAccent: '#06203a', accTop: '#8fd0ff', accBot: '#58aef5', green: '#3ddc97', yellow: '#ffc845', red: '#ff6b6b', sheet: 'rgb(24,32,50)', shadowA: .25 }),
    dusk: P({ id: 'dusk', bg: '#2a2340', blob1: 'rgba(255,146,96,.36)', blob2: 'rgba(170,110,230,.34)', blob3: 'rgba(255,196,130,.24)', text: '#f7f1ea', fg: '247,241,234', muted: 'rgba(247,241,234,.68)', faint: 'rgba(247,241,234,.44)',
      gTop: 'rgba(255,255,255,.15)', gBot: 'rgba(255,255,255,.06)', edge1: 'rgba(255,236,220,.7)', edge2: 'rgba(255,255,255,.08)', edge3: 'rgba(255,255,255,.04)', edge4: 'rgba(255,220,200,.42)',
      accent: '#ffb48a', onAccent: '#3a1a0a', accTop: '#ffc6a3', accBot: '#ff9e6e', green: '#5fe0a5', yellow: '#ffcf5c', red: '#ff8080', sheet: 'rgb(46,36,66)', shadowA: .28 }),
  };
  const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const alphaOf = (c) => c === 'transparent' ? 0 : c.startsWith('#') ? 1 : +(c.match(/[\d.]+/g)[3] ?? 1);
  /* wie Themes.mk in Theme.kt */
  function mk(id, label, light, bg, b1, b2, b3, tx, gt, gb, e1, e2, ac, ac2, sheet, sh, onAc) {
    const [r, g, b] = rgbOf(tx), [ar, ag, ab] = rgbOf(ac), bright = (ar * 299 + ag * 587 + ab * 114) / 1000 > 160;
    const e1c = e1.startsWith('#') ? `rgba(${rgbOf(e1).join(',')},${.2})` : e1.replace(/,([\d.]+)\)$/, (m, a) => `,${(+a * .2).toFixed(3)})`);
    return { id, label, light, bg, blob1: b1, blob2: b2, blob3: b3, text: tx, fg: `${r},${g},${b}`, muted: `rgba(${r},${g},${b},.64)`, faint: `rgba(${r},${g},${b},.42)`,
      gTop: gt, gBot: gb, edge1: e1, edge2: alphaOf(e1) ? e1c : 'transparent', edge3: `rgba(${r},${g},${b},.05)`, edge4: e2,
      accent: ac, onAccent: onAc || (bright ? '#14141c' : '#ffffff'), accTop: ac, accBot: ac, acc2: ac2,
      green: light ? '#119c66' : '#3ddc97', yellow: light ? '#c98a00' : '#ffc845', red: light ? '#e03e44' : '#ff6b6b', sheet, shadowA: sh };
  }
  const MORE = [
    mk('stellwerk', 'Stellwerk', false, '#101613', 'rgba(255,200,60,.10)', 'rgba(60,200,120,.10)', 'rgba(255,200,60,.06)', '#e8efe9', 'rgba(255,255,255,.08)', 'rgba(255,255,255,.035)', 'rgba(255,214,90,.55)', 'rgba(255,255,255,.18)', '#ffd25a', '#7be08f', '#1a221e', .35),
    mk('nordlicht', 'Nordlicht', false, '#071622', 'rgba(40,230,170,.34)', 'rgba(150,90,255,.30)', 'rgba(40,160,255,.22)', '#ecfaf6', 'rgba(255,255,255,.12)', 'rgba(255,255,255,.05)', 'rgba(160,255,220,.6)', 'rgba(200,170,255,.35)', '#5ff2c2', '#b59bff', '#0f2433', .3),
    mk('papier', 'Papier', true, '#f6f0e4', 'transparent', 'transparent', 'transparent', '#2b2116', '#fffaf1', '#fffaf1', '#e3d7c1', '#e3d7c1', '#c0392b', '#8e5a2b', '#fffaf1', .08),
    mk('schwarz', 'Schwarz', false, '#000000', 'rgba(90,120,255,.16)', 'transparent', 'rgba(140,90,255,.10)', '#ffffff', 'rgba(255,255,255,.07)', 'rgba(255,255,255,.04)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,.15)', '#ffffff', '#9fb6ff', '#111114', 0),
    mk('feed', 'Feed', true, '#fafafa', 'transparent', 'transparent', 'transparent', '#111114', '#ffffff', '#ffffff', '#e2e2e8', '#e2e2e8', '#ff4f7b', '#a54dff', '#ffffff', .06, '#ffffff'),
    mk('kreide', 'Kreide', false, '#1c3328', 'transparent', 'transparent', 'transparent', '#f1f4ec', 'rgba(255,255,255,.04)', 'rgba(255,255,255,.02)', 'rgba(241,244,236,.55)', 'rgba(241,244,236,.4)', '#ffe38a', '#9fe3ff', '#22392e', 0),
    mk('neon', 'Neon', false, '#0b0716', 'rgba(255,63,210,.28)', 'rgba(63,240,255,.22)', 'rgba(120,60,255,.25)', '#f5f0ff', 'rgba(20,10,40,.55)', 'rgba(20,10,40,.55)', '#3ff0ff', '#ff3fd2', '#3ff0ff', '#ff3fd2', '#140c26', 0),
    mk('pastell', 'Pastell', true, '#f7f3ff', 'rgba(255,190,220,.55)', 'rgba(170,230,210,.55)', 'rgba(200,180,255,.55)', '#2a2340', 'rgba(255,255,255,.72)', 'rgba(255,255,255,.6)', '#ffffff', '#ffffff', '#7d5cff', '#ff7eb3', '#fdfbff', .1, '#ffffff'),
    /* 0.18.0: die erste Leiste der App als eigenes Design (Wunsch 10.12.): Mitternachtsblau mit warmem Champagner-Gold */
    mk('klassik', 'Klassik', false, '#111a33', 'rgba(70,110,230,.34)', 'rgba(242,200,121,.16)', 'rgba(120,90,210,.20)', '#f3f0e8', 'rgba(255,255,255,.13)', 'rgba(255,255,255,.05)', 'rgba(255,240,210,.62)', 'rgba(255,230,190,.36)', '#f2c879', '#9fb8ff', '#1a223e', .28, '#2a1e08'),
  ];
  /* Leiste unten je Design (keine eigene Einstellung, Wunsch 10.12.): Social ist der Standard */
  const BAR = { light: 'vD', dusk: 'vD', dark: 'vD', feed: 'vD', nordlicht: 'vE', neon: 'vF', pastell: 'vG', schwarz: 'vG', stellwerk: 'vC', papier: 'vB', kreide: 'vB', klassik: 'vA' };
  /* Accent je Grund-Design: kick1, kick2, heroA, heroB (Ui.kt) – die weiteren Designs nehmen accent/acc2 */
  const ACC = { dusk: ['#ffc6a3', '#e7a0ff', '#ff9e6e', '#b27ae6'], dark: ['#7cc4ff', '#b49bff', '#6a8cff', '#9b7bff'], light: ['#3d6ff5', '#8b5cf6', '#5b8cff', '#8b5cf6'] };
  const byId = (id) => BASE[id === 'auto' ? 'light' : id] || MORE.find(p => p.id === id) || BASE.light;

  /* Sonne über Köln (Näherung nach NOAA, wie Sun.today) → Minuten nach Mitternacht */
  function sun() {
    const c = new Date(), start = new Date(c.getFullYear(), 0, 0), n = Math.floor((c - start) / 864e5);
    const g = 2 * Math.PI / 365 * (n - 1), cos = Math.cos, sin = Math.sin, rad = Math.PI / 180;
    const eq = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g));
    const decl = 0.006918 - 0.399912 * cos(g) + 0.070257 * sin(g) - 0.006758 * cos(2 * g) + 0.000907 * sin(2 * g) - 0.002697 * cos(3 * g) + 0.00148 * sin(3 * g);
    const lat = 50.94 * rad, LON = 6.96;
    const x = Math.max(-1, Math.min(1, cos(90.833 * rad) / (cos(lat) * cos(decl)) - Math.tan(lat) * Math.tan(decl)));
    const ha = Math.acos(x) / rad, off = -c.getTimezoneOffset();
    return [Math.floor(720 - 4 * (LON + ha) - eq + off), Math.floor(720 - 4 * (LON - ha) - eq + off)];
  }
  function autoId() {
    const c = new Date(), min = c.getHours() * 60 + c.getMinutes(), [rise, set] = sun();
    if (min >= rise + 30 && min < set - 45) return 'light';
    if ((min >= set - 45 && min < set + 60) || (min >= rise - 45 && min < rise + 30)) return 'dusk';
    return 'dark';
  }

  const T = {
    MORE,
    choices: () => [['auto', 'Auto'], ['dusk', 'Dämmerung'], ['light', 'Hell'], ['dark', 'Nacht']].concat(MORE.map(p => [p.id, p.label])),   // Standard Dämmerung zuerst (Wunsch 12.12.2026)
    byId,
    get mode() { return Store.get('theme', 'dusk'); },
    set mode(v) { Store.set('theme', v); T.update(); },
    p: BASE.dusk,
    /* CSS-Variablen der App (und der Blätter: Chat, Helfer, Anlagen, Symbole) */
    vars(p = T.p) {
      return { page: p.bg, bg: p.bg, blob1: p.blob1, blob2: p.blob2, blob3: p.blob3, text: p.text, muted: p.muted, faint: p.faint, fg: p.fg,
        'g-top': p.gTop, 'g-bot': p.gBot, edge1: p.edge1, edge2: p.edge2, edge3: p.edge3, edge4: p.edge4,
        accent: p.accent, 'accent-rgb': rgbOf(p.accent.startsWith('#') ? p.accent : '#ffffff').join(','), 'on-accent': p.onAccent,
        'acc-top': p.accTop, 'acc-bot': p.accBot, 'accent-grad': `linear-gradient(180deg,${p.accTop},${p.accBot})`,
        green: p.green, yellow: p.yellow, red: p.red, sheet: p.sheet, 'shadow-a': p.shadowA, shadow: `0 10px 30px rgba(0,0,0,${p.shadowA})`,
        /* Accent in Ui.kt: kleine Überschrift (kick), Heute-Karte (hero), Serie (fire) */
        kick1: ACC[p.id] ? ACC[p.id][0] : p.accent, kick2: ACC[p.id] ? ACC[p.id][1] : p.acc2 || p.accent,
        'hero-a': ACC[p.id] ? ACC[p.id][2] : p.accent, 'hero-b': ACC[p.id] ? ACC[p.id][3] : p.acc2 || p.accent, fire1: '#ff9f5a', fire2: '#ff6b8b' };
    },
    apply(el) { const v = T.vars(), s = el && el.style; if (!s) return; for (const k in v) s.setProperty('--' + k, v[k]); el.dataset.design = T.p.id; },
    /* Gibt true zurück, wenn sich das Design geändert hat */
    update() {
      const m = T.mode, n = byId(m === 'auto' ? autoId() : m);
      document.documentElement.dataset.theme = n.light ? 'light' : 'dark';
      document.documentElement.dataset.design = n.id;
      document.documentElement.dataset.bar = BAR[n.id] || 'vD';
      const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = n.bg;
      if (n === T.p && T.done) return false;
      T.p = n; T.done = true; T.apply(document.documentElement);
      // eingebettete Seiten (Chat, Anlagen, Helfer) gleich mitziehen – egal, wer das Design wechselt (12.12.2026:
      // sonst blieb der Chat bei einem Wechsel ohne restyleAll dunkel → helle Schrift auf hellem „Papier“)
      setTimeout(() => { try { WebSheet.restyle(); if (HelpWeb.restyle) HelpWeb.restyle(); } catch (e) {} }, 0);
      return true;
    },
  };
  return T;
})();
