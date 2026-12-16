/* Fahrt frei – Chat in der App: echte Verbindung zum Server (Supabase, EU/Irland) · 2Elo Interactive
   Wird nach chat.js geladen (nur in chat-app.html, window.LIVE=1) und ersetzt die ausgedachten Vorschau-Daten.
   Aussehen und Bedienung kommen unverändert aus chat.js – hier stehen nur Anmelden, Laden, Senden und Abgleichen.

   Teil 1: Anmelden mit E-Mail-Code (ohne Passwort), Profil, Chats zu zweit, Text und Emojis, Antworten, Bearbeiten,
   Löschen, Weiterleiten, Anheften, Reaktionen, Lesebestätigung, Melden, Blockieren, Stummschalten, Status.
   Neue Nachrichten holt die Seite regelmäßig ab (alle 4 s im offenen Chat, sonst seltener).
   Sicherheit: Was erlaubt ist, entscheidet der Server (server/supabase-chat.sql). Hier steht nur der ÖFFENTLICHE Schlüssel. */
'use strict';
const SB={url:'https://gtvbmnlmlhcucsmwhgfu.supabase.co',key:'sb_publishable_GkCF_Anz_7PXEQBGx5PKOA_EGy9JrZY'};
const APP=typeof Android!=='undefined';
const OTP_LEN=6;
const LS={get:(k,d)=>{try{const v=localStorage.getItem('ff_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},
          set:(k,v)=>{try{localStorage.setItem('ff_'+k,JSON.stringify(v))}catch(e){}},del:k=>{try{localStorage.removeItem('ff_'+k)}catch(e){}}};

/* ---------- Sitzung: bleibt auf dem Handy, wird selbst erneuert ---------- */
let S=LS.get('sess',null);
function setSess(j){S={at:j.access_token,rt:j.refresh_token,exp:Date.now()+((j.expires_in||3600)-60)*1000,uid:(j.user&&j.user.id)||(S&&S.uid)};LS.set('sess',S);
  if(APP)try{Android.saveSess(JSON.stringify(S))}catch(e){}}
/* Benachrichtigungen: die App erneuert die Anmeldung im Hintergrund auch selbst – immer die neueste nehmen */
function takeSess(){if(!APP||!S)return;try{const a=JSON.parse(Android.sess()||'null');if(a&&a.uid===S.uid&&a.exp>S.exp){S=a;LS.set('sess',S)}else if(!a||a.uid!==S.uid)Android.saveSess(JSON.stringify(S))}catch(e){}}
takeSess();
function seenNow(){if(APP&&S)try{Android.seen(String(lastId),JSON.stringify(C.filter(c=>c.muted).map(c=>window.muteKey?muteKey(c):String(c.id))),me.st==='dnd')}catch(e){}}
function openChatId(id){let n=0;(function t(){const c=C.find(c=>String(c.id)===String(id));if(c&&registered){if(cur!==c||shown!=='pChat')openChat(c.id)}else if(++n<30)setTimeout(t,500)})()}
async function authCall(path,body,bearer){
  const h={apikey:SB.key,'Content-Type':'application/json'};if(bearer)h.Authorization='Bearer '+bearer;
  let r;try{r=await fetch(SB.url+'/auth/v1/'+path,{method:'POST',headers:h,body:JSON.stringify(body||{})})}catch(e){net(false);throw Object.assign(new Error('Keine Internetverbindung'),{offline:true})}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(j.msg||j.error_description||j.message||('Fehler '+r.status)),{status:r.status,code:j.error_code||j.code});
  net(true);return j}
let refreshing=null;
async function token(){
  if(!S)throw Object.assign(new Error('Nicht angemeldet'),{auth:true});
  /* Die Android-App erneuert die Anmeldung im Hintergrund selbst (ChatNotify) – danach gilt nur noch IHR Erneuerungs-Schlüssel.
     Darum zuerst die neueste Anmeldung holen und bei einem Fehlschlag noch einmal nachsehen, statt gleich abzumelden (10.12.2026). */
  takeSess();
  if(Date.now()>S.exp){
    const once=()=>refreshing=refreshing||authCall('token?grant_type=refresh_token',{refresh_token:S.rt}).then(setSess).finally(()=>{refreshing=null});
    try{await once()}catch(e){if(e.offline)throw e;
      const rt=S.rt;takeSess();
      if(S.rt!==rt){if(Date.now()<=S.exp)return S.at;try{await once()}catch(e2){if(e2.offline)throw e2;signedOut('Bitte melde dich neu an.');throw Object.assign(new Error('Bitte neu anmelden'),{auth:true})}}
      else{signedOut('Bitte melde dich neu an.');throw Object.assign(new Error('Bitte neu anmelden'),{auth:true})}}}
  return S.at}
async function api(path,{method='GET',body,prefer}={}){
  const call=async()=>{const h={apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'};if(prefer)h.Prefer=prefer;
    try{return await fetch(SB.url+'/rest/v1/'+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)})}
    catch(e){net(false);throw Object.assign(new Error('Keine Internetverbindung'),{offline:true})}};
  let r=await call();
  if(r.status===401&&S){S.exp=0;r=await call()}
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok)throw Object.assign(new Error((j&&(j.message||j.hint))||('Fehler '+r.status)),{status:r.status});
  net(true);return j}
const rpc=(fn,args)=>api('rpc/'+fn,{method:'POST',body:args||{}});

/* ---------- Personen: Server-Kennung (uuid) ↔ Nummer in chat.js (0 = ich) ---------- */
let UIDR=[null],UID={};
function ux(id){if(!id)return -1;if(S&&id===S.uid)return 0;if(UID[id]===undefined){UID[id]=UIDR.length;UIDR.push(id)}return UID[id]}
const uu=i=>i===0?S.uid:UIDR[i];
function hashC(id){let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)}
const PSEL='id,first_name,last_name,avatar_path,status,status_msg,show_online,read_receipts,show_learn,approved,is_admin,banned_until,teacher';
/* Lehrkraft = Haken vom Admin ODER Lehrkraft in einem laufenden Lehrgang (Server Teil 28: rpc teacher_ids, nur IDs).
   Keine berechnete Spalte an profiles: die bräuchte Leserecht auf alle Spalten (Fehler 17.12.2026: „permission denied for table profiles“).
   Fehlt teacher_ids auf dem Server, zählt nur der Haken. */
