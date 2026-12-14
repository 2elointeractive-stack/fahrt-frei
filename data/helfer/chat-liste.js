/* Chat-Übersicht E (11.12.2026, Vorschau chat-uebersicht.html#E abgenommen) – ersetzt nur renderList und baut den Kopf der Liste um.
   Gruppen-Dock statt Filter: Alle · Direkt · deine Gruppen · Neu. Alle = Kacheln + „Weitere Chats“, Direkt = nur Leute,
   Gruppe im Dock = direkt in die Gruppe. Das Dock wird beim Scrollen schmal und bleibt oben.
   Seitlich wischen auf dem Inhalt = Alle ↔ Direkt, eine Zeile wischen = anheften (rechts) / gelesen (links). Daten und alle anderen Seiten bleiben. */
(function(){
const sc=$('listScroll'),back=$('lBack');
const top=document.createElement('div');top.className='l3top';
top.innerHTML='<span class="sp"></span>';
sc.insertBefore(top,back);top.insertBefore(back,top.firstChild);
// vorhandene Knöpfe (mit ihren Aktionen) in die obere Leiste umziehen
['adminBtn','setBtn'].forEach(id=>{const b=$(id);if(b){b.classList.remove('ibtn');b.classList.add('ib3');top.appendChild(b)}});
const meb=document.createElement('button');meb.className='meb press';meb.id='meAv';meb.setAttribute('aria-label','Dein Status');meb.onclick=()=>statusSheet();top.appendChild(meb);

const ti=document.createElement('div');ti.className='l3title';
/* Plus (12.12.2026, Vorschau druckmenue-vorschau.html abgenommen): abgerundetes Quadrat, Antippen → Plus dreht zum ×, Menü wächst aus dem Knopf */
ti.innerHTML='<div class="tt"><h1>Chats</h1><p id="l3sum"></p></div><button class="l3new" id="l3new" aria-label="Neu"><i></i><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
sc.insertBefore(ti,top.nextSibling);
{const b=$('l3new');b.addEventListener('pointerdown',()=>b.classList.add('dn'));['pointerup','pointerleave','pointercancel'].forEach(x=>b.addEventListener(x,()=>b.classList.remove('dn')));
 b.onclick=()=>{if(b.classList.contains('open'))return window.pmClose&&pmClose();const r=b.getBoundingClientRect();b.classList.add('open');
   pmFromSheet(()=>newSheet(),{x:r.right,y:r.bottom+8,right:true,keep:b,onClose:()=>b.classList.remove('open')})}}

const se=document.createElement('label');se.className='l3search glass';
se.innerHTML='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>';
const qi=$('q');qi.placeholder='Suchen';sc.insertBefore(se,ti.nextSibling);se.appendChild(qi);

// #clist bleibt stehen: dort zeigt der Live-Chat „Chats werden geladen …", bis die Liste da ist
const body=document.createElement('div');body.id='l3body';sc.insertBefore(body,$('clist'));

/* Dock-Symbole (11.12.2026 überarbeitet): zweifarbig – .f = getönte Fläche, Linie darüber; alle auf 24er-Raster, gleich schwer */
const SV5={
  all:'<svg viewBox="0 0 24 24"><rect class="f" x="3.5" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2.2"/><rect class="f" x="13" y="13" width="7.5" height="7.5" rx="2.2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2.2"/></svg>',
  dm:'<svg viewBox="0 0 24 24"><path class="f" d="M20.5 11.6a8.1 8.1 0 0 1-12 7.1L3.8 20l1.3-4.4A8.1 8.1 0 1 1 20.5 11.6z"/><path d="M20.5 11.6a8.1 8.1 0 0 1-12 7.1L3.8 20l1.3-4.4A8.1 8.1 0 1 1 20.5 11.6z"/><path d="M8.6 10.4h6.8M8.6 13.6h4.2"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><rect class="f" x="3.5" y="3.5" width="17" height="17" rx="5.5"/><rect x="3.5" y="3.5" width="17" height="17" rx="5.5"/><path d="M12 8.2v7.6M8.2 12h7.6"/></svg>',
  grps:'<svg viewBox="0 0 24 24"><circle class="f" cx="9" cy="8.5" r="3.3"/><circle cx="9" cy="8.5" r="3.3"/><path d="M3.2 19.2c.6-3.1 3-5 5.8-5s5.2 1.9 5.8 5"/><circle cx="16.6" cy="9.3" r="2.6"/><path d="M16.4 14.3c2.3.1 4 1.7 4.5 4.3"/></svg>',
  read:'<svg viewBox="0 0 24 24"><path d="M4 12.5l4.5 4.5L20 6"/></svg>'};
const PAGES=['all','dm'];

function online(){return Object.keys(U).map(Number).filter(u=>u!==0&&U[u]&&U[u].on&&!U[u].pend&&!U[u].ban&&(!window.canSee||canSee(u)))
  .sort((a,b)=>(U[b].focusing?1:0)-(U[a].focusing?1:0)||name(a).localeCompare(name(b),'de'))}
function tm(c){return `<time class="${c.unread&&!c.muted?'u':''}">${lastTime(c)}</time>`}
function marks(c){return (c.muted?I.mute.replace('<svg','<svg class="ico"'):'')+(c.pinned?I.pin.replace('<svg','<svg class="ico"'):'')+(c.unread?`<i class="n3 ${c.muted?'mut':''}">${c.unread}</i>`:'')}
function line(c){const ty=typingIn&&typingIn.c===c.id;
  return ty?`<span class="typ">${esc(c.grp&&U[typingIn.u]?U[typingIn.u].fn+' schreibt …':'schreibt …')}</span>`:`<span>${last(c)}</span>`}
const ord=(a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(b.unread?1:0)-(a.unread?1:0);

function dRow(c,html){const b=document.createElement('button');b.className='drow'+(c.unread?' unr':'');b.dataset.k='c'+c.id;
  b.innerHTML=html||`${cAv(c,48)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b>${tm(c)}</span><span class="l2">${line(c)}${marks(c)}</span></span>`;
  longPress(b,()=>quickView(c,b),()=>openChat(c.id));window.qvArm&&qvArm(b,c);if(!html)swipeRow(b,c);return b}
function dList(list,i,key){const w=document.createElement('div');w.className='l3dm glass l3in';w.style.setProperty('--i',i);if(key)w.dataset.k=key;list.forEach(c=>w.appendChild(dRow(c)));return w}
function cap(t,extra,i){const d=document.createElement('div');d.className='l3cap l3in';d.style.setProperty('--i',i);d.dataset.k='cap'+t;d.innerHTML=`<span>${t}</span>${extra||''}`;return d}

/* ---------- Kacheln (Seite „Alle“) ---------- */
let ringDone=false;
function ring(p){return `<span class="ring5" aria-label="${p} % der Gruppen-Karten gespeichert"><svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="16"/><circle class="fg" cx="20" cy="20" r="16" pathLength="100" data-p="${p}"${ringDone?` style="transition:none;stroke-dashoffset:${100-p}"`:''}/></svg><b>${p}<small>%</small></b></span>`}
function rings(){requestAnimationFrame(()=>requestAnimationFrame(()=>{body.querySelectorAll('.ring5 .fg').forEach(c=>c.style.strokeDashoffset=100-+c.dataset.p);ringDone=true}))}
function bigTile(c,i){const b=document.createElement('button');b.className='tile5 big glass l3in'+(c.unread?' unr':'');b.dataset.k='t'+c.id;b.style.setProperty('--i',i);
  const mem=(c.mem||[]).filter(u=>u!==0&&U[u]),on=mem.filter(u=>U[u].on).length,L=[...learnersIn(c)].filter(u=>U[u]);
  /* Statt eines Rings mit „100 %“ (war unverständlich, 11.12.2026) steht da in Worten, wie viele der geteilten Karten der Gruppe du gespeichert hast */
  const ids=typeof groupCards==='function'?groupCards(c):[],got=ids.length&&saved?ids.filter(x=>saved.has(x)).length:0;
  const kc=got?`<span class="kc5${got===ids.length?' all':''}" title="Karteikarten aus dieser Gruppe, die du gespeichert hast">${I.card||''}${got===ids.length?'Alle '+ids.length+' Karten gespeichert':got+' von '+ids.length+' Karten gespeichert'}</span>`:'';
  b.innerHTML=`<div class="th">${gav(c,42)}<span class="tx"><b>${esc(c.name)}</b><small>${TYPES[c.type]||'Gruppe'}${lastTime(c)?' · '+lastTime(c):''}</small></span>${marks(c)}</div>
    <div class="tm">${line(c)}</div>
    <div class="tf">${L.length?`<span class="stack">${L.slice(0,3).map(u=>av(u,24,false)).join('')}</span><span class="lv">${L.length} ${L.length===1?'lernt':'lernen'} gerade · Mitlernen</span>`
      :`<span class="mc">${on?`<i class="od"></i>${on} online`:(c.mem||[]).length+' Mitglieder'}</span>`}${kc}</div>`;
  longPress(b,()=>quickView(c,b),()=>openChat(c.id));window.qvArm&&qvArm(b,c);return b}
function smallTile(c,i,solo){const b=document.createElement('button');const u=c.with,p=U[u]||{};const ty=typingIn&&typingIn.c===c.id;
  b.className='tile5 glass l3in'+(c.unread?' unr':'')+(solo?' solo':'');b.dataset.k='t'+c.id;b.style.setProperty('--i',i);
  b.innerHTML=`<div class="th">${av(u,40)}<span class="tx"><b>${esc(p.fn||name(u))}</b><small class="${p.on?'on':''}">${p.on?(p.focusing?'lernt gerade':'online'):'Direkt'}</small></span>${c.unread?`<i class="n3 ${c.muted?'mut':''}">${c.unread}</i>`:''}</div>
    ${ty?'<div class="waves"><i></i><i></i><i></i><i></i><span>schreibt</span></div>':`<div class="tm">${line(c)}</div>`}`;
  longPress(b,()=>quickView(c,b),()=>openChat(c.id));window.qvArm&&qvArm(b,c);return b}

/* ---------- Dock ---------- */
let cmp=false;
function dock(vis){const s=document.createElement('div');s.className='l3seg dock5 glass l3in'+(cmp?' cmp':'');s.dataset.k='seg';s.style.setProperty('--i',0);
  const G=vis.filter(c=>c.grp).sort(ord),allU=vis.filter(c=>c.unread).length,dmU=vis.filter(c=>!c.grp&&c.unread).length;
  const bd=(n,m)=>n?`<i class="n3 ${m?'mut':''}">${n}</i>`:'';
  const it=(f,ic,lb,extra,cls)=>`<button data-f="${f}" class="${lf===f?'on ':''}${cls||''}" aria-label="${esc(lb)}"><span class="ic">${ic}${extra||''}</span><span class="lb">${esc(lb)}</span></button>`;
  /* Viele Gruppen (Frage 11.12.2026): Platz für 3 im Dock (wichtigste zuerst: angeheftet, ungelesen, zuletzt aktiv).
     Ab 4 Gruppen: 2 im Dock + „Gruppen“ mit allen – dessen Zähler sammelt die Ungelesenen der übrigen. */
  const MAXG=3,showG=G.length>MAXG?G.slice(0,MAXG-1):G,restG=G.slice(showG.length),restU=restG.reduce((s,c)=>s+(c.muted?0:(c.unread||0)),0);
  s.innerHTML='<span class="lens"></span>'+it('all',SV5.all,'Alle',bd(allU))+it('dm',SV5.dm,'Direkt',bd(dmU))+
    showG.map((c,i)=>it('g'+c.id,gav(c,38),c.name,(learnersIn(c).size?'<i class="lr5"></i>':'')+bd(c.unread,c.muted),'grp'+(i?'':' first'))).join('')+
    (restG.length?it('more',SV5.grps,'Gruppen',bd(restU)+(restG.some(c=>learnersIn(c).size)?'<i class="lr5"></i>':''),'more'):'');   // „Neu“ fällt weg (12.12.2026): das Plus oben reicht
  const lens=s.querySelector('.lens'),put=(b,inst)=>{if(!b)return;if(inst)lens.style.transition='none';lens.style.left=b.offsetLeft+'px';lens.style.width=b.offsetWidth+'px';if(inst){lens.offsetWidth;lens.style.transition=''}};
  requestAnimationFrame(()=>put(s.querySelector('button.on'),true));
  s.querySelectorAll('button').forEach(b=>b.onclick=()=>{const f=b.dataset.f;
    if(f==='more')return groupsSheet(G);
    if(f[0]==='g'){const c=C.find(x=>'g'+x.id===f);if(c)openChat(c.id);return}   // Gruppe: sofort hinein, die Linse bleibt auf der Seite
    page(f,s)});
  return s}
/* Alle Gruppen als Blatt (Knopf „Gruppen“ im Dock) */
function groupsSheet(G){openSheet(`<div class="stitle">Deine Gruppen</div><div class="group glass" style="margin-top:10px">${G.map(c=>{const L=learnersIn(c).size;
    return `<button class="row" data-g="${c.id}">${gav(c,40)}<span class="tx"><b>${esc(c.name)}</b><span>${L?`<em style="font-style:normal;color:#34c77b;font-weight:600">${L} ${L===1?'lernt':'lernen'} gerade</em>`:(TYPES[c.type]||'Gruppe')+' · '+(c.mem||[]).length+' Mitglieder'}</span></span>${c.unread?`<i class="n3 ${c.muted?'mut':''}">${c.unread}</i>`:'<span class="chev">›</span>'}</button>`}).join('')}</div>`,
  ()=>$('sb').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const c=G.find(x=>String(x.id)===b.dataset.g);closeSheet();if(c)openChat(c.id)}))}
function page(f,seg){if(lf===f||!PAGES.includes(f))return;const dir=PAGES.indexOf(f)>PAGES.indexOf(lf)?1:-1;seg=seg||body.querySelector('.dock5');
  if(seg){seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.f===f));const b=seg.querySelector('button.on'),l=seg.querySelector('.lens');if(b&&l){l.style.left=b.offsetLeft+'px';l.style.width=b.offsetWidth+'px'}}
  lf=f;if(seg)swap(seg,dir);else renderList(true)}
