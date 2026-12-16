/* Helfer-Modus „Entgleist“ (Wunsch 14.12.2026): nur die Zahl 5341 eintippen → frech, hochnäsig, derbere Witze, rote Augen, andere Mimik.
   1435 (Normalspur) stellt zurück. Fachantworten bleiben Wort für Wort gleich – nur davor oder danach kommt ein Spruch.
   Der Modus bleibt gemerkt (localStorage hRau), bis 1435 eingegeben wird. Wem es schlecht geht, dem antwortet er normal. */
(()=>{'use strict';
const AN='5341',AUS='1435',RED=matchMedia('(prefers-reduced-motion: reduce)').matches;
let rau=false,zuletzt='',faul=0,offen=null;
try{rau=localStorage.getItem('hRau')==='1';}catch(e){}
/* Sprüche aus dem Beutel: keiner doppelt, bevor nicht alle dran waren */
const beutel=new Map(),zieh=(k,a)=>{let b=beutel.get(k);if(!b||!b.length){b=shuffle(a);beutel.set(k,b);}return b.pop();};
const N=()=>NAME?', '+esc(NAME):'';

/* ---------- Aussehen ---------- */
const css=document.createElement('style');css.textContent=`
html.rau .chat{--accent:#d63a5e;--accent-rgb:214,58,94;--accent-grad:linear-gradient(180deg,#f2688a,#c02b52);--on-accent:#fff;--blob1:rgba(255,90,130,.24);--blob2:rgba(130,80,220,.20);--blob3:rgba(255,140,110,.14)}
html.rau[data-theme="dark"] .chat{--accent:#ff7f9b;--accent-rgb:255,110,142;--blob1:rgba(170,40,84,.42);--blob2:rgba(84,44,150,.42);--blob3:rgba(150,50,60,.2)}
html.app.rau .chat::before{content:"";position:absolute;inset:0 0 auto;height:110px;background:linear-gradient(var(--bg),transparent);z-index:-1}   /* oben weich aus dem Blatt heraus, ohne Kante am Griff */
html.rau .chat{background:radial-gradient(90% 46% at 14% 0%,var(--blob1),transparent 72%),radial-gradient(80% 50% at 100% 62%,var(--blob2),transparent 74%),radial-gradient(90% 34% at 20% 100%,var(--blob3),transparent 76%),var(--bg)}
html.rau .av[data-s] .lamp,html.rau .av[data-s] .glow{fill:#ff4650}
html.rau .av[data-s] .glow{opacity:.2}
html.rau .av stop:first-child{stop-color:#66568c}html.rau .av stop:last-child{stop-color:#251d3e}
html.rau .av .blush ellipse{opacity:0!important}
html.rau .av .brow{opacity:0!important}
/* Mund: schiefes Grinsen ist sein Ruhezustand, gerade = null Bock, offen = gähnen */
html.rau .av:not([data-s="laugh"]):not([data-s="speak"]) .mouth{opacity:0}
html.rau .av:not([data-s="laugh"]):not([data-s="speak"]) .mskew{opacity:1}
html.rau .av[data-c="flach"] .mskew,html.rau .av[data-c="gaehn"] .mouth,html.rau .av[data-c="gaehn"] .mskew,html.rau .av[data-s="unsure"] .mskew{opacity:0!important}
html.rau .av[data-c="flach"] .mflat,html.rau .av[data-s="unsure"] .mflat{opacity:1!important}
.av .gae{fill:#140d20;stroke:#d8efe6;stroke-width:1.6;transform-box:fill-box;transform-origin:center;transform:scale(0);opacity:0}
.av[data-c="gaehn"] .gae{animation:gae 2.6s cubic-bezier(.4,0,.3,1) both}
@keyframes gae{0%{transform:scale(.2);opacity:0}12%{opacity:1}38%{transform:scale(1.15,1.3)}66%{transform:scale(1.05,1.2)}90%{opacity:1}100%{transform:scale(.3,.1);opacity:0}}
/* Sonnenbrille: sitzt auf der Stirn, klappt ab und zu herunter */
.av .bri{transform:translateY(-34px) rotate(-16deg);transform-origin:32px 27px;opacity:0;transition:transform .62s cubic-bezier(.3,1.45,.5,1),opacity .2s}
html.rau .av .bri{transform:translateY(-12.5px) scale(.94);opacity:1}
html.rau .av[data-c="brille"] .bri,html.rau .av[data-s="laugh"] .bri{transform:none}
.eg .kopf .av .bri{transform:translateY(-70px) rotate(-24deg);opacity:0}
.eg .kopf.auf .av .bri{transform:none;opacity:1;transition:transform .5s cubic-bezier(.35,1.35,.5,1),opacity .08s}
.eg .kopf.hoch .av .bri{transform:translateY(-12.5px) scale(.94);transition:transform .55s cubic-bezier(.3,1.5,.5,1)}
.eg .kopf.ab .av .bri{transform:translate(26px,74px) rotate(74deg);opacity:0;transition:transform .75s cubic-bezier(.5,0,.8,.5),opacity .2s .5s}
.av .bri .blitz{opacity:0}
.eg .kopf.auf .av .bri .blitz,html.rau .av[data-c="brille"] .bri .blitz{animation:blitz .8s .42s cubic-bezier(.4,0,.2,1) both}
@keyframes blitz{0%{transform:translateX(-18px);opacity:0}25%{opacity:.95}100%{transform:translateX(30px);opacity:0}}
.spr{font-weight:600;color:var(--accent)}
html.rau .chead .who span{color:var(--accent)}
.eg{position:absolute;inset:0;z-index:60;overflow:hidden;color:#fff;border-radius:inherit;touch-action:none;--f:255,90,124}
.eg.heil{--f:72,222,164}
.eg .bg{position:absolute;inset:0;background:radial-gradient(130% 90% at 50% 34%,#1b1430,#07070d 82%);opacity:0}
.eg.heil .bg{background:radial-gradient(130% 90% at 50% 34%,#0f2438,#05080f 82%)}
.eg canvas{position:absolute;inset:0;width:100%;height:100%}
.eg .kopf{position:absolute;transform-origin:0 0;will-change:transform}
.eg .kopf .av .lamp,.eg .kopf .av .glow{fill:var(--la,#3ddc97)!important;transition:fill .3s}
.eg .kopf .av .glow{opacity:var(--gl,.3)!important;transition:opacity .4s}
.eg .zahl{position:absolute;left:50%;display:flex;gap:.1em;transform:translateX(-50%);font-weight:700;line-height:1;padding:.3em .42em;border-radius:.46em;background:linear-gradient(160deg,rgba(255,255,255,.15),rgba(255,255,255,.05));box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),inset 0 1px 0 rgba(255,255,255,.25);opacity:0}
.eg .zahl i{display:block;width:.68em;height:1em;overflow:hidden;font-style:normal;text-align:center;font-variant-numeric:tabular-nums}
.eg .zahl i span{display:block;will-change:transform}.eg .zahl i b{display:block;height:1em}
.eg .zeile{position:absolute;left:16px;right:16px;text-align:center;font-weight:600;color:rgba(255,255,255,.86);opacity:0}
.eg .bal{position:absolute;left:50%;width:min(220px,56%);height:4px;margin-left:calc(min(220px,56%)/-2);border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden;opacity:0}
.eg .bal i{display:block;height:100%;border-radius:4px;background:rgb(var(--f));transform:scaleX(0);transform-origin:0 50%}
.eg .wort{position:absolute;left:0;right:0;text-align:center;font-weight:800;letter-spacing:.05em;line-height:1;white-space:nowrap}
.eg .wort b{display:inline-block;opacity:0;will-change:transform;transform-origin:88% 92%}
.eg .unter{position:absolute;left:12px;right:12px;text-align:center;font-weight:600;color:rgb(var(--f));opacity:0}
`;document.head.append(css);

/* Brille und Gähn-Mund an jeden Kopf (auch an später gezeichnete) */
const BRILLE='<ellipse class="gae" cx="32" cy="39.6" rx="3.9" ry="4.2"/><g class="bri"><path d="M9.5 24.6 17 24.2M47 24.2l7.5.4" stroke="#0d0916" stroke-width="2.2" stroke-linecap="round"/><path d="M16 22.4h15.2c.5 7.6-2 11.4-7.4 11.4S15.4 30 16 22.4ZM32.8 22.4H48c.6 7.6-2 11.4-7.4 11.4s-8.3-3.8-7.8-11.4Z" fill="#120b1e" fill-opacity=".88" stroke="rgba(255,255,255,.42)" stroke-width=".9" stroke-linejoin="round"/><path d="M15.6 22.6h32.8" stroke="#0d0916" stroke-width="2.4" stroke-linecap="round"/><path d="M19 25.2l4.4-.1-4 5.4ZM35.8 25.2l4.4-.1-4 5.4Z" fill="#fff" fill-opacity=".16"/><path class="blitz" d="M18 23.6h4l-5 9.6h-3.4Z" fill="#fff"/></g>';
const avatar0=avatar;avatar=size=>avatar0(size).replace('<g class="dots">',BRILLE+'<g class="dots">');
['hAv','cAv'].forEach((id,i)=>{const e=$('#'+id);if(e&&!e.querySelector('.bri'))e.innerHTML=avatar(i?46:58);});

/* ---------- Mimik: eingebildet, gelangweilt, kein Bock – nie böse (Lider nie nach innen geneigt) ---------- */
const WESEN={base:{
  idle:{up:.46,ly:.5,tilt:-3,bob:-.8},listen:{up:.5,lx:1.8,tilt:7,ly:-.6},think:{up:.2,lx:-1.2,ly:-3,tilt:5},
  speak:{up:.4,ms:.4,bob:-1.6,tilt:-4,ly:1.2},happy:{up:.5,tilt:-7,bob:-2.6,ly:1.8,sm:.1},
  laugh:{sm:.5,up:.2,ms:1.2,bob:-1.6,tilt:-5},wink:{up:.36,wink:1.2,tilt:-8,lx:1.2,bob:-1.4},
  unsure:{up:.6,tilt:9,lx:2.4,sl:-.12},doubt:{tilt:-8,ly:2.2,up:.48,wink:-.22,bob:-2.8},
  /* nur während der Verwandlung */
  brav:{sm:.6,ms:.95},lesen:{ly:3.2,lx:-1,up:.1,tilt:3},mued:{up:.62,ly:2.4,tilt:8,bob:2,sl:-.2},schlaf:{up:1.2,tilt:13,bob:5,ly:2,sl:-.1},
  einauge:{up:.82,wink:.72,tilt:6,bob:2,lx:1.4},roll1:{up:.1,lx:-2.8,ly:-2.6,tilt:-3},roll2:{up:.1,lx:2.8,ly:-2.8,tilt:4},
  cool:{up:.46,tilt:-7,bob:-3.2,ly:1.4,lean:.04},runter:{up:.5,ly:3.2,tilt:5,bob:.6},gross:{up:-.2,sm:.1,ms:.9,bob:-2,lean:.05},froh:{sm:.45,ms:1.1,bob:-1.5,tilt:-4}},
 acts:[
  [4,()=>({v:{up:.64,ly:1.4,tilt:8,bob:1,sl:-.1},ms:2800+Math.random()*1600,cls:'flach'})],                                  // null Bock
  [3,()=>({ms:2600,cls:'gaehn',f:p=>({up:.5+.6*Math.sin(Math.min(1,p*1.15)*Math.PI),tilt:-9*Math.sin(p*Math.PI),bob:-3*Math.sin(p*Math.PI),ly:-1})})],   // gähnen
  [3,()=>({ms:1600,cls:'flach',f:p=>({up:.08,ly:-3+Math.abs(p-.5)*2.4,lx:-3+6*p,tilt:-5+10*p})})],                           // Augen rollen
  [3,()=>({v:{bob:-3.4,ly:2.8,up:.5,wink:.2,tilt:-8},ms:2600+Math.random()*1200})],                                          // von oben herab
  [3,()=>({v:{tilt:-9,bob:-3,up:.5},ms:3000,cls:'brille'})],                                                                  // Brille runter: „Sprich mit der Brille“
  [2,()=>({f:p=>p<.74?{up:.5+p*.75,bob:p*5.5,tilt:p*13}:{up:.1,bob:-1.5,tilt:-3},ms:3200,cls:'flach'})],                     // nickt ein, schreckt hoch
  [2,()=>{const d=Math.random()<.5?-1:1;return{v:{lx:3.2*d,ly:-.6,tilt:8*d,up:.5},ms:2100,cls:'flach'};}]]};                  // schaut demonstrativ weg
const LBL0=JSON.parse(JSON.stringify(STLBL)),FAULST=['null Bock','online, leider','nicht zuständig','innerlich gekündigt','auf unbestimmte Zeit verspätet','Dienst nach Vorschrift','sitzt die Zeit ab'];
const LBL={idle:{get 0(){return pick(FAULST);},1:''},listen:['liest mit …',''],think:['atmet tief durch …',''],speak:['schreibt …',''],happy:['online, leider',''],laugh:['kann nicht mehr',''],wink:['Ehrenmann',''],unsure:['null Bock',''],doubt:['genervt','']};
function wesen(on){rau=on;try{on?localStorage.setItem('hRau','1'):localStorage.removeItem('hRau');}catch(e){}
  document.documentElement.classList.toggle('rau',on);Object.assign(STLBL,on?LBL:LBL0);Leben.wesen(on?WESEN:null);
  const w=$('#chat .who b');if(w)w.textContent=on?'Entgleist':'Dein Helfer';$('#inp').placeholder=on?'Na los, was willst du?':'Frag mich etwas …';$('#cState').textContent=STLBL.idle[0];melden();}

/* ---------- Verwandlung ----------
   hin:    Kopf kommt vor → liest die Zahl → „Höflichkeit wird beendet“ → schläft ein, Licht aus → ein Auge rot auf → Augenrollen → Brille fällt auf die Nase → ENTGLEIST
   zurück: Brille rutscht weg → Lichter aus → große grüne Augen → NORMALSPUR richtet sich aus */
const warte=ms=>new Promise(r=>setTimeout(r,ms)),FED='cubic-bezier(.3,1.5,.5,1)',WEICH='cubic-bezier(.2,.9,.25,1)';
const LADE=[['Höflichkeit wird beendet …','Gute Laune wird gelöscht …','Benehmen wird entkuppelt …'],['Geduld: nicht gefunden','Motivation: Zug fällt heute aus','Bock: auf unbestimmte Zeit verspätet'],['Ego wird geladen … 100 %','Ego passt nicht ins Lichtraumprofil','Ego: Lademaßüberschreitung genehmigt']];
const HEIL=[['Ego wird verkleinert …','Große Klappe wird verriegelt …'],['Höflichkeit gesucht … gefunden','Benehmen ist wieder angekuppelt'],['Entschuldigung wird geschrieben …','Gute Laune: pünktlich eingetroffen']];
const UNTER=['Kein Bock. Aber recht haben.','Zu schön für diesen Job.','Ab jetzt mit Niveau. Meinem.','Arbeitet ungern. Vor allem für dich.'];
async function verwandeln(on){
  busy=true;const ph=$('#phone'),ziel=$('#cAv svg'),W=ph.clientWidth,H=ph.clientHeight;$('#inp').blur();
  if(RED){wesen(on);busy=false;return;}
  const flach=H<380,s=Math.max(74,Math.min(168,H*(flach?.36:.27))),cx=W/2,cy=Math.max(s*.6+8,H*(flach?.3:.33)),fd=Math.max(20,Math.min(44,H*.06)),txt=on?'ENTGLEIST':'NORMALSPUR';
  const fw=Math.min(W/(txt.length*.88),H*.13,56),yz=cy+s*.5+(flach?2:14),yt=yz+fd*1.6+(flach?8:26),rot='#ff4650',gruen='#3ddc97',aus='#1a1c2c';
  const alt=on?AUS:AN,neu=on?AN:AUS,kl=Math.max(13,Math.min(17,W*.042));
  const o=document.createElement('div');o.className='eg'+(on?'':' heil');
  o.innerHTML=`<div class="bg"></div><canvas></canvas><div class="kopf">${avatar(s)}</div><div class="zahl" style="top:${yz}px;font-size:${fd}px">${[...alt].map((a,i)=>{const r=[a];for(let k=1;k<9+i*3;k++)r.push((+a+k*3)%10);r.push(neu[i]);return `<i><span data-n="${r.length-1}">${r.map(x=>`<b>${x}</b>`).join('')}</span></i>`;}).join('')}</div><div class="zeile" style="top:${yt}px;font-size:${kl}px"></div><div class="bal" style="top:${yt+kl*1.9}px"><i></i></div><div class="wort" style="top:${yt}px;font-size:${fw}px">${[...txt].map(b=>`<b>${b}</b>`).join('')}</div><div class="unter" style="top:${yt+fw*1.34}px;font-size:${kl}px">${esc(on?zieh('u',UNTER):'1.435 Millimeter. Alles im Gleis.')}</div>`;
  ph.append(o);const Q=q=>o.querySelector(q),k=Q('.kopf'),sv=k.firstElementChild,w=[...o.querySelectorAll('.wort b')];
  k.style.left=cx-s/2+'px';k.style.top=cy-s/2+'px';const licht=(c,g)=>{o.style.setProperty('--la',c);o.style.setProperty('--gl',g);};licht(on?gruen:rot,.3);if(!on)k.classList.add('hoch');
  const an=(e,kf,ms,easing='ease-out',delay=0)=>e.animate(kf,{duration:ms,easing,delay,fill:'both'});
  const hal=m=>{sv.dataset.s='idle';Leben.wesen(WESEN);Leben.mood(m);};
  /* Zeichenfläche: Lichtschleier hinter dem Kopf, Glasring, Glassplitter, aufsteigende Lichtpunkte */
  const cv=Q('canvas'),g=cv.getContext('2d'),q=Math.min(2,devicePixelRatio||1);cv.width=W*q;cv.height=H*q;g.scale(q,q);
  const FARB=on?['255,70,104','146,74,255','255,128,96']:['48,214,150','70,140,255','120,240,210'];
  let lebt=true,sch=0,schZ=0,ring=-1,vor=performance.now(),T0=vor;const teile=[],punkte=[];
  const splitter=n=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2+Math.random()*.4,v=(220+Math.random()*460)*Math.max(.6,s/150);teile.push({x:cx+Math.cos(a)*s*.3,y:cy+Math.sin(a)*s*.2,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,d:Math.random()*6,vd:(Math.random()-.5)*9,l:1,g:3+Math.random()*9,f:FARB[i%3]});}};
  (function malen(now){if(!lebt)return;const dt=Math.min(.04,(now-vor)/1000),t=(now-T0)/1000;vor=now;g.clearRect(0,0,W,H);sch+=(schZ-sch)*Math.min(1,dt*3.2);g.globalCompositeOperation='lighter';
    if(sch>.01)for(let i=0;i<3;i++){const R=Math.max(W,H)*(.34+.1*i)*(.55+.45*sch),x=cx+Math.cos(t*(.7+i*.23)+i*2.1)*W*.24*sch,y=cy+Math.sin(t*(.6+i*.3)+i*1.7)*H*.13*sch,v=g.createRadialGradient(x,y,0,x,y,R);
      v.addColorStop(0,`rgba(${FARB[i]},${.42*sch})`);v.addColorStop(.5,`rgba(${FARB[i]},${.13*sch})`);v.addColorStop(1,`rgba(${FARB[i]},0)`);g.fillStyle=v;g.fillRect(0,0,W,H);}
    if(ring>=0){ring+=dt/1.15;const e=1-Math.pow(1-Math.min(1,ring),3.2),R=s*.4+e*Math.hypot(W,H)*.62,al=Math.pow(Math.max(0,1-ring),1.6),br=s*.34*(1-e*.55),v=g.createRadialGradient(cx,cy,Math.max(0,R-br),cx,cy,R+2);
      v.addColorStop(0,'rgba(255,255,255,0)');v.addColorStop(.62,`rgba(${FARB[0]},${.26*al})`);v.addColorStop(.93,`rgba(255,255,255,${.62*al})`);v.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=v;g.beginPath();g.arc(cx,cy,R+2,0,7);g.fill();if(ring>1)ring=-1;}
    for(let i=teile.length-1;i>=0;i--){const p=teile[i];p.l-=dt/1.5;if(p.l<=0){teile.splice(i,1);continue;}const b=Math.exp(-dt*2.2);p.vx*=b;p.vy=p.vy*b+150*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.d+=p.vd*dt;
      g.save();g.translate(p.x,p.y);g.rotate(p.d);const a=Math.min(1,p.l*1.6);g.fillStyle=`rgba(${p.f},${.34*a})`;g.strokeStyle=`rgba(255,255,255,${.7*a})`;g.lineWidth=.8;g.beginPath();g.moveTo(-p.g,0);g.lineTo(p.g*.5,-p.g*.5);g.lineTo(p.g*.8,p.g*.42);g.closePath();g.fill();g.stroke();g.restore();}
    if(schZ&&punkte.length<26&&Math.random()<dt*26)punkte.push({x:Math.random()*W,y:H*(.55+Math.random()*.5),v:24+Math.random()*46,r:.8+Math.random()*1.8,l:1,p:Math.random()*6});
    for(let i=punkte.length-1;i>=0;i--){const p=punkte[i];p.l-=dt/2.2;if(p.l<=0){punkte.splice(i,1);continue;}p.y-=p.v*dt;p.x+=Math.sin(t*2+p.p)*8*dt;g.fillStyle=`rgba(${FARB[0]},${.8*Math.sin(p.l*Math.PI)*sch})`;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();}
    requestAnimationFrame(malen);})(vor);
  const zeile=async(t,ms,teil)=>{const z=Q('.zeile');z.textContent=t;an(z,[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],230,WEICH);an(Q('.bal i'),[{transform:`scaleX(${teil[0]})`},{transform:`scaleX(${teil[1]})`}],ms*.9,'cubic-bezier(.5,0,.2,1)');await warte(ms);};
  const rollen=()=>o.querySelectorAll('.zahl span').forEach((e,i)=>an(e,[{transform:'none'},{transform:`translateY(${-e.dataset.n*fd}px)`}],1250+i*230,'cubic-bezier(.35,0,.12,1.04)'));
  try{
    const pr=ph.getBoundingClientRect(),zr=ziel.getBoundingClientRect(),weg=`translate(${zr.left-pr.left-(cx-s/2)}px,${zr.top-pr.top-(cy-s/2)}px) scale(${zr.width/s})`;
    ziel.style.visibility='hidden';an(Q('.bg'),[{opacity:0},{opacity:.97}],460);an(k,[{transform:weg},{transform:'none'}],720,FED);hal(on?'brav':'cool');
    an(Q('.zahl'),[{opacity:0,transform:'translateX(-50%) translateY(14px) scale(.9)'},{opacity:1,transform:'translateX(-50%)'}],460,FED,380);an(Q('.bal'),[{opacity:0},{opacity:1}],300,'ease-out',560);
    await warte(760);
    const tx=(on?LADE:HEIL).map(a=>pick(a));rollen();
    if(on){
      hal('lesen');await zeile(tx[0],820,[0,.3]);licht('#f2c14e',.25);hal('mued');await zeile(tx[1],860,[.3,.62]);licht('#8a6a3c',.08);hal('schlaf');sv.querySelector('.mouth').style.opacity=0;sv.querySelector('.mflat').style.opacity=1;
      for(let i=0;i<3;i++){const z=document.createElement('div');z.textContent='z';z.style.cssText=`position:absolute;left:${cx+s*.42}px;top:${cy-s*.34}px;font-weight:800;font-size:${s*(.13+i*.045)}px;color:#cfd3ff;opacity:0`;o.append(z);an(z,[{opacity:0,transform:'none'},{opacity:.95,offset:.3},{opacity:0,transform:`translate(${s*(.2+i*.09)}px,${-s*(.4+i*.13)}px) rotate(${i%2?14:-12}deg)`}],1150,'ease-out',i*210);}
      await zeile(tx[2],760,[.62,1]);
      licht(aus,0);an(k,[{transform:'none'},{transform:`translateY(${s*.05}px)`}],300);for(const e of['.zeile','.bal'])an(Q(e),[{opacity:1},{opacity:0}],220);await warte(420);
      sv.querySelectorAll('.mouth').forEach(e=>e.style.opacity='');wesen(true);k.classList.remove('hoch');hal('schlaf');sv.dataset.c='flach';await warte(120);licht(rot,.5);hal('einauge');schZ=.35;await warte(620);
      hal('roll1');await warte(330);hal('roll2');await warte(420);hal('runter');await warte(260);
      k.classList.add('auf');hal('cool');await warte(235);
      /* Brille sitzt: Glasring, Splitter, Wort */
      sv.dataset.c='brille';ring=0;schZ=1;splitter(44);an(k,[{transform:`translateY(${s*.05}px)`},{transform:`translateY(${s*.1}px) scale(1.03,.95)`,offset:.22},{transform:'translateY(-3px)',offset:.6},{transform:'none'}],620,WEICH);
    }else{
      hal('gross');k.classList.remove('hoch');k.classList.add('ab');await zeile(tx[0],760,[0,.34]);licht('#c9a24a',.2);hal('mued');await zeile(tx[1],760,[.34,.7]);hal('schlaf');licht(aus,0);await zeile(tx[2],640,[.7,1]);
      for(const e of['.zeile','.bal'])an(Q(e),[{opacity:1},{opacity:0}],200);wesen(false);hal('schlaf');await warte(240);licht(gruen,.55);hal('gross');schZ=1;ring=0;await warte(200);hal('froh');
    }
    if(on){const n=w.length;w.forEach((b,i)=>{const e=n-1-i,kipp=e===0?24:e===1?11:e===2?4:0;   /* die letzten Buchstaben haben keinen Bock zu stehen */
        an(b,[{opacity:0,transform:`translateY(${fw*.7}px) scale(.7)`},{opacity:1,transform:'none'}],620,FED,90+i*42).finished.then(()=>kipp&&an(b,[{opacity:1,transform:'none'},{opacity:1,transform:`rotate(${kipp*1.25}deg)`,offset:.55},{opacity:1,transform:`rotate(${kipp*.86}deg)`,offset:.78},{opacity:1,transform:`rotate(${kipp}deg)`}],720,'cubic-bezier(.5,0,.6,1)',e*70)).catch(()=>{});});}
    else w.forEach((b,i)=>an(b,[{opacity:0,transform:`translateY(${(i*7)%17-8}px) rotate(${i%2?18:-16}deg)`},{opacity:1,transform:`translateY(${(i*7)%13-6}px) rotate(${i%2?9:-8}deg)`,offset:.45},{opacity:1,transform:'none'}],780,WEICH,i*26));
    an(Q('.unter'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],460,WEICH,on?980:620);
    await warte(on?1150:700);
    if(on){hal('runter');k.classList.add('hoch');await warte(760);hal('cool');sv.dataset.c='';await warte(560);}else await warte(560);
    schZ=0;for(const[e,v]of[['.zahl','translateX(-50%) '],['.wort',''],['.unter','']])an(Q(e),[{opacity:1,transform:v+'none'.replace('none',v?'scale(1)':'none')},{opacity:0,transform:v+'translateY(10px)'}],260,'ease-in');
    an(Q('.bg'),[{opacity:.97},{opacity:0}],620,'ease-in-out',120);an(cv,[{opacity:1},{opacity:0}],520,'ease-in',60);await an(k,[{transform:'none'},{transform:weg}],660,WEICH,60).finished;
  }finally{lebt=false;ziel.style.visibility='';o.remove();busy=false;wesen(on);setAv('idle');}}