let T28=true;
const tids=()=>T28?api('rpc/teacher_ids',{method:'POST',body:{}}).then(a=>new Set((a||[]).map(x=>typeof x==='string'?x:x.teacher_ids))).catch(e=>{if(e&&e.offline)throw e;if(e&&e.status===404)T28=false;return new Set()}):Promise.resolve(new Set());
const profs=async(q='')=>{const [rows,t]=await Promise.all([api('profiles?select='+PSEL+q),tids()]);(rows||[]).forEach(p=>{if(t.has(p.id))p.is_teacher=true});return rows};
/* Profilbilder (Wunsch 10.12.2026): öffentlicher Speicher „avatars“, Ordner = eigene Kennung (server/supabase-chat.sql) */
const avUrl=p=>p?SB.url+'/storage/v1/object/public/avatars/'+p.split('/').map(encodeURIComponent).join('/'):undefined;
/* Bild quadratisch zuschneiden (Mitte), 320 px, JPEG – klein genug für schnelle Listen */
function squareJpeg(file){return new Promise((res,rej)=>{if(!file)return rej(new Error('Kein Bild'));const u=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{const s=Math.min(img.naturalWidth,img.naturalHeight),n=Math.min(320,s),cv=document.createElement('canvas');cv.width=cv.height=n;
    cv.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,n,n);URL.revokeObjectURL(u);
    cv.toBlob(b=>b?res(b):rej(new Error('Bild ging nicht')),'image/jpeg',.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Das ist kein Bild'))};img.src=u})}
async function setAvatar(file){
  try{const blob=await squareJpeg(file);const path=S.uid+'/p'+Date.now()+'.jpg';
    const r=await fetch(SB.url+'/storage/v1/object/avatars/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'image/jpeg'},body:blob});   /* ohne x-upsert: Überschreiben bräuchte Lese-/Änderungsrechte, die der Server nicht gibt – der Name ist ohnehin jedes Mal neu (Fehler 11.12.2026) */
    if(!r.ok){const j=await r.json().catch(()=>({}));console.warn('avatar',r.status,j);throw new Error('Hochladen ging nicht ('+(j.message||r.status)+')')}
    const old=myRow&&myRow.avatar_path;
    await api('profiles?id=eq.'+S.uid,{method:'PATCH',body:{avatar_path:path}});
    if(myRow)myRow.avatar_path=path;me.img=avUrl(path);
    // altes Bild vom Server nehmen (nur das eigene)
    if(old&&old!==path&&old.startsWith(S.uid+'/'))fetch(SB.url+'/storage/v1/object/avatars/'+old,{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token()}}).catch(()=>{});
    toast('Profilbild gespeichert');return true}
  catch(e){toast(e.offline?'Keine Verbindung – Bild nicht gespeichert':e.message);return false}}
async function dropAvatar(){const old=myRow&&myRow.avatar_path;if(!old)return;
  try{await api('profiles?id=eq.'+S.uid,{method:'PATCH',body:{avatar_path:null}});myRow.avatar_path=null;me.img=undefined;
    if(old.startsWith(S.uid+'/'))fetch(SB.url+'/storage/v1/object/avatars/'+old,{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token()}}).catch(()=>{});
    toast('Profilbild entfernt')}catch(e){toast('Entfernen ging nicht')}}
let myRow=null;
function putProfile(p){const i=ux(p.id);const o=U[i]||(U[i]={});delete o.ghost;  // echtes Profil da: kein Platzhalter mehr (sonst bleibt ein angenommener Kontakt unsichtbar)
  Object.assign(o,{fn:p.first_name||(i===0?'':'?'),ln:p.last_name||'',c:hashC(p.id)%10,st:p.status||'av',on:i===0||istDa(p.id,o),msg:p.status_msg||'',admin:!!p.is_admin,teacher:!!(p.is_teacher||p.teacher),
    pend:!p.approved||undefined,ban:p.banned_until&&new Date(p.banned_until)>new Date()?'gesperrt':undefined,
    show:p.show_online!==false,receipts:p.read_receipts!==false,learn:p.show_learn!==false,blocked:BLK.has(p.id)||undefined});
  if('avatar_path' in p)o.img=avUrl(p.avatar_path);
  if(i===0)myRow=p;return i}

/* ---------- Zeit ---------- */
const hm=iso=>{const d=new Date(iso);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function dayLabel(iso){const d=new Date(iso),t=new Date();const n=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
  if(n===0)return 'Heute';if(n===1)return 'Gestern';if(n<7)return d.toLocaleDateString('de-DE',{weekday:'long'});
  return d.toLocaleDateString('de-DE',n>300?{day:'2-digit',month:'2-digit',year:'numeric'}:{day:'2-digit',month:'2-digit'})}

/* ---------- Daten vom Server ---------- */
let MSEL='id,chat_id,sender,kind,body,card,data,file_path,file_name,file_size,reply_to,forwarded,edited_at,deleted,created_at';
// „*“: neue Spalten (Teil 13: Gruppenbild, Gruppeneinstellungen) kommen mit, sobald der Server sie hat – vorher kein Fehler
const CSEL='*,chat_members(user_id,role,last_read_at,muted,extra,joined_at)';
// Teil 26: i_teach je Gruppe („ich habe hier Lehrer-Rechte“, berechnet, nicht in „*“). Fehlt der Teil (400), ohne weiter.
let CT26=true;
const chatsGet=()=>api('chats?select='+CSEL+(CT26?',i_teach':'')).catch(e=>{if(!CT26||e.status!==400)throw e;CT26=false;return api('chats?select='+CSEL)});
let RAW={},RX={},PEND={},BLK=new Set(),lastId=0,lastFull=0,visible=!APP,polling=false,pollT=null,tmpId=1e12;
let LOC=LS.get('loc',{chats:{},hidden:[]});const saveLoc=()=>LS.set('loc',LOC);
const isTmp=id=>id>=1e12;
/* Selbstlöschende Nachrichten (Teil 17): die Spalte expires_at erst abfragen, wenn der Server sie hat (erkennbar an chats.ttl_secs) */
let ablaufNeu=false;const ablauf17=rows=>{if(!MSEL.includes('expires_at')&&rows.some(r=>'ttl_secs' in r)){MSEL+=',expires_at';ablaufNeu=true}};
const vorbei=r=>!!(r&&r.expires_at&&Date.parse(r.expires_at)<=Date.now());
const TTL={86400:'24 Stunden',604800:'7 Tagen',7776000:'90 Tagen'};

/* Systemzeilen in Gruppen (server/supabase-chat-teil5-gruppen.sql): created · joined · left · added:<ids> · removed:<id> · admin:<id> · renamed */
function sysText(r){const du=r.sender===S.uid,who=du?'Du':((U[ux(r.sender)]||{}).fn||'Jemand'),hat=du?' hast ':' hat ';
  const nm=id=>id===S.uid?'dich':((U[ux(id)]||{}).fn||'jemanden');const b=String(r.body||''),k=b.split(':')[0],v=b.slice(k.length+1);
  if(k==='created')return who+hat+'die Gruppe erstellt';
  if(k==='joined')return who+(du?' bist':' ist')+' beigetreten';
  if(k==='left')return who+hat+'die Gruppe verlassen';
  if(k==='added'){const L=v.split(',').filter(Boolean).map(nm);return who+hat+(L.length>1?L.slice(0,-1).join(', ')+' und '+L[L.length-1]:L[0]||'jemanden')+' hinzugefügt'}
  if(k==='removed')return who+hat+nm(v)+' entfernt';
  if(k==='admin')return who+hat+nm(v)+' zum Gruppen-Admin gemacht';
  if(k==='renamed')return who+hat+'die Gruppeninfo geändert';
  if(b==='pic:off')return who+hat+'das Gruppenbild entfernt';
  if(k==='pic')return who+hat+'das Gruppenbild geändert';
  if(k==='rules')return who+hat+'die Gruppeneinstellungen geändert';
  // Teil 6: role+:<id>:<rolle> · role-:<id>:<rolle> · pin:<id> · unpin (ann:<text> wird als Ansage gezeigt, siehe toMsg)
  if(k==='role+'||k==='role-'){const [id,ro]=v.split(':');const RL={ks1:'Klassensprecher 1',ks2:'Klassensprecher 2',material:'Material',pate:'Lernpate',clown:'Klassenclown',admin:'Gruppen-Admin'}[ro]||ro;
    return k==='role+'?who+hat+nm(id)+' die Rolle „'+RL+'“ gegeben':who+hat+nm(id)+' die Rolle „'+RL+'“ genommen'}
  if(k==='pin')return who+hat+'eine Nachricht angeheftet';
  if(k==='unpin')return who+hat+'die angeheftete Nachricht gelöst';
  if(k==='ttl')return +v?who+hat+'eingestellt: Neue Nachrichten verschwinden nach '+(TTL[v]||'einiger Zeit'):who+hat+'selbstlöschende Nachrichten ausgeschaltet';
  return b}
function toMsg(r){const m={id:r.id,f:r.sender?ux(r.sender):-1,t:'text',text:r.body||'',time:hm(r.created_at),at:r.created_at};
  if(r.reply_to)m.reply=r.reply_to;if(r.forwarded)m.fwd=true;if(r.edited_at)m.edited=true;if(r.expires_at)m.exp=Date.parse(r.expires_at);
  if(r.kind==='sys'&&String(r.body||'').startsWith('ann:')){m.t='ann';m.text=String(r.body).slice(4)}
  else if(r.kind==='sys'){m.t='sys';m.text=sysText(r)}
  else if(r.kind==='card'&&r.card&&r.card.q){m.t='card';m.card=addMC(r.card,r.id+':0')}
  else if(r.kind==='deck'&&r.data&&Array.isArray(r.data.cards)&&r.data.cards.length){m.t='deck';m.deck={name:r.data.name||'Karten',ids:r.data.cards.map((c,k)=>addMC(c,r.id+':'+k))}}
  else if(r.kind==='event'&&r.data&&Array.isArray(r.data.list)&&r.data.list.length){m.t='evs';m.evs=r.data.list;m.range=r.data.range||'';m.text=r.body||''}
  else if(r.kind!=='text')m.text='(Diese Nachricht zeigt erst die nächste App-Version an)';
  return m}

/* ---------- Karteikarten im Chat (Wunsch 09.12.2026): wie ein Foto schicken, ansehen, in die eigenen Karten speichern ----------
   Eigene Karten kommen aus der App (Android.cards), Karten aus Nachrichten stehen in MC und haben die Nummern ab 1 000 000.
   CARDS bleibt für chat.js eine Liste der eigenen Karten; CARDS[1000005] liefert die Karte aus einer Nachricht. */
const MC=[],MCK=new Map(),MCB=1e6;let HAVE=new Set();
const ckey=c=>String(c.q||'').trim()+'\u0001'+String(c.a||'').trim();
function addMC(c,k){if(MCK.has(k))return MCK.get(k);const id=MCB+MC.length;
  MC.push({id,deck:String(c.deck||'Aus Chats').slice(0,60),kind:c.kind||'normal',q:String(c.q||''),a:String(c.a||''),mn:c.mn||'',look:c.look||'',lm:c.lm||''});MCK.set(k,id);return id}
function cardsList(own){return new Proxy(own,{get(t,k,r){if(typeof k==='string'&&k.length>=7&&/^\d+$/.test(k)&&+k>=MCB)return MC[+k-MCB];return Reflect.get(t,k,r)}})}
function loadCards(){let a=[];if(APP)try{a=JSON.parse(Android.cards()||'[]')}catch(e){}
  CARDS=cardsList(a.map((c,i)=>({id:i,deck:c.deck,kind:c.kind||'normal',q:c.q,a:c.a,mn:c.mn||'',look:c.look||'',lm:c.lm||'',own:true})));HAVE=new Set(a.map(ckey))}
const pack=c=>{const o={deck:c.deck,kind:c.kind,q:c.q,a:c.a};if(c.mn)o.mn=c.mn;if(c.look){o.look=c.look;o.lm=c.lm}return o};
/* In die App speichern; gibt die Zahl der neu gespeicherten Karten zurück */
function storeCards(list){list=list.filter(c=>c&&!HAVE.has(ckey(c)));if(!list.length)return 0;let n=0;
  if(APP)try{try{Android.recvFrom(cur?cName(cur):"")}catch(_){}n=Android.saveCards(JSON.stringify(list.map(pack)))}catch(e){toast('Speichern hat nicht geklappt');return 0}
  list.forEach(c=>HAVE.add(ckey(c)));return n}
/* „Gespeichert“ = steht schon in den eigenen Karten (gleiche Frage und Antwort) */
class AppSaved extends Set{has(i){const c=CARDS[i];return super.has(i)||!!(c&&HAVE.has(ckey(c)))}
  add(i){if(!super.has(i)){const c=CARDS[i];if(c&&!c.own)storeCards([c])}return super.add(i)}}
saveMany=function(ids){const todo=ids.filter(i=>!saved.has(i));if(!todo.length)return 0;storeCards(todo.map(i=>CARDS[i]));todo.forEach(i=>Set.prototype.add.call(saved,i));return todo.length};
/* Karten aus dem Chat (15.12.2026): die App öffnet erst ihr Blatt „In deine Karten“ (Ziel-Stapel, Auswahl, vorher ändern).
   Sie meldet über cardsAsked(id, n) zurück: n > 0 = gespeichert (Knopf zeigt „Gespeichert“), 0 = rückgängig gemacht. */
const ASK={};let askN=0;
askSave=function(ids,name,m,paint){if(!APP||typeof Android.saveAsk!=='function')return false;ids=ids.filter(i=>!saved.has(i));if(!ids.length)return true;
  const id=String(++askN),from=m&&m.f>0&&U[m.f]?U[m.f].fn||'':'';ASK[id]={ids,m,paint};
  try{try{Android.recvFrom(cur?cName(cur):"")}catch(_){}if(Android.saveAsk(JSON.stringify({name:String(name||''),from,cards:ids.map(i=>pack(CARDS[i]))}),id)===false){delete ASK[id];return false}}
  catch(e){delete ASK[id];return false}
  return true};
window.cardsAsked=function(id,n){const a=ASK[id];if(!a)return;loadCards();
  a.ids.forEach(i=>n>0?Set.prototype.add.call(saved,i):Set.prototype.delete.call(saved,i));
  if(a.m)try{refresh(a.m)}catch(e){}if(a.paint)try{a.paint(n>0)}catch(e){}};
const _pickCards=pickCards;pickCards=function(){loadCards();_pickCards()};
function putChat(r){let c=chatOf(r.id);if(!c){c={id:r.id,msgs:[],unread:0};C.push(c)}
  const mem=r.chat_members||[];const mine=mem.find(x=>x.user_id===S.uid);
  c.grp=!!r.is_group;c.type=r.kind||'lern';c.name=r.name||'';c.desc=r.description||'';c.c=hashC(r.id)%10;c.created=new Date(r.created_at).toLocaleDateString('de-DE');c.createdAt=Date.parse(r.created_at);
  c.mem=mem.map(x=>ux(x.user_id));c.admins=mem.filter(x=>x.role==='admin').map(x=>ux(x.user_id));
  // Rollen (Teil 6): ks1, ks2, material, pate, clown · „Neu dabei“ aus dem Beitrittsdatum
  c.roles={};c.joinedAt={};mem.forEach(x=>{const i=ux(x.user_id);c.roles[i]=x.extra||[];c.joinedAt[i]=x.joined_at?Date.parse(x.joined_at):0});
  if(!c.grp)c.with=c.mem.find(u=>u!==0);
  c.iTeach=typeof r.i_teach==='boolean'?r.i_teach:undefined;   // Teil 26: eine Quelle für amTeacher (chat-v4.js)
  c.ttl=r.ttl_secs||0;c.srv17='ttl_secs' in r;
  c.pin=r.pinned_message||null;c.muted=!!(mine&&mine.muted);
  // Teil 13: Gruppenbild + Gruppeneinstellungen (fehlen die Spalten, gilt der alte Stand: nur Admins ändern die Info)
  c.picPath=r.avatar_path||null;c.pic=avUrl(r.avatar_path);c.srv13=('only_admins_info' in r);
  c.rules={send:!!r.only_admins_send,info:r.only_admins_info!==false,add:!!r.only_admins_add};
  c.nocode=!!c.grp&&('invite_code' in r)&&!r.invite_code;   // Gruppe ohne Einladungscode (z. B. Lehrerzimmer, Teil 23): kein QR, kein Teilen
  const sr=mine&&mine.last_read_at;if(!c.myRead||(sr&&Date.parse(sr)>Date.parse(c.myRead)))c.myRead=sr||c.myRead||null;
  c.others=mem.filter(x=>x.user_id!==S.uid).map(x=>({u:ux(x.user_id),t:x.last_read_at?Date.parse(x.last_read_at):0}));
  const lp=LOC.chats[c.id]||{};c.pinned=!!lp.pinned;c.archived=!!lp.archived;return c}
function syncChats(rows){ablauf17(rows);const ids=new Set(rows.map(r=>r.id));C=C.filter(c=>ids.has(c.id));rows.forEach(putChat);
  if(cur&&!ids.has(cur.id)){cur=null;if(shown==='pChat'){renderList(false);go('pList')}}}
async function loadReacts(ids,replace){ids=ids.filter(i=>!isTmp(i));
  for(let k=0;k<ids.length;k+=150){const part=ids.slice(k,k+150);
    const rows=await api('reactions?select=message_id,user_id,emoji&message_id=in.('+part.join(',')+')');
    if(replace)part.forEach(i=>delete RX[i]);
    rows.forEach(r=>{const o=RX[r.message_id]=RX[r.message_id]||{};(o[r.emoji]=o[r.emoji]||[]).push(ux(r.user_id))})}}
async function loadAll(){
  const [pr,ch,ms,bl]=await Promise.all([profs(),chatsGet(),api('messages?select='+MSEL+'&order=id.desc&limit=600'),api('blocks?select=blocked')]);
  BLK=new Set(bl.map(b=>b.blocked));myRow=null;pr.forEach(putProfile);
  /* Nur die neuesten 600 kommen neu – ältere, schon geladene Nachrichten behalten (sonst standen sie nach 5 min als „gelöscht“ da, 10.12.2026) */
  const minId=ms.length>=600?Math.min(...ms.map(r=>r.id)):0,OLD=RAW;RAW={};
  if(minId)for(const k in OLD)for(const [id,r] of OLD[k])if(id<minId)(RAW[k]=RAW[k]||new Map()).set(id,r);
  syncChats(ch);if(ablaufNeu){ablaufNeu=false;return loadAll()}   // Nachrichten noch einmal, jetzt mit Ablaufzeit
  ms.forEach(r=>{(RAW[r.chat_id]=RAW[r.chat_id]||new Map()).set(r.id,r);lastId=Math.max(lastId,r.id)});
  await loadReacts(ms.map(r=>r.id),true);lastFull=Date.now();await loadState();seenNow()}

/* Nachrichtenliste eines Chats aus den Server-Zeilen bauen (mit Tages-Trennern, Reaktionen, Haken) */
function buildList(c){const hid=new Set(LOC.hidden),clr=(LOC.chats[c.id]||{}).clr||0;
  const rows=[...(RAW[c.id]||new Map()).values()].filter(r=>!hid.has(r.id)&&r.id>clr&&!vorbei(r)).sort((a,b)=>a.id-b.id);
  const L=[];let last='';
  for(const r of rows){const d=dayLabel(r.created_at);if(d!==last){L.push({d});last=d}const m=toMsg(r);if(RX[r.id])m.react=RX[r.id];L.push(m)}
  for(const m of PEND[c.id]||[])L.push(m);
  const others=(c.others||[]).filter(o=>U[o.u]&&U[o.u].receipts!==false);
  for(const m of L)if(m.f===0&&m.id&&!isTmp(m.id)){const t=Date.parse(m.at);m.r=me.receipts!==false&&others.length&&others.length===(c.others||[]).length&&others.every(o=>o.t>=t)?2:1}
  return L}
/* Von Hand als ungelesen markiert: bleibt bis zum Oeffnen, auch nach dem Abgleich und einem Neustart */
const hand=c=>!!(LOC.chats[c.id]||{}).un;
function alsUngelesen(c){LOC.chats[c.id]=Object.assign(LOC.chats[c.id]||{},{un:1});saveLoc();c.unread=1}
function countUnread(c){const t=c.myRead?Date.parse(c.myRead):0;return c.msgs.filter(m=>m.id&&m.f!==0&&m.t!=='sys'&&!isTmp(m.id)&&Date.parse(m.at)>t).length}
const sig=m=>[m.text,m.edited?1:0,m.r,JSON.stringify(m.react||{}),m.del?1:0].join('|');
function openNow(c){return c===cur&&shown==='pChat'&&gtab===0&&visible}
function applyChat(c,first){
  const nl=buildList(c);
  if(c===cur&&shown==='pChat'&&gtab===0&&c.msgs.some(m=>m.id)){
    const old=new Map(c.msgs.filter(m=>m.id).map(m=>[m.id,m]));const nids=new Set(nl.filter(m=>m.id).map(m=>m.id));const add=[];let full=false;
    for(const m of nl){if(!m.id)continue;const o=old.get(m.id);
      if(o){if(!o.del&&sig(o)!==sig(m)){Object.assign(o,m);refresh(o)}}else add.push(m)}
    for(const [id,o] of old)if(!nids.has(id)&&!isTmp(id)&&!o.del){if(LOC.hidden.includes(id)||(o.exp&&o.exp<=Date.now()+60000))full=true;else{   /* abgelaufen: verschwindet ganz, kein „gelöscht“ */o.del=true;delete o.react;refresh(o)}}
    // Gespräch steht offen, die App ist aber nicht zu sehen (Handy gesperrt, anderer Reiter): bleibt ungelesen und wird gemeldet (14.12.2026)
    const neuDa=()=>{const f=add.filter(m=>m.f!==0&&m.t!=='sys');if(visible){if(f.length)markRead(c);c.unread=0}else{c.unread=countUnread(c);if(f.length&&!c.muted)melde(c,f[f.length-1])}};
    const lastDay=(c.msgs.slice().reverse().find(m=>m.d)||{}).d;
    if(add.some(m=>dayLabel(m.at)!==lastDay))full=true;
    if(add.length>4)full=true;   // viele auf einmal (App war länger zu): in einem Rutsch statt einzeln (14.12.2026)
    if(full){const B=$('cbody'),unten=B.scrollHeight-B.scrollTop-B.clientHeight<200,y=B.scrollTop;c.msgs=nl;renderChat(false);
      if(unten)scrollEnd(false);else{B.scrollTop=y;const n=add.filter(m=>m.f!==0).length;if(n){downN+=n;$('downN').textContent=downN;$('down').classList.add('on')}}
      neuDa();return}
    add.forEach(m=>push(m,c));
    neuDa();return}
  const before=new Set(c.msgs.filter(m=>m.id).map(m=>m.id));
  const fresh=nl.filter(m=>m.id&&!before.has(m.id)&&m.f!==0&&m.t!=='sys');
  c.msgs=nl;c.unread=openNow(c)?0:countUnread(c)||(hand(c)?1:0);
  // Erste Nachricht in einem offenen, noch leeren Chat: ganz aufbauen (sonst bliebe er leer)
  if(!first&&c===cur&&shown==='pChat'&&gtab===0&&!before.size&&nl.some(m=>m.id)){renderChat(false);scrollEnd(false);if(fresh.length&&visible)markRead(c)}
  if(!first&&fresh.length&&!c.muted&&!openNow(c)){const m=fresh[fresh.length-1];banner(c,m);
    melde(c,m)}}
function melde(c,m){if(APP&&!visible&&me.st!=='dnd'&&!(window.ruheZeit&&ruheZeit()))try{const who=(U[m.f]||{}).fn||'Jemand';Android.notify(String(c.id),c.grp?cName(c):who,(c.grp?who+': ':'')+preview(m))}catch(e){}}
/* Mitteilungen wegräumen (14.12.2026): Was gelesen ist – hier, beim Antippen oder auf einem anderen Gerät – verschwindet aus der Leiste des Handys.
   Vorher ging nur die angetippte weg; wer die App selbst öffnete, behielt alle. */
function offen(){if(APP)try{Android.offen(JSON.stringify(C.filter(c=>c.unread>0).map(c=>String(c.id)).concat(Object.values(U).some(p=>p&&p.rel==='in'&&!p.blocked)?['kontakt']:[])))}catch(e){}}

/* ---------- Abgleich: neue Nachrichten, Lesestand, Bearbeitungen ---------- */
/* Takt (10.12.2026, „Nachricht kam verzögert, Zahl am Chat-Knopf fehlte oder kam sehr spät“):
   offener Chat 2,5 s, Chat-Liste 4 s, App offen aber Chat zu 6 s (vorher 45 s – daher die späte Zahl), App im Hintergrund 45 s. */
/* Android meldet den Vordergrund selbst (window.APPFG aus Anlagen.kt – eine versteckte WebView gilt sonst evtl. als „hidden“), der Browser über visibilityState */
const fg=()=>typeof window.APPFG==='boolean'?window.APPFG:(typeof document.visibilityState!=='string'||document.visibilityState==='visible');
function schedule(){clearTimeout(pollT);if(!registered)return;pushTick();pollT=setTimeout(()=>poll(),visible?(shown==='pChat'?2500:4000):fg()?6000:45000)}
document.addEventListener('visibilitychange',()=>{pushTick();if(fg()&&registered&&S){poll()}});

/* ---------- Push (Server Teil 9, 10.12.2026): Mitteilungen auch bei geschlossener App ----------
   Die App gibt die Geräte-Adresse über window.setPush({k:'web'|'fcm', ep, p, a}) (Web-App: sheet.js, Android: Push.kt).
   Solange die App offen ist, meldet sie sich alle 20 s („active“) – dann schickt der Server nichts, die App zeigt es selbst. */
let pushDone='',pushAliveAt=0,pushWasFg=null;
window.setPush=o=>{window.PUSH=o&&o.ep?o:null;pushDone='';pushTick()};
function pushTick(){const p=window.PUSH;if(!p||!S||!registered)return;
  if(pushDone!==p.ep+'|'+S.uid){const k=p.ep+'|'+S.uid;pushDone=k;
    // erst wenn der Server das Gerät angenommen hat, gilt Push als aktiv (dann meldet die App im Hintergrund nicht noch selbst)
    rpc('push_sub',{k:p.k,ep:p.ep,p:p.p||null,a:p.a||null}).then(r=>{const ok=r!==false;window.pushOk=ok;if(APP)try{Android.pushOk(ok)}catch(e){}})
      // Server (noch) ohne Push oder kein Netz: erst in 10 min wieder versuchen, nicht bei jedem Abgleich
      .catch(()=>{window.pushOk=false;if(APP)try{Android.pushOk(false)}catch(e){}setTimeout(()=>{if(pushDone===k){pushDone='';pushTick()}},600000)})}
  if(!window.pushOk)return;   // „offen/zu“ nur melden, wenn das Gerät beim Server eingetragen ist
  const f=fg();
  // „offen“ alle 8 s (Server wertet 15 s) – geht die App zu, kommen Mitteilungen spätestens nach 15 s wieder
  if(f&&Date.now()-pushAliveAt>8000){pushAliveAt=Date.now();rpc('push_alive',{ep:p.ep,on_:true}).catch(()=>{})}
  else if(!f&&pushWasFg!==false){pushAliveAt=0;
    // beim Wegschalten SOFORT abmelden – ohne vorher auf ein neues Token zu warten (iPhone friert die Seite sofort ein)
    const off=t=>fetch(SB.url+'/rest/v1/rpc/push_alive',{method:'POST',keepalive:true,headers:{apikey:SB.key,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({ep:p.ep,on_:false})}).catch(()=>{});
    if(S.at&&S.exp>Date.now())off(S.at);else token().then(off).catch(()=>{})}
  pushWasFg=f}
window.pushTick=pushTick;

/* ---------- Wer ist gerade da (11.12.2026, „die stehen da dauer online“) ----------
   Vorher galt jedes Profil fest als online. Jetzt echte Anwesenheit über Supabase Realtime (Presence):
   jedes Gerät meldet sich über eine offene Leitung an, solange die App im Vordergrund ist.
   App zu/weggeschaltet → Leitung zu → sofort offline (bei abgestürzter App spätestens nach ~1 min, wenn der Herzschlag fehlt).
   „Online anzeigen“ aus → das Gerät meldet sich nicht an; andere sehen einen dann nie als online. */
const PRES=new Map();   // uid → Set der Geräte (phx_ref)
let PW=null,presRef=0,presHb=0,presAt='',presRetry=0,presRT=0,presDraw=0,presWant=false;
const PTOP='realtime:online';
function presSend(ev,payload,topic){if(PW&&PW.readyState===1)PW.send(JSON.stringify({topic:topic||PTOP,event:ev,payload,ref:String(++presRef),join_ref:'1'}))}
function presRedraw(){clearTimeout(presDraw);presDraw=setTimeout(()=>{
  let ch=false;Object.keys(U).forEach(k=>{const i=+k;if(i===0)return;const id=UIDR[i];if(id&&U[i]){const on=istDa(id,U[i]);if(U[i].on!==on){U[i].on=on;ch=true}}});
  if(!ch)return;   // nur neu zeichnen, wenn sich wirklich jemand an-/abgemeldet hat (sonst Ruckler beim Zurückkommen)
  try{if(typeof renderListIfShown==='function')renderListIfShown();if(cur&&shown==='pChat'&&typeof renderHead==='function')renderHead()}catch(e){}},250)}
/* „Nur Kontakte“ (k:1 in der Anmeldung): Leute ohne Kontakt zu dir sehen dich nicht als online */
const NURK=new Set(),istDa=(id,p)=>PRES.has(id)&&(!NURK.has(id)||!!(p&&p.rel==='contact'));
const presLoad=()=>({t:Date.now(),...(window.onlineWer&&onlineWer()==='kontakte'?{k:1}:{})});
function presMerge(m,add){Object.keys(m||{}).forEach(k=>{const s=PRES.get(k)||new Set();(m[k].metas||[]).forEach(x=>{if(add){s.add(x.phx_ref);x.k?NURK.add(k):NURK.delete(k)}else s.delete(x.phx_ref)});if(s.size)PRES.set(k,s);else PRES.delete(k)})}
function presClose(){presWant=false;clearInterval(presHb);clearTimeout(presRT);if(PW){const w=PW;PW=null;w.onclose=null;try{w.close()}catch(e){}}if(PRES.size){PRES.clear();presRedraw()}}
async function presOpen(){
  if(PW||!S||!registered)return;presWant=true;
  let at;try{at=await token()}catch(e){presLater();return}
  if(!presWant||PW)return;
  const w=new WebSocket(SB.url.replace('https','wss')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SB.key)+'&vsn=1.0.0');PW=w;presAt=at;
  w.onopen=()=>{presRetry=0;presRef=0;   // neue Leitung: Zählung neu, die Anmeldung hat wieder ref 1
    presSend('phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:S.uid,enabled:true},postgres_changes:[],private:false},access_token:at});
    clearInterval(presHb);presHb=setInterval(()=>{presSend('heartbeat',{},'phoenix');   // Herzschlag; neues Anmelde-Token gleich nachreichen
      if(S&&S.at&&S.at!==presAt){presAt=S.at;presSend('access_token',{access_token:S.at})}},25000)};
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}
    if(window.tpDa&&tpDa(m))return;   // Kanäle der einzelnen Chats (chat-tippt.js)
    if(m.topic!==PTOP)return;
    if(m.event==='phx_reply'&&m.ref==='1'&&m.payload&&m.payload.status==='ok'){if(window.tpJoin)tpJoin();if(me.show!==false)presSend('presence',{type:'presence',event:'track',payload:presLoad()})}
    else if(m.event==='broadcast'&&m.payload&&m.payload.event==='kt'){if(window.ktDa&&m.payload.payload)window.ktDa(m.payload.payload.to)}   // Kontaktanfrage für mich: gleich nachsehen
    else if(m.event==='presence_state'){PRES.clear();presMerge(m.payload,true);presRedraw()}
    else if(m.event==='presence_diff'){presMerge(m.payload.joins,true);presMerge(m.payload.leaves,false);presRedraw()}
    else if(m.event==='phx_error'||m.event==='phx_close'){try{w.close()}catch(x){}}};
  w.onclose=()=>{if(PW!==w)return;PW=null;clearInterval(presHb);if(PRES.size){PRES.clear();presRedraw()}presLater()};
  w.onerror=()=>{}}
function presLater(){clearTimeout(presRT);if(!presWant)return;presRetry=Math.min(presRetry+1,6);presRT=setTimeout(()=>{if(presWant&&fg())presOpen()},1000*Math.pow(2,presRetry))}
/* „Online anzeigen“ umgeschaltet: sofort an- oder abmelden, ohne die Leitung neu aufzubauen */
window.presShow=on=>presSend('presence',on?{type:'presence',event:'track',payload:presLoad()}:{type:'presence',event:'untrack'});
/* Der anderen Person Bescheid geben, dass sich bei den Kontakten etwas getan hat (sie fragt dann selbst beim Server nach) */
window.ktSag=to=>{if(to)presSend('broadcast',{type:'broadcast',event:'kt',payload:{to}})};
function presTick(){if(S&&registered&&fg()){if(!PW)presOpen()}else if(PW||presWant)presClose();seenTick()}
/* „Zuletzt online“ (nur der Admin sieht es, server/supabase-chat-teil11): solange die App offen ist, höchstens 1× pro Minute melden,
   beim Wechsel in den Hintergrund noch einmal – unabhängig von „Online anzeigen“ (das gilt nur für andere Nutzer) */
let seenAt=0,seenFg=false;
function seenTick(){const on=!!(S&&registered&&fg());if(!on&&!seenFg)return;
  if(on?Date.now()-seenAt>6e4:seenFg){seenAt=Date.now();rpc('touch_seen',{dev:APP?'Android':/iPhone|iPad/.test(navigator.userAgent)?'iPhone':'Browser'}).catch(()=>{})}
  seenFg=on}
document.addEventListener('visibilitychange',presTick);
window.addEventListener('pagehide',presClose);
setInterval(presTick,3000);   // Android meldet Vordergrund über window.APPFG (kein Ereignis) – deshalb zusätzlich nachsehen
/* Mitteilungen in den Einstellungen ausgeschaltet: Gerät beim Server abmelden */
window.pushOff=()=>{const p=window.PUSH;window.PUSH=null;pushDone='';window.pushOk=false;if(APP)try{Android.pushOk(false)}catch(e){}if(p&&S)rpc('push_unsub',{ep:p.ep}).catch(()=>{})};
/* Chatliste nur neu zeichnen, wenn sich darin etwas geändert hat (vorher bei jedem Abgleich, alle 4 s – Ruckler beim Blättern) */
let listAlt='';
const listSig=()=>dayLabel(new Date().toISOString())+JSON.stringify(C.map(c=>{const m=c.msgs[c.msgs.length-1]||{};return [c.id,c.name,c.type,c.pic,c.unread,c.muted,c.pinned,c.archived,(c.mem||[]).length,m.id,m.text,m.del,m.r,m.edited]}))+JSON.stringify(Object.values(U).map(p=>p&&[p.fn,p.ln,p.img,p.st,p.msg,p.on,p.rel,p.focusing,p.blocked]));
/* Ältere Nachrichten nachladen, wenn man bis ganz nach oben geblättert hat (beim Start kommen nur die neuesten 600 aus allen Chats) */
const ALTE=new Set();
window.aeltereHolen=async c=>{if(!S||ALTE.has(c.id))return false;const R=RAW[c.id]||(RAW[c.id]=new Map());if(!R.size)return false;
  const rows=await api('messages?select='+MSEL+'&chat_id=eq.'+c.id+'&id=lt.'+Math.min(...R.keys())+'&order=id.desc&limit=100');
  if(rows.length<100)ALTE.add(c.id);if(!rows.length)return false;rows.forEach(r=>R.set(r.id,r));await loadReacts(rows.map(r=>r.id),true).catch(()=>{});
  c.msgs=buildList(c);return true};
const NOPROF=new Set();
async function poll(){
  if(!S||!registered||polling)return;polling=true;
  try{
    if(Date.now()-lastFull>300000){await loadAll();C.forEach(c=>applyChat(c))}
    else{
      const oc=cur&&shown==='pChat'?cur:null;
      // mit Überlappung abfragen: gleichzeitig gesendete Nachrichten können eine kleinere Nummer haben, aber später gespeichert sein (10.12.2026)
      const tasks=[chatsGet(),api('messages?select='+MSEL+'&id=gt.'+Math.max(0,lastId-30)+'&order=id.asc&limit=300')];
      if(oc)tasks.push(api('messages?select=id,edited_at&chat_id=eq.'+oc.id+'&order=id.desc&limit=80'));
      const [ch,nm,win]=await Promise.all(tasks);
      const ms=c=>c&&c.grp?c.mem.join()+'|'+c.admins.join():'',vorM=ms(cur);
      syncChats(ch);
      // Neues Mitglied (gescannt oder hinzugefügt): Profil gleich holen und die offene Gruppeninfo nachziehen – jede Kennung nur einmal versuchen
      const neuM=[...new Set(C.flatMap(c=>c.mem))].filter(u=>u>0&&(!U[u]||U[u].ghost)&&!NOPROF.has(u));neuM.forEach(u=>NOPROF.add(u));
      if(neuM.length||nm.some(r=>!U[ux(r.sender)]))(await profs()).forEach(putProfile);
      if(cur&&window.infoNeu&&(ms(cur)!==vorM||neuM.length))infoNeu(cur);   // erst zeichnen, wenn die Profile da sind
      const fresh=nm.filter(r=>!(RAW[r.chat_id]&&RAW[r.chat_id].has(r.id)));   // wegen der Überlappung: Reaktionen nur für wirklich neue (sonst doppelt gezählt)
      nm.forEach(r=>{(RAW[r.chat_id]=RAW[r.chat_id]||new Map()).set(r.id,r);lastId=Math.max(lastId,r.id)});
      if(fresh.length)await loadReacts(fresh.map(r=>r.id));
      if(oc&&win){const R=RAW[oc.id]||(RAW[oc.id]=new Map());const ids=new Set(win.map(w=>w.id));
        const minId=win.length?Math.min(...win.map(w=>w.id)):Infinity;
        for(const id of [...R.keys()])if(id>=minId&&!ids.has(id))R.delete(id);   // zurückgezogen
        const ed=win.filter(w=>{const r=R.get(w.id);return r&&(w.edited_at||null)!==(r.edited_at||null)}).map(w=>w.id);
        if(ed.length)(await api('messages?select='+MSEL+'&id=in.('+ed.join(',')+')')).forEach(r=>R.set(r.id,r));
        await loadReacts(win.map(w=>w.id),true)}
      C.forEach(c=>applyChat(c))}
    retryPending();seenNow();offen();lagern();
    if(shown==='pList'){const s=listSig();if(s!==listAlt){listAlt=s;renderListIfShown()}}else listAlt='';home();
  }catch(e){if(!e.auth&&!e.offline)console.warn(e)}
  finally{polling=false;schedule()}}
function markRead(c){if(!c||!S)return;const t=new Date().toISOString();c.myRead=t;c.unread=0;if(hand(c)){delete LOC.chats[c.id].un;saveLoc()}if(APP)try{Android.gelesen(String(c.id))}catch(e){}
  api('chat_members?chat_id=eq.'+c.id+'&user_id=eq.'+S.uid,{method:'PATCH',body:{last_read_at:t}}).catch(()=>{})}

/* ---------- Senden ---------- */
async function sendRow(c,m){
  if(!(PEND[c.id]||(PEND[c.id]=[])).includes(m))PEND[c.id].push(m);m.failed=false;
  const body={chat_id:c.id,sender:S.uid,kind:'text',body:m.text,reply_to:m.reply&&!isTmp(m.reply)?m.reply:null,forwarded:!!m.fwd};
  if(m.t==='card'){const x=CARDS[m.card];Object.assign(body,{kind:'card',body:String(x.q).replace(/\[\[|\]\]/g,'').slice(0,300),card:pack(x)})}
  else if(m.t==='evs'){const L=m.evs.slice(0,200);Object.assign(body,{kind:'event',body:(L.length===1?'1 Termin':L.length+' Termine'),data:{list:L,range:m.range||''}})}
  else if(m.t==='deck'){const ids=m.deck.ids.slice(0,400);Object.assign(body,{kind:'deck',body:m.deck.name.slice(0,120),data:{name:m.deck.name.slice(0,120),cards:ids.map(i=>pack(CARDS[i]))}})}
  try{const rows=await api('messages',{method:'POST',prefer:'return=representation',body});
    const row=rows[0];PEND[c.id]=PEND[c.id].filter(x=>x!==m);
    const old=m.id;m.id=row.id;m.at=row.created_at;m.time=hm(row.created_at);m.r=1;m.offline=false;
    (RAW[c.id]||(RAW[c.id]=new Map())).set(row.id,row);
    // Hat eine Abfrage die Zeile schon geholt (langsames Netz), stand die Nachricht doppelt da → die zweite Blase weg (10.12.2026)
    const dup=c.msgs.filter(x=>x!==m&&x.id===row.id);
    if(dup.length){c.msgs=c.msgs.filter(x=>!dup.includes(x));document.querySelectorAll('#cbody .m[data-id="'+row.id+'"]').forEach(e=>e.remove())}
    const el=document.querySelector('#cbody .m[data-id="'+old+'"]');if(el)el.dataset.id=row.id;
    if(cur===c)refresh(m);markRead(c);if(shown==='pList')renderList(false)}
  catch(e){m.failed=true;m.offline=!!e.offline;toast(e.offline?'Nicht gesendet – keine Verbindung. Wird nachgeholt.':'Nicht gesendet: '+e.message)}}
/* nur Verbindungsfehler automatisch nachholen – „blockiert“/„Wartung“ kam sonst alle paar Sekunden neu (10.12.2026) */
function retryPending(){for(const c of C)for(const m of (PEND[c.id]||[]))if(m.failed&&m.offline)sendRow(c,m)}
function sendTo(c,m){m.f=0;m.time=now();m.r=-1;m.at=new Date().toISOString();m.id=++tmpId;push(m,c);sendRow(c,m)}
sendMine=function(m){if(!['text','card','deck','evs'].includes(m.t)){toast('Kommt mit dem nächsten Update');return}
  if(m.t==='deck'&&m.deck.ids.length>400)toast('Die ersten 400 Karten werden geschickt');sendTo(cur,m)};
sendText=function(){const t=$('msg').value.trim();if(!t||!cur)return;clearMsg();syncComp();
  if(editing){const m=editing;editing=null;renderReply();if(isTmp(m.id)){toast('Kurz warten, bis die Nachricht gesendet ist');return}
    const prev=m.text;m.text=t;m.edited=true;refresh(m);
    api('messages?id=eq.'+m.id,{method:'PATCH',body:{body:t,edited_at:new Date().toISOString()}}).then(()=>toast('Bearbeitet'))
      .catch(e=>{m.text=prev;refresh(m);toast('Nicht gespeichert: '+e.message)});return}
  const r=reply?reply.id:undefined;reply=null;renderReply();sendMine({t:'text',text:t,reply:r})};
fwdSheet=function(m){const list=C.filter(c=>c!==cur&&!c.archived&&!(c.with!==undefined&&U[c.with]&&U[c.with].blocked));
  openSheet('<div class="stitle">Weiterleiten an …</div>'+(list.length?'<div class="group glass" style="margin-top:10px">'+list.map(c=>'<button class="row" data-c="'+c.id+'">'+cAv(c,36)+'<span class="tx"><b>'+esc(cName(c))+'</b></span><span class="chev">›</span></button>').join('')+'</div>':'<div class="stext">Du hast noch keinen anderen Chat.</div>'),()=>{
  document.querySelectorAll('#sb [data-c]').forEach(b=>b.onclick=()=>{const c=chatOf(b.dataset.c);closeSheet();sendTo(c,fwdCopy(m));toast('Weitergeleitet an '+cName(c))})})};

/* Lang-drücken-Menü: mit dem Server verbinden, was es schon gibt; den Rest ausblenden */
window.ctxItems=(items,m)=>{
  const drop=['Als Karteikarte','Für alle löschen (Admin)'];
  for(let i=items.length-1;i>=0;i--){const it=items[i];
    if(drop.includes(it[0])||isTmp(m.id)&&it[0]!=='Kopieren')items.splice(i,1);
    else if(it[0]==='Anheften'||it[0]==='Lösen')it[2]=()=>{const c=cur,nv=c.pin===m.id?null:m.id;
      // Gruppen: pin_msg (Teil 6) – Lehrer, Klassensprecher, Gruppen-Admins und Material; zu zweit wie bisher
      (c.grp?rpc('pin_msg',{c:c.id,m:nv}):rpc('pin_message',{cid:c.id,mid:nv})).then(()=>{c.pin=nv;renderHead();toast(nv?'Oben angeheftet':'Gelöst');if(c.grp)regroup()})
        .catch(e=>toast(/Anheften dürfen|Gruppen-Admins/.test(e.message)?'Anheften dürfen Lehrer, Klassensprecher, Admins und Material':'Ging nicht: '+e.message))}}};

/* Reaktionen (eine pro Person, wie bei WhatsApp) */
setReact=function(m,e,only){if(isTmp(m.id))return;m.react=m.react||{};const had=(m.react[e]||[]).includes(0);
  Object.keys(m.react).forEach(k=>{m.react[k]=m.react[k].filter(u=>u!==0);if(!m.react[k].length)delete m.react[k]});
  const add=!had||only;if(add)(m.react[e]=m.react[e]||[]).push(0);RX[m.id]=m.react;refresh(m);
  (add?api('reactions',{method:'POST',prefer:'resolution=merge-duplicates',body:{message_id:m.id,user_id:S.uid,emoji:e}})
      :api('reactions?message_id=eq.'+m.id+'&user_id=eq.'+S.uid,{method:'DELETE'})).catch(()=>toast('Reaktion nicht gespeichert'))};
reactWho=function(m,e){const L=Object.entries(m.react||{}).flatMap(([k,us])=>us.map(u=>[k,u]));
  openSheet('<div class="stitle">Reaktionen</div><div class="group glass" style="margin-top:10px">'+L.map(([k,u])=>'<button class="row" data-u="'+u+'" data-k="'+esc(k)+'">'+av(u,36)+'<span class="tx"><b>'+(u===0?'Du':esc(name(u)))+'</b>'+(u===0?'<span>Tippen zum Entfernen</span>':'')+'</span><span style="font-size:24px">'+esc(k)+'</span></button>').join('')+'</div>',()=>{
  document.querySelectorAll('#sb [data-u="0"]').forEach(b=>b.onclick=()=>{closeSheet();setReact(m,b.dataset.k)})})};

/* Löschen: für alle (zurückziehen) oder nur auf diesem Handy ausblenden */
loesche=function(m,alle){const c=cur;
  if(alle)return api('messages?id=eq.'+m.id,{method:'PATCH',body:{deleted:true}}).then(()=>{m.del=true;delete m.react;if(cur===c)refresh(m);
    if(c.pin===m.id)rpc('pin_message',{cid:c.id,mid:null}).then(()=>{c.pin=null;if(cur===c)renderHead()}).catch(()=>{})}).catch(e=>toast('Ging nicht: '+e.message));
  if(!isTmp(m.id)){LOC.hidden.push(m.id);LOC.hidden=LOC.hidden.slice(-2000);saveLoc()}
  const el=$('cbody').querySelector('.m[data-id="'+m.id+'"]');const gone=()=>{c.msgs=c.msgs.filter(x=>x!==m);if(cur===c)renderChat(false)};
  if(el)el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.9)'}],{duration:260,easing:'ease-in'}).onfinish=gone;else gone()};

/* Melden: geht an den Admin; mitgeschickt wird nur die gemeldete Nachricht */
reportSheet=function(u,grp,m){const R=['Spam oder Betrug','Beleidigung oder Mobbing','Unangemessene Inhalte','Etwas anderes'],K=['spam','insult','content','other'];let pick=-1;
  const who=u!==null&&u!==undefined?U[u]:null;
  openSheet('<div class="stitle">'+(who?esc(who.fn)+' melden':'Gruppe melden')+'</div><div class="stext">Die Meldung geht an den Admin. '+(who?esc(who.fn)+' erfährt nicht, wer gemeldet hat.':'')+(m?' Mitgeschickt wird nur diese Nachricht, nicht der ganze Chat.':'')+'</div>'+
   '<div class="group glass">'+R.map((r,i)=>'<button class="row" data-r="'+i+'"><span class="tx"><b style="font-weight:500">'+r+'</b></span>'+I.ok+'</button>').join('')+'</div>'+
   '<div class="btns"><button class="btn ghost" id="rN">Abbrechen</button><button class="btn red" id="rY" disabled style="opacity:.4">Melden</button></div>',()=>{
  document.querySelectorAll('#sb [data-r]').forEach(b=>b.onclick=()=>{pick=+b.dataset.r;document.querySelectorAll('#sb [data-r]').forEach(x=>x.classList.toggle('sel',x===b));$('rY').disabled=false;$('rY').style.opacity=''});
  $('rN').onclick=closeSheet;
  $('rY').onclick=()=>{closeSheet();api('reports',{method:'POST',body:{reporter:S.uid,about_user:who?uu(u):null,chat_id:cur?cur.id:null,message_id:m&&!isTmp(m.id)?m.id:null,reason:K[pick]}})
    .then(()=>toast('Danke – die Meldung ist beim Admin')).catch(e=>toast('Meldung nicht gesendet: '+e.message))}})};

/* Blockieren und Stummschalten */
function setBlock(u,on){const id=uu(u),p=U[u];
  (on?api('blocks',{method:'POST',prefer:'resolution=ignore-duplicates',body:{blocker:S.uid,blocked:id}}):api('blocks?blocker=eq.'+S.uid+'&blocked=eq.'+id,{method:'DELETE'}))
    .then(()=>{on?BLK.add(id):BLK.delete(id);p.blocked=on||undefined;if(cur)renderChat(false);toast(on?p.fn+' blockiert':p.fn+' ist nicht mehr blockiert')})
    .catch(e=>toast('Ging nicht: '+e.message))}
$('unblock').onclick=()=>{if(cur&&cur.with!==undefined)setBlock(cur.with,false)};
function setMute(c,on){if(!c)return;c.muted=on;api('chat_members?chat_id=eq.'+c.id+'&user_id=eq.'+S.uid,{method:'PATCH',body:{muted:on}})
  .then(()=>toast(on?'Stummgeschaltet':'Ton wieder an')).catch(e=>{c.muted=!on;toast('Ging nicht: '+e.message)});renderListIfShown()}
profileSheet=function(u){const p=U[u];if(!p)return;const c=C.find(x=>!x.grp&&x.with===u);
  openSheet('<div class="prof">'+av(u,80)+'<b>'+esc(name(u))+'</b><span>'+esc(p.msg||'')+'</span></div>'+
   '<div class="group glass" style="margin-top:12px">'+(p.blocked?'':row('pMsg',I.user,'','Nachricht schreiben',''))+(c?row('pMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten',''):'')+
   row('pBlock',I.block,'r',p.blocked?'Nicht mehr blockieren':'Blockieren','Ihr könnt euch dann nicht mehr schreiben','<span class="chev">›</span>','danger')+row('pRep',I.flag,'b','Melden','Geht an den Admin der App')+'</div>',()=>{
  if($('pMsg'))$('pMsg').onclick=()=>startDm(u);
  if($('pMute'))$('pMute').onclick=()=>{closeSheet();setMute(c,!c.muted)};
  $('pBlock').onclick=()=>{if(p.blocked){closeSheet();setBlock(u,false);return}
    confirm2(p.fn+' blockieren?','Ihr könnt euch nicht mehr schreiben. '+p.fn+' bekommt keine Nachricht darüber.','Blockieren',()=>setBlock(u,true))};
  $('pRep').onclick=()=>reportSheet(u,null)})};
rowMenu=function(c){openSheet('<div class="prof">'+cAv(c,60)+'<b>'+esc(cName(c))+'</b></div><div class="group glass" style="margin-top:12px">'+
  row('rPin',I.pin,'',c.pinned?'Nicht mehr anheften':'Oben anheften','')+row('rRead',I.ok.replace('class="ok"',''),'u',c.unread?'Als gelesen markieren':'Als ungelesen markieren','')+
  row('rMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten','')+row('rArch',I.arch,'b',c.archived?'Aus dem Archiv holen':'Archivieren','Bleibt erhalten, nur aus dem Blick')+'</div>'+
  '<div class="group glass" style="margin-top:12px">'+row('rDel',I.trash,'r',c.grp?'Gruppe verlassen und löschen':'Chat löschen',c.grp?'Verschwindet aus deiner Liste':'Nur auf diesem Gerät · bei neuer Nachricht ist er leer wieder da','','danger')+'</div>',()=>{
  const keep=()=>{LOC.chats[c.id]=Object.assign(LOC.chats[c.id]||{},{pinned:c.pinned,archived:c.archived});saveLoc()};
  $('rDel').onclick=()=>delChat(c);
  $('rPin').onclick=()=>{c.pinned=!c.pinned;keep();closeSheet();renderList(false);toast(c.pinned?'Oben angeheftet':'Nicht mehr angeheftet')};
  $('rRead').onclick=()=>{closeSheet();if(c.unread)markRead(c);else alsUngelesen(c);renderList(false);home()};
  $('rMute').onclick=()=>{closeSheet();setMute(c,!c.muted)};
  $('rArch').onclick=()=>{c.archived=!c.archived;keep();closeSheet();renderList(true);toast(c.archived?'Archiviert':'Zurück in der Liste')}})};
/* Wischen in der Chatliste (chat-liste.js): dasselbe wie im Menü, ohne Menü */
window.quickPin=(c,draw)=>{c.pinned=!c.pinned;LOC.chats[c.id]=Object.assign(LOC.chats[c.id]||{},{pinned:c.pinned,archived:c.archived});saveLoc();(draw||renderList)(false)};
window.quickRead=(c,draw)=>{if(c.unread)markRead(c);else alsUngelesen(c);(draw||renderList)(false);home()};

/* ---------- Chat löschen (Wunsch 10.12.2026) ----------
   Direkt-Chat: nur bei mir – alle Nachrichten bis jetzt werden ausgeblendet (LOC.chats[id].clr = höchste Nummer),
   der Chat verschwindet aus der Liste und kommt mit der nächsten neuen Nachricht wieder (wie „Für mich löschen“).
   Gruppe: verlassen (Server) – danach ist sie ohnehin weg. Kein Server-Umbau nötig. */
const goneChat=c=>!!(LOC.chats[c.id]||{}).clr&&!c.msgs.some(m=>m.id)&&!(PEND[c.id]||[]).length;
function delChat(c){
  if(c.grp){confirm2('„'+cName(c)+'“ verlassen und löschen?','Die Gruppe verschwindet aus deiner Liste, du bekommst keine Nachrichten mehr daraus. Gespeicherte Karten und Termine bleiben bei dir.','Verlassen',
    ()=>rpc('leave_group',{c:c.id}).then(async()=>{if(cur===c){cur=null;go('pList')}toast('Gruppe gelöscht');try{await regroup()}catch(e){}}).catch(gfail));return}
  confirm2('Chat mit '+cName(c)+' löschen?','Alle Nachrichten verschwinden auf diesem Gerät. '+cName(c)+' behält den Verlauf. Schreibt ihr euch wieder, ist der Chat zurück.','Löschen',()=>{
    const ids=[...(RAW[c.id]||new Map()).keys()].filter(i=>!isTmp(i));
    LOC.chats[c.id]=Object.assign(LOC.chats[c.id]||{},{clr:Math.max(lastId,...ids,0),pinned:false,archived:false});c.pinned=c.archived=false;saveLoc();
    if(c.unread)try{markRead(c)}catch(e){}
    c.msgs=buildList(c);c.unread=0;if(cur===c){cur=null;go('pList')}renderList(false);home();toast('Chat gelöscht')})}
/* Gelöschte Chats (ohne neue Nachricht) in keiner Liste zeigen. chat-liste.js setzt renderList erst nach dieser Datei → danach einhängen */
(function(){const wrap=f=>{if(f.__g)return f;const w=function(){const all=C;C=all.filter(c=>!goneChat(c));try{return f.apply(this,arguments)}finally{C=all}};w.__g=1;return w};
  const inst=()=>{renderList=wrap(renderList);fwdSheet=wrap(fwdSheet);shareSheet=wrap(shareSheet)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inst);else setTimeout(inst)})();

/* Neuer Chat: nur Leute, die freigeschaltet sind (der Server zeigt keine anderen) */
startDm=async function(u){closeSheet();let c=C.find(x=>!x.grp&&x.with===u);
  try{if(!c){const id=await rpc('start_dm',{other:uu(u)});syncChats(await chatsGet());c=chatOf(id);if(c)c.msgs=buildList(c)}
    if(!c)return;c.archived=false;LOC.chats[c.id]=Object.assign(LOC.chats[c.id]||{},{pinned:c.pinned,archived:false});saveLoc();renderList(false);openChat(c.id)}
  catch(e){toast('Chat ließ sich nicht öffnen: '+e.message)}};
pickPerson=function(){const P=people().sort((a,b)=>name(a).localeCompare(name(b),'de'));
  openSheet('<div class="stitle">Neuer Chat</div>'+(P.length?'<div class="group glass" style="margin-top:10px">'+P.map(u=>'<button class="row" data-u="'+u+'">'+av(u,36)+'<span class="tx"><b>'+esc(name(u))+'</b>'+(U[u].msg?'<span>'+esc(U[u].msg)+'</span>':'')+'</span><span class="chev">›</span></button>').join('')+'</div>':'<div class="stext">Noch ist niemand außer dir freigeschaltet.</div>'),()=>{
  document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>startDm(+b.dataset.u))})};
newSheet=function(){openSheet('<div class="stitle">Neu</div><div class="group glass" style="margin-top:10px">'+row('nD',I.user,'','Neuer Chat','Mit einer Person schreiben')+row('nG',I.grp,'u','Neue Gruppe','Klasse, Lerngruppe, Ausbildung oder Kurs')+row('nJ',I.link,'b','Gruppe beitreten','Mit dem Code aus der Einladung')+'</div>',()=>{
  $('nD').onclick=pickPerson;$('nG').onclick=newGroup;$('nJ').onclick=()=>joinSheet()})};

/* ---------- Lerngruppen (Teil 5, 09.12.2026) – Regeln prüft der Server (server/supabase-chat-teil5-gruppen.sql) ---------- */
const gfail=e=>toast(/Gruppen-Admins/.test(e&&e.message)?'Das dürfen nur Gruppen-Admins':/ungültig/.test(e&&e.message)?'Diesen Code gibt es nicht (mehr)':'Ging nicht: '+(e&&e.message||'bitte nochmal'));
const amGAdmin=c=>!!c&&(c.admins.includes(0)||!!(U[0]&&U[0].admin));
const fmtG=k=>String(k||'').toUpperCase().replace(/(.{5})(?=.)/,'$1-');
const rawG=k=>String(k||'').toLowerCase().replace(/[^a-z0-9]/g,'');
/* Nach jeder Gruppen-Änderung: alles neu holen, offene Ansicht nachziehen, optional einen Chat öffnen */
async function regroup(openId){await loadAll();C.forEach(c=>applyChat(c,true));
  if(openId){const c=chatOf(openId);if(c){c.archived=false;renderList(false);openChat(c.id)}return}
  if(cur&&shown==='pChat'){if(!C.includes(cur)){cur=null;renderList(false);go('pList')}else renderChat(false)}else renderListIfShown()}
/* Lehrgang (Lehrerzimmer, Lehrgangs-Ansicht): dort gerade angelegter Chat – erst alles neu holen (neue Leute, neue Gruppe), dann öffnen */
window.openChatNew=function(id){let n=0;(function t(){if(registered){if(chatOf(id))openChatId(id);else regroup(id).catch(()=>openChatId(id))}else if(++n<30)setTimeout(t,500)})()};
function chips(sel){return '<div class="chips" id="gTy">'+Object.entries(TYPES).map(([k,v])=>'<button data-t="'+k+'" class="'+(k===sel?'on':'')+'">'+v+'</button>').join('')+'</div>'}
function wireChips(set){document.querySelectorAll('#gTy button').forEach(b=>b.onclick=()=>{set(b.dataset.t);document.querySelectorAll('#gTy button').forEach(x=>x.classList.toggle('on',x===b))})}
newGroup=function(){const sel=new Set();let type='lern';const P=people().sort((a,b)=>name(a).localeCompare(name(b),'de'));
  openSheet('<div class="stitle">Neue Gruppe</div><div class="lbl">Art</div>'+chips(type)+
   '<div class="lbl">Name</div><input class="inp" id="gName" maxlength="60" placeholder="z. B. Lerngruppe Modul 4" autocomplete="off">'+
   '<div class="lbl">Beschreibung (freiwillig)</div><input class="inp" id="gDesc" maxlength="300" placeholder="Worum geht es?" autocomplete="off">'+
   '<div class="section" style="margin-top:16px">Wer soll gleich mit rein?</div>'+(P.length?'<div class="group glass">'+P.map(u=>'<button class="row" data-u="'+u+'">'+av(u,36)+'<span class="tx"><b>'+esc(name(u))+'</b></span>'+I.ok+'</button>').join('')+'</div>':'<div class="stext">Noch keine Kontakte. Nach dem Erstellen bekommst du einen Code, mit dem andere beitreten.</div>')+
   '<button class="btn pri" id="gGo" disabled style="margin-top:16px">Erstellen</button>',()=>{
    const chk=()=>$('gGo').disabled=!$('gName').value.trim();$('gName').oninput=chk;wireChips(t=>type=t);
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>{const u=+b.dataset.u;sel.has(u)?sel.delete(u):sel.add(u);b.classList.toggle('sel',sel.has(u))});
    $('gGo').onclick=async()=>{const g=$('gGo');busy(g,true,'Erstelle …');
      try{const id=await rpc('create_group2',{gname:$('gName').value.trim(),gkind:type,gdesc:$('gDesc').value.trim(),members:[...sel].map(uu)});
        closeSheet();await regroup(id);toast('Gruppe erstellt');setTimeout(()=>{if(cur&&String(cur.id)===String(id))inviteSheet()},500)}catch(e){busy(g,false);gfail(e)}}})};
/* Beitreten: Code eintippen → Gruppe wird angezeigt → bestätigen */
function joinSheet(pre){openSheet('<div class="stitle">Gruppe beitreten</div><div class="stext">Tipp den Code aus der Einladung ein. Du siehst erst, welche Gruppe es ist, dann trittst du bei.</div>'+
  '<input class="inp" id="jl" placeholder="z. B. 3F9A2-C71B0" autocomplete="off" autocapitalize="characters" style="margin-top:4px;text-transform:uppercase;letter-spacing:.08em"><div id="jHit"></div>',()=>{
  let n=0;const look=async()=>{const k=rawG($('jl').value),my=++n,H=$('jHit');if(k.length<10){H.innerHTML='';return}
    try{const r=((await rpc('group_by_code',{code:k}))||[])[0];if(my!==n)return;
      if(!r){H.innerHTML='<div class="hint" style="margin-top:10px">Diesen Code gibt es nicht (mehr). Frag nach einem neuen.</div>';return}
      H.innerHTML='<div class="group glass" style="margin-top:12px"><div class="row"><span class="ic u">'+I.grp+'</span><span class="tx"><b>'+esc(r.name||'Gruppe')+'</b><span>'+(TYPES[r.kind]||'Gruppe')+' · '+r.members+(r.members===1?' Mitglied':' Mitglieder')+'</span></span></div></div><button class="btn pri" id="jGo" style="margin-top:14px">Beitreten</button>';
      $('jGo').onclick=async()=>{busy($('jGo'),true,'Trete bei …');try{const id=await rpc('join_group2',{code:k});closeSheet();await regroup(id);toast('Willkommen in „'+(r.name||'der Gruppe')+'“')}catch(e){busy($('jGo'),false);gfail(e)}}}
    catch(e){if(my===n)H.innerHTML=''}};
  $('jl').oninput=look;if(pre){$('jl').value=fmtG(pre);look()}else setTimeout(()=>$('jl').focus(),300)})}
window.joinSheet=joinSheet;
/* Einladen: Code zeigen und teilen; Gruppen-Admins können ihn erneuern (alter Code geht dann nicht mehr) */
async function inviteSheet(){const c=cur;if(!c)return;let k='';try{k=await rpc('group_code',{c:c.id})}catch(e){gfail(e);return}
  const draw=()=>openSheet('<div class="stitle">Leute einladen</div><div class="stext">Wer diesen Code hat, kann „'+esc(c.name)+'“ beitreten: Chats → + → Gruppe beitreten.</div>'+
    '<div class="gcode glass"><b>'+fmtG(k)+'</b></div><button class="btn pri" id="vSh" style="margin-top:12px">Einladung teilen</button>'+
    '<div class="group glass" style="margin-top:12px">'+row('vAdd',I.grp,'u','Kontakte direkt hinzufügen','Ohne Code, sofort in der Gruppe')+(amGAdmin(c)?row('vNew',I.link,'b','Neuen Code erzeugen','Der alte Code geht dann nicht mehr'):'')+'</div>',()=>{
    $('vSh').onclick=()=>{const t='Komm in meine Gruppe „'+c.name+'“ in Fahrt frei.\nCode: '+fmtG(k)+'\n(Chats → + → Gruppe beitreten)';
      if(APP&&Android.share)Android.share(t);else{try{navigator.clipboard.writeText(t)}catch(e){}toast('Einladung kopiert')}};
    $('vAdd').onclick=addMembers;
    if($('vNew'))$('vNew').onclick=()=>confirm2('Neuen Code erzeugen?','Wer nur den alten Code hat, kann dann nicht mehr beitreten. Mitglieder bleiben drin.','Neuer Code',()=>rpc('renew_group_code',{c:c.id}).then(x=>{k=x;draw();toast('Neuer Code')}).catch(gfail))});
  draw()}
addMembers=function(){const c=cur;if(!c)return;const sel=new Set();const cand=people().filter(u=>!c.mem.includes(u)).sort((a,b)=>name(a).localeCompare(name(b),'de'));
  openSheet('<div class="stitle">Kontakte hinzufügen</div>'+(cand.length?'<div class="group glass" style="margin-top:10px">'+cand.map(u=>'<button class="row" data-u="'+u+'">'+av(u,36)+'<span class="tx"><b>'+esc(name(u))+'</b></span>'+I.ok+'</button>').join('')+'</div><button class="btn pri" id="aGo" style="margin-top:16px" disabled>Hinzufügen</button>':'<div class="stext">Alle deine Kontakte sind schon drin. Andere laden ihn mit dem Code ein.</div>'),()=>{
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>{const u=+b.dataset.u;sel.has(u)?sel.delete(u):sel.add(u);b.classList.toggle('sel',sel.has(u));$('aGo').disabled=!sel.size});
    const g=$('aGo');if(g)g.onclick=async()=>{busy(g,true,'Füge hinzu …');try{await rpc('add_members2',{c:c.id,members:[...sel].map(uu)});closeSheet();await regroup();toast(sel.size===1?'Hinzugefügt':sel.size+' hinzugefügt')}catch(e){busy(g,false);gfail(e)}}})};
