/* Chat-Übersicht (14.12.2026 neu geordnet – Wunsch „man hat ja keinen Überblick“) – ersetzt nur renderList und baut den Kopf der Liste um.
   Jeder Chat steht genau einmal in EINER Liste: angeheftet zuerst, danach der neueste oben. Lesen ändert die Reihenfolge nie.
   Umschalter Alle · Gruppen · Kontakte (nur Text, wie alle Umschalter der App); er rollt mit der Seite weg – nichts klebt, nichts ändert
   beim Scrollen seine Größe (das schmaler werdende Dock davor ließ die Seite springen).
   Seitlich wischen = nächster Reiter, eine Zeile wischen = anheften (rechts) / gelesen (links). Daten und alle anderen Seiten bleiben. */
(function(){
const sc=$('listScroll'),back=$('lBack');
const top=document.createElement('div');top.className='l3top';
top.innerHTML='<span class="sp"></span>';
sc.insertBefore(top,back);top.insertBefore(back,top.firstChild);
// vorhandene Knöpfe (mit ihren Aktionen) in die obere Leiste umziehen
['adminBtn','setBtn'].forEach(id=>{const b=$(id);if(b){b.classList.remove('ibtn');b.classList.add('ib3');top.appendChild(b)}});
top.style.display='none';   // eine Kopfzeile: Titel · (Verwaltung) · Bild · Plus. Das Bild führt zu den Einstellungen, gedrückt halten = Status
const meb=document.createElement('button');meb.className='meb press';meb.id='meAv';meb.setAttribute('aria-label','Profil und Einstellungen');meb.onclick=()=>$('setBtn').click();

const ti=document.createElement('div');ti.className='l3title';
/* Plus (12.12.2026, Vorschau druckmenue-vorschau.html abgenommen): abgerundetes Quadrat, Antippen → Plus dreht zum ×, Menü wächst aus dem Knopf */
ti.innerHTML='<div class="tt"><h1>Chats</h1></div><button class="l3new" id="l3new" aria-label="Neu"><i></i><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
sc.insertBefore(ti,top.nextSibling);ti.insertBefore($('adminBtn'),$('l3new'));ti.insertBefore(meb,$('l3new'));halt(meb,()=>statusSheet());
{const b=$('l3new');b.addEventListener('pointerdown',()=>b.classList.add('dn'));['pointerup','pointerleave','pointercancel'].forEach(x=>b.addEventListener(x,()=>b.classList.remove('dn')));
 b.onclick=()=>{if(b.classList.contains('open'))return window.pmClose&&pmClose();const r=b.getBoundingClientRect();b.classList.add('open');
   pmFromSheet(()=>newSheet(),{x:r.right,y:r.bottom+8,right:true,keep:b,onClose:()=>b.classList.remove('open')})}}

const se=document.createElement('label');se.className='l3search glass';
se.innerHTML='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>';
const qi=$('q');qi.placeholder='Suchen';sc.insertBefore(se,ti.nextSibling);se.appendChild(qi);

// #clist bleibt stehen: dort zeigt der Live-Chat „Chats werden geladen …", bis die Liste da ist
const body=document.createElement('div');body.id='l3body';sc.insertBefore(body,$('clist'));

const SV5={read:'<svg viewBox="0 0 24 24"><path d="M4 12.5l4.5 4.5L20 6"/></svg>'};
const PAGES=['all','neu','grp'];
// Gedrückt halten auf etwas, das schon einen eigenen Tipp hat (der Klick danach wird geschluckt)
function halt(el,fn){let t,lp=false,x,y;el.addEventListener('pointerdown',e=>{if(e.button>0||window.pmOpen)return;lp=false;x=e.clientX;y=e.clientY;clearTimeout(t);t=setTimeout(()=>{lp=true;fn()},450)});
  el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>8)clearTimeout(t)});['pointerup','pointercancel','pointerleave'].forEach(v=>el.addEventListener(v,()=>clearTimeout(t)));
  el.addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(t);if(!lp&&!window.pmOpen){lp=true;fn()}});el.addEventListener('click',e=>{if(lp){lp=false;e.preventDefault();e.stopImmediatePropagation()}},true)}