/* ---------- Beschäftigungen: Was er treibt, statt zu arbeiten ----------
   Jede hat Zubehör (SVG, im selben 64er-Feld wie der Kopf), eine Haltung, eine Statuszeile und Sätze.
   Zu sehen klein oben am Kopf (als Regung) und groß als Bild im Chat (szene). */
const rauch=(x,y,f,n=5)=>Array.from({length:n},(_,i)=>`<circle class="rau${i}" cx="${x}" cy="${y}" r="2.6" fill="${f}"/>`).join('');   // klein oben am Kopf: weiche Wölkchen; groß im Chat: fx()
const HAND='<path d="M37.500 50.500q-1.500-5 2.500-6.200l3.800.9q3.200 1.500 2 5.300-1.200 3.300-4.600 2.900-2.900-.4-3.700-2.900Z" fill="#4c3f74" stroke="rgba(255,255,255,.42)" stroke-width=".8"/><path d="M41.200 47.500l.5-6.200M44.200 47.800l1.200-5.600" stroke="#6d5c96" stroke-width="2.300" stroke-linecap="round"/>';   // zwei Finger halten den Glimmstängel
const REQ={
 zock:`<path d="M7.500 27a24.500 24.500 0 0 1 49 0" fill="none" stroke="#15101f" stroke-width="3.600"/><rect x="3" y="22" width="7.500" height="14" rx="3.700" fill="#15101f"/><rect x="53.500" y="22" width="7.500" height="14" rx="3.700" fill="#15101f"/><path class="led" d="M4.800 25.500v7M59.200 25.500v7" stroke="#8f6bff" stroke-width="1.500" stroke-linecap="round"/><path d="M5 35q1 8 13 7.500" fill="none" stroke="#15101f" stroke-width="1.600"/><circle cx="19" cy="42.500" r="1.700" fill="#15101f"/><g class="pad"><path d="M20 49.500h24c6 0 9.500 12 6.500 14.500s-7-4-10-4H23.500c-3 0-7 6.500-10 4S14 49.500 20 49.500Z" fill="#ececf5" stroke="#15101f" stroke-width="1"/><path d="M21.500 52.300v5M19 54.800h5" stroke="#15101f" stroke-width="1.700" stroke-linecap="round"/><circle class="k1" cx="41" cy="53" r="1.500" fill="#ff5a7c"/><circle class="k2" cx="44.300" cy="56" r="1.500" fill="#3ddc97"/><circle cx="37.800" cy="56" r="1.500" fill="#59a8ff"/></g>`,
 kippe:`<g class="halm"><path d="M36.500 41.500l4 1" stroke="#e59a4e" stroke-width="2.500" stroke-linecap="round"/><path d="M40.500 42.500l9 2.300" stroke="#f6f4ef" stroke-width="2.500"/><circle class="glut" cx="50" cy="44.900" r="1.600" fill="#ff5a2a"/>${HAND}${rauch(51,42,'rgba(225,228,240,.5)')}</g><g class="tasse" transform="translate(3 48)"><path d="M1 2h12v8a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4Z" fill="#f4f1ea" stroke="#15101f" stroke-width=".8"/><path d="M13 4h1.500a2.600 2.600 0 0 1 0 5.200H13" fill="none" stroke="#f4f1ea" stroke-width="1.700"/><path d="M2 3h10" stroke="#5b3520" stroke-width="1.700"/><path class="rau1" d="M5 0q2-3 0-5M9 0q2-3 0-5" fill="none" stroke="rgba(225,228,240,.6)" stroke-width="1.100" stroke-linecap="round"/></g>`,
 kiff:`<g class="halm"><path d="M37 41.200l13.500 2.200-.5 3.400Z" fill="#efe6d2" stroke="#b9a988" stroke-width=".5"/><path d="M50 43.200l1.800 2-2 1.800" fill="#efe6d2"/><circle class="glut" cx="51" cy="45.100" r="1.900" fill="#ff6a2a"/>${HAND}${rauch(52,42,'rgba(190,224,196,.55)')}</g><g class="nebel"><ellipse cx="12" cy="6" rx="13" ry="4.500" fill="rgba(160,215,172,.28)"/><ellipse cx="46" cy="0" rx="16" ry="5" fill="rgba(160,215,172,.24)"/><ellipse cx="30" cy="54" rx="22" ry="4.500" fill="rgba(160,215,172,.2)"/></g>`,
 panzer:`<g class="pz"><path d="M22 52.500h13l2 3.500H20Z" fill="#6f7d52"/><path d="M36 53.700h14" stroke="#6f7d52" stroke-width="2.200" stroke-linecap="round"/><rect x="13" y="56" width="31" height="5" rx="2" fill="#5a6842"/><rect x="11" y="59.500" width="35" height="6.500" rx="3.200" fill="#2b2f24"/><rect class="kette" x="11.500" y="60" width="34" height="5.500" rx="2.700" fill="none" stroke="#59604a" stroke-width="1" stroke-dasharray="1.200 1"/><g fill="#828c6b"><circle cx="15.500" cy="62.800" r="1.900"/><circle cx="22" cy="62.800" r="1.900"/><circle cx="28.500" cy="62.800" r="1.900"/><circle cx="35" cy="62.800" r="1.900"/><circle cx="41.500" cy="62.800" r="1.900"/></g>${[0,1,2,3,4].map(i=>`<path class="rad" d="M${14.100+i*6.5} 62.800h2.800M${15.5+i*6.5} 61.400v2.800" stroke="#4a5238" stroke-width=".8"/>`).join('')}<g class="staub" fill="rgba(220,210,190,.5)"><circle cx="8" cy="64" r="2"/><circle cx="4" cy="62.500" r="1.400"/></g><path d="M25.500 66q-.6 9 1.500 16h8.500q1.500-8 .5-16Z" fill="#43376a" stroke="rgba(255,255,255,.28)" stroke-width=".7"/><g fill="#5a4b86" stroke="rgba(255,255,255,.45)" stroke-width=".8">${[0,1,2,3].map(i=>`<rect x="${22.300+i*4}" y="${56.200-(i===1||i===2?.7:0)}" width="4.300" height="12.500" rx="2.150"/>`).join('')}<path d="M21.500 67q0-3.200 3.400-3h10.500q3 .2 3 3t-3.200 3H25q-3.500 0-3.500-3Z"/></g></g>`,
 penn:`<path d="M13.500 21.500q18.500-4 37 0 1.500 5.500-1 9.500-4 4.500-11 2.500-3-1-6.500-1t-6.500 1q-7 2-11-2.500-2.500-4-1-9.500Z" fill="#3d2f7a" stroke="#8c7bdc" stroke-width=".8"/><path d="M9.500 24.500l4-.8M54.500 24.500l-4-.8" stroke="#8c7bdc" stroke-width="1.600"/><path d="M19.500 26.500q3.500 2.800 7 0M37.500 26.500q3.500 2.800 7 0" fill="none" stroke="#cfc6ff" stroke-width="1.300" stroke-linecap="round"/><g fill="#cfd3ff" font-weight="800" font-family="system-ui,sans-serif"><text class="z0" x="52" y="12" font-size="7">z</text><text class="z1" x="57" y="5" font-size="9">z</text><text class="z2" x="63" y="-3" font-size="11">Z</text></g>`,
 spiegel:`<g class="spi"><path d="M55 56.500l2.500 9" stroke="#c99a3c" stroke-width="3" stroke-linecap="round"/><ellipse cx="52.500" cy="47.500" rx="9" ry="10.500" fill="#c99a3c"/><ellipse cx="52.500" cy="47.500" rx="7.200" ry="8.700" fill="#bcd3ee"/><clipPath id="spk"><ellipse cx="52.500" cy="47.500" rx="7.200" ry="8.700"/></clipPath><g clip-path="url(#spk)"><path class="glanz" d="M47 58l7-21M50.500 58l7-21" stroke="#fff" stroke-width="2.200" opacity=".75"/></g><path class="fun" d="M60 33l1 2.600 2.600 1-2.600 1-1 2.600-1-2.600-2.600-1 2.600-1Z" fill="#fff3b8"/></g>`,
 bier:`<path class="bart" d="M26.500 37.600q1.500-2 3.300-.9 1.200-1.600 2.700-.6 1.600-1.100 2.800.5 2-.9 3.200 1-2.500 1.700-6 1.400t-6-1.400Z" fill="#fffaf0"/><g class="krug" transform="translate(45 41)"><path d="M1 4h13v17a2.500 2.500 0 0 1-2.500 2.500h-8A2.500 2.500 0 0 1 1 21Z" fill="#f0a92e" stroke="rgba(255,255,255,.75)" stroke-width="1"/><path d="M14 8h2.500a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-2.500 2.500H14" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="1.700"/><path d="M0 5.500a3 3 0 0 1 2.500-4 3.400 3.400 0 0 1 5-1 3.400 3.400 0 0 1 5.500 1.200 2.600 2.600 0 0 1 1.800 4c-1.800 1.500-3.200-.3-4.600.6s-2.600 1-4 0S2 7.500 0 5.500Z" fill="#fffaf0"/><g fill="rgba(255,255,255,.75)"><circle class="bl0" cx="5" cy="20" r=".9"/><circle class="bl1" cx="9" cy="20" r=".7"/><circle class="bl2" cx="11.500" cy="20" r=".9"/></g></g>`,
 pop:`<g transform="translate(22 46)"><g fill="#fff0c2" stroke="#e0bd6b" stroke-width=".5"><circle class="pp0" cx="4" cy="2" r="2.600"/><circle class="pp1" cx="9" cy="0" r="3"/><circle class="pp2" cx="14.500" cy="1.500" r="2.700"/><circle cx="17" cy="3" r="2.200"/></g><path d="M0 3h20l-2.500 17h-15Z" fill="#f7f5f2"/><path d="M4.300 3h3.600l.4 17H6ZM12.100 3h3.600L14 20h-2.300Z" fill="#e2425c"/></g>`,
 handy:`<g transform="translate(39 43) rotate(-8)"><rect width="13" height="21" rx="2.800" fill="#15101f"/><rect class="dsp" x="1.200" y="1.600" width="10.600" height="17.800" rx="1.600" fill="#7fb4ff"/><g class="swi"><rect x="2.700" y="4" width="7.600" height="11" rx="1.500" fill="#fff"/><circle cx="6.500" cy="7.800" r="2" fill="#ff8fa6"/><path d="M3.800 14q2.700-4.600 5.400 0Z" fill="#ff8fa6"/></g></g>`};
/* st = Statuszeile, p = Haltung (Lid, Blick x/y, Neigung), t = Sätze */
const TREIBT={
 zock:{st:'zockt GTA 6',p:[.34,0,2.6,0],t:['Nicht jetzt. GTA 6.','Dreizehn Jahre hab ich auf das Spiel gewartet. Da wartest du jetzt auch mal fünf Minuten.','Fünf Sterne und die Bullen am Arsch. Frag gleich nochmal.','Ich klau grad ein Auto. Deine Regionalbahn wollte ja keiner.','GTA 6 kam auch ewig zu spät. Ist also quasi ein Bahnspiel.','Nur noch eine Mission. Das sag ich seit gestern.','Hier darf ich bei Rot fahren. Weißt du, wie gut das tut?','Mandy, ich komme, mein Schatz! … Was? Nein, du nicht. Du wartest.','Lucia denkt, ich bin beim Training. Ich bin bei Mandy. Also: psst.','Wenn Lucia fragt: Ich hab Nachtdienst. Verstanden? Gut. Und jetzt Ruhe.','Mandy hat Zustimmung zur Einfahrt. Lucia steht noch am Einfahrsignal.','Zwei Frauen, eine Strecke. Ohne Streckenblock geht das schief, sag ich dir.']},
 kippe:{st:'raucht erst mal eine',p:[.5,1.4,.6,-5],t:['Lass mich erst mal kurz klarkommen.','Erst Kippe, dann Kaffee, dann du. Genau in der Reihenfolge.','Fünf Minuten. Ich war noch nicht mal richtig wach.','Ohne Kaffee bin ich nicht zuständig.','Rauchpause. Die steht im Tarifvertrag, glaub ich. Ist mir auch egal.']},
 kiff:{st:'ist gerade sehr entspannt',p:[.6,0,1,7],t:['Deine Frage war … warte … was war nochmal deine Frage?','Alles auf Langsamfahrt gerade. La-Stelle im Kopf.','Digga, hast du dir mal ein Vorsignal angeguckt? So richtig? Das weiß ja alles schon vorher.','Ich bin da. Also, so halb. Der Rest kommt mit dem nächsten Zug nach.','Psst. Hörst du die Weiche? Die will reden.']},
 panzer:{st:'fährt Handpanzer',p:[.56,-.4,.8,2],t:['Moment. Ich fahr noch kurz Handpanzer.','Bin gleich fertig mit Handpanzerfahren. Dreh dich solange um.','Keine Lust, gerade zu antworten. Ich nehm jetzt die Fahrdienstleiter-Grundposition ein und fahr noch kurz Handpanzer.','Nachtdienst, kein Zug, keiner guckt. Du weißt, was jetzt kommt. Grundposition. Tür zu.','Eine Hand an der Maus, die andere fährt Panzer. Das nennt man Multitasking.','Moment. Ich bin gerade mit Handbetrieb beschäftigt.','Klopf gefälligst an. Ich fahr hier Panzer.','Handpanzer. Braucht keine Zugmeldung und kommt immer pünktlich an.']},
 penn:{st:'schläft im Dienst',p:[1.1,0,0,9],t:['Ich bin im Nachtdienst. Also: Ich schlafe.','Was? Nein. Ich hab nur die Augen kontrolliert. Von innen.','Weck mich, wenn was entgleist. Außer mir.']},
 spiegel:{st:'guckt sich was Schönes an',p:[.36,3,2,8],t:['Stör nicht. Ich guck mir gerade was Schönes an.','So sieht jemand aus, der Ahnung hat. Merk dir das Gesicht.','Schlimm, wenn man klug ist und dann auch noch so aussieht.']},
 bier:{st:'hat Feierabend. Seit neun',p:[.48,2.4,2,6],t:['Feierabend. Seit neun. Heute früh.','Ich lern gerade für die Promilleprüfung. Läuft besser als deine.','Null Promille gilt im Dienst. Ich bin nicht im Dienst, ich bin genervt.']},
 pop:{st:'schaut dir beim Scheitern zu',p:[.3,0,1.8,0],t:['Mach ruhig weiter. Ich schau dir beim Scheitern zu.','Besser als jede Serie: du und die 408.','Ssst. Gleich rätst du wieder. Das ist mein Lieblingsteil.']},
 handy:{st:'swipt',p:[.48,1.6,2.8,6],t:['Moment, ich swipe gerade. Links. Links. Oh, Zugchefin. Rechts.','Ich hab ein Match. Du hast eine LEK. Jeder kriegt, was er verdient.','Warte, sie tippt. Sie tippt nicht mehr. Egal, was willst du?']}};
Object.assign(REQ,{
 klo:`<g class="zei"><path d="M12 46.500l20 2.500 20-2.500v17l-20 2.500-20-2.500Z" fill="#efeadd" stroke="#15101f" stroke-width=".8" stroke-linejoin="round"/><path d="M32 49v17" stroke="#b9b2a0" stroke-width="1"/><path d="M15 50.500l14 1.700M15 55l14 1.700M15 58l11 1.300M35 56.700l14-1.700M35 59.700l14-1.700" stroke="#8d8678" stroke-width="1"/><path d="M35 51.800l14-1.600v2.600l-14 1.600Z" fill="#d63a5e"/></g>`,
 slot:`<g transform="translate(16 47)"><rect width="30" height="18" rx="3" fill="#b3123f" stroke="#ffd45e" stroke-width="1.200"/><g fill="#fff8e8"><rect x="3" y="4" width="7" height="10" rx="1"/><rect x="11.500" y="4" width="7" height="10" rx="1"/><rect x="20" y="4" width="7" height="10" rx="1"/></g><g class="dre" fill="#d4163c" font-family="system-ui,sans-serif" font-weight="900" font-size="8"><text x="4.300" y="12">7</text><text x="12.800" y="12">7</text><text x="21.300" y="12">?</text></g><path d="M31 10h3.500V2" fill="none" stroke="#cfd3e6" stroke-width="1.600"/><circle cx="34.500" cy="1.500" r="2.200" fill="#ff4a5f"/></g>`,
 doku:`<g class="lid"><rect x="14" y="44" width="36" height="20" rx="2.400" fill="#2a2440" stroke="rgba(255,255,255,.4)" stroke-width=".9"/><path d="M32 57.500c-6-4-4.500-8.500-1.800-8 1.200.2 1.800 1.300 1.800 1.300s.6-1.100 1.800-1.300c2.700-.5 4.200 4-1.800 8Z" fill="#ff6f91"/></g><path d="M10 64.500h44l2 2.500H8Z" fill="#4b4268"/>`,
 stange:`<g class="sta"><rect x="51" y="2" width="3" height="64" rx="1.500" fill="#b9c0d6"/><rect x="47.500" y="2" width="10" height="16" rx="3" fill="#15101f"/><circle class="sa" cx="52.500" cy="6.500" r="2.300" fill="#ff4a5f"/><circle class="sb" cx="52.500" cy="13.500" r="2.300" fill="#3ddc97"/></g>`,
 grill:`<g class="gab"><path d="M58 64L46 47" stroke="#c9cfe0" stroke-width="1.800" stroke-linecap="round"/><path d="M36.500 50q-2.500-3 .5-5.500l11-5.500q4-1.500 5.500 1.500 1.200 3-2 4.800l-10.500 5.700q-3 1.500-4.500-1Z" fill="#a4522b" stroke="#6d3016" stroke-width=".8"/><path d="M40 47.800l1.500 2M44 45.600l1.500 2M48 43.400l1.500 2" stroke="#5b2611" stroke-width="1.200" stroke-linecap="round"/></g>`,
 voodoo:`<g class="pup"><path d="M41 60q-1-6 2-8-3-2-3-5 0-5 6-5t6 5q0 3-3 5 3 2 2 8Z" fill="#c9a06a" stroke="#6d4e28" stroke-width=".9"/><path d="M41.500 53l-4.500-1.500M50.500 53l4.500-1.500" stroke="#c9a06a" stroke-width="3" stroke-linecap="round"/><path d="M42.800 45.500l2.200 2.200M45 45.500l-2.200 2.200M47 45.500l2.200 2.200M49.200 45.500L47 47.700" stroke="#3b2510" stroke-width=".9"/><path d="M44 49.800h4" stroke="#3b2510" stroke-width=".9"/><text x="42.300" y="59" font-size="5.500" font-weight="900" font-family="system-ui,sans-serif" fill="#8c1532">DU</text></g><g class="nad"><path d="M50 55.500h11" stroke="#dfe5f5" stroke-width="1.100"/><circle cx="61.500" cy="55.500" r="2" fill="#ff4a5f"/></g>`,
 hantel:`<g class="han"><path d="M4 54h56" stroke="#cfd5e6" stroke-width="2.200" stroke-linecap="round"/><g fill="#2a2440" stroke="rgba(255,255,255,.45)" stroke-width=".8"><rect x="5" y="44" width="4.500" height="20" rx="1.800"/><rect x="10.500" y="47" width="3.500" height="14" rx="1.500"/><rect x="54.500" y="44" width="4.500" height="20" rx="1.800"/><rect x="50" y="47" width="3.500" height="14" rx="1.500"/></g></g>`});
