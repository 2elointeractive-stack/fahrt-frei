/* ---------- Senden ohne Verlust, Fotos mit Vorschau, Foto groß ansehen (14.12.2026) ----------
   · Nachrichten ohne Netz bleiben gespeichert und gehen raus, sobald wieder Netz da ist – auch wenn die App zwischendurch zu war.
   · Lehnt der Server etwas ab, steht ein rotes Ausrufezeichen daran: antippen → nochmal senden oder verwerfen.
   · Fotos: erst ansehen, mehrere auf einmal, Text dazu, dann senden. Antippen im Chat → groß, zoomen, weiterwischen, herunterziehen schließt.
   Lädt nach chat-medien.js, vor chat-tippt.js. */
(function(){
if(typeof sendRow!=='function'||typeof LS==='undefined')return;
const ph=$('ph'),KUR='cubic-bezier(.2,.9,.25,1)',sanft=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Postausgang: Text im kleinen Speicher, alles andere (Fotos, Aufnahmen, Dateien, Karten, Umfragen …) in der Datenbank des Geräts ---------- */
const KEY=()=>'box_'+S.uid,box=()=>LS.get(KEY(),[]);
const weg=id=>{if(S)LS.set(KEY(),box().filter(x=>x.id!==id));lager('readwrite',s=>s.delete(id))};
let dbP=null;const db=()=>dbP=dbP||new Promise((r,x)=>{const q=indexedDB.open('ff_ausgang',1);q.onupgradeneeded=()=>q.result.createObjectStore('m',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const lager=(art,f)=>db().then(d=>new Promise((r,x)=>{const q=f(d.transaction('m',art).objectStore('m'));q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)})).catch(()=>null);
const karten=L=>L.map(i=>CARDS[i]).filter(Boolean).map(pack),rein=(L,id)=>L.map((c,k)=>addMC(c,id+':a'+k));
const einpacken=async m=>{const o={t:m.t,text:m.text,reply:m.reply,fwd:m.fwd,at:m.at};if(m.blob){o.blob=m.blob.then?await m.blob:m.blob;['w','h','dur','wave','size','bytes'].forEach(k=>o[k]=m[k])}
  if(m.t==='card')o.K=karten([m.card]);if(m.t==='deck'){o.K=karten(m.deck.ids);o.name=m.deck.name}if(m.t==='poll')o.poll=m.poll;if(m.t==='event')o.ev=m.ev;if(m.t==='evs'){o.evs=m.evs;o.range=m.range}
  if(m.t==='quiz'){o.K=karten(m.quiz.cards);o.name=m.quiz.title}if(m.t==='focus'){o.K=karten(m.focus.cards||[]);o.focus={...m.focus,cards:[]}}return o};
const auspacken=x=>{const m={...x,id:0};delete m.K;delete m.c;delete m.u;if(x.t==='card')m.card=rein(x.K,x.id)[0];if(x.t==='deck')m.deck={name:x.name,ids:rein(x.K,x.id)};
  if(x.t==='quiz')m.quiz={title:x.name,cards:rein(x.K,x.id),res:{}};if(x.t==='focus')m.focus.cards=rein(x.K,x.id);if(x.t==='photo'&&x.blob)m.src=URL.createObjectURL(x.blob);return m};
const _row=sendRow;sendRow=async function(c,m){
  if(m.t==='text'&&!m._box){m._box=Date.now()+'-'+Math.random().toString(36).slice(2,7);LS.set(KEY(),box().concat([{id:m._box,c:c.id,text:m.text,reply:m.reply,fwd:m.fwd,at:m.at}]).slice(-50))}
  else if(!m._box){m._box=Date.now()+'-'+Math.random().toString(36).slice(2,7);const id=m._box,u=S.uid;einpacken(m).then(o=>{if(m._box===id&&(m.r===-1||m.offline))return lager('readwrite',s=>s.put({...o,id,u,c:c.id})).then(()=>{if(m._da)weg(id)})}).catch(()=>{})}
  if(m._vor){const P=PEND[c.id]||(PEND[c.id]=[]);if(!P.includes(m))P.push(m);await m._vor}   // mehrere Fotos: der Reihe nach
  const id=m._box;await _row(c,m);if(m._los){m._los();m._los=m._vor=null}
  if(!m.failed&&id){m._da=1;weg(id)}
  if(m.failed&&!m.offline){if(id)weg(id);if(cur===c)refresh(m)}};
/* Nach dem Start: was noch im Ausgang liegt, schicken. Kam es doch schon an (Antwort des Servers ging verloren), nicht doppelt. */
async function ausgang(){if(!S||!registered)return;for(const x of box()){const c=chatOf(x.c);if(!c){weg(x.id);continue}
  if((PEND[c.id]||[]).some(m=>m._box===x.id))continue;const t=Date.parse(x.at);
  if(c.msgs.some(m=>m.f===0&&m.t==='text'&&m.text===x.text&&!isTmp(m.id)&&Math.abs(Date.parse(m.at)-t)<120000&&m._box===undefined)){weg(x.id);continue}
  const m={t:'text',text:x.text,reply:x.reply,fwd:x.fwd,f:0,r:-1,at:x.at,time:hm(x.at),id:++tmpId,_box:x.id};
  if(cur===c&&shown==='pChat')push(m,c);else c.msgs.push(m);await sendRow(c,m)}
  for(const x of await lager('readonly',s=>s.getAll())||[]){if(!S||x.u!==S.uid)continue;const c=chatOf(x.c);if(!c){weg(x.id);continue}if((PEND[c.id]||[]).some(m=>m._box===x.id))continue;
    const m=Object.assign(auspacken(x),{f:0,r:-1,at:x.at,time:hm(x.at),id:++tmpId,_box:x.id});if(cur===c&&shown==='pChat')push(m,c);else c.msgs.push(m);await sendRow(c,m)}}
const _so=signedOut;signedOut=function(...a){lager('readwrite',s=>s.clear());uid=null;return _so.apply(this,a)};
var uid=null;const _poll=poll;poll=async function(){await _poll();if(S&&registered&&lastFull&&uid!==S.uid){uid=S.uid;ausgang()}};

/* Abgelehnt: rotes Zeichen statt ewiger Uhr */
const WARN='<svg class="fehl" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 16.500v.100"/></svg>';
const _meta=meta;meta=function(m,mine){const h=_meta(m,mine);return mine&&m.failed&&!m.offline?h.replace(I.clock,WARN):h};
const verwerfen=m=>{const c=cur;PEND[c.id]=(PEND[c.id]||[]).filter(x=>x!==m);c.msgs=c.msgs.filter(x=>x!==m);if(m._box)weg(m._box);const B=$('cbody'),y=B.scrollTop;renderChat(false);B.scrollTop=y};
const nochmal=m=>{const c=cur;m.failed=false;m.r=-1;m._box=undefined;refresh(m);sendRow(c,m)};
function fehlBlatt(m){frage('Nicht gesendet','',[['Nochmal senden',()=>nochmal(m)],['Verwerfen',()=>verwerfen(m),1]])}
const _ci=window.ctxItems;window.ctxItems=(L,m)=>{if(_ci)_ci(L,m);if(m.failed&&!m.offline)L.unshift(['Nochmal senden',I.send,()=>nochmal(m)],['Verwerfen',I.trash,()=>verwerfen(m),'red'])};

/* ---------- Weiterleiten: jede Nachrichtenart so, wie sie ist ---------- */
const hol=p=>mediaUrl(p).then(u=>fetch(u)).then(r=>{if(!r.ok)throw new Error('Datei nicht gefunden');return r.blob()});
window.fwdCopy=m=>{const B=m.path?{blob:hol(m.path)}:m.blob?{blob:m.blob}:{};
  switch(m.t){case 'card':return {t:'card',card:m.card,fwd:true};case 'evs':return {t:'evs',evs:m.evs,range:m.range,fwd:true};
    case 'deck':return {t:'deck',deck:{name:m.deck.name,ids:m.deck.ids.slice()},fwd:true};
    case 'photo':return {t:'photo',src:m.src,w:m.w,h:m.h,text:m.text,fwd:true,...B};case 'file':return {t:'file',text:m.text,size:m.size,fwd:true,...B};
    case 'voice':return {t:'voice',dur:m.dur,wave:m.wave.slice(),text:'',fwd:true,...B};
    case 'poll':return {t:'poll',poll:{q:m.poll.q,multi:m.poll.multi,opts:m.poll.opts.map(o=>({t:o.t,v:[]}))},fwd:true};
    case 'quiz':return {t:'quiz',quiz:{title:m.quiz.title,cards:m.quiz.cards.slice(),res:{}},fwd:true};
    case 'event':return {t:'event',ev:{...m.ev,rsvp:{yes:[],maybe:[],no:[]}},fwd:true};
    case 'focus':return {t:'text',text:'Gemeinsam lernen: '+m.focus.topic,fwd:true};
    default:return {t:'text',text:m.text,fwd:true}}};

/* ---------- Fotos: auswählen, ansehen, Text dazu, senden ---------- */
const waehle=(cam,viele)=>new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.capture='environment';else if(viele)i.multiple=true;i.style.display='none';document.body.appendChild(i);
  i.onchange=()=>{r([...(i.files||[])]);i.remove()};i.click()});
const klein=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f),img=new Image();img.decoding='async';
  img.onload=()=>{const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);URL.revokeObjectURL(u);
    cv.toBlob(b=>b?res({blob:b,w,h,src:URL.createObjectURL(b)}):rej(new Error('Foto ging nicht')),'image/jpeg',.82)};
  img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Das ist kein Foto'))};img.src=u});