function tm(c){return `<time class="${c.unread&&!c.muted?'u':''}">${lastTime(c)}</time>`}
/* Lernt in der Gruppe gerade jemand, steht das grün in der Zeile */
const lernt=c=>{const n=c.grp?learnersIn(c).size:0;return n?`<em class="lz5">${n} ${n===1?'lernt':'lernen'}</em>`:''};
function marks(c){return lernt(c)+(c.muted?I.mute.replace('<svg','<svg class="ico"'):'')+(c.pinned?I.pin.replace('<svg','<svg class="ico"'):'')+(c.unread?`<i class="n3 ${c.muted?'mut':''}">${c.unread}</i>`:'')}
function line(c){const ty=tippText(c);
  return ty?`<span class="typ">${esc(ty)}</span>`:`<span>${last(c)}</span>`}
/* Reihenfolge: angeheftet, dann letzte Nachricht (auch „Gruppe erstellt“, „beigetreten“); leerer Chat = Zeitpunkt, zu dem er angelegt wurde */
const zuletzt=c=>{for(let i=c.msgs.length-1;i>=0;i--){const m=c.msgs[i];if(m.t&&m.at)return Date.parse(m.at)||0}return c.createdAt||0};
const ord=(a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||zuletzt(b)-zuletzt(a);

function dRow(c,html){const b=document.createElement('button');b.className='drow'+(c.unread?' unr':'');b.dataset.k='c'+c.id;
  b.innerHTML=html||`${cAv(c,48)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b>${tm(c)}</span><span class="l2">${line(c)}${marks(c)}</span></span>`;
  longPress(b,()=>quickView(c,b),()=>openChat(c.id));window.qvArm&&qvArm(b,c);if(!html)swipeRow(b,c);return b}
function dList(list,i,key){const w=document.createElement('div');w.className='l3dm glass l3in';w.style.setProperty('--i',i);if(key)w.dataset.k=key;list.forEach(c=>w.appendChild(dRow(c)));return w}
function cap(t,extra,i){const d=document.createElement('div');d.className='l3cap l3in';d.style.setProperty('--i',i);d.dataset.k='cap'+t;d.innerHTML=`<span>${t}</span>${extra||''}`;return d}

/* ---------- Umschalter: EIN Element für immer – so bleibt die Linse stehen, wenn die Liste neu gezeichnet wird ---------- */
const seg5=document.createElement('div');seg5.className='l3seg dock5 glass';seg5.dataset.k='seg';
seg5.innerHTML='<span class="lens"></span>'+[['all','Alle'],['neu','Ungelesen'],['grp','Gruppen']].map(([f,t])=>`<button data-f="${f}"><span>${t}</span><i class="n3" hidden></i></button>`).join('');
seg5.querySelectorAll('button').forEach(b=>b.onclick=()=>page(b.dataset.f,seg5));
const linse=inst=>{const l=seg5.querySelector('.lens'),b=seg5.querySelector('button.on');if(!b)return;if(inst)l.style.transition='none';l.style.left=b.offsetLeft+'px';l.style.width=b.offsetWidth+'px';if(inst)requestAnimationFrame(()=>l.style.transition='')};
function dock(vis){const laut=L=>L.filter(c=>c.unread&&!c.muted).length,z={neu:laut(vis)+(window.anfZahl?anfZahl():0)};   // offene Anfragen zählen bei „Ungelesen“ mit
  seg5.querySelectorAll('button').forEach(b=>{const f=b.dataset.f,i=b.querySelector('i'),n=z[f];if(b.classList.contains('on')!==(lf===f))b.classList.toggle('on',lf===f);if(i.hidden!==!n)i.hidden=!n;if(i.textContent!==String(n||''))i.textContent=n||''});
  requestAnimationFrame(()=>linse(true));return seg5}
function page(f,seg){if(f==='con')return pickPerson();if(lf===f||!PAGES.includes(f))return;const dir=PAGES.indexOf(f)>PAGES.indexOf(lf)?1:-1;seg=seg||body.querySelector('.dock5');
  if(seg){seg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.f===f));const b=seg.querySelector('button.on'),l=seg.querySelector('.lens');if(b&&l){l.style.left=b.offsetLeft+'px';l.style.width=b.offsetWidth+'px'}}
  lf=f;if(seg)swap(seg,dir);else renderList(true)}