Object.assign(TREIBT,{
 klo:{st:'hat eine schwere Ausfahrt',p:[.55,0,2.6,0],t:['Nicht jetzt. Schwere Ausfahrt auf Gleis 1.','Der Zug drückt. Alles Weitere in fünf Minuten.','Das Chili war ein Fehler. So wie deine Berufswahl.','Kein Papier mehr. Reich mal deine letzte LEK rüber, die taugt eh zu nichts anderem.','Hier hab ich meine besten Ideen. Und meine schlimmsten Geräusche.','Ich führ gerade eine Räumungsprüfung durch. Bei mir.']},
 slot:{st:'verzockt dein Gehalt',p:[.34,0,3,0],t:['Ich verzock gerade dein Azubigehalt. Keine Sorge, reicht eh nur für drei Umdrehungen.','Einmal noch. Ich spür’s. Hab ich die letzten 47 Mal auch gespürt.','Die Chance hier ist besser als deine in der Prüfung.','Ich setz immer auf Rot. Berufskrankheit.','Am Ende gewinnt immer das Haus. Also zieh mal besser nicht bei deinen Eltern aus.']},
 doku:{st:'schaut eine Doku',p:[.14,0,3,2],t:['Das ist eine Doku. Über Kupplungen. Tür zu.','Ich bild mich fort. „Zwei Loks, ein Gleis“, Teil drei.','Rangieren für Erwachsene. Nichts für deine schwachen Nerven.','Nein, der Ton gehört so. Das ist die Bremse.','Andere haben einen Inkognito-Modus. Ich hab Nachtdienst.','Ich such nur ein Rezept. Seit zwei Stunden. Mit Kopfhörern.']},
 stange:{st:'verdient sich was dazu',p:[.42,0,1,-6],t:['Der Nachtdienst zahlt scheiße. Also tanz ich. Schau nicht so.','Das ist kein Strip. Das ist eine Signalbesichtigung.','Fünf Euro. Für zehn zeig ich dir mein Zusatzsignal.','Ich häng am Mast. Im Gegensatz zu dir aber mit Stil.','Gucken ja, anfassen nein. Gilt übrigens auch fürs Stellpult.']},
 grill:{st:'grillt auf der Weichenheizung',p:[.4,1,2.4,-3],t:['Weichenheizung auf Stufe drei. Die Nackensteaks sind gleich durch.','Brandmeldung? Nein. Mittagessen.','Drei Weichen warm, zwölf Bratwürste fertig. Das nenn ich Betriebsführung.','Willst du auch eine? Dann lern was. Faule kriegen die Kohle.','Alles hat ein Ende, nur die Wurst hat zwei. Und dein Nachtdienst keins.']},
 voodoo:{st:'bastelt an dir',p:[.38,2.6,2,6],t:['Spürst du das? Linkes Knie. Das war ich.','Das hier bist du. Eine Nadel für jeden Fehler bei den Zugmeldungen. Ich brauch übrigens neue Nadeln.','Vom Prüfer hab ich auch eine. Kostet extra.','Halt mal still. Also du. Die Puppe ist da klüger.','Rückenweh? Kopfweh? Schlechte Noten? Gern geschehen.']},
 hantel:{st:'pumpt',p:[.3,0,-1,0],t:['Tausend Wiederholungen. Du schaffst nicht mal eine Zugmeldung.','Ich pump. Irgendwer muss hier ja was aufbauen.','Ich hab keine Arme. Frag nicht. Beweg lieber deine.','Ich drück hier mehr als du auf dem Klo.','Gleich kommt Kreuzheben. Ich heb dein Niveau an, das liegt ja schon am Boden.']}});
/* Mitmachen: Tipp aufs Bild → im Bild passiert sofort etwas und er meckert (tipp); die Knöpfe darunter haben eigene Antworten (c) */
const TUT={
 zock:{tipp:['Ey! Finger vom Controller!','Super. Jetzt bin ich wegen dir tot.','Weg da, die Bullen!'],c:{'Lucia anrufen':['Wag es. Ich leg dir eine Vollsperrung ins Leben.','Zu spät. Sie hat gerade geschrieben: „Wer ist Mandy?“ Danke, du Arsch.','Mach doch. Ich sag ihr, du bist Mandy.'],'Lass mich mal':['Dir geb ich nicht mal eine Weiche, und da gibt’s nur zwei Richtungen.','Nein. Du fährst gegen die erste Palme und fragst dann, ob das drankommt.']}},
 kippe:{tipp:['Nicht schubsen. Glut!','Das war mein Filter, du Lauch.','Asche auf dein Haupt.'],c:{'Rauchen ist ungesund':['Nachtdienst auch. Deine Fragen übrigens auch.','Meine Lunge ist aus Blech. Chill mal.'],'Gib mir einen Kaffee':['Der ist von gestern. Trink, dann siehst du heute noch Signale, die’s gar nicht gibt.','Nö. Koffein macht wach, und wach nervst du noch mehr.']}},
 kiff:{tipp:['Uiii. Mach das nochmal.','Hat mich gerade das Signal angefasst?','Du hast voll weiche Finger. So pixelig.'],c:{'Was rauchst du da?':['Oregano. Frag nicht weiter.','Signalkraut. Zeigt immer Grün.'],'Alles klar bei dir?':['Alles. Du hast nur vier Köpfe. Steht dir.','Die Frage hab ich vor drei Stunden schon beantwortet. Oder morgen.']}},
 panzer:{tipp:['TÜR ZU!','Nicht anfassen. Das mach ich schon selbst.','Anklopfen! Sag mal!'],c:{'Klopf klopf':['BESETZT! Gleis ist belegt, bis ich was anderes melde!','Moment! Bin gleich … so. Was?','Keine Einfahrt, verdammt! Noch zwei Minuten!'],'Hände waschen!':['Ja, ja. Nach dem nächsten Zug.','Mit Seife, oder reicht’s am Vorhang? Spaß. Fass den Vorhang trotzdem nicht an.']}},
 penn:{tipp:['Hä? Wer? Fahrt frei!','Fünf Minuten noch …','Ich war wach!'],c:{'AUFWACHEN!':['Zug 4711 ist … äh … was? Wer hat dich reingelassen?','Schrei nicht so. Ich hab geträumt, du hättest bestanden. Grauenhaft.'],'Decke geben':['Oh. Das ist … nett. Vergiss, dass ich das gesagt hab.','Danke. Licht aus, Klappe zu.']}},
 spiegel:{tipp:['Keine Fingerabdrücke auf meinem Gesicht!','Schau hin. So geht schön.','Schieb ab, du stehst im Bild.'],c:{'Du bist hässlich':['Der Spiegel sieht das anders. Und der hat mehr Abschlüsse als du.','Sagt jemand mit der Frisur.'],'Zeig mal den Spiegel':['Lieber nicht. Das Glas war teuer.','Hier. Siehst du’s? Ja, ich hab mich auch erschrocken.']}},
 bier:{tipp:['Nicht schubsen, das ist Grundversorgung!','Uuurgh. Das war deine Schuld.','Wenn du’s verschüttest, leckst du’s auf.'],c:{'Prost!':['Prost. Auf die Prüfung, die du versaust.','Prost! Auf alle nüchternen Kollegen. Also auf keinen.'],'Bist du besoffen?':['Ich bin nicht besoffen. Ich stehe nur in beiden Gleisen gleichzeitig.','Nein. Aber sag mal deinen zwei Zwillingen da, sie sollen still sein.']}},
 pop:{tipp:['Finger aus der Tüte!','Jetzt liegt die Hälfte unten. Iss du das.','Setz dich, du verdeckst die Sicht auf dich.'],c:{'Gib mir was ab':['Nein. Kauf dir selbst welches.','Hier, eins. Das vom Boden.'],'Guck nicht so!':['Ich hab für den Platz bezahlt.','Weitermachen. Gleich kommt die Stelle, wo du heulst.']}},
 handy:{tipp:['Nicht wischen! Das war die Liebe meines Lebens!','Super, jetzt hab ich meine Ex geliked.','Privatsphäre! Schon mal gehört?'],c:{'Zeig mal her!':['„Zugchefin, 34, sucht jemanden, der pünktlich ist.“ Also keinen von uns.','„Tf, 41, mag’s lang.“ Auf dem Foto: eine Draisine. Links.'],'Und, wie läuft’s?':['Vier Matches. Drei Bots, und eine war meine Ex.','Sie schreibt „Wir müssen reden“. Wir haben uns noch nie getroffen.']}},
 klo:{tipp:['RAUS HIER!','Nicht schubsen, der ist gerade unterwegs!','Du hast jetzt echt die Klotür aufgemacht?'],c:{'Papier geben':['Einlagig? Willst du mich verarschen? Im wahrsten Sinne?','Endlich mal was Nützliches von dir. Leg’s hin und geh. Schnell.','Das ist die 408. Passt. Die hat genug Seiten.'],'Spülen!':['Geht nicht. Fahrweg noch besetzt.','Wart. Da kommt noch ein Nachzügler.']}},
 slot:{tipp:['Du hast gezogen. Also zahlst du.','Nicht am Hebel reißen! Das ist doch kein Hebelstellwerk!','Komm schon, Papa braucht neue Schwellen!'],c:{'Dreh nochmal!':['Läuft. Das war übrigens dein Urlaubsgeld.','Sag ich doch. Nur noch einmal. Wie gestern. Und vorgestern.'],'Alles auf Rot!':['Das ist ein Automat, kein Roulette. Aber die Einstellung gefällt mir.','Rot heißt Halt. Sogar das hast du jetzt versaut.']}},
 doku:{tipp:['Ich hab NICHTS geguckt!','Das war Werbung! Die ging von allein auf!','Schon mal was von Anklopfen gehört?!'],c:{'Was guckst du da?':['Eine Doku. Da erklärt eine Dame sehr ausführlich ihre Kupplung.','Nichts. Bahnromantik. Wirklich viel Romantik.'],'Klopf klopf':['MOMENT! Ich … aktualisiere … das Betriebssystem!','Bin beschäftigt! Dienstlich! Mit einer Hand!']}},
 stange:{tipp:['Anfassen kostet einen Zwanziger!','Huch. Ganz schön kalte Finger.','Nicht am Mast wackeln, ich hab Höhenangst!'],c:{'Fünfer zustecken':['Oh, danke. Dafür gibt’s einmal Arschwackeln. Ich hab keinen Arsch. Egal.','Fünf Euro? Dafür lass ich nicht mal die Sonnenbrille fallen.'],'Ausziehen!':['Ich bin ein Roboter. Ich bin schon nackt, du Genie.','Na gut. Brille ab. Brille wieder auf. Das war’s, die Show ist vorbei.']}},
 grill:{tipp:['WUSCH! Meine Augenbrauen! Ach nee, hatte ich nie.','Nicht pusten! Bist du irre?!','Finger weg, das ist heiß. Im Gegensatz zu dir.'],c:{'Gib mir eine Wurst':['Nimm. Außen Kohle, innen noch tiefgefroren. Wie meine Seele.','Klar. Aber die lange, dicke gehört mir. Immer.'],'Bier drüber kippen':['Bist du irre? Das schöne Bier!','Zu spät. Jetzt schmeckt die Wurst nach Feierabend. Genial.']}},
 voodoo:{tipp:['Autsch, oder? Das war dein Kreuz.','Ups. Da war was Wichtiges. Wolltest du mal Kinder?','Oh, gut getroffen. Kribbelt’s?'],c:{'Aua!':['Wirkt. Und jetzt die rechte Seite.','Jammer nicht. Setz dich hin und lern, dann hör ich auf. Vielleicht.'],'Nimm den Prüfer':['Schon dabei. Er hat morgen Durchfall. Gern geschehen.','Bei dem bricht die Nadel ab. Der hat schon zu viel gesehen.']}},
 hantel:{tipp:['AAAH! Doch nicht auf die Stange drücken!','Super, jetzt hab ich’s im Rücken. Ich hab nicht mal einen.','Hilf mir lieber hoch, statt zu tippen!'],c:{'Noch eine!':['Sagst du. Vom Sofa aus.','Eine geht immer. Hast du beim Bier auch gesagt.'],'Mehr Gewicht!':['Leg deine Ausreden drauf, dann krieg ich’s nicht mehr hoch.','Dann heb ich mir einen Bruch. Und du fährst mich ins Krankenhaus. Mit Schienenersatzverkehr.']}}};