pickPhoto=async function(cam){closeSheet();if(RULES&&RULES.media===false){toast('Fotos und Dateien sind gerade vom Admin ausgeschaltet');return}
  const L=(await waehle(cam,true)).slice(0,10);if(L.length&&cur)vorschau(L)};
function vorschau(files){const c=cur,v=document.createElement('div');v.className='fok';v.innerHTML=`<div class="fokh"><button class="rund" aria-label="Schließen">${I.x}</button><b></b></div><div class="fokb"><i class="dreh"></i></div><div class="foks"></div>
   <div class="foku"><label class="fokt"><input maxlength="1000" enterkeyhint="send" placeholder="Text dazu (freiwillig)" autocomplete="off"></label><button class="foksend" aria-label="Senden" disabled>${I.send}</button></div>`;
  ph.appendChild(v);const Q=s=>v.querySelector(s),L=[];let i=0,zuE=false;requestAnimationFrame(()=>v.classList.add('on'));
  const zu=behalten=>{if(zuE)return;zuE=true;picView.cur=null;v.classList.remove('on');setTimeout(()=>v.remove(),300);if(!behalten)L.forEach(x=>URL.revokeObjectURL(x.src))};picView.cur=()=>zu();
  const malen=richt=>{const x=L[i];Q('.fokh b').textContent=L.length>1?(i+1)+' von '+L.length:'';Q('.foksend').disabled=!L.length;if(!x)return;
    const b=Q('.fokb');b.innerHTML=`<img alt="" src="${x.src}">`;if(!sanft)b.firstChild.animate([{opacity:0,transform:richt?`translateX(${richt*40}px)`:'scale(.94)'},{opacity:1,transform:'none'}],{duration:320,easing:KUR});
    const s=Q('.foks');s.innerHTML=L.length>1?L.map((y,k)=>`<button data-k="${k}" class="${k===i?'on':''}"><img alt="" src="${y.src}">${k===i?`<span>${I.trash}</span>`:''}</button>`).join(''):'';
    s.querySelectorAll('button').forEach(z=>z.onclick=()=>{const k=+z.dataset.k;if(k===i){URL.revokeObjectURL(L[i].src);L.splice(i,1);i=Math.min(i,L.length-1);malen(0)}else{const r=k>i?1:-1;i=k;malen(r)}})};
  let x0=null;Q('.fokb').addEventListener('pointerdown',e=>x0=e.clientX);Q('.fokb').addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>45&&L[i-Math.sign(d)]){i-=Math.sign(d);malen(-Math.sign(d))}});
  Q('.rund').onclick=()=>zu();
  const senden=()=>{if(!L.length||zuE)return;const t=Q('input').value.trim(),rp=reply?reply.id:undefined;zu(true);if(cur!==c)return;reply=null;renderReply();let vor=null;L.forEach((x,k)=>{const m={t:'photo',src:x.src,blob:x.blob,w:x.w,h:x.h,text:k?'':t,reply:k?undefined:rp,_vor:vor};vor=new Promise(r=>m._los=r);sendMine(m)})};
  Q('.foksend').onclick=senden;Q('input').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();senden()}};
  (async()=>{let f=0;for(const d of files){if(zuE)return;try{L.push(await klein(d));if(L.length===1||files.length>1)malen(0)}catch(e){f++}}
    if(f)toast(f===files.length?'Das ist kein Foto':f+' Bilder gingen nicht');if(!L.length)zu()})()}

