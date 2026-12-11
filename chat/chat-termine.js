/* Termine schicken und übernehmen (Vorschau teilen.html, Demo 4 + 5 – dein OK 09.12.2026).
   Schicken: Zeitraum wählen (Woche · Monat · Ab heute · Zeitraum), einzelne Termine abwählen, an einen Chat.
   Empfangen: Neu / Geändert / Schon da. Du entscheidest, was übernommen wird; nichts wird überschrieben, was du nicht abhakst;
   nichts wird gelöscht. Rückgängig geht. Auf Wunsch je Chat automatisch übernehmen.
   Braucht chat.js + chat-live.js (Android.cal / calAdopt / calUndo aus der App). */
(function(){
const ICAL='<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
const st=document.createElement('style');st.textContent=`
.evx .tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.evx .tags span{font-size:11.5px;font-weight:650;padding:3px 9px;border-radius:99px;background:rgba(var(--fg),.07);color:var(--muted)}
.evx .tags .g{background:rgba(52,199,123,.16);color:#1f9c5c}.evx .tags .y{background:rgba(255,190,60,.18);color:#b9851a}
[data-theme=dark] .evx .tags .g{color:#5fe09b}[data-theme=dark] .evx .tags .y{color:#ffcf6a}
.evg{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--muted);margin:16px 4px 4px}
.evg .tg{font-size:11px;font-weight:750;padding:2px 8px;border-radius:99px}
.evg .tg.n{background:rgba(52,199,123,.16);color:#1f9c5c}.evg .tg.c{background:rgba(255,190,60,.18);color:#b9851a}.evg .tg.s{background:rgba(var(--fg),.08);color:var(--muted)}
[data-theme=dark] .evg .tg.n{color:#5fe09b}[data-theme=dark] .evg .tg.c{color:#ffcf6a}
.evg u{text-decoration:none;color:var(--accent);font-weight:650;cursor:pointer;margin-left:auto}
.pc2 .old{text-decoration:line-through;opacity:.6}
.pc2.ro>i{box-shadow:none}.pc2.ro>i::after{content:"=";font-weight:800;color:var(--faint);font-size:13px}
.evfold{overflow:hidden;max-height:0;transition:max-height .45s var(--ease-in,cubic-bezier(.2,.9,.25,1))}
.evfold.on{max-height:2000px}
.evrng{display:flex;gap:10px;overflow:hidden;max-height:0;transition:max-height .4s var(--ease-in,cubic-bezier(.2,.9,.25,1)),margin .4s}
.evrng.on{max-height:90px;margin-top:10px}.evrng .inp{flex:1;min-width:0}
#evSeg{display:flex}#evSeg button{flex:1 1 0;min-width:0;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.evsw{display:flex;align-items:center;gap:12px;padding:12px 4px;margin-top:12px;border-top:1px solid rgba(var(--fg),.08);cursor:pointer}
.evsw .tx{flex:1;min-width:0}.evsw b{display:block;font-size:14px}.evsw span{display:block;font-size:12px;color:var(--muted);margin-top:2px;line-height:1.4}
#tUndo{margin-left:auto;flex:none;font-weight:750;color:var(--accent);padding:4px 2px 4px 10px}
`;document.head.appendChild(st);

/* ---------- Hilfen ---------- */
const DAY=864e5;
const isoL=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
let calMemo=null,calT=0;
function myCal(){if(calMemo&&Date.now()-calT<1500)return calMemo;let a=[];try{a=JSON.parse(Android.cal()||'[]')}catch(e){}calMemo=a;calT=Date.now();return a}
const fresh=()=>{calMemo=null};
const title=e=>e.title||(e.type==='lek'&&e.n?'LEK '+e.n:'Termin');
const when=e=>fmtDate(e.date)+(e.time?' · '+e.time+(e.end?'–'+e.end:''):' · ganzer Tag')+(e.loc?' · '+e.loc:'');
/* Gleicher Termin? LEKs und Prüfungen erkennt man an der Nummer (auch wenn sie verlegt wurden), alles andere an Titel + Tag */
function idKey(e){if(e.type==='lek'&&e.n)return 'lek'+e.n;if(e.type==='ex')return 'ex:'+(e.sub||norm(e.title));return 't:'+norm(e.title)+'@'+e.date}
const same=(a,b)=>a.date===b.date&&(a.time||'')===(b.time||'')&&(a.end||'')===(b.end||'')&&norm(a.loc)===norm(b.loc)&&norm(a.title)===norm(b.title);
function classify(list){const by=new Map();myCal().forEach(e=>{const k=idKey(e);if(!by.has(k))by.set(k,e)});
  return list.map(e=>{const o=by.get(idKey(e));return !o?{e,k:'n'}:same(o,e)?{e,k:'s',o}:{e,k:'c',o}})}
const pack=e=>{const o={type:e.type||'own',date:e.date,title:title(e)};['time','end','loc','sub'].forEach(k=>{if(e[k])o[k]=e[k]});if(e.n)o.n=e.n;return o};
const autoSet=()=>new Set(LS.get('evAuto',[]));
const handled=()=>new Set(LS.get('evDone',[]));
function markDone(ids){const h=handled();ids.forEach(i=>h.add(i));LS.set('evDone',[...h].slice(-400))}
function undoToast(msg,undo){toast(msg);const t=$('toast');let b=$('tUndo');if(b)b.remove();
  b=document.createElement('button');b.id='tUndo';b.textContent='Rückgängig';t.appendChild(b);clearTimeout(tT);tT=setTimeout(()=>{t.classList.remove('on');b.remove()},6000);
  b.onclick=()=>{b.remove();t.classList.remove('on');undo()}}
const _toast=toast;toast=function(s){const b=$('tUndo');if(b)b.remove();_toast(s)};

/* ---------- Schicken ---------- */
function eventsSheet(target){
  const all=myCal().filter(e=>e.date>=isoL(new Date())).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
  let r=0,from=isoL(new Date()),to=isoL(new Date(Date.now()+30*DAY)),off=new Set(),dest=target||null;
  const chats=C.filter(c=>!c.archived&&!(typeof goneChat==='function'&&goneChat(c)));   // gelöschte Chats nicht anbieten
  openSheet(`<div class="stitle">Termine schicken</div><div class="stext">Wer sie bekommt, entscheidet selbst, was in seinen Kalender kommt.</div>
   <div class="lbl">Zeitraum</div><div class="seg in" id="evSeg"><div class="lens"></div><button>Woche</button><button>Monat</button><button>Ab heute</button><button>Zeitraum</button></div>
   <div class="evrng" id="evR"><input class="inp" type="date" id="evF" value="${from}"><input class="inp" type="date" id="evT" value="${to}"></div>
   <div class="lbl" id="evN"></div><div id="evL"></div>
   ${dest?'':`<div class="lbl">An</div><div class="chips" id="evC">${chats.map(c=>`<button data-c="${c.id}">${esc(cName(c))}</button>`).join('')||'<span class="hint" style="margin:0 4px">Du hast noch keinen Chat.</span>'}</div>`}
   <div class="pick-bar glass on" id="evB"><span id="evBn"></span><button class="btn pri sm" id="evGo">Schicken</button></div>`,()=>{
    const range=()=>{const t=new Date();t.setHours(0,0,0,0);const s=isoL(t);
      if(r===0){const e=new Date(t);e.setDate(t.getDate()+((7-t.getDay())%7));return [s,isoL(e)]}
      if(r===1)return [s,isoL(new Date(t.getFullYear(),t.getMonth()+1,0))];
      if(r===2)return [s,'9999-12-31'];return [from,to]};
    const list=()=>{const [a,b]=range();return all.filter(e=>e.date>=a&&e.date<=b)};
    const draw=()=>{const L=list();
      $('evN').textContent=L.length?(L.length===1?'1 Termin':L.length+' Termine')+' im Zeitraum':'Keine Termine im Zeitraum';
      $('evL').innerHTML=L.map(e=>`<button class="pc2 ${off.has(e.id)?'':'on'}" data-i="${e.id}"><i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span class="tx"><b>${esc(title(e))}</b><small style="font-weight:500">${esc(when(e))}</small></span></button>`).join('');
      $('evL').querySelectorAll('.pc2').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;off.has(i)?off.delete(i):off.add(i);b.classList.toggle('on',!off.has(i));bar()});bar()};
    const bar=()=>{const n=list().filter(e=>!off.has(e.id)).length;$('evBn').textContent=n?(n===1?'1 Termin':n+' Termine')+' ausgewählt':'Nichts ausgewählt';$('evGo').disabled=!n||!dest;
      $('evGo').textContent=dest?'Schicken':'Chat wählen'};
    seg($('evSeg'),0,i=>{r=i;$('evR').classList.toggle('on',i===3);draw()});
    $('evF').onchange=()=>{from=$('evF').value||from;if(to<from){to=from;$('evT').value=to}draw()};$('evT').onchange=()=>{to=$('evT').value||to;draw()};
    if($('evC'))$('evC').querySelectorAll('button').forEach(b=>b.onclick=()=>{dest=chatOf(b.dataset.c)||chatOf(+b.dataset.c);$('evC').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));bar()});
    $('evGo').onclick=()=>{const L=list().filter(e=>!off.has(e.id)).map(pack);if(!L.length||!dest)return;closeSheet();
      const lab=['Diese Woche','Dieser Monat','Ab heute',fmtDate(from)+' – '+fmtDate(to)][r];
      if(dest!==cur){sendTo(dest,{t:'evs',evs:L,range:lab})}else sendMine({t:'evs',evs:L,range:lab});
      toast((L.length===1?'1 Termin':L.length+' Termine')+' an „'+cName(dest)+'“ geschickt')};
    draw()})}