window.chatPage=page;
/* Änderungen vom Server zeichnen die Liste nie, während ein Finger drauf liegt oder sie noch rollt – erst, wenn sie ruht.
   (Vorher wurde sie mitten im Scrollen neu aufgebaut: Ruckler, und der gehaltene Chat war plötzlich ein anderes Element.) */
let finger=false,rollt=0,warte=0;const ruhig=()=>!finger&&Date.now()-rollt>160;
function spaeter(){clearTimeout(warte);warte=setTimeout(()=>{if(!ruhig())return spaeter();if(shown==='pList')renderList(false)},180)}
sc.addEventListener('scroll',()=>{rollt=Date.now()},{passive:true});
// touchend am berührten Element selbst hören: wird es inzwischen entfernt, käme das Loslassen oben nie an
sc.addEventListener('touchstart',e=>{finger=true;const los=()=>{finger=false};['touchend','touchcancel'].forEach(t=>e.target.addEventListener(t,los,{passive:true,once:true}))},{passive:true});
renderListIfShown=function(){if(shown!=='pList')return;ruhig()?renderList(false):spaeter()};

/* Filter wechseln ohne harten Schnitt (Wunsch 09.12.2026):
   Was bleibt, gleitet an seinen neuen Platz; was neu ist, schwebt aus der Richtung des Tabs herein;
   was wegfällt, blendet zur anderen Seite aus. Der Umschalter selbst bleibt stehen, die Linse gleitet weiter. */
const EASE='cubic-bezier(.2,.9,.25,1)';
function swap(oldSeg,dir){const R=e=>e.getBoundingClientRect();
  const before=new Map();body.querySelectorAll('[data-k]').forEach(e=>before.set(e.dataset.k,{e,r:R(e)}));
  renderList(false);   // behält die Scrollposition und den Umschalter selbst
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
  r.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!(e.buttons&1)&&e.pointerType==='mouse'||window.pmOpen)return;   // offenes Menü: Finger wählt dort aus
    const mx=e.clientX-x0,my=e.clientY-y0;
    if(!on&&Math.abs(mx)>12&&Math.abs(mx)>Math.abs(my)*1.4){on=true;try{r.setPointerCapture(pid)}catch(_){}
      act=document.createElement('div');act.className='sw5';act.style.top=r.offsetTop+'px';act.style.height=r.offsetHeight+'px';r.parentElement.appendChild(act);r.style.transition='none'}
    if(!on)return;e.stopPropagation();dx=Math.max(-120,Math.min(120,mx*.9));r.style.transform=`translateX(${dx}px)`;
    const right=dx>0,hit=Math.abs(dx)>76;act.className='sw5 '+(right?'r':'l')+(hit?' hit':'');act.style.width=Math.abs(dx)+'px';
    act.innerHTML=right?I.pin:SV5.read});
  const end=()=>{if(!on)return;on=false;const hit=Math.abs(dx)>76,right=dx>0;
    r.style.transition='transform .5s var(--spring)';r.style.transform='';
    eatClick(r);
    if(act){const a=act;a.style.transition='width .5s var(--spring),opacity .3s';a.style.width='0';a.style.opacity='0';setTimeout(()=>a.remove(),500)}
    const draw=()=>{const d=body.querySelector('.dock5');d?swap(d,0):renderList(false)};   // alles gleitet an seinen neuen Platz
    if(hit)setTimeout(()=>{if(right){if(window.quickPin)quickPin(c,draw);else{c.pinned=!c.pinned;draw()}toast(c.pinned?'Oben angeheftet':'Nicht mehr angeheftet')}
      else{if(window.quickRead)quickRead(c,draw);else{c.unread=c.unread?0:1;draw()}}},280)};
  r.addEventListener('pointerup',end);r.addEventListener('pointercancel',end)}
