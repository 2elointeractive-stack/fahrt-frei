/* Chat-Aussehen (Vorschau chat-blasen2 + chat-hintergruende, abgenommen 09.12.2026):
   18 Hintergründe, eigene Blasenfarbe, alle Bewegungen wie die Glaslinse der Tab-Leiste (TabBar.kt / Liquid.kt). */
(function(){
const dk=()=>document.body.dataset.theme==='dark';
const enc=s=>"url('data:image/svg+xml,"+encodeURIComponent(s).replace(/'/g,'%27')+"')";
const svg=(w,h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+body+'</svg>';
const INK=()=>dk()?{ink:'#9aa8c4',a:.16}:{ink:'#5b6b8a',a:.18};

/* ---------- Hintergründe (Reihenfolge = gespeicherte Nummer, 0–3 wie bisher) ---------- */
window.WALLS=[
 {n:'Standard',c:m=>'none'},
 {n:'Gleisplan',c:m=>enc(svg(120,120,'<g fill="none" stroke="'+m.ink+'" stroke-opacity="'+m.a+'" stroke-width="1.4"><path d="M0 30h46l24 24h50M0 90h30l30-30M70 120V84l18-18"/><circle cx="46" cy="30" r="2.5"/><circle cx="88" cy="66" r="2.5"/></g>'))},
 {n:'Punkte',c:m=>'radial-gradient('+(dk()?'rgba(255,255,255,.10)':'rgba(21,33,58,.12)')+' 1.2px,transparent 1.4px) 0 0/18px 18px'},
 {n:'Stelltisch',c:m=>enc(svg(200,140,'<rect width="200" height="140" fill="'+(dk()?'#0d1512':'#e7ede9')+'"/><g fill="none" stroke-width="3"><path d="M0 40h70l30 30h100" stroke="'+m.ink+'" stroke-opacity=".22"/><path d="M0 70h200" stroke="#ffd25a" stroke-opacity=".45"/><path d="M0 110h120l30-40" stroke="'+m.ink+'" stroke-opacity=".22"/></g><circle cx="170" cy="64" r="3" fill="#3ddc97" opacity=".7"/>'))},
 {n:'Nordlicht',c:m=>dk()?'radial-gradient(60% 40% at 20% 15%,rgba(40,230,170,.35),transparent),radial-gradient(50% 40% at 85% 45%,rgba(150,90,255,.32),transparent),#071622':'radial-gradient(60% 40% at 20% 15%,rgba(40,230,170,.30),transparent),radial-gradient(50% 40% at 85% 45%,rgba(150,90,255,.25),transparent),#eef6f4'},
 ];
/* Neuer Satz (Vorschau chat-hintergruende4.html, Auswahl des Nutzers 12.12.2026) – Bilder aus chat-walls4.js, hell/dunkel,
   Glas/Seide/Papierschnitt/Lernmuster in den Farben des App-Designs. Nordlicht steht still (keine Bewegung mehr). */
const PICK=['Abendmeer','Tiefsee','Dünen','Galaxie','Glas','Seide','Papierschnitt','Bauhaus','Botanik','Lernmuster'];
const hex=c=>{const x=document.createElement('canvas').getContext('2d');x.fillStyle='#000';x.fillStyle=String(c||'').trim()||'#7aa2ff';const v=x.fillStyle;return v[0]==='#'?v:'#7aa2ff'};
const acc=()=>{const cs=getComputedStyle(document.body),a=hex(cs.getPropertyValue('--accent')),g=cs.getPropertyValue('--accent-grad').match(/#[0-9a-f]{3,8}|rgba?\([^)]*\)/gi);return [a,g&&g.length>1?hex(g[g.length-1]):a]};
const wcache={};
if(window.W4)PICK.forEach(n=>{const w=W4.ALL.find(x=>x.n===n);if(w)WALLS.push({n,c:()=>{const [A,B]=acc(),k=n+dk()+(w.acc?A+B:'');return wcache[k]||(wcache[k]=W4.css(w,dk(),A,B))}})});
/* Gespeicherte Nummern aus dem alten Satz (18 Stück) auf den neuen umstellen – einmalig, prefs.wv=2 */
const OLD2NEW={0:'Standard',1:'Gleisplan',2:'Punkte',3:'Seide',4:'Gleisplan',5:'Gleisplan',6:'Stelltisch',7:'Punkte',8:'Galaxie',9:'Abendmeer',10:'Seide',11:'Lernmuster',12:'Bauhaus',13:'Glas',14:'Seide',15:'Nordlicht',16:'Abendmeer',17:'Lernmuster'};
window.migWall=()=>{if(typeof prefs==='undefined'||!prefs||prefs.wv===2)return;const i=Math.max(0,WALLS.findIndex(w=>w.n===OLD2NEW[prefs.wall|0]));prefs.wall=i;prefs.wv=2};
window.wallCss=i=>{migWall();const w=WALLS[i]||WALLS[0];return w.c(INK())+(w.cover?' center/cover':'')};
window.paintWall=(el,i)=>{el.className='wall';el.style.background=wallCss(i)};

/* ---------- Farbe der eigenen Blasen (-1 = wie das App-Design) ---------- */
window.OWNC=[{n:'Design'},{n:'Blau',c:'61,111,245'},{n:'Türkis',c:'18,160,180'},{n:'Grün',c:'28,150,95'},{n:'Orange',c:'235,115,35'},{n:'Pink',c:'225,65,125'},{n:'Lila',c:'125,80,225'},{n:'Graphit',c:'62,70,88'},
 {n:'Story',g:['#ff8f3d','#ff4f7b','#9b4dff'],c:'255,79,123'},{n:'Nordlicht',g:['#14b98a','#3478f0','#8a5cf5'],c:'52,120,240'},{n:'Sonne',g:['#ffb43d','#ff6a3d'],c:'255,106,61'}];
window.ownCss=o=>o.g?'linear-gradient(135deg,'+o.g.join(',')+')':o.c?'rgb('+o.c+')':'var(--accent-grad)';
window.paintOwn=()=>{const o=OWNC[(prefs.bub|0)]||OWNC[0],s=document.body.style;document.body.classList.toggle('own',!!o.c);
 if(o.c){s.setProperty('--own',ownCss(o));s.setProperty('--ownrgb',o.c)}};

const _ap=applyPrefs;applyPrefs=function(){migWall();_ap();paintWall($('wall'),prefs.wall|0);paintOwn()};
const _cs=chatSettings;chatSettings=function(){migWall();return _cs.apply(this,arguments)};
// Design gewechselt (hell/dunkel oder Akzentfarbe): Hintergrund neu malen
new MutationObserver(()=>{if(cur)paintWall($('wall'),prefs.wall|0)}).observe(document.body,{attributes:true,attributeFilter:['data-theme','style']});
// (Nordlicht bewegte sich früher alle 66 ms – Wunsch 12.12.2026: Hintergründe stehen still)

/* ---------- Bewegung wie die Glaslinse der Tab-Leiste ---------- */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute"><filter id="gelf" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="bl"/><feColorMatrix in="bl" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>');
const STEP=1000/60;
/* Blase kommt als Gel-Linse: Feder, Dehnung mit Schwung, nachziehender Tropfen, Landen */
function lensArrive(b,side,done){
 const host=$('cbody'),w=b.closest('.m');if(!w||!b.isConnected){done&&done();return}
 const W=b.offsetWidth,H=b.offsetHeight,cs=getComputedStyle(b),bg=cs.backgroundImage!=='none'?cs.backgroundImage:cs.backgroundColor;
 const pos=()=>{const hr=host.getBoundingClientRect(),r=w.getBoundingClientRect();return [r.left-hr.left+host.scrollLeft+b.offsetLeft,r.top-hr.top+host.scrollTop+b.offsetTop]};
 const gel=document.createElement('div');gel.style.cssText='position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;filter:url(#gelf);z-index:0';
 const body=document.createElement('div'),drop=document.createElement('div');[body,drop].forEach(d=>{d.style.cssText='position:absolute;border-radius:'+Math.min(19,H/2)+'px;background:'+bg;gel.appendChild(d)});
 host.appendChild(gel);b.style.background='transparent';b.style.boxShadow='none';w.style.zIndex=2;
 let x=side*120,vx=0,bx=side*150,bvx=0,last=performance.now(),acc=0;
 const end=()=>{gel.remove();b.style.background='';b.style.boxShadow='';b.style.transform='';w.style.zIndex=''};
 (function fr(now){if(!b.isConnected){end();done&&done();return}
  acc=Math.min(acc+(now-last),100);last=now;while(acc>=STEP){vx=vx*.74+(0-x)*.11;x+=vx;bvx=bvx*.6+(0-bx)*.04;bx+=bvx;acc-=STEP}
  const [L0,T0]=pos(),st=Math.min(.3,Math.abs(vx)*.03),aW=W*(1+st),aH=H*(1-st*.45);
  body.style.cssText+=';width:'+aW+'px;height:'+aH+'px;left:'+(L0+x-(aW-W)/2)+'px;top:'+(T0+(H-aH)/2)+'px';
  const dist=Math.abs(x-bx),f=Math.max(0,1-dist/(.87*aW)),dH=aH*(.4+.6*f),dW=Math.max(dH,aW*(.22+.78*f));
  drop.style.cssText+=';width:'+dW+'px;height:'+dH+'px;left:'+(L0+W/2+bx-dW/2)+'px;top:'+(T0+(H-dH)/2)+'px;opacity:'+(dist>.5?1:0);
  b.style.transform='translateX('+x.toFixed(2)+'px) scale('+(1+st*.25).toFixed(4)+','+(1-st*.12).toFixed(4)+')';
  if(Math.abs(x)>.05||Math.abs(vx)>.05||Math.abs(bx)>.3||Math.abs(bvx)>.05)requestAnimationFrame(fr);else{end();landPress(b,done)}})(last)}
/* Alles andere: gleiche Feder, Dehnung in Laufrichtung, Landen mit Nachwippen */
function lensMove(el,{x=0,y=0,s0=1,fade=true,press=true,done}={}){if(!el){done&&done();return}let vx=0,vy=0,s=s0,vs=0,last=performance.now(),acc=0;const t0=last;
 (function fr(now){if(!el.isConnected){done&&done();return}acc=Math.min(acc+(now-last),100);last=now;
  while(acc>=STEP){vx=vx*.74+(0-x)*.11;x+=vx;vy=vy*.74+(0-y)*.11;y+=vy;vs=vs*.74+(1-s)*.11;s+=vs;acc-=STEP}
  const v=Math.hypot(vx,vy),st=Math.min(.3,v*.03),hz=Math.abs(vx)>=Math.abs(vy),sx=s*(hz?1+st:1-st*.45),sy=s*(hz?1-st*.45:1+st);
  el.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+sx.toFixed(4)+','+sy.toFixed(4)+')';
  if(fade)el.style.opacity=Math.min(1,(now-t0)/140);
  if(Math.abs(x)>.05||Math.abs(y)>.05||v>.05||Math.abs(1-s)>.002||Math.abs(vs)>.002)requestAnimationFrame(fr);
  else{el.style.transform='';el.style.opacity='';if(press)landPress(el,done);else done&&done()}})(t0)}
/* Landen = derselbe Druck wie beim Loslassen der Linse (pressStep in Liquid.kt), ohne Lichtwelle */
function landPress(b,done){if(!b||!b.isConnected){done&&done();return}if(b._lp)cancelAnimationFrame(b._lp);const t0=performance.now();
 (function fr(now){const e=(now-t0)/1000;if(e>=.75||!b.isConnected){b.style.transform='';b._lp=0;done&&done();return}
  const sq=e<.1?Math.sin(e/.1*Math.PI/2):Math.cos(2*Math.PI*(e-.1)/.34)*Math.exp(-(e-.1)*7.5);
  b.style.transform='scale('+(1+.06*sq).toFixed(4)+','+(1-.07*sq).toFixed(4)+')';b._lp=requestAnimationFrame(fr)})(t0)}
window.lensArrive=lensArrive;window.lensMove=lensMove;window.landPress=landPress;
if(calm)return;

/* Neue Nachricht (eigene von rechts, fremde von links) */
const _push=push;push=function(m,c=cur){_push(m,c);if(c!==cur||shown!=='pChat'||!m.id)return;
 const w=$('cbody').querySelector('.m[data-id="'+m.id+'"]');if(!w)return;w.style.animation='none';w._busy=1;
 const side=m.f===0?1:-1,b=w.querySelector('.bub:not(.big):not(.photo)'),fin=()=>{w._busy=0;if(w._again){const n=w._again;w._again=null;_refresh(n)}};
 if(b)lensArrive(b,side,fin);else lensMove(w.querySelector('.col')||w,{x:side*120,done:fin})};
/* Während die Linse fliegt, nicht neu aufbauen (Häkchen kommen danach) */
const _refresh=refresh;refresh=function(m){const el=$('cbody').querySelector('.m[data-id="'+m.id+'"]');if(el&&el._busy){el._again=m;return}_refresh(m)};
/* "schreibt …" gleitet herein */
const _st=showTyping;showTyping=function(on){_st(on);const t=$('cbody').querySelector('.typing');if(on&&t&&!t._in){t._in=1;t.style.animation='none';t.querySelectorAll('i').forEach(i=>i.style.animation='');lensMove(t,{x:-110})}};
/* Reaktion springt aus der Blase */
const _sr=setReact;setReact=function(m,e,only){_sr(m,e,only);const r=$('cbody').querySelector('.m[data-id="'+m.id+'"] .reacts');if(r&&r.children.length)lensMove(r,{y:8,s0:.4})};
/* Hinweis unten */
const _to=toast;toast=function(s){const t=$('toast'),was=t.classList.contains('on');_to(s);if(!was){t.style.transition='opacity .25s';lensMove(t,{y:46,s0:.7,fade:false,done:()=>t.style.transition=''})}};
/* Menü beim Gedrückthalten: Reaktionsleiste und Liste wachsen als Tropfen aus der Blase */
const _oc=openCtx;openCtx=function(m,w){_oc(m,w);const ctx=$('ctx');if(!ctx._w)return;ctx.classList.add('lensy');
 const R=w.querySelector('.col').getBoundingClientRect(),cx=R.left+R.width/2,cy=R.top+R.height/2;
 const from=el=>{const r=el.getBoundingClientRect();return {x:cx-(r.left+r.width/2),y:cy-(r.top+r.height/2)}};
 const rb=ctx.querySelector('.rbar'),mn=ctx.querySelector('.menu');
 if(rb&&rb.style.display!=='none'){lensMove(rb,{...from(rb),s0:.18});[...rb.children].forEach((x,i)=>{x.style.animation='none';x.style.opacity=0;setTimeout(()=>lensMove(x,{y:10,s0:.5}),140+i*35)})}
 if(mn)lensMove(mn,{...from(mn),s0:.18})};
const _cc=closeCtx;closeCtx=function(fast){const ctx=$('ctx'),w=ctx._w,on=ctx.classList.contains('on');_cc(fast);
 if(w&&on&&!fast)setTimeout(()=>landPress(w.querySelector('.bub,.kc,.poll,.quiz')||w.querySelector('.col')),310)};
/* Knöpfe: beim Loslassen wippen wie die Linse (keine Lichtwelle) */
const PRESS='.act,.fb,.hbtn,.bk,.chipb,.down,.reacts button,.btn,.rbar button,.ib';
// Nicht doppelt: Knöpfe, die schon den Gel-Druck aus lens.js haben (el._gp), bekommen kein zweites Wippen –
// sonst schreiben zwei Federn gleichzeitig auf transform und der Knopf zittert (Fehler 10.12.2026)
document.addEventListener('pointerup',e=>{const el=e.target.closest&&e.target.closest(PRESS);if(!el||el._gp||el.closest('.gel')||el.classList.contains('rec')||el.disabled)return;landPress(el)},true);
})();
