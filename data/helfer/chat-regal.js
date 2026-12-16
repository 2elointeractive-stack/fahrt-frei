/* Lernregal in Gruppen (Vorschau regal-schlank.html, abgenommen 10.12.2026).
   Der Reiter „Karten“ wird zum „Regal“: alles, was im Chat geteilt wurde, nach Art geordnet
   (Neu im Regal · Ordner · Module · Karten · Dokumente). Lehrer und „Material“ dürfen Ordner anlegen,
   einsortieren und Sachen aus dem Regal nehmen (bleiben im Chat). Der Server prüft die Rechte
   (server/supabase-chat-teil7-regal.sql). Umschalter und Druck kommen aus lens.js – keine eigenen Animationen. */
(function(){
const LIVE=typeof rpc==='function';
const IC={
  folder:'<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  deck:'<svg viewBox="0 0 24 24"><rect x="4" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a1 1 0 0 1 1 1v11"/></svg>',
  card:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h4"/></svg>',
  out:'<svg viewBox="0 0 24 24"><path d="M5 12h12M13 7l5 5-5 5"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M9 14l-4-4 4-4M5 10h10a4 4 0 0 1 0 8h-3"/></svg>',
  dots:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};
const KIND={deck:'Stapel',card:'Karten',file:'Dokumente'},FL=[['all','Alle'],['deck','Stapel'],['card','Karten'],['file','Dokumente']];
const NEW_MS=2*864e5;   // „Neu im Regal“: die letzten 2 Tage, danach steht es bei seiner Art
const ST={};            // je Gruppe: {folders:[{id,name}], items:{msgId:{folder,hidden}}, loaded}
let flt='all',openF=null,lastChat=null;
const st=c=>ST[c.id]||(ST[c.id]={folders:[],items:{},loaded:!LIVE});

/* Wer darf ordnen? Lehrer der Gruppe (oder App-Admin) und „Material“ */
function canShelf(c){if(!c||!c.grp)return false;const p=U[0]||{};
  if(LIVE)return !!(p.admin||(p.teacher&&c.mem.includes(0))||((c.roles&&c.roles[0])||[]).includes('material'));
  return (c.admins||[]).includes(0)}   // Vorschau ohne Server: Admin spielt „Material“

/* Alles Geteilte aus dem Chat */
function items(c){const s=st(c),now=Date.now(),list=c.msgs.filter(m=>!m.del&&(m.t==='deck'||m.t==='card'||m.t==='file'));
  return list.map((m,i)=>{const o=s.items[m.id]||{},at=m.at?Date.parse(m.at):0;
    return {m,id:m.id,t:m.t,folder:o.folder||null,hidden:!!o.hidden,neu:at?now-at<NEW_MS:i>=list.length-2}}).filter(x=>!x.hidden).reverse()}
const nameOf=x=>x.t==='deck'?x.m.deck.name:x.t==='card'?((CARDS[x.m.card]||{}).q||'Karte'):(x.m.text||'Dokument');
const who=x=>x.m.f===0?'dir':(U[x.m.f]?U[x.m.f].fn:'jemandem');
const sub=x=>(x.t==='deck'?'Stapel · '+(x.m.deck.ids.length===1?'1 Karte':x.m.deck.ids.length+' Karten'):x.t==='card'?'Karte'+((CARDS[x.m.card]||{}).deck?' aus „'+esc(CARDS[x.m.card].deck)+'“':''):'Dokument'+(x.m.size?' · '+x.m.size:''))+' · von '+esc(who(x))+(x.m.time?' · '+x.m.time:'');
const idsOf=x=>x.t==='deck'?x.m.deck.ids:x.t==='card'?[x.m.card]:[];
const isSaved=x=>{const ids=idsOf(x);return ids.length>0&&ids.every(i=>saved.has(i))};
const pick=x=>flt==='all'||x.t===flt;

function itHTML(x,can){const ty=x.t==='file'?'<span class="rgty rt-file">PDF</span>':`<span class="rgty rt-${x.t}">${IC[x.t]}</span>`,sv=isSaved(x);
  return `<div class="rgit" data-k="i${x.id}" data-id="${x.id}">${ty}<span class="tx"><b>${esc(nameOf(x))}</b><span>${sub(x)}</span></span>
   ${x.t==='file'?`<button class="rgsv press" data-op="${x.id}">Öffnen</button>`:`<button class="rgsv press${sv?' done':''}" data-sv="${x.id}">${sv?IC.ok:'Speichern'}</button>`}
   ${can?`<button class="rgact press" data-m="${x.id}" aria-label="Einsortieren">${IC.dots}</button>`:''}</div>`}
const list=(arr,key,can)=>arr.length?`<div class="rglist glass" data-k="L${key}">${arr.map(x=>itHTML(x,can)).join('')}</div>`:'';

/* Ruhig umordnen statt neu hereinfliegen: was bleibt, gleitet an den neuen Platz; Neues blendet ein */
const EASE='cubic-bezier(.2,.9,.25,1)',calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function flip(B,change,dir=0){const R=e=>e.getBoundingClientRect(),before=new Map();
  B.querySelectorAll('[data-k]').forEach(e=>before.set(e.dataset.k,R(e)));const y=B.scrollTop;change();B.scrollTop=y;if(calm())return;
  const moved=new Map();let n=0;
  B.querySelectorAll('[data-k]').forEach(e=>{const b=before.get(e.dataset.k),r=R(e),par=e.parentElement.closest('[data-k]'),pd=(par&&moved.get(par))||[0,0];
    if(b){const dx=b.left-r.left,dy=b.top-r.top;moved.set(e,[dx,dy]);const kf=[{transform:`translate(${dx-pd[0]}px,${dy-pd[1]}px)`},{transform:'none'}];
      const grow=e.classList.contains('rglist')&&Math.abs(b.height-r.height)>1;if(grow){kf[0].height=b.height+'px';kf[1].height=r.height+'px';e.style.overflow='hidden'}
      if(grow||Math.abs(dx-pd[0])>.5||Math.abs(dy-pd[1])>.5){const a=e.animate(kf,{duration:520,easing:EASE});if(grow)a.onfinish=a.oncancel=()=>e.style.overflow=''}}
    else{moved.set(e,[0,0]);if(par&&!before.has(par.dataset.k))return;
      e.animate([{opacity:0,transform:`translateX(${dir*24}px) scale(.97)`},{opacity:1,transform:'none'}],{duration:420,delay:60+Math.min(n++,8)*30,easing:EASE,fill:'backwards'})}})}
function slide(B,dir,fn){fn();if(!calm())[...B.children].forEach(e=>e.animate([{opacity:0,transform:`translateX(${dir*30}px)`},{opacity:1,transform:'none'}],{duration:460,easing:EASE}))}

/* Server: Ordnung der Gruppe laden */
async function load(c){if(!LIVE)return;const s=st(c);
  try{const [f,i]=await Promise.all([api('shelf_folders?select=id,name&order=created_at&chat_id=eq.'+c.id),api('shelf_items?select=msg_id,folder,hidden&chat_id=eq.'+c.id)]);
    s.folders=(f||[]).map(x=>({id:x.id,name:x.name}));s.items={};(i||[]).forEach(x=>s.items[x.msg_id]={folder:x.folder,hidden:x.hidden});s.loaded=true}
  catch(e){s.loaded=true;s.err=1}}
async function put(c,x,folder,hide){const s=st(c),old=s.items[x.id];s.items[x.id]={folder,hidden:hide};
  if(!LIVE)return true;try{await rpc('shelf_put',{m:x.id,f:folder,hide});return true}
  catch(e){if(old)s.items[x.id]=old;else delete s.items[x.id];toast(/Ordnen/.test(e.message)?'Ordnen dürfen Lehrer und Material':'Ging nicht: '+e.message);return false}}
async function addFolder(c,name){const s=st(c);let id='f'+Date.now();
  if(LIVE){try{id=await rpc('shelf_folder_add',{c:c.id,fname:name})}catch(e){toast(/Ordnen/.test(e.message)?'Ordnen dürfen Lehrer und Material':'Ging nicht: '+e.message);return null}}
  const f={id,name};s.folders.push(f);return f}

/* Reiter heißt „Regal“ */
const _rh=renderHead;renderHead=function(...a){const r=_rh.apply(this,a);const k=$('gsK');if(k&&cur&&cur.grp)k.textContent='Regal';return r};

/* Der Reiter selbst */
function draw(B,mode){const c=cur,s=st(c),can=canShelf(c),all=items(c);
  if(c!==lastChat){lastChat=c;flt='all';openF=null}
  if(openF&&!s.folders.some(f=>f.id===openF))openF=null;
  const old=B.querySelector('.rgseg');
  B.querySelectorAll('.rgw').forEach(e=>e.remove());
  const w=document.createElement('div');w.className='rgw'+(mode==='in'?' rgin':'');let k=0;const S=()=>`style="--i:${k++}"`;
  const n=t=>all.filter(x=>(!openF||x.folder===openF)&&(t==='all'||x.t===t)).length;
  const kinds=FL.filter(([f])=>f==='all'||f===flt||n(f)>0);   // „Dokumente“ erst, wenn es welche gibt
  let h='';
  if(openF){const f=s.folders.find(x=>x.id===openF),arr=all.filter(x=>x.folder===openF&&pick(x));
    h=`<div class="rgcrumb st" ${S()} data-k="crumb"><button class="press" id="rgUp">‹ Regal</button><b>${esc(f.name)}</b>${can?`<button class="rgdel press" id="rgDel">Ordner löschen</button>`:''}</div>`+h+
      `<div class="st" ${S()}>${list(arr,'f',can)||'<div class="empty" data-k="empty">In diesem Ordner ist (hierzu) noch nichts.</div>'}</div>`}
  else{const neu=all.filter(x=>!x.folder&&x.neu&&pick(x)),loose=all.filter(x=>!x.folder&&!x.neu&&pick(x));
    if(neu.length)h+=`<div class="rgsec st" ${S()} data-k="sN"><i class="dot"></i><span>Neu im Regal</span><em>${neu.length}</em></div><div class="st" ${S()}>${list(neu,'N',can)}</div>`;
    const fos=s.folders.filter(f=>flt==='all'||all.some(x=>x.folder===f.id&&pick(x)));
    if(fos.length)h+=`<div class="rgsec st" ${S()} data-k="sF"><span>Ordner</span><em>${fos.length}</em></div><div class="rgfolders st" ${S()}>${fos.map(f=>{const c2=all.filter(x=>x.folder===f.id&&pick(x)).length;
      return `<button class="rgfo glass press" data-f="${f.id}" data-k="f${f.id}"><span class="ic">${IC.folder}</span><span class="tx"><b>${esc(f.name)}</b><small>${c2===1?'1 Sache':c2+' Sachen'}</small></span></button>`}).join('')}${can?'<button class="rgfo add press" id="rgNew" data-k="fadd">+ Ordner</button>':''}</div>`;
    ['deck','card','file'].forEach(t=>{const arr=loose.filter(x=>x.t===t);if(arr.length)h+=`<div class="rgsec st" ${S()} data-k="s${t}"><span>${KIND[t]}</span><em>${arr.length}</em></div><div class="st" ${S()}>${list(arr,t,can)}</div>`});
    if(!all.length)h+=`<div class="empty">Hier ist noch nichts.<br>Was jemand im Chat teilt (Karten, ganze Stapel), steht von selbst hier.</div>`;
    else if(can)h+=`<div class="hint st" ${S()}>Mit ⋯ sortierst du Sachen in Ordner – wenn du willst. Ohne Ordner bleibt alles nach Art geordnet.</div>`}
  w.innerHTML=h;B.appendChild(w);
  const nw=w.querySelector('.rgseg'),keys=s=>[...s.querySelectorAll('button')].map(b=>b.dataset.flt).join();
  if(old&&nw&&old._gel&&keys(old)===keys(nw)){old.querySelectorAll('button').forEach((b,i)=>b.innerHTML=nw.querySelectorAll('button')[i].innerHTML);nw.replaceWith(old)}   // Umschalter bleibt stehen, die Linse gleitet weiter
  wire(B,c,can)}

function wire(B,c,can){const all=()=>items(c),find=id=>all().find(x=>String(x.id)===String(id));
  const sg=B.querySelector('.rgseg');if(sg)sg.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(flt===b.dataset.flt)return;
    sg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));const ix=f=>FL.findIndex(x=>x[0]===f),dir=ix(b.dataset.flt)>ix(flt)?1:-1;flt=b.dataset.flt;flip(B,()=>draw(B),dir)});
  B.querySelectorAll('.rgw [data-sv]').forEach(b=>b.onclick=()=>{const x=find(b.dataset.sv);if(!x||isSaved(x))return;
    // in der App: erst das Blatt „In deine Karten“ (askSave in chat-live.js)
    const ids=idsOf(x),old=b.innerHTML,nm=x.t==='deck'&&x.deck&&x.deck.name?x.deck.name:((CARDS[ids[0]]||{}).deck||'');
    if(askSave(ids,nm,null,ok=>B.querySelectorAll(`[data-sv="${x.id}"]`).forEach(e=>{e.classList.toggle('done',ok);e.innerHTML=ok?IC.ok:old})))return;
    const n=saveMany(ids);
    B.querySelectorAll(`[data-sv="${x.id}"]`).forEach(e=>{e.classList.add('done');e.innerHTML=IC.ok});
    toast(x.t==='deck'?(n?'Stapel in deinen Karten gespeichert ('+n+')':'Schon alles gespeichert'):'In deinen Karten gespeichert')});
  B.querySelectorAll('.rgw [data-op]').forEach(b=>b.onclick=()=>toChat(+b.dataset.op||b.dataset.op));
  B.querySelectorAll('.rgw .rgit .tx').forEach(t=>t.onclick=()=>{const id=t.parentElement.dataset.id;toChat(+id||id)});
  B.querySelectorAll('.rgw [data-m]').forEach(b=>b.onclick=()=>menu(B,c,find(b.dataset.m)));
  B.querySelectorAll('.rgw [data-f]').forEach(b=>b.onclick=()=>{openF=b.dataset.f;slide(B,1,()=>draw(B))});
  if($('rgUp'))$('rgUp').onclick=()=>{openF=null;slide(B,-1,()=>draw(B))};
  if($('rgNew'))$('rgNew').onclick=()=>nameSheet(async n=>{closeSheet();const f=await addFolder(c,n);if(f){flip(B,()=>draw(B));toast('Ordner „'+n+'“ angelegt – über ⋯ sortierst du Sachen hinein')}});
  if($('rgDel'))$('rgDel').onclick=()=>delFolder(B,c)}

