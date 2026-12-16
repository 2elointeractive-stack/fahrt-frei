/* Startanimation (Splash.kt), Sperre der ganzen App (AppLock.kt), Offline-Betrieb (sw.js) */
'use strict';

/* ---------- Startanimation zum Symbol B „Signal“ (prototype/app-icon-glas.html, Wahl 13.12.2026, wie Splash.kt) ----------
   Streifen gleiten der Reihe nach herein, das Glas-F wird gestellt, die Glaslinse fällt ein, ein Lichtzug fährt über das F,
   ein Lichtband mit Farbsaum zieht über das Glas, am Ende kommt das Signal auf Fahrt (Linse leuchtet grün). „Fahrt frei“ steigt
   darunter auf und fliegt auf den Titel der Startseite. Glas = derselbe WebGL2-Shader wie in Splash.kt (höchstens 900 px breit
   gerechnet). Ohne WebGL2 gibt es keine Startanimation (die Startseite erscheint sofort). */
const Splash = {
  HAND: 3250, END: 4150, hold: null,
  run(done) {
    if (reduce || App.cur !== 0) return done();
    const W = innerWidth, H = innerHeight;
    const gcv = h(`<canvas class="splash" aria-hidden="true"></canvas>`);
    const f = Math.min(1, 900 / W), BW = Math.max(2, Math.round(W * f)), BH = Math.max(2, Math.round(H * f));
    gcv.width = BW; gcv.height = BH;
    const gl = gcv.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
    const G = gl && this.glas(gl, BW, BH);
    if (!G) return done();
    const th = Themes.p;
    gcv.style.background = th.bg;
    const cv = h(`<canvas class="splash" aria-hidden="true"></canvas>`);
    document.body.append(gcv, cv);
    const cx = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const ein = bez(.2, .9, .25, 1), cl = (v) => Math.min(1, Math.max(0, v));
    const spring = (t, w, z) => { if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); };
    const k = (t, from, dur) => cl((t - from) / dur), mix = (a, b, q) => a + (b - a) * q;
    const rgba = (c) => { if (c.startsWith('#')) { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } return c.match(/[\d.]+/g).map(Number); };
    const TX = rgba(th.text), col = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const font = getComputedStyle(document.body).fontFamily, word = 'Fahrt frei';
    cx.font = `800 30px ${font}`; cx.letterSpacing = '-.6px';
    const adv = [...word].map((ch, i) => cx.measureText(word.slice(0, i + 1)).width - cx.measureText(word.slice(0, i)).width);
    const ww = adv.reduce((a, b) => a + b, 0);
    const title = () => document.querySelector('.page.on .title');
    const hideTitle = (on) => { const t = title(); if (t) t.style.opacity = on ? '0' : ''; };
    hideTitle(true);
    const t0 = performance.now(); let handed = false, finished = false, raf = 0;
    const finish = () => {
      if (finished) return; finished = true; cancelAnimationFrame(raf);
      if (!handed) handOver(); hideTitle(false); gcv.remove(); cv.remove(); G.free(); done();
    };
    const handOver = () => { handed = true; gcv.style.background = 'transparent'; if (App.cur === 0) { render(0); hideTitle(true); } };
    const glyph = Math.min(W, 430) * 150 / 360, CY = H * .38;   // auf Tablet/Rechner nicht riesig
    const frame = (now) => {
      const t = this.hold != null ? this.hold : now - t0; const ts = t / 1000 - .15;
      if (t >= this.HAND && !handed) handOver();
      G.frame(ts, th.light);
      gcv.style.opacity = 1 - ein(k(t, this.HAND, 650));
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      /* „2ELO INTERACTIVE“ unten */
      const ba = .9 * k(ts, 1.2, .6) * (1 - k(t, this.HAND, 300));
      if (ba > 0) { cx.font = `600 11.5px ${font}`; cx.letterSpacing = '1.6px'; cx.textAlign = 'center'; cx.fillStyle = col(TX, .45 * ba);
        const sab = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0; cx.fillText('2ELO INTERACTIVE', W / 2, H - sab - 46); cx.letterSpacing = '0px'; }
      /* Wortzeichen: Buchstaben steigen gestaffelt unter dem Glas auf, dann Flug auf den Titel der Startseite */
      const big = 1.3; cx.font = `800 30px ${font}`; cx.textAlign = 'left'; cx.letterSpacing = '-.6px';
      const bx0 = W / 2 - ww * big / 2, by0 = CY + glyph * .5 + 64; let bx1 = bx0, by1 = by0, sc1 = big;
      const tt = t >= this.HAND && title();
      if (tt) { const r = tt.getBoundingClientRect(), st = getComputedStyle(tt); sc1 = parseFloat(st.fontSize) / 30; bx1 = r.left + parseFloat(st.paddingLeft); by1 = r.top + parseFloat(st.paddingTop) + parseFloat(st.fontSize) * .93; }
      const q = ein(k(t, this.HAND, 800)), sc = mix(big, sc1, q);
      cx.save(); cx.translate(mix(bx0, bx1, q), mix(by0, by1, q)); cx.scale(sc, sc);
      let x = 0;
      for (let i = 0; i < word.length; i++) { const s = ts - 1.45 - .04 * i, p = ein(cl(s / .6)); if (p > 0) { cx.fillStyle = col(TX, p); cx.fillText(word[i], x, 18 * (1 - spring(s, 10, .6)) / sc); } x += adv[i]; }
      cx.restore();
      if (t >= this.END) finish(); else raf = requestAnimationFrame(frame);
    };
    cv.addEventListener('pointerdown', finish);   // Antippen überspringt
    raf = requestAnimationFrame(frame);
  },

  /* Glas wie Splash.kt (Gl): Abstandsfeld des F, Grund mit Lichtkugeln, Zustand je Zeit */
  glas(gl, W, H) {
    try {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, SPLASH_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, SPLASH_FS));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); gl.useProgram(p);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const tp = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
      /* Abstandsfeld: r = Abstand zur Strichkante, g = Weglänge ab dem Fuß des Stamms */
      const FN = 384, pts = [[150, 407], [150, 183]];
      for (let i = 1; i <= 24; i++) { const q = i / 24, u = 1 - q; pts.push([u * u * 150 + 2 * u * q * 150 + q * q * 228, u * u * 183 + 2 * u * q * 105 + q * q * 105]); }
      pts.push([376, 105]);
      const S = []; let tot = 0;
      for (let i = 0; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy); S.push([pts[i][0], pts[i][1], dx, dy, 1 / Math.max(l * l, 1e-9), tot, l]); tot += l; }
      const fd = new Float32Array(FN * FN * 2), kk = 512 / FN;
      for (let j = 0; j < FN; j++) { const y = (j + .5) * kk; for (let i = 0; i < FN; i++) { const x = (i + .5) * kk; let m = 1e9, pm = 0;
        for (const s of S) { let t = ((x - s[0]) * s[2] + (y - s[1]) * s[3]) * s[4]; t = Math.min(Math.max(t, 0), 1); const ex = x - s[0] - s[2] * t, ey = y - s[1] - s[3] * t, d = ex * ex + ey * ey; if (d < m) { m = d; pm = s[5] + s[6] * t; } }
        fd[(j * FN + i) * 2] = Math.min(Math.sqrt(m) - 26, 160); fd[(j * FN + i) * 2 + 1] = pm; } }
      const tx = [gl.createTexture(), gl.createTexture()];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx[0]); tp(); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, FN, FN, 0, gl.RG, gl.FLOAT, fd);
      /* Grund wie bisher: Farbe des Designs + drei weiche Lichtkugeln (Viertelgröße) */
      const th = Themes.p, q = 4, ob = document.createElement('canvas'); ob.width = Math.max(1, Math.round(W / q)); ob.height = Math.max(1, Math.round(H / q));
      const o = ob.getContext('2d'); o.scale(1 / q, 1 / q); o.fillStyle = th.bg; o.fillRect(0, 0, W, H);
      const rgba = (c) => { if (!c || c === 'transparent') return [0, 0, 0, 0]; if (c.startsWith('#')) { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; } const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
      const cols = [th.blob1, th.blob2, th.blob3], fall = [th.accent, th.acc2 || th.accBot || th.accent, th.accent], fb = th.light ? [.2, .16, .12] : [.26, .22, .16], sc = W / 390;
      [[.1, .12, .55], [.95, .5, .6], [.85, .05, .35]].forEach(([px, py, pr], i) => {
        let c = rgba(cols[i]), al; if (c[3] < .02) { c = rgba(fall[i]); al = fb[i]; } else al = Math.min(.6, c[3] * (th.light ? 1.1 : 1.5));
        const x = px * W, y = py * H, r = pr * W, soft = 130 * sc, R = r + soft, g = o.createRadialGradient(x, y, 0, x, y, R);
        [[0, 1], [Math.max(.01, (r - soft) / R), 1], [Math.max(.02, (r - soft * .4) / R), .82], [r / R, .5], [(r + soft * .5) / R, .18], [1, 0]].forEach(([pp, ff]) => g.addColorStop(pp, `rgba(${c[0]},${c[1]},${c[2]},${al * ff})`));
        o.fillStyle = g; o.beginPath(); o.arc(x, y, R, 0, 7); o.fill();
      });
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx[1]); tp(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ob);
      const U = {}; for (const n of ['uSdf', 'uBase', 'uRes', 'uCtr', 'uL', 'uPPU', 'uDark', 'uSweep', 'uDisp', 'uDraw', 'uRun', 'uGlint', 'uLamp', 'uTileC', 'uA', 'uStep', 'uLW', 'uLA', 'uC1', 'uC2', 'uDisk', 'uLC', 'uClr']) U[n] = gl.getUniformLocation(p, n);
      gl.uniform1i(U.uSdf, 0); gl.uniform1i(U.uBase, 1); gl.viewport(0, 0, W, H);
      if (gl.getError() !== gl.NO_ERROR) return null;
      const cl = (v) => Math.min(1, Math.max(0, v)), ein = (v) => 1 - Math.pow(1 - cl(v), 3.2), inout = (v) => { const x = cl(v); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      const spring = (t, w, z) => { if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); };
      const LENS = [262, 262, 50], MID = [263, 256], EXT = 353, HAND = 3.25, k = W / innerWidth;
      /* Glas- und Streifenfarben je Design (12.12.2026, wie Splash.kt COLS); Dämmerung wie bisher, Hell = klares Glas */
      const COLS = (() => {
        const f = (c) => rgba(c).slice(0, 3).map((v) => v / 255), mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
        if (th.id === 'dusk') return { c1: [1, 158 / 255, 110 / 255], c2: [178 / 255, 122 / 255, 230 / 255], lc: [190 / 255, 140 / 255, 240 / 255], la: .195 };
        const a = f(th.accent), b = f({ light: '#8b5cf6', dark: '#b49bff' }[th.id] || th.acc2 || th.accBot || th.accent);
        const c1 = Math.min(...a) > 225 / 255 ? mx(a, b, .45) : a;
        return th.light ? { c1, c2: b, lc: mx(b, [0, 0, 0], .25), la: .16 } : { c1, c2: b, lc: mx(b, [1, 1, 1], .35), la: .2 };
      })();
      return {
        frame(t, light) {
          const dark = !light;
          const draw = t < .25 ? -60 : -30 + (tot + 90) * inout((t - .25) / .95), scl = .9 + .1 * spring(t - .25 - .95 * .6, 9, .5), lr = LENS[2] * spring(t - 1.05, 11, .5);
          const run = -60 + (tot + 160) * inout((t - 1.3) / .9), glint = t > 1.25 && t < 2.3 ? .7 : 0, ks = (t - 1.75) / 1.3;
          const sweep = -1.7 + inout(ks) * 3.9, disp = .22 + .55 * Math.sin(Math.PI * cl(ks)), lamp = inout((t - 2.25) / .5), out = ein((t - HAND) / .65);
          const ppu0 = Math.min(W, 430 * k) * 150 / 360 / EXT, ppu = ppu0 * scl * (1 - .12 * out), cyTop = H * .38 - 34 * k * out;
          const cxx = W / 2 - (MID[0] - 256) * ppu0, cyy = cyTop - (MID[1] - 256) * ppu0;
          gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCtr, cxx, H - cyy); gl.uniform2f(U.uL, -.6, -.8);
          gl.uniform1f(U.uPPU, ppu); gl.uniform1f(U.uDark, dark ? 1 : 0); gl.uniform1f(U.uSweep, sweep); gl.uniform1f(U.uDisp, disp);
          gl.uniform1f(U.uDraw, draw); gl.uniform1f(U.uRun, run); gl.uniform1f(U.uGlint, glint); gl.uniform1f(U.uLamp, lamp); gl.uniform1f(U.uTileC, dark ? .3 : -.4);
          gl.uniform1f(U.uA, cl((t + .1) / 2.15)); gl.uniform1f(U.uStep, Math.max(W, H) / 26); gl.uniform1f(U.uLW, Math.max(1.5, Math.max(W, H) / 900));
          gl.uniform1f(U.uLA, COLS.la); gl.uniform3f(U.uLC, ...COLS.lc); gl.uniform3f(U.uC1, ...COLS.c1); gl.uniform3f(U.uC2, ...COLS.c2);
          gl.uniform1f(U.uClr, th.id === 'light' ? 1 : 0);
          gl.uniform3f(U.uDisk, LENS[0], LENS[1], lr < 1 ? 0 : lr);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        free() { try { gl.deleteTexture(tx[0]); gl.deleteTexture(tx[1]); gl.deleteBuffer(b); gl.deleteProgram(p); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {} },
      };
    } catch (e) { return null; }
  },
};
const SPLASH_VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
/* Glas-Shader – genau wie in Splash.kt (FS) */
const SPLASH_FS = `#version 300 es
precision highp float;
uniform sampler2D uSdf,uBase;
uniform vec2 uRes,uCtr,uL;
uniform float uPPU,uDark,uSweep,uDisp,uDraw,uRun,uGlint,uLamp,uTileC,uA,uStep,uLW,uLA,uClr;
uniform vec3 uC1,uC2,uDisk,uLC;
out vec4 o;
float gB=23.;
vec2 fld(vec2 p){vec2 uv=p/512.;vec2 v=texture(uSdf,uv).rg;vec2 q=abs(uv-.5)-.5;if(max(q.x,q.y)>0.)v.x=max(v.x,160.);return v;}
float glyphSD(vec2 p){vec2 v=fld(p);float ov=v.y-uDraw;float d=v.x;if(ov>0.){float hw=26.;d=sqrt(max(d+hw,0.)*max(d+hw,0.)+ov*ov)-hw;}return d;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float shapeSD(vec2 p){float d=glyphSD(p);if(uDisk.z>.5)d=smin(d,length(p-uDisk.xy)-uDisk.z,6.);return d;}
float hgt(float sd){float e=clamp(-sd/gB,0.,1.);return sqrt(1.-(1.-e)*(1.-e));}
vec3 tintAt(vec2 p){float k=clamp(dot(p-vec2(120.,130.),vec2(.62,.78))/360.,0.,1.);return mix(uC1,uC2,k);}
float envL(vec2 r){float a=dot(r,uL),b=dot(r,vec2(-uL.y,uL.x));
 float key=smoothstep(.30,.55,a)*smoothstep(.98,.55,abs(b));
 float strip=smoothstep(.50,.62,-a)*smoothstep(.92,.74,-a)*smoothstep(.9,.4,abs(b));
 return key+strip*.7;}
float band(vec2 q,float w){float x=(dot(q,normalize(vec2(1.,.75)))-uSweep)/w;return exp(-x*x);}
float eo3(float v){return 1.-pow(1.-v,3.);}
// Streifen wie beim Logo: schräg, fließen der Reihe nach von links herein, gleiten weich an ihren Platz und
// leuchten beim Ankommen kurz auf (sonst sah man das Hereinfließen kaum – Wunsch 12.12.2026, prototype/startanimation-neu.html)
float lines(vec2 uv){
 float W=uRes.x,H=uRes.y;vec2 P=vec2(uv.x,1.-uv.y)*uRes;
 float s=P.x-(H-P.y)*.6;float j=(s+H)/uStep;float N=ceil((W+2.*H)/uStep);float a=0.;
 for(int k=-2;k<=4;k++){float jn=floor(j)+float(k);if(jn<0.||jn>N)continue;float u=jn/max(N-1.,1.);
  float qa=clamp((uA-u*.58)/.42,0.,1.);if(qa<=0.)continue;
  float x=-H+jn*uStep-(1.-eo3(qa))*uStep*3.2;
  float al=1.-pow(1.-clamp(qa*1.25,0.,1.),3.);
  al*=1.+1.6*pow(1.-qa,1.5)*smoothstep(0.,.12,qa);
  a=max(a,al*smoothstep(uLW*.5+.8,uLW*.5-.8,abs(s-x)*.857));}
 return a;}
vec3 bgAt(vec2 uv,float m){vec3 b=texture(uBase,vec2(uv.x,1.-uv.y)).rgb;return mix(b,uLC,clamp(lines(uv)*uLA*m,0.,1.));}
void main(){
 vec2 fc=gl_FragCoord.xy;vec2 uv=fc/uRes;
 vec2 p=(fc-uCtr)/uPPU*vec2(1.,-1.)+256.;
 float dLens=uDisk.z>.5?length(p-uDisk.xy)-uDisk.z:1e3;
 if(dLens<8.)gB=mix(23.,uDisk.z*.92,smoothstep(8.,-6.,dLens));
 float sd=shapeSD(p);
 vec3 bg=bgAt(uv,1.);
 const vec3 GRN=vec3(.27,.93,.56);
 if(uLamp>0.&&uDisk.z>.5){float dl=length(p-uDisk.xy);bg=mix(bg,uDark>.5?bg+GRN*.55:mix(bg,GRN*.9,.45),uLamp*uLamp*.5*exp(-pow(max(dl-uDisk.z,0.)/42.,2.)));}
 vec2 so=-uL*12.+vec2(0.,10.);
 float sh=1.-smoothstep(-16.,8.,shapeSD(p-so));
 vec3 tAt=tintAt(p);
 bg*=1.-sh*(uDark>.5?.30:.10);
 bg=mix(bg,bg*mix(vec3(1.),tAt,.55),sh*(uDark>.5?.0:.35)*(1.-uClr*.8));
 float sc=shapeSD(p+uL*26.-vec2(0.,6.));
 float ring=exp(-pow((sc+7.)/7.,2.)),fill=1.-smoothstep(-22.,2.,sc);
 vec3 ct=min(tintAt(p+uL*26.)*1.25+.18,1.);
 ct=mix(ct,vec3(1.),uClr*.75);   // Klarglas (Hell): das Glas wirft helles, fast farbloses Licht
 float amt=ring*.22+fill*.16;
 bg=uDark>.5?bg+ct*amt*.32:mix(bg,ct,amt*.42);
 float cov=smoothstep(.8,-.8,sd*uPPU);
 if(cov<=0.){o=vec4(bg,1.);return;}
 float e=.7,Hs=10.;
 vec2 g=vec2(hgt(shapeSD(p+vec2(e,0.)))-hgt(shapeSD(p-vec2(e,0.))),hgt(shapeSD(p+vec2(0.,e)))-hgt(shapeSD(p-vec2(0.,e))))/(2.*e)*Hs;
 float sl=length(g);vec3 n=normalize(vec3(-g,1.));
 vec2 dir=sl>1e-4?-g/sl:vec2(0.);
 float h=hgt(sd);
 float s=1.-clamp(-sd/gB,0.,1.);
 // Brechung über die ganze Wölbung (Glasstab/Linse), nicht nur am Rand; Klarglas wölbt den Hintergrund stärker
 vec2 o0=-dir*gB*(1.6*s+1.8*s*s*s*s)*(1.+.45*uClr);
 vec2 ou=vec2(o0.x,-o0.y)*uPPU/uRes;
 float dd=(.10+uDisp*.35)*1.1;
 float mL=uDark>.5?1.9:1.;   // dunkle Designs: gebrochene Streifen im Glas deutlicher (Glas bündelt das Licht)
 vec3 rf=vec3(bgAt(uv+ou*(1.-dd),mL).r,bgAt(uv+ou,mL).g,bgAt(uv+ou*(1.+dd),mL).b);
 vec3 col;
 if(uDark<.5){vec3 lt=mix(vec3(1.),tAt,(.42+.40*(1.-h)*(1.-h))*(1.-uClr*.9));col=rf*lt*(1.02-.02*uClr);}
 // klareres Glas: der gebrochene Hintergrund scheint durch, die Farbe sitzt vor allem am Rand
 else{float edge=(1.-h)*(1.-h);col=rf*mix(vec3(1.),tAt*1.5,.3)*1.08+tAt*(.04+.5*edge);}
 vec2 fv=fld(p);float dlt=uRun-fv.y;
 // Die Linse liegt nicht auf dem Weg: der Lichtzug springt auf ihrer Höhe vom Stamm seitlich hinein und läuft quer hindurch
 // (vorher tauchte das Licht mitten im Kreis auf)
 if(uDisk.z>.5){float inL=smoothstep(4.,-4.,dLens);dlt=mix(dlt,uRun-(145.+(p.x-176.)),inL);}
 float gz=(exp(-pow(dlt/22.,2.))+.45*exp(-pow((dlt-40.)/46.,2.))*step(0.,dlt))*uGlint;
 col+=vec3(1.,.95,.88)*gz*(.55+.45*h)*(uDark>.5?.9:.75);
 float liL=0.;
 if(uDisk.z>.5){vec2 q=(p-uDisk.xy)/uDisk.z;float dl=length(q);
  // Grün füllt die Linse weich von der Seite des Stamms her (Front vom Glas gebogen), gleichmäßig – kein heller Punkt in der Mitte
  float xr=q.x-n.x*.9+.25*q.y*q.y;float front=-1.7+uLamp*3.5;
  float li=smoothstep(front+.7,front-.7,xr)*step(.001,uLamp)*smoothstep(1.06,.62,dl);liL=li;
  float shade=.86+.2*h+.08*dot(q,uL);
  vec3 thru=(rf-vec3(dot(rf,vec3(.333))))*.9;
  col=mix(col,GRN*shade*1.08+thru,li*.82);
  col+=vec3(.55,1.,.75)*li*.1;
  col+=vec3(.8,1.,.9)*li*exp(-dot(q-uL*.35,q-uL*.35)/.14)*.12;}
 // Design-Färbung des Glases – die leuchtende Signallinse bleibt in jedem Design grün
 if(uTileC>0.)col=mix(col,vec3(1.,.985,.975),uTileC*(.35+.45*h)*(1.-liL));
 if(uTileC<0.)col=mix(col,col*tAt*1.35,-uTileC*(.6+.4*h)*(1.-liL)*(1.-uClr));
 float topY=clamp((p.y-90.)/330.,0.,1.);
 col+=vec3(1.)*(1.-topY)*.06*(.4+.6*h)*(1.-uClr);
 float rim=smoothstep(.15,2.2,sl);
 vec2 pl=vec2(-uL.y,uL.x);
 float tl=max(dot(dir,uL),0.),br=max(dot(dir,-uL),0.)*.7;
 float ee=clamp(-sd/gB,0.,1.);
 vec3 spec=vec3(exp(-pow((ee-.10)/.13,2.)),exp(-pow((ee-.28)/.14,2.)),exp(-pow((ee-.46)/.15,2.)));
 float side=.15+.85*max(dot(dir,pl),0.)+.5*max(dot(dir,-pl),0.);
 float dk=exp(-pow((ee-.55)/.22,2.))*rim;
 col*=1.-dk*(uDark>.5?.38:.40)*(.55+.45*max(dot(dir,-pl),0.));
 col+=spec*side*(.55+uDisp*1.2)*(uDark>.5?.9:1.15)*rim;
 col+=vec3(1.)*rim*(tl+br)*(uDark>.5?.42:.55);
 vec2 r=2.*n.z*n.xy;float F=smoothstep(.05,1.6,sl)*.85;
 vec3 env=vec3(envL(r*(1.-uDisp*.35)),envL(r),envL(r*(1.+uDisp*.35)));
 vec3 envC=mix(uDark>.5?vec3(.05,.04,.09):vec3(.16,.13,.22),vec3(1.,.98,.96),env);
 col=mix(col,envC,F*(uDark>.5?.55:.72)*(1.-.85*uClr));   // Klarglas: Spiegelung nur an der Wölbung, Fläche bleibt durchsichtig
 float gl=pow(max(dot(n,normalize(vec3(uL,.55))),0.),22.);
 col+=vec3(1.,.98,.95)*gl*(uDark>.5?.85:.75);
 float ln=exp(-pow((ee-.05)/.045,2.));
 col=mix(col,vec3(1.),clamp(ln*(.25+.75*tl+.45*br),0.,1.)*(uDark>.5?.75:.9));
 vec2 qs=(p-256.)/260.;vec2 nb=n.xy*.35;
 vec3 sw=vec3(band(qs+nb*(1.-uDisp*1.5),.16),band(qs+nb,.16),band(qs+nb*(1.+uDisp*1.5),.16));
 col+=sw*(.32*(1.-.7*uClr)+.75*rim)*(uDark>.5?.8:.7);
 o=vec4(mix(bg,clamp(col,0.,1.),cov),1.);
}`;
/* Kubische Bézier-Kurve wie PathInterpolator */
function bez(x1, y1, x2, y2) {
  const X = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3, Y = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } return Y(t); };
}

