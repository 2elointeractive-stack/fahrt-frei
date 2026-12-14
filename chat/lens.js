/* Gel-Glaslinse für ALLE Umschalter (Wunsch 09.12.2026: „exakt wie die Tab-Leiste unten“).
   1:1 übertragen aus der App: LensTrack + GelShape (Liquid.kt) und drawLens (TabBar.kt).
   Finger drauf: Linse hebt sich, wird größer (1,14) und vergrößert die Schrift darunter. Wischen: gleitet mit,
   dehnt sich mit dem Schwung, ein Rest-Tropfen zieht als Gel nach. Loslassen: rastet ein, drückt sich (Licht blüht auf),
   erst dann wechselt die Seite (wie die Tab-Leiste: 100 ms nach dem Druck).
   Gilt automatisch für jedes .seg / .l3seg mit .lens und Knöpfen; die Seiten selbst ändern nur die Klasse .on. */
(function(){
const PAD=20,STEP=1000/60;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Bewegung (LensTrack) ---------- */
class Track{constructor(){this.x=0;this.vx=0;this.w=0;this.tx=0;this.tw=0;this.scale=1;this.dragging=false;this.bx=0;this.bvx=0;this.lift=0;this.pressAt=-1;this.pr=[0,0,1,0];this.lo=-1e9;this.hi=1e9;this.amp=.45}
  press(){this.pressAt=performance.now()}
  pressStep(){const p=this.pr;p[0]=0;p[1]=0;p[2]=1;p[3]=0;if(this.pressAt<0)return false;
    const e=(performance.now()-this.pressAt)/1000;if(e>=.75){this.pressAt=-1;return false}
    p[0]=e<.1?Math.sin(e/.1*Math.PI/2):Math.cos(2*Math.PI*(e-.1)/.42)*Math.exp(-(e-.1)*10);
    p[1]=e<.09?1-Math.pow(1-e/.09,2):Math.pow(Math.max(0,1-(e-.09)/.6),1.6);
    p[2]=.3+.85*(1-Math.pow(1-Math.min(1,e/.38),3));
    p[3]=Math.max(0,1-Math.abs(e-.3)/.18);return true}
  /* Zwischenbilder für 90/120-Hz-Anzeigen (wie LensTrack.show in Liquid.kt): gerechnet in 60er-Schritten, gezeigt der Stand dazwischen */
  lies(){return [this.x,this.vx,this.bx,this.w,this.scale,this.lift]}
  setz(a){[this.x,this.vx,this.bx,this.w,this.scale,this.lift]=a}
  show(t){if(!this.neu)this.neu=this.lies();const a=this.alt||this.neu,n=this.neu;t=Math.max(0,Math.min(1,t));this.setz(n.map((v,i)=>a[i]+(v-a[i])*t));this.pressStep()}
  step(){if(this.neu){this.setz(this.neu);this.neu=null}this.alt=this.lies();const k=this.dragging?.32:.085,d=this.dragging?.55:.6;
    this.vx=Math.max(-30,Math.min(30,this.vx*d+(this.tx-this.x)*k));this.x+=this.vx;
    const m=4;if(this.x<this.lo){this.x=this.lo-m*(1-Math.exp(-(this.lo-this.x)/m));if(this.vx<0)this.vx*=.35}if(this.x>this.hi){this.x=this.hi+m*(1-Math.exp(-(this.x-this.hi)/m));if(this.vx>0)this.vx*=.35}
    this.bvx=this.bvx*.6+(this.tx-this.bx)*(.04+.08*(1-this.amp));this.bx+=this.bvx;this.bx=Math.max(this.lo-m,Math.min(this.hi+m,this.bx));
    this.w+=(this.tw-this.w)*.25;
    this.scale+=((this.dragging?1+.14*this.amp:1)-this.scale)*.2;
    const lt=Math.min(1,Math.abs(this.tx-this.x)/30+Math.abs(this.vx)/3+Math.abs(this.tx-this.bx)/45+(this.dragging?1:0));
    this.lift+=(lt-this.lift)*(lt>this.lift?.3:.09);
    const pressing=this.pressStep();
    if(reduce()){this.x=this.bx=this.tx;this.vx=this.bvx=0;this.w=this.tw}
    return pressing||Math.abs(this.tx-this.x)>.05||Math.abs(this.vx)>.05||Math.abs(this.tx-this.bx)>.3||Math.abs(this.bvx)>.05||
      Math.abs(this.tw-this.w)>.3||Math.abs(this.scale-(this.dragging?1+.14*this.amp:1))>.002||this.lift>.003}
  jump(x,w){if(this.neu){this.setz(this.neu);this.neu=null}this.alt=null;this.x=this.tx=this.bx=x;this.bvx=this.vx=0;this.w=this.tw=w}}

/* ---------- Umriss (GelShape): zwei abgerundete Rechtecke, weich vereinigt ---------- */
function gel(aX,aY,aW,aH,aR,hasB,bX,bW,bH,bR,bK,step){aR=Math.min(aR,Math.min(aW,aH)/2);bR=Math.min(bR,Math.min(bW,bH)/2);
  const P=new Path2D();
  if(!hasB){const l=aX-aW/2,t=aY-aH/2;P.roundRect(l,t,aW,aH,aR);return {P,b:{l,t,r:l+aW,bt:t+aH}}}
  const sd=(px,py,cx,cy,w,h,r)=>{const qx=Math.abs(px-cx)-w/2+r,qy=Math.abs(py-cy)-h/2+r;return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r};
  const field=(x,y)=>{const a=sd(x,y,aX,aY,aW,aH,aR),b=sd(x,y,bX,aY,bW,bH,bR);if(bK<=.01)return Math.min(a,b);const hh=Math.max(bK-Math.abs(a-b),0)/bK;return Math.min(a,b)-hh*hh*bK*.25};
  const half=(x,mx)=>{if(field(x,aY)>0)return -1;let lo=0,hi=mx;for(let i=0;i<9;i++){const m=(lo+hi)/2;if(field(x,aY-m)<=0)lo=m;else hi=m}return lo};
  const edge=(xa,xb)=>{let lo=xa,hi=xb;const inLo=field(lo,aY)<=0;for(let i=0;i<10;i++){const m=(lo+hi)/2;if((field(m,aY)<=0)===inLo)lo=m;else hi=m}return (lo+hi)/2};
  let xs=[],hs=[],L=1e9,T=1e9,R=-1e9,B=-1e9;
  const flush=()=>{if(xs.length>=2){P.moveTo(xs[0],aY);for(let i=0;i<xs.length;i++){P.lineTo(xs[i],aY-hs[i]);T=Math.min(T,aY-hs[i])}
      for(let i=xs.length-1;i>=0;i--){P.lineTo(xs[i],aY+hs[i]);B=Math.max(B,aY+hs[i])}P.closePath();L=Math.min(L,xs[0]);R=Math.max(R,xs[xs.length-1])}xs=[];hs=[]};
  const x0=Math.min(aX-aW/2,bX-bW/2)-2,x1=Math.max(aX+aW/2,bX+bW/2)+2,mx=Math.max(aH,bH)/2+bK;let inside=false;
  for(let x=x0;x<=x1;x+=step){const hv=half(x,mx);
    if(hv>=0){if(!inside){xs.push(edge(x-step,x));hs.push(0);inside=true}xs.push(x);hs.push(hv)}
    else if(inside){xs.push(edge(x-step,x));hs.push(0);flush();inside=false}}
  if(inside){xs.push(x1);hs.push(0);flush()}
  return {P,b:{l:L,t:T,r:R,bt:B}}}

/* ---------- Farben ---------- */
function rgb(s){s=(s||'').trim();let m=s.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return [n>>16,n>>8&255,n&255]}
  m=s.match(/^#([0-9a-f]{3})$/i);if(m)return [...m[1]].map(c=>parseInt(c+c,16));
  m=s.match(/rgba?\(([^)]+)\)/);if(m)return m[1].split(',').slice(0,3).map(Number);return [61,111,245]}
const A=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,Math.min(1,a))})`,WH=[255,255,255],BL=[0,0,0];
const isLight=el=>{const t=(el.closest('[data-theme]')||document.body).dataset.theme;return t!=='dark'};

/* ---------- Eine Linse pro Umschalter ---------- */
function attach(seg){if(seg._gel||!seg.querySelector('button')||seg._q)return;/* _q: app-glas.js hat die Linse der App schon angebracht */const L=new Track();seg._gel=L;seg.classList.add('gel');
  const cv=document.createElement('canvas');cv.className='glc';seg.insertBefore(cv,seg.firstChild);const g=cv.getContext('2d');
  const btns=()=>[...seg.querySelectorAll(':scope>button')];
  let cur=null,ready=false,running=false,last=0,acc=0,hov=null,W=0,H=0,dpr=1;
  const ctr=b=>b.offsetLeft+b.offsetWidth/2;
  const nearest=x=>{let best=null,d=1e9;btns().forEach(b=>{const k=Math.abs(ctr(b)-x);if(k<d){d=k;best=b}});return best};
  function size(){const w=seg.clientWidth,h=seg.clientHeight;if(!w||!h)return false;dpr=Math.min(3,devicePixelRatio||1);
    if(w!==W||h!==H){W=w;H=h;cv.style.cssText=`left:${-PAD}px;top:${-PAD}px;width:${w+2*PAD}px;height:${h+2*PAD}px`;cv.width=(w+2*PAD)*dpr;cv.height=(h+2*PAD)*dpr}return true}
  function to(b,jump){if(!b||!size())return;cur=b;L.tx=ctr(b);L.tw=b.offsetWidth;if(jump||!ready||reduce()){L.jump(L.tx,L.tw);ready=true}kick()}
  function kick(){const bs=btns();if(bs.length){L.lo=ctr(bs[0]);L.hi=ctr(bs[bs.length-1])}if(running)return;running=true;last=performance.now();acc=0;requestAnimationFrame(frame)}
  function frame(t){acc=Math.min(acc+(t-last),100);last=t;let moving=true;while(acc>=STEP){moving=L.step();acc-=STEP}L.show(moving||L.dragging?acc/STEP:1);draw();
    if(moving||L.dragging)requestAnimationFrame(frame);else running=false}
  function draw(){if(!size())return;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W+2*PAD,H+2*PAD);g.translate(PAD,PAD);
    const light=isLight(seg),acc=rgb(getComputedStyle(seg).getPropertyValue('--accent')),cs=getComputedStyle(seg),lensEl=seg.querySelector('.lens');
    const padT=parseFloat(cs.paddingTop)||3,sc=L.scale,lift=Math.min(1,L.lift),sq=L.pr[0],st=Math.min(.42*L.amp,Math.abs(L.vx)*.03*L.amp);
    const b0=cur||btns()[0];const lh=b0?b0.offsetHeight:H-2*padT,cy=b0?b0.offsetTop+lh/2:H/2;
    const r0=lensEl?parseFloat(getComputedStyle(lensEl).borderTopLeftRadius)||10:10,rad=Math.max(8,Math.min(r0,lh/2))*sc;
    const aW=L.w*sc*(1+st)*(1+.06*sq),aH=lh*sc*(1-st*.45)*(1-.07*sq),aY=cy-2*lift,dist=Math.abs(L.x-L.bx);
    // Tropfen bleibt über einen dünner werdenden Hals verbunden (vorher riss er ab und schnappte zurück – Glitch 10.12.2026)
    let s;if(dist>.5){const ok=d=>{const f=Math.max(0,1-d/(.87*aW)),bH=aH*(.4+.6*f),bW=Math.max(bH,aW*(.22+.78*f));return d-aW/2-bW/2<=.35*(.29*aH*Math.min(1,d/(.26*aW)))};
      let lo=0,hi=1.2*aW;for(let i=0;i<12;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m}const k=.6*lo,d=dist<=k?dist:k+(lo-k)*Math.tanh((dist-k)/(lo-k));
      const f=Math.max(0,1-d/(.87*aW)),bH=aH*(.4+.6*f),bW=Math.max(bH,aW*(.22+.78*f)),bK=.29*aH*Math.min(1,d/(.26*aW));
      s=gel(L.x,aY,aW,aH,rad,true,L.x+(L.bx<L.x?-d:d),bW,bH,rad,bK,2)}else s=gel(L.x,aY,aW,aH,rad,false,0,0,0,0,0,2);
    // Verläufe/Glanz/Kante an der Linse selbst, nicht am ganzen Umriss – sonst springen sie beim Verschmelzen
    const P=s.P,bx={l:L.x-aW/2,t:aY-aH/2,r:L.x+aW/2,bt:aY+aH/2},bw=bx.r-bx.l,bh=bx.bt-bx.t,pl=L.pr[1],rf=L.pr[2],flash=L.pr[3];
    // Schatten unter dem gehobenen Glas (nur außerhalb der Form)
    if(lift>.01){g.save();const o=new Path2D();o.rect(-PAD,-PAD,W+2*PAD,H+2*PAD);o.addPath(P);g.clip(o,'evenodd');
      g.shadowColor=A(BL,(light?.16:.3)*lift);g.shadowBlur=10*lift*2;g.shadowOffsetY=5*lift;g.fillStyle='#000';g.fill(P);g.restore()}
    // Körper: in Ruhe Akzent-Tönung (bzw. die helle Pille der Umschalter), angehoben klares Milchglas
    g.fillStyle=A(light?WH:WH,(light?.92:.1)*(1-.5*lift));g.fill(P);
    g.fillStyle=A(acc,.14*(1-.3*lift));g.fill(P);   // Designfarbe bleibt beim Gleiten (11.12.2026)
    g.fillStyle=A(WH,(light?.42:.09)*lift);g.fill(P);
    // Glanz von oben
    let lg=g.createLinearGradient(0,bx.t,0,bx.bt);lg.addColorStop(0,A(WH,.22));lg.addColorStop(.45,A(WH,0));lg.addColorStop(1,A(WH,.12));
    g.globalAlpha=Math.min(1,.6+.4*lift+.5*flash*pl);g.fillStyle=lg;g.fill(P);g.globalAlpha=1;
    // Licht: beim Gleiten in Bewegungsrichtung, beim Drücken blüht es auf
    const spd=Math.max(-1,Math.min(1,L.vx/(3.5*Math.max(1,bw)/60))),gl=.2*lift*Math.abs(spd)+.8*pl;
    if(gl>.004){const k=pl>0?rf:1,c0=light?acc:WH,c1=light?acc:[234,244,255];
      g.save();g.clip(P);g.translate(L.x+spd*bw*.25,(bx.t+bx.bt)/2-bh*.1);g.scale(Math.max(1,bw*.5*k),Math.max(1,bh*.6*k));
      const rg=g.createRadialGradient(0,0,0,0,0,1);rg.addColorStop(0,A(c0,light?.35:.9));rg.addColorStop(.45,A(c1,light?.14:.35));rg.addColorStop(1,A(c0,0));
      g.globalAlpha=Math.min(1,gl);g.fillStyle=rg;g.fillRect(-2,-2,4,4);g.restore();g.globalAlpha=1}
    // Lichtkante: in Ruhe feiner Akzent-Ring, angehoben helle Glaskante (oben links / unten rechts heller)
    g.lineJoin='round';
    g.lineWidth=1;g.strokeStyle=A(acc,.28*(1-.45*lift));g.stroke(P);
    const eg=g.createLinearGradient(bx.l,bx.t,bx.l+bw*.25,bx.bt);eg.addColorStop(0,A(WH,light?1:.98));eg.addColorStop(.38,A(WH,.35));eg.addColorStop(.62,A(WH,.31));eg.addColorStop(1,A(WH,.88));
    g.globalAlpha=Math.min(1,(light?.55:.4)*(1-lift)+lift*Math.min(1,.75+.3*lift)+.3*flash*pl);g.lineWidth=1.4+flash*pl;g.strokeStyle=eg;g.stroke(P);g.globalAlpha=1;
    // Schrift: unter der Linse vergrößert (Lupe) und mit dem Glas leicht angehoben
    btns().forEach(b=>{const f=Math.max(0,1-Math.abs(ctr(b)-L.x)/Math.max(1,L.w*.9)),z=1+(sc-1)*f,ty=-2*lift*f;
      b.style.transform=f>0&&(z>1.001||ty<-.05)?`translateY(${ty}px) scale(${z})`:'';b.classList.toggle('hov',!!hov&&b===hov&&b!==cur)})}

  // Von außen: Klasse .on wechselt → Linse gleitet hin
  const sync=jump=>{const b=seg.querySelector(':scope>button.on');if(b&&b!==cur)to(b,jump)};
  new MutationObserver(()=>sync(false)).observe(seg,{subtree:true,attributes:true,attributeFilter:['class']});
  new ResizeObserver(()=>{W=H=0;if(cur&&size()){L.jump(ctr(cur),cur.offsetWidth);draw()}else sync(true)}).observe(seg);
  requestAnimationFrame(()=>sync(true));

  // Finger
  let x0=0,moved=false,pid=-1,ours=false;
  const lx=e=>e.clientX-seg.getBoundingClientRect().left;
  seg.addEventListener('pointerdown',e=>{if(e.button>0||!size())return;pid=e.pointerId;x0=e.clientX;moved=false;
    try{seg.setPointerCapture(pid)}catch(_){}L.dragging=true;L.tx=Math.max(0,Math.min(W,lx(e)));hov=nearest(L.tx);L.tw=hov?hov.offsetWidth:L.tw;kick()});
  seg.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;if(Math.abs(e.clientX-x0)>6)moved=true;
    L.tx=Math.max(-8,Math.min(W+8,lx(e)));const n=nearest(L.tx);if(n&&n!==hov){hov=n;L.tw=n.offsetWidth;if(moved&&navigator.vibrate)try{navigator.vibrate(4)}catch(_){}}kick()});
  const end=(e,ok)=>{if(e.pointerId!==pid)return;pid=-1;L.dragging=false;const n=hov;hov=null;
    if(!ok||!n||n.disabled){to(cur||n,false);return}
    L.tx=ctr(n);L.tw=n.offsetWidth;L.press();kick();
    // erst drücken, dann wechseln (wie die Tab-Leiste)
    setTimeout(()=>{if(n.classList.contains('on')&&n===cur){to(n);return}ours=true;n.click();ours=false;if(!n.classList.contains('on'))to(cur||n)},moved?140:100)};
  seg.addEventListener('pointerup',e=>end(e,true));seg.addEventListener('pointercancel',e=>end(e,false));
  // Die echten Klicks des Browsers übernimmt end() (verzögert) – Tastatur (Enter) geht direkt durch
  seg.addEventListener('click',e=>{if(ours||e.detail===0)return;e.stopImmediatePropagation();e.preventDefault()},true);
  seg.addEventListener('keydown',e=>{const bs=btns(),i=bs.indexOf(document.activeElement);if(i<0)return;
    const j=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:-1;if(j<0||j>=bs.length)return;e.preventDefault();bs[j].focus();ours=true;bs[j].click();ours=false;L.press()});
}
const scan=root=>{(root.matches&&root.matches('.seg,.l3seg')?[root]:[]).concat([...(root.querySelectorAll?root.querySelectorAll('.seg,.l3seg'):[])]).forEach(s=>{if(s.querySelector(':scope>.lens,:scope>.slide'))attach(s)})};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>n.nodeType===1&&scan(n)))).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>scan(document));else scan(document);
window.GelLens={attach};

/* ---------- Gel-Druck für Flächen und Knöpfe (wie LiquidPress der App) ----------
   Drauf: Fläche hebt sich, wölbt sich auf (kleine mehr, große weniger) und folgt dem Finger ein Stück wie Gel.
   Los: federt zurück und staucht sich kurz (gleiche Kurve wie die Linse). Nur transform → läuft auf der Grafikkarte. */
const PSEL='.row,.drow,.gcard,.btn,.kpill,.kb,.kx,.press,.ib3,.l3new,.meb,.l3arch,.kav,.mem,.ginfo button,.chip,.card,.doc,.res,.hit,.opt';
let P=null;
function pressStart(e){if(e.button>0||reduce())return;const el=e.target.closest(PSEL);if(!el||el.closest('.gel')||el.disabled)return;
  const r=el.getBoundingClientRect();if(r.width<8)return;
  const big=Math.max(r.width,r.height),st={el,cx:r.left+r.width/2,cy:r.top+r.height/2,max:Math.min(5,big*.045),
    target:1+Math.min(.12,7/big),q:Math.min(1,60/big),ox:0,oy:0,vx:0,vy:0,tx:0,ty:0,s:1,lift:0,down:true,rel:-1,x0:e.clientX,y0:e.clientY,base:el.style.transform,tr:el.style.transition};
  const old=el._gp;if(old){st.ox=old.ox;st.oy=old.oy;st.s=old.s;st.base=old.base;st.tr=old.tr;old.dead=true}
  el.style.transition=(st.tr?st.tr+',':'')+'transform 0s';
  el._gp=st;P=st;follow(st,e.clientX,e.clientY);loop(st)}
function follow(st,x,y){const m=st.max,dx=(x-st.cx)*.16,dy=(y-st.cy)*.16;st.tx=m*Math.tanh(dx/Math.max(.1,m));st.ty=m*Math.tanh(dy/Math.max(.1,m))}
function loop(st){let last=performance.now(),acc=0;
  const f=t=>{if(st.dead)return;acc=Math.min(acc+(t-last),100);last=t;let mv=true;while(acc>=STEP){mv=pstep(st);acc-=STEP}papply(st);
    if(mv||st.down)requestAnimationFrame(f);else{st.el.style.transform=st.base;st.el.style.transition=st.tr;st.el.style.zIndex='';if(st.el._gp===st)st.el._gp=null}};
  requestAnimationFrame(f)}
function pstep(st){const k=st.down?.32:.085,d=st.down?.55:.6,tx=st.down?st.tx:0,ty=st.down?st.ty:0;
  st.vx=st.vx*d+(tx-st.ox)*k;st.ox+=st.vx;st.vy=st.vy*d+(ty-st.oy)*k;st.oy+=st.vy;
  const ts=st.down?st.target:1;st.s+=(ts-st.s)*(st.down?.2:.16);
  const lt=st.down?1:Math.min(1,(Math.abs(st.ox)+Math.abs(st.oy))/4);st.lift+=(lt-st.lift)*(lt>st.lift?.3:.09);
  st.sq=0;let sqz=false;if(st.rel>=0){const e=(performance.now()-st.rel)/1000;if(e>=.75)st.rel=-1;else{sqz=true;st.sq=e<.1?Math.sin(e/.1*Math.PI/2):Math.cos(2*Math.PI*(e-.1)/.42)*Math.exp(-(e-.1)*10)*Math.min(1,(.75-e)/.25)}}
  return sqz||Math.abs(st.ox)>.05||Math.abs(st.oy)>.05||Math.abs(st.vx)>.02||Math.abs(st.vy)>.02||Math.abs(st.s-ts)>.001||st.lift>.003}
function papply(st){const sx0=Math.min(.06,Math.abs(st.vx)*.02),sy0=Math.min(.06,Math.abs(st.vy)*.02);
  const sx=st.s*(1+sx0-.45*sy0)*(1+.05*st.q*st.sq),sy=st.s*(1+sy0-.45*sx0)*(1-.06*st.q*st.sq);
  st.el.style.transform=`translate(${st.ox.toFixed(2)}px,${(st.oy-1.5*st.lift).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)}) ${st.base||''}`;
  st.el.style.zIndex=st.lift>.02?'2':''}
function pressEnd(ok){if(!P)return;P.down=false;P.rel=ok?performance.now():-1;P=null}
document.addEventListener('pointerdown',pressStart,{passive:true});
document.addEventListener('pointermove',e=>{if(!P)return;if(Math.hypot(e.clientX-P.x0,e.clientY-P.y0)>10){pressEnd(false);return}follow(P,e.clientX,e.clientY)},{passive:true});
document.addEventListener('pointerup',()=>pressEnd(true),{passive:true});
document.addEventListener('pointercancel',()=>pressEnd(false),{passive:true});
})();