leaveGroup=function(){const c=cur;confirm2('Gruppe verlassen?','Du bekommst keine Nachrichten mehr aus „'+c.name+'“. Gespeicherte Karten und Termine bleiben bei dir.','Verlassen',
  ()=>rpc('leave_group',{c:c.id}).then(async()=>{cur=null;go('pList');await regroup();toast('Gruppe verlassen')}).catch(gfail))};
function editGroup(){const c=cur;let type=c.type;
  openSheet('<div class="stitle">Gruppeninfo ändern</div><div class="lbl">Art</div>'+chips(type)+'<div class="lbl">Name</div><input class="inp" id="eName" maxlength="60" autocomplete="off">'+
   '<div class="lbl">Beschreibung</div><input class="inp" id="eDesc" maxlength="300" placeholder="Worum geht es?" autocomplete="off"><button class="btn pri" id="eGo" style="margin-top:16px">Speichern</button>',()=>{
    $('eName').value=c.name;$('eDesc').value=c.desc||'';wireChips(t=>type=t);$('eName').oninput=()=>$('eGo').disabled=!$('eName').value.trim();
    $('eGo').onclick=()=>{busy($('eGo'),true,'Speichere …');rpc('group_set',{c:c.id,gname:$('eName').value.trim(),gkind:type,gdesc:$('eDesc').value.trim()}).then(async()=>{closeSheet();await regroup();toast('Gespeichert')}).catch(e=>{busy($('eGo'),false);gfail(e)})}})}
