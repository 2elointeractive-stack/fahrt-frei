/* ---------- Einstellungen im Chat – EINE Seite statt verstreuter Blätter (14.12.2026) ----------
   Zahnrad in der Chat-Übersicht → Einstellungen:
     Dein Profil (Bild, Name, Status)
     Privatsphäre · Ruhezeiten · Aussehen und Tippen
     Konto und Daten
     Abmelden
   Je Chat (Gruppeninfo bzw. Profil): Selbstlöschende Nachrichten, Chat exportieren.
   Server: server/supabase-chat-teil17-einstellungen.sql. Ohne Teil 17 fehlen nur die selbstlöschenden Nachrichten;
   Ruhezeiten und „Wer sieht mich online“ gelten dann nur auf diesem Gerät.
   Lädt nach chat-info.js. Auf dieser Seite steht nur, was wirklich etwas bewirkt. */
(function(){
const LV=!!window.LIVE,APPV=LV&&typeof Android!=='undefined',K=window.Kontakte;
const fehler=e=>toast('Ging nicht: '+(e&&e.message||'bitte nochmal'));

/* ---------- Eigene Einstellungen: im Konto und auf dem Gerät ---------- */
const KEY='ff_uprefs',EP={online_to:'alle',quiet:false,quiet_from:1320,quiet_to:420};
try{Object.assign(EP,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
let aufServer=false,sT=0;
const melden=()=>{if(APPV&&Android.quiet)try{Android.quiet(EP.quiet?EP.quiet_from:-1,EP.quiet?EP.quiet_to:-1)}catch(e){}};
const merken=()=>{try{localStorage.setItem(KEY,JSON.stringify(EP))}catch(e){}melden()};
function sichern(){merken();if(!LV)return;clearTimeout(sT);sT=setTimeout(()=>{if(!aufServer)return;
  let tz='Europe/Berlin';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz}catch(e){}
  api('user_prefs?on_conflict=user_id',{method:'POST',prefer:'resolution=merge-duplicates',body:{user_id:S.uid,online_to:EP.online_to,quiet:EP.quiet,quiet_from:EP.quiet_from,quiet_to:EP.quiet_to,tz}}).catch(fehler)},500)}
async function holen(){const vor=EP.online_to;
  const r=await api('user_prefs?select=online_to,quiet,quiet_from,quiet_to&user_id=eq.'+S.uid);aufServer=Array.isArray(r);
  if(r&&r[0])Object.assign(EP,r[0]);else if(aufServer&&(EP.quiet||EP.online_to!=='alle'))sichern();
  merken();if(vor!==EP.online_to&&me.show!==false&&window.presShow)presShow(true)}

/* Wer sieht mich online? (chat-live.js schickt „nur Kontakte“ bei der Anmeldung an der Online-Leitung mit) */
window.onlineWer=()=>me.show===false?'niemand':EP.online_to==='kontakte'?'kontakte':'alle';
/* Gerade Ruhezeit? (auch über Mitternacht) */
window.ruheZeit=(d=new Date())=>{if(!EP.quiet||EP.quiet_from===EP.quiet_to)return false;const m=d.getHours()*60+d.getMinutes(),a=EP.quiet_from,b=EP.quiet_to;return a<b?m>=a&&m<b:m>=a||m<b};
const uhr=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

/* ---------- Die Seite ---------- */
Object.assign(SIC,{
  au:['linear-gradient(180deg,#f08aa6,#d6577c)','<svg viewBox="0 0 24 24"><path d="M14.500 5.500l4 4L9 19l-4.800.800L5 15z"/><path d="M12.500 7.500l4 4"/></svg>'],
  ru:['linear-gradient(180deg,#8f86ee,#6556d0)','<svg viewBox="0 0 24 24"><path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/></svg>'],
  ab:['linear-gradient(180deg,#ef6a6a,#d84b4b)','<svg viewBox="0 0 24 24"><path d="M10 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3M14.500 8.500L18 12l-3.500 3.500M18 12h-8"/></svg>']});
Object.assign(TITLE,{main:'Einstellungen',privacy:'Privatsphäre',ruhe:'Ruhezeiten',konto:'Konto und Daten',blocked:'Blockiert'});
const WER={alle:'Alle',kontakte:'Nur Kontakte',niemand:'Niemand'};
const gesperrt=()=>Object.keys(U).map(Number).filter(u=>u!==0&&U[u]&&U[u].blocked);
function mail(){if(!LV)return $('mail').value||'name@beispiel.de';
  try{const t=S.at.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(t)))).email||''}catch(e){return ''}}