/* Im Chat zeigen (wie bei „Medien“) */
function toChat(id){seg($('gseg'),0,i=>{gtab=i;renderChat(true)});gtab=0;renderChat(false);setTimeout(()=>jump(id),60)}

function menu(B,c,x){if(!x)return;const s=st(c),f=x.folder&&s.folders.find(o=>o.id===x.folder);
  openSheet(`<div class="stitle">${esc(nameOf(x))}</div><div class="stext">${sub(x)}</div><div class="group glass">
   ${row('rgF',IC.folder,'rgic','In Ordner einsortieren',f?'Jetzt in „'+esc(f.name)+'“':'Steht gerade unter „'+KIND[x.t]+'“')}
   ${f?row('rgB',IC.back,'','Aus dem Ordner nehmen','Steht dann wieder unter „'+KIND[x.t]+'“'):''}
   ${row('rgO',IC.out,'','Aus dem Regal nehmen','Bleibt im Chat, nur nicht mehr im Regal','','danger')}</div>`,()=>{
   $('rgF').onclick=()=>folderSheet(B,c,x);
   if($('rgB'))$('rgB').onclick=async()=>{closeSheet();if(await put(c,x,null,false)){flip(B,()=>draw(B));toast('Steht wieder unter „'+KIND[x.t]+'“')}};
   $('rgO').onclick=async()=>{closeSheet();if(!await put(c,x,x.folder,true))return;
     const els=B.querySelectorAll(`.rgit[data-id="${x.id}"]`);els.forEach(e=>e.classList.add('gone'));
     setTimeout(()=>flip(B,()=>draw(B)),calm()?0:300);toast('Aus dem Regal genommen – im Chat ist es noch')}})}