memberSheet=function(u){const c=cur,p=U[u];if(!c||!p)return;const adm=amGAdmin(c),isA=c.admins.includes(u);
  openSheet('<div class="prof">'+av(u,72)+'<b>'+esc(name(u))+'</b><span>'+(isA?'Gruppen-Admin':'Mitglied')+(p.msg?' · '+esc(p.msg):'')+'</span></div><div class="group glass" style="margin-top:12px">'+
   (p.blocked?'':row('mMsg',I.user,'','Nachricht schreiben',''))+
   (adm?row('mAdm',I.star,'b',isA?'Admin-Rechte entziehen':'Zum Gruppen-Admin machen',isA?'':'Darf dann Leute entfernen und die Gruppe ändern'):'')+
   (adm?row('mRm',I.out,'r','Aus der Gruppe entfernen','','<span class="chev">›</span>','danger'):'')+'</div>',()=>{
   if($('mMsg'))$('mMsg').onclick=()=>startDm(u);
   if($('mAdm'))$('mAdm').onclick=()=>{closeSheet();rpc('group_role',{c:c.id,u:uu(u),adm:!isA}).then(async()=>{await regroup();toast(isA?'Rechte entzogen':p.fn+' ist jetzt Gruppen-Admin')}).catch(gfail)};
   if($('mRm'))$('mRm').onclick=()=>confirm2(p.fn+' entfernen?',p.fn+' bekommt keine Nachrichten mehr aus dieser Gruppe.','Entfernen',()=>rpc('group_kick',{c:c.id,u:uu(u)}).then(async()=>{await regroup();toast(p.fn+' entfernt')}).catch(gfail))})};
