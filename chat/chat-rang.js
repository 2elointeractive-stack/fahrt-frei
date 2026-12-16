/* ---------- Duell-Rangliste (Server Teil 27, Vorschau prototype/duell-rangliste.html am 16.12.2026 abgenommen) ----------
   Gruppeninfo › Lernen: Zeile „Duell-Rangliste“ → Blatt mit Podest, Liste, Du-Leiste, Einzelansicht und „Aufgestiegen“.
   Profil (Status-Blatt): Karte „Meine Duelle“ → eigene Bilanz über alle Gruppen.
   Einstellungen › Privatsphäre: „In Ranglisten zeigen“ (user_prefs.rank_show, Eintrag in chat-einst.js).
   Fehlt Teil 27 auf dem Server (404), bleibt alles unsichtbar. Gerechnet wird auf dem Server (duel_rank, duel_me);
   hier nur noch Abzeichen der Gruppe (schnellste/r, treffsicherste/r, meiste Duelle) aus den gelieferten Zeilen.
   Das Blatt ist das normale Blatt (#sh) mit Klasse „rang“ (volle Höhe, zwei Seiten zum Hin- und Herschieben).
   Lädt nach chat-einst.js. */
(function(){
const LV=!!window.LIVE;
if(!LV){window.Rang={t27:()=>false,show:()=>true,setShow:()=>{}};return}
const sv=(d,cl='s')=>`<svg class="${cl}" viewBox="0 0 24 24">${d}</svg>`;
const IC={back:'<path d="M15 5l-7 7 7 7"/>',chev:'<path d="M9 5l7 7-7 7"/>',up:'<path d="M6 15l6-6 6 6"/>',down:'<path d="M6 9l6 6 6-6"/>',arrowUp:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',duel:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  cup:'<path d="M7 20h10M12 16v4M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.5 4M16 6h2.5a2.5 2.5 0 0 1-2.5 4"/>',
  grp:'<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="16.5" cy="8" r="2.6"/><path d="M16 13.2c2.4.1 4.1 1.7 4.6 4.6"/>',
  serie:'<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',perf:'<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',fast:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.5M10 3h4"/>',
  sharp:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',busy:'<rect x="4" y="9" width="16" height="11" rx="2.5"/><path d="M6.5 6h11M9 3h6"/>'};

/* ---------- Server ---------- */
let T27=null,t27At=0,SHOW=true,SHOWOK=false;
const RK={},ME={},fresh=(o,ms)=>!!o&&Date.now()-o.t<ms;
const gone=e=>{if(e&&e.status===404){T27=false;t27At=Date.now();return true}return false};
const halt=()=>T27===false&&Date.now()-t27At<3e5;
const nameOf=u=>u===0?'Du':esc(U[u]&&U[u].fn||'?');
function best(rows,f,dir){const c=rows.filter(r=>r.p&&r[f]!=null);if(!c.length)return null;const v=dir<0?Math.min(...c.map(r=>r[f])):Math.max(...c.map(r=>r[f]));const w=c.filter(r=>r[f]===v);return w.length===1?w[0].u:null}
function normRank(d){if(!d)return null;const rows=(d.rows||[]).map(r=>({...r,u:ux(r.u),pts:+r.pts||0,acc:r.acc==null?null:+r.acc,msc:r.msc==null?null:+r.msc,wr:r.g?Math.round(100*r.w/r.g):0,
  vs:Array.isArray(r.vs)?{w:+r.vs[0]||0,l:+r.vs[1]||0,d:+r.vs[2]||0}:null})).filter(r=>r.u>=0);
  return {min:d.min||3,duels:d.duels||0,rows,fast:best(rows,'msc',-1),sharp:best(rows,'acc',1),busy:best(rows,'g',1)}}
function normMe(d){if(!d)return null;return {...d,pts:+d.pts||0,acc:d.acc==null?null:+d.acc,msc:d.msc==null?null:+d.msc,wr:d.g?Math.round(100*d.w/d.g):0,form:d.form||[],
  vs:(d.vs||[]).map(v=>({u:ux(v.u),w:+v.w||0,l:+v.l||0,d:+v.d||0,g:(+v.w||0)+(+v.l||0)+(+v.d||0)})).filter(v=>v.u>0)}}
async function getRank(c,span,maxAge=20000){const k=c.id+'|'+span;if(fresh(RK[k],maxAge))return RK[k].d;if(halt())return null;
  try{const d=normRank(await rpc('duel_rank',{c:c.id,span}));T27=true;RK[k]={t:Date.now(),d};return d}catch(e){gone(e);return RK[k]?RK[k].d:null}}
async function getMe(span,maxAge=20000){if(fresh(ME[span],maxAge))return ME[span].d;if(halt())return null;
  try{const d=normMe(await rpc('duel_me',{span}));T27=true;ME[span]={t:Date.now(),d};return d}catch(e){gone(e);return ME[span]?ME[span].d:null}}
// Einstellung „In Ranglisten zeigen“ (eigene Zeile in user_prefs; ohne Teil 27 fehlt die Spalte → Einstellung bleibt unsichtbar)
async function loadShow(){try{const r=await api('user_prefs?select=rank_show&user_id=eq.'+S.uid);SHOWOK=true;SHOW=!(r&&r[0]&&r[0].rank_show===false)}catch(e){SHOWOK=false}}
async function setShow(v){const alt=SHOW;SHOW=v;
  try{await api('user_prefs?on_conflict=user_id',{method:'POST',prefer:'resolution=merge-duplicates',body:{user_id:S.uid,rank_show:v}});for(const k in RK)delete RK[k]}
  catch(e){SHOW=alt;toast(e&&e.offline?'Keine Verbindung – bitte gleich nochmal':'Ging nicht: '+(e&&e.message||'bitte nochmal'));if(typeof drawSet==='function'&&shown==='pSet')drawSet('privacy')}}
// Gibt es Teil 27? Einmal nach der Anmeldung nachsehen (danach höchstens alle 5 Minuten neu)
let SID='',tryAt=0;
setInterval(()=>{if(!S||!S.uid)return;if(SID!==S.uid){SID=S.uid;T27=null;tryAt=0;for(const k in RK)delete RK[k];for(const k in ME)delete ME[k]}
  if((T27===null&&Date.now()-tryAt>3e4)||(T27===false&&!halt())){T27=undefined;tryAt=Date.now();getMe('all',0).then(()=>{if(T27===undefined)T27=null;if(T27)loadShow()})}},1500);
window.Rang={t27:()=>T27===true&&SHOWOK,show:()=>SHOW,setShow};

/* ---------- Kleine Teile ---------- */
const nf=v=>Number.isInteger(v)?String(v):String(Math.floor(v))+',5';
const sec=ms=>ms==null?'–':(ms/1000).toFixed(1).replace('.',',')+' s';
const pct=v=>v==null?'–':v+' %';
const nD=n=>n+(n===1?' Duell':' Duelle');
const SPN={week:'diese Woche',month:'diesen Monat',all:'insgesamt'},SPL={week:'Woche',month:'Monat',all:'Gesamt'};
const avw=(u,s,me)=>`<span class="rg-avw">${av(u,s,false)}${me?'<i class="rg-du">Du</i>':''}</span>`;
const mvHTML=r=>{if(!r.p)return '';if(!r.py)return `<i class="rg-mv n">neu</i>`;const d=r.py-r.p;return d>0?`<i class="rg-mv u">${sv(IC.up)}${d}</i>`:d<0?`<i class="rg-mv d">${sv(IC.down)}${-d}</i>`:`<i class="rg-mv n">–</i>`};
function badgesOf(r,K){const b=[];if(r.cur>=3)b.push(['serie','Serie',r.cur+' Siege am Stück']);if(r.perf)b.push(['perf','Fehlerfrei',r.perf===1?'1 Duell ohne Fehler':r.perf+' Duelle ohne Fehler']);
  if(K){if(K.fast===r.u)b.push(['fast','Am schnellsten',sec(r.msc)+' je Karte']);if(K.sharp===r.u)b.push(['sharp','Am treffsichersten',r.acc+' % richtig']);if(K.busy===r.u)b.push(['busy','Meiste Duelle',nD(r.g)])}return b}
/* Zahlen zählen hoch (Ende: genau der Zielwert) */
function countUp(root,delay=0){root.querySelectorAll('[data-to]').forEach(e=>{const to=+e.dataset.to,from=+(e.dataset.from||0),f=e.dataset.f||'n',dur=+(e.dataset.dur||900),half=!Number.isInteger(to);
  const show=v=>{e.textContent=f==='p'?Math.round(v)+' %':f==='s'?(v/1000).toFixed(1).replace('.',',')+' s':half?Math.floor(v)+',5':String(Math.round(v))};
  show(from);if(from===to)return;const st=performance.now()+delay+(+(e.dataset.dl||0));
  const fr=t=>{if(!e.isConnected)return;if(t<st){requestAnimationFrame(fr);return}const k=Math.min(1,(t-st)/dur),q=1-Math.pow(1-k,3);show(k>=1?to:from+(to-from)*q);if(k<1)requestAnimationFrame(fr)};requestAnimationFrame(fr)})}

/* ---------- Letzter gesehener Platz je Gruppe (nur auf diesem Gerät) ---------- */
const LS_K='ff_rang_platz';
const seenAll=()=>{try{return JSON.parse(localStorage.getItem(LS_K))||{}}catch(e){return {}}};
const seen=k=>(seenAll()[S.uid]||{})[k];
const setSeen=(k,v)=>{const a=seenAll();(a[S.uid]=a[S.uid]||{})[k]=v;try{localStorage.setItem(LS_K,JSON.stringify(a))}catch(e){}};

/* ---------- Gruppeninfo › Lernen: die Zeile ---------- */
function rowHTML(c,K){const top=K.rows.filter(r=>r.p).slice(0,3),me=K.rows.find(r=>r.u===0);
  const sub=!K.duels?'Noch kein Duell':top.length?nameOf(top[0].u)+' führt':'Noch keine Wertung';
  const right=`<span class="rg-mini"><span class="rg-stack">${top.map(r=>av(r.u,24,false)).join('')}</span>${me&&me.p?`<span class="rg-pill">Platz ${me.p}</span>`:''}</span><span class="chev">›</span>`;
  return row('rgI',sv(IC.cup,''),'rg-o','Duell-Rangliste',sub,right)}
function addRow(B,c,K){if($('rgI'))$('rgI').remove();
  const t=document.createElement('template');t.innerHTML=rowHTML(c,K);const r=t.content.firstElementChild;r.onclick=()=>openRank(c);
  const lern=B.querySelector('#iAnn,#lbI,[id^="tkI"],#whI');const g=lern&&lern.closest('.group');
  if(g){g.append(r);return}
  const box=document.createElement('div');box.className='group glass st gi';box.style.setProperty('--i',1);box.append(r);
  const ein=B.querySelector('#gkMed,#gkWall,#gkRules'),vor=ein&&ein.closest('.group')||B.querySelector('.section.mkopf');
  if(vor)vor.before(box);else B.append(box)}
const _ri=renderInfo;renderInfo=function(B){_ri(B);const c=cur;if(!c||!c.grp)return;
  const k=c.id+'|all',K=RK[k];if(T27===true&&K&&K.d)addRow(B,c,K.d);
  if(!fresh(K,20000)&&!halt()&&!c._rgL){c._rgL=1;const vor=K&&JSON.stringify(K.d);
    getRank(c,'all',0).then(d=>{c._rgL=0;if(d&&cur===c&&JSON.stringify(d)!==vor&&window.infoNeu)infoNeu(c)})}};

/* ---------- Das Blatt ---------- */
let MODE=null,CC=null,SPAN='all',DET=null,TM=[],MINE=false,io=null,kbd=false,CL=null;
const later=(f,ms)=>{const t=setTimeout(f,ms);TM.push(t);return t};
const isOn=()=>$('sh').classList.contains('on')&&$('sh').classList.contains('rang')&&!!$('rgW');
function cleanup(){TM.forEach(clearTimeout);TM=[];if(io){io.disconnect();io=null}DET=null;MODE=null;CL=null}
// Andere Blätter oder Schließen (auch über den Schleier): Klasse „rang“ wieder weg, sobald das Blatt unten ist
new MutationObserver(()=>{const sh=$('sh');if(!sh.classList.contains('rang'))return;
  if(!$('rgW')){sh.classList.remove('rang');cleanup();return}
  if(!sh.classList.contains('on')){cleanup();clearTimeout(sh._rgT);sh._rgT=setTimeout(()=>{if(!sh.classList.contains('on'))sh.classList.remove('rang')},420)}})
  .observe($('sh'),{attributes:true,attributeFilter:['class'],childList:true,subtree:false});
new MutationObserver(()=>{if($('sh').classList.contains('rang')&&!$('rgW')){$('sh').classList.remove('rang');cleanup()}}).observe($('sb'),{childList:true});
const SHELL=`<div class="rg" id="rgW"><div class="rg-pages"><section class="rg-pg" id="rgA"><div class="rg-sb" id="rgSbA"></div><button class="rg-me press" id="rgMe" tabindex="-1"></button></section>
  <section class="rg-pg det" id="rgB" inert><div class="rg-sb" id="rgSbB"></div></section></div></div>`;
async function openSheetR(mode,c){const d=mode==='grp'?await getRank(c,SPAN):await getMe(SPAN);
  if(!d){toast(halt()?'Die Rangliste ist auf dem Server noch nicht eingerichtet':'Gerade keine Verbindung – bitte gleich nochmal');return}
  const go=()=>{cleanup();MODE=mode;CC=c;const sh=$('sh');clearTimeout(sh._rgT);sh.classList.add('rang');MINE=true;openSheet(SHELL);MINE=false;renderMain(true,d)};
  if($('sh').classList.contains('on')){closeSheet();setTimeout(go,380)}else go()}
function openRank(c){SPAN='all';openSheetR('grp',c)}
function openMe(){SPAN='all';openSheetR('me',null)}
window.Rang.open=openRank;window.Rang.openMe=openMe;

function segHTML(){return `<div class="seg rg-seg" id="rgSpan"><div class="lens"></div>${['week','month','all'].map(s=>`<button>${SPL[s]}</button>`).join('')}</div>`}
function renderMain(first,d){const sb=$('rgSbA');
  const head=MODE==='grp'?`<div class="rg-hd"><div><div class="stitle">Duell-Rangliste</div><div class="rg-sub" id="rgSub"></div></div><button class="rg-ib press rg-fk" id="rgInfoB" aria-label="So wird gezählt">${sv(IC.info)}</button></div>
    <div class="rg-info" id="rgInfo"><div><div class="rg-in2">Je Mitspieler, den du hinter dir lässt, gibt es <b>1 Punkt</b>, bei Gleichstand ½. Ein Sieg zu viert zählt also 3. Bei gleichen Punkten entscheiden Siege, dann Trefferquote, dann Zeit. In die Wertung kommt, wer <b>mindestens ${d.min||3} Duelle</b> gespielt hat. Die Pfeile vergleichen mit gestern.</div></div></div>`
   :`<div class="rg-hd"><div><div class="stitle">Meine Duelle</div><div class="rg-sub">Alle Gruppen · nur für dich</div></div></div>`;
  sb.innerHTML=`<div class="rg-fl"></div>${head}${segHTML()}<div class="rg-rk" id="rgRk"></div>`;sb.scrollTop=0;
  const S3=['week','month','all'];seg($('rgSpan'),S3.indexOf(SPAN),i=>{if(S3[i]!==SPAN)setSpan(S3[i])});
  if(MODE==='grp')$('rgInfoB').onclick=()=>{const on=!$('rgInfo').classList.contains('on');$('rgInfo').classList.toggle('on',on);$('rgInfoB').classList.toggle('on',on)};
  fillBody(first?420:0,d)}
async function setSpan(s){SPAN=s;const rk=$('rgRk'),keep=focusKey(),m=MODE;rk.classList.add('out');
  const [d]=await Promise.all([m==='grp'?getRank(CC,s):getMe(s),new Promise(r=>later(r,170))]);
  if(MODE!==m||SPAN!==s||!$('rgRk'))return;if(!d){rk.classList.remove('out');toast('Gerade keine Verbindung – bitte gleich nochmal');return}fillBody(0,d,keep)}
const focusKey=()=>{const a=document.activeElement;return a&&a.dataset&&a.dataset.u!=null&&$('rgW')&&$('rgW').contains(a)?a.dataset.u:null};
function fillBody(delay,d,keepU){const rk=$('rgRk');rk.classList.remove('go','out');
  if(MODE==='grp')grpBody(rk,delay,d);else meBody(rk,delay,d);
  void rk.offsetWidth;later(()=>rk.classList.add('go'),delay+20);
  if(keepU!=null){const e=rk.querySelector(`.rg-fk[data-u="${keepU}"]`);if(e)e.focus({preventScroll:true});else hideLens()}
  watchMe(d)}

function grpBody(rk,delay,K){const c=CC,R1=K.rows.filter(r=>r.p),LOW=K.rows.filter(r=>!r.p),me=K.rows.find(r=>r.u===0),MIN=K.min||3;
  $('rgSub').textContent=c.name+' · '+nD(K.duels)+' '+SPN[SPAN];
  if(!K.duels){rk.innerHTML=`<div class="rg-empty"><div class="ei">${sv(IC.duel)}</div><b>Noch kein Duell ${SPN[SPAN]}</b>Sobald ein Duell zu Ende ist, steht es hier.<button class="btn pri sm rg-fk press" id="rgNew" style="margin-top:16px">${sv(IC.duel)}Duell starten</button></div>`;
    $('rgNew').onclick=()=>challenge(null);return}
  const key=c.id+'|'+SPAN,old=seen(key),climb=me&&me.p&&old&&old>me.p?old:0;if(me&&me.p)setSeen(key,me.p);
  const top=[R1[1],R1[0],R1[2]],cls=['p2','p1','p3'],H=[66,88,50],DL=[120,240,0];
  const pod=`<div class="rg-pod">${top.map((r,i)=>`<div class="rg-pc ${cls[i]}" style="--dl:${delay+DL[i]}ms">${r?`<button class="rg-pa press rg-fk" data-u="${r.u}" data-pl="${i===1?1:i===0?2:3}">${avw(r.u,i===1?66:54,r.u===0)}<span class="nm">${nameOf(r.u)}</span><span class="pt"><em data-to="${r.pts}" data-dl="${DL[i]+260}">0</em>Pkt.</span></button>`
     :`<div class="rg-pa"><span class="rg-q"></span><span class="nm" style="color:var(--faint,var(--muted))">frei</span><span class="pt">&nbsp;</span></div>`}
     <div class="rg-slw" style="height:${H[i]}px"><div class="rg-slab" style="height:${H[i]}px">${r?r.p:''}<i class="rg-shine"></i></div></div></div>`).join('')}</div><div class="rg-floor"></div>`;
  const row=(r,i,low)=>{const b=badgesOf(r,K).filter(x=>x[0]!=='perf').slice(0,2);/* „Fehlerfrei“ haben viele – nur in der Einzelansicht */
    return `<li class="in" style="--i:${Math.min(i,14)};--d0:${delay+420}ms" data-li="${r.u}"><div class="rg-fx"><button class="rg-rw press rg-fk${r.u===0?' me':''}${low?' low':''}" data-u="${r.u}">
     <span class="pl">${low?'':`<b>${r.p}</b>${mvHTML(r)}`}</span>${av(r.u,40,false)}<span class="mid"><b><span>${nameOf(r.u)}</span>${b.length?`<i class="rg-bd">${b.map(x=>sv(IC[x[0]])).join('')}</i>`:''}</b>
     <span>${low?r.g+' von '+MIN+' Duellen':(r.u===0&&!SHOW?'Nur für dich sichtbar':nD(r.g)+' · '+r.wr+' % Siege')}</span></span>
     ${low?`<span class="rg-dots">${Array.from({length:MIN},(_,k)=>`<i${k<r.g?' class="f"':''}></i>`).join('')}</span>`:`<span class="pts"><em data-to="${r.pts}" data-from="${r.u===0&&climb?Math.max(0,r.pts-(old-me.p)):0}" data-dl="${Math.min(i,14)*38+420}" data-dur="800">0</em><small>Pkt.</small></span>`}</button></div></li>`};
  const rest=R1.slice(3);
  const up=climb?`<div class="rg-up" id="rgUp"><div><div class="rg-upin glass"><span class="rg-ua">${sv(IC.arrowUp)}</span><div><b>Aufgestiegen auf Platz ${me.p}</b><span>${old-me.p===1?'1 Platz':old-me.p+' Plätze'} besser als beim letzten Mal</span></div></div></div></div>`:'';
  rk.innerHTML=pod+up+(rest.length?`<div class="rg-lh">Rangliste<em>Punkte</em></div><ul class="rg-rl" id="rgRl">${rest.map((r,i)=>row(r,i)).join('')}</ul>`:'')
    +(LOW.length?`<div class="rg-lh">Noch zu wenig Duelle<em>ab ${MIN} in der Wertung</em></div><ul class="rg-rl">${LOW.map((r,i)=>row(r,rest.length+i,true)).join('')}</ul>`:'');
  rk.querySelectorAll('.rg-fk[data-u]').forEach(b=>b.onclick=()=>openDet(+b.dataset.u));
  countUp(rk,delay);
  if(climb){prepClimb(old,me.p);later(()=>{const u=$('rgUp');if(u)u.classList.add('on')},delay+650);later(doClimb,delay+1500)}}

/* Aufstieg: Liste erst in der ALTEN Reihenfolge (eigene Zeile unten, die anderen eine Zeile höher), dann gleitet die eigene
   Zeile an den neuen Platz. Verschoben wird .rg-fx, damit Einblenden (li) und Gleiten sich nicht stören. */
function prepClimb(old,now){CL=null;const L=[...document.querySelectorAll('#rgRl>li')],mi=L.findIndex(l=>l.dataset.li==='0');if(mi<0)return;
  const from=Math.min(L.length-1,mi+(old-now)),pitch=L.length>1?L[1].offsetTop-L[0].offsetTop:68,me=L[mi],mv=L.slice(mi+1,from+1);if(!mv.length)return;
  const f=l=>l.querySelector('.rg-fx');f(me).style.transform=`translateY(${mv.length*pitch}px)`;mv.forEach(l=>f(l).style.transform=`translateY(${-pitch}px)`);
  me.classList.add('rg-climb');CL={me,mv,f}}
function doClimb(){if(!CL)return;const {me,mv,f}=CL;CL=null;
  f(me).style.transition='transform 1.1s var(--spring)';f(me).style.transform='';
  mv.forEach((l,k)=>{f(l).style.transition=`transform .9s var(--spring) ${80+k*40}ms`;f(l).style.transform=''});
  later(()=>me.classList.add('done'),1100);later(()=>me.classList.remove('rg-climb','done'),2200)}

async function meBody(rk,delay,M){const C2=2*Math.PI*48,ratio=M.g?M.w/M.g:0;
  const fm=[...M.form];while(fm.length<10)fm.unshift('x');
  const B=badgesOf({...M,u:0},null),G=C.filter(c=>c.grp&&!c.archived).slice(0,12);
  rk.innerHTML=M.g?`<div class="rg-mh glass in" style="--d0:${delay}ms"><div class="rg-big"><svg viewBox="0 0 112 112"><circle class="bg" cx="56" cy="56" r="48"/><circle class="fg" id="rgRing" cx="56" cy="56" r="48" stroke-dasharray="${C2}" stroke-dashoffset="${C2}"/></svg>
      <div class="c"><b data-to="${M.wr}" data-f="p" data-dur="1200">0</b><span>Siege</span></div></div>
     <div class="rg-lines"><div class="rg-ln"><span><i style="background:var(--rg-g)"></i>Gewonnen</span><b data-to="${M.w}">0</b></div><div class="rg-ln"><span><i style="background:rgba(var(--fg),.35)"></i>Unentschieden</span><b data-to="${M.d}">0</b></div>
      <div class="rg-ln"><span><i style="background:var(--rg-r)"></i>Verloren</span><b data-to="${M.l}">0</b></div><div class="rg-ln"><span style="padding-left:14px">Punkte</span><b data-to="${M.pts}">0</b></div></div></div>
    <div class="rg-lh">Form<em>die letzten 10</em></div><div class="rg-form">${fm.map((f,i)=>`<i class="${f}" style="--i:${i}">${{w:'S',l:'N',d:'U',x:''}[f]||''}</i>`).join('')}</div><div class="rg-fcap"><span>älter</span><span>neuestes</span></div>
    <div class="rg-tiles" style="margin-top:14px">${[[pct(M.acc),'Trefferquote',M.acc,'p'],[sec(M.msc),'Zeit je Karte',M.msc,'s'],[M.g,'Duelle',M.g],[M.cur,'Laufende Serie',M.cur],[M.best,'Beste Serie',M.best],[M.perf,'Fehlerfrei',M.perf]]
       .map((t,i)=>`<div class="rg-tile in" style="--i:${i};--d0:${delay+200}ms"><b${t[2]!=null?` data-to="${t[2]}"${t[3]?` data-f="${t[3]}"`:''}`:''}>${t[0]}</b><span>${t[1]}</span></div>`).join('')}</div>
    ${B.length?`<div class="rg-lh">Abzeichen</div><div class="rg-badges">${B.map((b,i)=>`<div class="rg-badge in" style="--i:${i};--d0:${delay+300}ms">${sv(IC[b[0]])}<div>${b[1]}<small>${b[2]}</small></div></div>`).join('')}</div>`:''}
    ${G.length?`<div class="rg-lh">In deinen Gruppen</div><div class="group glass rg-grp" id="rgGrp">${G.map(c=>`<button class="row press rg-fk" data-g="${esc(c.id)}">${gav(c,32)}<span class="tx"><b>${esc(c.name)}</b><span data-gs="${esc(c.id)}">&nbsp;</span></span><span class="chev">›</span></button>`).join('')}</div>`:''}
    ${M.vs.length?`<div class="rg-lh">Gegen wen<em>gewonnen : verloren</em></div><ul class="rg-rl">${M.vs.map((v,i)=>{const t=v.g||1;return `<li class="in" style="--i:${i};--d0:${delay+380}ms"><div class="rg-opp">${av(v.u,38,false)}<div class="mid"><b><span>${nameOf(v.u)}</span><em>${v.w} : ${v.l}</em></b>
      <div class="rg-vbar"><i class="a" data-w="${100*v.w/t}"></i><i class="z" data-w="${100*v.d/t}"></i><i class="b" data-w="${100*v.l/t}"></i></div><small>${nD(v.g)}${v.d?' · '+v.d+' unentschieden':''}</small></div></div></li>`}).join('')}</ul>`:''}`
   :`<div class="rg-empty"><div class="ei">${sv(IC.duel)}</div><b>Noch kein Duell ${SPN[SPAN]}</b>Fordere jemanden im Chat heraus.</div>`;
  rk.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const c=C.find(x=>String(x.id)===b.dataset.g);if(!c)return;closeSheet();setTimeout(()=>{openChat(c.id);setTimeout(()=>openRank(c),520)},380)});
  countUp(rk,delay+150);
  later(()=>{const r=$('rgRing');if(r)r.style.strokeDashoffset=C2*(1-ratio);rk.querySelectorAll('.rg-vbar i').forEach(i=>i.style.width=i.dataset.w+'%')},delay+150);
  // Platz je Gruppe: kommt nach (eine Anfrage je Gruppe, Zwischenspeicher 1 Minute)
  const sp=SPAN;G.forEach(c=>getRank(c,sp,6e4).then(K=>{const e=rk.querySelector(`[data-gs="${CSS.escape(String(c.id))}"]`);if(!e||!K||SPAN!==sp)return;const r=K.rows.find(x=>x.u===0);
    e.textContent=r&&r.p?'Platz '+r.p+' von '+K.rows.filter(x=>x.p).length:r?r.g+' von '+(K.min||3)+' Duellen':'Noch kein Duell'}))}

/* ---------- Einzelansicht ---------- */
function openDet(u){const K=RK[CC.id+'|'+SPAN]&&RK[CC.id+'|'+SPAN].d;if(!K)return;const r=K.rows.find(x=>x.u===u);if(!r)return;DET=u;const sb=$('rgSbB'),C2=2*Math.PI*23,B=badgesOf(r,K);
  const mv=!r.p?'Noch nicht in der Wertung':!r.py?'Neu in der Wertung':r.py>r.p?(r.py-r.p)+(r.py-r.p===1?' Platz':' Plätze')+' besser als gestern':r.py<r.p?(r.p-r.py)+(r.p-r.py===1?' Platz':' Plätze')+' schlechter als gestern':'Gleicher Platz wie gestern';
  const v=r.vs,vt=v?(v.w+v.l+v.d):0;
  sb.innerHTML=`<div class="rg-fl"></div><div class="rg-dtop"><button class="rg-bk press rg-fk" id="rgBack">${sv(IC.back)}Rangliste</button></div>
   <div class="rg-dh">${av(u,76,false)}<h2>${u===0?'Du':esc(name(u))}</h2><div class="rg-pl2">${r.p?`<span class="rg-pill">Platz ${r.p}</span>`:''}<span>${mv}</span></div></div>
   <div class="rg-tiles"><div class="rg-tile w2"><div class="rg-ring"><svg viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="23"/><circle class="fg" id="rgDring" cx="28" cy="28" r="23" stroke-dasharray="${C2}" stroke-dashoffset="${C2}"/></svg><b data-to="${r.wr}" data-f="p">0</b></div>
      <div class="rg-wdl"><div><i style="background:var(--rg-g)"></i>${r.w} gewonnen</div><div><i style="background:rgba(var(--fg),.35)"></i>${r.d} unentschieden</div><div><i style="background:var(--rg-r)"></i>${r.l} verloren</div></div></div>
    <div class="rg-tile"><b data-to="${r.pts}">0</b><span>Punkte</span></div>
    <div class="rg-tile"><b data-to="${r.g}">0</b><span>Duelle</span></div><div class="rg-tile"><b${r.acc!=null?` data-to="${r.acc}" data-f="p"`:''}>${pct(r.acc)}</b><span>Trefferquote</span></div><div class="rg-tile"><b${r.msc!=null?` data-to="${r.msc}" data-f="s"`:''}>${sec(r.msc)}</b><span>Zeit je Karte</span></div>
    <div class="rg-tile"><b data-to="${r.cur}">0</b><span>Laufende Serie</span></div><div class="rg-tile"><b data-to="${r.best}">0</b><span>Beste Serie</span></div><div class="rg-tile"><b data-to="${r.perf}">0</b><span>Fehlerfrei</span></div></div>
   ${B.length?`<div class="rg-lh">Abzeichen<em>${SPN[SPAN]}</em></div><div class="rg-badges">${B.map(b=>`<div class="rg-badge">${sv(IC[b[0]])}<div>${b[1]}<small>${b[2]}</small></div></div>`).join('')}</div>`:''}
   ${v?`<div class="rg-lh">Du gegen ${nameOf(u)}<em>${SPN[SPAN]}</em></div><div class="rg-vs glass">${vt?`<div class="rg-vt"><span class="rg-side">${av(0,30,false)}<span>Du</span></span><span class="rg-sc"><span data-to="${v.w}">0</span><i>:</i><span data-to="${v.l}">0</span></span><span class="rg-side" style="flex-direction:row-reverse">${av(u,30,false)}<span>${nameOf(u)}</span></span></div>
      <div class="rg-vbar"><i class="a" data-w="${100*v.w/vt}"></i><i class="z" data-w="${100*v.d/vt}"></i><i class="b" data-w="${100*v.l/vt}"></i></div><small>${nD(vt)} gegeneinander${v.d?' · '+v.d+' unentschieden':''}</small>`:`<small style="padding:6px 0">Ihr habt ${SPN[SPAN]} noch nicht gegeneinander gespielt.</small>`}</div>
     <button class="btn pri rg-btn press rg-fk" id="rgChal">${sv(IC.duel)}Zum Duell herausfordern</button>`:`<button class="btn ghost rg-btn press rg-fk" id="rgToMe">Meine ganze Bilanz</button>`}`;
  $('rgBack').onclick=back;if($('rgChal'))$('rgChal').onclick=()=>challenge(u);if($('rgToMe'))$('rgToMe').onclick=openMe;
  sb.scrollTop=0;$('rgB').inert=false;$('rgW').classList.add('push');$('rgA').inert=true;$('rgMe').classList.remove('on');
  countUp(sb,260);later(()=>{const g=$('rgDring');if(g)g.style.strokeDashoffset=C2*(1-r.wr/100);sb.querySelectorAll('.rg-vbar i').forEach(i=>i.style.width=i.dataset.w+'%')},260);
  if(kbd)later(()=>$('rgBack')&&$('rgBack').focus({preventScroll:true}),40)}
function back(){if(DET==null)return;const u=DET;DET=null;$('rgW').classList.remove('push');$('rgB').inert=true;$('rgA').inert=false;hideLens();
  const e=$('rgSbA').querySelector(`.rg-fk[data-u="${u}"]`);if(e&&kbd)e.focus({preventScroll:true});const K=RK[CC.id+'|'+SPAN];if(K)watchMe(K.d)}
// Herausfordern: vorhandenes Duell-Blatt der Gruppe, Person schon ausgewählt
function challenge(u){const c=CC;closeSheet();setTimeout(()=>{const da=cur===c;if(!da&&c)openChat(c.id);
  else if(gtab!==0){seg($('gseg'),0,i=>{gtab=i;renderChat(true)});gtab=0;renderChat(false)}
  setTimeout(()=>{if(window.duelMit)duelMit(u==null?[]:[u])},da?160:520)},380)}

/* ---------- Du-Leiste ---------- */
function watchMe(d){if(io){io.disconnect();io=null}const bar=$('rgMe');if(!bar)return;bar.classList.remove('on');if(MODE!=='grp'||!d)return;
  const r=d.rows.find(x=>x.u===0),el=$('rgSbA').querySelector('.rg-fk[data-u="0"]');if(!r||!el)return;const MIN=d.min||3;
  bar.innerHTML=`<span class="pl">${r.p||'–'}</span>${av(0,40,false)}<span class="mid"><b>Du</b><span>${r.p?nD(r.g)+' · '+r.wr+' % Siege':r.g+' von '+MIN+' Duellen'}</span></span>${r.p?`<span class="pts"><em>${nf(r.pts)}</em><small>Pkt.</small></span>`:''}`;
  bar.onclick=()=>{el.scrollIntoView({behavior:'smooth',block:'center'});el.focus({preventScroll:true})};
  io=new IntersectionObserver(es=>es.forEach(e=>{if(DET==null)bar.classList.toggle('on',!e.isIntersecting&&e.boundingClientRect.top>e.rootBounds.top)}),{root:$('rgSbA'),rootMargin:'0px 0px -80px 0px',threshold:.6});
  const o=io;later(()=>{if(io===o&&el.isConnected)o.observe(el)},1300)}

/* ---------- Fokus-Linse und Tastatur (Browser, Web-App mit Tastatur) ---------- */
addEventListener('keydown',()=>kbd=true,true);addEventListener('pointerdown',()=>{kbd=false;hideLens()},true);
const relPos=(el,sb)=>{let x=0,y=0,e=el;while(e&&e!==sb){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return {x,y}};
function hideLens(){document.querySelectorAll('.rg-fl').forEach(f=>f.classList.remove('on'))}
document.addEventListener('focusin',e=>{const el=e.target;if(!kbd||!el.classList||!el.classList.contains('rg-fk'))return;const sb=el.closest('.rg-sb');if(!sb)return;const fl=sb.querySelector(':scope>.rg-fl');if(!fl)return;
  const p=relPos(el,sb),rad=getComputedStyle(el).borderRadius,neu=!fl.classList.contains('on');if(neu)fl.classList.add('jump');
  fl.style.transform=`translate(${p.x-3}px,${p.y-3}px)`;fl.style.width=el.offsetWidth+6+'px';fl.style.height=el.offsetHeight+6+'px';fl.style.borderRadius=`calc(${rad} + 3px)`;
  if(neu){void fl.offsetWidth;fl.classList.remove('jump')}fl.classList.add('on')});
document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(!a||!a.classList||!a.classList.contains('rg-fk'))hideLens()},30));
document.addEventListener('keydown',e=>{if(!isOn())return;const a=document.activeElement;
  if(a&&a.closest&&a.closest('.seg')&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))return;   // lens.js
  if(e.key==='Escape'||(e.key==='Backspace'&&!(a&&/INPUT|TEXTAREA/.test(a.tagName)))){e.preventDefault();e.stopPropagation();if(DET!=null)back();else closeSheet();return}
  if(DET!=null&&e.key==='ArrowLeft'){e.preventDefault();back();return}
  if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return;
  const root=DET!=null?$('rgB'):$('rgA'),L=[...root.querySelectorAll('.rg-fk,.seg button.on')].filter(x=>x.offsetParent&&!x.closest('.rg-me'));if(!L.length)return;
  {const P=L.filter(x=>x.classList.contains('rg-pa'));if(P.length>1){const s=[...P].sort((x,y)=>x.dataset.pl-y.dataset.pl),k=L.indexOf(P[0]);L.splice(k,P.length,...s)}}   // Podest: Platz 1, 2, 3
  e.preventDefault();const pod=a&&a.closest&&a.closest('.rg-pod');
  if(pod&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){const P=[...pod.querySelectorAll('.rg-pa.rg-fk')].sort((x,y)=>x.getBoundingClientRect().left-y.getBoundingClientRect().left),k=P.indexOf(a)+(e.key==='ArrowRight'?1:-1);if(P[k])P[k].focus({preventScroll:true});return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')return;
  let i=L.indexOf(a&&a.closest?a.closest('.rg-fk,.seg button')||a:a);i=i<0?0:Math.max(0,Math.min(L.length-1,i+(e.key==='ArrowDown'?1:-1)));
  const t=L[i];t.focus({preventScroll:true});t.scrollIntoView({block:'nearest',behavior:'smooth'})},true);