window.eventsSheet=eventsSheet;
/* Aus dem App-Kalender („Teilen“): Chat öffnen und gleich das Blatt zeigen */
window.shareEvents=function(){if(!registered){toast('Erst im Chat anmelden');return}if(shown!=='pChat'&&shown!=='pList')go('pList');
  // erst wenn die Chat-Seite fertig hereingeglitten ist (App: 440 ms) – sonst laufen zwei Bewegungen gleichzeitig und es ruckelt
  setTimeout(()=>eventsSheet(shown==='pChat'?cur:null),560)};
/* Im Chat: ＋ → „Termin“ schickt jetzt Termine aus deinem Kalender */
eventMaker=function(){eventsSheet(cur)};

/* ---------- Empfangen: Nachricht ---------- */
function evsHTML(m,mine){const L=m.evs;const k=mine?[]:classify(L);const n=k.filter(x=>x.k==='n').length,c=k.filter(x=>x.k==='c').length,s=k.filter(x=>x.k==='s').length;
  const d=new Date(L[0].date+'T12:00');const done=m.done||(!mine&&!n&&!c);
  return `<div class="evm evx"><div class="evh"><div class="evd"><small>${d.toLocaleDateString('de-DE',{month:'short'}).replace('.','')}</small><b>${d.getDate()}</b></div>
   <div class="evt"><div class="pt">${ICAL}${esc(m.range||'Termine')}</div><b>${L.length===1?esc(title(L[0])):L.length+' Termine'}</b><span>${L.length===1?esc(when(L[0])):esc(fmtDate(L[0].date)+' – '+fmtDate(L[L.length-1].date))}</span></div></div>
   ${mine?'':`<div class="tags">${n?`<span class="g">${n} neu für dich</span>`:''}${c?`<span class="y">${c} geändert</span>`:''}${s?`<span>${s} schon da</span>`:''}</div>`}
   <button class="evs ${done&&!mine?'done':''}">${mine?'Ansehen':done?'✓ Alles in deinem Kalender':'Ansehen und übernehmen'}</button></div>`}