const _renderInfo=renderInfo;renderInfo=function(B){_renderInfo(B);const c=cur;
  const iv=$('iInv');if(iv){const t=iv.querySelector('.tx b'),s=iv.querySelector('.tx span');if(t)t.textContent='Leute einladen';if(s)s.textContent='Code teilen oder Kontakte hinzufügen';iv.onclick=inviteSheet}
  const im=$('iMute');if(im)im.onclick=()=>{setMute(c,!c.muted);renderChat(false)};
  const ad=$('iAdd');if(ad)ad.onclick=inviteSheet;
  if(amGAdmin(c)&&!$('iEdit')&&iv)iv.insertAdjacentHTML('afterend',row('iEdit',I.edit,'b','Gruppeninfo ändern','Name, Art, Beschreibung'));
  if($('iEdit'))$('iEdit').onclick=editGroup;
  // „Gelernt diese Woche“ kommt erst mit den Lernzeiten vom Server – bis dahin nicht mit Beispielzahlen füllen
  const l=B.querySelector('.lern');if(l)l.remove()};
const _chatMenu=chatMenu;chatMenu=function(){const c=cur;if(!c||!c.grp)return _chatMenu();
  openSheet('<div class="prof">'+gav(c,72)+'<b>'+esc(c.name)+'</b><span>'+TYPES[c.type]+' · '+c.mem.length+(c.mem.length===1?' Mitglied':' Mitglieder')+'</span></div>'+
   '<div class="group glass" style="margin-top:14px">'+row('mInv',I.link,'','Leute einladen','Code teilen oder Kontakte hinzufügen')+(amGAdmin(c)?row('mEd',I.edit,'b','Gruppeninfo ändern',''):'')+
   row('mMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten','')+row('mSet',I.edit,'b','Chat-Einstellungen','Hintergrund, Schriftgröße')+'</div>'+
   '<div class="group glass" style="margin-top:12px">'+row('mRep',I.flag,'b','Gruppe melden','')+row('mOut',I.out,'r','Gruppe verlassen','','<span class="chev">›</span>','danger')+'</div>',()=>{
   $('mInv').onclick=inviteSheet;if($('mEd'))$('mEd').onclick=editGroup;$('mSet').onclick=chatSettings;
   $('mMute').onclick=()=>{closeSheet();setMute(c,!c.muted)};$('mRep').onclick=()=>reportSheet(null,c.name);$('mOut').onclick=leaveGroup})};

