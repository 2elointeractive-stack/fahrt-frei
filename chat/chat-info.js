/* ---------- Gruppeninfo, Mitglieder und Einladen – aufgebaut wie bei WhatsApp (14.12.2026) ----------
   EINE Stelle für alles rund um die Gruppe. Reihenfolge der Gruppeninfo:
     Bild · Name · [Einladen] [Suchen] [Stumm] · Beschreibung
     Lernen (Ansage, Lehrer-Bereich, Aufgaben, Wahl, geteilte Karten)
     Einstellungen (Medien, Hintergrund, Gruppeneinstellungen)
     Mitglieder – antippen = Optionen, „+“ rechts = Kontaktanfrage
     Melden, Verlassen
   Die Zeilen selbst kommen weiter aus ihren Dateien (chat-v4, chat-lernen, chat-gruppe); hier werden sie nur geordnet,
   damit nichts doppelt dasteht. Gruppen-QR: „FFGRUPPE:<Code>“, gescannt in chat-kontakte.js (onQr).
   Kontaktanfrage an Mitglieder: server/supabase-chat-teil16-anfrage-gruppe.sql (request_member). Lädt nach allen anderen chat-*.js. */
(function(){
const LV=!!window.LIVE,KT=window.Kontakte;
const V={
  qr:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.600"/><rect x="14" y="4" width="6" height="6" rx="1.600"/><rect x="4" y="14" width="6" height="6" rx="1.600"/><path d="M14 14h2.500v2.500M20 14v.1M14 20h.1M17.500 20H20v-2.500"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><circle cx="9.500" cy="8" r="3.600"/><path d="M3 19.500c.6-3.600 3-5.400 6.500-5.400 1.600 0 3 .4 4 1.100M18 13.500v6M15 16.500h6"/></svg>',
  warte:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  msg:'<svg viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 3.500V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>',
  gross:'<svg viewBox="0 0 24 24"><path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/></svg>',
  teil:'<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13"/></svg>',
  kopie:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/></svg>'};
const adm=c=>typeof amGAdmin==='function'?amGAdmin(c):(c.admins||[]).includes(0)||!!adminMode;
const fail=e=>toast(e&&e.offline?'Keine Verbindung':/request_member|schema cache/.test(e&&e.message||'')?'Anfragen an Mitglieder gehen, sobald der Server dafür eingerichtet ist':'Ging nicht: '+(e&&e.message||'bitte nochmal'));
const zahl=n=>n+(n===1?' Mitglied':' Mitglieder');
const inGrp=u=>C.some(c=>c.grp&&(c.mem||[]).includes(u));

/* ---------- Kontakt-Stand einer Person: none · out (Anfrage läuft) · in (hat angefragt) · contact ---------- */
const stand=u=>{const p=U[u];return !p||u===0?'ich':p.blocked?'blockiert':p.rel||'none'};
async function anfrage(u){const p=U[u],s=stand(u);eigen++;   // die eigene Zeile zeigt das Ergebnis selbst, kein Neuzeichnen dazwischen
  try{if(s==='none'){const r=await KT.member(u);toast(r==='contact'?p.fn+' und du seid jetzt verbunden':'Anfrage an '+p.fn+' verschickt')}
    else if(s==='in'){await KT.answer(u,true);toast(p.fn+' ist jetzt dein Kontakt')}}
  finally{eigen--}}

/* ---------- Einladen: QR-Code der Gruppe, Teilen, Kontakte direkt hinzufügen ---------- */
const schoen=k=>String(k||'').toUpperCase().replace(/(.{5})(?=.)/,'$1-');
const qrBild=async k=>{const t='FFGRUPPE:'+String(k).toUpperCase();
  if(typeof Android!=='undefined'&&Android.qrSvg)try{const q=Android.qrSvg(t);if(q)return q}catch(e){}
  if(!LV){if(!window.qrSvg)await new Promise(r=>{const s=document.createElement('script');s.src='qr.js';s.onload=s.onerror=r;document.head.append(s)});if(window.qrSvg)return window.qrSvg(t)}
  return ''};
/* Darf ich Leute hinzufügen? (Gruppeneinstellung „nur Admins fügen hinzu“) · Gibt es überhaupt etwas zum Einladen? */
const darfAdd=c=>adm(c)||!(c.rules&&c.rules.add);
const einladbar=c=>!c.nocode||darfAdd(c);
window.inviteSheet=async function(){const c=cur;if(!c||!c.grp)return;
  if(c.nocode){if(darfAdd(c))addMembers();else toast('In diese Gruppe lädt man nicht mit einem Code ein');return}   // ohne Code: nur „Kontakte hinzufügen“
  let k='3f9a2c71b0';
  if(LV)try{k=await rpc('group_code',{c:c.id})}catch(e){fail(e);return}
  if(!k){c.nocode=true;return window.inviteSheet()}
  const zeichne=async()=>{const q=await qrBild(k),darf=darfAdd(c);
    openSheet(`<div class="stitle">Leute einladen</div>
      <div class="kpass gq"><div class="kp-top">${gav(c,40)}<span class="tx"><b>${esc(c.name)}</b><span>${TYPES[c.type]||'Gruppe'} · ${zahl(c.mem.length)}</span></span></div>
        ${q?`<button class="qbox" id="gqB" aria-label="QR-Code groß zeigen">${q}</button>`:''}
        <button class="kcode" id="gqC" aria-label="Code kopieren">${schoen(k)}${V.kopie}</button></div>
      <div class="kpills gqp">${q?`<button class="kpill pri" id="gqG">${V.gross}<span>Groß zeigen</span></button>`:''}<button class="kpill" id="gqT">${V.teil}<span>Teilen</span></button></div>
      <p class="khint">Wer den QR-Code in Fahrt frei scannt, ist sofort in der Gruppe: Chats → + → Gruppe beitreten.</p>
      ${darf||adm(c)?`<div class="group glass" style="margin-top:12px">${darf?row('vAdd',I.grp,'u','Kontakte hinzufügen','Ohne Code, sofort in der Gruppe'):''}${adm(c)?row('vNew',I.link,'b','Neuen Code erzeugen','Der alte QR-Code geht dann nicht mehr'):''}</div>`:''}`,()=>{
      const gross=()=>qrGross(c,k,q);
      if($('gqB'))$('gqB').onclick=gross;if($('gqG'))$('gqG').onclick=gross;
      $('gqC').onclick=()=>{try{navigator.clipboard.writeText(schoen(k))}catch(e){}toast('Code kopiert')};
      $('gqT').onclick=()=>{const t='Komm in meine Gruppe „'+c.name+'“ in Fahrt frei.\nCode: '+schoen(k)+'\n(Chats → + → Gruppe beitreten)';
        if(typeof Android!=='undefined'&&Android.share)Android.share(t);else{try{navigator.clipboard.writeText(t)}catch(e){}toast('Einladung kopiert')}};
      if($('vAdd'))$('vAdd').onclick=addMembers;
      if($('vNew'))$('vNew').onclick=()=>confirm2('Neuen Code erzeugen?','Der alte QR-Code und alle verschickten Einladungen gelten dann nicht mehr. Mitglieder bleiben drin.','Neuer Code',
        ()=>(LV?rpc('renew_group_code',{c:c.id}):Promise.resolve(Math.random().toString(16).slice(2,12).padEnd(10,'0'))).then(x=>{k=x;zeichne();toast('Neuer Code')}).catch(fail))})};
  zeichne()};
/* Ganzer Bildschirm, hell – zum Hochhalten oder für den Beamer */
function qrGross(c,k,q){const v=document.createElement('div');v.className='gqv';v.setAttribute('role','button');
  v.innerHTML=`<b>${esc(c.name)}</b><div class="gqw">${q}</div><span class="gqk">${schoen(k)}</span><small>Fahrt frei → Chats → + → Gruppe beitreten</small>`;
  $('ph').appendChild(v);requestAnimationFrame(()=>v.classList.add('on'));
  const zu=()=>{if(v._z)return;v._z=1;v.classList.remove('on');picView.cur=null;setTimeout(()=>v.remove(),300)};v.onclick=zu;picView.cur=zu}

/* Gescannt: gleich beitreten und die Gruppe öffnen */
window.joinByQr=async function(code){const k=String(code||'').toLowerCase();
  if(!LV){toast('In der App bist du jetzt in der Gruppe');return}
  try{const r=((await rpc('group_by_code',{code:k}))||[])[0];
    if(!r){toast('Dieser QR-Code gilt nicht mehr – frag nach dem neuen');return}
    const vor=new Set(C.map(c=>String(c.id))),id=await rpc('join_group2',{code:k});closeSheet();gtab=0;await regroup(id);
    toast(vor.has(String(id))?'Du bist schon in „'+(r.name||'der Gruppe')+'“':'Willkommen in „'+(r.name||'der Gruppe')+'“')}
  catch(e){fail(e)}};

/* „Gruppe beitreten“: Scannen steht oben, Eintippen darunter */
if(LV){const _js=window.joinSheet;window.joinSheet=joinSheet=function(pre){_js(pre);if(pre)return;const t=document.querySelector('#sb .stext');if(!t)return;
  t.outerHTML=`<button class="kscan" id="jScan" style="margin-top:10px"><span class="vf"><i></i><i></i><i></i><i></i><span class="ln"></span></span><b>QR-Code scannen</b><span>Du bist dann sofort in der Gruppe</span></button><div class="kor"><span>oder Code eintippen</span></div>`;
  $('jScan').onclick=()=>KT.scan()};
  const _ns=newSheet;newSheet=function(){_ns();const s=$('nJ')&&$('nJ').querySelector('.tx span');if(s)s.textContent='QR-Code scannen oder Code eingeben'}}

/* ---------- Mitglieder-Liste ---------- */
const rang=(c,u)=>{if(u===0)return 0;const r=window.rolesOf?rolesOf(c,u):[];return r.includes('l')?1:r.some(x=>x.startsWith('ks'))?2:r.includes('admin')?3:4};
const sortiert=c=>c.mem.filter(u=>U[u]).sort((a,b)=>rang(c,a)-rang(c,b)||name(a).localeCompare(name(b),'de'));
const KN={none:['plus','Kontaktanfrage schicken'],out:['warte','Anfrage läuft'],in:['ok','Anfrage annehmen']};
function zeile(c,u){const p=U[u],s=stand(u),r=window.rolesOf?rolesOf(c,u):[],kn=KN[s],d=document.createElement('div');d.className='mz';d.dataset.n=name(u).toLowerCase();
  d.innerHTML=`<button class="mem">${av(u,42)}<span class="tx"><b><span class="nm4">${esc(u===0?'Du':name(u))}</span></b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}</span></span>${r.length&&window.rolleChip?`<span class="mr">${rolleChip(r[0])}</span>`:''}</button>${kn?`<button class="mk ${s}" aria-label="${kn[1]}: ${esc(p.fn)}">${V[kn[0]]}</button>`:''}`;
  if(u!==0)longPress(d.querySelector('.mem'),()=>memberSheet(u),()=>memberSheet(u));else d.querySelector('.mem').classList.add('ich');
  const b=d.querySelector('.mk');if(b)b.onclick=()=>{if(s==='out'){memberSheet(u);return}b.disabled=true;
    anfrage(u).then(()=>{b.className='mk fertig';b.innerHTML=V[stand(u)==='contact'?'ok':'warte'];setTimeout(()=>{if(b.isConnected)d.replaceWith(zeile(c,u));zaehl(c)},900)}).catch(e=>{b.disabled=false;fail(e)})};
  return d}
const offen=c=>c.mem.filter(u=>U[u]&&stand(u)==='none'&&!U[u].ban&&!U[u].pend);
function zaehl(c){const a=$('mzAlle');if(a&&cur===c){const n=offen(c).length;if(n<2)a.remove();else a.querySelector('.tx span').textContent=n+' Anfragen auf einmal'}}
const ZEIG=10;let alleAuf='';
function mitglieder(c){const L=sortiert(c),f=document.createDocumentFragment(),k=document.createElement('div');k.className='section mkopf';
  k.innerHTML=`<span>${zahl(c.mem.length)}</span>${L.length>7?`<button id="mzS" aria-label="Mitglied suchen">${I.search}</button>`:''}`;f.append(k);
  const s=document.createElement('label');s.className='search glass mzs';s.hidden=true;s.innerHTML=I.search+'<input id="mzQ" placeholder="Mitglied suchen" autocomplete="off">';f.append(s);
  const g=document.createElement('div');g.className='group glass mzg';f.append(g);
  if(offen(c).length>1){const t=document.createElement('template');t.innerHTML=row('mzAlle',V.plus,'b','Alle als Kontakt hinzufügen',offen(c).length+' Anfragen auf einmal');g.append(t.content);
    g.firstChild.onclick=()=>alleFragen(c)}
  const auf=alleAuf===String(c.id)||L.length<=ZEIG+2;
  L.forEach((u,i)=>{const z=zeile(c,u);if(!auf&&i>=ZEIG)z.classList.add('mehr');g.append(z)});
  if(!auf){const m=document.createElement('button');m.className='mzm';m.textContent='Alle '+L.length+' ansehen';m.onclick=()=>{alleAuf=String(c.id);g.querySelectorAll('.mehr').forEach((z,i)=>{z.classList.remove('mehr');z.style.setProperty('--i',Math.min(i,10));z.classList.add('neu')});m.remove()};g.append(m)}
  const such=k.querySelector('#mzS');if(such)such.onclick=()=>{s.hidden=!s.hidden;const i=s.querySelector('input');if(!s.hidden)i.focus();else{i.value='';i.oninput()}};
  s.querySelector('input').oninput=e=>{const q=s.querySelector('input').value.trim().toLowerCase();g.classList.toggle('sucht',!!q);
    g.querySelectorAll('.mz').forEach(z=>z.hidden=!!q&&!z.dataset.n.includes(q))};
  return f}
/* Alle ohne Kontakt anfragen (der Server lässt 30 pro Stunde zu) */
function alleFragen(c){const L=offen(c);confirm2('Allen eine Anfrage schicken?',L.length+' Leute aus „'+c.name+'“ bekommen eine Kontaktanfrage von dir.','Anfragen schicken',async()=>{let n=0;
  for(const u of L.slice(0,30))try{await KT.member(u,true);n++}catch(e){if(!n){fail(e);return}break}
  await KT.refresh();if(cur===c&&gtab===3)neu(c);toast(n===1?'1 Anfrage verschickt':n+' Anfragen verschickt')});$('cY').className='btn pri'}
/* Infos neu zeichnen, ohne nach oben zu springen */
function neu(c){if(!c||!c.grp||cur!==c||shown!=='pChat'||gtab!==3||eigen)return;const B=$('cbody'),y=B.scrollTop,q=$('mzQ')&&$('mzQ').value;if(q||document.activeElement===$('mzQ'))return;   // nicht mitten in die Suche
  halt=y;B.classList.add('ruhig');renderChat(false);B.scrollTop=y;requestAnimationFrame(()=>{B.scrollTop=y;halt=null});clearTimeout(ruhT);ruhT=setTimeout(()=>B.classList.remove('ruhig'),900)}
let halt=null,eigen=0,ruhT=0;window.infoNeu=neu;

/* ---------- Gruppeninfo ordnen ---------- */
const _ri=renderInfo;renderInfo=function(B){const y=halt;_ri(B);const c=cur;if(!c||!c.grp)return;
  const weg=e=>e&&e.remove(),nimm=id=>{const e=$(id);if(e)e.remove();return e};
  // Kopf: drei Schnellknöpfe, jeder nur hier
  const stumm=$('iMute')&&$('iMute').onclick,inv=$('gkI'),leiste=B.querySelector('.gk5a');
  if(inv&&!einladbar(c))inv.remove();
  else if(inv){inv.innerHTML=(c.nocode?I.grp:V.qr)+'<span>'+(c.nocode?'Hinzufügen':'Einladen')+'</span>';inv.onclick=()=>inviteSheet();leiste.prepend(inv)}
  if($('gkM'))$('gkM').onclick=stumm;
  // Zeilen einsammeln
  const lern=[nimm('iAnn'),nimm('lbI'),...[...B.querySelectorAll('[id^="tkI"]')].map(e=>(e.remove(),e)),nimm('whI')].filter(Boolean);
  const ein=[nimm('gkMed'),nimm('gkWall'),nimm('gkRules')].filter(Boolean);
  const prog=B.querySelector('.prog4'),woche=B.querySelector('.lern'),kopf=B.querySelector('.gk5');
  weg(prog);weg(woche);
  // alles, was jetzt doppelt wäre (Einladen, Stumm, Art, alte Mitglieder-Blöcke, untere Knöpfe), fällt weg
  [...B.children].forEach(e=>{if(e!==kopf&&(e.matches('.group,.section,.btns,.ginfo')))e.remove()});
  let i=1;const box=L=>{if(!L.length)return;const g=document.createElement('div');g.className='group glass st gi';g.style.setProperty('--i',i++);g.append(...L);B.append(g)};
  if(prog)B.append(prog);
  box(lern);box(ein);
  B.append(mitglieder(c));
  if(woche)B.append(woche);
  const t=document.createElement('template');t.innerHTML=row('iRep',I.flag,'b','Gruppe melden','')+row('iOut',I.out,'r','Gruppe verlassen','','<span class="chev">›</span>','danger');
  const e=[...t.content.children];box(e);e[0].onclick=()=>reportSheet(null,c.name);e[1].onclick=()=>leaveGroup();
  if(y!==null&&y!==undefined)requestAnimationFrame(()=>B.scrollTop=y)};

/* ---------- ⋮-Menü der Gruppe: nur Abkürzungen, alles Weitere steht in der Gruppeninfo ---------- */
const _cm=chatMenu;chatMenu=function(){const c=cur;if(!c||!c.grp)return _cm();
  openSheet(`<div class="prof">${gav(c,72)}<b>${esc(c.name)}</b><span>${TYPES[c.type]||'Gruppe'} · ${zahl(c.mem.length)}</span></div>
    <div class="group glass" style="margin-top:14px">${row('mInfo',I.grp,'u','Gruppeninfo','Mitglieder, Medien, Einstellungen')}${!einladbar(c)?'':c.nocode?row('mInv',I.grp,'u','Leute hinzufügen','Aus deinen Kontakten'):row('mInv',V.qr,'','Leute einladen','QR-Code zeigen oder teilen')}${row('mMute',I.mute,'g','Stummschalten','')}</div>`,()=>{
    $('mInfo').onclick=()=>{closeSheet();const b=$('gseg').querySelectorAll('button')[3];if(b)b.click()};
    if($('mInv'))$('mInv').onclick=()=>inviteSheet()})};

/* ---------- Mitglied antippen: Optionen ---------- */
const KA={none:['plus','Als Kontakt hinzufügen'],out:['warte','Anfrage läuft'],in:['ok','Anfrage annehmen'],contact:['ok','Kontakt']};
const schnell=(u,s)=>`<div class="gk5a mq">${s==='blockiert'?'':`<button class="glass press" id="mqM">${V.msg}<span>Nachricht</span></button>`}${KA[s]?`<button class="glass press ${s}" id="mqK">${V[KA[s][0]]}<span>${KA[s][1]}</span></button>`:''}</div>`;
function schnellAn(u,s,danach){if($('mqM'))$('mqM').onclick=()=>startDm(u);const b=$('mqK');if(!b)return;
  if(s==='contact'){b.disabled=true;return}
  b.onclick=()=>{if(s==='out'){confirm2('Anfrage zurückziehen?',U[u].fn+' sieht deine Anfrage dann nicht mehr.','Zurückziehen',()=>KT.withdraw(u).then(()=>{toast('Anfrage zurückgezogen');danach()}).catch(fail));return}
    b.disabled=true;anfrage(u).then(()=>{const n=stand(u),k=KA[n]||KA.out;b.className='glass press fertig';b.innerHTML=V[k[0]]+'<span>'+(n==='contact'?'Verbunden':'Gesendet')+'</span>';danach(true)}).catch(e=>{b.disabled=false;fail(e)})}}
const _ms=memberSheet;memberSheet=function(u){const c=cur,p=U[u];if(!c||!p||u===0)return;_ms(u,adm(c));
  const s=stand(u),sb=$('sb'),pf=sb.querySelector('.prof'),a=sb.querySelector('.group'),m=$('mMsg');if(!pf||!a)return;if(m)m.remove();
  const z=pf.querySelector('span:not(.av):not(.av *):not(.ro4)');if(z)z.textContent=dotOf(u)[0]+(p.msg?' · '+p.msg:'');
  // „Rollen vergeben“ enthält auch den Gruppen-Admin
  if($('mRo')&&$('mAdm'))$('mAdm').remove();
  pf.insertAdjacentHTML('afterend',schnell(u,s));schnellAn(u,s,()=>neu(c));
  if(!a.children.length)a.remove();
  sb.insertAdjacentHTML('beforeend',`<div class="group glass" style="margin-top:12px">${row('mBl',I.block,'r',p.blocked?'Nicht mehr blockieren':'Blockieren','','<span class="chev">›</span>','danger')}${row('mRe',I.flag,'b','Melden','Geht an den Admin der App')}</div>`);
  $('mBl').onclick=()=>blockieren(u,()=>neu(c));$('mRe').onclick=()=>reportSheet(u,null)};
function blockieren(u,danach){const p=U[u];
  if(p.blocked){closeSheet();if(LV)setBlock(u,false);else delete p.blocked;setTimeout(danach,700);return}
  confirm2(p.fn+' blockieren?','Ihr könnt euch nicht mehr schreiben. '+p.fn+' bekommt keine Nachricht darüber.','Blockieren',()=>KT.block(u).then(()=>{toast(p.fn+' blockiert');danach()}).catch(fail))}

/* ---------- Gedrückt halten ----------
   Nachricht → Menü → „Auswählen“: mehrere Nachrichten zusammen kopieren, weiterleiten, löschen.
   Foto, Datei oder Sprachnachricht unter „Medien“ → im Chat zeigen, weiterleiten, löschen.
   (Chat in der Liste → Schnellansicht: chat-liste.js, Mitglied → Optionen: oben) */
const HK='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M8 12.200l2.800 2.800L16 9.500"/></svg>';
let SEL=null;
const gewaehlt=()=>SEL?SEL.c.msgs.filter(m=>SEL.ids.has(m.id)):[];
function markiere(){const n=SEL.ids.size;$('cbody').querySelectorAll('.m[data-id]').forEach(w=>w.classList.toggle('gew',SEL.ids.has(+w.dataset.id)));
  const L=gewaehlt(),b=$('wbar');b.querySelector('b').textContent=n+' ausgewählt';$('wKop').hidden=!L.some(m=>m.t==='text'&&!m.del);$('wFwd').hidden=L.some(m=>m.del||m.t==='ann')}
function waehlen(m){wahlAus();emo(false);SEL={c:cur,ids:new Set([m.id])};const b=document.createElement('div');b.id='wbar';b.className='wbar';
  b.innerHTML=`<button id="wX" aria-label="Auswahl beenden">${I.x}</button><b></b><button id="wKop" aria-label="Kopieren">${I.copy}</button><button id="wFwd" aria-label="Weiterleiten">${I.fwd}</button><button id="wDel" class="r" aria-label="Löschen">${I.trash}</button>`;
  b.style.height=$('chatBox').querySelector('.chead').offsetHeight+'px';$('chatBox').append(b);$('chatBox').classList.add('waehlt');requestAnimationFrame(()=>b.classList.add('on'));
  $('wX').onclick=wahlAus;
  $('wKop').onclick=()=>{const t=gewaehlt().filter(x=>x.t==='text'&&!x.del);navigator.clipboard?.writeText(t.map(x=>t.length>1?(x.f===0?name(0):(U[x.f]||{}).fn||'?')+': '+x.text:x.text).join('\n')).catch(()=>{});toast(t.length>1?t.length+' Nachrichten kopiert':'Kopiert');wahlAus()};
  // Weiterleiten und Löschen laufen über dieselben Blätter wie bei einer einzelnen Nachricht – eine Stelle für alle Nachrichtenarten
  $('wFwd').onclick=()=>{const L=gewaehlt();if(!L.length)return;fwdSheet(L[0]);document.querySelectorAll('#sb [data-c]').forEach(z=>{z.onclick=()=>{const id=z.dataset.c;wahlAus();
    L.forEach(x=>{fwdSheet(x);const k=document.querySelector('#sb [data-c="'+id+'"]');if(k)k.click()});toast(L.length>1?L.length+' Nachrichten weitergeleitet':'Weitergeleitet')}})};
  $('wDel').onclick=()=>{const L=gewaehlt();if(!L.length)return;const alle=L.every(x=>x.f===0&&!x.del&&x.id<1e12);
    const tu=alle=>{wahlAus();L.forEach(x=>loesche(x,alle))};
    frage((L.length===1?'Nachricht':L.length+' Nachrichten')+' löschen?','',[...(alle?[['Für alle löschen',()=>tu(true),1]]:[]),['Für mich löschen',()=>tu(false),1]])};
  markiere()}
function wahlAus(){if(!SEL)return false;SEL=null;const b=$('wbar');if(b){b.id='';b.classList.remove('on');setTimeout(()=>b.remove(),260)}$('chatBox').classList.remove('waehlt');$('cbody').querySelectorAll('.gew').forEach(w=>w.classList.remove('gew'));return true}
window.wahlAus=wahlAus;
// Solange ausgewählt wird, zählt ein Tipp nur als Auswahl (kein Menü, kein Antworten, keine Karte öffnen)
['pointerdown','pointerup','contextmenu','dblclick','click'].forEach(t=>$('cbody').addEventListener(t,e=>{if(!SEL)return;e.stopPropagation();if(t==='contextmenu'||t==='click')e.preventDefault();
  if(t!=='click')return;const w=e.target.closest('.m[data-id]');if(!w)return;const id=+w.dataset.id;SEL.ids.has(id)?SEL.ids.delete(id):SEL.ids.add(id);SEL.ids.size?markiere():wahlAus()},true));
const _rc=renderChat;renderChat=function(...a){if(SEL&&(cur!==SEL.c||gtab!==0))wahlAus();const r=_rc.apply(this,a);if(SEL)markiere();return r};
const _el=msgEl;msgEl=function(m,...a){const w=_el(m,...a);if(SEL&&SEL.ids.has(m.id))w.classList.add('gew');return w};
const _ci=window.ctxItems;window.ctxItems=(items,m)=>{if(_ci)_ci(items,m);if(m.id&&m.id<1e12){const i=items.findIndex(x=>x[0]==='Löschen');items.splice(i<0?items.length:i,0,['Auswählen',HK,()=>waehlen(m)])}};
// Medien-Reiter: der Klick nach dem Halten wird geschluckt, sonst springt die Ansicht weg
function halten(el,fn){let t,lp=false,x,y;el.addEventListener('pointerdown',e=>{lp=false;x=e.clientX;y=e.clientY;t=setTimeout(()=>{lp=true;if(navigator.vibrate)navigator.vibrate(12);fn()},450)});
  el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>8)clearTimeout(t)});['pointerup','pointercancel','pointerleave'].forEach(v=>el.addEventListener(v,()=>clearTimeout(t)));
  el.addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(t);if(!lp){lp=true;fn()}});el.addEventListener('click',e=>{if(lp){lp=false;e.preventDefault();e.stopImmediatePropagation()}},true)}