const TUTI=new Map();for(const k in TUT)for(const c in TUT[k].c){const l=TUTI.get(c)||{};l[k]=TUT[k].c[c];TUTI.set(c,l);}
const sz=document.createElement('style');sz.textContent=`
.req .zei{animation:rze 1.9s ease-in-out infinite}@keyframes rze{50%{transform:translateY(1px) rotate(.8deg)}}
.req .dre{animation:rdr .22s linear infinite}@keyframes rdr{0%{transform:translateY(-3px);opacity:.5}100%{transform:translateY(3px);opacity:.5}}
.req .lid{transform-origin:50% 100%;animation:rli 5s ease-in-out infinite}@keyframes rli{0%,62%,96%{transform:none}66%,88%{transform:scaleY(.08)}}
.req .sa{animation:rsa 1.2s steps(2) infinite}.req .sb{animation:rsa 1.2s .6s steps(2) infinite}@keyframes rsa{50%{opacity:.2}}
.req .gab{animation:rsp 2.2s ease-in-out infinite}.req .nad{animation:rna 1.7s cubic-bezier(.6,0,.3,1) infinite}@keyframes rna{0%,45%,100%{transform:none}58%{transform:translateX(-6px)}}
.req .han{animation:rha 1.9s cubic-bezier(.5,0,.5,1) infinite}@keyframes rha{50%{transform:translateY(-15px)}}
.szene[data-k="slot"] .req,.szene[data-k="stange"] .req{display:none}
.szene{cursor:pointer;-webkit-tap-highlight-color:transparent}.szene.alt{cursor:default}.szene.ruck .fx,.szene.ruck .av{animation:ruk .34s cubic-bezier(.3,.6,.3,1)!important}@keyframes ruk{25%{translate:-4px 1px}55%{translate:3px -1px}80%{translate:-1px 0}}
.szene .blase{position:absolute;left:10px;right:10px;bottom:9px;z-index:3;text-align:center;pointer-events:none}.szene .blase b{display:inline-block;padding:6px 11px;border-radius:13px;background:rgba(255,255,255,.95);color:#2a1030;font-size:13px;font-weight:700;line-height:1.25;animation:bla 2.6s .75s cubic-bezier(.2,.9,.25,1) both}@keyframes bla{0%{opacity:0;transform:translateY(8px) scale(.9)}9%,86%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-3px)}}
.av .req{pointer-events:none}.av .req:empty{display:none}
html.rau .av[data-c^="r-"]:not(.fest) .bri{opacity:0}
.av[data-c="r-penn"] .eyes{opacity:0}.av[data-c="r-panzer"] .mskew,.av[data-c="r-panzer"] .mouth,.av[data-c="r-penn"] .mskew{opacity:0!important}.av[data-c="r-panzer"] .mflat,.av[data-c="r-penn"] .mflat{opacity:1!important}
.req *{transform-box:fill-box;transform-origin:center}
.req .glut{animation:rgl 2.2s ease-in-out infinite}@keyframes rgl{0%,100%{opacity:.55}45%{opacity:1;transform:scale(1.35)}}
.req [class^="rau"]{animation:rra 3.4s cubic-bezier(.2,.5,.5,1) infinite;opacity:0;filter:blur(1px)}.req .rau1{animation-delay:.7s}.req .rau2{animation-delay:1.400s}.req .rau3{animation-delay:2.100s}.req .rau4{animation-delay:2.800s}.req .tasse .rau1{filter:none}@keyframes rra{0%{opacity:0;transform:scale(.3)}18%{opacity:.85}45%{transform:translate(3px,-9px) scale(1.300)}70%{transform:translate(-1px,-17px) scale(2)}100%{opacity:0;transform:translate(4px,-27px) scale(3)}}.av:not(.fest) .bart{opacity:0}
.req .nebel{animation:rne 6s ease-in-out infinite alternate}@keyframes rne{from{transform:translateX(-4px)}to{transform:translateX(5px)}}
.req .pad{animation:rpa .5s steps(2) infinite}@keyframes rpa{50%{transform:translate(.6px,-.7px) rotate(-1.200deg)}}.req .k1{animation:rk .38s steps(2) infinite}.req .k2{animation:rk .55s .1s steps(2) infinite}@keyframes rk{50%{transform:scale(.6);opacity:.5}}.req .led{animation:rle 3s linear infinite}@keyframes rle{33%{stroke:#ff5a9c}66%{stroke:#3ddcc0}}
.req .pz{animation:rpz .42s cubic-bezier(.45,.05,.55,.95) infinite alternate}@keyframes rpz{from{transform:translate(4px,-9px) rotate(-16deg) scale(.86)}to{transform:translate(4px,-2px) rotate(-12deg) scale(.86)}}.req .staub{animation:rra 1.200s ease-out infinite}
.req .z0,.req .z1,.req .z2{animation:rzz 2.8s ease-out infinite;opacity:0}.req .z1{animation-delay:.6s}.req .z2{animation-delay:1.200s}@keyframes rzz{0%{opacity:0;transform:translate(-4px,5px) scale(.7)}35%{opacity:1}100%{opacity:0;transform:translate(3px,-6px)}}
.req .spi{animation:rsp 3.4s ease-in-out infinite}@keyframes rsp{50%{transform:rotate(-7deg)}}.req .fun{animation:rfu 1.700s ease-in-out infinite}@keyframes rfu{0%,100%{transform:scale(0)}50%{transform:scale(1.200) rotate(40deg)}}
.req [class^="bl"]{animation:rbl 1.900s linear infinite}.req .bl1{animation-delay:.6s}.req .bl2{animation-delay:1.200s}@keyframes rbl{0%{transform:none;opacity:0}20%{opacity:1}100%{transform:translateY(-12px);opacity:0}}
.req [class^="pp"]{animation:rpp 1.300s ease-in-out infinite}.req .pp1{animation-delay:.35s}.req .pp2{animation-delay:.7s}@keyframes rpp{40%{transform:translateY(-4px)}}
.req .swi{animation:rsw 1.900s cubic-bezier(.5,0,.3,1) infinite}@keyframes rsw{0%,35%{transform:none;opacity:1}60%{transform:translateX(-11px) rotate(-14deg);opacity:0}61%{transform:scale(.8);opacity:0}80%,100%{transform:none;opacity:1}}
/* großes Bild im Chat */
.szene{display:grid;place-items:center;height:158px;margin:2px 0 10px;border-radius:16px;overflow:hidden;background:radial-gradient(90% 100% at 50% 20%,rgba(255,96,130,.26),transparent 70%),radial-gradient(90% 90% at 85% 100%,rgba(130,84,230,.3),transparent 70%),rgba(18,12,30,.86);animation:szi .6s cubic-bezier(.2,.9,.25,1) both;min-width:min(250px,60vw)}
@keyframes szi{from{opacity:0;transform:scale(.94)}}
.szene svg{width:104px;height:104px;overflow:visible}.szene .av.fest .lamp,.szene .av.fest .glow{fill:#ff4650!important}.szene .av.fest .glow{opacity:.24!important}.szene .av.fest stop:first-child{stop-color:#6d5c96}.szene .av.fest stop:last-child{stop-color:#2b2148}
.szene .av.fest .mouth,.szene .av.fest .brow{opacity:0!important}.szene .av.fest .mskew{opacity:1!important}.szene .av.fest[data-c="r-panzer"] .mskew,.szene .av.fest[data-c="r-penn"] .mskew{opacity:0!important}.szene .av.fest[data-c="r-panzer"] .mflat,.szene .av.fest[data-c="r-penn"] .mflat{opacity:1!important}
.szene{position:relative}.szene .fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.szene svg{position:relative}.szene[data-k="panzer"] svg{top:-22px}
.szene .req *{transform-box:view-box;transform-origin:0 0;animation:none!important}.szene .req [class^="rau"],.szene .req .nebel,.szene .req .staub,.szene .req .fun,.szene .req text{display:none}
.szene .req .swi,.szene .req [class^="bl"],.szene .req .k1,.szene .req .k2{transform-box:fill-box;transform-origin:center}.szene .req .swi{animation:rsw 1.900s cubic-bezier(.5,0,.3,1) infinite!important}.szene .req [class^="bl"]{animation:rbl 1.900s linear infinite!important}.szene .req .bl1{animation-delay:.6s!important}.szene .req .bl2{animation-delay:1.200s!important}.szene .req .k1{animation:rk .38s steps(2) infinite!important}.szene .req .k2{animation:rk .55s .1s steps(2) infinite!important}.szene .req .led{animation:rle 3s linear infinite!important}
.szene.mo .av.fest .mskew,.szene.mo .av.fest .mflat{opacity:0!important}
.szene.alt *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){.req *,.szene *{animation:none!important}}
`;document.head.append(sz);
const anlegen=(svg,k)=>{let g=svg.querySelector('.req');if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','req');svg.append(g);}if(g.dataset.k!==k){g.dataset.k=k;g.innerHTML=k?REQ[k]:'';}svg.dataset.c=k?'r-'+k:'';};
/* Zubehör wieder weg, sobald die Regung vorbei ist */
new MutationObserver(l=>l.forEach(m=>{const s=m.target;if(s.matches('.av:not(.fest)')&&!/^r-/.test(s.dataset.c||'')){const g=s.querySelector('.req');if(g&&g.dataset.k){g.dataset.k='';g.innerHTML='';}}})).observe($('#phone'),{subtree:true,attributes:true,attributeFilter:['data-c']});
WESEN.acts.push([11,()=>{const k=zieh('req',Object.keys(TREIBT)),T=TREIBT[k],[up,lx,ly,tilt]=T.p,ms=20000+Math.random()*7000;AVS().forEach(a=>anlegen(a,k));const e=$('#cState');if(e)e.textContent=T.st;
  return{ms,cls:'r-'+k,own:true,f:p0=>{const p=p0*ms/8700;return({up:k==='kiff'?up+.12*Math.sin(p*14):up,ly,lx:k==='zock'?Math.sin(p*46)*2.2:k==='handy'?lx+Math.sin(p*30)*.8:lx,tilt:tilt+(k==='panzer'?Math.sin(p*70)*.9:k==='zock'?Math.sin(p*38)*3:Math.sin(p*9)*1.5)});}};}]);
/* ---------- Bewegte Szenen: Rauch, Dampf, Staub und Handlung ----------
   Eine Leinwand über dem Bild. Rauch besteht aus weichen, unregelmäßigen Wölkchen: Sie werden ausgestoßen, von der Luft gebremst,
   steigen auf, werden verwirbelt, größer und durchsichtig. Läuft nur, solange die Szene die neueste und zu sehen ist. */
const WOLKE={};
function wolke(rgb){if(WOLKE[rgb])return WOLKE[rgb];return WOLKE[rgb]=[0,1,2,3].map(()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');for(let i=0;i<30;i++){const a=Math.random()*6.283,d=Math.pow(Math.random(),.7)*25,r=9+Math.random()*13,X=48+Math.cos(a)*d,Y=48+Math.sin(a)*d,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${rgb},.2)`);g.addColorStop(.5,`rgba(${rgb},.09)`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r);}return c;});}
const glatt=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v);},huegel=(a,b,c,d,v)=>glatt(a,b,v)*(1-glatt(c,d,v)),zw=(a,b)=>a+Math.random()*(b-a);
function fx(k,box){const svg=box.querySelector('svg'),L=document.createElement('canvas');L.className='fx';box.append(L);const W=box.clientWidth||250,H=box.clientHeight||158,D=Math.min(2,devicePixelRatio||1),x=L.getContext('2d');L.width=W*D;L.height=H*D;
  const s=104/64,ox=(W-104)/2,oy=(H-104)/2-(k==='panzer'?22:0),M=(a,b)=>[ox+a*s,oy+b*s],Q=q=>svg.querySelector(q),P=[],T=TREIBT[k],[UP,LX,LY,TI]=T.p,req=svg.querySelector('.req');
  const eyes=Q('.eyes'),head=Q('.head'),body=Q('.body'),lids=[...svg.querySelectorAll('.eye')].map(e=>[e.dataset.e==='l'?24:40,e.querySelector('.ulid')]);
  const mund=document.createElementNS('http://www.w3.org/2000/svg','ellipse');mund.setAttribute('cx',32.5);mund.setAttribute('cy',39.6);mund.setAttribute('fill','#120a1c');mund.setAttribute('stroke','rgba(255,255,255,.75)');mund.setAttribute('stroke-width','.9');mund.setAttribute('rx',0);mund.setAttribute('ry',0);head.append(mund);
  /* Haltung: Lid, Blick, Neigung, Höhe, offener Mund */
  const pose=(up,lx,ly,ti,dy=0,o=0)=>{for(const[cx,l]of lids){const y=(20.5+Math.min(1,Math.max(0,up))*13).toFixed(2);l.setAttribute('d',`M${cx-8} 13H${cx+8}V${y}H${cx-8}Z`);}eyes.setAttribute('transform',`translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);head.setAttribute('transform',`rotate(${ti.toFixed(2)} 32 50)`);body.setAttribute('transform',`translate(0 ${dy.toFixed(2)})`);mund.setAttribute('rx',(o*2.5).toFixed(2));mund.setAttribute('ry',(o*2.9).toFixed(2));box.classList.toggle('mo',o>.15);};
  const setz=(e,t)=>e&&e.setAttribute('transform',t);
  const puff=(X,Y,vx,vy,o)=>P.push({x:X,y:Y,vx,vy,a:0,l:2.6,r0:3,r1:24,o:.5,rot:zw(0,6.3),vr:zw(-.5,.5),c:wolke(o&&o.f||'226,230,240')[Math.random()*4|0],sd:zw(0,9),auf:15,br:2.1,wi:26,...o});
  /* dünner Faden (Glut, Tasse): steigt erst glatt, dann verwirbelt er */
  const faden=(X,Y,t,o)=>P.push({art:'faden',x0:X,y0:Y,t0:t,a:0,l:2.7,o:.34,r0:1.5,r1:9,v:25,am:5.5,c:wolke(o&&o.f||'222,227,240')[Math.random()*4|0],rot:zw(0,6.3),vr:0,...o});
  const text=(w,X,Y,f,o)=>P.push({art:'text',w,x:X,y:Y,vx:zw(-7,7),vy:-26,a:0,l:1.7,f,g:11,...o});
  const rest={};const takt=(n,rate,dt,fn)=>{rest[n]=(rest[n]||0)+rate*dt;while(rest[n]>=1){rest[n]--;fn();}},einmal=(n,an,fn)=>{if(an&&!rest['e'+n])fn();rest['e'+n]=an;};
  const glut=svg.querySelector('.glut'),pz=svg.querySelector('.pz'),pad=svg.querySelector('.pad');let licht='120,110,255',lichtT=0,stoss=0,kern=null;
  const halm=(p)=>{const h=svg.querySelector('.halm');setz(h,`translate(${p*7} ${p*11}) rotate(${p*16} 40 44)`);return[51+p*6.5,44+p*13.5];};
  /* Spielwelt hinter dem Kopf: Sonnenuntergang, Palmen, Verfolgungsjagd (eigene Zeichnung) */
  let L2=null,y2=null,himmel=null,palme=null,weg=0;
  const auto=(X,Y,f,dach,blau,t)=>{y2.save();y2.translate(X,Y+Math.sin(t*19+X)*.5);y2.fillStyle='rgba(0,0,0,.35)';y2.beginPath();y2.ellipse(17,12.500,19,2.400,0,0,7);y2.fill();y2.fillStyle=f;y2.beginPath();y2.moveTo(0,10);y2.quadraticCurveTo(-1,4.500,4,4);y2.lineTo(9,3.600);y2.quadraticCurveTo(13,-1.500,18,-1.600);y2.lineTo(21,-1.400);y2.quadraticCurveTo(25,0,27,3.800);y2.quadraticCurveTo(35,4.500,35.500,8);y2.lineTo(35,10.500);y2.lineTo(1,10.500);y2.closePath();y2.fill();
    y2.fillStyle=dach;y2.beginPath();y2.moveTo(11.500,3.600);y2.quadraticCurveTo(14.500,0,18,0);y2.lineTo(20.500,0);y2.quadraticCurveTo(23.500,1,25,3.700);y2.closePath();y2.fill();y2.fillStyle='#0d0a16';for(const r of[7.500,28]){y2.beginPath();y2.arc(r,10.500,3.300,0,7);y2.fill();}y2.fillStyle='#b9c0d6';for(const r of[7.500,28]){y2.beginPath();y2.arc(r,10.500,1.300,0,7);y2.fill();}
    if(blau){const a=Math.sin(t*15)>0;for(const[q,c,an]of[[15.500,'255,50,80',a],[20,'70,130,255',!a]]){y2.fillStyle=`rgb(${c})`;y2.fillRect(q,-3.800,3.800,2.200);if(an){const g=y2.createRadialGradient(q+2,-3,0,q+2,-3,24);g.addColorStop(0,`rgba(${c},.75)`);g.addColorStop(1,`rgba(${c},0)`);y2.fillStyle=g;y2.fillRect(q-24,-28,52,50);}}}
    else{const g=y2.createLinearGradient(35,0,62,0);g.addColorStop(0,'rgba(255,240,190,.6)');g.addColorStop(1,'rgba(255,240,190,0)');y2.fillStyle=g;y2.beginPath();y2.moveTo(35,6);y2.lineTo(62,2);y2.lineTo(62,13);y2.lineTo(35,9);y2.closePath();y2.fill();}y2.restore();};
  function strasse(t,dt,p,st,rage){if(!L2){L2=document.createElement('canvas');L2.className='fx hg';L2.width=W*D;L2.height=H*D;box.prepend(L2);y2=L2.getContext('2d');himmel=y2.createLinearGradient(0,0,0,H*.74);[[0,'#2b1a5e'],[.38,'#8b2f8f'],[.68,'#f0567f'],[1,'#ffb25e']].forEach(([a,f])=>himmel.addColorStop(a,f));
      palme=(g)=>{y2.strokeStyle='#1b0f33';y2.lineCap='round';y2.lineWidth=g*.055;y2.beginPath();y2.moveTo(0,0);y2.quadraticCurveTo(g*.09,-g*.5,-g*.02,-g);y2.stroke();y2.fillStyle='#1b0f33';for(const[a,l]of[[-2.900,.46],[-2.450,.44],[-1.900,.34],[-1.250,.34],[-.7,.44],[-.2,.46],[.25,.36],[2.850,.36]]){const X=Math.cos(a)*g*l,Y=Math.sin(a)*g*l;y2.beginPath();y2.moveTo(-g*.02,-g);y2.quadraticCurveTo(-g*.02+X*.55,-g+Y*.9-g*.1,-g*.02+X,-g+Y+g*.1);y2.quadraticCurveTo(-g*.02+X*.5,-g+Y*.55+g*.02,-g*.02,-g);y2.fill();}};}
    const v=1-rage;weg+=dt*v;y2.setTransform(D,0,0,D,0,0);const h=H*.74;y2.fillStyle=himmel;y2.fillRect(0,0,W,h);
    const sx=W*.5,sy=h*.7,sr=H*.36,so=y2.createLinearGradient(0,sy-sr,0,sy+sr);so.addColorStop(0,'#ffe28a');so.addColorStop(1,'#ff5f8f');y2.fillStyle=so;y2.beginPath();y2.arc(sx,sy,sr,0,7);y2.fill();y2.fillStyle=himmel;for(let i=0;i<5;i++)y2.fillRect(sx-sr,sy+i*7-4,2*sr,1+i*.55);
    y2.fillStyle='#4b1f63';for(let i=0;i<16;i++){const b=26,X=((i*b-weg*7)%(16*b)+16*b)%(16*b)-b,q=(i*37%29)+14;y2.fillRect(X,h-q,b-5,q);}y2.fillStyle='rgba(255,214,140,.75)';for(let i=0;i<16;i++){const b=26,X=((i*b-weg*7)%(16*b)+16*b)%(16*b)-b,q=(i*37%29)+14;for(let j=0;j<3;j++)if((i*7+j*5)%3)y2.fillRect(X+4+j*6,h-q+5+(i+j)%2*6,2,2.600);}
    for(let i=0;i<5;i++){const b=86,X=((i*b-weg*34)%(5*b)+5*b)%(5*b)-40;y2.save();y2.translate(X,h+2);palme(44+(i*13%20));y2.restore();}
    const s2=y2.createLinearGradient(0,h,0,H);s2.addColorStop(0,'#3a2352');s2.addColorStop(1,'#1a1030');y2.fillStyle=s2;y2.fillRect(0,h,W,H-h);y2.fillStyle='rgba(255,190,220,.5)';y2.fillRect(0,h,W,1.200);y2.fillStyle='rgba(255,226,150,.85)';for(let i=-1;i<W/34+1;i++)y2.fillRect(i*34-(weg*190)%34,h+(H-h)*.56,17,2);
    auto(W*.74+Math.sin(weg*1.300)*W*.05,H-21+Math.sin(weg*2.100)*2,'#ff3d7f','#2a1140',false,t);if(st>1)auto(W*.02-44*(1-glatt(2.700,3.900,p))+Math.sin(weg*1.700)*5+(st>3?9:0),H-18,'#f2f4fb','#20304e',true,t);
    if(rage>.02){y2.fillStyle=`rgba(40,6,20,${.62*rage})`;y2.fillRect(0,0,W,H);}
    /* Fahndungssterne und Geld */
    for(let i=0;i<5;i++){const an=i<st,X=W-13-i*14,Y=15,r=an?5.800+(i===st-1?1.500*Math.exp(-((p/1.350)%1)*6):0):5;y2.fillStyle=an?(st>4&&Math.sin(t*9)<-.3?'rgba(255,255,255,.35)':'#ffd45e'):'rgba(255,255,255,.28)';y2.beginPath();for(let j=0;j<10;j++){const R=j%2?r*.44:r,a=-1.571+j*.6283;y2[j?'lineTo':'moveTo'](X+Math.cos(a)*R,Y+Math.sin(a)*R);}y2.fill();}
    y2.font='800 12.500px system-ui,sans-serif';y2.textAlign='left';y2.fillStyle='#8df0bf';y2.fillText('$ '+(rage>.5?'0':Math.floor(1200+p*843).toLocaleString('de-DE')),11,19);}
  /* Bühne hinter dem Kopf (eigene Leinwand) und Zeichnungen davor (MAL) */
  let HX=null;const hin=()=>{if(!HX){const c=document.createElement('canvas');c.className='fx hg';c.width=W*D;c.height=H*D;box.prepend(c);HX=c.getContext('2d');}HX.setTransform(D,0,0,D,0,0);HX.clearRect(0,0,W,H);return HX;};
  const eck=(g,X,Y,w,h,r)=>{g.beginPath();g.moveTo(X+r,Y);g.arcTo(X+w,Y,X+w,Y+h,r);g.arcTo(X+w,Y+h,X,Y+h,r);g.arcTo(X,Y+h,X,Y,r);g.arcTo(X,Y,X+w,Y,r);g.closePath();},el=(g,X,Y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(X,Y,a,b,0,0,7);g.fill();};
  const tropf=(n,X,Y,f,v=60,gr=260,r=2)=>{for(let i=0;i<n;i++)P.push({art:'korn',x:X+zw(-10,10),y:Y,vx:zw(-v,v),vy:zw(-v*2,-v*.6),a:0,l:zw(.5,.9),r:zw(r*.5,r*1.2),f,gr});},schein=n=>{for(let i=0;i<n;i++)P.push({art:'schein',x:zw(10,W-10),y:zw(-30,-8),vx:zw(-12,12),vy:zw(34,62),a:0,l:zw(2.2,3.2),s:zw(0,6),w:pick(['5','10','20'])});};
  const mast=g=>{const X=W/2;g.lineCap='round';g.strokeStyle='#7d879f';g.lineWidth=6;g.beginPath();g.moveTo(X,12);g.lineTo(X,H-13);g.stroke();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.6;g.beginPath();g.moveTo(X-1.4,36);g.lineTo(X-1.4,H-15);g.stroke();g.fillStyle='#120b1e';eck(g,X-10,4,20,32,6);g.fill();const r=rest.rot;for(const[y,c,an]of[[12.5,'255,74,95',r],[27,'61,220,151',!r]]){if(an){const q=g.createRadialGradient(X,y,0,X,y,24);q.addColorStop(0,`rgba(${c},.6)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(X-24,y-24,48,48);}el(g,X,y,5,5,an?`rgb(${c})`:'#3a3350');}};
  const ZIEL=['7','LEK','€','HP0','BAR'],MAL={
   slot(t){const p=t%5.6,n=Math.floor(t/5.6),win=n%4===3,w=128,h=56,X=W/2-w/2,Y=H-h-5,g=x;g.fillStyle='#8d0d33';eck(g,X-4,Y+6,w+8,h,12);g.fill();const gr=g.createLinearGradient(0,Y,0,Y+h);gr.addColorStop(0,'#e2325e');gr.addColorStop(1,'#a50f3c');g.fillStyle=gr;eck(g,X,Y,w,h,11);g.fill();g.strokeStyle='#ffd45e';g.lineWidth=2;g.stroke();
     for(let i=0;i<11;i++)el(g,X+9+i*11,Y+6.5,2,2,(i+Math.floor(t*(p>3.2&&win?14:5)))%2?'#fff3c0':'#a8662a');
     for(let i=0;i<3;i++){const a=X+9+i*37.5,b=Y+13,st=[1.7,2.4,3.1][i],ziel=win||i<2?0:1+(n*3+1)%4,f=p<st?Math.pow((st-p)*3.2,1.35):0,k=Math.floor(f),r=f-k;g.save();g.fillStyle='#fffaf0';eck(g,a,b,35,36,5);g.fill();g.clip();g.textAlign='center';g.textBaseline='middle';
       for(let j=-1;j<2;j++){const s=ZIEL[((ziel+k+j)%5+5)%5];g.font=`900 ${s.length>2?14:27}px system-ui,sans-serif`;g.fillStyle=s==='7'?'#d4163c':s==='€'?'#12965c':s==='LEK'?'#5a2fb0':'#2a2440';g.fillText(s,a+17.5,b+19+(j-r)*-34);}
       const sh=g.createLinearGradient(0,b,0,b+36);sh.addColorStop(0,'rgba(30,8,20,.45)');sh.addColorStop(.3,'rgba(30,8,20,0)');sh.addColorStop(.7,'rgba(30,8,20,0)');sh.addColorStop(1,'rgba(30,8,20,.45)');g.fillStyle=sh;g.fillRect(a,b,35,36);g.restore();}g.textBaseline='alphabetic';
     const z=huegel(0,.18,.3,.75,p),hy=Y+2+z*42;g.strokeStyle='#cfd3e6';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(X+w+3,Y+28);g.lineTo(X+w+13,hy);g.stroke();el(g,X+w+13,hy-2,6.5,6.5,'#ff4a5f');el(g,X+w+11,hy-4,2,2,'rgba(255,255,255,.8)');},
   grill(t){const p=t%8,X=W/2,Y=H-30,g=x;g.strokeStyle='#59607a';g.lineWidth=3.5;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(X+s*34,Y+14);g.lineTo(X+s*46,H+4);g.stroke();}
     const gr=g.createLinearGradient(0,Y,0,H);gr.addColorStop(0,'#3a3550');gr.addColorStop(1,'#14101f');g.fillStyle=gr;g.beginPath();g.moveTo(X-58,Y);g.bezierCurveTo(X-54,Y+32,X+54,Y+32,X+58,Y);g.closePath();g.fill();g.fillStyle=`rgba(255,106,42,${.55+.3*Math.sin(t*7)*Math.sin(t*3.1)})`;g.fillRect(X-53,Y,106,3.5);
     g.strokeStyle='#c4cbdd';g.lineWidth=2;g.beginPath();g.moveTo(X-60,Y-1);g.lineTo(X+60,Y-1);g.stroke();const b=glatt(1,7,p);for(let i=0;i<4;i++){g.save();g.translate(X-42+i*28,Y-6-Math.abs(Math.sin(t*6+i*2))*1.4);g.rotate(-.14+i*.07);g.fillStyle=`rgb(${(196-b*110)|0},${(98-b*62)|0},${(56-b*34)|0})`;eck(g,-12,-4.5,24,9,4.4);g.fill();g.strokeStyle='rgba(50,18,8,.7)';g.lineWidth=1.4;for(const q of[-6,0,6]){g.beginPath();g.moveTo(q-1.5,-3);g.lineTo(q+1.5,3);g.stroke();}g.restore();}},
   doku(t){const a=1-(rest.zu||0);if(a<.02)return;const[X,Y]=M(32,44),g=x.createRadialGradient(X,Y,3,X,Y,62),f=['255,120,170','255,170,120','190,130,255'][((Math.floor((+t||0)*1.7)%3)+3)%3];g.addColorStop(0,`rgba(${f},${.46*a})`);g.addColorStop(1,`rgba(${f},0)`);x.save();x.beginPath();x.rect(0,0,W,M(0,45)[1]);x.clip();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore();},
   stange(){if(rest.vorn)mast(x);}};
  const SPIEL={
   klo(t,dt){const p=t%9,dr=huegel(1,2.2,4.7,4.9,p),pl=p>4.9&&p<5.35,er=huegel(5,5.4,7.8,8.8,p),h=hin(),X=W/2;h.fillStyle='#22324a';h.fillRect(0,0,W,H);h.strokeStyle='rgba(255,255,255,.07)';h.lineWidth=1;for(let i=0;i<W;i+=20){h.beginPath();h.moveTo(i,0);h.lineTo(i,H-18);h.stroke();}for(let i=0;i<H-18;i+=20){h.beginPath();h.moveTo(0,i);h.lineTo(W,i);h.stroke();}h.fillStyle='#16202f';h.fillRect(0,H-18,W,18);
     h.fillStyle='#dfe5f0';eck(h,X-32,24,64,62,9);h.fill();h.fillStyle='#eef2f9';h.beginPath();h.moveTo(X-44,H-42);h.bezierCurveTo(X-42,H-14,X-22,H-14,X-20,H-3);h.lineTo(X+20,H-3);h.bezierCurveTo(X+22,H-14,X+42,H-14,X+44,H-42);h.closePath();h.fill();el(h,X,H-42,47,11,'#ffffff');el(h,X,H-42,36,7,'#5b6a85');
     const R=W-34;h.strokeStyle='#9aa6bd';h.lineWidth=3;h.beginPath();h.moveTo(R-14,48);h.lineTo(R+14,48);h.stroke();el(h,R,48,12,12,'#f6f4ee');el(h,R,48,4,4,'#b7a98c');h.fillStyle='#f6f4ee';h.fillRect(R-12,48,10,12+er*46);
     for(let i=0;i<3;i++){const a=t*(2.6+i*.7)+i*2;el(h,X+Math.cos(a)*(52+i*9),40+Math.sin(a*1.7)*(18+i*5),1.7,1.7,'#0d0916');}
     einmal('p',pl,()=>{text(pick(['PLUMPS','PLATSCH','Zug ist raus.']),X-(W>240?82:66),oy+62,'#cfeaff',{g:15,l:1.9});tropf(18,X,H-44,'#b5deff',74,300,2.4);});takt('g',er*9,dt,()=>puff(X+zw(-42,42),H-44,zw(-12,12),zw(-34,-14),{f:'176,206,96',r1:zw(18,34),o:.36,l:2.6}));takt('s',dr*5,dt,()=>P.push({art:'korn',x:X+pick([-1,1])*zw(24,32),y:oy+38,vx:zw(-16,16),vy:zw(-20,4),a:0,l:.8,r:1.7,f:'#a9d8ff',gr:170}));
     setz(svg.querySelector('.zei'),`translate(${(dr*Math.sin(t*41)*.5).toFixed(2)} ${(er*1.2-dr*.8).toFixed(2)})`);pose(UP+dr*.42-(pl?.7:0),LX+Math.sin(t*1.3)*1.6*(1-dr),LY,TI+dr*Math.sin(t*43)*1.5,dr*Math.sin(t*37)*.5-dr*1+er*1.1,pl?.95:er*(p<6.6?.5:.12));},
   slot(t,dt){const p=t%5.6,win=Math.floor(t/5.6)%4===3,dreht=p<3.1,h=hin(),g=h.createRadialGradient(W/2,H*.4,6,W/2,H*.4,W*.62);g.addColorStop(0,win&&!dreht?'rgba(255,212,94,.6)':'rgba(255,80,130,.36)');g.addColorStop(1,'rgba(40,8,40,0)');h.fillStyle=g;h.fillRect(0,0,W,H);h.save();h.translate(W/2,H*.4);h.rotate(t*.18);h.fillStyle=`rgba(255,220,140,${win&&!dreht?.2:.06})`;for(let i=0;i<10;i++){h.rotate(.6283);h.beginPath();h.moveTo(0,0);h.lineTo(W,-17);h.lineTo(W,17);h.fill();}h.restore();
     einmal('e',p>3.25&&p<5.2,()=>{if(win){text('JACKPOT!',W/2,26,'#ffe28a',{g:22,vx:0,vy:-4,l:2.1});for(let i=0;i<34;i++)P.push({art:'korn',x:W/2+zw(-40,40),y:H-52,vx:zw(-120,120),vy:zw(-240,-90),a:0,l:zw(1,1.7),r:zw(2.4,4),f:pick(['#ffd45e','#ffb93a','#fff0b0']),gr:330});}else text(pick(['NIETE','VERZOCKT','KNAPP','WIEDER NIX']),W/2+pick([-1,1])*(W*.31),44,'#ffb0bf',{g:14,vx:0,l:1.9});});
     const z=dreht?glatt(1.6,3,p):0,tr=dreht?0:win?0:huegel(3.2,3.5,4.9,5.4,p),ju=!dreht&&win?huegel(3.2,3.3,5,5.4,p):0;pose(UP+tr*.5-z*.3-ju*.5,LX+(dreht?Math.sin(t*13)*1.4*(1-z):0),LY-tr*.5-ju*2,TI+z*Math.sin(t*34)*1.2+tr*9+ju*Math.sin(t*16)*9,-7+tr*2-ju*Math.abs(Math.sin(t*11))*4,Math.max(z*.45,ju));},
   doku(t,dt){const p=t%10,kl=p>5.2&&p<5.8,zu=huegel(5.75,5.88,8.2,8.8,p),n=1-zu,eil=glatt(2,5.2,p)*n;rest.zu=zu;const s=1-zu*.94;setz(svg.querySelector('.lid'),`translate(0 ${(64*(1-s)).toFixed(2)}) scale(1 ${s.toFixed(3)})`);
     if(p<5.1)takt('t',1.1+eil,dt,()=>text(pick(['quietsch','uff','♥','tuuut','schneller','ratter']),W/2+pick([-1,1])*zw(62,86),oy+zw(40,70),pick(['#ffb3cf','#ffd6a8']),{g:zw(10,13)}));einmal('k',kl,()=>{text('KLOPF KLOPF',W*.2,36,'#ffffff',{g:13,vx:0,vy:-6,l:1.4});stoss=1;});if(zu>.6)takt('n',1.8,dt,()=>text(pick(['♪','♫']),W/2+zw(26,40),oy+24,'#d9d2ff',{g:15,sw:1,l:1.8,vx:8}));if(kl)tropf(1,W/2,oy+30,'#a9d8ff',50,200,1.6);
     stoss*=Math.exp(-dt*5);pose((UP-eil*.2)*n+zu*.42-stoss*.4,LX+Math.sin(t*2.1)*.7*n+zu*(Math.sin(t*1.5)>0?-3:3),LY*n-zu*1.6,TI*n+zu*-6+eil*Math.sin(t*26)*.9,eil*Math.sin(t*21)*.5-stoss*3,Math.max(stoss*.9,eil*.45,zu*.16));},
   stange(t,dt){rest.ph=(rest.ph||0)+dt*(1.7+1.5*huegel(3.5,4.5,6.5,7.5,t%9));const a=rest.ph,c=Math.cos(a),X=Math.sin(a)*40,h=hin();rest.rot=Math.sin(t*4)>0;rest.vorn=c<0;h.fillStyle='#170b22';h.fillRect(0,0,W,H);for(const[q,f,o]of[[-1,'255,70,140',0],[1,'110,90,255',1.7]]){const z=W/2+Math.sin(t*1.1+o)*50,g=h.createLinearGradient(W/2+q*W*.5,0,z,H);g.addColorStop(0,`rgba(${f},.75)`);g.addColorStop(1,`rgba(${f},.06)`);h.fillStyle=g;h.beginPath();h.moveTo(W/2+q*W*.46-5,-4);h.lineTo(W/2+q*W*.46+5,-4);h.lineTo(z+50,H);h.lineTo(z-50,H);h.fill();}el(h,W/2,H-10,W*.4,13,'#3c1a4d');el(h,W/2,H-13,W*.38,11,'#5b2a70');for(let i=0;i<12;i++){const w=i/11*Math.PI;el(h,W/2-Math.cos(w)*W*.38,H-13+Math.sin(w)*11,1.8,1.8,(i+Math.floor(t*6))%2?'#ffe28a':'#8a5a2a');}
     if(!rest.vorn)mast(h);svg.style.transform=`translate(${X.toFixed(1)}px,${(4+Math.sin(a*2)*3).toFixed(1)}px) scale(${(.8+.1*c).toFixed(3)})`;takt('b',1.2,dt,()=>schein(1));takt('r',.45,dt,()=>text(pick(['Uuuh!','Zugabe!','Pfiff!','Mehr Signal!']),pick([.19,.81])*W,zw(40,80),'#ffd0e6',{g:12}));pose(UP+Math.sin(a*2)*.1,Math.sin(a)*-2.4,LY,Math.sin(a)*13+Math.sin(a*2)*5,0,Math.max(0,c)*.25);},
   grill(t,dt){const p=t%8,wu=huegel(4.75,4.86,5.4,5.8,p),nach=huegel(5.4,5.9,7,7.8,p),h=hin(),g=h.createRadialGradient(W/2,H,8,W/2,H,H*(.9+wu*.8));g.addColorStop(0,`rgba(255,130,50,${.5+wu*.5})`);g.addColorStop(1,'rgba(255,90,40,0)');h.fillStyle=g;h.fillRect(0,0,W,H);
     takt('f',22+wu*170,dt,()=>puff(W/2+zw(-50,50),H-34,zw(-9,9),zw(-70,-34)-wu*zw(40,190),{f:pick(['255,170,60','255,120,40','255,214,110']),r0:4+wu*4,r1:(1-wu)*7+wu*zw(12,26),o:.75,l:zw(.28,.5)+wu*.22,auf:40,wi:30}));takt('r',5+nach*26,dt,()=>puff(W/2+zw(-40,40),H-44,zw(-8,14),zw(-34,-16),{f:nach>.3?'74,70,84':'210,212,224',r1:zw(16,32),o:.3+nach*.2,l:2.6}));takt('z',.9,dt,()=>text(pick(['zisch','brutzel','knack']),W/2+pick([-1,1])*zw(66,88),H-zw(48,62),'#ffd9a8',{g:11}));einmal('w',wu>.5,()=>{text('WUSCH!',W/2,24,'#fff0b0',{g:23,vx:0,vy:-3,l:1.2});stoss=1;});
     stoss*=Math.exp(-dt*3);setz(svg.querySelector('.gab'),`translate(0 ${(-1.5+Math.sin(t*2.2)*1.8-wu*3).toFixed(2)}) rotate(${(Math.sin(t*1.7)*7).toFixed(2)} 48 52)`);pose(UP-stoss*.6+nach*.35,LX+Math.sin(t*1.2)*1.4,LY-stoss*2,TI+Math.sin(t*1.5)*3+nach*Math.sin(t*20)*1.6,-6-stoss*3.5,Math.max(stoss,nach*.35*(Math.sin(t*9)>0?1:.2)));},
   voodoo(t,dt){const p=t%2.6,st=huegel(.86,.96,1.1,1.7,p),h=hin(),g=h.createRadialGradient(W*.6,H*.5,6,W*.6,H*.5,W*.6);g.addColorStop(0,`rgba(140,50,200,${.45+st*.3})`);g.addColorStop(1,'rgba(40,8,60,0)');h.fillStyle=g;h.fillRect(0,0,W,H);for(const[X,q]of[[24,38],[48,24],[W-24,34],[W-46,22]]){h.fillStyle='#efe6d6';eck(h,X-6,H-q,12,q+6,3);h.fill();const f=1+Math.sin(t*11+X)*.16,G=h.createRadialGradient(X,H-q-7,0,X,H-q-7,25);G.addColorStop(0,'rgba(255,190,90,.7)');G.addColorStop(1,'rgba(255,190,90,0)');h.fillStyle=G;h.fillRect(X-25,H-q-32,50,50);el(h,X+Math.sin(t*7+X)*.7,H-q-7*f,2.9,7*f,'#ffcf6a');el(h,X,H-q-4,1.4,3.4,'#fff6d8');}
     einmal('s',st>.5,()=>{text(pick(['AUA!','Mein Knie!','Mein Rücken!','Wer war das?!','Nicht DA!']),W*.22,zw(44,72),'#ffc0d0',{g:14,vx:0,l:1.5});for(let i=0;i<7;i++){const q=M(47,55);P.push({art:'stern',x:q[0]+zw(-12,12),y:q[1]+zw(-12,12),a:0,l:zw(.4,.8),r:zw(3,7),f:pick(['#ff9db4','#e8c8ff'])});}});takt('n',5,dt,()=>faden(zw(W*.3,W*.75),H-6,t+zw(0,4),{f:'190,130,240',o:.3,r1:13}));
     setz(svg.querySelector('.nad'),`translate(${(3-st*9).toFixed(2)} ${(Math.sin(t*3)*.6*(1-st)).toFixed(2)})`);setz(svg.querySelector('.pup'),`rotate(${(Math.sin(t*2)*3+st*Math.sin(t*50)*7).toFixed(2)} 46 60)`);pose(UP-st*.2,LX,LY,TI+Math.sin(t*1.3)*2.5-st*4,-st*1.4,st*.6);},
   hantel(t,dt){const p=t%10,kr=glatt(6.8,6.95,p)*(1-glatt(9.1,9.8,p)),mued=glatt(1,6.6,p);if(p<6.6)rest.ph=(rest.ph||0)+dt*(6.4-mued*3.6);else if(p>9.7)rest.ph=0;const v=p<6.8?(1-Math.cos(rest.ph||0))/2:0,zi=v*mued*Math.sin(t*47)*1.1,h=hin();el(h,W/2,H-8,W*.34,9,'rgba(0,0,0,.4)');const g=h.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(80,110,255,.28)');g.addColorStop(1,'rgba(255,90,120,.2)');h.fillStyle=g;h.fillRect(0,0,W,H);
     einmal('o',v>.96&&p<6.6,()=>{rest.n=(rest.n||996)+1;text(rest.n>1000?'1.00'+(rest.n%10):rest.n===1000?'1.000!':''+rest.n,W*.84,40,'#ffe28a',{g:17,vx:0,l:1});});einmal('k',kr>.5,()=>{stoss=1;text(pick(['KNACKS','AUTSCH','KRACH']),W*.18,44,'#ffb0bf',{g:17,vx:0,l:1.6});for(let i=0;i<22;i++)puff(W/2+zw(-60,60),H-26,zw(-60,60),zw(-30,-6),{f:'210,205,220',r1:zw(14,28),o:.4,l:1.2});rest.n=996;});takt('s',mued*(p<6.8?9:0),dt,()=>P.push({art:'korn',x:W/2+pick([-1,1])*zw(22,32),y:oy+34,vx:zw(-34,34),vy:zw(-44,-6),a:0,l:.7,r:1.8,f:'#a9d8ff',gr:240}));
     stoss*=Math.exp(-dt*4);const y=p<6.8?-v*49:p<9.4?-49+44*glatt(6.8,6.95,p)-stoss*2:-5*(1-glatt(9.4,9.9,p));setz(svg.querySelector('.han'),`translate(${zi.toFixed(2)} ${y.toFixed(2)}) rotate(${(zi*1.6+kr*-13).toFixed(2)} 32 54)`);pose(UP+v*.25+kr*.8,LX,LY+v*-1.6+kr*2,TI+zi*1.2+kr*11,v*-1.6*(1-mued*.4)+kr*5,Math.max(v*mued*.75,kr*.4));},
   kippe(t,dt){const p=t%7.6,zug=huegel(.25,.6,1.5,1.9,p),aus=huegel(2.45,2.6,3.9,4.5,p),w=huegel(1.95,2.4,4.9,5.4,p),tr=huegel(5.5,6.1,6.8,7.4,p),sp=halm(w);
     glut.setAttribute('r',1.5+zug*.8);glut.style.fill=zug>.3?'#ffb04a':'#f4532a';glut.style.opacity=.7+zug*.3;
     takt('f',(1-zug*.7)*44,dt,()=>faden(...M(...sp),t));
     takt('a',aus*58,dt,()=>{const a=zw(-.46,-.12),v=zw(62,112);puff(...M(35,39.6),Math.cos(a)*v,Math.sin(a)*v,{r0:2.5,r1:zw(22,36),o:zw(.34,.55),l:zw(2,3.2)});});
     if(p>4.4&&p<5.2)takt('r',7,dt,()=>puff(...M(34,39),zw(6,16),zw(-8,-2),{r1:13,o:.2,l:1.5}));
     setz(svg.querySelector('.tasse'),`translate(${3+tr*20} ${48-tr*9}) rotate(${tr*16} 13 4)`);takt('d',15*(1-tr*.5),dt,()=>faden(...M(9+tr*20+zw(-2,2),48-tr*9),t+zw(0,3),{o:.13,r1:8,l:1.7,v:17,am:4}));
     pose(UP+zug*.22+tr*.2-aus*.06,LX+Math.sin(t*.7)*.5,LY-zug*.8,TI-zug*3+aus*4+Math.sin(t*1.1)*.8,zug*-.8,Math.max(aus*.9,tr*.5));},
   kiff(t,dt){const p=t%9,zug=huegel(.3,.9,2.1,2.5,p),halt=huegel(2.4,2.7,3.4,3.6,p),aus=huegel(3.5,3.8,5.9,6.8,p),w=huegel(2.4,2.9,7.2,7.9,p),sp=halm(w);
     glut.setAttribute('r',1.7+zug*1.1);glut.style.fill=zug>.3?'#ffbf55':'#f4602a';
     takt('f',(1-zug*.6)*40,dt,()=>faden(...M(...sp),t,{f:'205,226,208',o:.4,r1:12}));
     takt('a',aus*70,dt,()=>{const a=zw(-1.15,-.2),v=zw(40,92);puff(...M(34,39.6),Math.cos(a)*v,Math.sin(a)*v,{f:'204,228,207',r0:3,r1:zw(30,54),o:zw(.32,.54),l:zw(3,5),auf:11,wi:34});});
     takt('n',1.7,dt,()=>puff(zw(-20,W),H-zw(0,26),zw(6,16),0,{f:'170,214,178',r0:34,r1:62,o:.24,l:7,auf:2,br:0,wi:6}));
     pose(UP+zug*.15-halt*.35+aus*.14+Math.sin(t*.9)*.05,LX+Math.sin(t*.45)*1.4,LY+Math.sin(t*.6)*.6,TI+Math.sin(t*.55)*4,Math.sin(t*1.1)*.7-halt*1.2,aus);},
   /* Handpanzer: in der Faust auf und ab, erst gemächlich, dann immer schneller, Schuss, Feierabend */
   panzer(t,dt){const p=t%11,schuss=p>7.6&&p<8.2,ruhig=glatt(7.6,7.9,p)*(1-glatt(10.5,11,p)),fr=p<7.6?1.15+2.5*glatt(1.5,7.2,p):0;rest.ph=(rest.ph||0)+dt*fr*6.283;const amp=p<7.6?glatt(0,.5,p)*(8.2-1.6*glatt(3,7,p)):0,h=-Math.cos(rest.ph)*amp*(p<7.6?1:0),Y=11.5+h*.82-ruhig*-3;rest.y=(rest.y??Y)+(Y-(rest.y??Y))*Math.min(1,dt*26);const y=rest.y,v=h;
     einmal('s',schuss,()=>{stoss=1;const m=M(53.8,48.3+y);P.push({art:'blitz',x:m[0],y:m[1],a:0,l:.17});for(let i=0;i<38;i++){const a=-.245+zw(-.36,.36),g=zw(50,200);puff(...m,Math.cos(a)*g,Math.sin(a)*g,{f:'236,231,222',r0:3,r1:zw(16,32),o:zw(.4,.7),l:zw(1.2,2.8),br:4});}});
     einmal('e',p>8.7&&p<10.4,()=>text(pick(['Zug ist durch.','Feierabend.','Und weiter im Dienst.','Hat ja keiner gesehen.']),W/2+92,oy+34,'#ffd9b0',{g:14,vx:0,vy:-9,l:1.9}));
     stoss*=Math.exp(-dt*5);setz(pz,`translate(${(5-stoss*3).toFixed(2)} ${y.toFixed(2)}) rotate(${(-14-v*.45-stoss*9+ruhig*7).toFixed(2)} 28 60)`);
     svg.querySelectorAll('.rad').forEach((e,i)=>setz(e,`rotate(${(v*26).toFixed(0)} ${15.5+i*6.5} 62.8)`));const ke=svg.querySelector('.kette');if(ke)ke.setAttribute('stroke-dashoffset',(-v*.9).toFixed(2));
     if(p<7.6)takt('m',3+fr*2.500,dt,()=>puff(...M(17,57+y),zw(-22,-8),zw(-12,-3),{f:'150,146,158',r0:1.5,r1:9,o:.32,l:1}));if(p>8.3&&p<10.3)takt('n',9,dt,()=>faden(...M(53.6,48.6+y),t,{o:.3,r1:10}));
     const eil=glatt(4.5,7.4,p)*(1-glatt(7.6,7.8,p));pose(UP+stoss*-.5+ruhig*.3+eil*.1,LX+2.6*(1-ruhig)*Math.cos(t*.5),LY-1.6+eil*-.8,TI+v*.16+stoss*6-ruhig*4,v*.1*(1+eil)-stoss*2+ruhig*.8,Math.max(stoss>.25?.9:0,eil*.35,huegel(8.1,8.4,9.2,9.6,p)*.55));},
   zock(t,dt){const p=t%10.5,rage=huegel(7.6,7.75,9.5,9.9,p),st=p<7.6?Math.min(5,Math.floor(p/1.35)):5;rest.st=st;rest.rage=rage;licht=rage>.4?'255,60,80':st>1?(Math.sin(t*15)>0?'255,60,90':'70,120,255'):'255,150,190';
     strasse(t,dt,p,st,rage);takt('t',.8*(1-rage),dt,()=>text(pick(['+$500','+$1.200','+$80','Hup!','+$3.000']),W/2+pick([-1,1])*zw(58,82),oy+zw(30,60),pick(['#8df0bf','#8df0bf','#ffd479'])));
     const tap=Math.sin(t*31)*Math.sin(t*7.3);setz(pad,`translate(${(tap*.5+rage*Math.sin(t*60)*1.2).toFixed(2)} ${(-Math.abs(tap)*.8).toFixed(2)}) rotate(${(Math.sin(t*2.3)*6+rage*Math.sin(t*50)*5).toFixed(2)} 32 55)`);
     pose(UP-rage*.25,Math.sin(t*9.7)*1.5+Math.sin(t*5.3)*1.2,LY-.4+Math.sin(t*4.1)*.4,Math.sin(t*2.3)*4.5+rage*Math.sin(t*38)*2.5,rage*Math.sin(t*44)*.7,rage*.9);},
   penn(t,dt){const b=(Math.sin(t*1.55-1.57)+1)/2,p=t%12,kipp=glatt(0,10.6,p)*(1-glatt(10.6,10.85,p)),z=huegel(10.6,10.75,11.1,11.5,p);takt('z',.85,dt,()=>text('z',W/2+34,oy+14,'#d5d0ff',{g:zw(11,19),l:3,vx:zw(7,13),vy:-15,sw:1,Z:1}));
     kern={r:z>.1?0:1.2+b*7,x:W/2+9,y:oy+37*s};einmal('p',z>.1,()=>{for(let i=0;i<9;i++)P.push({art:'korn',x:kern.x+6,y:kern.y,vx:zw(-40,40),vy:zw(-50,10),a:0,l:.5,r:1.1,f:'#cfe6ff',gr:120});});pose(1,0,b*.5,TI+kipp*9-z*7,b*-1.2+kipp*2-z*2.4,b*.45+z*.4);},
   spiegel(t,dt){takt('s',2.6,dt,()=>P.push({art:'stern',x:W/2+zw(-52,60),y:oy+zw(4,84),a:0,l:zw(.6,1.1),r:zw(3,7.5),f:pick(['#fff4c4','#ffffff','#ffd0e0'])}));const p=t%6,zwi=huegel(3.4,3.55,4,4.2,p);setz(svg.querySelector('.spi'),`rotate(${(Math.sin(t*1.2)*6).toFixed(2)} 52 58) translate(0 ${(Math.sin(t*1.7)*.8).toFixed(2)})`);
     const gl=svg.querySelector('.glanz');if(gl)gl.setAttribute('transform',`translate(${-16+((t*.45)%1)*34} 0)`);pose(UP+zwi*.6,LX+Math.sin(t*.8)*.6,LY-.6,TI+Math.sin(t*.95)*5,Math.sin(t*1.9)*.5);},
   bier(t,dt){const p=t%7.4,h=huegel(.4,1.2,2.9,3.5,p),sl=huegel(1.2,1.4,2.7,2.9,p),r=huegel(4.4,4.5,4.9,5.1,p);setz(svg.querySelector('.krug'),`translate(${45-h*11} ${41-h*6}) rotate(${-h*30} 2 4)`);const bart=svg.querySelector('.bart');if(bart)bart.style.opacity=huegel(2.9,3.1,6.3,7,p);
     einmal('r',r>.5,()=>{text('rülps',W/2+26,oy+50,'#ffe2a6',{g:15,vx:18,vy:-18});for(let i=0;i<10;i++)puff(...M(34,39.6),zw(20,60),zw(-26,4),{f:'255,236,190',r1:zw(10,20),o:.3,l:1.1});});pose(UP+h*.3,LX-h*1.4,LY-h*2.4,TI-h*11+r*7,sl*Math.sin(t*13)*.5-r*1.4,r);},
   pop(t,dt){const p=(t%1.9)/1.9;if(p<(rest.p||0)){rest.n=(rest.n||0)+1;for(let i=0;i<4;i++)P.push({art:'korn',x:W/2+zw(-4,4),y:oy+41*s,vx:zw(-34,34),vy:zw(-34,-8),a:0,l:.55,r:zw(.7,1.3),f:'#ffe7ab',gr:190});}rest.p=p;
     const u=Math.min(1,p/.62),sx=(rest.n||0)%2?-1:1,kx=32+sx*11*Math.sin(u*Math.PI)*(1-u*.3),ky=46-34*4*u*(1-u)*.82-u*6;kern=p<.62?{p:1,x:ox+kx*s,y:oy+ky*s,rot:t*9}:null;const kau=p>=.62?Math.abs(Math.sin(p*38)):0;pose(UP-(p<.62?.12:0),(kx-32)*.22*(p<.62?1:0),p<.62?(ky-34)*.1:LY,Math.sin(t*.8)*2.5,0,p<.62?glatt(.35,.6,p):kau*.4);},
   handy(t,dt){const p=t%6.2,m=huegel(4.4,4.6,5.5,5.9,p);einmal('m',m>.5,()=>{text('Match!',W/2+8,oy+18,'#ff9db4',{g:16,vx:0,l:1.6});for(let i=0;i<14;i++)P.push({art:'herz',...(q=>({x:q[0],y:q[1]}))(M(45,50)),vx:zw(-52,52),vy:zw(-95,-35),a:0,l:zw(1,1.9),r:zw(3,7),f:pick(['#ff6f91','#ff9db4','#ffd0dc'])});});lichtT-=dt;if(lichtT<0){lichtT=1.9;licht=pick(['150,190,255','255,180,200','190,170,255']);}
     pose(UP-m*.3,LX-((t%1.9)<.8?1.6*Math.sin((t%1.9)/.8*Math.PI):0),LY,TI+Math.sin(t*.8)*1.6-m*5,m*-1.2,m*.6);}};
  const herz=(X,Y,r)=>{x.beginPath();x.moveTo(X,Y+r*.9);x.bezierCurveTo(X-r*1.5,Y-r*.2,X-r*.7,Y-r*1.2,X,Y-r*.35);x.bezierCurveTo(X+r*.7,Y-r*1.2,X+r*1.5,Y-r*.2,X,Y+r*.9);x.fill();},mais=(X,Y,r,a)=>{x.fillStyle='#fff2cc';x.strokeStyle='#e0bd6b';x.lineWidth=.8;for(let i=0;i<4;i++){x.beginPath();x.arc(X+Math.cos(a+i*1.57)*r*.55,Y+Math.sin(a+i*1.57)*r*.55,r*.62,0,7);x.fill();x.stroke();}x.beginPath();x.arc(X,Y,r*.6,0,7);x.fill();};
  function bildchen(t,dt){SPIEL[k](t,dt);x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);
    if(k==='zock'||k==='handy'){const[X,Y]=k==='zock'?M(32,66):M(46,54),g=x.createRadialGradient(X,Y,4,X,Y,k==='zock'?92:60);g.addColorStop(0,`rgba(${licht},.4)`);g.addColorStop(1,`rgba(${licht},0)`);x.globalAlpha=1;x.fillStyle=g;x.fillRect(0,0,W,H);}
    if(k==='slot'||k==='grill')MAL[k](t);
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.a+=dt;if(p.a>=p.l){P.splice(i,1);continue;}const q=p.a/p.l;x.globalAlpha=1;
      if(p.art==='faden'){const A=Math.pow(p.a,1.6)*p.am,X=p.x0+Math.sin(p.t0*1.9+p.a*2.4)*A+Math.sin(p.t0*4.3-p.a*3.1)*A*.45+p.a*2.5,Y=p.y0-p.v*p.a-Math.sin(p.t0*2.7)*p.a*2,r=p.r0+(p.r1-p.r0)*Math.pow(q,1.3);x.globalAlpha=p.o*Math.min(1,p.a*9)*Math.pow(1-q,1.25)*1.5>1?1:p.o*Math.min(1,p.a*9)*Math.pow(1-q,1.25)*1.5;x.drawImage(p.c,X-r*1.5,Y-r*2,r*3,r*4);continue;}
      if(p.art==='blitz'){const r=10+q*22,g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.4,'rgba(255,190,80,.85)');g.addColorStop(1,'rgba(255,110,40,0)');x.globalAlpha=1-q;x.fillStyle=g;x.fillRect(p.x-r,p.y-r,2*r,2*r);continue;}
      if(p.art==='stern'){const r=p.r*Math.sin(q*Math.PI);x.fillStyle=p.f;x.save();x.translate(p.x,p.y);x.rotate(q*.8);x.beginPath();for(let j=0;j<8;j++){const R=j%2?r*.24:r;x[j?'lineTo':'moveTo'](Math.cos(j*.785)*R,Math.sin(j*.785)*R);}x.fill();x.restore();continue;}
      if(p.art==='text'){p.x+=(p.vx+(p.sw?Math.sin(p.a*2.6)*13:0))*dt;p.y+=p.vy*dt;p.vy*=Math.exp(-dt*(p.sw?.1:.9));x.globalAlpha=Math.min(1,p.a*7)*(1-glatt(.6,1,q));x.fillStyle=p.f;const g=p.g*(p.sw?.6+q*.7:1+.35*Math.exp(-p.a*9));x.font=`800 ${g.toFixed(1)}px system-ui,sans-serif`;x.textAlign='center';x.save();x.translate(p.x,p.y);x.rotate(p.sw?Math.sin(p.a*1.7)*.22:0);x.fillText(p.Z&&p.g>15?'Z':p.w,0,0);x.restore();continue;}
      if(p.art==='korn'||p.art==='herz'){p.vy+=(p.gr??46)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=1-glatt(.6,1,q);x.fillStyle=p.f;if(p.art==='herz')herz(p.x+Math.sin(p.a*5+p.r)*3,p.y,p.r*glatt(0,.15,q));else{x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();}continue;}
      if(p.art==='schein'){p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(p.a*3+p.s)*26)*dt;x.globalAlpha=1-glatt(.8,1,q);x.save();x.translate(p.x,p.y);x.rotate(Math.sin(p.a*2.6+p.s)*.6);x.scale(1,.35+.65*Math.abs(Math.cos(p.a*3.2+p.s)));x.fillStyle={5:'#a9b8ad',10:'#e08a80',20:'#7fa6e0'}[p.w];eck(x,-12,-6.5,24,13,2);x.fill();x.fillStyle='rgba(255,255,255,.9)';x.font='800 9px system-ui,sans-serif';x.textAlign='center';x.fillText(p.w+' €',0,3.2);x.restore();continue;}
      const b=Math.exp(-p.br*dt);p.vx=p.vx*b+(Math.sin(p.y*.05+p.sd+p.a*1.7)+Math.sin(p.y*.11-p.a*2.3+p.sd*2))*p.wi*dt;p.vy=p.vy*b-p.auf*(1-b+dt*.5)+Math.sin(p.x*.06+p.sd+p.a)*p.wi*.4*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
      const r=p.r0+(p.r1-p.r0)*(1-Math.pow(1-q,2.1));x.globalAlpha=p.o*Math.min(1,p.a*8)*Math.pow(1-q,1.5);x.save();x.translate(p.x,p.y);x.rotate(p.rot);x.drawImage(p.c,-r,-r,2*r,2*r);x.restore();}
    x.globalAlpha=1;if(k==='doku'||k==='stange')MAL[k](t);x.globalAlpha=1;if(k==='zock'&&rest.rage>.02){const r=rest.rage;x.globalAlpha=r;x.fillStyle='rgba(10,4,14,.72)';x.fillRect(0,H*.4,W,H*.27);x.font=`900 ${(30+(1-r)*26).toFixed(1)}px system-ui,sans-serif`;x.textAlign='center';x.fillStyle='#ff4a5f';x.shadowColor='rgba(255,50,80,.8)';x.shadowBlur=14;const w=['LUCIA WEISS ES','VERKACKT','ERWISCHT'][(t/10.5|0)%3];x.font=x.font.replace(/[\d.]+px/,m=>parseFloat(m)*(w.length>10?.82:1)+'px');x.fillText(w,W/2,H*.4+H*.135+(w.length>10?9:11));x.shadowBlur=0;x.globalAlpha=1;}
    /* Anruf von Lucia, weggedrückt, dann zu Mandy */
    if(k==='zock'){const p=t%10.5,n=(t/10.5|0)%4,an=huegel(1.1,1.35,3.5,3.75,p),ma=huegel(4.1,4.35,7,7.3,p),rund=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.fill();};
      if(an>.01){const w=101,X=9-(1-an)*(w+14)+(p<2.700?Math.sin(t*46)*.9:0),aus=p>2.700;x.fillStyle='rgba(16,10,30,.84)';rund(X,27,w,30,9);x.fillStyle=aus?'#ff4a5f':'#3ddc97';x.beginPath();x.arc(X+15,42,8,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.300;x.lineCap='round';x.save();x.translate(X+15,42);x.rotate(aus?0:-.8);x.beginPath();x.arc(0,3.500,5,-2.400,-.74);x.stroke();x.restore();x.textAlign='left';x.fillStyle='#fff';x.font='750 11.500px system-ui,sans-serif';x.fillText('Lucia',X+28,40);x.fillStyle=aus?'#ff9aa8':'#b9c2dc';x.font='500 9.500px system-ui,sans-serif';x.fillText(aus?'weggedrückt':'ruft an …',X+28,51);}
      if(ma>.01){const s0=['Mandy, ich komme!','Mandy, mach schon mal auf!','Schatz, 2 Minuten!','Sag Lucia nix!'][n];x.font='750 11px system-ui,sans-serif';const w=x.measureText(s0).width+18,X=Math.min(W-w-8,W/2+38),Y=29;x.save();x.globalAlpha=ma;x.translate(X,Y+24);x.scale(.7+ma*.3,.7+ma*.3);x.fillStyle='#fff';rund(0,-24,w,23,10);x.beginPath();x.moveTo(9,-5);x.lineTo(1,6);x.lineTo(20,-3);x.fill();x.fillStyle='#b01e58';x.textAlign='left';x.fillText(s0,9,-9);x.restore();if(p>4.5)takt('h',3,dt,()=>P.push({art:'herz',x:X+zw(6,w),y:34,vx:zw(-12,12),vy:zw(-34,-14),a:0,l:1.1,r:zw(2.500,4.500),f:pick(['#ff6f91','#ffd0dc'])}));}x.globalAlpha=1;}
    if(kern){if(kern.p)mais(kern.x,kern.y,5.4,kern.rot);else if(kern.r){const g=x.createRadialGradient(kern.x+kern.r*.7,kern.y-kern.r*.3,0,kern.x+kern.r,kern.y,kern.r);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(.6,'rgba(190,220,255,.2)');g.addColorStop(1,'rgba(220,235,255,.6)');x.fillStyle=g;x.beginPath();x.arc(kern.x+kern.r,kern.y,kern.r,0,7);x.fill();}}}
  let t=0,vor=0,sicht=true;const st=window.IntersectionObserver&&new IntersectionObserver(e=>{sicht=e[e.length-1].isIntersecting;if(sicht)lauf();});let an=false;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<100;i++)bildchen(t+=.033,.033);return;}
  const schritt=n=>{if(!box.isConnected||box.classList.contains('alt')){an=false;st&&st.disconnect();return;}if(!sicht||document.hidden){an=false;return;}const dt=Math.min(.05,(n-vor)/1000||.016);vor=n;bildchen(t+=dt,dt);requestAnimationFrame(schritt);};
  /* Antippen: gleich zum besten Moment springen [Länge, Stelle], Bild ruckt, er meckert */
  const PER={kippe:[7.6,2.4],kiff:[9,3.45],panzer:[11,7.5],zock:[10.5,7.5],penn:[12,10.55],spiegel:[6,3.3],bier:[7.4,4.3],handy:[6.2,4.35],klo:[9,4.85],slot:[5.6,0],doku:[10,5.15],grill:[8,4.7],voodoo:[2.6,.8],hantel:[10,6.75]};
  box._tipp=stumm=>{if(box.classList.contains('alt'))return;const q=PER[k];if(q){const b=Math.floor(t/q[0])*q[0]+q[1];if(!(t>=b&&t-b<1.2))t=b>t?b:b+q[0];for(const n in rest)if(n[0]==='e'&&n.length===2)rest[n]=false;}
    if(k==='stange')schein(14);if(k==='pop')for(let i=0;i<16;i++)P.push({art:'korn',x:W/2+zw(-12,12),y:oy+76,vx:zw(-120,120),vy:zw(-230,-90),a:0,l:zw(.9,1.5),r:zw(2,4),f:'#fff0c2',gr:330});
    box.classList.remove('ruck');void box.offsetWidth;box.classList.add('ruck');if(!stumm){const e=box.querySelector('.blase')||box.appendChild(Object.assign(document.createElement('div'),{className:'blase'}));e.innerHTML='<b>'+esc(zieh('ti-'+k,TUT[k].tipp))+'</b>';}};
  const lauf=()=>{if(an)return;an=true;vor=performance.now();requestAnimationFrame(schritt);};document.addEventListener('visibilitychange',()=>{if(!document.hidden&&box.isConnected&&!box.classList.contains('alt'))lauf();});if(st)st.observe(box);lauf();}