/* Status, Privatsphäre, Abmelden */
let saveT=null,nameT=null;
function saveStatus(){clearTimeout(saveT);if(window.presShow)presShow(me.show!==false);saveT=setTimeout(()=>api('profiles?id=eq.'+S.uid,{method:'PATCH',body:{status:me.st,status_msg:(me.msg||'').slice(0,60),
  show_online:me.show!==false,read_receipts:me.receipts!==false,show_learn:me.learn!==false}}).catch(()=>toast('Status nicht gespeichert')),600)}
const _statusSheet=statusSheet;
statusSheet=function(){_statusSheet();
  // Profilbild: wählen (Galerie/Kamera), quadratisch zuschneiden, hochladen; „Entfernen“, wenn eins da ist
  const pr=document.querySelector('#sb .prof');if(pr){const f=$('meImg'),s=[...pr.children].find(x=>x.tagName==='SPAN'&&x.textContent.includes('Profilbild'));
    if(f)f.onchange=async e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(s)s.textContent='Wird hochgeladen …';
      if(await setAvatar(file)){statusSheet();renderList(false)}else if(s)s.textContent='Profilbild ändern'};
    if(s){s.style.cursor='pointer';s.onclick=()=>f&&f.click();
      if(myRow&&myRow.avatar_path){const d=document.createElement('button');d.className='link';d.textContent='Profilbild entfernen';d.style.cssText='font-size:13px;color:var(--muted);margin-top:2px';
        d.onclick=async()=>{await dropAvatar();statusSheet();renderList(false)};s.after(d)}}}
  const exs=$('exSeg');if(exs){const lb=exs.previousElementSibling;exs.remove();if(lb&&lb.classList.contains('lbl'))lb.remove()}
  document.querySelectorAll('#sb [data-st],#sb .tog').forEach(b=>b.addEventListener('click',saveStatus));
  $('smsg').addEventListener('input',saveStatus);
  const sn=()=>{clearTimeout(nameT);const f=$('meFn').value.trim();if(!f)return;nameT=setTimeout(()=>api('profiles?id=eq.'+S.uid,{method:'PATCH',body:{first_name:f.slice(0,40),last_name:$('meLn').value.trim().slice(0,40)}})
    .then(()=>{if(APP)try{Android.setName(f)}catch(e){}}).catch(()=>toast('Name nicht gespeichert')),700)};
  $('meFn').addEventListener('input',sn);$('meLn').addEventListener('input',sn);
};
/* Konto selbst löschen (12.12.2026, Server Teil 12): zuerst die eigenen Dateien beim Speicher-Dienst, dann Konto und Nachrichten */
function deleteAccount(){
  confirm2('Konto wirklich löschen?','Dein Konto, Profilbild, deine Nachrichten, Fotos und Sprachnachrichten werden vom Server gelöscht. Karten und Lernstand auf dem Handy bleiben. Das geht nicht rückgängig.','Konto löschen',async()=>{
    toast('Konto wird gelöscht …');
    try{const files=(await rpc('my_files'))||[],by={};files.forEach(f=>(by[f.bucket]=by[f.bucket]||[]).push(f.name));
      for(const b in by)for(let i=0;i<by[b].length;i+=100)
        await fetch(SB.url+'/storage/v1/object/'+b,{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({prefixes:by[b].slice(i,i+100)})}).catch(()=>{});
      await rpc('delete_my_account')}
    catch(e){return toast('Ging nicht: '+e.message)}
    closeSheet();signedOut();toast('Dein Konto ist gelöscht')})}
// Einstellungen → Konto → „Konto löschen“ (in der Vorschau nur ein Hinweis) führt hier wirklich aus
const _setAct=setAct;setAct=function(a,page){if(a==='delacc')return isAdm()?toast('Das Admin-Konto kann sich nicht selbst löschen'):deleteAccount();return _setAct(a,page)};
async function signOut(){
  // Abmelden: dieses Gerät bekommt keine Mitteilungen mehr für das Konto
  // zuerst nichts mehr anmelden lassen (ein Abgleich während des Abmeldens trug das Gerät sonst wieder ein), dann abmelden
  registered=false;clearTimeout(pollT);const pp=window.PUSH;window.PUSH=null;pushDone='';window.pushOk=false;if(APP)try{Android.pushOk(false)}catch(e){}
  if(pp&&S)try{await rpc('push_unsub',{ep:pp.ep})}catch(e){}
  window.PUSH=pp;   // Gerät bleibt bekannt: nach neuer Anmeldung wieder eintragen
  try{await authCall('logout',{},S&&S.at)}catch(e){}signedOut()}
function signedOut(msg){
  // auch bei Zwangsabmeldung (abgelaufen, gesperrt): Gerät beim Server austragen, solange das Token noch gilt – sonst kämen weiter Vorschauen des alten Kontos
  {const pp=window.PUSH;if(pp&&S&&S.at&&S.exp>Date.now())fetch(SB.url+'/rest/v1/rpc/push_unsub',{method:'POST',keepalive:true,headers:{apikey:SB.key,Authorization:'Bearer '+S.at,'Content-Type':'application/json'},body:JSON.stringify({ep:pp.ep})}).catch(()=>{});
   pushDone='';window.pushOk=false;if(APP)try{Android.pushOk(false)}catch(e){}}
  presClose();S=null;LS.del('sess');LS.del('lager');lagerSig='';ROH.p.clear();ROH.c.clear();lastFull=0;if(APP)try{Android.signedIn(false)}catch(e){}registered=false;clearTimeout(pollT);C=[];cur=null;RAW={};RX={};PEND={};lastId=0;
  U={0:U[0]};me=U[0];UIDR=[null];UID={};
  regTo(0);go('pReg');if(msg)setTimeout(()=>toast(msg),400);home()}

/* Einstellungen und zuletzt benutzte Emojis bleiben auf dem Handy */
const _closeSheet=closeSheet;closeSheet=function(){_closeSheet();LS.set('prefs',prefs)};
const _pickEmo=pickEmo;pickEmo=function(e,b){_pickEmo(e,b);LS.set('recent',recent)};

/* Kopfzeile im Chat zu zweit: Statusnachricht statt „Verfügbar“ (Online-Anzeige kommt mit Teil 4) */
const _renderHead=renderHead;renderHead=function(t){_renderHead(t);
  if(cur&&!cur.grp&&!tipp(cur).length){const s=$('cWho').querySelector('.tx>span');const p=U[cur.with];if(s){s.className='';s.textContent=p?(p.blocked?'blockiert':p.msg||''):''}}};
const _openChat=openChat;openChat=function(id){const z=chatOf(id);if(z&&hand(z))z.unread=countUnread(z);_openChat(id);if(cur){markRead(cur);home();schedule()}};
const _home=home;home=function(){_home();if(APP)try{Android.unread(registered?unreadAll()+Object.values(U).filter(p=>p&&p.rel==='in'&&!p.blocked).length:0)}catch(e){}};

/* ---------- Registrieren und Anmelden: E-Mail → Code → Name → (Freischaltung) ---------- */
let regMail='',vBusy=false;
function regErr(step,msg){const st=document.querySelector('.step[data-s="'+step+'"]');if(!st)return;let e=st.querySelector('.err');
  if(!e){e=document.createElement('div');e.className='err';const sp=st.querySelector('.sp');st.insertBefore(e,sp)}e.textContent=msg||''}
function busy(b,on,txt){if(!b)return;if(on){b.dataset.t=b.textContent;b.textContent=txt||'Einen Moment …';b.disabled=true}else if(b.dataset.t){b.textContent=b.dataset.t;b.disabled=false}}
function friendly(e){const m=String(e.message||'');
  if(e.offline)return 'Keine Internetverbindung.';
  if(e.status===429||/rate limit|too many/i.test(m))return 'Zu viele Versuche. Bitte warte ein paar Minuten.';
  if(/not authorized|not allowed|address/i.test(m))return 'An diese Adresse kann der Server noch keine Mail schicken. Der Mail-Versand wird gerade eingerichtet.';
  if(/signups? not allowed|disabled/i.test(m))return 'Neue Konten sind gerade nicht möglich.';
  return 'Das hat nicht geklappt: '+m}
async function verify(){const t=$('code').value;if(t.length<OTP_LEN||vBusy)return;vBusy=true;busy($('r2'),true,'Prüfe …');regErr(2,'');
  try{setSess(await authCall('verify',{type:'email',email:regMail,token:t}));await afterLogin()}
  catch(e){regErr(2,e.status===403||e.status===400||/expired|invalid/i.test(e.message)?'Der Code stimmt nicht oder ist abgelaufen.':friendly(e))}
  finally{vBusy=false;busy($('r2'),false)}}
async function afterLogin(){await loadAll();
  if(!myRow){signedOut('Konto nicht gefunden. Bitte neu anmelden.');return}
  if(!myRow.first_name){$('fn').value='';$('ln').value='';$('dsg').classList.remove('on');chk3();if(shown!=='pReg')go('pReg');regTo(3);return}
  if(U[0].ban){waitStep(true);return}
  if(!myRow.approved){waitStep(false);return}
  if(registered){C.forEach(c=>applyChat(c,true));renderListIfShown();home()}else done();lagern()}

/* ---------- Letzter Stand auf dem Gerät (14.12.2026) ----------
   Wie bei WhatsApp sind die Chats beim Öffnen sofort da, auch ohne Netz; der Server ergänzt danach. Gespeichert werden je Chat die
   neuesten Nachrichten, beim Abmelden wird alles gelöscht. Sehr große Nachrichten (Kartenstapel) kommen erst vom Server. */
let lagerT=0,lagerSig='';
function lagern(sofort){if(!S||!registered||!lastFull)return;if(!sofort){if(!lagerT)lagerT=setTimeout(()=>{lagerT=0;lagern(true)},4000);return}
  clearTimeout(lagerT);lagerT=0;const sg=lastId+'|'+C.map(c=>c.id+c.unread+(c.name||'')+c.msgs.length).join();if(sg===lagerSig)return;lagerSig=sg;
  const pr=Object.keys(U).map(Number).filter(i=>U[i]&&!U[i].ghost&&(i===0?myRow:UIDR[i])).map(i=>i===0?myRow:ROH.p.get(UIDR[i])).filter(Boolean);
  for(const n of [60,20]){const ms=[],rx={};for(const c of C){const R=[...(RAW[c.id]||new Map()).values()].filter(r=>!vorbei(r)).sort((a,b)=>a.id-b.id).slice(-n);
      for(const r of R){if(JSON.stringify(r).length>12000)continue;ms.push(r);if(RX[r.id])rx[r.id]=Object.fromEntries(Object.entries(RX[r.id]).map(([e,L])=>[e,L.map(uu)]))}}
    const t=JSON.stringify({u:S.uid,pr,ch:C.map(c=>ROH.c.get(c.id)).filter(Boolean),ms,rx,rel:Object.keys(U).filter(i=>+i&&U[i]&&U[i].rel&&UIDR[i]).map(i=>[UIDR[i],U[i].rel])});
    if(t.length<1400000){try{localStorage.setItem('ff_lager',t)}catch(e){LS.del('lager')}return}}}
const ROH={p:new Map(),c:new Map()};   // unveränderte Zeilen vom Server
{const a=putProfile;putProfile=function(p){ROH.p.set(p.id,p);return a(p)};const b=putChat;putChat=function(r){ROH.c.set(r.id,r);return b(r)}}
function ausLager(){const L=LS.get('lager',null);if(!L||!S||L.u!==S.uid||registered||lastFull)return false;
  try{L.pr.forEach(putProfile);if(!myRow||!myRow.first_name||!myRow.approved||U[0].ban)return false;
    (L.rel||[]).forEach(([id,r])=>{const p=U[ux(id)];if(p)p.rel=r});L.ch.forEach(putChat);
    L.ms.forEach(r=>{(RAW[r.chat_id]=RAW[r.chat_id]||new Map()).set(r.id,r)});Object.entries(L.rx||{}).forEach(([i,o])=>RX[i]=Object.fromEntries(Object.entries(o).map(([e,u])=>[e,u.map(ux)])));
    done();return true}catch(e){LS.del('lager');return false}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')lagern(true)});window.addEventListener('pagehide',()=>lagern(true));
function waitStep(banned){const st=document.querySelector('.step[data-s="4"]');
  /* Konto ist da (nur Chat gesperrt / wartet): die App selbst geht trotzdem auf */
  if(APP)try{Android.myName(myRow.first_name||"");Android.signedIn(true)}catch(e){}
  st.querySelector('.rt').textContent=banned?'Chat gesperrt':'Fast geschafft';
  st.querySelector('.rs').innerHTML=banned?'Du kannst im Moment keine Nachrichten lesen oder schreiben. Lernen geht ganz normal weiter.'+
    (ST.ban_reason?'<br><br><b>Grund:</b> '+esc(ST.ban_reason):'')+(ST.banned_until?'<br><b>Gesperrt bis:</b> '+until(ST.banned_until):''):'Dein Konto wird kurz geprüft und dann freigeschaltet.<br><br>So bleiben in den Gruppen nur Leute, die wirklich dazugehören.';
  if(shown!=='pReg')go('pReg');regTo(4)}
/* Kein „Willkommen, …!“ mehr (Wunsch 12.12.2026: kam bei jedem Öffnen des Chats, hatte keinen Sinn) */
done=function(){registered=true;if(APP)try{Android.myName(me.fn||"");Android.signedIn(true)}catch(e){}C.forEach(c=>applyChat(c,true));renderList(true);go('pList');setTimeout(notices,1600);home();schedule()};

$('r0').onclick=$('r0b').onclick=()=>{regErr(1,'');regTo(1)};
$('r1').onclick=async()=>{const email=$('mail').value.trim().toLowerCase();busy($('r1'),true,'Code wird geschickt …');regErr(1,'');
  try{await authCall('otp',{email,create_user:true});regMail=email;$('code').value='';$('r2').disabled=true;regErr(2,'');
    $('codeTx').textContent='Wir haben dir einen '+OTP_LEN+'-stelligen Code an '+email+' geschickt. Schau auch im Spam-Ordner nach.';regTo(2)}
  catch(e){regErr(1,friendly(e))}finally{busy($('r1'),false);$('mail').oninput()}};
/* Anmeldecode vom Admin (Mail kam nicht an): ohne neue Mail gleich zur Code-Eingabe – eine neue Mail würde den Code ungültig machen */
{const r1=$('r1');if(r1&&!$('r1c')){r1.insertAdjacentHTML('afterend','<button class="link" id="r1c">Ich habe einen Code vom Admin</button>');
  $('r1c').onclick=()=>{const email=$('mail').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){regErr(1,'Bitte zuerst deine E-Mail-Adresse eintragen.');return}
    regErr(1,'');regMail=email;$('code').value='';$('r2').disabled=true;regErr(2,'');
    $('codeTx').textContent='Gib den Code ein, den du vom Admin bekommen hast. Er gilt ca. 1 Stunde.';regTo(2)}}}