window.chatPage=page;
// Schmal werden, sobald das Dock oben ankommt; bleibt dann kleben (position:sticky)
sc.addEventListener('scroll',()=>{const d=body.querySelector('.dock5');if(!d)return;const c=sc.scrollTop>body.offsetTop-parseFloat(getComputedStyle(sc).paddingTop)-parseFloat(getComputedStyle(d).top||0)+2;
  if(c!==cmp){cmp=c;d.classList.toggle('cmp',c);$('pList').classList.toggle('dcmp',c)}},{passive:true});

/* Filter wechseln ohne harten Schnitt (Wunsch 09.12.2026):
   Was bleibt, gleitet an seinen neuen Platz; was neu ist, schwebt aus der Richtung des Tabs herein;
   was wegfällt, blendet zur anderen Seite aus. Der Umschalter selbst bleibt stehen, die Linse gleitet weiter. */
const EASE='cubic-bezier(.2,.9,.25,1)';
function swap(oldSeg,dir){const R=e=>e.getBoundingClientRect();
  const before=new Map();body.querySelectorAll('[data-k]').forEach(e=>before.set(e.dataset.k,{e,r:R(e)}));
  const y=sc.scrollTop;renderList(false);
  /* Dock bleibt dasselbe Element (die Linse gleitet weiter) – nur Zähler und Zustände kommen vom neuen.
     Hat sich die Reihe der Knöpfe geändert (Gruppe dazu/weg), gilt einfach das neue Dock. */
  const ns=body.querySelector('.l3seg');
  if(ns&&ns!==oldSeg){const key=s=>[...s.querySelectorAll(':scope>button')].map(b=>b.dataset.f).join('|');
    if(key(ns)===key(oldSeg)){const nb=ns.querySelectorAll(':scope>button');oldSeg.querySelectorAll(':scope>button').forEach((b,i)=>{b.className=nb[i].className;if(b.innerHTML!==nb[i].innerHTML)b.innerHTML=nb[i].innerHTML});
      oldSeg.className=ns.className;ns.replaceWith(oldSeg)}}
  sc.scrollTop=y;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const br=R(body),moved=new Map(),fresh=new Set();let n=0;
  body.querySelectorAll('[data-k]').forEach(e=>{const b=before.get(e.dataset.k),r=R(e);
    if(e===oldSeg){before.delete(e.dataset.k);return}
    const par=e.parentElement.closest('[data-k]'),pd=(par&&moved.get(par))||[0,0];
    if(b){before.delete(e.dataset.k);const dx=b.r.left-r.left,dy=b.r.top-r.top;moved.set(e,[dx,dy]);
      const kf=[{transform:`translate(${dx-pd[0]}px,${dy-pd[1]}px)`},{transform:'none'}];
      const grow=e.classList.contains('l3dm')&&Math.abs(b.r.height-r.height)>1;
      if(grow){kf[0].height=b.r.height+'px';kf[1].height=r.height+'px';e.style.overflow='hidden'}
      if(grow||Math.abs(dx-pd[0])>.5||Math.abs(dy-pd[1])>.5){const a=e.animate(kf,{duration:560,easing:EASE});if(grow)a.onfinish=a.oncancel=()=>e.style.overflow=''}}
    else{moved.set(e,[0,0]);fresh.add(e);if(par&&fresh.has(par))return;
      e.animate([{opacity:0,transform:`translateX(${dir*28}px) scale(.97)`},{opacity:1,transform:'none'}],{duration:460,delay:70+Math.min(n++,8)*32,easing:EASE,fill:'backwards'})}});
  // Weggefallenes: kurz an alter Stelle stehen lassen und ausblenden
  const gone=new Set([...before.values()].map(v=>v.e));
  before.forEach(({e,r})=>{const par=e.parentElement&&e.parentElement.closest('[data-k]');if(par&&gone.has(par))return;
    e.style.cssText+=`;position:absolute;left:${r.left-br.left}px;top:${r.top-br.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:0`;
    body.appendChild(e);const a=e.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-dir*22}px) scale(.97)`}],{duration:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    a.onfinish=()=>e.remove()})}

/* ---------- Wischen ---------- */
// Der Klick, der direkt auf ein Wischen folgt, öffnet nichts. Kommt keiner (Finger woanders losgelassen), verfällt die Sperre
// nach 400 ms – sonst schluckte sie den nächsten echten Tipp (gefunden 11.12.2026).
function eatClick(el){const f=e=>{e.stopImmediatePropagation();e.preventDefault();el.removeEventListener('click',f,true)};
  el.addEventListener('click',f,true);setTimeout(()=>el.removeEventListener('click',f,true),400)}
// Zeile: rechts = anheften, links = gelesen/ungelesen. Das Symbol taucht im frei werdenden Platz auf.
function swipeRow(r,c){let x0=0,y0=0,dx=0,on=false,act=null,pid=0;
  r.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;dx=0;on=false;pid=e.pointerId});
  r.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!(e.buttons&1)&&e.pointerType==='mouse'||window.pmOpen)return;   // offenes Menü: Finger wählt dort ausconst mx=e.clientX-x0,my=e.clientY-y0;
    if(!on&&Math.abs(mx)>12&&Math.abs(mx)>Math.abs(my)*1.4){on=true;try{r.setPointerCapture(pid)}catch(_){}
      act=document.createElement('div');act.className='sw5';act.style.top=r.offsetTop+'px';act.style.height=r.offsetHeight+'px';r.parentElement.appendChild(act);r.style.transition='none'}
    if(!on)return;e.stopPropagation();dx=Math.max(-120,Math.min(120,mx*.9));r.style.transform=`translateX(${dx}px)`;
    const right=dx>0,hit=Math.abs(dx)>76;act.className='sw5 '+(right?'r':'l')+(hit?' hit':'');act.style.width=Math.abs(dx)+'px';
    act.innerHTML=right?I.pin:SV5.read});
  const end=()=>{if(!on)return;on=false;const hit=Math.abs(dx)>76,right=dx>0;
    r.style.transition='transform .5s cubic-bezier(.2,.9,.25,1.12)';r.style.transform='';
    eatClick(r);
    if(act){const a=act;a.style.transition='width .5s cubic-bezier(.2,.9,.25,1.12),opacity .3s';a.style.width='0';a.style.opacity='0';setTimeout(()=>a.remove(),500)}
    const draw=()=>{const d=body.querySelector('.dock5');d?swap(d,0):renderList(false)};   // alles gleitet an seinen neuen Platz
    if(hit)setTimeout(()=>{if(right){if(window.quickPin)quickPin(c,draw);else{c.pinned=!c.pinned;draw()}toast(c.pinned?'Oben angeheftet':'Nicht mehr angeheftet')}
      else{if(window.quickRead)quickRead(c,draw);else{c.unread=c.unread?0:1;draw()}}},280)};
  r.addEventListener('pointerup',end);r.addEventListener('pointercancel',end)}
// Inhalt: seitlich wischen = Alle ↔ Direkt – überall auf der Seite, auch im leeren Platz unter einer kurzen Liste
// (nicht auf Zeilen, Leisten, Dock und Suche – die haben eigene Bewegungen)
(function(){let x0=0,y0=0,on=false,dx=0,pid=0,ok=false;
  sc.addEventListener('pointerdown',e=>{ok=!$('q').value.trim()&&!e.target.closest('.drow,.l3now,.dock5,.kempty,.kreq,.l3top,input,label');x0=e.clientX;y0=e.clientY;on=false;dx=0;pid=e.pointerId});
  sc.addEventListener('pointermove',e=>{if(!ok||e.pointerId!==pid||window.pmOpen)return;const mx=e.clientX-x0,my=e.clientY-y0;
    if(!on&&Math.abs(mx)>16&&Math.abs(mx)>Math.abs(my)*1.6){on=true;try{sc.setPointerCapture(pid)}catch(_){}}
    if(!on)return;const i=PAGES.indexOf(lf),edge=(mx>0&&i===0)||(mx<0&&i===PAGES.length-1);dx=edge?mx*.22:mx*.55;
    body.querySelectorAll(':scope>*:not(.dock5)').forEach(x=>{x.style.transform=`translateX(${dx}px)`;x.style.opacity=1-Math.min(.45,Math.abs(dx)/400)})});
  const end=()=>{if(!on)return;on=false;const kids=body.querySelectorAll(':scope>*:not(.dock5)');
    kids.forEach(x=>{x.style.transition='transform .5s cubic-bezier(.2,.9,.25,1.12),opacity .3s';x.style.transform='';x.style.opacity='';setTimeout(()=>x.style.transition='',520)});
    eatClick(sc);
    const i=PAGES.indexOf(lf),j=i+(dx<0?1:-1);if(Math.abs(dx)>56&&PAGES[j]){kids.forEach(x=>{x.style.transition='none';x.style.transform=''});page(PAGES[j])}};
  sc.addEventListener('pointerup',end);sc.addEventListener('pointercancel',end)})();

renderList=function(anim){
  meb.innerHTML=av(0,40);
  $('adminBtn').style.display=adminMode?'':'none';
  const open=REPORTS.length+Object.values(U).filter(u=>u.pend).length;$('admBadge').style.display=open?'':'none';$('admBadge').textContent=open;
  if(!PAGES.includes(lf))lf='all';
  const vis=C.filter(c=>!c.archived),un=vis.filter(c=>c.unread).length,lr=vis.filter(c=>c.grp).reduce((s,c)=>s+learnersIn(c).size,0);
  $('l3sum').innerHTML=[un?`<b>${un} ungelesen</b>`:'Alles gelesen',lr?`<span class="lv">${lr} ${lr===1?'lernt':'lernen'} gerade</span>`:''].filter(Boolean).join(' · ');
  const q=$('q').value.trim().toLowerCase();body.innerHTML='';$('clist').innerHTML='';let k=0;
  if(!anim)body.classList.add('still');else body.classList.remove('still');

  if(q){ // Suche: Chats + Nachrichten, ohne Abschnitte drumherum
    $('pList').classList.remove('dcmp');
    const cs=C.filter(c=>cName(c).toLowerCase().includes(q));
    if(cs.length){body.appendChild(cap('Chats','',k++));body.appendChild(dList(cs,k++))}
    const hits=[];C.forEach(c=>c.msgs.forEach(m=>{if(m.t&&m.t!=='sys'&&!m.del&&preview(m).toLowerCase().includes(q))hits.push([c,m])}));
    if(hits.length){body.appendChild(cap('Nachrichten','',k++));const w=document.createElement('div');w.className='l3dm glass l3in';
      hits.slice(0,12).forEach(([c,m])=>{const p=preview(m),i=p.toLowerCase().indexOf(q);
        const r=dRow(c,`${cAv(c,40)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b><time>${m.time||''}</time></span><span class="l2"><span>${esc(p.slice(0,i))}<mark>${esc(p.slice(i,i+q.length))}</mark>${esc(p.slice(i+q.length))}</span></span></span>`);
        r.onclick=null;r.addEventListener('click',()=>{openChat(c.id);setTimeout(()=>jump(m.id),500)});w.appendChild(r)});body.appendChild(w)}
    if(!cs.length&&!hits.length)body.insertAdjacentHTML('beforeend','<div class="l3empty"><b>Nichts gefunden</b>Anderes Wort probieren</div>');
    return home()}

  // Dock
  body.appendChild(dock(vis));k++;
  $('pList').classList.toggle('dcmp',cmp);

  // Online: nur wer die App gerade offen hat
  const on=online();
  if(on.length){body.appendChild(cap('Online',`<em>${on.length} in der App</em>`,k++));
    const s=document.createElement('div');s.className='l3now l3in';s.dataset.k='now';s.style.setProperty('--i',k++);
    on.forEach(u=>{const b=document.createElement('button');const f=U[u].focusing;
      b.innerHTML=`<span class="ring">${av(u,52)}</span><span class="nm">${esc(U[u].fn)}</span>${f?'<span class="lr">lernt</span>':''}`;
      b.onclick=()=>startDm(u);s.appendChild(b)});body.appendChild(s)}

  if(lf==='all'){
    const G=vis.filter(c=>c.grp).sort(ord),big=G[0];
    const small=vis.filter(c=>!c.grp&&(c.unread||(typingIn&&typingIn.c===c.id))).sort(ord).slice(0,2);
    const inB=new Set([big,...small].filter(Boolean));
    if(inB.size){const g=document.createElement('div');g.className='bento5';
      if(big)g.appendChild(bigTile(big,k++));small.forEach(c=>g.appendChild(smallTile(c,k++,small.length===1)));body.appendChild(g)}
    const rest=vis.filter(c=>!inB.has(c)).sort(ord);
    if(rest.length){body.appendChild(cap(inB.size?'Weitere Chats':'Chats','',k++));body.appendChild(dList(rest,k++,'dlR'))}
    if(!vis.length)body.insertAdjacentHTML('beforeend','<div class="l3empty"><b>Noch keine Chats</b>Mit + schreibst du jemandem oder trittst einer Gruppe bei.</div>');
  } else {
    const D=vis.filter(c=>!c.grp).sort(ord);
    if(D.length)body.appendChild(dList(D,k++,'dlD'));
    else body.insertAdjacentHTML('beforeend','<div class="l3empty"><b>Noch keine Direktnachrichten</b>Tipp oben auf jemanden, der online ist, oder auf +.</div>');
  }

  const arch=C.filter(c=>c.archived);
  if(arch.length&&lf==='all'){
    if(archOpen){body.appendChild(cap('Archiviert','',k++));body.appendChild(dList(arch,k++,'dlA'))}
    const a=document.createElement('button');a.className='l3arch l3in';a.dataset.k='arch';a.style.setProperty('--i',k++);
    a.innerHTML=`${I.arch}<span>${archOpen?'Archiv ausblenden':'Archiviert ('+arch.length+')'}</span>`;a.onclick=()=>{archOpen=!archOpen;renderList(true)};body.appendChild(a)}
  rings();home()};
})();

/* ---------- Menü wie bei Apple + Schnellansicht (12.12.2026, Vorschau druckmenue-vorschau.html abgenommen) ----------
   Ein Menü wächst aus dem Knopf/der Zeile, der Rest wird unscharf. Die Einträge kommen aus den vorhandenen Blättern
   (newSheet, rowMenu …): das Blatt baut sich unsichtbar auf, seine Zeilen ziehen mit ihren Aktionen ins Menü um –
   so bleibt jede Aktion (auch die aus chat-live/-kontakte/-stumm) genau gleich.
   Nach dem Gedrückt-halten kann der Finger zum Eintrag gleiten und loslassen = ausführen. */
(function(){
const ph=$('ph');let open5=null;window.pmOpen=false;
// Klick, der direkt nach einer Aktion beim Loslassen kommt, schlucken (sonst schließt er das Blatt, das die Aktion öffnet)
function eat(){const f=e=>{e.stopPropagation();e.preventDefault();document.removeEventListener('click',f,true)};document.addEventListener('click',f,true);setTimeout(()=>document.removeEventListener('click',f,true),450)}
function grab(fn){if($('sh').classList.contains('on'))closeSheet();fn();$('sh').classList.remove('on');$('scrim').classList.remove('on');
  return [...$('sb').querySelectorAll('.group')].map(g=>[...g.querySelectorAll('button.row')]).filter(g=>g.length)}
// freier Platz: oben Statusleiste (--top), unten Leiste der App + Gestenleiste (--bot, --bar) – sonst liegt das Menü in der App dahinter (Fehler 12.12.2026)
function insets(){const s=getComputedStyle(ph),n=k=>parseFloat(s.getPropertyValue(k))||0;return {t:n('--top'),b:n('--bot')+n('--bar')}}
function show(groups,o){if(open5)open5.close();
  const P=ph.getBoundingClientRect(),scr=document.createElement('div'),m=document.createElement('div');scr.className='pm5s';m.className='pm5';m.setAttribute('role','menu');
  groups.forEach(g=>{const w=document.createElement('div');w.className='pm5g';g.forEach(b=>{b.classList.add('pm5i');b.setAttribute('role','menuitem');w.appendChild(b)});m.appendChild(w)});
  m.querySelectorAll('.pm5i').forEach((b,i)=>b.style.setProperty('--d',(60+i*28)+'ms'));
  ph.append(scr);
  // Knopf (Plus) bleibt scharf über dem Schleier: Kopie an gleicher Stelle, die sich zum × dreht
  let keep=null;if(o.keep){const r=o.keep.getBoundingClientRect();keep=o.keep.cloneNode(true);keep.removeAttribute('id');keep.classList.add('pm5k');
    Object.assign(keep.style,{left:(r.left-P.left)+'px',top:(r.top-P.top)+'px'});ph.append(keep);o.keep.style.visibility='hidden';keep.onclick=()=>close()}
  if(o.card)ph.append(o.card);
  ph.append(m);
  const W=ph.clientWidth,H=ph.clientHeight-insets().b,mw=m.offsetWidth,mh=m.offsetHeight;
  let x,y,ox,oy='0%';
  if(o.place){({x,y}=o.place(mw,mh));ox=50}
  else{const ax=o.x-P.left;x=Math.max(12,Math.min(W-12-mw,o.right?ax-mw:ax-mw/2));y=o.y-P.top;
    if(y+mh>H-16){y=Math.max(16,(o.above!=null?o.above-P.top:y)-mh-10);oy='100%'}ox=Math.max(0,Math.min(100,(ax-x)/mw*100))}
  m.style.left=x+'px';m.style.top=y+'px';m.style.setProperty('--ox',ox+'%');m.style.setProperty('--oy',oy);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{scr.classList.add('on');m.classList.add('on');if(keep)keep.classList.add('open')}));
  let done=false,downIn=false;
  const hit=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.closest?el.closest('.pm5i'):null};
  const hot=r=>m.querySelectorAll('.pm5i').forEach(b=>b.classList.toggle('hot',b===r));
  // Finger muss erst zum Eintrag gezogen werden (wie bei Apple): bloßes Loslassen nach dem Halten löst nichts aus,
  // auch wenn das Menü unter dem Finger aufgeht (Fehler 12.12.2026: Schnellansicht schaltete gleich stumm)
  let sx=null,sy=0,moved=false;
  const mv=e=>{if(e.pointerType==='mouse'&&!e.buttons)return;if(sx==null){sx=e.clientX;sy=e.clientY}else if(Math.hypot(e.clientX-sx,e.clientY-sy)>10)moved=true;if(moved)hot(hit(e))};
  const up=e=>{const r=hit(e);hot(null);if(r&&!downIn&&moved){r.click();eat()}downIn=false;sx=null;moved=false};
  const tm=e=>{if(e.cancelable&&!e.target.closest('input'))e.preventDefault()};   // solange offen: Liste scrollt nicht unter dem Finger
  const key=e=>{if(e.key==='Escape')close()};
  m.addEventListener('pointerdown',()=>downIn=true,true);if(o.card)o.card.addEventListener('pointerdown',()=>downIn=true,true);
  m.addEventListener('click',e=>{if(e.target.closest('.pm5i'))close()});
  document.addEventListener('pointermove',mv,true);document.addEventListener('pointerup',up,true);
  document.addEventListener('touchmove',tm,{passive:false});document.addEventListener('keydown',key);
  scr.addEventListener('pointerdown',e=>{e.preventDefault();close();eat()});
  function close(){if(done)return;done=true;open5=null;window.pmOpen=false;
    document.removeEventListener('pointermove',mv,true);document.removeEventListener('pointerup',up,true);
    document.removeEventListener('touchmove',tm);document.removeEventListener('keydown',key);
    m.classList.remove('on');m.classList.add('out');scr.classList.remove('on');if(keep)keep.classList.remove('open');o.onClose&&o.onClose();
    setTimeout(()=>{m.remove();scr.remove();if(keep){keep.remove();o.keep.style.visibility=''}},380)}
  open5={close,menu:m};window.pmOpen=true;return open5}
window.pmClose=()=>open5&&open5.close();
window.pmFromSheet=(fn,o)=>{const g=(o&&o.groups)||grab(fn);if(!g.length)return null;return show(g,o||{})};
/* Vorbereiten, solange der Finger noch drückt (12.12.2026, Ruckler beim Aufgehen): die Einträge entstehen ~200 ms nach dem
   Aufsetzen, beim Aufgehen nach 450 ms läuft dann nur noch die Bewegung */
let prep=null;
window.qvPrep=c=>{try{prep={c,g:grab(()=>rowMenu(c)),t:Date.now()}}catch(e){prep=null}};
window.qvTake=c=>{const p=prep;prep=null;return p&&p.c===c&&Date.now()-p.t<3000&&p.g.length?p.g:null};
window.qvArm=(el,c)=>{let t=0;el.addEventListener('pointerdown',e=>{if(e.button>0||window.pmOpen)return;clearTimeout(t);t=setTimeout(()=>qvPrep(c),200)});
  ['pointerup','pointercancel','pointermove'].forEach(k=>el.addEventListener(k,e=>{if(k!=='pointermove'||e.buttons===0)clearTimeout(t)}))};

/* Chat gedrückt halten: Zeile wächst zur Schnellansicht (letzte Nachrichten, direkt antworten), darunter das Menü */
window.quickView=function(c,el){
  let r=el.getBoundingClientRect();const P=ph.getBoundingClientRect(),IN=insets(),H=ph.clientHeight-IN.b,T=Math.max(56,IN.t+12);
  const ms=(c.msgs||[]).filter(m=>m.t&&m.t!=='sys'&&!m.del).slice(-6);
  const who=m=>c.grp&&m.f!==0&&U[m.f]?`<i>${esc(U[m.f].fn||name(m.f))}</i>`:'';
  const p=c.grp?'':(U[c.with]||{});
  const q=document.createElement('div');q.className='qv5';
  q.innerHTML=`<div class="qh">${cAv(c,34)}<b>${esc(cName(c))}</b><small>${c.grp?((c.mem||[]).length+' Mitglieder'):(p.on?'online':'')}</small></div>
    <div class="qm">${ms.map(m=>`<div class="qb ${m.f===0?'me':'in'}">${who(m)}<span>${esc(preview(m))}</span></div>`).join('')||'<div class="qe">Noch keine Nachrichten</div>'}</div>
    <div class="qr"><input placeholder="Antworten …" enterkeyhint="send" aria-label="Antworten"><button class="qs" aria-label="Senden"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
  let t0=r.top-P.top,rl=r.left-P.left;const L=16,FW=ph.clientWidth-2*L;
  q.querySelectorAll('.qb').forEach((b,i)=>b.style.setProperty('--d',(120+i*45)+'ms'));
  /* Fehler 13.12.2026 (Chat doppelt zu sehen): Der Abgleich mit dem Server baut die Liste alle paar Sekunden neu auf –
     die neu gebaute Zeile war sichtbar, während die Vorschau darüber schwebte. Jetzt wird jede neu entstandene Zeile
     desselben Chats sofort mit verborgen, und beim Schließen fliegt die Vorschau zur aktuellen Zeile zurück. */
  const key=el.dataset.k,curEl=()=>(key&&[...ph.querySelectorAll('[data-k="'+key+'"]')].find(x=>!x.closest('.qv5')&&x.isConnected))||el;
  el.style.visibility='hidden';
  const keepHidden=new MutationObserver(()=>{const e=curEl();if(e!==el){el=e;el.style.visibility='hidden'}});
  keepHidden.observe(ph,{childList:true,subtree:true});
  let CH=Math.min(290,H*.42),top=0;
  /* Flüssig (12.12.2026): die Karte hat sofort ihre Endgröße und wird nur aufgezogen (clip-path + translate, ohne Layout je Bild).
     Ausgangslage: verschoben auf die Höhe der Zeile und auf deren Umriss zugeschnitten. */
  /* Anzeigefehler 13.12.2026: bei langem Menü war die Karte so niedrig, dass die letzte Nachricht oben unter dem Kopf
     angeschnitten war. Jetzt: Was nicht ganz passt, fällt weg; die letzte Nachricht wird notfalls sauber mit „…“ gekürzt. */
  const fit=()=>{const box=q.querySelector('.qm'),bs=[...box.querySelectorAll('.qb')];if(!bs.length)return;
    const cs=getComputedStyle(box),room=box.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    let used=0,keep=0;for(let i=bs.length-1;i>=0;i--){const h=bs[i].offsetHeight+(keep?6:0);if(used+h>room&&keep)break;used+=h;keep++}
    bs.slice(0,bs.length-keep).forEach(b=>b.remove());
    const last=bs[bs.length-1];if(last.offsetHeight>room){const lh=parseFloat(getComputedStyle(last).lineHeight)||18;
      last.classList.add('qcut');last.style.setProperty('--ql',Math.max(1,Math.floor((room-(last.offsetHeight-last.querySelector('span').offsetHeight))/lh)))}   // gekürzt wird nur der Text (span), Name und Innenabstand bleiben
    box.classList.toggle('full',keep>1)};   // Ausblenden oben nur, wenn mehrere Nachrichten übereinander stehen
  const fromRow=()=>{const v=(k,x)=>q.style.setProperty(k,Math.max(0,x)+'px');
    q.style.translate='0 '+(t0-top)+'px';v('--ct',0);v('--cl',rl-L);v('--cr',L+FW-rl-r.width);v('--cb',CH-r.height);q.style.setProperty('--crr','18px')};
  const ctl=pmFromSheet(()=>rowMenu(c),{card:q,groups:qvTake(c),
    // Karte so hoch wie möglich (höchstens 290), aber Karte + Menü passen immer zwischen Statusleiste und App-Leiste
    place:(mw,mh)=>{CH=Math.max(150,Math.min(CH,H-T-mh-30));top=Math.max(T,Math.min(t0-24,H-CH-mh-30));
      Object.assign(q.style,{left:L+'px',width:FW+'px',top:top+'px',height:CH+'px',transition:'none'});fit();fromRow();
      return {x:(ph.clientWidth-mw)/2,y:top+CH+10}},
    onClose:()=>{q.classList.remove('done');q.offsetWidth;q.classList.remove('on');
      const nr=curEl().getBoundingClientRect();if(nr.height){t0=nr.top-P.top;rl=nr.left-P.left;r=nr}   // Liste neu gebaut/verschoben: Ziel ist die Zeile von jetzt
      fromRow();   // erst Zuschnitt zurück (none → inset lässt sich nicht animieren)
      /* Überblenden statt Umspringen (13.12.2026): Die Vorschau hat ein anderes Aussehen als die Glas-Kachel – am Ende
         sprang das Bild um. Jetzt blendet die echte Kachel während des Zurückfliegens ein und die Vorschau aus. */
      keepHidden.disconnect();const row=curEl();
      row.style.opacity='0';row.style.visibility='';row.offsetWidth;
      row.style.transition='opacity .32s ease-out 60ms';row.style.opacity='1';
      q.style.transition='clip-path .5s var(--spring),translate .5s var(--spring),opacity .26s ease-in 90ms';q.style.opacity='0';
      setTimeout(()=>{q.remove();row.style.transition='';row.style.opacity=''},480)}});
  if(!ctl){keepHidden.disconnect();q.remove();el.style.visibility='';return}
  q.offsetWidth;q.style.transition='';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{q.style.translate='0 0';['--ct','--cl','--cr','--cb'].forEach(k=>q.style.setProperty(k,'0px'));q.style.setProperty('--crr','22px');q.classList.add('on');
    // nach dem Aufziehen Zuschnitt weg, damit der Schatten sichtbar wird
    setTimeout(()=>{if(q.classList.contains('on'))q.classList.add('done')},480)}));
  const inp=q.querySelector('input'),box=q.querySelector('.qm');
  // Tippen ins Feld: Menü weicht, die Vorschau rückt nach oben (Platz für die Tastatur)
  inp.addEventListener('focus',()=>{ctl.menu.classList.add('away');q.style.translate='0 '+(T-top)+'px'});
  // App: über sendMine (mit allen Prüfungen: stumm, Wartung) in diesen Chat; Vorschau ohne Server: Nachricht nur anhängen
  const send=()=>{const t=inp.value.trim();if(!t)return;
    if(window.LIVE){const was=cur;cur=c;try{sendMine({t:'text',text:t})}finally{cur=was}}else push({t:'text',text:t,f:0,time:now(),r:2},c);
    inp.value='';const b=document.createElement('div');b.className='qb me';b.textContent=t;box.appendChild(b);box.scrollTop=1e6;inp.focus()};
  [q.querySelector('.qh'),box].forEach(x=>x.addEventListener('click',()=>{ctl.close();openChat(c.id)}));   // Vorschau antippen = Chat öffnen
  q.querySelector('.qs').onclick=send;inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();send()}})};
})();