// Inhalt: seitlich wischen = Alle ↔ Kontakte – überall auf der Seite, auch im leeren Platz unter einer kurzen Liste
// (nicht auf Zeilen, Leisten, Dock und Suche – die haben eigene Bewegungen)
(function(){let x0=0,y0=0,on=false,dx=0,pid=0,ok=false;
  sc.addEventListener('pointerdown',e=>{ok=!$('q').value.trim()&&!e.target.closest('.drow,.dock5,.kempty,.kreq,.l3top,input,label');x0=e.clientX;y0=e.clientY;on=false;dx=0;pid=e.pointerId});
  sc.addEventListener('pointermove',e=>{if(!ok||e.pointerId!==pid||window.pmOpen)return;const mx=e.clientX-x0,my=e.clientY-y0;
    if(!on&&Math.abs(mx)>16&&Math.abs(mx)>Math.abs(my)*1.6){on=true;try{sc.setPointerCapture(pid)}catch(_){}}
    if(!on)return;const i=PAGES.indexOf(lf),edge=(mx>0&&i===0)||(mx<0&&i===PAGES.length-1);dx=edge?mx*.22:mx*.55;
    body.querySelectorAll(':scope>*:not(.dock5)').forEach(x=>{x.style.transform=`translateX(${dx}px)`;x.style.opacity=1-Math.min(.45,Math.abs(dx)/400)})});
  const end=()=>{if(!on)return;on=false;const kids=body.querySelectorAll(':scope>*:not(.dock5)');
    kids.forEach(x=>{x.style.transition='transform .5s var(--spring),opacity .3s';x.style.transform='';x.style.opacity='';setTimeout(()=>x.style.transition='',520)});
    eatClick(sc);
    const i=PAGES.indexOf(lf),j=i+(dx<0?1:-1);if(Math.abs(dx)>56&&PAGES[j]){kids.forEach(x=>{x.style.transition='none';x.style.transform=''});page(PAGES[j])}};
  sc.addEventListener('pointerup',end);sc.addEventListener('pointercancel',end)})();