PAGES=function(k){const b=gesperrt();switch(k){
  case 'privacy':return [
    {h:'Was andere sehen',items:[['wahl','online','Wer sieht, dass ich online bin','',WER[onlineWer()]],['sch','receipts','Lesebestätigungen','Andere sehen, dass du ihre Nachricht gelesen hast',me.receipts!==false],['sch','learn','Lernzeit in Gruppen','„Gelernt diese Woche“ bei den Mitgliedern',me.learn!==false]].concat(window.Rang&&Rang.t27()?[['sch','rank','In Ranglisten zeigen','Bei Duellen siehst du deinen Platz trotzdem',Rang.show()]]:[])},
    {h:'Kontakt zu dir',items:[['sch','mail','Per E-Mail findbar','Wer deine Adresse kennt, kann dir eine Anfrage schicken',me.findMail!==false],
      // Lehrgang (Server Teil 21): nur zeigen, wenn der Server die Einstellung kennt (my_contact liefert course_dm); in der Vorschau immer
      ...(me.courseDm!==undefined||!LV?[['sch','lehrgang','Lehrgang ohne Anfrage','Mitglieder deiner Lehrgänge dürfen dich ohne Kontaktanfrage anschreiben',me.courseDm!==false]]:[]),
      ['link','blocked','Blockiert',b.length?b.length+(b.length===1?' Person':' Personen'):'Niemand']]},
    {foot:'„Alle“ sind deine Kontakte und die Leute aus deinen Gruppen. Wer dich nicht kennt, sieht dich nicht.'}];
  case 'ruhe':return [
    {items:[['sch','quiet','Ruhezeiten','Keine Mitteilungen aus dem Chat',EP.quiet],...(EP.quiet?[['zeit','quiet_from','Von',EP.quiet_from],['zeit','quiet_to','Bis',EP.quiet_to]]:[])]},
    {foot:EP.quiet?'Gilt jeden Tag. Nachrichten kommen trotzdem an, du siehst sie beim nächsten Öffnen.':'Zum Beispiel nachts oder im Dienst. Einzelne Chats stellst du stumm, indem du sie in der Übersicht gedrückt hältst.'}];
  case 'blocked':return [{items:b.length?b.map(u=>['user',u]):[['info','Niemand blockiert','']]},{foot:'Blockierte können dir nicht schreiben und sehen deinen Status nicht.'}];
  case 'konto':return [
    ...(mail()?[{items:[['info','E-Mail',mail()]]}]:[]),
    {items:[['act','export','Meine Daten herunterladen','Profil, Kontakte, Gruppen, deine Nachrichten und deine Sicherung als Datei']]},
    ...(typeof isAdm==='function'&&isAdm()?[]:[{items:[['act','delacc','Konto löschen','Konto, Profil, Nachrichten und Sicherung auf dem Server','',true]]}]),
    ...(typeof isAdm==='function'&&isAdm()?[]:[{foot:'Karten, Lernstand und Kalender auf diesem Gerät bleiben, auch wenn du dein Konto löschst.'}])];
  default:return [
    {html:`<button class="me glass press" id="spMe">${av(0,58)}<span class="tx"><b>${esc(name(0))}</b><span>${esc(me.msg||STAT[me.st][0])}</span></span><span class="chev">›</span></button>`},
    {items:[['link','privacy','Privatsphäre','Online, Lesebestätigungen, Blockiert','pr'],['link','ruhe','Ruhezeiten',EP.quiet?uhr(EP.quiet_from)+' bis '+uhr(EP.quiet_to)+' Uhr':'Aus','ru'],['act','wall','Aussehen und Tippen','Farben, Hintergrund, Schrift, Enter-Taste','au']]},
    {items:[['link','konto','Konto und Daten',(typeof isAdm==='function'&&isAdm()?'E-Mail, Daten herunterladen':'E-Mail, Daten herunterladen, Konto löschen'),'ko']]},
    {items:[['act','logout','Abmelden','','ab']]}]}};