/* ---------- Foto groß: wächst aus der Blase, zoomen, wischen, herunterziehen ---------- */
function fotoAuf(m,von){const c=cur,A=c.msgs.filter(x=>x.t==='photo'&&!x.del&&(x.src||x.path));let i=A.indexOf(m);if(i<0)return;
  const v=document.createElement('div');v.className='fov';v.innerHTML=`<div class="fovb"></div><div class="fovt"><div class="fovl"></div></div><div class="fovh"><button class="rund" data-a="zu" aria-label="Zurück">${I.x}</button><span><b></b><small></small></span><button class="rund" data-a="fwd" aria-label="Weiterleiten">${I.fwd}</button><button class="rund" data-a="sich" aria-label="Sichern"><svg viewBox="0 0 24 24"><path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14"/></svg></button></div><div class="fovc"></div>`;
  ph.appendChild(v);const Q=s=>v.querySelector(s),bg=Q('.fovb'),band=Q('.fovl');let W=ph.clientWidth,H=ph.clientHeight,Z={s:1,x:0,y:0},zuE=false;
  const blasen=()=>$('cbody').querySelector(`.m[data-id="${A[i].id}"] .ph,.mgrid [data-j="${A[i].id}"]`);
  const laden=k=>{const x=A[k];if(!x)return '';return `<div class="fovs" style="left:${k*(W+16)}px;width:${W}px"><img alt="" draggable="false" data-k="${k}" ${x.src?`src="${x.src}"`:''}></div>`};
  const bild=()=>band.querySelector(`img[data-k="${i}"]`);
  const stell=(an,dx=0)=>{band.style.transition=an&&!sanft?'transform .42s '+KUR:'none';band.style.transform=`translate3d(${-i*(W+16)+dx}px,0,0)`};
  const zoom=an=>{const b=bild();if(b){b.style.transition=an&&!sanft?'transform .36s '+KUR:'none';b.style.transform=Z.s===1&&!Z.x&&!Z.y?'':`translate3d(${Z.x}px,${Z.y}px,0) scale(${Z.s})`}};
  function aufbau(){band.innerHTML=[i-1,i,i+1].map(laden).join('');[i-1,i,i+1].forEach(k=>{const x=A[k];if(x&&!x.src&&x.path)mediaUrl(x.path).then(u=>{x.src=u;const b=band.querySelector(`img[data-k="${k}"]`);if(b)b.src=u}).catch(()=>{})});
    const x=A[i];Q('.fovh b').textContent=x.f===0?'Du':(U[x.f]||{}).fn||'';Q('.fovh small').textContent=(x.at?dayLabel(x.at)+', ':'')+(x.time||'');Q('.fovc').textContent=x.text||'';Z={s:1,x:0,y:0}}
  aufbau();stell(false);
  // Öffnen: aus dem kleinen Bild heraus
  const flug=(r,zurueck)=>{const b=bild(),t=b&&b.getBoundingClientRect();if(!r||!t||!t.width||sanft)return null;const s=Math.max(r.width/t.width,r.height/t.height),ix=Math.max(0,(t.width-r.width/s)/2),iy=Math.max(0,(t.height-r.height/s)/2);
    const K=[{transform:`translate(${r.left+r.width/2-t.left-t.width/2}px,${r.top+r.height/2-t.top-t.height/2}px) scale(${s})`,clipPath:`inset(${iy}px ${ix}px round ${13/s}px)`},{transform:'none',clipPath:'inset(0px 0px round 0px)'}];
    return b.animate(zurueck?K.reverse():K,{duration:zurueck?260:380,easing:zurueck?'cubic-bezier(.4,0,.2,1)':KUR,fill:'both'})};
  const start=()=>{const a=flug(von&&von.getBoundingClientRect());if(a)a.onfinish=()=>a.cancel();v.classList.add('on')};
  const b0=bild();b0&&b0.decode?b0.decode().then(start,start):requestAnimationFrame(start);
  function zu(){if(zuE)return;zuE=true;picView.cur=null;v.classList.remove('on');const b=bild(),el=blasen();let r=el&&el.getBoundingClientRect();const P=$('cbody').getBoundingClientRect();if(r&&(r.bottom<P.top||r.top>P.bottom))r=null;
    if(b&&r&&!sanft){const t=b.getBoundingClientRect();b.style.transition='none';b.style.transform='';const n=b.getBoundingClientRect(),s=Math.max(r.width/n.width,r.height/n.height),ix=Math.max(0,(n.width-r.width/s)/2),iy=Math.max(0,(n.height-r.height/s)/2);
      b.animate([{transform:`translate(${t.left+t.width/2-n.left-n.width/2}px,${t.top+t.height/2-n.top-n.height/2}px) scale(${t.width/n.width})`,clipPath:'inset(0px 0px round 0px)'},{transform:`translate(${r.left+r.width/2-n.left-n.width/2}px,${r.top+r.height/2-n.top-n.height/2}px) scale(${s})`,clipPath:`inset(${iy}px ${ix}px round ${13/s}px)`}],{duration:280,easing:'cubic-bezier(.3,.7,.2,1)',fill:'both'})}
    else if(b)b.animate([{opacity:1},{opacity:0}],{duration:220,fill:'both'});setTimeout(()=>v.remove(),285)}
  picView.cur=zu;
  const grenz=()=>{const b=bild();if(!b)return;const bw=b.offsetWidth*Z.s,bh=b.offsetHeight*Z.s,mx=Math.max(0,(bw-W)/2),my=Math.max(0,(bh-H)/2);Z.x=Math.max(-mx,Math.min(mx,Z.x));Z.y=Math.max(-my,Math.min(my,Z.y))};
  const F=new Map(),T=Q('.fovt');let g=null,tipp=0,tt=null;
  const mitte=()=>{const p=[...F.values()];return {x:(p[0].x+p[1].x)/2-W/2-ph.getBoundingClientRect().left,y:(p[0].y+p[1].y)/2-H/2-ph.getBoundingClientRect().top,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}};
  T.addEventListener('pointerdown',e=>{T.setPointerCapture(e.pointerId);F.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(F.size===2){const c2=mitte();g={a:'pinch',d:c2.d,s:Z.s,px:(c2.x-Z.x)/Z.s,py:(c2.y-Z.y)/Z.s}}else if(F.size===1)g={a:null,x:e.clientX,y:e.clientY,zx:Z.x,zy:Z.y,t:performance.now()}});
  T.addEventListener('pointermove',e=>{if(!F.has(e.pointerId)||!g)return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(g.a==='pinch'){if(F.size<2)return;const c2=mitte();Z.s=Math.max(.7,Math.min(6,g.s*c2.d/g.d));Z.x=c2.x-g.px*Z.s;Z.y=c2.y-g.py*Z.s;zoom(false);return}
    const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.a){if(Math.hypot(dx,dy)<8)return;g.a=Z.s>1.02?'pan':Math.abs(dx)>Math.abs(dy)?'quer':'zieh'}
    if(g.a==='pan'){Z.x=g.zx+dx;Z.y=g.zy+dy;zoom(false)}
    else if(g.a==='quer')stell(false,(!A[i-1]&&dx>0)||(!A[i+1]&&dx<0)?dx*.3:dx);
    else{const k=Math.min(1,Math.abs(dy)/420);Z.x=dx*.6;Z.y=dy;Z.s=1-k*.25;zoom(false);Z.s=1;bg.style.transition='none';bg.style.opacity=1-k*.9;v.classList.add('zieht')}});
  const los=e=>{if(!F.has(e.pointerId))return;F.delete(e.pointerId);const w=g;if(!w)return;
    if(w.a==='pinch'){if(F.size)return void(g=null);if(Z.s<1.05)Z={s:1,x:0,y:0};else{Z.s=Math.min(4,Z.s);grenz()}zoom(true);g=null;return}
    g=null;const dx=e.clientX-w.x,dy=e.clientY-w.y,ms=Math.max(1,performance.now()-w.t);
    if(w.a==='pan'){grenz();zoom(true)}
    else if(w.a==='quer'){const r=dx>0?-1:1;if(A[i+r]&&(Math.abs(dx)>W*.3||Math.abs(dx)/ms>.45)){i+=r;stell(true);setTimeout(()=>{if(!zuE){aufbau();stell(false)}},sanft?0:430)}else stell(true)}
    else if(w.a==='zieh'){if(Math.abs(dy)>110||Math.abs(dy)/ms>.6){zu();return}Z={s:1,x:0,y:0};zoom(true);bg.style.transition='';bg.style.opacity='';v.classList.remove('zieht')}
    else if(!w.a&&e.type==='pointerup'){const n=performance.now();
      if(n-tipp<300){clearTimeout(tt);tipp=0;if(Z.s>1.02)Z={s:1,x:0,y:0};else{const P=ph.getBoundingClientRect(),x=e.clientX-P.left-W/2,y=e.clientY-P.top-H/2;Z={s:2.5,x:-x*1.5,y:-y*1.5};grenz()}zoom(true)}
      else{tipp=n;clearTimeout(tt);tt=setTimeout(()=>v.classList.toggle('leer'),300)}}};
  ['pointerup','pointercancel'].forEach(t=>T.addEventListener(t,los));
  T.addEventListener('wheel',e=>{e.preventDefault();Z.s=Math.max(1,Math.min(6,Z.s*(e.deltaY<0?1.15:.87)));if(Z.s===1)Z.x=Z.y=0;grenz();zoom(false)},{passive:false});
  const ro=new ResizeObserver(()=>{if(!v.isConnected){ro.disconnect();return}if(ph.clientWidth===W&&ph.clientHeight===H)return;W=ph.clientWidth;H=ph.clientHeight;aufbau();stell(false)});ro.observe(ph);   // gedreht oder aufgeklappt
  v.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const x=A[i];if(b.dataset.a==='zu')zu();else if(b.dataset.a==='fwd'){zu();setTimeout(()=>fwdSheet(x),290)}
    else sichern(x)})}
