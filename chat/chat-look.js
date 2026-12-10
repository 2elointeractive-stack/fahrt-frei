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
 {n:'Farbe',c:m=>'linear-gradient(180deg,rgba(61,111,245,.14),rgba(52,199,123,.10))'},
 {n:'Fahrplan',c:m=>enc(svg(160,160,'<g stroke="'+m.ink+'" stroke-opacity="'+(m.a*.7)+'" stroke-width="1"><path d="M0 .5h160M0 40.5h160M0 80.5h160M0 120.5h160M.5 0v160M80.5 0v160"/></g><g fill="none" stroke="'+m.ink+'" stroke-opacity="'+(m.a*1.6)+'" stroke-width="1.6"><path d="M0 150L70 10M60 160L150 0M120 160L160 90"/></g>'))},
 {n:'Signale',c:m=>enc(svg(110,110,'<g opacity="'+(m.a*2.6)+'"><rect x="14" y="12" width="12" height="22" rx="3" fill="none" stroke="'+m.ink+'" stroke-width="1.4"/><circle cx="20" cy="18" r="2.6" fill="#3ddc97"/><circle cx="20" cy="27" r="2.6" fill="none" stroke="'+m.ink+'"/><path d="M20 34v14" stroke="'+m.ink+'" stroke-width="1.4"/><rect x="70" y="62" width="12" height="22" rx="3" fill="none" stroke="'+m.ink+'" stroke-width="1.4"/><circle cx="76" cy="68" r="2.6" fill="#ff6b6b"/><circle cx="76" cy="77" r="2.6" fill="#ffc845"/><path d="M76 84v14" stroke="'+m.ink+'" stroke-width="1.4"/></g>'))},
 {n:'Stelltisch',c:m=>enc(svg(200,140,'<rect width="200" height="140" fill="'+(dk()?'#0d1512':'#e7ede9')+'"/><g fill="none" stroke-width="3"><path d="M0 40h70l30 30h100" stroke="'+m.ink+'" stroke-opacity=".22"/><path d="M0 70h200" stroke="#ffd25a" stroke-opacity=".45"/><path d="M0 110h120l30-40" stroke="'+m.ink+'" stroke-opacity=".22"/></g><circle cx="170" cy="64" r="3" fill="#3ddc97" opacity=".7"/>'))},
 {n:'Kariert',c:m=>{const l=dk()?'rgba(255,255,255,.06)':'rgba(61,111,245,.10)';return 'linear-gradient('+l+' 1px,transparent 1px) 0 0/20px 20px,linear-gradient(90deg,'+l+' 1px,transparent 1px) 0 0/20px 20px'}},
 {n:'Sternenhimmel',c:m=>enc(svg(140,140,'<rect width="140" height="140" fill="#0a1430"/>'+[[12,20,1.2],[60,8,.8],[100,30,1.4],[30,70,.9],[80,60,1.1],[125,90,.8],[50,115,1.3],[100,125,.9],[15,100,.7],[70,95,.6]].map(s=>'<circle cx="'+s[0]+'" cy="'+s[1]+'" r="'+s[2]+'" fill="#fff" opacity="'+(.4+s[2]*.3)+'"/>').join('')+'<path d="M108 52l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#ffe9a8" opacity=".85"/>'))},
 {n:'Abendrot',c:m=>dk()?'linear-gradient(170deg,#3a1d3f,#1d1838 55%,#0d1226)':'linear-gradient(170deg,#ffd9c2,#f3d6f5 55%,#e4e6ff)'},
 {n:'Story',c:m=>dk()?'linear-gradient(160deg,#5a2a10,#5a1838 45%,#3a1660)':'linear-gradient(160deg,#ffcf9e,#ffb1c8 45%,#d9b8ff)'},
 {n:'Doodles',c:m=>enc(svg(170,170,'<g fill="none" stroke="'+m.ink+'" stroke-opacity="'+(m.a*1.7)+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
   '<rect x="12" y="16" width="34" height="20" rx="5"/><path d="M18 22h8M30 22h8M12 30h34"/><circle cx="20" cy="40" r="3"/><circle cx="38" cy="40" r="3"/>'+
   '<path d="M110 22c-4-6-13-3-11 4 2 5 11 10 11 10s9-5 11-10c2-7-7-10-11-4z"/><path d="M72 70l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M140 80l-8 14h8l-6 14"/>'+
   '<path d="M20 110h22v24H20zM31 110v24M20 116h9"/><circle cx="95" cy="130" r="11"/><path d="M90 128h.5M100 128h.5M90 134c3 3 7 3 10 0"/>'+
   '<path d="M150 140c5 0 8 4 8 8M146 150c-2 4 2 8 6 8"/><path d="M60 155q6-8 12 0t12 0"/></g>'))},
 {n:'Konfetti',c:m=>enc(svg(150,150,[['#ff9f5a',20,18,25],['#ff4f7b',90,12,-30],['#a54dff',130,50,60],['#3dd6a0',40,70,10],['#3d8bff',100,90,-45],['#ffc845',15,125,35],['#ff4f7b',70,135,80],['#3dd6a0',135,125,-15]].map(c=>'<rect x="'+c[1]+'" y="'+c[2]+'" width="9" height="4" rx="2" fill="'+c[0]+'" opacity="'+(dk()?.55:.7)+'" transform="rotate('+c[3]+' '+c[1]+' '+c[2]+')"/>').join('')+'<circle cx="60" cy="35" r="2.5" fill="#ffc845" opacity=".6"/><circle cx="120" cy="20" r="2" fill="#3d8bff" opacity=".6"/><circle cx="45" cy="105" r="2.5" fill="#a54dff" opacity=".6"/>'))},
 {n:'Seifenblasen',c:m=>enc(svg(220,220,'<g opacity="'+(dk()?.22:.45)+'"><circle cx="40" cy="50" r="34" fill="#ffb1c8"/><circle cx="160" cy="40" r="22" fill="#b8d4ff"/><circle cx="120" cy="140" r="44" fill="#c8f2dc"/><circle cx="30" cy="180" r="20" fill="#e3c8ff"/><circle cx="200" cy="200" r="16" fill="#ffe0a8"/></g>'))},
 {n:'Wellen',c:m=>enc(svg(120,40,'<path d="M0 20q15-14 30 0t30 0 30 0 30 0" fill="none" stroke="'+m.ink+'" stroke-opacity="'+m.a+'" stroke-width="1.4"/>'))},
 {n:'Nordlicht',anim:1,c:m=>dk()?'radial-gradient(60% 40% at 20% 15%,rgba(40,230,170,.35),transparent),radial-gradient(50% 40% at 85% 45%,rgba(150,90,255,.32),transparent),#071622':'radial-gradient(60% 40% at 20% 15%,rgba(40,230,170,.30),transparent),radial-gradient(50% 40% at 85% 45%,rgba(150,90,255,.25),transparent),#eef6f4'},
 {n:'Retro',cover:1,c:m=>enc(svg(380,790,'<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf5c"/><stop offset="1" stop-color="#ff4f7b"/></linearGradient></defs><rect width="380" height="790" fill="'+(dk()?'#1a0f2e':'#fde9f2')+'"/><circle cx="190" cy="430" r="120" fill="url(#s)" opacity="'+(dk()?.45:.55)+'"/>'+[0,1,2,3,4].map(i=>'<rect x="60" y="'+(450+i*20)+'" width="260" height="'+(4+i*2)+'" fill="'+(dk()?'#1a0f2e':'#fde9f2')+'"/>').join('')+'<g stroke="#c44dff" stroke-opacity=".35">'+[0,1,2,3,4,5,6].map(i=>'<path d="M'+(190+(i-3)*30)+' 560L'+(190+(i-3)*130)+' 790"/>').join('')+[0,1,2,3,4].map(i=>'<path d="M0 '+(560+i*i*12)+'H380"/>').join('')+'</g>'))},
 {n:'Papierflieger',c:m=>enc(svg(200,200,'<g fill="none" stroke="'+m.ink+'" stroke-opacity="'+(m.a*1.8)+'" stroke-width="1.5" stroke-linejoin="round"><path d="M30 60l40-16-12 34-8-12z M50 66l8-22"/><path d="M70 44q50-10 60 40t50 40" stroke-dasharray="4 6"/><path d="M150 150l34-14-10 28-7-10z"/></g>'))}];
