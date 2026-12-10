/* Chat-Übersicht v3 – ersetzt nur renderList und baut den Kopf der Liste um. Daten und alle anderen Seiten bleiben. */
(function(){
const sc=$('listScroll'),back=$('lBack');
const top=document.createElement('div');top.className='l3top';
top.innerHTML='<span class="sp"></span>';
sc.insertBefore(top,back);top.insertBefore(back,top.firstChild);
// vorhandene Knöpfe (mit ihren Aktionen) in die obere Leiste umziehen
['adminBtn','setBtn'].forEach(id=>{const b=$(id);if(b){b.classList.remove('ibtn');b.classList.add('ib3');top.appendChild(b)}});
const meb=document.createElement('button');meb.className='meb press';meb.id='meAv';meb.setAttribute('aria-label','Dein Status');meb.onclick=()=>statusSheet();top.appendChild(meb);

const ti=document.createElement('div');ti.className='l3title';
ti.innerHTML='<div class="tt"><h1>Chats</h1><p id="l3sum"></p></div><button class="l3new press" id="l3new" aria-label="Neu"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
sc.insertBefore(ti,top.nextSibling);$('l3new').onclick=()=>newSheet();

const se=document.createElement('label');se.className='l3search glass';
se.innerHTML='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>';
const qi=$('q');qi.placeholder='Suchen';sc.insertBefore(se,ti.nextSibling);se.appendChild(qi);

// #clist bleibt stehen: dort zeigt der Live-Chat „Chats werden geladen …", bis die Liste da ist
const body=document.createElement('div');body.id='l3body';sc.insertBefore(body,$('clist'));

const F=[['all','Alle'],['unread','Ungelesen'],['grp','Gruppen'],['dm','Direkt']];

function online(){return Object.keys(U).map(Number).filter(u=>u!==0&&U[u]&&U[u].on&&!U[u].pend&&!U[u].ban&&(!window.canSee||canSee(u)))
  .sort((a,b)=>(U[b].focusing?1:0)-(U[a].focusing?1:0)||name(a).localeCompare(name(b),'de'))}
function tm(c){return `<time class="${c.unread&&!c.muted?'u':''}">${lastTime(c)}</time>`}
function marks(c){return (c.muted?I.mute.replace('<svg','<svg class="ico"'):'')+(c.pinned?I.pin.replace('<svg','<svg class="ico"'):'')+(c.unread?`<i class="n3 ${c.muted?'mut':''}">${c.unread}</i>`:'')}
function line(c){const ty=typingIn&&typingIn.c===c.id;
  return ty?`<span class="typ">${esc(c.grp?U[typingIn.u].fn+' schreibt …':'schreibt …')}</span>`:`<span>${last(c)}</span>`}

function gCard(c,i){const b=document.createElement('button');b.className='gcard glass l3in'+(c.unread?' unr':'');b.style.setProperty('--i',i);b.dataset.k='c'+c.id;
  const mem=(c.mem||[]).filter(u=>u!==0&&U[u]);const on=mem.filter(u=>U[u].on).length;const lrn=learnersIn(c).size;
  b.innerHTML=`<div class="r1">${gav(c,46)}<div class="tx"><b>${esc(c.name)}</b><small>${TYPES[c.type]||'Gruppe'} · ${(c.mem||[]).length} Mitglieder</small></div>${tm(c)}</div>
   <div class="msg">${line(c)}${marks(c)}</div>
   <div class="r3"><span class="stack">${mem.slice(0,4).map(u=>av(u,24,false)).join('')}</span><span class="mc">${on?on+' online':''}</span>${lrn?`<span class="live"><i></i>${lrn} ${lrn===1?'lernt':'lernen'} gerade</span>`:''}</div>`;
  longPress(b,()=>rowMenu(c),()=>openChat(c.id));return b}
function dRow(c,html){const b=document.createElement('button');b.className='drow'+(c.unread?' unr':'');b.dataset.k='c'+c.id;
  b.innerHTML=html||`${cAv(c,48)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b>${tm(c)}</span><span class="l2">${line(c)}${marks(c)}</span></span>`;
  longPress(b,()=>rowMenu(c),()=>openChat(c.id));return b}
function dList(list,i,key){const w=document.createElement('div');w.className='l3dm glass l3in';w.style.setProperty('--i',i);if(key)w.dataset.k=key;list.forEach(c=>w.appendChild(dRow(c)));return w}
function cap(t,extra,i){const d=document.createElement('div');d.className='l3cap l3in';d.style.setProperty('--i',i);d.dataset.k='cap'+t;d.innerHTML=`<span>${t}</span>${extra||''}`;return d}

/* Filter wechseln ohne harten Schnitt (Wunsch 09.12.2026):
   Was bleibt, gleitet an seinen neuen Platz; was neu ist, schwebt aus der Richtung des Tabs herein;
   was wegfällt, blendet zur anderen Seite aus. Der Umschalter selbst bleibt stehen, die Linse gleitet weiter. */
const EASE='cubic-bezier(.2,.9,.25,1)';
function swap(oldSeg,dir){const R=e=>e.getBoundingClientRect();
  const before=new Map();body.querySelectorAll('[data-k]').forEach(e=>before.set(e.dataset.k,{e,r:R(e)}));
  const y=sc.scrollTop;renderList(false);
  const ns=body.querySelector('.l3seg');if(ns&&ns!==oldSeg)ns.replaceWith(oldSeg);
  sc.scrollTop=y;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const br=R(body),moved=new Map(),fresh=new Set();let n=0;
  body.querySelectorAll('[data-k]').forEach(e=>{const b=before.get(e.dataset.k),r=R(e);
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

renderList=function(anim){
  meb.innerHTML=av(0,40);
  $('adminBtn').style.display=adminMode?'':'none';
  const open=REPORTS.length+Object.values(U).filter(u=>u.pend).length;$('admBadge').style.display=open?'':'none';$('admBadge').textContent=open;
  const vis=C.filter(c=>!c.archived),un=vis.filter(c=>c.unread).length,lr=vis.filter(c=>c.grp).reduce((s,c)=>s+learnersIn(c).size,0);
  $('l3sum').innerHTML=[un?`<b>${un} ungelesen</b>`:'Alles gelesen',lr?`<span class="lv">${lr} ${lr===1?'lernt':'lernen'} gerade</span>`:''].filter(Boolean).join(' · ');
  const q=$('q').value.trim().toLowerCase();body.innerHTML='';$('clist').innerHTML='';let k=0;
  if(!anim)body.classList.add('still');else body.classList.remove('still');

  if(q){ // Suche: Chats + Nachrichten, ohne Abschnitte drumherum
    const cs=C.filter(c=>cName(c).toLowerCase().includes(q));
    if(cs.length){body.appendChild(cap('Chats','',k++));body.appendChild(dList(cs,k++))}
    const hits=[];C.forEach(c=>c.msgs.forEach(m=>{if(m.t&&m.t!=='sys'&&!m.del&&preview(m).toLowerCase().includes(q))hits.push([c,m])}));
    if(hits.length){body.appendChild(cap('Nachrichten','',k++));const w=document.createElement('div');w.className='l3dm glass l3in';
      hits.slice(0,12).forEach(([c,m])=>{const p=preview(m),i=p.toLowerCase().indexOf(q);
        const r=dRow(c,`${cAv(c,40)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b><time>${m.time||''}</time></span><span class="l2"><span>${esc(p.slice(0,i))}<mark>${esc(p.slice(i,i+q.length))}</mark>${esc(p.slice(i+q.length))}</span></span></span>`);
        r.onclick=null;r.addEventListener('click',()=>{openChat(c.id);setTimeout(()=>jump(m.id),500)});w.appendChild(r)});body.appendChild(w)}
    if(!cs.length&&!hits.length)body.insertAdjacentHTML('beforeend','<div class="l3empty"><b>Nichts gefunden</b>Anderes Wort probieren</div>');
    return home()}

  // Gerade da
  const on=online();
  if(on.length&&lf==='all'){body.appendChild(cap('Gerade da',`<em>${on.length} online</em>`,k++));
    const s=document.createElement('div');s.className='l3now l3in';s.dataset.k='now';s.style.setProperty('--i',k++);
    on.forEach(u=>{const b=document.createElement('button');const f=U[u].focusing;
      b.innerHTML=`<span class="ring">${av(u,52)}</span><span class="nm">${esc(U[u].fn)}</span>${f?'<span class="lr">lernt</span>':''}`;
      b.onclick=()=>startDm(u);s.appendChild(b)});body.appendChild(s)}

  // Umschalter
  const seg=document.createElement('div');seg.className='l3seg glass l3in';seg.dataset.k='seg';seg.style.setProperty('--i',k++);
  seg.innerHTML='<span class="lens"></span>'+F.map(([f,t])=>`<button data-f="${f}" class="${lf===f?'on':''}">${t}${f==='unread'&&un?`<i>${un}</i>`:''}</button>`).join('');
  body.appendChild(seg);
  const lens=seg.querySelector('.lens'),put=(b,inst)=>{if(inst)lens.style.transition='none';lens.style.left=b.offsetLeft+'px';lens.style.width=b.offsetWidth+'px';if(inst){lens.offsetWidth;lens.style.transition=''}};
  requestAnimationFrame(()=>put(seg.querySelector('button.on'),true));
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(lf===b.dataset.f)return;const ix=f=>F.findIndex(x=>x[0]===f),dir=ix(b.dataset.f)>ix(lf)?1:-1;
    seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));put(b);lf=b.dataset.f;swap(seg,dir)});

  const pick=c=>lf==='all'||(lf==='unread'&&c.unread)||(lf==='grp'&&c.grp)||(lf==='dm'&&!c.grp);
  const ord=(a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(b.unread?1:0)-(a.unread?1:0);
  const G=vis.filter(c=>c.grp&&pick(c)).sort(ord),D=vis.filter(c=>!c.grp&&pick(c)).sort(ord);
  if(G.length){if(lf!=='grp')body.appendChild(cap('Gruppen','',k++));const g=document.createElement('div');g.className='l3grp';G.forEach(c=>g.appendChild(gCard(c,k++)));body.appendChild(g)}
  if(D.length){if(lf!=='dm')body.appendChild(cap('Direkt','',k++));body.appendChild(dList(D,k++,'dlD'))}
  if(!G.length&&!D.length)body.insertAdjacentHTML('beforeend',lf==='unread'?'<div class="l3empty"><b>Alles gelesen</b>Neue Nachrichten erscheinen hier.</div>':'<div class="l3empty"><b>Noch keine Chats</b>Mit + schreibst du jemandem oder trittst einer Gruppe bei.</div>');

  const arch=C.filter(c=>c.archived);
  if(arch.length&&lf==='all'){
    if(archOpen){body.appendChild(cap('Archiviert','',k++));body.appendChild(dList(arch,k++,'dlA'))}
    const a=document.createElement('button');a.className='l3arch l3in';a.dataset.k='arch';a.style.setProperty('--i',k++);
    a.innerHTML=`${I.arch}<span>${archOpen?'Archiv ausblenden':'Archiviert ('+arch.length+')'}</span>`;a.onclick=()=>{archOpen=!archOpen;renderList(true)};body.appendChild(a)}
  home()};
})();