async function sichern(m){try{if(typeof Android!=='undefined'&&Android.savePhoto&&m.path&&!window.WEBAPP){Android.savePhoto(await mediaUrl(m.path));return}
    const b=m.path?await hol(m.path):await m.blob,f=new File([b],'Foto.jpg',{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]}).catch(()=>{});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Foto.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}catch(e){toast('Sichern ging nicht')}}

const _wire=wire;wire=function(w,m){_wire(w,m);
  const f=w.querySelector('.fehl');if(f)f.parentElement.onclick=e=>{e.stopPropagation();fehlBlatt(m)};
  if(m.t==='photo'&&!m.del){const p=w.querySelector('.ph'),im=p&&p.querySelector('img');if(p)p.onclick=e=>{e.stopPropagation();if(m.failed&&!m.offline)fehlBlatt(m);else if(m.src)fotoAuf(m,p)};
    if(im&&!im.complete){im.style.opacity=0;im.onload=()=>{im.style.transition='opacity .3s';im.style.opacity=1}}}};
// Im Reiter „Medien“ wie in der Galerie: antippen zeigt das Foto groß (gedrückt halten: im Chat zeigen, weiterleiten, löschen)
const _rm=renderMedia;renderMedia=function(B){_rm(B);B.querySelectorAll('.mgrid [data-j]').forEach(b=>b.onclick=()=>{const m=cur.msgs.find(x=>String(x.id)===b.dataset.j);if(m&&(m.src||m.path))fotoAuf(m,b)})};
})();