$('code').maxLength=OTP_LEN;
$('code').oninput=()=>{const v=$('code').value.replace(/\D/g,'').slice(0,OTP_LEN);$('code').value=v;$('r2').disabled=v.length<OTP_LEN;if(v.length===OTP_LEN)verify()};
$('r2').onclick=verify;
$('r3').onclick=async()=>{const fn=$('fn').value.trim().slice(0,40),ln=$('ln').value.trim().slice(0,40);busy($('r3'),true,'Speichern …');regErr(3,'');
  try{await api('profiles?id=eq.'+S.uid,{method:'PATCH',body:{first_name:fn,last_name:ln}});
    // bei der Anmeldung gewähltes Profilbild gleich hochladen (freiwillig; klappt es nicht, geht es später unter „Profil“)
    if(me.img&&String(me.img).startsWith('data:'))try{const b=await (await fetch(me.img)).blob();await setAvatar(b)}catch(_){}
    await afterLogin()}
  catch(e){regErr(3,friendly(e))}finally{busy($('r3'),false);chk3()}};
$('r4').onclick=async()=>{busy($('r4'),true,'Sehe nach …');try{await afterLogin();if(!registered)toast(U[0].ban?'Das Konto ist noch gesperrt':'Noch nicht freigeschaltet – schau später nochmal')}catch(e){toast(friendly(e))}finally{busy($('r4'),false)}};
$('lBack').onclick=()=>{if(APP)Android.close();else toast('In der App geht es hier zurück zur Startseite')};

/* ---------- Verwaltung: Admin (alles) und Moderator (Meldungen, stumm, verwarnen) ----------
   Was jemand darf, entscheidet der Server (server/supabase-chat-teil3.sql); hier steht nur die Anzeige. */
let ST={},AU=[],ALOG=[];
const isAdm=()=>!!ST.is_admin,isMod=()=>!!(ST.is_admin||ST.role==='mod');
const future=t=>!!t&&(t==='infinity'||Date.parse(t)>Date.now());
const until=t=>t==='infinity'||Date.parse(t)>Date.now()+3e12?'dauerhaft':new Date(t).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' Uhr';
const dd=t=>t?new Date(t).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):'–';
const nm=r=>((r.first_name||'')+' '+(r.last_name||'')).trim()||'Ohne Namen';
/* Zuletzt online (nur Admin): „jetzt online“, „vor 12 Min.“, „heute 14:20“, „gestern 09:05“, sonst Datum */
const seenTxt=t=>{if(!t)return '';const m=(Date.now()-Date.parse(t))/6e4;if(m<2)return 'jetzt online';if(m<60)return 'online vor '+Math.max(2,Math.round(m))+' Min.';
  const d=new Date(t),hm=d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),day=x=>new Date(x).toDateString();
  return 'online '+(day(d)===day(Date.now())?'heute '+hm:day(d)===day(Date.now()-864e5)?'gestern '+hm:dd(t))};
const WHY={spam:'Spam oder Betrug',insult:'Beleidigung oder Mobbing',content:'Unangemessene Inhalte',other:'Etwas anderes'};
function uav(r,s){const ini=((r.first_name||'?')[0]+((r.last_name||'')[0]||'')).toUpperCase();return '<span class="av" style="--s:'+s+'px;background:'+COL[hashC(r.id)%COL.length]+'">'+esc(ini)+'</span>'}
async function loadState(){try{ST=(await rpc('my_state'))||{}}catch(e){return}
  adminMode=isMod();
  const appBan=ST.ban_scope==='app'&&future(ST.banned_until);
  if(APP)try{Android.appLock(appBan?JSON.stringify({until:ST.banned_until==='infinity'?'':ST.banned_until,reason:ST.ban_reason||''}):'')}catch(e){}
  if(adminMode)try{REPORTS=(await rpc('admin_reports'))||[]}catch(e){}else REPORTS=[];
  if(registered){renderListIfShown();notices()}}
/* Verwarnung und Mitteilung an alle: einmal zeigen, dann gemerkt */
function notices(){if(!registered||!visible||$('sh').classList.contains('on'))return;
  if(ST.warned_at&&ST.warned_at!==LS.get('warnSeen',null)){
    openSheet('<div class="stitle">Verwarnung von der Verwaltung</div><div class="stext">'+esc(ST.warn_msg||'Bitte halte dich an die Regeln.')+'</div><div class="hint">Bei weiteren Verstößen kann dein Chat oder die ganze App gesperrt werden.</div><button class="btn pri" id="wOk" style="margin-top:14px">Verstanden</button>',
      ()=>{$('wOk').onclick=()=>{LS.set('warnSeen',ST.warned_at);closeSheet();setTimeout(notices,500)}});return}
  if(ST.notice&&ST.notice_at!==LS.get('noticeSeen',null)){
    openSheet('<div class="stitle">Mitteilung von der Verwaltung</div><div class="stext">'+esc(ST.notice)+'</div><button class="btn pri" id="nOk" style="margin-top:14px">OK</button>',
      ()=>{$('nOk').onclick=()=>{LS.set('noticeSeen',ST.notice_at);closeSheet()}})}}
/* Stumm oder Wartung: gar nicht erst versuchen */
const _sendMine=sendMine;sendMine=function(m){
  if(future(ST.muted_until)){toast('Du darfst bis '+until(ST.muted_until)+' nicht schreiben');return}
  if(ST.maint&&!ST.is_admin){toast('Der Chat ist gerade pausiert (Wartung)');return}
  _sendMine(m)};

// Speicher-Füllstand: eine Karte „Speicher des Servers“ in chat-gruppe.js (Dateien aller Ordner + Datenbank)
async function loadAdmin(){try{const [u,r,l,s]=await Promise.all([rpc('admin_users'),rpc('admin_reports'),
    isAdm()?api('admin_log?select=action,created_at&order=id.desc&limit=40'):Promise.resolve([]),rpc('my_state')]);
  AU=u||[];REPORTS=r||[];ALOG=l||[];ST=s||ST}catch(e){toast('Verwaltung nicht geladen: '+e.message)}}
function reloadAdmin(){return loadAdmin().then(()=>{if(shown==='pAdmin'){drawTiles();drawAdmin(false)}renderListIfShown()})}
function drawTiles(){const wk=Date.now()-7*864e5;
  const T=[[AU.length,'Nutzer'],[AU.filter(r=>Date.parse(r.created_at)>wk).length,'neu (7 Tage)'],[AU.filter(r=>future(r.banned_until)).length,'gesperrt'],[REPORTS.length,'Meldungen']];
  $('tiles').innerHTML=T.map((x,i)=>'<div class="tile glass '+(i>=2&&x[0]?'warn':'')+'"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('')}
renderAdmin=function(t){at=t||0;
  document.querySelector('#pAdmin .shield span').textContent=isAdm()
    ?'Nur du siehst diese Seite. Private Chats kannst auch du nicht lesen, nur gemeldete Nachrichten.'
    :'Du bist Moderator: Du bearbeitest Meldungen, schaltest stumm und verwarnst. E-Mail-Adressen, Sperren und Löschen bleiben beim Admin.';
  drawTiles();seg($('aseg'),at,i=>{at=i;drawAdmin(true)});drawAdmin(true);reloadAdmin()};
drawAdmin=function(anim){const A=$('abody');A.innerHTML='';
  if(ST.maint)A.insertAdjacentHTML('beforeend','<div class="banner2">Wartung ist an: Niemand außer dir kann gerade schreiben.</div>');
  if(at===0){
    A.insertAdjacentHTML('beforeend','<div class="search glass" style="margin:4px 0 8px">'+I.search+'<input id="aq" placeholder="'+(isAdm()?'Name oder E-Mail suchen':'Name suchen')+'" value="'+esc(aq)+'"></div>'+
      '<div class="filt" id="af">'+[['all','Alle'],...(isAdm()?[['act','Aktiv']]:[]),['new','Neu'],['ban','Gesperrt'],['mod','Moderatoren']].map(([k,l])=>'<button data-f="'+k+'" class="'+(af===k?'on':'')+'">'+l+'</button>').join('')+'</div>');
    $('aq').oninput=()=>{aq=$('aq').value;const p=$('aq').selectionStart;drawAdmin(false);$('aq').focus();$('aq').selectionStart=$('aq').selectionEnd=p};
    A.querySelectorAll('#af button').forEach(b=>b.onclick=()=>{af=b.dataset.f;drawAdmin(true)});
    if(!AU.length){A.insertAdjacentHTML('beforeend','<div class="empty">Wird geladen …</div>');return}
    const q=aq.trim().toLowerCase(),wk=Date.now()-7*864e5;
    AU.filter(r=>(!q||nm(r).toLowerCase().includes(q)||(r.email||'').includes(q))&&(af==='all'||(af==='new'&&Date.parse(r.created_at)>wk)
        ||(af==='act'&&Date.parse(r.last_seen)>wk)
        ||(af==='ban'&&(future(r.banned_until)||future(r.muted_until)))||(af==='mod'&&(r.role==='mod'||r.is_admin))))
     .sort((a,b)=>af==='act'?Date.parse(b.last_seen)-Date.parse(a.last_seen):0)   // Aktiv: zuletzt online oben (7 Tage)
     .forEach((r,i)=>{const b=document.createElement('button');b.className='urow'+(anim?' st':'');b.style.setProperty('--i',i);const self=r.id===S.uid;
      const sub=[self?'Du':'',r.email||'',future(r.banned_until)?'gesperrt bis '+until(r.banned_until)+(r.ban_scope==='app'?' · ganze App':' · nur Chat')
        :future(r.muted_until)?'stumm bis '+until(r.muted_until):seenTxt(r.last_seen)||'seit '+dd(r.created_at)].filter(Boolean).join(' · ');
      const tag=future(r.banned_until)?'<span class="tagx b">gesperrt</span>':r.is_admin?'<span class="tagx a">Admin</span>':r.role==='mod'?'<span class="tagx a">Moderator</span>'
        :future(r.muted_until)?'<span class="tagx w">stumm</span>':r.reports>0?'<span class="tagx w">'+r.reports+'× gemeldet</span>':'';
      b.innerHTML=uav(r,42)+'<span class="tx"><b>'+esc(nm(r))+'</b><span>'+esc(sub)+'</span></span>'+tag;
      if(!self)b.onclick=()=>liveUserSheet(r);A.appendChild(b)});
    if(!A.querySelector('.urow'))A.insertAdjacentHTML('beforeend','<div class="empty">Niemand gefunden.</div>')}
  else if(at===1)A.insertAdjacentHTML('beforeend','<div class="empty glass" style="border-radius:20px">Gruppen kommen mit dem nächsten Update. Dann kannst du hier jede Gruppe einfrieren, Gruppen-Admins festlegen oder löschen.</div>');
  else if(at===2){if(!REPORTS.length){A.insertAdjacentHTML('beforeend','<div class="empty glass" style="border-radius:20px">Keine offenen Meldungen.</div>');return}
    REPORTS.forEach((r,i)=>{const ab=AU.find(x=>x.id===r.about_user),by=AU.find(x=>x.id===r.reporter);const d=document.createElement('div');d.className='rep glass'+(anim?' st':'');d.style.setProperty('--i',i);
      d.innerHTML='<div class="rh"><b>'+esc(ab?nm(ab):r.chat_name)+'</b> gemeldet von '+esc(by?(by.id===S.uid?'dir':by.first_name):'jemandem')+' · '+esc(WHY[r.reason]||r.reason)+'<br>in „'+esc(r.chat_name)+'“ · '+dd(r.created_at)+'</div>'+
        '<div class="rq">'+(r.message?esc(r.message):'<i>Keine Nachricht mitgeschickt</i>')+'</div>'+
        '<div class="racts">'+(r.message?'<button class="d" data-a="del">Nachricht löschen</button>':'')+(ab&&isAdm()?'<button class="d" data-a="ban">Sperren</button>':'')+(ab?'<button data-a="user">'+esc(ab.first_name||'Person')+' …</button>':'')+'<button data-a="ok">Erledigt</button></div>';
      d.querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
        if(a==='ban'||a==='user'){liveUserSheet(ab);return}
        rpc('admin_report_done',{rid:r.id,delete_message:a==='del'}).then(()=>{d.classList.add('gone');toast(a==='del'?'Nachricht gelöscht':'Meldung erledigt');setTimeout(reloadAdmin,320)})
          .catch(e=>toast('Ging nicht: '+e.message))});A.appendChild(d)})}
  else{if(!isAdm()){A.insertAdjacentHTML('beforeend','<div class="empty glass" style="border-radius:20px">Die Regeln stellt nur der Admin ein.</div>');return}
    const tg=(k,on,t,s)=>'<div class="row"><span class="tx"><b>'+t+'</b>'+(s?'<span>'+s+'</span>':'')+'</span><span class="tog '+(on?'on':'')+'" data-r="'+k+'"></span></div>';
    A.insertAdjacentHTML('beforeend','<div class="section st" style="--i:0">Wer darf rein?</div><div class="group glass st" style="--i:0">'+
      tg('approve',ST.approve,'Neue Konten erst nach Freischaltung','Aus: Jeder kann sich gleich anmelden, du sperrst bei Bedarf')+'</div>'+
      '<div class="section st" style="--i:1">Für alle</div><div class="group glass st" style="--i:1">'+
      row('aBc',I.flag,'b','Mitteilung an alle',ST.notice?'Gerade: „'+esc(ST.notice.slice(0,60))+'“':'Erscheint einmal bei jedem im Chat')+
      tg('maint',ST.maint,'Wartung: Chat für alle pausieren','Lesen geht, schreiben nicht – außer dir')+'</div>'+
      '<div class="section st" style="--i:2">Protokoll</div><div class="group glass st" style="--i:2">'+(ALOG.length?ALOG.map(l=>'<div class="row"><span class="tx"><b style="font-weight:500">'+esc(l.action)+'</b><span>'+new Date(l.created_at).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' Uhr</span></span></div>').join('')
        :'<div class="row"><span class="tx"><span>Noch keine Aktionen. Alles, was du oder ein Moderator hier entscheidet, wird mitgeschrieben.</span></span></div>')+'</div>');
    A.querySelectorAll('.tog[data-r]').forEach(t=>t.onclick=()=>{const k=t.dataset.r,on=!t.classList.contains('on');t.classList.toggle('on',on);
      rpc(k==='approve'?'admin_set_approve':'admin_set_maint',{on_:on}).then(()=>{ST[k]=on;if(k==='maint')toast(on?'Chat pausiert – nur du kannst schreiben':'Chat läuft wieder');reloadAdmin()})
        .catch(e=>{t.classList.toggle('on',!on);toast('Ging nicht: '+e.message)})});
    $('aBc').onclick=()=>openSheet('<div class="stitle">Mitteilung an alle</div><div class="stext">Erscheint bei allen einmal im Chat, bis sie OK tippen.</div><textarea class="inp" id="bcT" rows="3" maxlength="400" placeholder="z. B. Morgen kein Unterricht, LEK verschoben auf Freitag">'+esc(ST.notice||'')+'</textarea>'+
      '<button class="btn pri" id="bcGo" style="margin-top:14px">An alle schicken</button>'+(ST.notice?'<button class="link" style="width:100%;color:#e25555" id="bcDel">Mitteilung entfernen</button>':''),()=>{
      $('bcGo').onclick=()=>{const t=$('bcT').value.trim();if(!t)return;rpc('admin_notice',{t}).then(()=>{closeSheet();toast('Mitteilung ist raus');reloadAdmin()}).catch(e=>toast('Ging nicht: '+e.message))};
      if($('bcDel'))$('bcDel').onclick=()=>rpc('admin_notice',{t:''}).then(()=>{closeSheet();toast('Mitteilung entfernt');reloadAdmin()}).catch(e=>toast('Ging nicht: '+e.message))})}};