function folderSheet(B,c,x){const s=st(c);
  openSheet(`<div class="stitle">In Ordner einsortieren</div><div class="stext">${esc(nameOf(x))}</div>${s.folders.length?`<div class="group glass">${s.folders.map(f=>`<button class="row${x.folder===f.id?' sel':''}" data-to="${f.id}"><span class="ic rgic">${IC.folder}</span><span class="tx"><b>${esc(f.name)}</b></span><span class="rgok">${IC.ok}</span></button>`).join('')}</div>`:''}
   <div class="group glass" style="margin-top:10px">${row('rgFN','+','','Neuer Ordner','z. B. „Modul 5“ oder „LEK-Vorbereitung“','')}</div>`,()=>{
   $('sb').querySelectorAll('[data-to]').forEach(b=>b.onclick=async()=>{$('sb').querySelectorAll('[data-to]').forEach(r=>r.classList.toggle('sel',r===b));const to=b.dataset.to;
     setTimeout(async()=>{closeSheet();if(await put(c,x,to,false)){flip(B,()=>draw(B));toast('In „'+s.folders.find(f=>f.id===to).name+'“ einsortiert')}},260)});
   $('rgFN').onclick=()=>nameSheet(async n=>{closeSheet();const f=await addFolder(c,n);if(!f)return;if(await put(c,x,f.id,false)){flip(B,()=>draw(B));toast('Ordner „'+n+'“ angelegt, „'+nameOf(x)+'“ liegt drin')}})})}