/* ---------- Sperre der ganzen App (vom Admin gesetzt) ----------
   Der Chat fragt beim Start den Server und meldet über Android.appLock(...) die Sperre (bridge.js → Store „appLock“).
   Sie gilt auch ohne Internet, bis die Zeit abgelaufen ist; aufgehoben wird sie, sobald der Server „keine Sperre“ meldet. */
const AppLock = {
  el: null, shownFor: '',
  check() {
    const o = Store.get('appLock', null); let until = null, active = false;
    if (o) { until = o.until ? Date.parse(o.until) : null; active = until == null || until > Date.now(); }
    if (!active) { this.shownFor = ''; this.hide(); return; }
    const key = JSON.stringify(o); if (this.el && this.shownFor === key) return;
    this.shownFor = key; this.show(String(o.reason || ''), until);
  },
  hide() {
    const v = this.el; if (!v) return; this.el = null;
    v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => v.remove();
  },
  show(reason, until) {
    if (this.el) this.el.remove();
    const bis = until == null ? 'dauerhaft' : new Date(until).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ' · ' + new Date(until).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
    const box = h(`<div class="alock"><div class="alcol">
      <div class="glass alico" style="--r:32px"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5V17"/></svg></div>
      <h1>Dein Zugang ist gesperrt</h1>
      <p class="alsub">${until == null ? 'Du kannst Fahrt frei nicht mehr benutzen.' : 'Du kannst Fahrt frei im Moment nicht benutzen.'}</p>
      <div class="glass alcard" style="--r:22px">${reason.trim() ? `<div class="alline"><span>Grund</span><b>${esc(reason)}</b></div>` : ''}<div class="alline"><span>Gesperrt bis</span><b>${bis}</b></div></div>
      <p class="alnote">${until == null ? 'Wenn du meinst, dass das ein Fehler ist, wende dich an den Admin der App.' : 'Danach geht alles wieder ganz normal – deine Karten und dein Lernstand bleiben erhalten.'}</p>
      <div style="flex:1"></div></div></div>`);
    /* Web-Apps lassen sich nicht selbst schließen: stattdessen neu prüfen (der Chat fragt beim Start den Server) */
    box.firstChild.append(btn('Erneut prüfen', 'ghost', () => location.reload()));
    Themes.apply(box); document.body.append(box); this.el = box;
    [...box.firstChild.children].forEach((v, i) => { if (!reduce) v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 80 * i, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }); });
  },
};
window.AppLock = AppLock;
setInterval(() => AppLock.check(), 30000);   // befristete Sperre läuft ab