const _body=body;body=function(m,mine,tail){if(m.t==='evs'&&!m.del)return evsHTML(m,mine)+metaOut(m,mine);return _body(m,mine,tail)};
const _prev=preview;preview=function(m){if(m.t==='evs'&&!m.del)return 'Termine · '+(m.evs.length===1?title(m.evs[0]):m.evs.length+' Termine');return _prev(m)};
const _wire=wire;wire=function(w,m){_wire(w,m);if(m.t==='evs'&&!m.del){const b=w.querySelector('.evx .evs');if(b)b.onclick=()=>adoptSheet(m)}};

/* ---------- Empfangen: übernehmen ---------- */
function adopt(items){fresh();let n=0;try{try{Android.recvFrom(cur?cName(cur):"")}catch(_){}n=Android.calAdopt(JSON.stringify(items.map(x=>x.k==='c'?{ev:x.e,rid:x.o.id}:{ev:x.e})))}catch(e){toast('Übernehmen hat nicht geklappt');return 0}fresh();return n}
function undo(m){fresh();let ok=false;try{ok=Android.calUndo()}catch(e){}fresh();if(m){m.done=false;refresh(m)}toast(ok?'Rückgängig gemacht – dein Kalender ist wie vorher':'Ging nicht mehr rückgängig')}
function adoptSheet(m){const mine=m.f===0;const K=classify(m.evs);const sel=new Set(K.map((x,i)=>x.k!=='s'?i:-1).filter(i=>i>=0));const c=cur;
  const who=mine?'dir':esc(name(m.f));const au=c&&autoSet().has(String(c.id));
  const row=(x,i)=>{const e=x.e;const sub=x.k==='c'?`<span class="old">${esc(when(x.o))}</span> → ${esc(when(e))}`:esc(when(e));
    return `<button class="pc2 ${x.k==='s'||mine?'ro':sel.has(i)?'on':''}" data-i="${i}"><i>${x.k==='s'||mine?'':'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'}</i><span class="tx"><b>${esc(title(e))}</b><small style="font-weight:500">${sub}</small></span></button>`};
  const grp=k=>K.map((x,i)=>x.k===k?row(x,i):'').join('');
  const nN=K.filter(x=>x.k==='n').length,nC=K.filter(x=>x.k==='c').length,nS=K.filter(x=>x.k==='s').length;
  openSheet(`<div class="stitle">Termine von ${who}</div><div class="stext">${mine?'So sehen die anderen deine Termine.':'Du entscheidest, was in deinen Kalender kommt. Deine eigenen Termine bleiben.'}</div>
   ${mine?K.map((x,i)=>row(x,i)).join(''):`
   ${nN?`<div class="evg"><span class="tg n">Neu</span></div>${grp('n')}`:''}
   ${nC?`<div class="evg"><span class="tg c">Geändert</span><span style="font-weight:500">ersetzt deinen Termin</span></div>${grp('c')}`:''}
   ${nS?`<div class="evg"><span class="tg s">Schon da</span><span style="font-weight:500">${nS===1?'1 gleicher Termin':nS+' gleiche Termine'}</span><u id="evSf">zeigen</u></div><div class="evfold" id="evS">${grp('s')}</div>`:''}
   ${c?`<div class="evsw" id="evAu"><span class="tx"><b>Termine aus diesem Chat automatisch übernehmen</b><span>Neue und geänderte Termine kommen dann ohne Nachfrage. Gelöscht wird nie etwas.</span></span><span class="tog ${au?'on':''}"></span></div>`:''}
   <button class="btn pri" id="evOk" style="margin-top:14px"></button>`}`,()=>{
    if(mine)return;
    const btn=()=>{$('evOk').textContent=sel.size?(sel.size===1?'1 Termin übernehmen':sel.size+' Termine übernehmen'):'Nichts zu übernehmen';$('evOk').disabled=!sel.size};
    document.querySelectorAll('#sb .pc2:not(.ro)').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle('on',sel.has(i));btn()});
    if($('evSf'))$('evSf').onclick=()=>{const o=$('evS').classList.toggle('on');$('evSf').textContent=o?'verbergen':'zeigen'};
    if($('evAu'))$('evAu').onclick=()=>{const s=autoSet(),k=String(c.id);s.has(k)?s.delete(k):s.add(k);LS.set('evAuto',[...s]);$('evAu').querySelector('.tog').classList.toggle('on',s.has(k));
      if(s.has(k))markDone(c.msgs.filter(x=>x.t==='evs').map(x=>x.id))};
    $('evOk').onclick=()=>{const items=[...sel].map(i=>K[i]);const n=adopt(items);if(!n)return;closeSheet();markDone([m.id]);m.done=true;refresh(m);
      undoToast((n===1?'1 Termin':n+' Termine')+' in deinen Kalender übernommen',()=>undo(m))};
    btn()})}

/* Automatisch übernehmen: neue Termin-Nachrichten in Chats mit „automatisch“ */
/* (Vorschau ohne Server hat kein applyChat → nichts anhängen, statt mit Fehler abzubrechen) */
if(typeof applyChat==='function'){const _apply=applyChat;applyChat=function(c,first){_apply(c,first);
  try{const auto=autoSet();if(!auto.has(String(c.id)))return;const h=handled();
    const todo=c.msgs.filter(m=>m.t==='evs'&&!m.del&&m.f!==0&&m.id&&!isTmp(m.id)&&!h.has(m.id));if(!todo.length)return;
    let n=0;todo.forEach(m=>{const items=classify(m.evs).filter(x=>x.k!=='s');if(items.length)n+=adopt(items);m.done=true});markDone(todo.map(m=>m.id));
    if(n)undoToast((n===1?'1 Termin':n+' Termine')+' aus „'+cName(c)+'“ automatisch übernommen',()=>undo(null))}catch(e){console.warn(e)}}}
})();