function nameSheet(done){openSheet(`<div class="stitle">Neuer Ordner</div><input class="inp" id="rgFn" maxlength="40" placeholder="Name, z. B. Modul 5"><button class="btn pri" id="rgGo" style="margin-top:14px" disabled>Anlegen</button>`,()=>{
  const i=$('rgFn'),g=$('rgGo'),go=()=>{const n=i.value.trim();if(n)done(n)};i.oninput=()=>g.disabled=!i.value.trim();g.onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>i.focus(),300)})}
function delFolder(B,c){const s=st(c),f=s.folders.find(x=>x.id===openF);if(!f)return;
  openSheet(`<div class="stitle">Ordner „${esc(f.name)}“ löschen?</div><div class="stext">Was drin liegt, bleibt im Regal und steht wieder nach Art geordnet.</div><button class="btn pri" id="rgDY" style="margin-top:14px;background:#e25555">Ordner löschen</button>`,()=>{
   $('rgDY').onclick=async()=>{if(LIVE){try{await rpc('shelf_folder_del',{f:f.id})}catch(e){toast('Ging nicht: '+e.message);return}}
     s.folders=s.folders.filter(x=>x!==f);Object.values(s.items).forEach(o=>{if(o.folder===f.id)o.folder=null});closeSheet();openF=null;slide(B,-1,()=>draw(B));toast('Ordner gelöscht')}})}