/* ---------- Updates (Update.kt): neue Version → Hinweis-Blatt; nachholen in Einstellungen › Updates ---------- */
const WebUpdate = {
  reg: null, ready: false, later: false, busy: false,
  apply(msg = 'Auf die neueste Version aktualisiert') { this.ready = false; sessionStorage.setItem('ff.toast', msg); location.reload(); },
  async offer() {
    if (!this.ready || this.shown) return;
    if (Sheet.el || document.hidden) { setTimeout(() => this.offer(), 1500); return; }   // erst, wenn kein anderes Blatt offen ist
    this.shown = true;
    // Was ist neu? Dieselbe Liste wie im Android-Update (version.json, schreibt android_update.ps1) – 12.12.2026
    let info = null; try { info = await (await fetch('version.json', { cache: 'no-store' })).json(); } catch (e) {}
    const notes = info && Array.isArray(info.notes) ? info.notes.slice(0, 6) : [];
    Sheet.open((col) => {
      col.append(h(`<h2 class="shh" style="margin-bottom:4px">Update verfügbar${info && info.name ? ' · ' + esc(info.name) : ''}</h2>`),
        h(`<p style="margin:0 0 ${notes.length ? 10 : 18}px;color:var(--muted);font-size:14.5px;line-height:1.4">Eine neue Version von Fahrt frei ist geladen. Dein Lernstand, deine Karten und dein Kalender bleiben erhalten.</p>`));
      if (notes.length) col.append(h(`<ul style="margin:0 0 18px;padding-left:20px;font-size:14.5px;line-height:1.4">${notes.map((n) => `<li style="margin-bottom:4px">${esc(n)}</li>`).join('')}</ul>`));
      col.append(
        btn('Jetzt aktualisieren', '', () => { Sheet.close(); setTimeout(() => this.apply(), 250); }),
        btn('Später', 'ghost upl', () => { this.later = true; Sheet.close(); toast('Du findest das Update in den Einstellungen'); }));
    });
    Sheet.onClosed = () => { this.later = true; };
  },
  /* aus den Einstellungen: nachsehen und gleich übernehmen */
  async check(manual) {
    if (this.ready) { this.apply(); return; }
    if (!this.reg) { if (manual) toast('Updates gibt es nur in der installierten Web-App'); return; }
    if (this.busy) return; this.busy = true;
    if (manual) { toast('Sehe nach …'); this.shown = true; }   // gleich übernehmen, kein zusätzliches Blatt
    try {
      await this.reg.update();
      const w = this.reg.installing || this.reg.waiting;
      if (w) {   // neue Version lädt: warten, bis sie übernommen ist (controllerchange setzt ready)
        await new Promise((ok) => { const t = setTimeout(ok, 30000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); ok(); }, { once: true }); });
        if (this.ready) { this.apply(); return; }
      }
      if (manual) toast(`Du hast die neueste Version (${typeof VERSION !== 'undefined' ? VERSION : ''})`);
    } catch (e) { if (manual) toast('Keine Verbindung – später nochmal versuchen'); }
    finally { this.busy = false; }
  },
};
window.WebUpdate = WebUpdate;
/* Sicherung im Konto (konto.js): beim Öffnen nachsehen, beim Verlassen sichern */
if (window.Konto) Konto.start();