const _rm=renderMedia;renderMedia=function(B){_rm(B);const c=cur;B.querySelectorAll('[data-j]').forEach(b=>halten(b,()=>{const m=c.msgs.find(x=>String(x.id)===b.dataset.j);if(!m)return;
  openSheet(`<div class="prof"><b>${m.t==='photo'?'Foto':m.t==='voice'?'Sprachnachricht':esc(m.text||'Datei')}</b><span>${m.f===0?'Du':esc((U[m.f]||{}).fn||'')} · ${m.time||''}</span></div><div class="group glass" style="margin-top:12px">${row('hzC',V.msg,'b','Im Chat zeigen','')}${row('hzF',I.fwd,'u','Weiterleiten','')}${row('hzD',I.trash,'r','Löschen','','<span class="chev">›</span>','danger')}</div>`,()=>{
    $('hzC').onclick=()=>{closeSheet();$('gseg').querySelectorAll('button')[0].click();setTimeout(()=>jump(m.id),350)};
    $('hzF').onclick=()=>fwdSheet(m);$('hzD').onclick=()=>delSheet(m)})}))};

/* Profil (Chat zu zweit): dieselben Knöpfe oben */
const _ps=profileSheet;profileSheet=function(u){_ps(u);const p=U[u],sb=$('sb'),pf=sb.querySelector('.prof');if(!p||!pf||!inGrp(u)||['contact','blockiert'].includes(stand(u)))return;
  const m=$('pMsg');if(m)m.remove();const s=stand(u);pf.insertAdjacentHTML('afterend',schnell(u,s));schnellAn(u,s,()=>{})};
})();