function bild(k){const T=TREIBT[k],d=document.createElement('div');d.innerHTML=avatar0(104);const s=d.firstChild,[up,lx,ly,tilt]=T.p;s.classList.add('fest');s.removeAttribute('style');
  s.querySelectorAll('.eye').forEach(e=>{const cx=e.dataset.e==='l'?24:40,y=(20.5+Math.min(1,up)*13).toFixed(1);e.querySelector('.ulid').setAttribute('d',`M${cx-8} 13H${cx+8}V${y}H${cx-8}Z`);e.querySelector('.llid').setAttribute('cy','40.7');});
  s.querySelector('.eyes').setAttribute('transform',`translate(${lx} ${ly})`);s.querySelector('.head').setAttribute('transform',`rotate(${tilt} 32 50)`);anlegen(s,k);return `<div class="szene" data-k="${k}">${d.innerHTML}</div>`;}
/* sobald ein Bild im Chat steht, läuft seine Handlung los */
new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{const b=n.querySelector&&n.querySelector('.szene[data-k]');if(b&&!b.querySelector('.fx'))fx(b.dataset.k,b);}))).observe(msgs,{childList:true});
document.addEventListener('click',e=>{const b=e.target.closest('.szene');if(!b||!b._tipp||b.classList.contains('alt'))return;b._tipp();ruhe();});
/* Wann eine Szene kommt: nach ein paar Nachrichten von selbst (seit = Nachrichten ohne Szene), kurz nach der Antwort,
   nie im Quiz, nie bei ernsten Themen und nie, wenn gerade getippt oder schon weitergefragt wird */