const _row=setRow;setRow=function(it){const [t,a,b,c,d]=it;
  if(t==='wahl')return `<button class="row" data-wahl="${a}"><span class="tx"><b>${b}</b>${c?`<span>${c}</span>`:''}</span><span class="val">${esc(d)}</span><span class="chev">›</span></button>`;
  if(t==='sch')return `<button class="row" data-sch="${a}" role="switch" aria-checked="${!!d}"><span class="tx"><b>${b}</b>${c?`<span>${c}</span>`:''}</span><span class="tog ${d?'on':''}"></span></button>`;
  if(t==='zeit')return `<label class="row ezeit"><span class="tx"><b>${b}</b></span><input type="time" data-zeit="${a}" value="${uhr(c)}" aria-label="${b}"></label>`;
  if(t==='user')return `<div class="row">${av(a,36,false)}<span class="tx"><b>${esc(name(a))}</b></span><button class="kx" data-frei="${a}">Freigeben</button></div>`;
  return _row(it)};
const SCH={
  receipts:v=>{me.receipts=v;LV&&saveStatus()},learn:v=>{me.learn=v;LV&&saveStatus()},rank:v=>{window.Rang&&Rang.setShow(v)},
  mail:v=>{me.findMail=v;K.findMail(v).catch(e=>{me.findMail=!v;drawSet('privacy');fehler(e)})},
  lehrgang:v=>{me.courseDm=v;if(LV)rpc('set_course_dm',{on_:v}).then(()=>K.load()).catch(e=>{me.courseDm=!v;drawSet('privacy');fehler(e)})},
  quiet:v=>{EP.quiet=v;sichern();setTimeout(()=>drawSet('ruhe'),260)}};
const _draw=drawSet;drawSet=function(p){_draw(p);const B=$('sbody');
  B.querySelectorAll('[data-sch]').forEach(b=>b.onclick=()=>{const t=b.querySelector('.tog'),on=!t.classList.contains('on');t.classList.toggle('on',on);b.setAttribute('aria-checked',on);SCH[b.dataset.sch](on)});
  B.querySelectorAll('[data-wahl]').forEach(b=>b.onclick=onlineWahl);
  B.querySelectorAll('[data-zeit]').forEach(i=>i.onchange=()=>{const m=/^(\d\d):(\d\d)/.exec(i.value);if(!m){i.value=uhr(EP[i.dataset.zeit]);return}EP[i.dataset.zeit]=+m[1]*60+ +m[2];sichern()});
  B.querySelectorAll('[data-frei]').forEach(b=>b.onclick=()=>{const u=+b.dataset.frei;b.disabled=true;
    if(LV)setBlock(u,false);else delete U[u].blocked;setTimeout(()=>{if(shown==='pSet'&&SP[SP.length-1]==='blocked')drawSet('blocked')},700)})};

/* Auswahl aus wenigen Möglichkeiten: [Wert, Titel, Erklärung] */
function auswahl(titel,text,L,jetzt,fn){openSheet(`<div class="stitle">${esc(titel)}</div>${text?`<div class="stext">${text}</div>`:''}<div class="group glass" style="margin-top:12px">${L.map(([v,t,s])=>`<button class="row ${v===jetzt?'sel':''}" data-v="${v}"><span class="tx"><b style="font-weight:500">${t}</b>${s?`<span>${s}</span>`:''}</span>${I.ok}</button>`).join('')}</div>`,()=>{
  const R=[...document.querySelectorAll('#sb [data-v]')];R.forEach((b,i)=>b.onclick=()=>{R.forEach(x=>x.classList.toggle('sel',x===b));setTimeout(()=>{closeSheet();if(L[i][0]!==jetzt)fn(L[i][0])},240)})})}