window.wallCss=i=>{const w=WALLS[i]||WALLS[0];return w.c(INK())+(w.cover?' center/cover':'')};
window.paintWall=(el,i)=>{el.className='wall';el.style.background=wallCss(i)};

/* ---------- Farbe der eigenen Blasen (-1 = wie das App-Design) ---------- */
window.OWNC=[{n:'Design'},{n:'Blau',c:'61,111,245'},{n:'Türkis',c:'18,160,180'},{n:'Grün',c:'28,150,95'},{n:'Orange',c:'235,115,35'},{n:'Pink',c:'225,65,125'},{n:'Lila',c:'125,80,225'},{n:'Graphit',c:'62,70,88'},
 {n:'Story',g:['#ff8f3d','#ff4f7b','#9b4dff'],c:'255,79,123'},{n:'Nordlicht',g:['#14b98a','#3478f0','#8a5cf5'],c:'52,120,240'},{n:'Sonne',g:['#ffb43d','#ff6a3d'],c:'255,106,61'}];
window.ownCss=o=>o.g?'linear-gradient(135deg,'+o.g.join(',')+')':o.c?'rgb('+o.c+')':'var(--accent-grad)';
window.paintOwn=()=>{const o=OWNC[(prefs.bub|0)]||OWNC[0],s=document.body.style;document.body.classList.toggle('own',!!o.c);
 if(o.c){s.setProperty('--own',ownCss(o));s.setProperty('--ownrgb',o.c)}};

const _ap=applyPrefs;applyPrefs=function(){_ap();paintWall($('wall'),prefs.wall|0);paintOwn()};
new MutationObserver(()=>{if(cur)paintWall($('wall'),prefs.wall|0)}).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
// Nordlicht bewegt sich ruhig (~15×/s), nur wenn sichtbar
setInterval(()=>{if(typeof prefs==='undefined'||!prefs)return;const w=WALLS[prefs.wall|0];if(!w||!w.anim||shown!=='pChat'||document.hidden)return;const t=Date.now()/5000,a=20+Math.sin(t)*14,b=80+Math.cos(t*.8)*12;
 $('wall').style.background=w.c(INK()).replace('at 20% 15%','at '+a+'% 15%').replace('at 85% 45%','at '+b+'% 45%')},66);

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