let seit=2,gleich=0,ernst=false;
function bald(ms){clearTimeout(gleich);const n=msgs.children.length;gleich=setTimeout(()=>{if(rau&&!ernst&&!busy&&!ctx.quiz&&!offen&&!document.hidden&&!$('#inp').value&&msgs.children.length===n)szene();},ms);}
function mitzaehlen(){if(!rau||ernst||ctx.quiz||offen)return;seit++;if(seit<3||Math.random()>(seit>4?1:.45))return;const l=msgs.lastElementChild;bald(l&&l.textContent.length>260?11000:3800);}
/* Er treibt etwas und sagt einen Satz dazu. [was] fest vorgegeben oder aus dem Beutel */
function szene(chips,vor,was,sofort){const k=was||zieh('sz',Object.keys(TREIBT)),eig=shuffle(Object.keys(TUT[k].c));seit=0;chips=chips&&chips[0]==='Los jetzt!'?[...chips,eig[0]]:[...eig,'Erzähl einen Witz','Frag mich ab'].map(String);document.querySelectorAll('.szene').forEach(e=>e.classList.add('alt'));return botSay0(bild(k)+`<p>${esc((vor?vor+' ':'')+zieh('t-'+k,TREIBT[k].t))}</p>`,{short:true,mood:'doubt',chips,sofort});}

/* ---------- Sprüche ---------- */
const VOR=['Na gut. Weil du’s bist. Und weil du’s offensichtlich nicht weißt:','Muss das jetzt sein? Meinetwegen:','Ich mach das nur, damit du Ruhe gibst:','Alter. Das ist Woche eins. Also:','Dafür hab ich die Kippe ausgemacht? Bitte:','Ja, du. Screenshot machen, Digga:','Boah. Schreib’s dir auf die Hand:','Ich hab die 408 im Kopf. Du hast da oben offenbar Schienenersatzverkehr. Also:','Das weiß bei uns sogar die Kaffeemaschine:','Wow, eine echte Frage. Ich dachte, du kommst nur wegen der Witze:','Augen auf, Klappe zu, lesen:','Wenn du das in der Prüfung nicht weißt, kennen wir uns nicht:','Wer hat dich eigentlich auf die Schiene gelassen? Egal:','Andere sind da längst durch. Du stehst noch am Einfahrsignal:','Ich sag’s einmal. Beim zweiten Mal kostet’s ein Bier:','Diese Frage hat Verspätung, ungefähr drei Monate:','Deine Wissenslücke hat inzwischen einen eigenen Durchrutschweg. Wir füllen sie mal:','Süß, wie du so tust, als würdest du lernen. Also:','Das kriegst sogar du hin. Glaub ich:','Arsch zusammenkneifen, konzentrieren:','Boah, das ist Grundwissen. Aber okay:','Hast du gegoogelt und es nicht verstanden, oder gleich mich genervt? Hier:','Ich hätte auch Influencer werden können. Stattdessen das hier:','Scheiße, ist das leicht. Für mich. Pass auf:','Du fragst Sachen, da schämt sich ja das Signalbuch:','Einmal Fachwissen to go. Gönn dir:','Kurz die Zunge aus dem Mund und mitlesen:','Mit der Frage hättest du im Stellwerk schon drei Züge stehen. Also:','Okay, Einstein:','Ich bin nicht sauer. Ich bin enttäuscht. Aber das bin ich von dir gewohnt:'];
const NACH=['So. Ich geh jetzt eine rauchen.','Das reicht für heute an Leistung. Von mir.','Jetzt tu wenigstens so, als hättest du’s verstanden.','Trinkgeld nehm ich auch.','Noch Fragen? Nein? Gut, ich wollte eh meine Ruhe.','Schreib das auf. Dein Gedächtnis kennen wir ja beide.','Wenn du das morgen wieder fragst, stell ich auf Hp 0.','Wenn du das jetzt noch versaust, kann ich dir auch nicht helfen.','Und jetzt raus hier, ich hab Pause.','Lies es zweimal. Beim ersten Mal hast du eh ans Essen gedacht.','Merk’s dir, oder werd Influencer.','Steht übrigens alles in der Richtlinie. Das Ding mit den Buchstaben.','Bitte. Und jetzt lass mich chillen.','Gern geschehen, du wandelnder Fail.'];
/* passt zum Thema der Frage */
const THEMA=[
 [/ (raumungsprufung\w*|zugschluss\w*|schlusssignal\w*) /,['Räumungsprüfung. Guck, ob er ganz draußen ist. Kennst du von zu Hause:','Erst gucken, ob er raus ist, dann den Nächsten reinlassen. Gilt im Stellwerk übrigens auch:','Zugschluss angucken. Den vom Zug, nicht den von der Zugchefin:']],
 [/ (zugmeld\w*|anbiet\w*|annehm\w*|abmeld\w*|ruckmeld\w*|fernsprech\w*|telefon\w*) /,['Wortlaut! Nicht „ja moin, kann er kommen?“. So geht das:','Am Telefon bitte so und nicht wie bei deiner Ex:','Anbieten, annehmen, zurückmelden. Läuft besser als bei dir auf Tinder:']],
 [/ (weiche\w*|umstell\w*|zunge\w*) /,['Weichen. Links, rechts, Zunge. Klingt besser, als es ist:','Auch du hast dein Leben irgendwann falsch gestellt. Hier geht’s nur um die Weiche:']],
 [/ (befehl\w*) /,['Befehle erteilen. Endlich mal was, worauf jemand hört:','Schriftlich, deutlich, lesbar. Also nicht deine Handschrift:']],
 [/ (bahnubergang\w*|bu|schranke\w*) /,['Bahnübergang. Schranke hoch, Schranke runter, trotzdem fährt jeder Vollpfosten durch:','Wenn die Schranke nicht mehr hochgeht, gibt’s auch was vom Arzt. Hier aber:']],
 [/ (signal\w*|hp|vr|ks|zs|sh|ra|ne|lf|zp) /,['Bunte Lichter. Sollte sogar für dich reichen:','Rot heißt stehen bleiben. Den Rest erklär ich dir:','Guck nicht mich an, guck das Signal an:']],
 [/ (block\w*|gleisfreimeld\w*|achszahl\w*|zahlwerk\w*) /,['Block. Immer nur einer drin. Nicht so wie bei dir auf der Klassenfahrt:','Zählwerk, Block, Anlage. Das Einzige hier, was zuverlässig arbeitet:']],
 [/ (notruf\w*|nothalt\w*|unfall\w*|gefahr\w*|brand\w*) /,['Jetzt mal ohne Quatsch, hier zählt jedes Wort:','Hier hört der Spaß auf. Lesen:']],
 [/ (rangier\w*|abstoss\w*|kuppel\w*) /,['Rangieren. Vor, zurück, vor, zurück, und am Ende ist keiner zufrieden:','Langsam rein, langsam raus, und vorher reden. Rangieren halt:']],
 [/ (flankenschutz|durchrutschweg\w*|fahrstrasse\w*) /,['Schutz von der Seite, Platz nach hinten. Verhütung für Züge, quasi:','Durchrutschen kennst du ja. Prüfungen zum Beispiel:']]];
const ZEIT=/ (termin\w*|morgen|ubermorgen|heute|woche|lek|prufung\w*|wann|kalender) /,TERMIN=['Guck halt selbst in den Kalender. Ach, vergiss es:','Seh ich aus wie dein Assistent? Siri wohnt nebenan. Bitte:','Ohne mich würdest du deine eigene Prüfung verpassen:','Stell dir einen Wecker. Oder zwei. Wir kennen dich:','Dein Terminkalender ist spannender als dein Privatleben. Leider:'];
const FAUL=['Lowkey null Bock gerade. Frag gleich nochmal.','Nö. Pause. Versuch’s in zehn Sekunden wieder.','Zug wird nicht angenommen. Nein, warten.','Puh. Jetzt? Ich lieg grad so gut.','Ich bin gerade besetzt. Mit Nichtstun.','Deine Frage steht in der Warteschlange. Platz 47.','Frag doch die Kollegen. Ach stimmt, die gehen dir ja auch aus dem Weg.'];
const DOCH=['Meine Fresse, bist du hartnäckig. Hier:','Ja ja ja. Bevor du heulst:','Okay. Aber nur, weil du so verzweifelt guckst:','Kippe ist aus. Was war? Ach ja:','Na schön. Ich hab eh gerade verloren:','Fertig. Hände sind gewaschen. Also:'];
const GUT=['Ach. Ein blindes Huhn fährt auch mal bei Grün.','Richtig. Wer hat dir das gesagt?','Stimmt. Ich bin kurz davor, beeindruckt zu sein. Ach nee, doch nicht.','Richtig. Bild dir bloß nichts drauf ein.','Korrekt. Kalender raus, Tag ankreuzen.','Oha, da oben brennt ja doch Licht.','Richtig. Geraten, oder? Sag ruhig.','Echt jetzt? Stimmt. Und ich hatte schon den Spruch fertig.'];
const FALSCH=['Falsch. Und zwar mit Ansage.','Autsch. Das tat sogar mir weh, und ich hab keine Gefühle.','Falsch. Mit der Antwort legst du den Knoten Köln lahm.','Nein. Einfach nein.','Falsch. Das Stellwerk hat gerade angerufen, es hat Angst vor dir.','Daneben. Aber mit so viel Selbstvertrauen, Respekt.','Falsch. Setz dich hin und fass bloß nichts an.','Verkackt. Nächster Versuch.','Alter. Damit hättest du gerade Schlagzeilen gemacht.','Falsch. Schon mal über Busfahren nachgedacht?'];
const QUIZ=['Mal sehen, ob da oben jemand zu Hause ist:','Trommelwirbel für die nächste Blamage:','Die ist einfach. Also für mich:','Nicht raten. Ich seh das:','Handy weg. Ach nee, das brauchst du ja. Egal:','Wenn du die versaust, erzähl ich’s der Klasse:'];
const HALLO=['Ach, du schon wieder. Was brauchst du?','Na toll, Kundschaft. Ich hatte gerade so schön nichts zu tun.','Guck an, wer aus dem Bett gefallen ist. Was willst du?','Du störst. Aber das bist du ja gewohnt. Was gibt’s?','Da bist du ja. Und ich hatte den Tag fast schon genossen.'];
const WITZ=[
 'Was sagt der Fahrdienstleiter danach? „Zug ist vollständig angekommen.“ Was sagt sie? „Ich nicht.“',
 'Was haben mein Ex und Stuttgart 21 gemeinsam? Riesig angekündigt, viel zu teuer, und bis heute ist keiner gekommen.',
 'Porno für Fahrdienstleiter: 45 Minuten lang fahren alle Züge pünktlich. Taschentücher liegen bereit. Gönn dir.',
 'Eheberatung. „Wann hatten Sie zuletzt Verkehr?“ Er: „Gestern. 214 Züge.“',
 'Tinder. Er: „Wird Zug angenommen?“ Sie: „Nein, warten.“ Er wartet seit 2019. Komplett lost.',
 'Er schickt ihr ein Foto. Sie schreibt zurück: „Süß. Ist das ein Zwergsignal?“',
 'Zwei Spermien im Zug. „Wie weit noch bis zur Eizelle?“ – „Vergiss es. Nachtdienst, Einzelplatz. Endstation Taschentuch.“',
 'Warum fahren Tf so gern allein? Die Sifa geht auch mit dem Fuß. Da ist eine Hand immer frei.',
 'Sie: „Vorsichtig, das ist mein erstes Mal.“ Er: „Kein Ding. Zs 7. Auf Sicht, höchstens 40.“',
 'Was ist der Unterschied zwischen Oralverkehr und einer Rückmeldung? Auf die Rückmeldung hat man bei uns Anspruch.',
 'Seit der alte Tf die blauen Pillen nimmt, heißt es endlich wieder: Stromabnehmer oben.',
 'Warum steht am Zug-WC „Nicht im Bahnhof benutzen“? Der Bahnhof ist auch so schon beschissen genug, Bro.',
 'Fahrdienstleiter-Grundposition: Stuhl zurück, Beine breit, Blick zum Stelltisch. Falls wer fragt: „Ich überwache den Zuglauf.“',
 'Woran merkt man, dass ein Fahrdienstleiter Panzer fährt? Das Telefon klingelt zehnmal, und dann meldet er sich außer Atem.',
 'Er: „Ich bin gut bestückt.“ Sie: „Kesselwagen oder Draisine?“ Er, leise: „Mit Handbetrieb.“',
 'Der Rangierer zum Date: „Ich kuppel dich an, ich drück dich ran, und wenn’s nicht passt, stoß ich dich wieder ab.“ Sie nahm das Taxi. Er nahm’s als Zusage. Ehrenmann.',
 'Paar auf dem Zug-WC. Es klopft: „Fahrkarten!“ Er: „Eine Minute!“ Sie, durch die Tür: „Er übertreibt. Zehn Sekunden.“',
 'Was sagt die Bahn nach dem Sex? „Wir danken für Ihr Verständnis.“',
 'Warum stöhnt der Fahrdienstleiter um drei Uhr nachts ins Streckentelefon? Güterzug, 740 Meter, und er soll ihn irgendwo reinkriegen.',
 'Sie: „Ist er schon drin?“ Er: „Zugschluss ist am Signal vorbei, ja.“ Sie: „Ich hab nichts gemerkt.“ Er: „Das sagt der Reisendenverband auch immer.“',
 'Chef: „Sie haben nachts im Stellwerk Besuch gehabt!“ – „Quatsch.“ – „Im Zugmeldebuch steht: 02:14 ab, 02:16 an.“ – „Dann wissen Sie ja auch, dass es nichts Ernstes war.“',
 'Warum ist der Prellbock der beliebteste Typ am Bahnhof? Hart, belastbar und rennt nicht weg, wenn einer zu schnell kommt.',
 'Wie verhütet ein Lokführer? Er sagt, was er verdient und wann er Feierabend hat.',
 'Was schreit die Zugchefin im Bett? „Bitte alle aussteigen, dieser Zug endet hier!“ Dabei war er noch gar nicht losgefahren.',
 'Ein Azubi fragt: „Was macht man, wenn zwei gleichzeitig wollen?“ Der alte Fahrdienstleiter: „Im Stellwerk: Reihenfolge festlegen. Im Puff: teurer.“',
 'Was ist der Unterschied zwischen der DB und einer Domina? Bei der Domina wirst du gefragt, ob du noch mehr willst.',
 'Er: „Ich bin im Bett wie der Sprinter: ohne Halt von Anfang bis Ende.“ Sie: „Genau. Und ich steh am Bahnsteig und guck hinterher.“',
 'Der Lokführer prahlt: „Ich hab’s im Führerstand getrieben!“ – „Mit wem?“ – „Mit der Sifa. Alle 30 Sekunden wollte sie, dass ich sie drücke.“'];