// Android-Zurück: erst die Einzelansicht, dann das Blatt
if(typeof window.appBack==='function'){const _ab=window.appBack;window.appBack=function(){if(isOn()){if(DET!=null)back();else closeSheet();return true}return _ab.apply(this,arguments)}}

/* ---------- Profil: Karte „Meine Duelle“ im eigenen Profil-Blatt ---------- */
const cardHTML=M=>`<button class="rg-card glass press" id="rgCard"><span class="t">Meine Duelle<span class="chev">›</span></span>
  <span class="rg-three"><div><b>${M.g}</b>Duelle</div><div><b>${M.wr} %</b>Siege</div><div><b>${M.cur}</b>Serie</div></span></button>`;
const _ss=statusSheet;statusSheet=function(){const r=_ss.apply(this,arguments);if(T27!==true)return r;const pf=$('sb').querySelector('.prof');if(!pf)return r;
  const put=d=>{if(!d||!pf.isConnected||$('rgCard'))return;pf.insertAdjacentHTML('afterend',cardHTML(d));$('rgCard').onclick=openMe};
  const m=ME.all;if(m)put(m.d);if(!fresh(m,20000))getMe('all',0).then(d=>{const k=$('rgCard');if(d&&k&&pf.isConnected){k.outerHTML=cardHTML(d);$('rgCard').onclick=openMe}else put(d)});
  return r};
})();