/* ---------- Offline: Service Worker (nicht auf dem Entwicklungs-Rechner, außer zum Testen mit ff.swdev) ---------- */
if ('serviceWorker' in navigator && (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || localStorage.getItem('ff.swdev'))) {
  /* erst 4 s nach dem Laden: die App soll zuerst sichtbar sein, das Offline-Paket kommt danach */
  addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('sw.js').then((reg) => {
    WebUpdate.reg = reg;
    /* Auf dem iPhone bleibt die Web-App lange im Speicher: beim Zurückkehren nach neuer Version fragen … */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {}), 4000));
  /* … neue Version da (11.12.2026): Hinweis-Blatt „Jetzt aktualisieren / Später“. „Später“ übernimmt sie still,
     sobald man die App das nächste Mal verlässt; in den Einstellungen › Updates geht es jederzeit sofort. */
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { WebUpdate.ready = true; WebUpdate.offer(); } });
  document.addEventListener('visibilitychange', () => {
    if (WebUpdate.ready && WebUpdate.later && document.hidden) WebUpdate.apply('Neue Version geladen');
  });
  /* Mitteilung angetippt (sw.js notificationclick) → diesen Chat öffnen */
  navigator.serviceWorker.addEventListener('message', (e) => {
    const id = e.data && e.data.openChat; if (id == null) return;
    // Lehrgangs-Mitteilung (Teil 21, Art „note“): Lehrgang bzw. Lehrerzimmer statt Chat
    if (id === 'lehrgang' || id === 'lehrerzimmer') { if (window.LgWeb) (id === 'lehrgang' ? LgWeb : LzWeb).open('typeof reload===\'function\'&&reload(false)'); return; }
    ChatWeb.open(`typeof openChatId==='function'&&openChatId(${JSON.stringify(String(id))})`);
  });
}