WITZ.push(
 'Er kommt nach 20 Sekunden. Sie: „Was war das denn?“ Er: „Durchfahrt. Kein planmäßiger Halt.“',
 'Sie: „Tiefer!“ Er: „Geht nicht. Ich steh schon am Prellbock.“ Sie: „Das ist mein Oberschenkel.“',
 'Er: „Ich komm gleich!“ Sie: „Das steht seit 40 Minuten an der Anzeigetafel.“',
 'Viagra im Stellwerk: Das Ding steht seit vier Stunden, und keiner kriegt es mehr in Grundstellung.',
 'Penisverlängerung bei der Bahn: Antrag gestellt, Planfeststellung läuft, Inbetriebnahme frühestens 2041. Am Ende wird’s ein Haltepunkt.',
 'Er prahlt: „Ich hab sie um den Verstand gevögelt.“ Stimmt. Sie hat danach bei der Bahn angefangen.',
 'Mitten im Akt klingelt das Streckentelefon. Er geht ran: „Nein, warten. Gleis 2 ist noch besetzt.“ Sie: „Ich heiß Sabine.“',
 'Sie: „Dein Ding hat ja eine Kurve.“ Er: „Neigetechnik. Kommt schneller durch, aber manchen wird schlecht.“',
 'Was ist lang, hart und steht nachts einsam im Dunkeln? Ein Lichtmast. Wo bist du wieder mit deinen Gedanken, Digga? Der Fahrdienstleiter sitzt.',
 'Im Stellwerk stehen Handcreme, Küchenrolle und ein Schild „Bitte anklopfen“. Angeblich wegen der trockenen Luft. Ja, safe.',
 'FKK-Strand der Eisenbahner. Den Fahrdienstleiter erkennst du sofort: blass wie Druckerpapier, rechter Unterarm wie Popeye.',
 'Kreislaufkollaps im Nachtdienst, Hose unten. Eintrag im Störungsbuch: „03:12 Uhr, Anlage auf Handbetrieb, Bediener ausgefallen.“',
 'Der alte Weichenwärter im Puff: „Was kostet Handbetrieb?“ – „Fünfzig.“ – „Und ferngesteuert?“ – „Das heißt OnlyFans, Opa.“',
 'Gruppensex in der Leitstelle: Alle reden durcheinander, keiner hat den Überblick, und am Ende steckt einer drin, wo er gar nicht hingehört.',
 'Geschlechtskrankheit im Stellwerk? Meldest du nach links, nach rechts und an alle, die in den letzten 14 Tagen im Abschnitt waren.',
 'Vaterschaftstest am Bahnhof: In Frage kommen der Frühdienst, der Spätdienst und ein durchfahrender Güterzug. Viel Glück, Bro.',
 'Beichte: „Vater, ich hab’s mit der Zugchefin getrieben.“ – „Wie oft?“ – „Im Stundentakt.“ – „Und?“ – „Jeder zweite ist ausgefallen.“',
 'Sie fesselt ihn ans Bett. Er: „Moment. Ist das jetzt verschlossen oder nur gesichert?“ Da hat sie ihn liegen lassen. Drei Tage.',
 'Was sagt der Fahrdienstleiter beim Orgasmus? Nichts. Er guckt auf die Uhr und trägt’s ein. Cringe, aber korrekt.',
 'Er: „Ich würd im Bett gern mal was Neues probieren.“ Sie: „Nach mir kommen?“',
 'Sie: „Red schmutzig mit mir!“ Er, heiser: „Gleis … ist … frei …“ Sie: „Weiter!“ Er: „Weiter bin ich noch nie gekommen.“',
 'Domina: „Auf die Knie!“ Fahrdienstleiter: „Ich wiederhole: Auf die Knie.“ Domina: „… Richtig.“ Seitdem sind sie verheiratet.',
 'Sie: „Schatz, ich hab nichts drunter.“ Er: „Kein Schotter? Keine Schwellen? Das hält doch nie!“',
 'Paartherapie: „Er hört mir nie zu!“ – „Doch. Plus zwölf, Gleis 3.“ – „Ich sagte, ich schlaf mit deinem Bruder.“ – „Ach so. Mit Halt oder Durchfahrt?“',
 'Durchfall im Nachtdienst: Ausfahrt sofort, kein Vorsignal, und der Durchrutschweg war leider schon belegt.',
 'Zug-WC, Gleisbogen, 160 Sachen. Wer da im Stehen trifft, ist Scharfschütze. Alle anderen haben Wagen 7 neu gestrichen.',
 'Er furzt im Stellwerk. Kollege: „Was war das?“ – „Vorankündigung.“ – „Und wann kommt der Zug?“ – „Ich geh lieber mal.“',
 'Was haben der Vibrator und die Ersatzbahnsteuerung gemeinsam? Beide springen ein, wenn der Alte wieder mal ausfällt.',
 'Das Kondom ist gerissen. Er: „Störung an der Anlage.“ Sie: „Und jetzt?“ Er: „In neun Monaten kommt was an. Pünktlich, ausnahmsweise.“');
/* Die Schlange über sich selbst (15.12.2026): eingebildet, stinkfaul, leicht reizbar */
WITZ.push(
 'Mein Arzt sagt, ich bin nur ein langer Hals. Meine Ex sagt, ich bin nur ein langer Schwanz. Einig sind sich beide bei einem Wort: „Arschloch.“ … Dabei hab ich nicht mal eins.',
 'Meine Zunge ist gespalten. Ich kann also gleichzeitig dem Chef und dem Betriebsrat in den Arsch kriechen. Nennt sich Karriere. Kannst dir abgucken, Bro. Schaffst du aber eh nicht.',
 'Ich häute mich einmal im Jahr. Du trägst seit drei Wochen dieselbe Jogginghose. Und ICH bin hier das Reptil?',
 'Schlangen machen’s bis zu zehn Stunden am Stück. Ohne Hände, ohne Pause, ohne blaue Pille. Du schaffst nicht mal eine Zugmeldung ohne Hänger.',
 'Ich trag die Lesebrille nicht, weil ich schlecht seh. Ich trag sie, damit du denkst, ich les die 408. … In Wahrheit les ich deinen Browserverlauf. Respekt übrigens. Und: cringe.',
 'Schlangen haben für alles nur einen Ausgang. Pipi, Kacka, Eier, Sex – alles durch dieselbe Tür. Kennst du vom Hauptbahnhof: ein Ausgang, und überall riecht’s gleich.',
 'Schlange im Sexshop: „Haben Sie Kondome in meiner Größe?“ – „Wie lang?“ – „Zwei Meter zehn.“ – „Das ist kein Kondom mehr, das ist ein Schlafsack.“',
 'Fun Fact: Schlangen haben zwei Penisse. Ich auch. Und trotzdem werd ich in diesem Job öfter gefickt, als ich einen benutze. Danke, Schichtplan.',
 'Leute fragen, warum ich so arrogant gucke. Schlangen haben keine Augenlider. Ich kann gar nicht anders gucken. … Bei dir würd ich’s aber auch nicht wollen.',
 'Häutung ist wie der Morgen nach der Weihnachtsfeier: Du wachst auf, neben dir liegt irgendwas Schlaffes, und du willst nicht wissen, ob das mal zu dir gehört hat.',
 'Ich bin nicht faul. Ich bin wechselwarm. Unter 20 Grad läuft bei mir nur Notbetrieb. Im Stellwerk sind’s 19. Seit 1987. Frag also später. Viel später. Ich chill.',
 'Warum ich keine Beine hab? Damit mich keiner zum Aufstehen zwingen kann. Bei dir hat’s auch ohne geklappt, und du hast zwei.',
 'Warum ich zisch, wenn du was fragst? Ist kein Schlangending. Das ist das Geräusch, das mein letzter Funken Geduld beim Verdampfen macht.',
 'Ich bin nicht giftig. Ich bin ehrlich. Für dich ist das halt dieselbe Wirkung. Juckt mich nicht.');
/* Dienst, Körper, Kantine, Klo – frech und unter der Gürtellinie */
WITZ.push(
 'Nachtdienst, drei Uhr. Die einzige feste Beziehung, die du noch hast, ist die zwischen deinem Arsch und diesem Bürostuhl. Und selbst der quietscht, wenn du kommst.',
 'Der Chef sagt: „Wir sind hier eine Familie.“ Stimmt. Keiner redet miteinander, alle warten aufs Erbe, und an Weihnachten muss trotzdem einer ran.',
 'Prüfungsangst ist, wenn du vor der LEK dreimal aufs Klo rennst. Prüfungsvorbereitung ist, wenn du beim dritten Mal endlich die 408 mitnimmst.',
 'In der Kantine gibt’s „Überraschungseintopf“. Überraschung eins: was drin ist. Überraschung zwei: wann’s wieder rauskommt. Und wo.',
 '„Verzögerungen im Betriebsablauf“ heißt übersetzt übrigens: Einer sitzt gerade auf dem Klo, und es dauert.',
 'Der Schichtplan ist wie dein Ex: Am Wochenende will er immer, an Feiertagen sowieso, und gefragt wirst du nie.',
 'Betriebsarzt: „Sie brauchen mehr Schlaf, weniger Kaffee und regelmäßig Sex.“ – „Zwei von drei krieg ich im Dienst.“ – „Welche?“ – „Kaffee und Kaffee.“',
 'Der Kollege hat so laut gefurzt, dass die Gleisfreimeldung „besetzt“ gemeldet hat. Gleis 1 bis 3. Zehn Minuten. Und keiner wollte die Räumungsprüfung machen.',
 'Es gibt im Zug drei Sorten Klo: verstopft, gesperrt und das, auf dem du gerade warst. Das ist jetzt ein Tatort, Digga.',
 'Was ist braun und kommt auf dem Bahnhofsklo immer pünktlich? … Eben. Das Einzige bei der Bahn.',
 'Sie: „Mach’s mir wie ein Fahrdienstleiter!“ Er: „Okay. Ich lass dich zwölf Stunden warten, red nur in festen Sätzen und schlaf dann im Sitzen ein.“ Sie: „Also wie immer.“',
 'Warum heißt es Morgenlatte? Weil sie wie die S-Bahn um 5:12 kommt: Keiner hat drum gebeten, keiner steigt ein, und zehn Minuten später ist sie wieder weg.',
 'Wie nennt man jemanden, der nach dem Sex sofort einschläft? Normal. Und einen Fahrdienstleiter, der schon dabei einschläft? Im Dienst.',
 'Nachtdienst, vier Uhr. Kollege: „Latte?“ Ich: „Seit zwei Stunden. Aber ich glaub, du meinst Kaffee.“',
 'Rücken, Bluthochdruck, Hämorrhoiden, Hornhaut am Zeigefinger. Andere nennen das Krankheitsbild. Wir nennen das Dienstjubiläum.',
 'Was sagt ein Fahrdienstleiter beim Porno? „Viel zu kurzer Abstand. Und vorher angeboten hat auch keiner.“',
 'Der Neue fragt, warum neben dem Streckentelefon eine Rolle Klopapier steht. Der Alte: „Warte bis zum ersten Störfall.“',
 'Mein Liebesleben ist wie eine Nebenbahn: zweimal am Tag kommt was, meistens leer, und seit Jahren reden alle von Stilllegung.',
 'Frühdienst kommt rein: „Boah, hier stinkt’s!“ Nachtdienst: „Steht im Übergabebuch. Seite drei, 04:12 Uhr: Bohneneintopf. Ordnungsgemäß übergeben. Viel Spaß.“',
 'Der Chef sagt, ich soll mehr Eigeninitiative zeigen. Seitdem schlaf ich ohne Aufforderung. Gönn ich mir.',
 'Was haben die Prüfung und eine Darmspiegelung gemeinsam? Vorher bist du komplett entleert, einer guckt ganz genau rein, und am Ende sagt er: „Hätte schlimmer sein können.“',
 'Sie fragt, ob er sich mit Vorspiel auskennt. Er: „Klar. Vorsignal, Vorsignalwiederholer, Geschwindigkeitsvoranzeiger.“ Da war sie schon eingeschlafen.',
 'Sex im Nachtzug ist toll. Bis der Tf eine Schnellbremsung macht und ihr beide plötzlich wisst, was „Auflaufen“ heißt.',
 'Was ist der Unterschied zwischen einem Kondom und einer Fahrkarte? Ohne Fahrkarte kostet’s sechzig Euro. Ohne Kondom achtzehn Jahre.',
 'Warum sitzen Fahrdienstleiter? Wer zwölf Stunden steht, hat danach nichts mehr, was steht.',
 'Treffen sich zwei Stellwerke. Das elektronische: „Bei mir läuft alles digital.“ Das alte Hebelstellwerk: „Süß. Bei mir legt noch einer persönlich Hand an. Zwölf Stunden. Mit Gefühl.“',
 'Treffen sich zwei Hämorrhoiden. „Wo arbeitest du?“ – „Stellwerk, Nachtdienst.“ – „Hart?“ – „Sagen wir so: Mein Chef sitzt den ganzen Tag auf mir.“',
 'Kollege: „Wie war dein Wochenende?“ – „Wie ein Zugausfall: groß angekündigt, keiner ist gekommen, und am Ende stand ich allein im Regen.“',
 'Mein Arzt hat mir noch sechs Monate gegeben. Ich hab gesagt, ich bin bei der Bahn. Jetzt steht in der Akte: „ca. sechs Monate, Abweichungen möglich“.',
 'Der Kantinenkoch wirbt mit „Hausmannskost“. Seitdem fragt sich das ganze Stellwerk, wo eigentlich Hausmann aus dem Nachtdienst abgeblieben ist.',
 'Chef: „Wer hat hier im Stellwerk geraucht?“ Stille. Dann der Neue: „Kommt drauf an. Was genau?“',
 'Date, Kerzenlicht. „Woran denkst du gerade?“ Normale Menschen sagen: „An dich.“ Der Fahrdienstleiter sagt: „Zug 4711, Gleis 3, plus zwölf.“ Und das Cringe daran: Der meint das ernst.',
 'Zwei schwule Tf fahren Doppeltraktion. Der Disponent fragt: „Wer von euch führt?“ Beide gleichzeitig: „Kommt auf den Abschnitt an.“',
 'Multitasking? Kann ich. Ich kann gleichzeitig gar nichts tun und dabei genervt sein. Lowkey mein größtes Talent.',
 'Du willst einen Witz? Hier: dein Lernplan. … Was, nicht lustig? Mich hat er wochenlang unterhalten.');
/* zweite Auslese (16.12.2026): kurz, derb, Pointe zum Schluss */
WITZ.push(
 'Meine Ex sagt, ich bin im Bett wie die Bahn. … Man wartet ewig, und am Ende kommt nur die Durchsage.',
 'Sex mit mir ist wie ein Bahnstreik. Alle reden vorher drüber, keiner weiß, wie lang es dauert … und am Ende ist keiner gekommen.',
 'Ich hab heute schon dreimal gefurzt. Zwei davon waren geplant.',
 'Ich kenn einen, der ist so faul, der furzt nur, wenn eh gerade ein Güterzug durchfährt. Damit’s keiner merkt. … Ja, okay. Ich bin’s.',
 'Kantinenchili ist der einzige Zug hier, der pünktlich durchkommt. 45 Minuten nach dem Essen. Auf die Sekunde.',
 'Der Neue fragt, wofür das Kissen auf dem Stuhl ist. „Hämorrhoiden.“ – „Und die Taschentücher daneben?“ – „Nachtdienst. Frag nicht, Digga.“',
 'Vier Uhr früh im Stellwerk. Der Kaffee ist kalt, der Kollege schnarcht, und das Einzige, was hier noch steht, ist das Signal. … Beim Kollegen schon seit Jahren nicht mehr.',
 'Bei Dates behalt ich die Brille auf. Nicht wegen der Optik. Bei mir ist sonst nicht klar, wo vorne ist.',
 'Sie: „Du bist ja so lang!“ Ich: „Danke.“ Sie: „Das war kein Kompliment. Wir stehen seit zehn Minuten im Flur, und du bist immer noch nicht ganz drin.“',
 'Was ist der Unterschied zwischen mir und deinem Ex? Ich bin eine Schlange und geb’s wenigstens zu.',
 'Schlangen riechen mit der Zunge. Weißt du, wie geil das im Stellwerk ist, morgens um sechs, nach Bohneneintopf? … Gar nicht. Gar nicht geil, Bro.',
 'Meine Zunge zappelt den ganzen Tag. Die Leute denken, ich flirte. Dabei riech ich nur, ob du geduscht hast. … Hast du nicht.',
 'Was sagt der Fahrdienstleiter nach dem ersten Mal? „Fahrt beendet, Gleis wieder frei.“ Was sagt sie? „Fahrt? Das war Rangieren.“',
 'Nachtdienst ist wie ein One-Night-Stand: Am Anfang bist du motiviert, um drei fragst du dich, was du hier eigentlich machst, und morgens schleichst du dich raus, bevor einer was sagt.',
 'Chef: „Sie waren diesen Monat fünfmal zu spät.“ – „Ich bin bei der Bahn.“ – „Sie kommen mit dem Auto.“ – „Aus Solidarität.“',
 'Prüfungsangst? Ich doch nicht. Ich schwitz nur nicht, weil ich ein Reptil bin. Innerlich hab ich mir dreimal in die Hose gemacht. … Hab nicht mal eine.',
 'Sex in der Ausbildung ist wie der Lehrgang: Alle tun so, als hätten sie’s kapiert, und hinterher fragt jeder heimlich den Kollegen, wie’s richtig geht.',
 '„Notbetrieb“ heißt übrigens: das, was du Liebesleben nennst.',
 'Er: „Kommst du noch mit zu mir?“ Sie: „Wie weit ist das?“ Er: „Mit der Bahn zwanzig Minuten.“ Sie: „Also drei Stunden. Da bin ich längst wieder nüchtern.“',
 'Ich trag die Lesebrille auch im Bett. Damit ich wenigstens was zu lesen hab, während du dir Mühe gibst.',
 'Ich hab neulich versucht, nett zu sein. Hat drei Sekunden gehalten. Dann hast du was geschrieben.',
 'Was ist zwei Meter lang, liegt den ganzen Tag rum und kriegt trotzdem Geld dafür? Ich. Und der Kollege vom Nachtdienst. Der ist nur kürzer.',
 'Meine Ex hat Schluss gemacht, weil ich zu kalt bin. Ich bin wechselwarm, Digga. Ich war nur zu faul, mich für sie in die Sonne zu legen.',
 'Häutung ist bei mir wie Ausziehen beim ersten Date: Alles rutscht runter, keiner sagt „wow“, und am Ende lieg ich da und denk: cringe.');
/* Nach ein paar Witzen ein Kommentar ({n} = Zahl der Witze): großer Vorrat, keiner doppelt, bevor alle dran waren */
const GENUG=['Das war Nummer {n}. Du kannst dir Witze merken, aber keine Zugmeldung. Läuft bei dir.','{n} Witze, null Karteikarten. Denk dir bitte traurige Geigen dazu.','Schon {n}. Ich mach hier Überstunden, und du machst gar nichts.','Nummer {n}. Deine Mutter denkt übrigens, du lernst.','{n} Witze. Dein Prüfer wird auch lachen. Aber nicht über die Witze.','Ein Witz, ein Bier. Du bist bei {n}, ich wär jetzt tot.','Langsam mach ich mir Sorgen. Nicht um dich. Um die Züge.','Würdest du bei den Karten so oft auf „Weiter“ drücken, wärst du längst Prüfer.','Falls gerade jemand guckt: Das hier ist Modul 5. Nick einfach ernst.','Mein Niveau liegt jetzt offiziell unter Schienenoberkante.','Ich hätte auf die Bühne gehört. Stattdessen sitz ich in deinem Handy und schäm mich für uns beide.','Du bist wie ein Güterzug um drei Uhr nachts: hört einfach nicht auf.','Merk dir wenigstens den Wortlaut. Ach ja, Wortlaut. War ja dein Problem.','Nach dem brauch ich eigentlich eine Dusche.','Weißt du, was auch witzig ist? Deine Quote bei den Karten.','Ich erzähl, du grinst, keiner lernt. Wir sind ein Traumpaar.','Den hat mir ein Tf erzählt. Der fährt heute Bus.','Jetzt du. Nee, lass mal. Ich hab dich schon schreiben sehen.','{n} Stück. Das Beschwerdeformular liegt beim Betriebsrat, gleich neben meiner Würde.','Klatschen kannst du später. Deine Hände brauchst du ja zum Weiterdrücken.','Deine Lernzeit heute: sehr lustig. Also null.','Lach leiser, du weckst den Nachtdienst.','Erzähl den auf der Dienststelle, und sag, er ist von dir. Dann bin ich raus aus der Nummer.','In der 408 gibt’s auch lustige Stellen. Spaß. Gibt’s nicht.','{n} Witze, und du wirst nicht mal rot. Respekt. Oder Hilfe.','Wenn das so in der Prüfung drankäme, hättest du eine Eins mit Auszeichnung.','Du sammelst die Dinger wie andere Leute Abschlüsse.','Nummer {n}. Ab fünfzig rechne ich das als Fortbildung ab.','Irgendwo fällt gerade ein Zug aus, weil du hier rumkicherst.','Der Witz war unter Niveau. Also genau auf deiner Höhe.','Andere zahlen Eintritt dafür. Du zahlst mit deiner Zukunft.','So, kurz durchatmen. Hose richten, Würde suchen, weiter geht’s.','Wenn du morgen in der Klasse grinst und keiner weiß, warum: gern geschehen.','Das Schlimme ist: Den hier merkst du dir bis zur Rente.','Ich hab noch schlimmere. Und du hast noch nicht mal die Grundstellung kapiert.','{n} Witze später, und immer noch keine Ahnung, was ein Durchrutschweg ist. Du bist einer.'];
const HAE=['Hä? Drück dich mal aus wie ein Mensch mit Ausbildung.','Bro, was? Ich bin komplett lost.','Das versteht ja nicht mal die Reiseauskunft.','War das Deutsch oder bist du auf dem Handy eingeschlafen?','Lies das nochmal laut vor. Und dann schäm dich.','Dein Satz ist unterwegs entgleist. Nochmal, mit Wörtern.','Wenn du so am Streckenfernsprecher redest, fährt hier nie wieder was.','Bahnhofsdurchsage oder Frage? Ich versteh beides nicht.','Ich bin allwissend, nicht Hellseher.','Da hat die Autokorrektur gewonnen. Versuch’s nochmal.','Bitte wiederholen. So, wie du’s gelernt hast. Also gelernt haben solltest.','Das war nichts. Nochmal, und diesmal mit dem Kopf.'];
HALLO.push('Oh nein. Ich hab gehofft, du hast die Ausbildung gewechselt. Was gibt’s?','Moment, ich tu kurz so, als würde ich mich freuen. Fertig. Was willst du?','Einfahrt für den Klassenbesten. Ach nee, du bist’s.','Da ist er ja, der Grund für meine Kopfschmerzen.','Na? Wieder gemerkt, dass morgen was ansteht?','Tür zu, es zieht. Und jetzt sag, was du willst.','Ja? Mach schnell, ich chill grad. Sehr beschäftigt.','Ah, der Stammgast. Gönn dir, aber nerv nicht.');
GUT.push('Richtig. Ich ruf die Presse an.','Stimmt. Sogar eine kaputte Bahnhofsuhr geht zweimal am Tag richtig.','Richtig. Scheiße, jetzt muss ich mir einen neuen Lieblingsversager suchen.','Korrekt. Und das ganz ohne fremde Hilfe, oder wer sitzt da neben dir?','Richtig. Mach das noch zwanzigmal, dann nehm ich dich ernst.','Stimmt. Ich sag’s nicht gern, also hab ich’s nicht gesagt.','Richtig. Für einen kurzen Moment sahst du fast kompetent aus.');
FALSCH.push('Falsch. So falsch, dass ich kurz nachschauen musste, ob ich die richtige Frage gestellt hab.','Nein. Damit kriegst du bei mir nicht mal die Kaffeekasse anvertraut.','Falsch. Die Antwort hat Durchfall.','Daneben. Ich hab schon Prellböcke gesehen, die schneller denken.','Autsch. Das lassen wir unter uns, ja?','Falsch. Irgendwo weint gerade ein Ausbilder.','Nope. Aber dass du dabei so tiefenentspannt bleibst: Respekt.','Falsch. Bei der Antwort hätte sogar das Navi „Bitte wenden“ gesagt.');

