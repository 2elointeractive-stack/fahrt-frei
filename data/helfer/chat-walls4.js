/* Fahrt frei – Chat-Hintergründe, Satz 4 (12.12.2026) · 2Elo Interactive
   Allgemein gehalten (keine Bahn-Motive), flach gezeichnet, mit Tiefe durch Ebenen, Licht und Farbe.
   Jede Szene: s(dark, A, B) → SVG-Text (390×844, füllt den Chat), A/B = Akzentfarben des Designs. */
'use strict';
const W4 = (() => {
  const W = 390, H = 844;
  const rnd = (seed) => { let x = seed % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647, (x - 1) / 2147483646); };
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
  const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const rg = (id, stops, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const f = (n) => n.toFixed(1);
  /* weiche Hügelkette (Bezier durch Punkte) */
  const soft = (pts, bottom = H + 10) => { let d = `M-20 ${bottom}L${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2; d += `C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`; }
    return d + `L${W + 20} ${bottom}Z`; };
  const ridge = (y, amp, n, seed, sharp = false, bottom = H + 10) => { const r = rnd(seed), pts = [];
    for (let i = 0; i <= n; i++) pts.push([-20 + (i + (sharp ? (r() - .5) * .6 : 0)) * (W + 40) / n, y - amp * (sharp ? (i % 2 ? .3 + r() * .7 : r() * .28) : r())]);
    return sharp ? `M-20 ${bottom}` + pts.map(p => `L${f(p[0])} ${f(p[1])}`).join('') + `L${W + 20} ${bottom}Z` : soft(pts, bottom); };
  const stars = (n, seed, y1, col = '#fff') => { const r = rnd(seed); let s = '';
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * y1, z = r(); s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(.35 + z * z * 1.3)}" fill="${col}" opacity="${f(.25 + z * .7)}"/>`; }
    return s; };
  const glint = (x, y, s, col = '#fff') => `<g opacity=".9"><circle cx="${x}" cy="${y}" r="${s * .45}" fill="${col}"/><path d="M${x - s * 3} ${y}H${x + s * 3}M${x} ${y - s * 3}V${y + s * 3}" stroke="${col}" stroke-width=".7" opacity=".6"/></g>`;
  /* Tanne */
  const pine = (x, y, s, c) => `<path d="M${f(x)} ${f(y - s * 4)}L${f(x + s * .9)} ${f(y - s * 2.6)}H${f(x + s * .45)}L${f(x + s * 1.3)} ${f(y - s * 1.3)}H${f(x + s * .7)}L${f(x + s * 1.6)} ${f(y)}H${f(x - s * 1.6)}L${f(x - s * .7)} ${f(y - s * 1.3)}H${f(x - s * 1.3)}L${f(x - s * .45)} ${f(y - s * 2.6)}H${f(x - s * .9)}Z" fill="${c}"/>`;
  const forest = (y, seed, n, s0, s1, c) => { const r = rnd(seed); let g = ''; for (let i = 0; i < n; i++) { const x = -10 + r() * (W + 20), s = s0 + r() * (s1 - s0); g += pine(x, y + r() * 14, s, c); } return g + `<rect x="-10" y="${y + 6}" width="${W + 20}" height="${H}" fill="${c}"/>`; };
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  /* ---------------- 1 · Bergsee ---------------- */
  const bergsee = (d) => {
    const sky = d ? [[0, '#070b1f'], [.45, '#18204a'], [.68, '#3b3266'], [.75, '#6b4a7a']] : [[0, '#7fb2f0'], [.5, '#b9d3f2'], [.7, '#f6d6c4'], [.75, '#ffd2a8']];
    const m = d ? ['#2a2d5c', '#1f2249', '#151837', '#0c0f26'] : ['#a9b6d8', '#8494c2', '#5f6fa3', '#3d4b7d'];
    const lake = d ? [[0, '#2d2a55'], [1, '#090c1f']] : [[0, '#f2cdb8'], [1, '#6f86b8']];
    const mtn = (i, y, a, s) => `<path d="${ridge(y, a, 9, s, true, 640)}" fill="${m[i]}"/>`;
    const peaks = mtn(0, 470, 150, 11) + mtn(1, 520, 120, 23) + mtn(2, 575, 90, 37);
    const snow = `<path d="${ridge(470, 150, 9, 11, true, 640)}" fill="url(#snow)" opacity="${d ? .28 : .6}"/>` + `<rect y="560" width="${W}" height="90" fill="url(#mist)"/>`;
    return svg(lg('sky', sky) + lg('lk', lake) + lg('snow', [[0, d ? '#cfd8ff' : '#fff', .95], [.3, '#fff', 0]]) + lg('mist', [[0, d ? '#8f88c8' : '#fff', 0], [.6, d ? '#8f88c8' : '#fff', d ? .22 : .5], [1, d ? '#8f88c8' : '#fff', 0]]) + rg('moon', [[0, d ? '#fff6dc' : '#fff4e0', .9], [1, d ? '#fff6dc' : '#ffe2c0', 0]]) +
      `<clipPath id="lc"><rect y="640" width="${W}" height="${H}"/></clipPath>`,
      `<rect width="${W}" height="${H}" fill="url(#sky)"/>` + (d ? stars(170, 7, 470) + glint(300, 90, 2.4) + glint(70, 210, 1.8) : '') +
      `<circle cx="285" cy="${d ? 230 : 330}" r="120" fill="url(#moon)"/><circle cx="285" cy="${d ? 230 : 330}" r="${d ? 26 : 38}" fill="${d ? '#fbf3dd' : '#fff1dc'}"/>` +
      peaks + snow + `<path d="${ridge(615, 40, 14, 51, false, 650)}" fill="${m[3]}"/>` +
      `<rect y="640" width="${W}" height="${H - 640}" fill="url(#lk)"/>` +
      `<g clip-path="url(#lc)" transform="translate(0 1280) scale(1 -1)" opacity="${d ? .32 : .28}">${peaks}<path d="${ridge(615, 40, 14, 51, false, 650)}" fill="${m[3]}"/></g>` +
      `<g stroke="${d ? '#fbf3dd' : '#fff'}" stroke-linecap="round" opacity="${d ? .5 : .7}">` + [660, 674, 690, 708, 730].map((y, i) => `<path d="M${285 - 40 + i * 6} ${y}h${70 - i * 12}" stroke-width="${2 - i * .3}"/>`).join('') + `</g>` +
      forest(760, 5, 26, 10, 22, d ? '#05071a' : '#4a5a8c'));
  };

  /* ---------------- 2 · Dünen ---------------- */
  const duenen = (d) => {
    const sky = d ? [[0, '#070a22'], [.5, '#1f1d4d'], [.72, '#5b3b6e'], [.8, '#b0607a']] : [[0, '#9cc4ec'], [.45, '#f4d6c0'], [.72, '#ffc79a'], [.8, '#ffb27f']];
    /* [Lichtseite, Schattenseite] von hinten nach vorn */
    const C = d ? [['#4a3a78', '#2a2150'], ['#3b2f66', '#1f1940'], ['#2d2452', '#161230'], ['#211a40', '#0e0b22'], ['#161230', '#070616']]
      : [['#f6c08f', '#d98a63'], ['#f0a874', '#c7704b'], ['#e8945f', '#b25a38'], ['#db7c48', '#984628'], ['#c9663a', '#7c351c']];
    /* Düne: sanfte Luvseite links, scharfer Kamm, steile Leeseite rechts im Schatten, feine Rippeln auf der Lichtseite */
    /* Düne als weiche Welle: Punkte [x,y]; an jedem Kamm (Hochpunkt) fällt die Schattenseite geschwungen nach rechts unten ab */
    const dune = (i, pts) => { const [lit, sh] = C[i]; let g = `<path d="${soft(pts)}" fill="${lit}"/>`;
      for (let k = 1; k < pts.length - 1; k++) { const [cx, cy] = pts[k], [vx, vy] = pts[k + 1]; if (cy >= pts[k - 1][1] || cy >= vy) continue;
        const mx = (cx + vx) / 2, depth = Math.min(H + 10, cy + 260);
        g += `<path d="M${f(cx)} ${f(cy)}C${f(mx)} ${f(cy)} ${f(mx)} ${f(vy)} ${f(vx)} ${f(vy)}L${f(vx + 30)} ${depth}C${f(cx + 70)} ${f(depth - 40)} ${f(cx - 30)} ${f(cy + 90)} ${f(cx)} ${f(cy)}Z" fill="${sh}"/>` +
          `<path d="M${f(cx - 70)} ${f(cy + 14)}C${f(cx - 40)} ${f(cy + 2)} ${f(cx - 15)} ${f(cy)} ${f(cx)} ${f(cy)}" stroke="#fff" stroke-opacity="${d ? .18 : .45}" stroke-width="1.6" fill="none"/>`; }
      return g; };
    return svg(lg('sky', sky) + rg('sun', [[0, d ? '#fff3d6' : '#fff8e6', .9], [.35, d ? '#ffc98a' : '#ffe2b0', .35], [1, '#ffc98a', 0]]),
      `<rect width="${W}" height="${H}" fill="url(#sky)"/>` + (d ? stars(150, 19, 420) + glint(80, 120, 2) : '') +
      `<circle cx="250" cy="${d ? 300 : 430}" r="190" fill="url(#sun)"/><circle cx="250" cy="${d ? 300 : 430}" r="${d ? 28 : 46}" fill="${d ? '#fff2d4' : '#fff6e4'}"/>` +
      (d ? '' : `<g fill="#fff" opacity=".45"><rect x="40" y="250" width="140" height="7" rx="3.5"/><rect x="70" y="266" width="90" height="6" rx="3"/><rect x="250" y="180" width="110" height="6" rx="3"/></g>`) +
      `<path d="${ridge(500, 40, 6, 71)}" fill="${d ? '#3a2d63' : '#f3c9a6'}" opacity=".8"/>` +
      dune(0, [[-20, 540], [120, 520], [290, 470], [430, 520]]) +
      dune(1, [[-20, 560], [90, 540], [200, 600], [330, 560], [430, 590]]) +
      dune(2, [[-20, 650], [150, 600], [300, 670], [430, 640]]) +
      dune(3, [[-20, 700], [70, 690], [240, 730], [380, 690], [440, 720]]) +
      dune(4, [[-20, 800], [180, 760], [330, 820], [430, 800]]));
  };

  /* ---------------- 3 · Tiefsee ---------------- */
  const tiefsee = (d) => {
    const sea = d ? [[0, '#0c4a6e'], [.35, '#0a2c4f'], [1, '#030b1f']] : [[0, '#7fe0f0'], [.4, '#2fa7c9'], [1, '#0d4a7a']];
    const r = rnd(41); let rays = '', dots = '', weed = '';
    for (let i = 0; i < 7; i++) { const x = 20 + i * 60 + r() * 30, w = 18 + r() * 40; rays += `<path d="M${f(x)} -10L${f(x + w)} -10L${f(x + w * 2.6 + 60)} ${H * .8}L${f(x + 40)} ${H * .8}Z" fill="url(#ray)" opacity="${f(.4 + r() * .5)}"/>`; }
    for (let i = 0; i < 90; i++) { const z = r(); dots += `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(.6 + z * 1.8)}" fill="#fff" opacity="${f(.08 + z * .25)}"/>`; }
    const kelp = (x, h, c, w) => { let p = `M${x} ${H + 10}`; for (let y = 0; y < h; y += 30) p += `Q${x + (y / 30 % 2 ? w : -w)} ${H - y - 15} ${x} ${H - y - 30}`; return `<path d="${p}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`; };
    weed = [[30, 300, 16], [60, 220, 12], [345, 340, 18], [370, 240, 12], [320, 180, 10]].map(([x, h, w]) => kelp(x, h, d ? '#06243c' : '#0b5e7c', w)).join('');
    const fish = (x, y, s, o) => `<path d="M${x} ${y}c${8 * s} ${-6 * s} ${18 * s} ${-6 * s} ${24 * s} 0c${-6 * s} ${6 * s} ${-16 * s} ${6 * s} ${-24 * s} 0zM${x + 24 * s} ${y}l${7 * s} ${-5 * s}v${10 * s}z" fill="${d ? '#9fd8ff' : '#e9fbff'}" opacity="${o}"/>`;
    let school = ''; const r2 = rnd(77); for (let i = 0; i < 16; i++) school += fish(220 + r2() * 110, 380 + r2() * 120, .5 + r2() * .35, f(.25 + r2() * .35));
    return svg(lg('sea', sea) + lg('ray', [[0, '#fff', .22], [1, '#fff', 0]]) + rg('glow', [[0, '#bff4ff', .35], [1, '#bff4ff', 0]], .5, 0, .7),
      `<rect width="${W}" height="${H}" fill="url(#sea)"/><rect width="${W}" height="420" fill="url(#glow)"/>` +
      `<path d="M0 26q32 -16 65 0t65 0t65 0t65 0t65 0t65 0V0H0Z" fill="#fff" opacity=".12"/>` + rays + school + dots +
      `<path d="${ridge(780, 60, 8, 3)}" fill="${d ? '#041427' : '#0a3d63'}"/>` + weed +
      `<path d="${ridge(820, 30, 10, 9)}" fill="${d ? '#020a17' : '#08304f'}"/>`);
  };

  /* ---------------- 4 · Stadt bei Nacht ---------------- */
  const stadt = (d) => {
    const sky = d ? [[0, '#060816'], [.5, '#1a1440'], [.72, '#4a2357'], [.78, '#8a3b5c']] : [[0, '#a7c7f2'], [.55, '#f3cfe0'], [.78, '#ffd8b8']];
    const r = rnd(101); let back = '', front = '', refl = '';
    let x = -10; while (x < W) { const w = 22 + r() * 30, h = 120 + r() * 170; back += `<rect x="${f(x)}" y="${f(600 - h)}" width="${f(w)}" height="${f(h + 10)}" fill="${d ? '#231c4a' : '#b9a9d6'}"/>`; if (r() > .7) back += `<rect x="${f(x + w / 2 - 1)}" y="${f(600 - h - 26)}" width="2" height="26" fill="${d ? '#231c4a' : '#b9a9d6'}"/>`; x += w + 2; }
    x = -6; while (x < W) { const w = 30 + r() * 40, h = 60 + r() * 150, y = 640 - h;
      front += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h + 10)}" fill="${d ? '#0f0c25' : '#6f5c9c'}"/>`;
      for (let wy = y + 10; wy < 630; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 8) if (r() > (d ? .58 : .8)) front += `<rect x="${f(wx)}" y="${f(wy)}" width="4" height="5" fill="${d ? (r() > .2 ? '#ffd88a' : '#9fd0ff') : '#fff3d6'}" opacity="${f(d ? .55 + r() * .45 : .6)}"/>`;
      x += w + 3; }
    for (let i = 0; i < 70; i++) { const rx = r() * W, ry = 650 + r() * 190; refl += `<rect x="${f(rx)}" y="${f(ry)}" width="${f(6 + r() * 26)}" height="1.6" rx=".8" fill="${d ? (r() > .3 ? '#ffd88a' : '#ff7eb0') : '#fff'}" opacity="${f(.15 + r() * .4)}"/>`; }
    return svg(lg('sky', sky) + lg('wt', d ? [[0, '#241a45'], [1, '#05040e']] : [[0, '#c7b3e0'], [1, '#6c5d9a']]) + rg('moon', [[0, '#ffe6f0', .7], [1, '#ffe6f0', 0]]),
      `<rect width="${W}" height="${H}" fill="url(#sky)"/>` + (d ? stars(110, 61, 380) : '') +
      `<circle cx="90" cy="${d ? 170 : 300}" r="110" fill="url(#moon)"/><circle cx="90" cy="${d ? 170 : 300}" r="${d ? 22 : 34}" fill="${d ? '#ffeef4' : '#fff5ec'}"/>` +
      back + front + `<rect y="640" width="${W}" height="${H - 640}" fill="url(#wt)"/>` + refl);
  };

  /* ---------------- 5 · Nebelwald ---------------- */
  const nebelwald = (d) => {
    const base = d ? ['#2b3f55', '#203247', '#172739', '#0f1c2b', '#08121d'] : ['#c9dcd6', '#a3c2b8', '#7ca597', '#56877a', '#33665b'];
    const fog = d ? '#9db7cf' : '#f3f7f2';
    let g = ''; const ys = [430, 520, 610, 700, 790];
    ys.forEach((y, i) => { g += forest(y, 13 + i * 7, 34 - i * 4, 8 + i * 3, 14 + i * 5, base[i]) + (i < 4 ? `<rect y="${y - 60}" width="${W}" height="140" fill="url(#fog)" opacity="${.75 - i * .1}"/>` : ''); });
    return svg(lg('sky', d ? [[0, '#0d1626'], [.6, '#3d5068'], [1, '#7f93a8']] : [[0, '#eef3ec'], [.6, '#f9efd9'], [1, '#e8eadf']]) + lg('fog', [[0, fog, 0], [.5, fog, .85], [1, fog, 0]]) +
      rg('sun', [[0, d ? '#dbe8ff' : '#fff7da', .9], [1, d ? '#dbe8ff' : '#ffe7a8', 0]]),
      `<rect width="${W}" height="${H}" fill="url(#sky)"/><circle cx="250" cy="300" r="180" fill="url(#sun)"/>` +
      `<g opacity="${d ? .18 : .3}" fill="${d ? '#dbe8ff' : '#fff6d0'}">` + [0, 1, 2, 3, 4].map(i => `<path d="M250 300L${-40 + i * 90} ${H}L${-10 + i * 90} ${H}Z"/>`).join('') + `</g>` + g);
  };

  /* ---------------- 6 · Galaxie ---------------- */
  const galaxie = (d) => {
    const r = rnd(5); let band = '';
    for (let i = 0; i < 520; i++) { const t = r(), off = (r() + r() + r() - 1.5) * 90, x = -40 + t * (W + 80), y = 760 - t * 690 + off, z = r();
      band += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(.3 + z * z * 1.2)}" fill="#fff" opacity="${f(.2 + z * .75)}"/>`; }
    const neb = d ? [['#7b4dff', 80, 600, 170], ['#ff4f9a', 230, 380, 150], ['#2fd5c8', 320, 170, 140], ['#4f7bff', 150, 260, 120]] : [['#b9a2ff', 80, 600, 170], ['#ffb3d4', 230, 380, 150], ['#9ff0e6', 320, 170, 140], ['#a8c0ff', 150, 260, 120]];
    return svg(lg('sp', d ? [[0, '#05030f'], [1, '#0b0a24']] : [[0, '#f3efff'], [1, '#e7f2ff']]) + `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="38"/></filter>`,
      `<rect width="${W}" height="${H}" fill="url(#sp)"/><g filter="url(#b)" opacity="${d ? .55 : .95}">` + neb.map(([c, x, y, rr]) => `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * .6}" transform="rotate(-60 ${x} ${y})" fill="${c}"/>`).join('') + `</g>` +
      `<g opacity="${d ? 1 : .9}">${d ? band : band.replace(/#fff/g, '#4a3a96')}</g>` + (d ? stars(160, 8, H) : stars(120, 8, H, '#6a5ac0')) +
      glint(260, 300, 2.6, d ? '#fff' : '#6b56c9') + glint(110, 520, 2, d ? '#cfe0ff' : '#6b56c9') + glint(330, 120, 1.6, d ? '#ffd9f0' : '#6b56c9'));
  };

  /* ---------------- 7 · Seide (Farben des Designs) ---------------- */
  const seide = (d, A, B) => {
    const bg = d ? '#0a0d1c' : '#f5f6fb'; let g = '';
    const cols = [A, mix(A, B, .35), mix(A, B, .65), B, mix(B, d ? '#000000' : '#ffffff', .3)];
    for (let i = 0; i < 9; i++) { const y = 80 + i * 90, a = 120 + i * 14;
      g += `<path d="M-40 ${y}C80 ${y - a} 220 ${y + a} 430 ${y - 30}L430 ${y + 140}C220 ${y + a + 160} 80 ${y - a + 120} -40 ${y + 150}Z" fill="url(#s${i % 5})" opacity="${f(d ? .55 - i * .03 : .5 - i * .03)}"/>` +
        `<path d="M-40 ${y}C80 ${y - a} 220 ${y + a} 430 ${y - 30}" stroke="#fff" stroke-opacity="${d ? .18 : .55}" stroke-width="1.2" fill="none"/>`; }
    return svg(cols.map((c, i) => lg('s' + i, [[0, c, .0], [.4, c, .9], [1, mix(c, d ? '#000000' : '#ffffff', .35), .5]], 1, .3)).join('') + `<filter id="b"><feGaussianBlur stdDeviation="6"/></filter>`,
      `<rect width="${W}" height="${H}" fill="${bg}"/><g filter="url(#b)">${g}</g><g>${g.replace(/fill="url\(#s\d\)"[^/]*\/>/g, m => m.replace(/opacity="[\d.]+"/, 'opacity=".12"'))}</g>`);
  };

  /* ---------------- 8 · Glas (Farben des Designs) ---------------- */
  const glas = (d, A, B) => {
    const bg = d ? '#070912' : '#eef0f7';
    const blobs = [[60, 140, 190, A], [330, 300, 170, B], [120, 560, 200, mix(A, B, .5)], [320, 740, 150, A]];
    const pane = (x, y, w, h, rot, rr) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="url(#gf)"/>` +
      `<rect x="${x + .75}" y="${y + .75}" width="${w - 1.5}" height="${h - 1.5}" rx="${rr}" fill="none" stroke="url(#ge)" stroke-width="1.5"/>` +
      `<rect x="${x + 10}" y="${y + 8}" width="${w * .5}" height="${h * .12}" rx="${h * .06}" fill="#fff" opacity="${d ? .06 : .25}"/></g>`;
    return svg(`<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="50"/></filter>` +
      lg('gf', [[0, '#fff', d ? .13 : .45], [1, '#fff', d ? .03 : .12]], 1, 1) + lg('ge', [[0, '#fff', d ? .55 : .95], [.5, '#fff', .05], [1, '#fff', d ? .3 : .6]], 1, 1),
      `<rect width="${W}" height="${H}" fill="${bg}"/><g filter="url(#b)" opacity="${d ? .75 : .6}">` + blobs.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('') + `</g>` +
      pane(-40, 90, 260, 200, -12, 36) + pane(210, 260, 220, 170, 9, 32) + pane(30, 470, 200, 240, 6, 40) + pane(250, 620, 180, 180, -14, 90) + pane(150, -60, 160, 120, 18, 30));
  };

  /* ---------------- 9 · Papierschnitt (Farben des Designs) ---------------- */
  const papier = (d, A) => {
    const top = d ? mix(A, '#05060f', .78) : mix(A, '#ffffff', .82), bot = d ? mix(A, '#05060f', .2) : mix(A, '#1a1f3a', .1);
    let g = ''; const n = 8;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 120 + i * 92, c = mix(top, bot, t), r = rnd(200 + i);
      const pts = []; for (let k = 0; k <= 5; k++) pts.push([-20 + k * (W + 40) / 5, y - 40 + r() * 80]);
      g += `<path d="${soft(pts)}" fill="${c}" filter="url(#sh)"/>`; }
    return svg(`<filter id="sh" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-6" stdDeviation="8" flood-color="#000" flood-opacity="${d ? .55 : .22}"/></filter>` +
      rg('sun', [[0, '#fff', d ? .35 : .9], [1, '#fff', 0]]),
      `<rect width="${W}" height="${H}" fill="${top}"/><circle cx="270" cy="110" r="130" fill="url(#sun)"/><circle cx="270" cy="110" r="34" fill="${d ? mix(A, '#ffffff', .75) : '#fff'}" filter="url(#sh)"/>` + g);
  };

  /* ---------------- 10 · Bauhaus ---------------- */
  const bauhaus = (d) => {
    const P = d ? { bg: '#14161f', c: ['#e2a33b', '#d1533c', '#3e6fb8', '#e9e1cf', '#2a9d8f', '#1d2030'] } : { bg: '#f2ead9', c: ['#e8a93a', '#d2553d', '#2f5fa8', '#1d2238', '#2a9d8f', '#e6dcc4'] };
    const r = rnd(33), s = 97.5; let g = '';
    for (let row = 0; row < 9; row++) for (let col = 0; col < 4; col++) {
      const x = col * s, y = row * s, k = Math.floor(r() * 7), c1 = P.c[Math.floor(r() * 6)], c2 = P.c[Math.floor(r() * 6)], rot = Math.floor(r() * 4) * 90, cx = x + s / 2, cy = y + s / 2;
      g += `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${c2 === c1 ? P.bg : c2}" opacity="${r() > .45 ? 1 : 0}"/>`;
      if (k === 0) g += `<path d="M${x} ${y}h${s}A${s} ${s} 0 0 1 ${x} ${y + s}Z" fill="${c1}"/>`;
      else if (k === 1) g += `<circle cx="${cx}" cy="${cy}" r="${s * .34}" fill="${c1}"/>`;
      else if (k === 2) g += `<path d="M${x} ${y + s}A${s / 2} ${s / 2} 0 0 1 ${x + s} ${y + s}Z" fill="${c1}"/>`;
      else if (k === 3) g += `<path d="M${x} ${y}L${x + s} ${y + s}H${x}Z" fill="${c1}"/>`;
      else if (k === 4) g += [0, 1, 2, 3].map(i => `<rect x="${x + 12 + i * 20}" y="${y + 12}" width="9" height="${s - 24}" rx="4.5" fill="${c1}"/>`).join('');
      else if (k === 5) g += `<circle cx="${cx}" cy="${cy}" r="${s * .38}" fill="none" stroke="${c1}" stroke-width="12"/><circle cx="${cx}" cy="${cy}" r="${s * .12}" fill="${c1}"/>`;
      g += `</g>`; }
    return svg(`<filter id="grain"><feTurbulence baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .08 0"/></filter>`,
      `<rect width="${W}" height="${H}" fill="${P.bg}"/><g opacity="${d ? .55 : .6}">${g}</g><rect width="${W}" height="${H}" filter="url(#grain)"/>`);
  };

  /* ---------------- 11 · Botanik ---------------- */
  const botanik = (d) => {
    const C = d ? ['#16392d', '#1d4a39', '#245a45', '#2e6c52', '#3b7f61', '#5b8f7a'] : ['#c4d9c0', '#9fc19d', '#7aa97c', '#5a8f63', '#3f7650', '#8fae9c'];
    const vein = d ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.45)';
    /* langes Blatt mit Mittelrippe und geschwungenen Seitenadern */
    let nL = 0;
    const leaf = (x, y, s, rot, c) => { const id = 'lf' + (nL++), shape = 'M0 0C30 -44 150 -58 270 0C150 52 30 42 0 0Z';
      // Adern nur innerhalb des Blatts (sonst ragten sie an der Spitze heraus)
      let p = `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${c}"/><g clip-path="url(#${id})"><path d="M4 0Q140 -4 262 0" stroke="${vein}" stroke-width="2.4" fill="none"/>`;
      for (let i = 1; i < 9; i++) { const vx = i * 28; p += `<path d="M${vx} -1Q${vx + 20} -18 ${vx + 40} ${-30 + i * 2.6}M${vx} 1Q${vx + 20} 16 ${vx + 40} ${28 - i * 2.4}" stroke="${vein}" stroke-width="1.3" fill="none"/>`; }
      return p + '</g></g>'; };
    /* Farnwedel: geschwungene Achse, Fiederblättchen werden zur Spitze kleiner */
    const fern = (x, y, len, rot, bend, c) => { let p = `<g transform="translate(${x} ${y}) rotate(${rot})">`, sp = 'M0 0';
      const N = 22; for (let i = 1; i <= N; i++) { const t = i / N; sp += `L${f(t * len)} ${f(bend * t * t * len)}`; }
      p += `<path d="${sp}" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      for (let i = 1; i < N; i++) { const t = i / N, px = t * len, py = bend * t * t * len, a = Math.atan(2 * bend * t) * 180 / Math.PI, L = (1 - t) * len * .22 + 7, w = L * .28;
        for (const sgn of [-1, 1]) p += `<path d="M0 0Q${f(L / 2)} ${f(-w)} ${f(L)} 0Q${f(L / 2)} ${f(w)} 0 0Z" fill="${c}" transform="translate(${f(px)} ${f(py)}) rotate(${f(a + sgn * 58)})"/>`; }
      return p + '</g>'; };
    /* Eukalyptus: Zweig mit runden Blättern im Wechsel */
    const euca = (x, y, len, rot, c, lc) => { let p = `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0Q${len / 2} ${-len * .12} ${len} 0" stroke="${c}" stroke-width="2.4" fill="none"/>`;
      for (let i = 1; i < 10; i++) { const t = i / 10, px = t * len, py = -len * .12 * 4 * t * (1 - t) * .5, r = 15 - t * 7, sgn = i % 2 ? 1 : -1;
        p += `<path d="M${f(px)} ${f(py)}l${f(4)} ${f(sgn * 8)}" stroke="${c}" stroke-width="1.6"/><ellipse cx="${f(px + 6)}" cy="${f(py + sgn * (8 + r))}" rx="${f(r)}" ry="${f(r * .92)}" fill="${lc}"/>`; }
      return p + '</g>'; };
    return svg(`<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="5" dy="9" stdDeviation="9" flood-color="${d ? '#000' : '#2f4a35'}" flood-opacity="${d ? .55 : .22}"/></filter>` +
      rg('lt', [[0, d ? '#2b5a47' : '#fffdf2', .5], [1, d ? '#2b5a47' : '#fffdf2', 0]], .5, .48, .55),
      `<rect width="${W}" height="${H}" fill="${d ? '#0a1612' : '#ecf1e6'}"/><rect width="${W}" height="${H}" fill="url(#lt)"/><g filter="url(#sh)">` +
      // hinten
      fern(-10, -20, 330, 58, .18, C[1]) + fern(400, 260, 300, 160, -.2, C[1]) + euca(-20, 520, 260, -28, C[2], C[5]) +
      // Mitte
      leaf(-60, 150, 1.05, -8, C[2]) + leaf(450, 80, .95, 170, C[3]) + leaf(440, 560, 1.15, 200, C[2]) + leaf(-50, 760, 1.1, -30, C[3]) +
      euca(410, 430, 220, 205, C[3], C[5]) + fern(-20, 880, 320, -62, -.15, C[3]) +
      // vorn
      leaf(-40, 40, .85, 22, C[4]) + leaf(430, 850, 1.05, 218, C[4]) + fern(420, 20, 260, 128, .2, C[4]) + leaf(120, 900, .9, -100, C[4]) + `</g>`);
  };

  /* ---------------- 12 · Lernmuster (Farben des Designs) ---------------- */
  const muster = (d, A, B) => {
    const ic = [
      'M3 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM23 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z',                       // Buch
      'M5 21l2-6L18 4l3 3L10 18zM15 7l3 3',                                                                        // Stift
      'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',                   // Glühbirne
      'M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h2a2 2 0 0 1 0 4h-2M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4',         // Tasse
      'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',                                     // Stern
      'M4 5h16v11H9l-5 4z',                                                                                         // Sprechblase
      'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',                                                         // Hut
      'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',                                     // Herz
      'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',                                                            // Uhr
      'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',                       // Note
      'M5 12l5 5L20 7',                                                                                             // Haken
      'M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 7a4.5 4.5 0 0 1 0 11z',                                                   // Wolke
      'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3M3 4h5M5.5 1.5v5',                                                         // Funkel-Stift
      'M12 2l2 5h5l-4 3.5 1.5 5.5L12 13l-4.5 3 1.5-5.5L5 7h5z'];
    const r = rnd(9); let tile = '';
    for (let i = 0; i < 18; i++) { const x = (i % 3) * 64 + (Math.floor(i / 3) % 2) * 32 + 8, y = Math.floor(i / 3) * 40 + 8, s = .9 + r() * .35;
      tile += `<path d="${ic[Math.floor(r() * ic.length)]}" transform="translate(${f(x)} ${f(y)}) rotate(${f(-25 + r() * 50)} 12 12) scale(${f(s)})"/>`; }
    const c = d ? [mix(A, '#000000', .55), mix(B, '#000000', .6), mix(A, B, .5), '#0b0d1e'] : [mix(A, '#ffffff', .45), mix(B, '#ffffff', .5), mix(A, '#ffffff', .7), mix(B, '#ffd9c2', .5)];
    return svg(`<pattern id="p" width="192" height="240" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="${d ? .13 : .5}">${tile}</g></pattern>` +
      `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>`,
      `<rect width="${W}" height="${H}" fill="${c[3]}"/><g filter="url(#b)"><circle cx="40" cy="80" r="260" fill="${c[0]}"/><circle cx="380" cy="420" r="260" fill="${c[1]}"/><circle cx="60" cy="800" r="240" fill="${c[2]}"/></g>` +
      `<rect width="${W}" height="${H}" fill="url(#p)"/>`);
  };

  /* ---------------- 13 · Abendmeer ---------------- */
  const meer = (d) => {
    const sky = d ? [[0, '#120c2e'], [.4, '#3a1d4f'], [.6, '#a23f5e'], [.66, '#f08a5d']] : [[0, '#ffd5c2'], [.4, '#ffb59a'], [.6, '#ff9a7a'], [.66, '#ffc58a']];
    const hz = 560, r = rnd(17); let refl = '', cl = '';
    for (let i = 0; i < 46; i++) { const y = hz + 6 + i * i * .14 + r() * 4, w = 120 - i * 2 + r() * 40; refl += `<rect x="${f(240 - w / 2 + (r() - .5) * 30)}" y="${f(y)}" width="${f(w)}" height="${f(1.2 + i * .05)}" rx="1" fill="${d ? '#ffc48a' : '#fff1c9'}" opacity="${f(.65 - i * .012)}"/>`; }
    const cloud = (x, y, w, c, o) => `<g fill="${c}" opacity="${o}"><rect x="${x}" y="${y}" width="${w}" height="16" rx="8"/><rect x="${x + w * .2}" y="${y - 10}" width="${w * .45}" height="16" rx="8"/><rect x="${x + w * .55}" y="${y + 10}" width="${w * .5}" height="12" rx="6"/></g>`;
    cl = cloud(-20, 160, 200, d ? '#5a2c63' : '#fff', d ? .7 : .55) + cloud(210, 260, 170, d ? '#7a3563' : '#ffe6d6', .75) + cloud(40, 380, 240, d ? '#c45a6a' : '#ffd0b8', .7) + cloud(250, 460, 160, d ? '#f08a5d' : '#ffe9c9', .6);
    return svg(lg('sky', sky) + lg('sea', d ? [[0, '#5b2b55'], [1, '#0c0a22']] : [[0, '#f7a98f'], [1, '#6a7fb8']]) + rg('sun', [[0, '#fff1c2', .95], [.3, '#ffcf8a', .45], [1, '#ffb070', 0]]),
      `<rect width="${W}" height="${H}" fill="url(#sky)"/>` + (d ? stars(70, 3, 260) : '') + `<circle cx="240" cy="${hz}" r="260" fill="url(#sun)"/>` + cl +
      `<circle cx="240" cy="${hz}" r="56" fill="${d ? '#ffd9a0' : '#fff4d6'}"/>` +
      `<path d="M-20 ${hz}C40 ${hz - 34} 70 ${hz - 40} 110 ${hz - 18}C130 ${hz - 30} 150 ${hz - 22} 170 ${hz}Z" fill="${d ? '#2a1638' : '#c9758a'}"/><path d="M300 ${hz}C330 ${hz - 16} 360 ${hz - 22} 410 ${hz - 8}V${hz}Z" fill="${d ? '#2a1638' : '#c9758a'}"/>` +
      `<rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#sea)"/>` + refl);
  };

  const ALL = [
    { n: 'Nordlicht', k: 1, d: 'Bleibt – von dir ausgewählt.', css: (d) => d ? 'radial-gradient(60% 40% at 25% 15%,rgba(40,230,170,.30),transparent),radial-gradient(50% 40% at 80% 45%,rgba(150,90,255,.28),transparent),#071622' : 'radial-gradient(60% 40% at 25% 15%,rgba(40,230,170,.24),transparent),radial-gradient(50% 40% at 80% 45%,rgba(150,90,255,.2),transparent),#eef6f4' },
    { n: 'Bergsee', d: 'Gipfel spiegeln sich im stillen See – nachts unter Sternen, tags im warmen Abendlicht.', s: bergsee },
    { n: 'Abendmeer', d: 'Sonne versinkt im Meer, Wolkenbänder und ein goldener Lichtweg auf dem Wasser.', s: meer },
    { n: 'Dünen', d: 'Weiche Sandwellen mit Licht- und Schattenseite, darüber eine tiefe Sonne.', s: duenen },
    { n: 'Nebelwald', d: 'Tannenreihen verschwinden Schicht für Schicht im Nebel, Lichtstrahlen fallen durch.', s: nebelwald },
    { n: 'Tiefsee', d: 'Lichtstrahlen von der Oberfläche, ein Fischschwarm, Seetang am Grund.', s: tiefsee },
    { n: 'Stadtlichter', d: 'Skyline mit leuchtenden Fenstern, die sich im Wasser spiegeln.', s: stadt },
    { n: 'Galaxie', d: 'Milchstraße quer übers Bild mit farbigen Nebeln und funkelnden Sternen.', s: galaxie },
    { n: 'Glas', d: 'Schwebende Milchglas-Scheiben über leuchtenden Farben – nimmt die Farben deines Designs.', s: glas, acc: 1 },
    { n: 'Seide', d: 'Fließende Stoffbahnen mit feinen Glanzkanten – in den Farben deines Designs.', s: seide, acc: 1 },
    { n: 'Papierschnitt', d: 'Gestapelte Papierlagen mit echtem Schatten, Ton in Ton zu deinem Design.', s: papier, acc: 1 },
    { n: 'Bauhaus', d: 'Geometrische Kacheln in klassischen Bauhaus-Farben, mit feinem Papierkorn.', s: bauhaus },
    { n: 'Botanik', d: 'Große Blätter wachsen von den Rändern ins Bild, die Mitte bleibt frei für den Chat.', s: botanik },
    { n: 'Lernmuster', d: 'Feines Muster aus Büchern, Ideen, Kaffee und Sternen über einem Farbverlauf deines Designs.', s: muster, acc: 1 }];
  const url = (s) => "url('data:image/svg+xml," + encodeURIComponent(s).replace(/'/g, '%27') + "') center/cover";
  return { ALL, css: (w, d, A, B) => w.css ? w.css(d) : url(w.s(d, A, B)) };
})();
window.W4 = W4;
