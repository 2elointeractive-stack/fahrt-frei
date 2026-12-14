/* ---------- Gruppen-Einstellungen wie bei WhatsApp (12.12.2026) ----------
   Gruppenbild, Name und Beschreibung oben in den Gruppeninfos (antippen = ändern), Gruppeneinstellungen
   (wer ändert die Info, wer schreibt, wer fügt hinzu), „Gruppeninfo“ beim Gedrückt-halten einer Gruppe,
   Speicher-Anzeige in der Verwaltung. Server: server/supabase-chat-teil13-gruppenbild-speicher.sql.
   Ohne Server (Vorschau chat.html) wirkt alles nur lokal. Lädt nach allen anderen chat-*.js. */
(function(){
const LV=()=>!!window.LIVE;
const PEN='<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const SET='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>';
const INFO='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
// Reiter der Gruppe wählen (0 Chat, 1 Karten, 2 Medien, 3 Infos) – über den Knopf, damit die Linse mitgleitet
const gTab=i=>{const b=$('gseg')&&$('gseg').querySelectorAll('button')[i];if(b)b.click();else{gtab=i;renderChat(true)}};
const rulesOf=c=>c.rules||(c.rules={send:false,info:true,add:false});
const amAdm=c=>typeof amGAdmin==='function'?amGAdmin(c):(c.admins||[]).includes(0)||!!adminMode;
// Server ohne Teil 13: Bild und Einstellungen gehen noch nicht (die App läuft trotzdem)
const srv=c=>!LV()||!!c.srv13;
const canInfo=c=>amAdm(c)||(srv(c)&&!rulesOf(c).info);
const sys=(c,t)=>{if(!LV())push({t:'sys',text:t},c)};
const after=async()=>{if(LV()&&typeof regroup==='function')await regroup();renderList(false);if(cur&&shown==='pChat')renderChat(false)};
const fail=e=>toast(e&&e.offline?'Keine Verbindung':'Ging nicht: '+((e&&e.message)||e));

/* Gruppenbild statt Buchstaben */
const _gav=gav;gav=function(c,s){if(!c||!c.pic)return _gav(c,s);
  return `<span class="av grp pic5" style="--s:${s}px;background:${COL[(c.c||0)%COL.length]}"><img src="${c.pic}" alt="" loading="lazy"></span>`};

/* quadratisch zuschneiden, 320 px JPEG (wie Profilbilder) */
function square(file){return new Promise((res,rej)=>{if(!file)return rej(new Error('Kein Bild'));const u=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{const s=Math.min(img.naturalWidth,img.naturalHeight),n=Math.min(320,s),cv=document.createElement('canvas');cv.width=cv.height=n;
    cv.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,n,n);URL.revokeObjectURL(u);
    cv.toBlob(b=>b?res({blob:b,url:cv.toDataURL('image/jpeg',.85)}):rej(new Error('Bild ging nicht')),'image/jpeg',.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Das ist kein Bild'))};img.src=u})}
async function setPic(c,file){
  try{const {blob,url}=await square(file);
    if(!LV()){c.pic=url;sys(c,'Du hast das Gruppenbild geändert');await after();toast('Gruppenbild gespeichert');return}
    const path='g/'+c.id+'/p'+Date.now()+'.jpg',old=c.picPath;
    const r=await fetch(SB.url+'/storage/v1/object/avatars/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'image/jpeg'},body:blob});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error('Hochladen ging nicht ('+(j.message||r.status)+')')}
    await rpc('group_set_pic',{c:c.id,path});
    if(old&&old!==path)fetch(SB.url+'/storage/v1/object/avatars/'+old,{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token()}}).catch(()=>{});
    await after();toast('Gruppenbild gespeichert')}
  catch(e){fail(e)}}
async function dropPic(c){
  try{if(!LV()){c.pic=null;sys(c,'Du hast das Gruppenbild entfernt');await after();return}
    const old=c.picPath;await rpc('group_set_pic',{c:c.id,path:null});
    if(old)fetch(SB.url+'/storage/v1/object/avatars/'+old,{method:'DELETE',headers:{apikey:SB.key,Authorization:'Bearer '+await token()}}).catch(()=>{});
    await after();toast('Gruppenbild entfernt')}
  catch(e){fail(e)}}
function pickFile(cam,cb){const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.capture='environment';
  i.onchange=()=>i.files[0]&&cb(i.files[0]);i.click()}

/* Blatt: Gruppenbild */
function picSheet(c,from){const ed=canInfo(c)&&srv(c);
  if(!ed){if(c.pic)picView(c.pic,c.name,from);return}
  openSheet(`<div class="prof">${gav(c,96)}<b>Gruppenbild</b><span>${esc(c.name)}</span></div><div class="group glass" style="margin-top:12px">
    ${row('gpPick',I.photo,'b','Foto auswählen','Aus deiner Galerie')}${row('gpCam',I.cam,'b','Foto aufnehmen','')}
    ${c.pic?row('gpDel',I.out,'r','Bild entfernen','Dann stehen wieder die Anfangsbuchstaben da','<span class="chev">›</span>','danger'):''}</div>`,()=>{
    $('gpPick').onclick=()=>{closeSheet();pickFile(false,f=>setPic(c,f))};
    $('gpCam').onclick=()=>{closeSheet();pickFile(true,f=>setPic(c,f))};
    if($('gpDel'))$('gpDel').onclick=()=>confirm2('Gruppenbild entfernen?','Alle sehen dann wieder die Anfangsbuchstaben.','Entfernen',()=>dropPic(c))})}

/* Blatt: Name oder Beschreibung */
function textSheet(c,what){const nm=what==='name',max=nm?60:300,val=nm?c.name:(c.desc||'');
  openSheet(`<div class="stitle">${nm?'Gruppenname':'Gruppenbeschreibung'}</div>
    ${nm?'<input class="inp" id="gtV" maxlength="60" autocomplete="off">':'<textarea class="inp" id="gtV" rows="4" maxlength="300" placeholder="Worum geht es in der Gruppe? Regeln, Treffpunkt, Prüfungstermine …"></textarea>'}
    <div class="gk5cnt"><span id="gtN"></span></div><div class="btns"><button class="btn ghost" id="gtX">Abbrechen</button><button class="btn pri" id="gtGo">Speichern</button></div>`,()=>{
    const v=$('gtV'),n=$('gtN'),go=$('gtGo');v.value=val;
    const upd=()=>{n.textContent=v.value.length+' / '+max;go.disabled=(nm&&!v.value.trim())||v.value.trim()===val.trim()};upd();v.oninput=upd;
    setTimeout(()=>{v.focus();v.setSelectionRange(v.value.length,v.value.length)},350);
    $('gtX').onclick=closeSheet;
    go.onclick=async()=>{const t=v.value.trim();go.disabled=true;
      try{if(LV())await rpc('group_set',{c:c.id,gname:nm?t:c.name,gkind:c.type,gdesc:nm?(c.desc||''):t});
        else{if(nm){c.name=t;sys(c,'Du hast den Gruppennamen in „'+t+'“ geändert')}else{c.desc=t;sys(c,'Du hast die Gruppenbeschreibung geändert')}}
        closeSheet();await after();toast('Gespeichert')}
      catch(e){go.disabled=false;fail(e)}}})}

/* Blatt: Gruppeneinstellungen (nur Gruppen-Admins) */
function rulesSheet(c){const R={...rulesOf(c)};
  if(!srv(c)){openSheet('<div class="stitle">Gruppeneinstellungen</div><div class="stext">Hier legst du fest, wer schreiben darf, wer Name, Bild und Beschreibung ändert und wer Leute hinzufügt. Das geht, sobald der Server dafür eingerichtet ist.</div><button class="btn pri" id="grOk" style="margin-top:14px">OK</button>',()=>{$('grOk').onclick=closeSheet});return}
  const part=(k,t,s)=>`<div class="section">${t}</div>${s?`<div class="gk5h">${s}</div>`:''}<div class="seg in" id="gr_${k}"><div class="lens"></div><button>Alle Mitglieder</button><button>Nur Admins</button></div>`;
  openSheet(`<div class="stitle">Gruppeneinstellungen</div><div class="stext">Nur Gruppen-Admins sehen und ändern das.</div>
    <div class="section">Art der Gruppe</div><div class="chips" id="grArt">${Object.entries(TYPES).map(([k,v])=>`<button data-t="${k}" class="${k===c.type?'on':''}">${v}</button>`).join('')}</div>
    ${part('info','Gruppeninfo ändern','Name, Bild und Beschreibung')}${part('send','Nachrichten senden','Bei „Nur Admins“ lesen alle anderen nur mit – gut für Ankündigungen.')}${part('add','Leute hinzufügen','Mit dem Einladungscode kann trotzdem jeder beitreten, der ihn hat.')}
    <button class="btn pri" id="grGo" style="margin-top:18px">Speichern</button>`,()=>{
    ['info','send','add'].forEach(k=>seg($('gr_'+k),R[k]?1:0,i=>R[k]=i===1));
    let art=c.type;$('grArt').querySelectorAll('button').forEach(b=>b.onclick=()=>{art=b.dataset.t;$('grArt').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});
    $('grGo').onclick=async()=>{const b=$('grGo');b.disabled=true;
      try{if(art!==c.type){if(LV())await rpc('group_set',{c:c.id,gname:c.name,gkind:art,gdesc:c.desc||''});else c.type=art}
        const alt=rulesOf(c);if(['info','send','add'].every(k=>!!R[k]===!!alt[k])){closeSheet();await after();toast('Gespeichert');return}
        if(LV())await rpc('group_rules',{c:c.id,send_adm:R.send,info_adm:R.info,add_adm:R.add});else{c.rules=R;sys(c,'Du hast die Gruppeneinstellungen geändert')}
        closeSheet();await after();toast('Gespeichert')}
      catch(e){b.disabled=false;fail(e)}}})}
const rulesTxt=c=>{const r=rulesOf(c),L=[];if(r.send)L.push('nur Admins schreiben');if(!r.info)L.push('alle ändern die Info');if(r.add)L.push('nur Admins fügen hinzu');return L.length?L.join(' · '):'Alle schreiben · Admins ändern die Info'};

/* Gruppeninfos: Kopf mit Bild, Name, Beschreibung, drei Schnellknöpfe; darunter Einstellungen */
const _ri=renderInfo;renderInfo=function(B){_ri(B);const c=cur;if(!c||!c.grp)return;
  const ed=canInfo(c),adm=amAdm(c),r=rulesOf(c);
  const old=B.querySelector('.ginfo');if(old)old.remove();
  const h=document.createElement('div');h.className='gk5 st';h.style.setProperty('--i',0);
  h.innerHTML=`<button class="gk5p press" id="gkPic" aria-label="${ed?'Gruppenbild ändern':'Gruppenbild ansehen'}">${gav(c,104)}${ed&&srv(c)?`<span class="gk5c">${I.cam}</span>`:''}</button>
    <button class="gk5n" id="gkName"${ed?'':' disabled'}><b>${esc(c.name)}</b>${ed?PEN:''}</button>
    <div class="gk5s">${TYPES[c.type]||'Gruppe'} · ${c.mem.length} ${c.mem.length===1?'Mitglied':'Mitglieder'}</div>
    <div class="gk5a"><button class="glass press" id="gkS">${I.search}<span>Suchen</span></button><button class="glass press" id="gkM">${I.mute}<span>${c.muted?'Ton an':'Stumm'}</span></button><button class="glass press" id="gkI">${I.link}<span>Einladen</span></button></div>
    <button class="gk5d glass" id="gkDesc"${ed?'':' disabled'}><span class="${c.desc?'':'em'}">${c.desc?esc(c.desc):ed?'Gruppenbeschreibung hinzufügen':'Keine Beschreibung'}</span><small>Erstellt am ${esc(c.created||'heute')}</small></button>`;
  B.insertBefore(h,B.firstChild);
  const pv=h.querySelector('#gkPic');pv.onclick=()=>picSheet(c,pv.querySelector('.av'));
  if(ed){$('gkName').onclick=()=>textSheet(c,'name');$('gkDesc').onclick=()=>textSheet(c,'desc')}
  $('gkS').onclick=()=>chatSearch();
  $('gkM').onclick=()=>{const m=$('iMute');if(m)m.click()};
  $('gkI').onclick=()=>{const v=$('iInv');if(v)v.click()};
  // „Gruppeninfo ändern“ steckt jetzt oben im Kopf (Name, Bild, Beschreibung antippen) – nur die Art bleibt dort
  const ie=$('iEdit');if(ie){const s=ie.querySelector('.tx span'),t=ie.querySelector('.tx b');if(t)t.textContent='Art der Gruppe';if(s)s.textContent=TYPES[c.type]||''}
  // Einstellungen
  const g=document.createElement('div');g.className='group glass st';g.style.setProperty('--i',2);
  g.innerHTML=row('gkMed',I.photo,'b','Medien, Links und Dateien','')+row('gkWall',I.edit,'g','Chat-Hintergrund','Farbe, Hintergrund, Schriftgröße')+
    (adm?row('gkRules',SET,'b','Gruppeneinstellungen',srv(c)?rulesTxt(c):'Wer schreibt, wer ändert die Info, wer fügt hinzu'):'');
  const anchor=$('iInv')&&$('iInv').closest('.group');if(anchor)anchor.after(g);else h.after(g);
  $('gkMed').onclick=()=>gTab(2);
  $('gkWall').onclick=()=>chatSettings();
  if($('gkRules'))$('gkRules').onclick=()=>rulesSheet(c);
  // „Nur Admins fügen hinzu“: Knopf für alle anderen weg
  if(r.add&&!adm){const a=$('iAdd');if(a)a.remove()}
  // Infos beginnen oben (vorher blieb die Position des Chats stehen = ganz unten)
  B.scrollTop=0;requestAnimationFrame(()=>B.scrollTop=0)};

/* Gedrückt halten einer Gruppe: „Gruppeninfo“ als erster Eintrag */
const _rm=rowMenu;rowMenu=function(c){_rm(c);if(!c||!c.grp)return;const g=$('sb').querySelector('.group');if(!g||$('rInfo'))return;
  g.insertAdjacentHTML('afterbegin',row('rInfo',INFO,'b','Gruppeninfo','Bild, Name, Mitglieder, Einstellungen'));
  $('rInfo').onclick=()=>{closeSheet();openChat(c.id);setTimeout(()=>gTab(3),60)}};

/* ⋮-Menü der Gruppe: die gleichen Einstellungen wie unter „Infos“ (Gedrückt-halten ist nur die Abkürzung) */
const _cm=chatMenu;chatMenu=function(){_cm();const c=cur;if(!c||!c.grp)return;const sb=$('sb'),g=sb&&sb.querySelector('.group');if(!g||$('mInfo'))return;
  const ed=$('mEd');if(ed)ed.remove();   // altes „Gruppeninfo ändern“ – Name, Bild, Beschreibung stehen jetzt in der Gruppeninfo
  g.insertAdjacentHTML('afterbegin',row('mInfo',INFO,'b','Gruppeninfo',canInfo(c)?'Bild, Name, Beschreibung ändern':'Bild, Beschreibung, Mitglieder')+
    (amAdm(c)?row('mRules',SET,'b','Gruppeneinstellungen','Wer schreibt, wer ändert die Info, wer fügt hinzu'):''));
  $('mInfo').onclick=()=>{closeSheet();gTab(3)};
  if($('mRules'))$('mRules').onclick=()=>{closeSheet();setTimeout(()=>rulesSheet(c),320)}};

/* „Nur Admins schreiben“: Eingabe weg, Hinweis statt dessen */
const _rc=renderChat;renderChat=function(a,u){_rc(a,u);const c=cur;if(!c)return;const ub=$('unblock');if(ub)ub.style.display='';
  if(c.grp&&gtab===0&&rulesOf(c).send&&!amAdm(c)&&!(U[0]&&U[0].teacher)){$('comp').style.display='none';$('blockbar').style.display='';$('blockTx').textContent='Nur Gruppen-Admins können Nachrichten senden.';if(ub)ub.style.display='none'}};

/* ---------- Speicher in der Verwaltung (nur Admin) ---------- */
const LIM={files:1024**3,db:500*1024**2};
const mb=b=>b>=1024**3?(b/1024**3).toFixed(2).replace('.',',')+' GB':b>=1024**2*10?Math.round(b/1024**2)+' MB':b>=1024**2?(b/1024**2).toFixed(1).replace('.',',')+' MB':Math.max(0,Math.round(b/1024))+' KB';
function bar(t,used,lim,sub){const p=Math.min(100,used/lim*100),cl=p<50?'ok':p<80?'mid':'hi';
  return `<div class="us5r"><div class="us5t"><b>${t}</b><span>${mb(used)} von ${mb(lim)}</span></div><div class="us5b ${cl}"><i style="width:${Math.max(1.5,p).toFixed(1)}%"></i></div>${sub?`<small>${sub}</small>`:''}</div>`}
async function drawUsage(){const T=$('tiles');if(!T||(LV()&&typeof isAdm==='function'&&!isAdm()))return;
  let box=$('us5');if(!box){box=document.createElement('div');box.id='us5';box.className='us5 glass';T.after(box)}
  box.innerHTML='<div class="us5h">Speicher des Servers</div><div class="us5w">Wird geladen …</div>';
  let u;
  if(!LV())u={db:38*1024**2,buckets:[{b:'avatars',n:42,bytes:3.1*1024**2},{b:'media',n:318,bytes:131*1024**2}]};   // Beispielzahlen der Vorschau
  else try{u=await rpc('admin_usage',{})}catch(e){box.innerHTML='<div class="us5h">Speicher des Servers</div><div class="us5w">Kommt nach dem Server-Update (Teil 13).</div>';return}
  const all=u.buckets||[],B=k=>all.find(x=>x.b===k)||{n:0,bytes:0},av=B('avatars'),me=B('media');
  const files=all.reduce((s,x)=>s+(+x.bytes||0),0),rest=files-av.bytes-me.bytes;   // alle Ordner zählen (auch „mail“ usw.)
  box.innerHTML='<div class="us5h">Speicher des Servers</div>'+
    bar('Dateien',files,LIM.files,`Fotos, PDFs, Sprache: ${mb(me.bytes)} (${me.n}) · Profil- und Gruppenbilder: ${mb(av.bytes)} (${av.n})`+(rest>0?` · Sonstiges: ${mb(rest)}`:''))+
    bar('Datenbank',u.db,LIM.db,'Konten, Chats, Nachrichten, Karten')+
    '<div class="us5w">Kostenloser Tarif. Die Download-Menge (5 GB im Monat) zeigt nur das Supabase-Dashboard.</div>'}
const _ra=renderAdmin;renderAdmin=function(t){_ra(t);drawUsage()};
})();