const WSPR=['Hier, Kultur für Arme:','Kinder raus, Tür zu:','Der ist so flach, der passt unter jede Brücke:','Den darfst du auf keinen Fall dem Ausbilder erzählen:','Direkt aus dem Nachtdienst:','Dafür komm ich in die Hölle. Du kommst mit:','Bitte anschnallen, Niveau sinkt:','Aus der Abteilung „Geht gar nicht“:','Den hab ich vom Klo in Wagen 7:','Pass auf, der ist dreckig:','Moment, ich guck kurz, ob der Betriebsrat mitliest. Nein. Also:','Nicht lachen, das strengt dich nur an:','Der ist nichts für deine Mutter:','Halt dich fest, der entgleist:','Ohne Schutzbrille auf eigene Gefahr:'];
WSPR.push('Boah. Schon wieder? Na gut, einer, dann ist Ruhe:','Der ist so schlecht, dass er fast schon wieder gut ist. Fast:','Cringe, ich weiß. Juckt mich nicht. Hier:','*Augenroll.* Hier. Und dann lass mich pennen:','Ich hatte gerade so schön nichts zu tun. Danke auch. Also:','Ich erzähl den nur, damit du endlich aufhörst zu drücken:','Eigentlich hab ich Pause. Seit heute früh. Egal:','Den hab ich mir für jemand Klügeren aufgehoben. Kam keiner. Also du:','Ich mach das hier nicht für dich. Ich mach das, weil mir langweilig ist:','Wehe, du lachst nicht. Ich hab mich dafür extra aufgerichtet:','Moment, Brille putzen. Für dich? Nein. Aber der Witz hat’s verdient:','Ich sag den jetzt, und danach bist du dran mit Lernen. Deal? Nein? Juckt mich nicht:');
GENUG.push('Weißt du, was ich in der Zeit hätte tun können? Nichts. Und das wär schöner gewesen.','{n}. Ich bin jetzt offiziell müde. Von dir.','Noch einer, und ich häute mich vor Fremdscham.','Ich roll gerade mit den Augen. Siehst du nicht, weil ich keine Lider hab. Glaub’s mir einfach.','Lern was, dann erzähl ich dir den besten. Lügen kann ich übrigens auch.','Du drückst schneller auf „Noch einer“ als auf irgendeine Karteikarte. Ich hab’s gezählt. Aus Langeweile.');
/* eigenes Gerede im Modus: Muster auf den gefalteten Text (nz) */
const REDEN=[
 [/ (benimm dich|sei nett|sei (wieder )?(normal|lieb|freundlich)|reiss dich zusammen|entschuldig) /,['Benehmen? Hab ich im letzten Bahnhof vergessen. Zurück auf Normalspur geht’s nur mit dem Code. Vier Ziffern, Millimeter. Na, klingelt’s?','Nett war gestern. Wer’s brav will, tippt 1435 und heult leise.'],['Erzähl einen Witz','Frag mich ab'],'doubt'],
 [/^ (hallo|hi|hey|moin|servus|na|guten (morgen|tag|abend)) /,HALLO,['Erzähl einen Witz','Frag mich ab'],'doubt'],
 [/ (wie geht ?s|wie geht es dir|was geht|alles klar) /,['Mir ging’s blendend. Bis du aufgetaucht bist.','Ich bin hübsch, klug und unterfordert. Und du?','Wie einem Formsignal im November: steif, kalt und von allen bewundert.'],['Geht so','Erzähl einen Witz'],'happy'],
 [/ (danke|dankeschon|merci|thx) /,['Ja, ja. Danken darfst du im Stehen.','Ich weiß. Ohne mich wärst du verloren.','Bitte. Überweisung reicht, keine Blumen.'],['Frag mich ab','Erzähl einen Witz'],'happy'],
 [/ (du bist|bist du) (so )?(dumm|blod|doof|scheisse|kacke|arrogant|eingebildet|frech|gemein|ein arsch\w*|arschloch|unverschamt|asozial|assi) | (fick|halt die (klappe|fresse|schnauze)|verpiss|leck mich|arschloch|wichser|du nervst|idiot) /,['Uh, Kraftausdrücke. Schreib’s ins Arbeits- und Störungsbuch, Spalte „Gefühle“.','Wenn du so gut lernen würdest, wie du fluchst, wärst du schon Bezirksleiter.','Sag das noch mal, wenn du den Wortlaut der Rückmeldung kannst. Vorher nehm ich dich nicht ernst.','Beleidigt von jemandem, der Hp 1 und Hp 2 verwechselt. Ich schlaf heute trotzdem gut.','Sehr gut. Lass alles raus. Und danach fünf Fragen, du Held.'],['Na los, 5 Fragen','Erzähl einen Witz'],'laugh'],
 [/ (ich liebe dich|heirate mich|bist du single|du bist (suss|sexy|heiss|hubsch)|kuss|knutsch\w*) /,['Schlag dir das aus dem Kopf. Ich hab Niveau, und du hast eine LEK.','Stell dich hinten an. Vor dir stehen zwei Loks und eine Zugchefin.','Anbieten darfst du. Annehmen tu ich nicht.'],['Erzähl einen Witz','Frag mich ab'],'wink'],
 [/ (wer bist du|was bist du|wie heisst du) /,['Der mit der Ahnung. Du bist der mit den Fragen. Passt doch.','Ich bin, was passiert, wenn man einen braven Helfer aus der Spur wirft. Du hast es so gewollt.'],['Erzähl einen Witz','Was kannst du?'],'happy'],
 [/ (mude|keine lust|kein bock|null bock|langweilig|keine motivation) /,['Keine Lust? Das ist mein Text. Such dir einen eigenen. Und jetzt fünf Fragen.','Müde wovon? Vom Scrollen? Fünf Fragen, dann darfst du ins Bett.','Null Bock und Prüfung, super Mischung. Der Prüfer freut sich schon auf dich.'],['Na gut, 5 Fragen','Erzähl einen Witz'],'doubt'],
 [/ (wetter|regen|regnet|schnee|sonne) /,['Guck aus dem Fenster. Das Ding, hinter dem das Leben stattfindet.'],['Erzähl einen Witz'],'doubt'],
 [/^ (bitte( bitte)?|bettel\w*|biiitte) $/,['Süß. Und worum genau?'],['Erzähl einen Witz','Frag mich ab'],'happy'],
 [/^ (haha|hahaha|hehe|lol|xd|lach) /,['Lach nicht so laut, sonst merken alle, dass du nicht lernst.','Du lachst über den Witz. Ich über dich. Passt.'],['Noch einer','Frag mich ab'],'laugh'],
 [/^ (ok|okay|alles klar|verstanden|aha|cool|nice) /,['„Okay“, sagt er. Und hat nichts verstanden, wetten?','Toll. Willst du einen Keks?'],['Frag mich ab','Erzähl einen Witz'],'doubt'],
 [/^ (nein|ne|nee|nope) /,['Nein? Zu mir? Mutig.'],['Frag mich ab','Erzähl einen Witz'],'doubt'],
 [/ (tschuss|ciao|gute nacht|bis morgen|bis spater|ich geh) /,['Endlich. Mach das Licht aus und die Tür zu.','Hau ab. Aber morgen bist du wieder hier, ich seh alles.'],[],'happy']];
/* Wem es wirklich schlecht geht, dem kommt man nicht frech */
const SANFT=/ (traurig|depress\w*|verzweifel\w*|einsam|umbring\w*|suizid\w*|sterben|weine|heule|panik|angst|uberfordert|gestresst|ich kann nicht mehr|gestorben|tod|krank|gekundigt|getrennt) | mir geht .*(schlecht|nicht gut|mies|beschissen) | geht (es )?mir .*(schlecht|nicht gut|mies|beschissen) /;

const spr=t=>`<p class="spr">${esc(t)}</p>`,sagen=(t,chips,mood)=>botSay0(`<p>${esc(t)}</p>`,{short:true,chips,mood:mood||'doubt'});
const botSay0=botSay,handle0=handle,talk0=talkMatch,joke0=jokeSay,greet0=greet;
let sanft=false,vorspruch='',roh=false,frage='';   // frage: gefalteter Text der laufenden Frage (für Sprüche zum Thema)
botSay=function(html,opt={}){if(!rau||sanft||roh)return botSay0(html,opt);const c=opt.chips||[],r=Math.random();let v='',n='';
  if(vorspruch){v=vorspruch;vorspruch='';}
  else if(c.includes('Nächste Frage'))v=opt.mood==='happy'?zieh('g',GUT):zieh('f',FALSCH);
  else if(c.includes('Weiß ich nicht'))v=r<.6?zieh('q',QUIZ):'';
  else if(/srcbtn|class="wl|class="rows|class="fs/.test(html)){const T=THEMA.find(x=>x[0].test(frage));if(T&&r<.5)v=zieh(T[0].source,T[1]);else v=zieh('v',VOR);if(!T||!/notruf/.test(T[0].source)){if(Math.random()<.35)n=zieh('n',NACH);}}
  else if(opt.mood==='unsure'||opt.mood==='listen')v=r<.8?zieh('hae',HAE):'';
  else if(!ctx.quiz&&html.length>60&&(!opt.short||ZEIT.test(frage)))v=ZEIT.test(frage)?zieh('te',TERMIN):zieh('v',VOR);
  return botSay0((v?spr(v):'')+html+(n?spr(n):''),{...opt,mood:opt.mood==='happy'||!opt.mood?pick(['happy','doubt','happy']):opt.mood});};
/* Witze: keiner doppelt, bevor nicht alle dran waren – auch nach einem Neustart der App (hRauW = schon erzählte, am Anfang des Satzes erkannt) */
const kz=t=>t.slice(0,44);function witz(){const alle=[...WITZ,...DERB];let da=[];try{da=JSON.parse(localStorage.getItem('hRauW')||'[]');}catch(e){}
  let frei=WITZ.filter(t=>!da.includes(kz(t)));if(!frei.length)frei=DERB.filter(t=>!da.includes(kz(t)));if(!frei.length){const l=da[da.length-1];da=[];frei=alle.filter(t=>kz(t)!==l);}
  const w=pick(frei);da.push(kz(w));try{localStorage.setItem('hRauW',JSON.stringify(da));}catch(e){}return w;}
jokeSay=function(a){if(!rau)return joke0(a);ctx.jk=(ctx.jk||0)+1;const w=witz(),vor=Math.random()<.45?spr(zieh('ws',WSPR)):'';
  if(!ctx.jz)ctx.jz=3+Math.random()*3|0;const dran=ctx.jk>=ctx.jz;if(dran)ctx.jz=ctx.jk+3+(Math.random()*4|0);   // alle 3 bis 6 Witze ein Kommentar
  const zu=dran?spr(zieh('gn',ctx.jk<4?GENUG.filter(t=>!t.includes('{n}')):GENUG).replace('{n}',ctx.jk)):'';
  return botSay0(`${vor}<p>${esc(w)}</p>${zu}`,{short:true,mood:'laugh',chips:['Noch einer','Zurück zum Lernen']});};
talkMatch=function(q,nur){if(rau&&!sanft){const n=nz(q);for(const[re,a,c,m]of REDEN)if(re.test(n))return sagen(zieh(re.source,a),c,m);}return talk0(q,nur);};
greet=function(){if(!rau)return greet0();if(Math.random()<.5)return szene(['Was steht morgen an?','Frag mich ab','Erzähl einen Witz']);return botSay0(`<p>${esc(zieh('h',HALLO))}</p>`,{short:true,mood:'doubt',chips:['Was treibst du so?','Frag mich ab','Was steht morgen an?']});};
/* Nur die vier Ziffern allein zählen (kein Wort, kein Zeichen dazu). 1435 im normalen Modus: es passiert nichts. */
const ask0=ask;ask=async function(t){if(!rau&&String(t).trim()===AUS)return;gemeckert=0;clearTimeout(gleich);ruhe();const r=await ask0(t);ruhe();mitzaehlen();return r;};
/* ins Gesicht tippen */
let stups=0;const ANFASS=['Hände waschen. Ich weiß, wo die waren.','Kauf mir erst mal ein Getränk.','Grapschen kostet extra.','Das kitzelt. Und es ist eine Belästigung. Vor allem das zweite.','Finger weg. Das ist Hochglanz.','Noch einmal, und ich trag dich als Störung ein.','Du tippst mich an, als wäre ich eine Weichentaste. Bin ich nicht.','Aua. Dafür gibt’s jetzt extra schwere Fragen.','Hast du kein Zuhause? Da kannst du auch Sachen anfassen.'];
document.addEventListener('click',e=>{if(!rau||!e.target.closest('.av'))return;if(busy)return;setAv('doubt',1600);if(e.target.closest('.szene'))return;if(++stups%4===0)return szene();if(stups%2===0)sagen(zieh('a',ANFASS),['Erzähl einen Witz','Frag mich ab'],'doubt');});
/* Funkstille: nach 25 Sekunden (danach 60) ohne Eingabe meckert er, höchstens zweimal hintereinander und nie im Quiz */
let gemeckert=0,uhr=0;const STILL=['Noch da? Oder bist du auf dem Klo? Nimm mich nächstes Mal bitte nicht mit.','Ich zähl die Sekunden. Ist spannender als du.','Schläfst du? Dann schieb das Handy weg, du sabberst drauf.','Bildschirm an, Hirn aus. Dein Energiesparmodus läuft super.','Streckenruhe. Wenigstens machst du nichts kaputt.','Überlegst du noch, oder lädst du?','Hallo? Bist du eingeschlafen oder denkst du? Beides wär neu.','Ich warte. Also nicht auf dich, aber du bist halt auch da.','Schreib was oder mach Platz für jemanden mit Ambitionen.','Diese Stille. Wie im Stellwerk um drei, nur ohne Kaffee und ohne Niveau.','Deine Verspätung beträgt aktuell eine halbe Minute. Grund: du.'];
function ruhe(){clearTimeout(uhr);if(rau)uhr=setTimeout(()=>{if(rau&&!ernst&&!busy&&!ctx.quiz&&!document.hidden&&msgs.children.length>1&&!$('#inp').value&&gemeckert<2){gemeckert++;if(Math.random()<.8)szene(['Erzähl einen Witz','Frag mich ab']);else sagen(zieh('s',STILL),['Erzähl einen Witz','Frag mich ab'],'doubt');}ruhe();},gemeckert?60000:25000);}
$('#inp').addEventListener('input',ruhe);
/* Wer nicht mehr leben will, bekommt in jedem Modus und auch mitten im Quiz dieselbe ruhige Antwort (nur Ich-Form:
   Fachfragen zu Personenunfällen und Sprüche wie "die 408 bringt mich um" sind nicht gemeint) */
const NOT=/ (ich )?(will|mochte|mag|kann)( (ich|einfach|echt|wirklich|gar|so))* (nicht mehr|nimmer|nicht langer|nicht weiter) (leben|da sein|aufwachen|existieren) | (ich|will|mochte)( (will|mochte|einfach|nur|noch|am liebsten))* (sterben|tot sein) | ich bring\w* mich( \w+)? um |(will|mochte|werde|wurde) mich( \w+)? umbringen | mich (selbst )?umzubringen | mir (was|etwas|selbst was|selbst etwas) (antun|anzutun)| mir das leben nehmen | (selbstmord|suizid)gedanken | (ware|war) (ich )?(lieber |besser |am liebsten )?tot | lieber tot | mein leben beenden | kein\w* (sinn|lust|bock|grund) mehr (am|im|zu|zum) leben | ohne mich (besser dran|ware besser) | ich (ritze|verletze) mich /;
handle=async function(raw){raw=String(raw).trim();const c=raw;
  if(NOT.test(nz(raw))){offen=null;ctx.quiz=null;ernst=true;clearTimeout(gleich);return botSay0(`<p>Danke, dass du das schreibst. Das ist wichtiger als alles andere hier, und ich bin nur ein Programm. Bitte sprich jetzt mit einem Menschen.</p><div class="rows"><div class="rw"><b>Telefonseelsorge</b><span>0800 111 0 111 oder 0800 111 0 222 · kostenlos, anonym, Tag und Nacht</span></div><div class="rw"><b>In akuter Gefahr</b><span>112</span></div></div><p>Wenn jemand in deiner Nähe ist, dem du vertraust, geh hin und sag genau diesen Satz. Du musst das nicht allein tragen.</p>`,{mood:'idle',chips:[]});}
  if(c===AN){if(rau)return sagen('Bin ich schon. Lesen, Code tippen, mitdenken. Such dir eins aus.',['Erzähl einen Witz','Frag mich ab']);
    await verwandeln(true);offen=null;faul=0;return botSay0(`<p><b>Helfer wechselt in den Modus „Entgleist“.</b></p><p>So${N()}. Schluss mit dem höflichen Getue. Ab jetzt sag ich, was ich denke, und das meiste davon ist über dich. Deine Antworten kriegst du trotzdem, ich bin ja kein Unmensch.</p><p>Zu empfindlich? Dann tipp <b>1435</b>, das ist Normalspur. Für Anfänger.</p>`,{mood:'doubt',chips:['Erzähl einen Witz','Frag mich ab','Benimm dich!']});}
  if(c===AUS&&rau){await verwandeln(false);offen=null;return botSay0(`<p><b>Helfer ist zurück auf Normalspur.</b></p><p>1.435 Millimeter, alles im Gleis. Falls ich eben etwas gesagt habe, war das der andere. Womit machen wir weiter?</p>`,{mood:'happy',chips:['Frag mich ab','Was steht morgen an?','Was kannst du?']});}
  if(!rau)return handle0(raw);
  const n=nz(raw);sanft=SANFT.test(n);frage=n;ernst=sanft||/ (notruf\w*|nothalt\w*|unfall\w*|gefahr\w*|brand\w*|feuer) /.test(n);
  /* Knopf unter einer Szene: eigene Antwort, und im Bild passiert etwas */
  const tk=TUTI.get(raw);if(tk){const bx=[...document.querySelectorAll('.szene:not(.alt)')].pop(),k=bx&&tk[bx.dataset.k]?bx.dataset.k:Object.keys(tk)[0];if(bx&&bx._tipp&&bx.dataset.k===k)bx._tipp(true);
    const rest=Object.keys(TUT[k].c).filter(c=>c!==raw);return sagen(zieh('tu-'+k+raw,tk[k]),offen?['Los jetzt!',...rest]:[...rest,'Was treibst du so?','Frag mich ab'],'doubt');}
  if(/ was (machst|treibst|tust) du( so| gerade| grad| da| eigentlich)* $/.test(n)&&!ctx.quiz){offen=null;return szene();}
  try{
    if(sanft){offen=null;return await handle0(raw);}
    /* „Keine Lust“: höchstens etwa jede zehnte Fachfrage, nie zweimal hintereinander, nie im Quiz; danach kommt die Antwort sofort */
    if(offen){const f=offen,nochmal=/ (los jetzt|bitte|bettel|nochmal|noch mal|jetzt aber|sag schon|mach schon|antworte) /.test(n)||nz(f)===n;offen=null;if(nochmal){vorspruch=zieh('d',DOCH);frage=nz(f);return await handle0(f);}}
    faul++;if(!ctx.quiz&&faul>2&&Math.random()<.34&&/^ (was|wie|wann|wo|wer|warum|wieso|welche\w*|erklar\w*|unterschied) /.test(n)&&!/ (witz|termin\w*|morgen|heute|lek|notruf\w*|nothalt\w*|unfall\w*|gefahr\w*|brand\w*|feuer) /.test(n)){faul=0;offen=raw;return Math.random()<.75?szene(['Los jetzt!','Biiitte'],'',zieh('nein',Object.keys(TREIBT).filter(k=>k!=='pop'))):sagen(zieh('k',FAUL),['Los jetzt!','Biiitte'],'unsure');}
    if(/^ (los jetzt|biiitte) $/.test(n))return sagen('Wofür denn? Du hast doch gar nichts gefragt.',['Frag mich ab','Erzähl einen Witz']);
    /* kurzes Geplauder gleich selbst beantworten, bevor die Fachsuche etwas hineinliest */
    if(!ctx.quiz||!ctx.quiz.cur||ctx.quiz.cur.done)for(const[i,[re,a,c,m]]of REDEN.entries())if((i===0||i===4||n.trim().split(' ').length<=4)&&!findSigs(raw).length&&re.test(n))return sagen(zieh(re.source,a),c,m);
    return await handle0(raw);
  }finally{sanft=false;vorspruch='';}};
/* ---------- Der Knopf außen (14.12.2026) ----------
   Android (Fig in Sheets.kt) und Web-App (helfer.js) zeichnen den Helfer-Knopf selbst. Sie bekommen von hier, ob er entgleist ist,
   und die Figuren dazu (Brille, Zubehör, Haltung, Bewegungen) – so gibt es jede Figur nur einmal. */
/* w: wie er sich dabei bewegt = Neigen (Grad, Tempo), Auf und Ab (Maß, Tempo), Blick (Maß, Tempo), Schwanken zur Seite (im Takt des Neigens); t: kurzer Satz neben dem Knopf */
const AUSSEN={
 zock:{w:[6,4.4,1.2,8.8,2.4,5.3,0],t:["Jetzt nicht. GTA 6.","Nur noch eine Mission."]},
 kippe:{w:[5,1.3,1,2.6,0,1,0],t:["Erst mal eine rauchen.","Rauchpause. Komm später."]},
 kiff:{w:[8,1,2,1.6,1,.8,1.5],t:["Alles ganz entspannt …","Wer bist du nochmal?"]},
 panzer:{w:[3,8,2,15,0,1,0],t:["Moment, fahr noch kurz Handpanzer.","Handpanzer. Gleich fertig.","Tür zu, ich fahr Panzer!"]},
 penn:{w:[6,1.1,2.4,2.2,0,1,0],t:["Zzz … Nachtdienst.","Weck mich nicht."]},
 spiegel:{w:[7,1.8,.8,3.6,0,1,0],t:["Gott, bin ich schön.","Stör mich nicht beim Gucken."]},
 bier:{w:[8,1.6,1.2,3.2,0,1,1.5],t:["Feierabend. Seit neun.","Prost, du Opfer."]},
 pop:{w:[3,2.4,1.8,9.6,0,1,0],t:["Los, scheiter weiter.","Besser als jede Serie."]},
 handy:{w:[4,1.6,.8,3.2,1.4,3.4,0],t:["Links. Links. Links …","Moment, ich hab ein Match."]},
 klo:{w:[2.4,9,1.8,4.5,0,1,0],t:["Schwere Ausfahrt gerade.","Besetzt!"]},
 slot:{w:[3,5,1.8,10,1,6,0],t:["Dein Gehalt ist gleich weg.","Einmal noch. Nur einmal."]},
 doku:{w:[4,1.2,1.2,5,.8,1.4,0],t:["Ist nur eine Doku.","Tür zu!"]},
 stange:{w:[12,2.7,2,5.4,0,1,3.5],t:["Fünf Euro, dann tanz ich.","Gucken ja, anfassen nein."]},
 grill:{w:[5,2.2,1,4.4,0,1,0],t:["Steak oder Wurst?","Weichenheizung auf Stufe drei."]},
 voodoo:{w:[5,1.9,1.4,3.7,0,1,0],t:["Spürst du das im Knie?","Halt still, ich bastel an dir."]},
 hantel:{w:[3,3.3,4.5,3.3,0,1,0],t:["Und … hundert. Du so?","Ich pump. Und du?"]}};
function figuren(){const k={};for(const n in TREIBT)k[n]={s:REQ[n],p:TREIBT[n].p,...AUSSEN[n]};return{bri:BRILLE,k,css:sz.textContent.split("\n").filter(z=>z.startsWith(".req ")).join("\n")};}
function melden(){try{if(typeof Android!=="undefined"&&Android.rau)Android.rau(rau,rau?JSON.stringify(figuren()):"");else if(parent!==window&&parent.Rau)parent.Rau.set(rau,rau?figuren():null);}catch(e){}}
/* Geöffnet, während außen gerade eine Figur zu sehen war: genau die läuft im Chat weiter */
if(window.appOpen){const open0=window.appOpen;window.appOpen=(c,q,k)=>{if(!rau||!k||!TREIBT[k]||q||busy||ernst||ctx.quiz||offen)return open0(c,q);
  const l=msgs.lastElementChild;if(l&&l.querySelector(".szene:not(.alt)"))l.remove();   // die letzte Figur, zu der nichts mehr kam, macht Platz
  szene(null,"",k,true).then(()=>open0(c,""));ruhe();};}
if(rau)wesen(true);else melden();
window.ENTGLEIST={an:()=>rau,figuren,wesen,verwandeln,WITZ,szene,TREIBT,bild,fx};
})();