function onlineWahl(){auswahl('Wer sieht, dass ich online bin','',[['alle','Alle','Kontakte und Leute aus deinen Gruppen'],['kontakte','Nur Kontakte','Andere aus deinen Gruppen sehen dich als offline'],['niemand','Niemand','']],onlineWer(),v=>{
  me.show=v!=='niemand';if(v!=='niemand')EP.online_to=v;sichern();if(LV)saveStatus();drawSet('privacy')})}

const _act=setAct;setAct=function(a,p){
  if(a==='logout')return confirm2('Abmelden?','Deine Chats bleiben auf dem Server. Deine Karten und dein Lernstand bleiben auf diesem Gerät.','Abmelden',()=>{if(LV)signOut();else{registered=false;home();go('pHome')}});
  if(a==='export')return meineDaten();
  return _act(a,p)};
// Name, Bild oder Status im Profil-Blatt geändert: die Seite dahinter zieht beim Schließen nach
const _zu=closeSheet;closeSheet=function(){_zu();if(shown==='pSet'&&SP.length===1)drawSet('main')};

/* ---------- Datei speichern: Android → „Downloads“, Browser → Herunterladen oder Teilen ---------- */
function speichern(nameD,text,typ){
  if(APPV&&Android.saveText&&!window.WEBAPP){Android.saveText(nameD,typ,text);return}
  const f=new Blob([text],{type:typ+';charset=utf-8'});
  if(navigator.maxTouchPoints>0&&navigator.canShare)try{const d=new File([f],nameD,{type:typ});if(navigator.canShare({files:[d]})){navigator.share({files:[d]}).catch(e=>{if(e&&e.name!=='AbortError')laden()});return}}catch(e){}
  laden();function laden(){const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=nameD;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Datei gespeichert')}}
const rein=s=>String(s).replace(/[\\/:*?"<>|\s]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'Chat';
const z2=n=>String(n).padStart(2,'0'),tagD=d=>z2(d.getDate())+'.'+z2(d.getMonth()+1)+'.'+d.getFullYear(),isoD=d=>d.getFullYear()+'-'+z2(d.getMonth()+1)+'-'+z2(d.getDate());
/* Alle Zeilen einer Abfrage holen (der Server gibt höchstens 1000 auf einmal) */
async function alle(q){const L=[];let ab=0;for(;;){const r=await api(q+'&id=gt.'+ab+'&order=id.asc&limit=1000');L.push(...r);if(r.length<1000)return L;ab=r[r.length-1].id}}

/* ---------- Chat exportieren ---------- */
const ART={photo:'Foto',voice:'Sprachnachricht',file:'Datei'};
function zeileT(m){const t=m.at?new Date(m.at):null,wann=t?tagD(t)+', '+z2(t.getHours())+':'+z2(t.getMinutes()):(m.time||'');
  if(m.t==='sys')return '['+wann+'] '+String(m.text||'').replace(/<[^>]+>/g,'');
  const wer=m.f===0?name(0):U[m.f]?name(m.f):'Jemand',txt=m.t==='text'?m.text:ART[m.t]?'<'+ART[m.t]+(m.t==='file'&&m.text?': '+m.text:m.t==='voice'&&m.dur?', '+fmtDur(m.dur):'')+'>'+(m.t==='photo'&&m.text?' '+m.text:''):preview(m);
  return '['+wann+'] '+wer+': '+txt}
async function chatExport(c){closeSheet();toast('Chat wird zusammengestellt …');
  try{let M=c.msgs.filter(m=>m.t&&!m.d);
    if(LV){const clr=(LOC.chats[c.id]||{}).clr||0,weg=new Set(LOC.hidden);
      M=(await alle('messages?select='+MSEL+'&chat_id=eq.'+c.id)).filter(r=>r.id>clr&&!weg.has(r.id)&&!r.deleted&&!vorbei(r)).map(r=>toMsg(r,c)).filter(Boolean)}
    M=M.filter(m=>!m.del);if(!M.length)return toast('In diesem Chat steht noch nichts');
    const j=new Date(),kopf=(c.grp?'Gruppe „'+c.name+'“':'Chat mit '+cName(c))+'\nExportiert am '+tagD(j)+' um '+z2(j.getHours())+':'+z2(j.getMinutes())+' Uhr aus Fahrt frei\n'+M.length+(M.length===1?' Nachricht':' Nachrichten')+'\n\n';
    speichern('Chat-'+rein(cName(c))+'-'+isoD(j)+'.txt',kopf+M.map(zeileT).join('\n')+'\n','text/plain')}
  catch(e){fehler(e)}}

/* ---------- Meine Daten herunterladen ---------- */
async function meineDaten(){toast('Daten werden zusammengestellt …');
  try{const j=new Date(),D={App:'Fahrt frei','Erstellt am':j.toISOString(),'E-Mail':mail()};
    const pers=ids=>ids.map(u=>name(u)),alleU=Object.keys(U).map(Number).filter(u=>u!==0&&U[u]);
    if(LV){const [p,n,pr,sich,f]=await Promise.all([api('profiles?select=id,first_name,last_name,avatar_path,status,status_msg,status_until,show_online,read_receipts,show_learn,approved,role,created_at&id=eq.'+S.uid),alle('messages?select=id,chat_id,kind,body,file_name,created_at,edited_at&sender=eq.'+S.uid),
        api('user_prefs?select=*&user_id=eq.'+S.uid).catch(()=>[]),api('user_backup?select=*&user_id=eq.'+S.uid).catch(()=>[]),rpc('my_files').catch(()=>[])]);
      D.Profil=p&&p[0]||{};try{const lm=await rpc('user_learn_min',{u:S.uid});if(lm!=null)D.Profil.Lernminuten_Woche=lm}catch(e){}
      D['Einstellungen im Chat']=pr&&pr[0]||{};
      const cn=id=>{const c=C.find(x=>x.id===id);return c?cName(c):'Chat '+id};
      D['Deine Nachrichten']=n.filter(m=>m.kind!=='sys').map(m=>({Chat:cn(m.chat_id),Zeit:m.created_at,Art:m.kind,Text:m.body||'',...(m.file_name?{Datei:m.file_name}:{}),...(m.edited_at?{Bearbeitet:m.edited_at}:{})}));
      D['Deine Dateien auf dem Server']=(f||[]).map(x=>x.name);D['Sicherung im Konto']=sich&&sich[0]||{}}
    else{D.Profil={Vorname:me.fn,Nachname:me.ln,Status:STAT[me.st][0],Statusnachricht:me.msg};D['Deine Nachrichten']=C.flatMap(c=>c.msgs.filter(m=>m.f===0&&m.t&&!m.del).map(m=>({Chat:cName(c),Zeit:m.time,Text:preview(m)})))}
    D.Kontakte=pers(alleU.filter(u=>U[u].rel==='contact'));D.Blockiert=pers(gesperrt());D['Kontakt-Code']=me.code||'';
    D.Gruppen=C.filter(c=>c.grp).map(c=>({Name:c.name,Mitglieder:(c.mem||[]).length,'Du bist Admin':(c.admins||[]).includes(0)}));
    speichern('Fahrt-frei-Meine-Daten-'+isoD(j)+'.json',JSON.stringify(D,null,2),'application/json')}
  catch(e){fehler(e)}}

/* ---------- Je Chat: selbstlöschende Nachrichten, exportieren ---------- */
const TT={0:'Aus',86400:'24 Stunden',604800:'7 Tage',7776000:'90 Tage'};
const UI={msg:'<svg viewBox="0 0 24 24"><path d="M20.500 11.600a8.100 8.100 0 0 1-12 7.100L3.800 20l1.300-4.400A8.100 8.100 0 1 1 20.500 11.600z"/></svg>',uhr:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.800h5"/></svg>',
  raus:'<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13"/></svg>',
  wegK:'<svg viewBox="0 0 24 24"><circle cx="9.500" cy="8" r="3.600"/><path d="M3 19.500c.6-3.600 3-5.400 6.500-5.400s5.900 1.800 6.500 5.400M15.500 11h6"/></svg>'};
const darf=c=>!c.grp||(typeof amGAdmin==='function'?amGAdmin(c):(c.admins||[]).includes(0));
function chatZeilen(c){const L=[];if(!LV||c.srv17){const d=darf(c);if(d||c.ttl)L.push(row('ezTtl',UI.uhr,'b','Selbstlöschende Nachrichten',c.ttl?'Neue Nachrichten verschwinden nach '+TT[c.ttl].replace('Tage','Tagen'):'Aus'))}
  L.push(row('ezExp',UI.raus,'u','Chat exportieren','Als Textdatei, ohne Fotos und Aufnahmen'));return L.join('')}
function chatZeilenAn(c){const t=$('ezTtl');if(t)t.onclick=()=>{if(!darf(c))return toast('Das können nur Gruppen-Admins ändern');
    auswahl('Selbstlöschende Nachrichten','Neue Nachrichten verschwinden nach dieser Zeit bei allen im Chat, auch Fotos und Aufnahmen. Ältere Nachrichten bleiben. Wer etwas vorher kopiert oder fotografiert, behält es.',[0,86400,604800,7776000].map(s=>[s,TT[s]]),c.ttl||0,async s=>{
      try{if(LV)await rpc('set_chat_ttl',{c:c.id,secs:s||null});c.ttl=s;toast(s?'Neue Nachrichten verschwinden nach '+TT[s].replace('Tage','Tagen'):'Nachrichten bleiben erhalten');
        if(cur===c&&gtab===3&&window.infoNeu)infoNeu(c);if(LV)poll()}catch(e){fehler(e)}})};
  if($('ezExp'))$('ezExp').onclick=()=>chatExport(c)}
const _ri=renderInfo;renderInfo=function(B){_ri(B);const c=cur,w=$('gkWall')||$('gkMed');if(!c||!c.grp||!w)return;w.insertAdjacentHTML('afterend',chatZeilen(c));chatZeilenAn(c)};
/* Profil: gemeinsame Gruppen, Einstellungen dieses Chats, Kontakt entfernen */
const _ps=profileSheet;profileSheet=function(u){_ps(u);const p=U[u],sb=$('sb'),g=sb.querySelector('.group');if(!p||!g)return;
  const c=C.find(x=>!x.grp&&x.with===u),G=C.filter(x=>x.grp&&(x.mem||[]).includes(u)&&(x.mem||[]).includes(0)),s=sb.querySelector('.prof>span:not(.av)');
  if(s&&!p.blocked)s.textContent=dotOf(u)[0]+(p.msg?' · '+p.msg:'');
  if($('pMsg'))$('pMsg').querySelector('.ic').innerHTML=UI.msg;
  if(G.length)sb.querySelector('.prof').insertAdjacentHTML('beforeend',`<small class="pgrp">Gemeinsam: ${G.map(x=>esc(x.name)).join(', ')}</small>`);
  if(c&&!p.blocked){const d=document.createElement('div');d.className='group glass';d.style.marginTop='12px';d.innerHTML=chatZeilen(c);const r=$('pBlock'),e=document.createElement('div');e.className='group glass';e.style.marginTop='12px';
    g.after(d);if(r){e.append(r,$('pRep'));d.after(e)}chatZeilenAn(c)}
  if(p.rel==='contact'&&$('pBlock')){$('pBlock').insertAdjacentHTML('beforebegin',row('pRem',UI.wegK,'r','Kontakt entfernen','','<span class="chev">›</span>','danger'));$('pRem').onclick=()=>kontaktWeg(u)}
  [...sb.querySelectorAll('.group')].forEach(x=>{if(!x.children.length)x.remove()})};

/* ---------- Kontakte: entfernen und Menü beim Gedrückthalten ---------- */
function kontaktWeg(u){const p=U[u];confirm2(p.fn+' entfernen?','Ihr seht euch dann nur noch in gemeinsamen Gruppen. Euer Chat bleibt.','Entfernen',()=>K.remove(u).then(()=>{renderList(false);toast(p.fn+' ist kein Kontakt mehr')},fehler))}
function menueBlatt(u){const p=U[u],c=C.find(x=>!x.grp&&x.with===u),st=p.rel;
  openSheet(`<div class="prof"></div><div class="group glass">${row('kmM',UI.msg,'','Nachricht schreiben','')}${row('kmP',SIC.ko[1],'b','Profil ansehen','')}${c?row('kmS',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten',''):''}${!st&&K.member?row('kmA',SIC.ko[1],'u','Als Kontakt hinzufügen',''):''}</div>
    <div class="group glass">${st==='contact'?row('kmW',UI.wegK,'r','Kontakt entfernen','','','danger'):''}${row('kmB',I.block,'r','Blockieren','','','danger')}</div>`,()=>{
    $('kmM').onclick=()=>startDm(u);$('kmP').onclick=()=>profileSheet(u);
    if($('kmS'))$('kmS').onclick=()=>c.muted?setMuted(c,0):muteSheet(c);
    if($('kmA'))$('kmA').onclick=()=>K.member(u).then(r=>{toast(r==='contact'?p.fn+' und du seid jetzt verbunden':'Anfrage an '+p.fn+' verschickt');renderList(false)},fehler);
    if($('kmW'))$('kmW').onclick=()=>kontaktWeg(u);
    $('kmB').onclick=()=>confirm2(p.fn+' blockieren?','Ihr könnt euch nicht mehr schreiben. '+p.fn+' bekommt keine Nachricht darüber.','Blockieren',()=>K.block(u).then(()=>{renderList(false);toast(p.fn+' ist blockiert')},fehler))})}
/* Karte der Person hebt sich ab, das Menü wächst darunter (wie beim Chat) */
window.personMenue=function(u,el){if(!U[u]||u===0)return;const ph=$('ph'),P=ph.getBoundingClientRect(),r=el.getBoundingClientRect(),p=U[u],k=document.createElement('div');
  const s=getComputedStyle(ph),n=x=>parseFloat(s.getPropertyValue(x))||0,oben=Math.max(56,n('--top')+12),H=ph.clientHeight-n('--bot')-n('--bar');
  k.className='pk5';k.innerHTML=`${av(u,52)}<span class="tx"><b>${esc(name(u))}</b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}</span></span>`;
  k.addEventListener('click',()=>{pmClose();profileSheet(u)});
  const ctl=pmFromSheet(()=>menueBlatt(u),{card:k,place:(mw,mh)=>{const h=k.offsetHeight,y=Math.max(oben,Math.min(r.top-P.top+(r.height-h)/2,H-h-mh-26));k.style.top=y+'px';k.style.setProperty('--vy',(r.top-P.top+(r.height-h)/2-y)+'px');return {x:Math.min(24,(ph.clientWidth-mw)/2),y:y+h+10}},
    onClose:()=>{k.classList.remove('on');setTimeout(()=>k.remove(),320)}});
  if(!ctl){k.remove();return}k.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>k.classList.add('on')))};

/* ---------- Abgelaufene Nachrichten: verschwinden auf die Minute, der Server räumt auf ---------- */
if(LV){
  setInterval(()=>{if(!registered)return;const t=Date.now();let l=false;
    C.forEach(c=>{if(!c.msgs.some(m=>m.exp&&m.exp<=t))return;l=true;c.msgs=buildList(c);if(cur===c&&shown==='pChat'&&gtab===0){const B=$('cbody'),y=B.scrollTop;renderChat(false);B.scrollTop=y}});
    if(l)renderListIfShown()},15000);
  const raeumen=async()=>{if(!S||!registered||!C.some(c=>c.srv17))return;
    await rpc('purge_expired');const L=((await rpc('my_expired_files'))||[]).map(x=>x.path);if(!L.length)return;
    const r=await fetch(SB.url+'/storage/v1/object/media',{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({prefixes:L})});
    if(r.ok)await rpc('expired_files_done',{p:L})};
  setInterval(()=>raeumen().catch(()=>{}),1800e3);
  let uid='';setInterval(()=>{if(!registered||!S){uid='';return}if(uid===S.uid)return;uid=S.uid;holen().catch(()=>{});setTimeout(()=>raeumen().catch(()=>{}),15000)},1000)}
merken();
})();