renderList=function(anim){
  meb.innerHTML=av(0,40);
  $('adminBtn').style.display=adminMode?'':'none';
  const open=REPORTS.length+Object.values(U).filter(u=>u.pend).length;$('admBadge').style.display=open?'':'none';$('admBadge').textContent=open;
  if(!PAGES.includes(lf))lf='all';
  const vis=C.filter(c=>!c.archived),un=0;
  const q=$('q').value.trim().toLowerCase(),yy=sc.scrollTop;let k=0;
  // Alles außer dem Umschalter neu; der bleibt im Dokument, sonst blitzt seine Linse bei jeder neuen Nachricht
  if(seg5.parentNode!==body)body.prepend(seg5);[...body.children].forEach(e=>{if(e!==seg5)e.remove()});$('clist').innerHTML='';seg5.style.display=q?'none':'';
  if(!anim)body.classList.add('still');else body.classList.remove('still');

  if(q){ // Suche: Chats + Nachrichten, ohne Abschnitte drumherum
    const cs=C.filter(c=>cName(c).toLowerCase().includes(q));
    if(cs.length){body.appendChild(cap('Chats','',k++));body.appendChild(dList(cs,k++))}
    // Kontakte, mit denen es noch keinen Chat gibt (die anderen stehen schon unter „Chats“)
    const kn=window.kontaktTreffer?kontaktTreffer(q):[];if(kn.length){body.appendChild(cap('Kontakte','',k++));body.appendChild(kontaktListe(kn,k++,halt))}
    const hits=[];C.forEach(c=>c.msgs.forEach(m=>{if(m.t&&m.t!=='sys'&&!m.del&&preview(m).toLowerCase().includes(q))hits.push([c,m])}));
    if(hits.length){body.appendChild(cap('Nachrichten','',k++));const w=document.createElement('div');w.className='l3dm glass l3in';
      hits.slice(0,12).forEach(([c,m])=>{const p=preview(m),i=p.toLowerCase().indexOf(q);
        const r=dRow(c,`${cAv(c,40)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b><time>${m.time||''}</time></span><span class="l2"><span>${esc(p.slice(0,i))}<mark>${esc(p.slice(i,i+q.length))}</mark>${esc(p.slice(i+q.length))}</span></span></span>`);
        r.onclick=null;r.addEventListener('click',()=>{openChat(c.id);setTimeout(()=>jump(m.id),500)});w.appendChild(r)});body.appendChild(w)}
    if(!cs.length&&!hits.length&&!kn.length)body.insertAdjacentHTML('beforeend','<div class="l3empty"><b>Nichts gefunden</b>Anderes Wort probieren</div>');
    return home()}

  dock(vis);k++;

  // Wer gerade online ist, zeigt der Punkt am Bild in der Liste und unter Kontakte

  const L=(lf==='grp'?vis.filter(c=>c.grp):lf==='neu'?vis.filter(c=>c.unread):vis).sort(ord);
  if(L.length)body.appendChild(dList(L,k++,'dlR'));
  else body.insertAdjacentHTML('beforeend',lf==='grp'?'<div class="l3empty"><b>Noch keine Gruppen</b>Mit + gründest du eine oder trittst einer bei.</div>'
    :lf==='neu'?'<div class="l3empty"><b>Alles gelesen</b>Neue Nachrichten stehen dann hier.</div>'
    :'<div class="l3empty"><b>Noch keine Chats</b>Mit + schreibst du jemandem oder trittst einer Gruppe bei.</div>');

  const arch=C.filter(c=>c.archived);
  if(arch.length&&lf==='all'){
    if(archOpen){body.appendChild(cap('Archiviert','',k++));body.appendChild(dList(arch.sort(ord),k++,'dlA'))}
    const a=document.createElement('button');a.className='l3arch l3in';a.dataset.k='arch';a.style.setProperty('--i',k++);
    a.innerHTML=`${I.arch}<span>${archOpen?'Archiv ausblenden':'Archiviert ('+arch.length+')'}</span>`;a.onclick=()=>{archOpen=!archOpen;renderList(true)};body.appendChild(a)}
  if(sc.scrollTop!==yy)sc.scrollTop=yy;home()};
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
    if(y+mh>H-12){if(o.above!=null&&o.above-P.top-mh-10>=insets().t+8){y=o.above-P.top-mh-10;oy='100%'}else y=Math.max(insets().t+8,H-12-mh)}ox=Math.max(0,Math.min(100,(ax-x)/mw*100))}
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
  const tm=e=>{if(e.cancelable&&!e.target.closest('input')&&!(m.contains(e.target)&&m.scrollHeight>m.clientHeight+1))e.preventDefault()};   // solange offen: Liste scrollt nicht unter dem Finger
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
  let t0=r.top-P.top,rl=r.left-P.left;const L=16,quer=ph.clientWidth>ph.clientHeight&&H<520;let FW=ph.clientWidth-2*L;   // quer gehalten: Menü rechts neben der Vorschau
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
    place:(mw,mh)=>{if(quer){const t=IN.t+10;FW=ph.clientWidth-2*L-mw-12;CH=Math.min(290,H-t-10);top=Math.max(t,Math.min(t0-24,H-CH-10));
      Object.assign(q.style,{left:L+'px',width:FW+'px',top:top+'px',height:CH+'px',transition:'none'});fit();fromRow();return {x:L+FW+12,y:Math.max(t,Math.min(top,H-mh-10))}}
      CH=Math.max(150,Math.min(CH,H-T-mh-30));top=Math.max(T,Math.min(t0-24,H-CH-mh-30));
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