renderGCards=function(B){const c=cur;const s=st(c);
  if(!s.loaded){B.insertAdjacentHTML('beforeend','<div class="empty rgw">Regal wird geladen …</div>');load(c).then(()=>{if(cur===c&&gtab===1)draw($('cbody'),'in')});return}
  draw(B,'in');if(LIVE&&!s.fresh){s.fresh=1;load(c).then(()=>{if(cur===c&&gtab===1)flip($('cbody'),()=>draw($('cbody')))})}};
// Beim Neuladen der Gruppe (z. B. nach Rollenwechsel) Ordnung frisch holen
if(LIVE){const _rg=regroup;regroup=async function(...a){Object.values(ST).forEach(s=>s.fresh=0);return _rg.apply(this,a)}}
/* Reiterwechsel: Chat-Stelle merken und beim Zurückkommen wiederherstellen (vorher sprang der Chat ganz nach oben) */
const SK={tab:0,chat:null,keep:null};
/* Dieselbe Nachricht an derselben Stelle. Fotos laden erst nach und ändern die Höhen: so lange nachhalten, bis jemand scrollt oder springt */
let HALT=null;const los=()=>{HALT=null};
function zurueck(k){const B=$('cbody'),H=HALT={};B.scrollTop=k.top;stelleGesetzt(false);const bis=performance.now()+4000;
  const setz=()=>{if(HALT!==H)return;if(cur!==k.c||gtab!==0||performance.now()>bis){HALT=null;return}
    const e=k.id&&B.querySelector('.m[data-id="'+k.id+'"]');if(!e){HALT=null;return}
    const d=e.getBoundingClientRect().top-B.getBoundingClientRect().top-k.ab;if(Math.abs(d)>.5){B.scrollTop+=d;stelleGesetzt(false)}requestAnimationFrame(setz)};setz()}
{const B=$('cbody');for(const t of ['touchstart','wheel','pointerdown'])B.addEventListener(t,los,{passive:true})}
const _ju=jump;jump=function(...a){los();return _ju.apply(this,a)};const _se=scrollEnd;scrollEnd=function(...a){los();return _se.apply(this,a)};
const _rc=renderChat;renderChat=function(...a){const B=$('cbody'),same=SK.chat===cur;
  if(same&&cur.grp&&SK.tab===0&&gtab!==0){const q=B.getBoundingClientRect().top,e=[...B.querySelectorAll('.m[data-id]')].find(x=>x.getBoundingClientRect().bottom>q+1);
    SK.keep={c:cur,top:B.scrollTop,id:e&&e.dataset.id,ab:e&&e.getBoundingClientRect().top-q,end:B.scrollHeight-B.clientHeight-B.scrollTop<40}}
  const r=_rc.apply(this,a);
  if(same&&cur.grp&&SK.tab!==0&&gtab===0){const k=SK.keep;if(k&&k.c===cur&&!k.end)zurueck(k);else{B.scrollTop=B.scrollHeight;stelleGesetzt(true)}}
  else if(gtab!==0&&(!same||SK.tab!==gtab))B.scrollTop=0;   // Regal, Medien, Gruppeninfo beginnen oben
  SK.tab=cur.grp?gtab:0;SK.chat=cur;return r};
})();