function liveUserSheet(r,after){if(!r)return;const fn=r.first_name||'diese Person',adm=isAdm(),banned=future(r.banned_until),muted=future(r.muted_until);
  const D=[['1 Tag',1],['1 Woche',7],['30 Tage',30],['Für immer',null]],M=[['1 Std.',1],['1 Tag',24],['7 Tage',168]];let dur=1,scope=0,mh=1;
  const act=(p,msg)=>p.then(()=>{closeSheet();toast(msg);reloadAdmin();after&&after()}).catch(e=>toast('Ging nicht: '+e.message));
  openSheet('<div class="prof">'+uav(r,76)+'<b>'+esc(nm(r))+'</b><span>'+(adm?esc(r.email||''):'Die E-Mail sieht nur der Admin')+'</span></div>'+
   '<div class="group glass" style="margin-top:12px"><div class="row"><span class="tx"><b>Registriert</b></span><span class="val">'+dd(r.created_at)+'</span></div>'+
   '<div class="row"><span class="tx"><b>Zuletzt angemeldet</b></span><span class="val">'+dd(r.last_sign_in)+'</span></div>'+
   (adm?'<div class="row"><span class="tx"><b>Zuletzt online</b></span><span class="val">'+(r.last_seen?esc(seenTxt(r.last_seen).replace(/^online /,'').replace('jetzt online','gerade jetzt'))+(r.seen_device?' · '+esc(r.seen_device):''):'noch nicht erfasst')+'</span></div>':'')+
   '<div class="row"><span class="tx"><b>Offene Meldungen</b></span><span class="val">'+r.reports+'</span></div>'+
   '<div class="row"><span class="tx"><b>Verwarnt</b></span><span class="val">'+r.warn_count+'×</span></div></div>'+
   (adm?'<div class="group glass" style="margin-top:12px">'+row('uCode',KEYI,'b','Anmeldecode erzeugen','Wenn die Anmelde-Mail nicht ankommt')+'</div>':'')+
   (r.is_admin?'<div class="hint">Das ist ein Admin-Konto.</div>':
    (adm?'<div class="section">Rolle</div><div class="seg in" id="roSeg"><div class="lens"></div><button>Nutzer</button><button>Moderator</button></div><div class="hint">Moderatoren bearbeiten Meldungen, schalten stumm und verwarnen. E-Mails, Sperren und Löschen bleiben bei dir.</div>':'')+
    '<div class="group glass" style="margin-top:12px">'+row('uWarn',I.flag,'b','Verwarnen','Nachricht von der Verwaltung an '+esc(fn))+'</div>'+
    '<div class="section">Nicht mehr schreiben lassen</div>'+(muted?'<div class="hint">Stumm bis '+until(r.muted_until)+'</div><button class="btn ghost" style="margin-top:8px" id="uUnmute">Darf wieder schreiben</button>'
      :'<div class="seg in" id="muSeg"><div class="lens"></div>'+M.map(x=>'<button>'+x[0]+'</button>').join('')+'</div><button class="btn ghost" style="margin-top:10px" id="uMute">Stummschalten</button><div class="hint">Liest weiter mit, kann aber nichts schicken.</div>')+
    (adm?(banned?'<div class="section">Gesperrt</div><div class="hint">'+(r.ban_scope==='app'?'Ganze App':'Nur Chat')+' · bis '+until(r.banned_until)+(r.ban_reason?' · Grund: '+esc(r.ban_reason):'')+'</div><button class="btn pri" style="margin-top:10px" id="uUnban">Sperre aufheben</button>'
      :'<div class="section">Sperren</div><div class="seg in" id="durSeg"><div class="lens"></div>'+D.map(x=>'<button>'+x[0]+'</button>').join('')+'</div>'+
       '<div class="lbl">Gilt für</div><div class="seg in" id="scSeg"><div class="lens"></div><button>Nur Chat</button><button>Ganze App</button></div>'+
       '<input class="inp" id="why" style="margin-top:10px" maxlength="200" placeholder="Grund (sieht '+esc(fn)+')"><button class="btn red" style="margin-top:12px" id="uBan">'+esc(fn)+' sperren</button>'+
       '<div class="hint">„Ganze App“: '+esc(fn)+' sieht beim Öffnen nur noch den Sperr-Bildschirm. Die App prüft das bei jedem Start mit Internet.</div>')+
     '<button class="link" style="width:100%;color:#e25555" id="uDel">Konto löschen</button>':''))+
   '<div class="hint" style="text-align:center">Private Nachrichten von '+esc(fn)+' kann niemand lesen.</div>',()=>{
    if($('roSeg'))seg($('roSeg'),r.role==='mod'?1:0,i=>{const ro=i?'mod':'user';rpc('admin_set_role',{u:r.id,r:ro}).then(()=>{r.role=ro;toast(fn+(i?' ist jetzt Moderator':' ist kein Moderator mehr'));reloadAdmin()}).catch(e=>toast('Ging nicht: '+e.message))});
    if($('uWarn'))$('uWarn').onclick=()=>warnLive(r,after);
    if($('uCode'))$('uCode').onclick=()=>codeLive(r);
    if($('muSeg'))seg($('muSeg'),mh,i=>mh=i);
    if($('uMute'))$('uMute').onclick=()=>act(rpc('mod_mute',{u:r.id,hours:M[mh][1]}),fn+' ist stumm ('+M[mh][0]+')');
    if($('uUnmute'))$('uUnmute').onclick=()=>act(rpc('mod_mute',{u:r.id,hours:0}),fn+' darf wieder schreiben');
    if($('durSeg'))seg($('durSeg'),dur,i=>dur=i);if($('scSeg'))seg($('scSeg'),0,i=>scope=i);
    if($('uBan'))$('uBan').onclick=()=>act(rpc('admin_ban',{u:r.id,days:D[dur][1],reason:$('why').value.trim(),scope:scope?'app':'chat'}),fn+' ist gesperrt ('+D[dur][0]+(scope?', ganze App':', nur Chat')+')');
    if($('uUnban'))$('uUnban').onclick=()=>act(rpc('admin_ban',{u:r.id,days:0,reason:'',scope:'chat'}),'Sperre aufgehoben');
    if($('uDel'))$('uDel').onclick=()=>confirm2(nm(r)+' löschen?','Konto, Profil und alle Nachrichten von '+fn+' werden gelöscht. Das geht nicht rückgängig.','Löschen',()=>act(rpc('admin_delete_user',{u:r.id}),'Konto gelöscht'))})}
/* Notlösung Anmeldung (nur Admin): Anmeldecode über die Edge Function „admin-code“ (server/admin-code-function.ts).
   Der Code ist derselbe wie in der Anmelde-Mail und wird im normalen Anmelde-Bildschirm eingegeben. Er steht nur hier, nirgends gespeichert. */
const KEYI='<svg viewBox="0 0 24 24"><path d="M8.5 9a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM11.7 10.3L19 3M16.5 5.5l2.5 2.5M14.3 7.7l1.8 1.8"/></svg>';
async function codeLive(r){const fn=r.first_name||'Die Person',b=$('uCode');if(!b||b.disabled)return;b.disabled=true;
  try{const res=await fetch(SB.url+'/functions/v1/admin-code',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({user_id:r.id})}).catch(()=>{throw Object.assign(new Error('Keine Internetverbindung'),{offline:true})});
    const j=await res.json().catch(()=>({}));
    if(!res.ok||!j.code)throw new Error(res.status===404&&!j.error?'Die Funktion ist auf dem Server noch nicht eingerichtet':j.error||('Fehler '+res.status));
    const c=String(j.code);
    openSheet('<div class="stitle">Anmeldecode für '+esc(fn)+'</div><div class="stext">'+esc(fn)+' trägt in der Anmeldung die E-Mail-Adresse ein, tippt auf „Ich habe einen Code vom Admin“ und gibt diesen Code ein. Ein neues „Code schicken“ macht ihn ungültig.</div>'+
      '<div class="glass" id="acBox" style="margin-top:14px;padding:18px 12px;border-radius:20px;text-align:center;font:700 40px/1.1 ui-monospace,Consolas,monospace;letter-spacing:.18em;user-select:all">'+esc(c)+'</div>'+
      '<div class="hint" style="text-align:center">Gilt ca. 1 Stunde, nur einmal. Nur persönlich weitergeben.</div><button class="btn ghost" style="margin-top:10px" id="acCopy">Kopieren</button>',()=>{
      $('acCopy').onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>toast('Code kopiert'),()=>toast('Kopieren ging nicht'))}})}
  catch(e){toast('Ging nicht: '+e.message);if($('uCode'))$('uCode').disabled=false}}
function warnLive(r,after){const fn=r.first_name||'Die Person';openSheet('<div class="stitle">'+esc(fn)+' verwarnen</div><div class="stext">'+esc(fn)+' sieht die Nachricht beim nächsten Öffnen des Chats. Bisher verwarnt: '+r.warn_count+'×.</div>'+
  '<textarea class="inp" id="wT" rows="3" maxlength="400">Bitte halte dich an die Regeln. Beim nächsten Mal folgt eine Sperre.</textarea><button class="btn pri" id="wGo" style="margin-top:14px">Verwarnung schicken</button>',()=>{
  $('wGo').onclick=()=>rpc('mod_warn',{u:r.id,msg:$('wT').value.trim()}).then(()=>{closeSheet();toast(fn+' wurde verwarnt');reloadAdmin();after&&after()}).catch(e=>toast('Ging nicht: '+e.message))})}
userSheet=function(u,after){liveUserSheet(AU.find(x=>x.id===uu(u)),after)};
warnSheet=function(u,after){const r=AU.find(x=>x.id===uu(u));if(r)warnLive(r,after)};

/* ---------- Schnittstelle zur App ---------- */
function appBack(){
  if(window.picView&&picView.cur){picView.cur();return true}
  // Menü beim Gedrückt-halten (Schnellansicht) zuerst schließen – vorher sprang Zurück gleich zur Startseite (Fehler 12.12.2026)
  if(window.pmOpen&&window.pmClose){pmClose();return true}
  if($('frg').classList.contains('on')){fragZu();return true}
  if($('ctx').classList.contains('on')){closeCtx();return true}  if($('sh').classList.contains('on')){closeSheet();return true}
  if(window.wahlAus&&wahlAus())return true;
  if($('emo').classList.contains('on')){emo(false);return true}
  // Unterseiten im Regal (Kartei der Gruppe, Ordner): Zurück führt ins Regal, nicht gleich aus dem Gespräch (Fehler 14.12.2026)
  if(shown==='pChat'){const up=$('cbody').querySelector('#kkU,#rgUp');(up||$('cBack')).click();return true}
  if(shown==='pSet'){$('sBack').click();return true}   // Unterseite → Einstellungen → Chat-Liste
  if(shown==='pAdmin'){renderList(false);go('pList');return true}   // Verwaltung / Einstellungen → zurück zur Chat-Liste
  if(shown==='pReg'&&rs>0&&rs<4){regTo(rs-1);return true}
  return false}
/* Anmelde-Pflicht (App ohne Konto gesperrt, Wunsch 09.12.2026): Begrüßung bleibt wie sie ist (dein Wunsch), nur kein „‹ Start“ */
function gateMode(on){document.body.classList.toggle('gate',!!on);if(on&&!S){regTo(0);go('pReg')}}
/* t = '' (hell) oder 'dark'; bar = Leiste des App-Designs (vA…vG) für app-glas.css/js – wie html[data-bar] in der App */
function appTheme(t,bar){document.body.dataset.theme=t;const h=document.documentElement;h.dataset.theme=t==='dark'?'dark':'light';if(bar)h.dataset.bar=bar}
/* Reiter öffnen/schließen wie ein Seitenwechsel der App (chat-live.css „tabbed“): anim=false → ohne Bewegung */
function appEnter(anim){const b=document.body;clearTimeout(appEnter.t);b.classList.remove('out','leave','enter');if(!anim)return;void b.offsetWidth;b.classList.add('enter');appEnter.t=setTimeout(()=>b.classList.remove('enter'),700)}
function appLeave(anim){const b=document.body;clearTimeout(appEnter.t);b.classList.remove('enter');if(!anim){b.classList.add('out');return}b.classList.add('leave');appEnter.t=setTimeout(()=>{b.classList.remove('leave');b.classList.add('out')},220)}
function appInsets(t,b){const r=document.documentElement.style;r.setProperty('--top',t+'px');r.setProperty('--bot',b+'px')}
function appIme(on){document.body.classList.toggle('ime',!!on)}
/* Chat als Reiter (11.12.2026): Die Leiste der App bleibt unter der Chatliste sichtbar. Im Gespräch, in Blättern, Menüs und bei der
   Anmeldung weicht sie aus. appBar(px) = Höhe der Leiste; Android.bar(on) = will der Chat sie gerade sehen? */
let barPx=0,barOn=null;
function appBar(px){barPx=px|0;document.body.classList.add('tabbed');barSync()}
function barSync(){if(!barPx)return;const on=!document.body.classList.contains('gate')&&(shown==='pList'||shown==='pHome'||shown==='pReg')&&!$('sh').classList.contains('on')&&!$('frg').classList.contains('on')&&!$('ctx').classList.contains('on');
  document.documentElement.style.setProperty('--bar',(on?barPx:0)+'px');if(on!==barOn){barOn=on;try{Android.bar(on)}catch(e){}}}
{const _go=go;go=function(to){_go(to);barSync()};const mo=new MutationObserver(barSync);['sh','frg','ctx'].forEach(i=>{if($(i))mo.observe($(i),{attributes:true,attributeFilter:['class']})});mo.observe(document.body,{attributes:true,attributeFilter:['class']})}
function appShown(on){visible=!!on;if(on)takeSess();else seenNow();LS.set('prefs',prefs);if(on&&registered){if(cur&&openNow(cur)){markRead(cur);home()}poll();loadState()}else schedule()}

/* Hinweis bei fehlender Verbindung */
const netBar=document.createElement('div');netBar.className='netbar glass';netBar.textContent='Keine Verbindung – neue Nachrichten kommen, sobald du wieder online bist';$('ph').appendChild(netBar);
let netT=null;function net(ok){clearTimeout(netT);if(ok)netBar.classList.remove('on');else netT=setTimeout(()=>netBar.classList.add('on'),1500)}

/* ---------- Start ---------- */
(function boot(){
  U={0:{fn:'',ln:'',c:0,st:'av',on:true,msg:'',show:true,receipts:true,learn:true}};me=U[0];C=[];REPORTS=[];LOG=[];
  RULES={approve:true,invite:false,media:true,cards:true,size:1,dm:true,voice:true,polls:true,groupsBy:0,filter:'',maint:false,appLock:false,code:''};initSet();
  loadCards();saved=new AppSaved();savedEv=new Set();prefs=LS.get('prefs',{wall:1,fs:1,enter:true,auto:true});recent=LS.get('recent',['👍','😂','❤️','🙏','🔥','💪','📚','🚆']);
  adminMode=false;cur=null;gtab=0;registered=false;reply=null;editing=null;archOpen=false;typingIn=null;mid=1e13;
  $('fn').value='';$('mail').value='';
  const s2=document.querySelector('.step[data-s="2"] .small');if(s2)s2.textContent='Der Code gilt eine Stunde.';
  $('r4').className='btn ghost';$('r4').textContent='Nochmal nachsehen';
  if(!S){regTo(0);go('pReg');return}
  go('pList');$('clist').innerHTML='<div class="loading">Chats werden geladen …</div>';
  const start=()=>afterLogin().catch(e=>{if(e.auth)return;if(registered){setTimeout(start,6000);return}$('clist').innerHTML='<div class="loading">'+(e.offline?'Keine Verbindung. Neuer Versuch gleich …':'Laden hat nicht geklappt. Neuer Versuch gleich …')+'</div>';setTimeout(start,6000)});
  // erst den gemerkten Stand zeigen (braucht alle Chat-Dateien, darum nach dem Laden der Seite), dann den Server fragen
  const los=()=>{ausLager();start()};document.readyState==='loading'?document.addEventListener('DOMContentLoaded',los,{once:true}):los()})();
