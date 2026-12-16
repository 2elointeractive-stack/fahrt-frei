/* Dokumente scannen – gehört zu „Meine Unterlagen“ (anlagen.html?eigene=1). Läuft in der Vorschau, in Android und in der Web-App.
   Quelle: prototype/scanner.js, Abgleich mit werkzeuge/helfer_in_app.ps1 (Android) und web_daten.ps1 (Web).
   Ablauf: Foto oder Bild → Blatt wird gefunden (Ecken verschiebbar) → gerade ziehen → aufhellen → mehrere Seiten → PDF in „Meine Unterlagen“.
   Den gedruckten Text liest PP-OCRv5 (PaddleOCR, Apache 2.0) mit onnxruntime-web (MIT) auf dem Gerät. Nichts verlässt das Gerät. */
(function () {
  'use strict';
  if ((typeof OWNV === 'undefined' || !OWNV) && !window.OCR_NUR) return;   // OCR_NUR: nur Texterkennung (Lehrerzimmer, Stoffplan aus Foto)
  const inAndroid = typeof Android !== 'undefined' && !!Android.scanStart, inWeb = typeof Android !== 'undefined' && (!!Android.scanSave || (!!window.OCR_NUR && !inAndroid));
  if (typeof Android !== 'undefined' && !inAndroid && !inWeb) return;   // App ohne Scanner-Anschluss
  const OCRBASE = inAndroid ? 'https://fahrtfrei.local/ocr/' : new URL(inWeb ? '../ocr/' : 'ocr/', location.href).href;   // Android: PdfPages.intercept liefert die Dateien aus der App
  const q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)];

  /* ================= Bild: Blatt finden, entzerren, aufhellen ================= */
  const canv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ctx2 = c => c.getContext('2d', { willReadFrequently: true });
  const blob = (c, qu) => new Promise(ok => c.toBlob(ok, 'image/jpeg', qu || .86));
  const free = c => { if (c) c.width = c.height = 0; };
  async function load(file, max) {
    const u = URL.createObjectURL(file);
    try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, (max || 3000) / Math.max(i.naturalWidth, i.naturalHeight)), c = canv(i.naturalWidth * k, i.naturalHeight * k);
      const x = ctx2(c); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); }
  }
  /* Blatt = größte helle Fläche; Ecken = äußerste Punkte in den vier Diagonalen. Unsicher → ganzes Bild mit etwas Rand. */
  function findSheet(src) {
    const W = 240, k = W / Math.max(src.width, src.height), w = Math.round(src.width * k), h = Math.round(src.height * k), c = canv(w, h), x = ctx2(c); x.filter = 'blur(1.5px)'; x.drawImage(src, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), hist = new Float64Array(256); free(c);
    for (let i = 0; i < w * h; i++) { const r = d[i * 4], gr = d[i * 4 + 1], b = d[i * 4 + 2], sat = Math.max(r, gr, b) - Math.min(r, gr, b); g[i] = Math.max(0, r * .3 + gr * .59 + b * .11 - sat * .45); hist[g[i]]++; }
    let sum = 0, sB = 0, wB = 0, best = 0, th = 128; for (let i = 0; i < 256; i++) sum += i * hist[i];
    for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += i * hist[i]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > best) { best = v; th = i; } }
    const voll = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => ({ x: a ? .985 : .015, y: b ? .985 : .015 }));
    const seen = new Uint8Array(w * h); let gr = null;
    for (let s = 0; s < w * h; s++) { if (seen[s] || g[s] <= th) continue; const st = [s]; seen[s] = 1; let n = 0, a = [1e9, 0, 0], b = [-1e9, 0, 0], e = [-1e9, 0, 0], f = [1e9, 0, 0];
      while (st.length) { const p = st.pop(), px = p % w, py = (p / w) | 0; n++; const u = px + py, v = px - py; if (u < a[0]) a = [u, px, py]; if (v > b[0]) b = [v, px, py]; if (u > e[0]) e = [u, px, py]; if (v < f[0]) f = [v, px, py];
        if (px && !seen[p - 1] && g[p - 1] > th) { seen[p - 1] = 1; st.push(p - 1); } if (px < w - 1 && !seen[p + 1] && g[p + 1] > th) { seen[p + 1] = 1; st.push(p + 1); }
        if (py && !seen[p - w] && g[p - w] > th) { seen[p - w] = 1; st.push(p - w); } if (py < h - 1 && !seen[p + w] && g[p + w] > th) { seen[p + w] = 1; st.push(p + w); } }
      if (!gr || n > gr.n) gr = { n, p: [a, b, e, f].map(t => ({ x: t[1], y: t[2] })) }; }
    if (!gr) return { sicher: false, p: voll };
    const P = gr.p, fl = Math.abs(P.reduce((s, p, i) => { const n = P[(i + 1) % 4]; return s + p.x * n.y - n.x * p.y; }, 0)) / 2, ant = fl / (w * h);
    const seite = (i, j) => Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y), kl = Math.min(seite(0, 1), seite(1, 2), seite(2, 3), seite(3, 0));
    if (ant < .16 || ant > .97 || gr.n / fl < .72 || kl < Math.min(w, h) * .3) return { sicher: false, p: voll };
    return { sicher: true, p: kanten(src, P.map(p => ({ x: (p.x + .5) / w, y: (p.y + .5) / h }))) };
  }
  /* Ecken verfeinern: an jeder Seite die Papierkante an 40 Stellen genau suchen, Gerade hindurchlegen, Geraden schneiden.
     Die grobe Suche trifft nur auf etwa 1/240 genau – das Blatt bliebe sonst leicht schief. */
  function kanten(src, p0) {
    const k = Math.min(1, 1100 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k), c = canv(w, h), x = ctx2(c); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, P = p0.map(p => ({ x: p.x * w, y: p.y * h })), R = Math.max(6, Math.round(Math.max(w, h) / 90)); free(c);
    const g = (a, b) => { const X = Math.round(a), Y = Math.round(b); if (X < 0 || Y < 0 || X >= w || Y >= h) return -1; const i = (Y * w + X) * 4; return d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; };
    const G = P.map((a, i) => { const b = P[(i + 1) % 4], L = Math.hypot(b.x - a.x, b.y - a.y), tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, nx = ty, ny = -tx; let pt = [];   // n zeigt nach außen
      for (let s = 0; s < 40; s++) { const t = .06 + .88 * s / 39, cx = a.x + (b.x - a.x) * t, cy = a.y + (b.y - a.y) * t, v = []; for (let o = -R - 2; o <= R + 2; o++) { let m = 0, ok = true; for (let q = -2; q <= 2; q++) { const z = g(cx + nx * o + tx * q, cy + ny * o + ty * q); if (z < 0) ok = false; m += z; } v.push(ok ? m / 5 : NaN); }
        let best = 14, bo = null; for (let j = 2; j < v.length - 2; j++) { const u = (v[j - 1] + v[j - 2]) / 2 - (v[j + 1] + v[j + 2]) / 2; if (u > best) { best = u; bo = j - R - 2; } } if (bo !== null) pt.push([t, bo]); }
      let A = 0, B = 0; for (let r = 0; r < 4; r++) { if (pt.length < 12) return null; let n = 0, st = 0, so = 0, tt = 0, to = 0; for (const [t, o] of pt) { n++; st += t; so += o; tt += t * t; to += t * o; } const D = n * tt - st * st || 1e-9; B = (n * to - st * so) / D; A = (so - B * st) / n; const gr = [6, 3, 1.5, 1.5][r]; pt = pt.filter(([t, o]) => Math.abs(o - A - B * t) < gr); }
      return [{ x: a.x + nx * A, y: a.y + ny * A }, { x: b.x + nx * (A + B), y: b.y + ny * (A + B) }]; });
    return P.map((p, i) => { const a = G[(i + 3) % 4], b = G[i]; if (!a || !b) return p0[i]; const r = { x: a[1].x - a[0].x, y: a[1].y - a[0].y }, s = { x: b[1].x - b[0].x, y: b[1].y - b[0].y }, D = r.x * s.y - r.y * s.x; if (Math.abs(D) < 1e-6) return p0[i];
      const t = ((b[0].x - a[0].x) * s.y - (b[0].y - a[0].y) * s.x) / D, X = a[0].x + r.x * t, Y = a[0].y + r.y * t; return Math.hypot(X - p.x, Y - p.y) > R * 2 ? p0[i] : { x: Math.min(1, Math.max(0, X / w)), y: Math.min(1, Math.max(0, Y / h)) }; });
  }
  /* Blatt gerade ziehen (Perspektive). pts: Anteile 0…1, oben links im Uhrzeigersinn */
  function warp(src, pts, max) {
    const P = pts.map(p => ({ x: p.x * (src.width - 1), y: p.y * (src.height - 1) })), L = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
    let W = Math.max(L(0, 1), L(3, 2)), H = Math.max(L(0, 3), L(1, 2)); const r = Math.max(W, H) / Math.min(W, H);
    if (Math.abs(r - Math.SQRT2) < .13) { if (H > W) H = W * Math.SQRT2; else W = H * Math.SQRT2; }   // fast A4 → genau A4
    const k = Math.min(1.6, (max || 2200) / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
    /* Einheitsquadrat → Viereck */
    const [a, b, c, d] = P, dx1 = b.x - c.x, dx2 = d.x - c.x, sx = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, sy = a.y - b.y + c.y - d.y, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const m6 = (sx * dy2 - dx2 * sy) / den, m7 = (dx1 * sy - sx * dy1) / den, m0 = b.x - a.x + m6 * b.x, m1 = d.x - a.x + m7 * d.x, m3 = b.y - a.y + m6 * b.y, m4 = d.y - a.y + m7 * d.y;
    const S = ctx2(src).getImageData(0, 0, src.width, src.height).data, sw = src.width, sh = src.height, o = canv(W, H), x = ctx2(o), I = x.createImageData(W, H), D = I.data;
    for (let j = 0; j < H; j++) { const v = (j + .5) / H; for (let i = 0; i < W; i++) { const u = (i + .5) / W, z = 1 / (m6 * u + m7 * v + 1); let fx = (m0 * u + m1 * v + a.x) * z, fy = (m3 * u + m4 * v + a.y) * z;
      fx = fx < 0 ? 0 : fx > sw - 1.001 ? sw - 1.001 : fx; fy = fy < 0 ? 0 : fy > sh - 1.001 ? sh - 1.001 : fy; const X = fx | 0, Y = fy | 0, tx = fx - X, ty = fy - Y, q0 = (Y * sw + X) * 4, q1 = q0 + sw * 4, t = (j * W + i) * 4;
      for (let n = 0; n < 3; n++) D[t + n] = (S[q0 + n] * (1 - tx) + S[q0 + 4 + n] * tx) * (1 - ty) + (S[q1 + n] * (1 - tx) + S[q1 + 4 + n] * tx) * ty; D[t + 3] = 255; } }
    x.putImageData(I, 0, 0); return o;
  }
  /* Aufhellen: Papierhelligkeit je Gegend schätzen (helle Werte, weich verteilt) und herausrechnen – Schatten und Gelbstich verschwinden */
  function clear(c, sw) {
    const w = c.width, h = c.height, x = ctx2(c), I = x.getImageData(0, 0, w, h), d = I.data, K = Math.max(16, Math.round(Math.max(w, h) / 44)), gw = Math.ceil(w / K) + 1, gh = Math.ceil(h / K) + 1, G = [0, 1, 2].map(() => new Float32Array(gw * gh));
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const hs = [0, 1, 2].map(() => new Uint16Array(64)); let n = 0;
      for (let y = Math.max(0, gy * K - K); y < Math.min(h, gy * K + K); y += 3) for (let X = Math.max(0, gx * K - K); X < Math.min(w, gx * K + K); X += 3) { const p = (y * w + X) * 4; hs[0][d[p] >> 2]++; hs[1][d[p + 1] >> 2]++; hs[2][d[p + 2] >> 2]++; n++; }
      for (let k = 0; k < 3; k++) { let s = 0, v = 63; for (; v > 0; v--) { s += hs[k][v]; if (s > n * .12) break; } G[k][gy * gw + gx] = v * 4 + 2; } }
    for (const A of G) for (let r = 0; r < 2; r++) { const B = A.slice(); for (let y = 0; y < gh; y++) for (let X = 0; X < gw; X++) { let s = 0, n = 0, mx = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = X + i, b = y + j; if (a < 0 || b < 0 || a >= gw || b >= gh) continue; const v = B[b * gw + a]; s += v; n++; if (v > mx) mx = v; } A[y * gw + X] = r ? s / n : (s / n + mx) / 2; } }
    const lut = new Uint8ClampedArray(512); for (let i = 0; i < 512; i++) { const t = i / 256; lut[i] = sw ? 255 * Math.min(1, Math.max(0, (t - .42) / .42)) : 255 * Math.min(1, Math.max(0, (t - .1) / .82)); }
    for (let y = 0; y < h; y++) { const fy = y / K, Y = fy | 0, ty = fy - Y; for (let X = 0; X < w; X++) { const fx = X / K, A = fx | 0, tx = fx - A, p = (y * w + X) * 4, i = Y * gw + A, o = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const g = G[k], bg = (g[i] * (1 - tx) + g[i + 1] * tx) * (1 - ty) + (g[i + gw] * (1 - tx) + g[i + gw + 1] * tx) * ty; o[k] = d[p + k] * 256 / Math.max(48, bg); }
      if (sw) { const v = lut[Math.min(511, (o[0] * .3 + o[1] * .59 + o[2] * .11) | 0)]; d[p] = d[p + 1] = d[p + 2] = v; } else { d[p] = lut[Math.min(511, o[0] | 0)]; d[p + 1] = lut[Math.min(511, o[1] | 0)]; d[p + 2] = lut[Math.min(511, o[2] | 0)]; } } }
    x.putImageData(I, 0, 0); return c;
  }
  function turn(c, n) { n = ((n % 4) + 4) % 4; if (!n) return c; const o = n % 2 ? canv(c.height, c.width) : canv(c.width, c.height), x = ctx2(o); x.translate(o.width / 2, o.height / 2); x.rotate(n * Math.PI / 2); x.drawImage(c, -c.width / 2, -c.height / 2); free(c); return o; }

  /* ================= Text lesen (im Hintergrund-Faden; geht das nicht, hier) ================= */
  function kern() {   // wird auch als Text in den Hintergrund-Faden gegeben: nichts von außen benutzen
    let det, rec, dict, bereit = null; const cv = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const start = base => bereit || (bereit = (async () => { const O = self.ort; O.env.wasm.numThreads = 1; O.env.wasm.wasmPaths = base; O.env.logLevel = 'error'; const g = async u => { const r = await fetch(base + u); if (!r.ok) throw new Error(u); return r; };
      const opt = { executionProviders: ['wasm'], logSeverityLevel: 3 }; dict = ['', ...(await (await g('zeichen.json')).json()), ' '];
      det = await O.InferenceSession.create(new Uint8Array(await (await g('det.onnx')).arrayBuffer()), opt); rec = await O.InferenceSession.create(new Uint8Array(await (await g('rec.onnx')).arrayBuffer()), opt); })().catch(e => { bereit = null; throw e; }));
    const tensor = (c, m, s) => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, n = w * h, o = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[k * n + i] = (d[i * 4 + 2 - k] / 255 - m[k]) / s[k]; return new self.ort.Tensor('float32', o, [1, 3, h, w]); };
    async function lesen(src, base) {
      await start(base); const W0 = src.width, H0 = src.height, f = Math.min(1, 1440 / Math.max(W0, H0)), w = Math.max(32, Math.round(W0 * f / 32) * 32), h = Math.max(32, Math.round(H0 * f / 32) * 32), c = cv(w, h); c.getContext('2d').drawImage(src, 0, 0, w, h);
      const m = (await det.run({ [det.inputNames[0]]: tensor(c, [.485, .456, .406], [.229, .224, .225]) }))[det.outputNames[0]].data, seen = new Uint8Array(w * h), B = [];
      for (let i = 0; i < w * h; i++) { if (seen[i] || m[i] < .3) continue; const st = [i]; seen[i] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, sum = 0, sx = 0, sy = 0, xx = 0, xy = 0;
        while (st.length) { const p = st.pop(), x = p % w, y = (p / w) | 0; n++; sum += m[p]; sx += x; sy += y; xx += x * x; xy += x * y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const t of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (t >= 0 && t < w * h && !seen[t] && m[t] >= .3) { seen[t] = 1; st.push(t); } }
        if (n < 12 || sum / n < .5) continue; /* Zeile mit eigener Neigung (g = Steigung): Höhe quer zur Zeile messen, nicht am umschließenden Rechteck */
        const bw = x1 - x0 + 1, bb = y1 - y0 + 1, gr = bw > bb * 4 ? (n * xy - sx * sy) / (n * xx - sx * sx || 1) : 0, g = Math.abs(gr) < .12 ? gr : 0, bh = Math.min(bb, Math.max(4, g ? bb - Math.abs(g) * bw + 1 : bb)), d = bw * bh * 1.6 / (2 * (bw + bh)), mx = (x0 + x1 + 1) / 2, my = g ? sy / n + g * (mx - sx / n) + .5 : (y0 + y1 + 1) / 2;
        B.push({ x: Math.max(0, x0 - d) / w * W0, r: Math.min(w, x1 + 1 + d) / w * W0, m: my / h * H0, hh: (bh + 2 * d) / h * H0, g: g * H0 / h * w / W0 }); }
      /* Lesereihenfolge: Schräglage der ganzen Seite herausrechnen */
      const lang = B.filter(b => b.g).map(b => b.g).sort((a, b) => a - b), G = lang.length ? lang[lang.length >> 1] : 0; for (const b of B) { const y = b.m - G * ((b.x + b.r) / 2 - W0 / 2); b.y = y - b.hh / 2; b.b = y + b.hh / 2; }
      B.sort((a, b) => (a.y + a.b) - (b.y + b.b)); const L = []; for (const b of B) { const my = (b.y + b.b) / 2, l = L[L.length - 1]; if (l && Math.abs(l.m - my) < (b.b - b.y) * .5) l.k.push(b); else L.push({ m: my, k: [b] }); }
      const out = []; let vor = null;
      for (const l of L) { l.k.sort((a, b) => a.x - b.x); const t = []; for (const b of l.k) { const bw = b.r - b.x, bh = b.b - b.y, W = Math.min(2400, Math.max(48, Math.ceil(bw / bh * 48))), k = cv(W, 48), kx = k.getContext('2d'), z = 48 / bh; kx.fillStyle = '#fff'; kx.fillRect(0, 0, W, 48); kx.imageSmoothingQuality = 'high'; kx.setTransform(W / bw, -b.g * z, 0, z, 0, 24); kx.drawImage(src, b.x, Math.max(0, b.m - bh * 1.5 - Math.abs(b.g) * bw), bw, Math.min(H0, b.m + bh * 1.5 + Math.abs(b.g) * bw) - Math.max(0, b.m - bh * 1.5 - Math.abs(b.g) * bw), 0, Math.max(0, b.m - bh * 1.5 - Math.abs(b.g) * bw) - b.m + b.g * bw / 2, bw, Math.min(H0, b.m + bh * 1.5 + Math.abs(b.g) * bw) - Math.max(0, b.m - bh * 1.5 - Math.abs(b.g) * bw)); kx.setTransform(1, 0, 0, 1, 0, 0);
          const R = (await rec.run({ [rec.inputNames[0]]: tensor(k, [.5, .5, .5], [.5, .5, .5]) }))[rec.outputNames[0]], T = R.dims[1], C = R.dims[2], d = R.data; let s = '', last = 0, pr = 0, pn = 0;
          for (let i = 0; i < T; i++) { let a = 0, v = -1; for (let j = 0; j < C; j++) if (d[i * C + j] > v) { v = d[i * C + j]; a = j; } if (a && a !== last) { s += dict[a] ?? ''; pr += v; pn++; } last = a; } if (pn && pr / pn > .55) t.push(s.trim()); }
        const z = t.join(' ').trim(); if (!z) continue; const hh = l.k[0].b - l.k[0].y; if (vor && l.m - vor.m > hh * 2.1) out.push(''); out.push(z); vor = l; }   // großer Abstand → Leerzeile (Absatz)
      return out.join('\n').replace(/([a-zäöüß])([.;!?])(?=[A-ZÄÖÜ][a-zäöüß])/g, '$1$2 ');   // verschluckter Abstand nach dem Satzende
    }
    return { lesen };
  }
  let wk = null, hier = null, nr = 0; const offen = new Map();
  async function arbeiter() {
    if (wk) return wk; if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') throw new Error('kein Faden');
    const src = `importScripts(${JSON.stringify(OCRBASE + 'ort.wasm.min.js')});const K=(${kern})();onmessage=async e=>{const{id,bm}=e.data;try{postMessage({id,t:await K.lesen(bm,${JSON.stringify(OCRBASE)})})}catch(x){postMessage({id,e:String(x&&x.message||x)})}};postMessage({ok:1});`;
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('Zeit')), 15000); w.onerror = e => { clearTimeout(t); no(new Error(e.message || 'Faden')); }; w.onmessage = e => { if (e.data.ok) { clearTimeout(t); ok(); } }; });
    w.onmessage = e => { const p = offen.get(e.data.id); if (!p) return; offen.delete(e.data.id); e.data.e ? p.no(new Error(e.data.e)) : p.ok(e.data.t); }; w.onerror = () => { offen.forEach(p => p.no(new Error('Faden'))); offen.clear(); wk = null; };
    return (wk = w);
  }
  async function lesen(bl) {
    const bm = await createImageBitmap(bl);
    try { const w = await arbeiter(); return await new Promise((ok, no) => { const id = ++nr; offen.set(id, { ok, no }); w.postMessage({ id, bm }, [bm]); }); }
    catch (e) { const b2 = await createImageBitmap(bl); if (!self.ort) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = OCRBASE + 'ort.wasm.min.js'; s.onload = ok; s.onerror = () => no(new Error('Texterkennung fehlt')); document.head.append(s); }); hier = hier || kern(); return hier.lesen(b2, OCRBASE); }
  }
  function aufraeumen() { if (wk) { wk.terminate(); wk = null; } offen.clear(); hier = null; }   // Speicher (~150 MB) frei
  if (window.OCR_NUR) { window.OCR = { lesen, aufraeumen, load, findSheet, warp, clear }; return; }

  /* ================= PDF bauen (Bilder als JPEG, jede Seite A4-breit) ================= */
  async function pdf(seiten) {
    const te = new TextEncoder(), teile = [], pos = []; let len = 0; const add = u => { const b = typeof u === 'string' ? te.encode(u) : u; teile.push(b); len += b.length; }, obj = (n, t) => { pos[n] = len; add(`${n} 0 obj\n${t}\nendobj\n`); };
    add('%PDF-1.4\n%âãÏÓ\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${seiten.length}/Kids[${seiten.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`);
    for (let i = 0; i < seiten.length; i++) { const s = seiten[i], n = 3 + i * 3, quer = s.w > s.h, W = quer ? 841.89 : 595.28, H = W * s.h / s.w, st = `q ${W.toFixed(2)} 0 0 ${H.toFixed(2)} 0 0 cm /I Do Q`, b = new Uint8Array(await s.blob.arrayBuffer());
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W.toFixed(2)} ${H.toFixed(2)}]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`); obj(n + 1, `<</Length ${st.length}>>\nstream\n${st}\nendstream`);
      pos[n + 2] = len; add(`${n + 2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`); add(b); add('\nendstream\nendobj\n'); }
    const x = len, z = pos.length; add(`xref\n0 ${z}\n0000000000 65535 f \n` + pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${z}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    const o = new Uint8Array(len); let p = 0; for (const t of teile) { o.set(t, p); p += t.length; } return o;
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };

  /* ================= Oberfläche ================= */
  const css = document.createElement('style'); css.textContent = `
  .scn{position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;background:var(--bg);transform:translateY(102%);visibility:hidden;transition:transform .5s var(--ease-in),visibility 0s .5s;padding:var(--top,0px) 0 var(--bot,0px)}
  .scn.on{transform:none;visibility:visible;transition:transform .5s var(--ease-in)}
  body:not(.app) .scn{padding-top:44px}
  .scn .kopf{display:flex;align-items:center;gap:10px;padding:12px 14px 8px;flex:none}
  .scn .kopf b{flex:1;font-size:17px;text-align:center}.scn .kopf .pl{width:40px}
  .scn .mitte{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .scn .fuss{flex:none;padding:8px 14px 14px;width:100%;max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
  .scn .zl{display:flex;gap:10px}.scn .zl>*{flex:1}
  .sbt{display:flex;align-items:center;justify-content:center;gap:8px;height:50px;border-radius:17px;font-weight:600;font-size:15px;background:rgba(var(--fg),.08);transition:transform .45s var(--spring),opacity .25s;white-space:nowrap}
  .sbt:active{transform:scale(1.04)}.sbt.go{background:var(--accent-grad);color:var(--on-accent)}.sbt[disabled]{opacity:.4;pointer-events:none}
  .sbt svg,.swz svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .scn .leer{width:100%;max-width:440px;padding:22px 24px;text-align:center}
  .scn .leer .bl{width:132px;margin:0 auto 22px;display:block}
  .scn .leer h3{margin:0 0 8px;font-size:22px;letter-spacing:-.01em}.scn .leer p{margin:0;color:var(--muted);font-size:14.5px;line-height:1.5}
  .scn .leer .ln{animation:scln 2.8s cubic-bezier(.5,0,.5,1) infinite alternate}@keyframes scln{from{transform:translateY(0)}to{transform:translateY(92px)}}
  @media(prefers-reduced-motion:reduce){.scn .leer .ln{animation:none}}
  /* Ecken */
  .eck{position:relative;touch-action:none;box-shadow:0 10px 34px rgba(0,0,0,.28);border-radius:6px}.eck canvas{display:block;width:100%;height:100%;border-radius:6px}
  .eck svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .eck .dk{fill:rgba(6,10,20,.5);fill-rule:evenodd}.eck .ra{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round}
  .gr{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;touch-action:none;cursor:grab}
  .gr::after{content:"";position:absolute;left:16px;top:16px;width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.28);border:2.5px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.4),inset 0 0 0 1px rgba(var(--accent-rgb),.8);transition:transform .4s var(--spring)}
  .gr.zieh::after{transform:scale(1.5)}
  .lupe{position:absolute;width:112px;height:112px;border-radius:50%;overflow:hidden;pointer-events:none;opacity:0;transform:scale(.7);transition:opacity .16s,transform .35s var(--spring);box-shadow:0 0 0 2px #fff,0 10px 30px rgba(0,0,0,.4);z-index:3;left:14px;top:14px}
  .lupe.on{opacity:1;transform:none}.lupe.re{left:auto;right:14px}.lupe::after{content:"";position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;background:linear-gradient(var(--accent),var(--accent)) center/18px 1.5px no-repeat,linear-gradient(var(--accent),var(--accent)) center/1.5px 18px no-repeat}
  .lupe canvas{width:112px;height:112px;display:block}
  /* Seiten */
  .scn .gross{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;box-shadow:0 10px 34px rgba(0,0,0,.22);background:#fff;animation:rise .45s var(--ease-in)}
  .scn .mitte.s{padding:6px 18px 10px}
  .scn .leiste{display:flex;gap:9px;overflow-x:auto;scrollbar-width:none;padding:5px 5px}.scn .leiste::-webkit-scrollbar{display:none}
  .sth{position:relative;flex:none;width:50px;height:66px;border-radius:9px;overflow:hidden;background:#fff;box-shadow:inset 0 0 0 1px rgba(var(--fg),.14);transition:box-shadow .25s,transform .4s var(--spring)}
  .sth img{width:100%;height:100%;object-fit:cover}.sth.on{box-shadow:0 0 0 2.5px var(--accent);transform:scale(1.04)}
  .sth i{position:absolute;right:3px;bottom:3px;min-width:16px;height:16px;border-radius:8px;background:rgba(10,16,30,.72);color:#fff;font:600 10.5px/16px system-ui,sans-serif;text-align:center;font-style:normal}
  .sth.neu{background:rgba(var(--fg),.07);display:grid;place-items:center;color:var(--accent);font-size:26px;font-weight:400}
  .swz{display:flex;justify-content:space-between}.swz button{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11.5px;font-weight:600;color:var(--muted);padding:6px 0;border-radius:12px;transition:transform .4s var(--spring)}.swz button:active{transform:scale(1.06)}.swz button[disabled]{opacity:.3}
  .scn .seg{margin:0}
  .snm{height:48px;border-radius:15px;border:0;outline:none;background:rgba(var(--fg),.07);padding:0 15px;font-size:15px;width:100%}
  .snm:focus{box-shadow:inset 0 0 0 1.5px var(--accent)}
  .stxt{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:32px;padding:0 13px;border-radius:16px;font-size:12.5px;font-weight:600;color:#fff;background:rgba(14,20,36,.78);white-space:nowrap}
  .stxt u{width:13px;height:13px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:sdr .8s linear infinite}@keyframes sdr{to{transform:rotate(1turn)}}
  .sfr{position:absolute;inset:0;z-index:5;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,12,24,.45);opacity:0;pointer-events:none;transition:opacity .25s}.sfr.on{opacity:1;pointer-events:auto}
  .sfr>div{width:100%;max-width:560px;background:linear-gradient(var(--sheet),var(--sheet)),var(--bg);border-radius:28px 28px 0 0;padding:22px 20px calc(var(--bot,0px) + 18px);transform:translateY(60px);transition:transform .5s var(--spring)}.sfr.on>div{transform:none}
  /* Nachfrage in der Mitte – wie #frg im Chat */
.sfr.mitte{align-items:center;padding:24px}.sfr.mitte>div{max-width:340px;border-radius:28px;padding:26px 14px 14px;box-shadow:0 24px 60px rgba(0,0,0,.3)}.sfr.mitte h4{padding:0 12px;font-size:20px}.sfr.mitte p{margin:10px 0 0;padding:0 12px;font-size:15.5px}
.sfa{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-top:22px}.sfa button{min-height:48px;padding:0 14px;border-radius:15px;font-size:16px;font-weight:650;color:var(--accent);background:none}.sfa button:active{background:rgba(var(--fg),.08)}.sfa .rot{color:#d6393f}[data-theme="dark"] .sfa .rot{color:#ff7b80}
.sfr h4{margin:0 0 6px;font-size:19px}.sfr p{margin:0 0 16px;font-size:14px;color:var(--muted);line-height:1.45}
  .sbusy{position:absolute;inset:0;z-index:6;display:grid;place-items:center;background:rgba(8,12,24,.35);opacity:0;pointer-events:none;transition:opacity .2s}.sbusy.on{opacity:1;pointer-events:auto}
  .sbusy div{display:flex;align-items:center;gap:12px;padding:15px 20px;border-radius:18px;font-weight:600;font-size:14.5px;background:linear-gradient(var(--sheet),var(--sheet)),var(--bg);box-shadow:0 14px 40px rgba(0,0,0,.3)}.sbusy u{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(var(--accent-rgb),.25);border-top-color:var(--accent);animation:sdr .8s linear infinite}
  /* Querformat: Bild links, Bedienung rechts */
  @media(orientation:landscape) and (max-height:560px){.scn.q2{display:grid;grid-template-columns:1fr minmax(300px,42%);grid-template-rows:auto 1fr}.scn.q2 .kopf{grid-column:1/3}.scn.q2 .fuss{align-self:center;max-height:100%;overflow-y:auto;scrollbar-width:none}.scn .leer .bl{display:none}}
  @media(max-height:640px) and (orientation:portrait){.scn .leer .bl{width:92px;margin-bottom:14px}.sth{width:42px;height:56px}.sbt{height:46px}.snm{height:44px}.scn .fuss{gap:8px}}
  `; document.head.append(css);
  const IC = { cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1.6 1.6 0 0 1 1.6 1.6v8A1.6 1.6 0 0 1 20 19.200H4a1.600 1.600 0 0 1-1.600-1.600v-8A1.600 1.600 0 0 1 4 8Z"/><circle cx="12" cy="13.200" r="3.600"/></svg>', bild: '<svg viewBox="0 0 24 24"><rect x="3" y="4.500" width="18" height="15" rx="2.500"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="M3.500 17l5-4.500 3.500 3 3.500-3.500 5 4.500"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ecke: '<svg viewBox="0 0 24 24"><path d="M6 2.500V18h15.500M2.500 6H18v15.500"/></svg>', dreh: '<svg viewBox="0 0 24 24"><path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3v4.500H15"/></svg>', weg: '<svg viewBox="0 0 24 24"><path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.9 12.500h9.200L17.500 7"/></svg>', vor: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>', karte: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="15" height="12" rx="2.500"/><path d="M7 4.500h11.500A2.500 2.500 0 0 1 21 7v8.500M6.500 11.500h8M6.500 14.800h5"/></svg>' };
  const S = { seiten: [], akt: -1, modus: 'leer', neu: null, name: '' };
  const el = document.createElement('div'); el.className = 'scn'; el.setAttribute('aria-label', 'Dokument scannen');
  el.innerHTML = `<div class="kopf"><button class="rbtn glass press" data-zu aria-label="Schließen">${IC.x}</button><b></b><span class="pl"></span></div><div class="mitte"></div><div class="fuss"></div><div class="sfr"><div></div></div><div class="sbusy"><div><u></u><span></span></div></div>`;
  q('#phone').append(el); const M = q('.mitte', el), F = q('.fuss', el), T = q('.kopf b', el);
  const busy = t => { q('.sbusy', el).classList.toggle('on', !!t); if (t) q('.sbusy span', el).textContent = t; }, atem = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  function frage(t, p, ja, fn, nein) { const f = q('.sfr', el), b = f.firstChild; f.classList.add('mitte'); b.innerHTML = `<h4></h4><p></p><div class="sfa"><button>${nein || 'Abbrechen'}</button><button class="rot"></button></div>`; q('h4', b).textContent = t; q('p', b).textContent = p; const k = qa('button', b); k[1].textContent = ja; const zu = () => f.classList.remove('on'); k[0].onclick = zu; k[1].onclick = () => { zu(); fn(); }; f.onclick = e => { if (e.target === f) zu(); }; f.classList.add('on'); }
  let mt = 0; function sag(t) { let m = q('.stxt.m', el); if (!m) { m = document.createElement('div'); m.className = 'stxt m'; m.style.cssText = 'bottom:auto;top:calc(var(--top,0px) + 66px);z-index:7;transition:opacity .3s;white-space:normal;height:auto;padding:8px 14px;max-width:86%;text-align:center'; el.append(m); } m.textContent = t; m.style.opacity = 1; clearTimeout(mt); mt = setTimeout(() => { m.style.opacity = 0; }, 2800); }

  function holen(kamera) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (kamera) i.setAttribute('capture', 'environment'); else i.multiple = true; i.style.display = 'none'; el.append(i);
    i.onchange = async () => { const fs = [...i.files]; i.remove(); if (fs.length) await nimm(fs); }; i.click(); }
  async function nimm(fs) {
    if (S.seiten.length + fs.length > 40) { sag('Höchstens 40 Seiten je Dokument'); fs = fs.slice(0, Math.max(0, 40 - S.seiten.length)); if (!fs.length) return; }
    busy(fs.length > 1 ? 'Bilder werden geladen …' : 'Blatt wird gesucht …'); await atem();
    try {
      if (fs.length === 1) { const c = await load(fs[0]), r = findSheet(c); S.neu = { roh: c, pts: r.p, sicher: r.sicher, fuer: -1 }; ecken(); }
      else { for (const f of fs) { const c = await load(f), r = findSheet(c); await dazu(c, r.p); } seiten(S.seiten.length - 1); }
    } catch (e) { sag('Das Bild lässt sich nicht öffnen'); } finally { busy(); }
  }
  async function dazu(c, pts, an) {
    const s = an >= 0 ? S.seiten[an] : { art: 'klar', dreh: 0, text: null }; if (an >= 0) s.text = null; else S.seiten.push(s);
    if (!s.rohB) { s.rohB = await blob(c, .9); } s.pts = pts; await fertig(s, c); free(c); return s;
  }
  async function fertig(s, c) {   // aus Rohbild, Ecken, Farbe und Drehung das Seitenbild machen
    const eigen = !c; if (!c) c = await load(s.rohB); let o = warp(c, s.pts); if (eigen) free(c); if (s.art !== 'foto') clear(o, s.art === 'sw'); o = turn(o, s.dreh); s.w = o.width; s.h = o.height; s.blob = await blob(o, .84); if (s.url) URL.revokeObjectURL(s.url); s.url = URL.createObjectURL(s.blob); free(o); s.lauf = (s.lauf || 0) + 1; s.text = null; warteText();
  }
  /* Text der Reihe nach lesen, eine Seite nach der anderen */
  let liest = false, kaputt = false;
  async function warteText() { if (liest || kaputt) return; const s = S.seiten.find(x => x.text == null && x.blob); if (!s) return; liest = true; const l = s.lauf; zeigText();
    try { const t = await lesen(s.blob); if (s.lauf === l) s.text = t; } catch (e) { kaputt = true; console.warn('Texterkennung', e); } liest = false; zeigText(); if (el.classList.contains('on')) warteText(); }
  function zeigText() { const e = q('.stxt.t', el), s = S.seiten[S.akt]; if (!e || !s) return; const ok = s.text != null; e.innerHTML = kaputt && !ok ? 'Ohne Text – nur ansehen' : !ok ? '<u></u>Text wird gelesen …' : s.text.trim() ? 'Text erkannt' : 'Kein Text gefunden'; const k = q('[data-karte]', el); if (k) k.disabled = !(ok && s.text.trim()); }

  function kopf(t) { T.textContent = t; }
  function leer() { S.modus = 'leer'; el.classList.remove('q2'); kopf('Dokument scannen');
    M.className = 'mitte'; M.innerHTML = `<div class="leer"><svg class="bl" viewBox="0 0 132 150"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity="0"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".34"/></linearGradient></defs><rect x="24" y="14" width="84" height="120" rx="11" fill="rgba(var(--fg),.06)" stroke="rgba(var(--fg),.2)" stroke-width="1.500"/><path d="M38 38h40M38 52h56M38 66h56M38 80h46M38 94h56M38 108h30" stroke="rgba(var(--fg),.26)" stroke-width="4" stroke-linecap="round"/><g class="ln"><rect x="14" y="4" width="104" height="22" fill="url(#sg)"/><path d="M12 26h108" stroke="var(--accent)" stroke-width="2.500" stroke-linecap="round"/></g></svg><h3>Aus Papier wird eine PDF</h3><p>Leg das Blatt auf einen dunklen Untergrund. Die Ränder werden gefunden, gedruckter Text wird durchsuchbar. Alles bleibt auf diesem Gerät.</p></div>`;
    F.innerHTML = `<button class="sbt go" data-cam>${IC.cam}Foto aufnehmen</button><button class="sbt" data-gal>${IC.bild}Bilder auswählen</button>`; q('[data-cam]', F).onclick = () => holen(true); q('[data-gal]', F).onclick = () => holen(false); }

  /* ---------- Ecken setzen ---------- */
  let rob = null;
  function ecken() { const N = S.neu; S.modus = 'ecken'; el.classList.add('q2'); kopf('Ränder prüfen'); M.className = 'mitte s';
    M.innerHTML = '<div class="eck"><svg><path class="dk"/><path class="ra"/></svg></div><div class="lupe"><canvas width="224" height="224"></canvas></div>'; const box = q('.eck', M), pv = canv(N.roh.width, N.roh.height), k = Math.min(1, 1400 / Math.max(pv.width, pv.height)); pv.width = Math.round(N.roh.width * k); pv.height = Math.round(N.roh.height * k); ctx2(pv).drawImage(N.roh, 0, 0, pv.width, pv.height); box.prepend(pv);
    const gr = [0, 1, 2, 3].map(i => { const g = document.createElement('div'); g.className = 'gr'; g.setAttribute('aria-label', ['Ecke oben links', 'Ecke oben rechts', 'Ecke unten rechts', 'Ecke unten links'][i]); box.append(g); return g; });
    const mal = () => { const w = box.clientWidth, h = box.clientHeight, P = N.pts.map(p => [p.x * w, p.y * h]), d = 'M' + P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'; q('.ra', box).setAttribute('d', d); q('.dk', box).setAttribute('d', `M0 0H${w}V${h}H0Z` + d); gr.forEach((g, i) => { g.style.left = P[i][0] + 'px'; g.style.top = P[i][1] + 'px'; }); };
    const passt = () => { const w = M.clientWidth - 36, h = M.clientHeight - 20, r = N.roh.width / N.roh.height; box.style.width = Math.min(w, h * r) + 'px'; box.style.height = Math.min(h, w / r) + 'px'; mal(); }; if (rob) rob.disconnect(); rob = new ResizeObserver(passt); rob.observe(M); passt();
    const lu = q('.lupe', M), lx = q('canvas', lu).getContext('2d');
    const lupe = i => { const p = N.pts[i], r = 70 * N.roh.width / Math.max(600, N.roh.width) * 1.2; lx.fillStyle = '#10141f'; lx.fillRect(0, 0, 224, 224); lx.drawImage(N.roh, p.x * N.roh.width - r, p.y * N.roh.height - r, r * 2, r * 2, 0, 0, 224, 224); lu.classList.toggle('re', p.x < .5); };
    gr.forEach((g, i) => { let dx = 0, dy = 0, id = null; g.onpointerdown = e => { if (id != null) return; id = e.pointerId; g.setPointerCapture(id); const r = g.getBoundingClientRect(); dx = r.left + 28 - e.clientX; dy = r.top + 28 - e.clientY; g.classList.add('zieh'); lupe(i); lu.classList.add('on'); e.preventDefault(); };
      g.onpointermove = e => { if (e.pointerId !== id) return; const b = box.getBoundingClientRect(), alt = N.pts[i], nx = Math.max(0, Math.min(1, (e.clientX + dx - b.left) / b.width)), ny = Math.max(0, Math.min(1, (e.clientY + dy - b.top) / b.height)); N.pts[i] = { x: nx, y: ny }; if (!gut(N.pts)) N.pts[i] = alt; mal(); lupe(i); };
      g.onpointerup = g.onpointercancel = e => { if (e.pointerId !== id) return; id = null; g.classList.remove('zieh'); lu.classList.remove('on'); }; });
    F.innerHTML = `<div class="zl"><button class="sbt" data-ganz>Ganzes Bild</button><button class="sbt go" data-ok>Übernehmen</button></div>`; if (!N.sicher) sag('Zieh die vier Punkte auf die Ecken des Blatts');
    q('[data-ganz]', F).onclick = () => { N.pts = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]; mal(); };
    q('[data-ok]', F).onclick = async () => { busy('Seite wird geradegezogen …'); await atem(); try { const an = N.fuer; await dazu(N.roh, N.pts, an); S.neu = null; seiten(an >= 0 ? an : S.seiten.length - 1); } catch (e) { console.warn(e); sag('Das hat nicht geklappt – bitte nochmal versuchen'); } finally { busy(); } }; }
  /* Viereck bleibt gültig: nicht überkreuzt, nicht nach innen geknickt */
  const gut = P => P.every((a, i) => { const b = P[(i + 1) % 4], c = P[(i + 2) % 4]; return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > .004; });

  /* ---------- Seiten ansehen, verbessern, speichern ---------- */
  function seiten(i) { if (rob) { rob.disconnect(); rob = null; } if (!S.seiten.length) return leer(); S.modus = 'seiten'; S.akt = Math.max(0, Math.min(S.seiten.length - 1, i)); el.classList.add('q2'); const s = S.seiten[S.akt], n = S.seiten.length; kopf(n === 1 ? '1 Seite' : `Seite ${S.akt + 1} von ${n}`);
    M.className = 'mitte s'; M.innerHTML = `<img class="gross" alt="Seite ${S.akt + 1}" src="${s.url}"><div class="stxt t"></div>`;
    const alt = q('.snm', F); if (alt) S.name = alt.value;
    F.innerHTML = `<div class="leiste">${S.seiten.map((p, k) => `<button class="sth${k === S.akt ? ' on' : ''}" data-s="${k}" aria-label="Seite ${k + 1}"><img src="${p.url}" alt=""><i>${k + 1}</i></button>`).join('')}<button class="sth neu" data-neu aria-label="Seite hinzufügen">+</button></div>
      <div class="seg"><div class="lens"></div>${[['klar', 'Klar'], ['sw', 'Schwarz-Weiß'], ['foto', 'Foto']].map(([a, t]) => `<button data-a="${a}"${s.art === a ? ' class="on"' : ''}>${t}</button>`).join('')}</div>
      <div class="swz"><button data-ecke>${IC.ecke}Ränder</button><button data-dreh>${IC.dreh}Drehen</button><button data-vor${S.akt ? '' : ' disabled'}>${IC.vor}Nach vorn</button>${typeof Android === 'undefined' || Android.newCard ? `<button data-karte disabled>${IC.karte}Zur Karte</button>` : ''}<button data-weg>${IC.weg}Löschen</button></div>
      <div class="zl"><input class="snm" maxlength="80" placeholder="Name des Dokuments" aria-label="Name des Dokuments" style="flex:1.500"><button class="sbt go" data-sp>Speichern</button></div>`;
    q('.snm', F).value = S.name; const sg = q('.seg', F); moveLens(sg); requestAnimationFrame(() => moveLens(sg)); zeigText(); const on = q('.sth.on', F); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    const neuRechnen = async t => { busy(t); await atem(); try { await fertig(s); } finally { busy(); } seiten(S.akt); };
    qa('[data-s]', F).forEach(b => b.onclick = () => seiten(+b.dataset.s)); q('[data-neu]', F).onclick = () => { const f = q('.sfr', el), b = f.firstChild; f.classList.remove('mitte'); b.innerHTML = `<h4>Seite hinzufügen</h4><p>Höchstens 40 Seiten je Dokument.</p><div class="fuss" style="padding:0"><button class="sbt go">${IC.cam}Foto aufnehmen</button><button class="sbt">${IC.bild}Bilder auswählen</button></div>`; const k = qa('button', b); k[0].onclick = () => { f.classList.remove('on'); holen(true); }; k[1].onclick = () => { f.classList.remove('on'); holen(false); }; f.onclick = e => { if (e.target === f) f.classList.remove('on'); }; f.classList.add('on'); };
    qa('[data-a]', sg).forEach(b => b.onclick = () => { if (s.art === b.dataset.a) return; s.art = b.dataset.a; qa('button', sg).forEach(x => x.classList.toggle('on', x === b)); moveLens(sg); neuRechnen('Bild wird angepasst …'); });
    q('[data-dreh]', F).onclick = () => { s.dreh = (s.dreh + 1) % 4; neuRechnen('Seite wird gedreht …'); };
    q('[data-ecke]', F).onclick = async () => { busy('Bild wird geladen …'); S.neu = { roh: await load(s.rohB), pts: s.pts.map(p => ({ ...p })), sicher: true, fuer: S.akt }; busy(); ecken(); };
    q('[data-vor]', F).onclick = () => { const a = S.akt; [S.seiten[a - 1], S.seiten[a]] = [S.seiten[a], S.seiten[a - 1]]; seiten(a - 1); };
    q('[data-weg]', F).onclick = () => frage('Seite löschen?', 'Diese Seite wird aus dem Scan entfernt.', 'Löschen', () => { URL.revokeObjectURL(s.url); s.lauf = -1; S.seiten.splice(S.akt, 1); seiten(S.akt); });
    const ka = q('[data-karte]', F); if (ka) ka.onclick = () => { if (typeof Android === 'undefined') return sag('In der App geht jetzt das Blatt „Karte anlegen“ mit dem Text auf'); Android.newCard(JSON.stringify({ q: '', a: s.text.trim().slice(0, 8000), src: 'Eigene Unterlage „' + name().slice(0, 40) + '“, S. ' + (S.akt + 1) })); };
    q('.snm', F).oninput = e => { S.name = e.target.value; }; q('[data-sp]', F).onclick = speichern; }
  const name = () => S.name.trim().replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() || 'Scan vom ' + new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  async function speichern() {
    const offenT = () => !kaputt && S.seiten.some(s => s.text == null); busy(offenT() ? 'Text wird noch gelesen …' : 'PDF wird gespeichert …'); for (let i = 0; i < 1200 && offenT(); i++) { warteText(); await new Promise(r => setTimeout(r, 150)); } busy('PDF wird gespeichert …'); await atem();
    try { const txt = S.seiten.map(s => s.text || '');
      if (inAndroid) { const u = await pdf(S.seiten); Android.scanStart(); for (let i = 0; i < u.length; i += 393216) Android.scanChunk(b64(u.subarray(i, i + 393216))); if (!Android.scanEnd(name(), JSON.stringify(txt))) throw new Error('speichern'); }
      else if (inWeb) await Android.scanSave(name(), S.seiten.map((s, i) => ({ blob: s.blob, text: txt[i] })));
      else { const u = await pdf(S.seiten); window.SCANTEST = { pdf: u, txt }; }
      busy(); zu(); if (typeof Android === 'undefined') console.log('Scan gespeichert', name(), txt);
    } catch (e) { console.warn(e); busy(); sag(/quota/i.test(String(e && (e.name + e.message))) ? 'Der Speicher auf dem Gerät ist voll' : 'Speichern ging nicht – bitte nochmal versuchen'); }
  }
  function zu() { el.classList.remove('on'); setTimeout(() => { if (el.classList.contains('on')) return; S.seiten.forEach(s => s.url && URL.revokeObjectURL(s.url)); if (S.neu) free(S.neu.roh); Object.assign(S, { seiten: [], akt: -1, modus: 'leer', neu: null, name: '' }); M.innerHTML = F.innerHTML = ''; aufraeumen(); }, 520); }
  /* Zurück: Frage schließen → Ecken zurück zu den Seiten → sonst nachfragen, ob der Scan weg darf */
  function zurueck() { if (q('.sbusy.on', el)) return true; const f = q('.sfr', el); if (f.classList.contains('on')) { f.classList.remove('on'); return true; }
    if (S.modus === 'ecken') { if (S.neu) free(S.neu.roh); S.neu = null; if (rob) { rob.disconnect(); rob = null; } S.seiten.length ? seiten(S.akt) : leer(); return true; }
    if (S.seiten.length) frage('Scan verwerfen?', 'Die Seiten sind noch nicht gespeichert.', 'Verwerfen', zu, 'Weiter scannen'); else zu(); return true; }
  q('[data-zu]', el).onclick = zurueck;
  addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('on')) { e.stopPropagation(); zurueck(); } }, true);
  const back0 = window.appBack; window.appBack = function () { return el.classList.contains('on') ? zurueck() : back0 ? back0.apply(this, arguments) : false; };
  function auf() { kaputt = false; leer(); el.classList.add('on'); }

  /* Einstieg: erste Zeile in „Meine Unterlagen“ */
  const rl = renderList; renderList = function () { rl.apply(this, arguments); const g = q('#listBody [data-manage]'); if (!g || q('#listBody [data-scan]')) return; const b = document.createElement('button'); b.className = 'row press'; b.dataset.scan = 1; b.innerHTML = `<div class="ic m" style="border-style:solid">${IC.cam.replace('<svg', '<svg style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.800;stroke-linecap:round;stroke-linejoin:round"')}</div><div class="tx"><b>Dokument scannen</b><span>Blatt abfotografieren, Text wird durchsuchbar</span></div><div class="chev">›</div>`; b.onclick = auf; g.before(b); };
  window.SCAN = { auf, findSheet, warp, clear, lesen, nimm, S, pdf };
})();
