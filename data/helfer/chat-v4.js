/* Chat v4 – Feinschliff aus den Vorschauen chat-neu.html und rollen-neu.html (abgenommen 09.12.2026).
   Baut nichts neu, sondern ergänzt die fertigen Seiten:
   · Übersicht: Art der Gruppe als Abzeichen, drehender Ring für „lernt gerade“
   · Gruppen-Chat: Rollen-Symbol am Namen, Ansagen (hervorgehoben, angeheftet), Knöpfe im Kartenstapel
   · Gruppeninfo: Fortschritt der geteilten Karten, Mitglieder nach Rollen, Rollen vergeben (Lehrer)
   Rollen und Rechte prüft der Server (server/supabase-chat-teil6-rollen.sql). */
(function(){
const LIVE=typeof rpc==='function';
const lern=u=>!!(U[u]&&U[u].focusing);

/* ---------- Rollen ---------- */
const IC={
  l:'<svg viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.2 9 2.2 12 0v-5M22 9v5"/></svg>',
  ks:'<svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/></svg>',
  admin:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/></svg>',
  material:'<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  pate:'<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/></svg>',
  clown:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2M9 9.5v.5M15 9.5v.5"/></svg>',
  neu:'<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>',
  mega:'<svg viewBox="0 0 24 24"><path d="M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6"/></svg>'};
const RN={l:'Lehrer',ks1:'Klassensprecher 1',ks2:'Klassensprecher 2',admin:'Gruppen-Admin',material:'Material',pate:'Lernpate',clown:'Klassenclown',neu:'Neu dabei'};
const SH={l:'Lehrer',ks1:'KS 1',ks2:'KS 2',admin:'Admin',material:'Material',pate:'Lernpate',clown:'Clown',neu:'Neu'};
const ORD=['l','ks1','ks2','admin','material','pate','clown','neu'];
const cls=r=>r.startsWith('ks')?'ks':r;
const chip=(r,txt=true)=>`<span class="ro4 ${cls(r)}${txt?'':' only'}" title="${RN[r]}">${IC[cls(r)]}${txt?SH[r]:''}</span>`;
// Lehrer-Rechte gibt es nur in Klassen- und Lehrgangs-Gruppen (Teil 26, teach_group). In Lerngruppen und Chats zu zweit
// ist eine Lehrkraft ein normales Mitglied. tchIn(c,u): Person u zählt in Gruppe c als Lehrer.
function teachGrp(c){return !!c&&!!c.grp&&['klasse','ausb','kurs'].includes(c.type)}
function tchIn(c,u){return !!U[u]&&!!U[u].teacher&&teachGrp(c)}
function rolesOf(c,u){const p=U[u];if(!c||!c.grp||!p)return [];const ex=(c.roles&&c.roles[u])||[],r=[],t=tchIn(c,u);
  if(t)r.push('l');['ks1','ks2'].forEach(k=>ex.includes(k)&&r.push(k));
  if((c.admins||[]).includes(u)&&!t)r.push('admin');['material','pate','clown'].forEach(k=>ex.includes(k)&&r.push(k));
  // „Neu dabei“: 7 Tage nach dem Beitritt – nicht für alle, die beim Gründen schon dabei waren
  const j=c.joinedAt&&c.joinedAt[u];if(j&&Date.now()-j<7*864e5&&c.createdAt&&j-c.createdAt>864e5)r.push('neu');
  return r}
// Eigene Lehrer-Rechte in Gruppe c: mit Server-Teil 26 liefert der Server je Gruppe i_teach (eine Quelle, = is_gteacher);
// ohne ihn dieselbe Regel hier: App-Admin überall, Lehrkraft nur als Mitglied einer Klassen-/Lehrgangs-Gruppe
const amTeacher=c=>!!c&&!!U[0]&&(typeof c.iTeach==='boolean'?c.iTeach:(U[0].admin||(tchIn(c,0)&&c.mem.includes(0))));
const canAnn=c=>!!c&&c.grp&&(amTeacher(c)||(c.admins||[]).includes(0)||((c.roles&&c.roles[0])||[]).some(r=>r==='ks1'||r==='ks2'));
window.rolesOf=rolesOf;window.rolleChip=chip;window.teachGrp=teachGrp;window.tchIn=tchIn;window.amTeacher=amTeacher;   // für chat.js, chat-regal.js, chat-gruppe.js, chat-lernen.js

/* 1) Übersicht: Art der Gruppe als kleines Abzeichen neben dem Namen, drehender Ring für Lernende */
const _rl=renderList;renderList=function(anim){_rl(anim);
  document.querySelectorAll('#l3body .gcard .r1 .tx').forEach(tx=>{const b=tx.querySelector('b'),s=tx.querySelector('small');if(!b||!s||b.querySelector('.tg4'))return;
    const p=s.textContent.split(' · ');if(p.length<2)return;
    b.innerHTML=`<span class="nm4">${b.innerHTML}</span><span class="tg4">${esc(p[0])}</span>`;s.textContent=p.slice(1).join(' · ')});
};

/* 2) Gruppen-Chat: Rollen-Symbol am Namen; Ansagen als eigene, hervorgehobene Karte */
const _me=msgEl;msgEl=function(m,prev,next,delay){
  if(m.t==='ann'){const w=document.createElement('div');w.className='m ann4w';w.dataset.id=m.id;
    if(delay>=0)w.style.animationDelay=delay*35+'ms';else w.style.animation='none';
    const r=rolesOf(cur,m.f).find(x=>x==='l'||x.startsWith('ks')||x==='admin'),who=m.f===0?'Du':esc((U[m.f]||{}).fn||'?');
    w.innerHTML=`<div class="ann4 glass"><div class="h">${IC.mega}Ansage${r?' · '+RN[r]:''}</div><p>${esc(m.text)}</p><small>${who} · ${m.time||''}${cur&&cur.pin===m.id?' · angeheftet':''}</small></div>`;
    return w}
  const w=_me(m,prev,next,delay);
  if(cur&&cur.grp&&m.f!==0&&!m.d&&m.t!=='sys'){const f=w.querySelector('.from');
    if(f){const sm=f.querySelector('small');if(sm)sm.remove();const r=rolesOf(cur,m.f)[0];
      if(r)f.insertAdjacentHTML('beforeend',chip(r,r==='l'||r.startsWith('ks')))}}
  return w};
const _pv=preview;preview=function(m){return m&&m.t==='ann'&&!m.del?'Ansage · '+m.text:_pv(m)};

/* 3) Kartenstapel: Knöpfe in die Karte – wie bei der einzelnen Karte */
const _dk=deckHTML;deckHTML=function(m,mine){const t=document.createElement('div');t.innerHTML=_dk(m,mine);
  const bar=t.querySelector('.deckm>.bar'),k=t.querySelector('.deckm .kc.mini');if(bar&&k){bar.classList.add('in4');k.appendChild(bar)}
  return t.innerHTML};

/* 4) Gruppeninfo: Fortschritt der geteilten Karten, Mitglieder nach Rollen, Ansage machen */
function memBtn(c,u){const p=U[u];const b=document.createElement('button');b.className='mem'+(lern(u)?' lrn4':'');
  b.innerHTML=`${av(u,40)}<span class="tx"><b><span class="nm4">${esc(u===0?name(0)+' (du)':name(u))}</span>${rolesOf(c,u).filter(r=>r!=='l').map(r=>chip(r)).join('')}</b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}</span></span>`;
  b.onclick=()=>u!==0&&memberSheet(u);return b}
const _ri=renderInfo;renderInfo=function(B){_ri(B);const c=cur;if(!c||!c.grp)return;
  const ids=groupCards(c);if(ids.length){const n=ids.filter(i=>saved.has(i)).length,p=Math.round(n/ids.length*100);
    const g=B.querySelector('.ginfo');const d=document.createElement('div');d.className='prog4 glass st';d.style.setProperty('--i',1);
    d.innerHTML=`<div class="t"><b>Geteilte Karten</b><span>${n===ids.length?'✓ alle gespeichert':n+' von '+ids.length+' gespeichert'}</span></div><div class="bar4"><i></i></div>`;
    B.insertBefore(d,g?g.nextSibling:B.firstChild);setTimeout(()=>d.querySelector('i').style.width=p+'%',180)}
  if(LIVE&&canAnn(c)){const iv=$('iInv');if(iv&&!$('iAnn')){iv.insertAdjacentHTML('beforebegin',row('iAnn',IC.mega,'b','Ansage machen','Hervorgehoben und oben angeheftet'));$('iAnn').onclick=annSheet}}
  // Mitglieder nach Rollen: Lehrer · Klassensprecher · Mitglieder (neu aufgebaut, gleiche Bedienung)
  const M=$('iMem');if(!M)return;const cap=M.previousElementSibling;
  const rk=u=>{const r=rolesOf(c,u);return r.length?ORD.indexOf(r[0]):99};
  const all=c.mem.filter(u=>U[u]).sort((a,b)=>rk(a)-rk(b)||name(a).localeCompare(name(b),'de'));
  const T=all.filter(u=>tchIn(c,u)),K=all.filter(u=>!tchIn(c,u)&&rolesOf(c,u).some(r=>r.startsWith('ks'))),R=all.filter(u=>!T.includes(u)&&!K.includes(u));
  const frag=document.createDocumentFragment();
  [[T.length===1?'Lehrer':'Lehrer · '+T.length,T],['Klassensprecher'+(c.type==='klasse'?' · '+K.length+' von 2':''),K],['Mitglieder · '+R.length,R]].forEach(([t,L])=>{if(!L.length)return;
    const s=document.createElement('div');s.className='section';s.textContent=t;const g=document.createElement('div');g.className='group glass';
    L.forEach(u=>g.appendChild(memBtn(c,u)));frag.appendChild(s);frag.appendChild(g)});
  if(cap&&cap.classList.contains('section'))cap.remove();M.replaceWith(frag)};

/* 5) Ansage machen (Lehrer, Klassensprecher, Gruppen-Admins) */
function annSheet(){const c=cur;openSheet('<div class="stitle">Ansage machen</div><div class="stext">Erscheint hervorgehoben im Chat und wird oben angeheftet.</div><textarea class="inp" id="anT" rows="3" maxlength="1000" placeholder="z. B. Morgen 8:30 Raum 204 – Wortlaut Zugmeldungen mitbringen"></textarea><button class="btn pri" id="anGo" style="margin-top:14px" disabled>Ansage schicken</button>',()=>{
  $('anT').oninput=()=>$('anGo').disabled=!$('anT').value.trim();setTimeout(()=>$('anT').focus(),300);
  $('anGo').onclick=async()=>{const g=$('anGo');busy(g,true,'Schicke …');try{await rpc('post_ann',{c:c.id,txt:$('anT').value.trim()});closeSheet();gtab=0;await regroup(c.id);toast('Ansage ist raus')}
    catch(e){busy(g,false);toast(/Ansagen/.test(e.message)?'Ansagen machen Lehrer, Klassensprecher und Admins':'Ging nicht: '+e.message)}}})}

/* 6) Mitglied antippen: Rollen anzeigen; als Lehrer „Rollen vergeben“ */
if(LIVE){const _ms=memberSheet;memberSheet=function(u){_ms(u);const c=cur;if(!c||!c.grp)return;
  const r=rolesOf(c,u);const pf=document.querySelector('#sb .prof');if(pf&&r.length)pf.insertAdjacentHTML('beforeend',`<div class="cur4">${r.map(x=>chip(x)).join('')}</div>`);
  const g=document.querySelector('#sb .group');if(amTeacher(c)&&!tchIn(c,u)&&g&&!$('mRo')){g.insertAdjacentHTML('afterbegin',row('mRo',IC.ks,'b','Rollen vergeben','Klassensprecher, Material, Lernpate …'));$('mRo').onclick=()=>roleSheet(u)}}}

function roleSheet(u){const c=cur,p=U[u];const ex=()=>(c.roles&&c.roles[u])||[];
  let ks=ex().includes('ks1')?1:ex().includes('ks2')?2:0,more=ex().filter(x=>x==='material'||x==='pate'||x==='clown'),adm=(c.admins||[]).includes(u);
  const holder=n=>c.mem.find(x=>x!==u&&((c.roles&&c.roles[x])||[]).includes('ks'+n));
  const ksLbl=n=>'KS '+n+(holder(n)!==undefined?' · '+esc(U[holder(n)].fn):'');
  const sw=(k,t,s,on)=>`<div class="row"><span class="ic ro4i ${k}">${IC[k]}</span><span class="tx"><b>${t}</b><span>${s}</span></span><span class="tog ${on?'on':''}" data-k="${k}"></span></div>`;
  const cur4=()=>{const r=rolesOf(c,u);$('ro4cur').innerHTML=r.map(x=>chip(x)).join('')||'<span class="hint" style="margin:0">Keine Rolle</span>'};
  openSheet(`<div class="prof">${av(u,64)}<b>${esc(name(u))}</b><div class="cur4" id="ro4cur"></div></div>
    ${c.type==='klasse'?`<div class="section">Klassensprecher</div><div class="seg in" id="ksSeg"><div class="lens"></div><button>Keine</button><button>${ksLbl(1)}</button><button>${ksLbl(2)}</button></div><div class="hint">Je Platz eine Person. Wer den Platz hatte, verliert ihn.</div>`:'<div class="hint" style="margin-top:12px">Klassensprecher gibt es nur in Gruppen der Art „Klasse“.</div>'}
    <div class="section">Weitere Rollen</div><div class="group glass">${sw('admin','Gruppen-Admin','Einladen, umbenennen, entfernen',adm)}${sw('material','Material','Karten und Dateien ordnen, anheften',more.includes('material'))}${sw('pate','Lernpate','„Frag mich gern“ – ohne Extra-Rechte',more.includes('pate'))}${sw('clown','Klassenclown','Nur zum Spaß – ohne Extra-Rechte',more.includes('clown'))}</div>`,()=>{
    cur4();
    const save=async(undo,msg)=>{try{await rpc('group_set_roles',{c:c.id,u:uu(u),ks,more,adm});await regroup();cur4();toast(msg)}catch(e){undo();toast(/Lehrer/.test(e.message)?'Rollen vergibt nur der Lehrer der Gruppe':'Ging nicht: '+e.message)}};
    if($('ksSeg'))seg($('ksSeg'),ks,i=>{const old=ks;ks=i;save(()=>{ks=old;roleSheet(u)},i?p.fn+' ist jetzt Klassensprecher '+i:p.fn+' ist kein Klassensprecher mehr').then(()=>{const bs=$('ksSeg')&&$('ksSeg').querySelectorAll('button');if(bs){bs[1].innerHTML=ksLbl(1);bs[2].innerHTML=ksLbl(2)}})});
    document.querySelectorAll('#sb .tog[data-k]').forEach(t=>t.onclick=()=>{const k=t.dataset.k,on=!t.classList.contains('on');t.classList.toggle('on',on);
      const undo=()=>{t.classList.toggle('on',!on);if(k==='admin')adm=!on;else more=on?more.filter(x=>x!==k):[...more,k]};
      if(k==='admin')adm=on;else more=on?[...more,k]:more.filter(x=>x!==k);
      save(undo,(on?p.fn+' ist jetzt ':p.fn+' ist nicht mehr ')+RN[k])})})}

/* 7) Verwaltung (nur App-Admin): ein Schalter „Lehrkraft“ (setzt profiles.teacher) und die Lehrgänge der Person
   (Rolle sehen, als Leitung eintragen, Leitung abberufen). Lehrer und Vertretungen holt die Leitung im Lehrerzimmer per Code.
   Lehrkraft in Chat-Gruppen = Haken ODER Lehrkraft in einem laufenden Lehrgang (Server Teil 26, teacher_of). */
const LGR={leitung:'Leitung',lehrer:'Lehrer',vertretung:'Vertretung',lernend:'Lernende(r)'},LGS={laufend:'läuft',geplant:'geplant',beendet:'beendet'};
const CAPI='<svg viewBox="0 0 24 24"><path d="M3 8.5l9-4 9 4-9 4zM7 10.5V15c0 1.7 2.2 3 5 3s5-1.3 5-3v-4.5M21 8.5V14"/></svg>';
const PLUSI='<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
const lgDate=s=>{const p=String(s||'').slice(0,10).split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:''};
async function lgLoad(r){const [m,all]=await Promise.all([api('course_members?select=course_id,role,status,valid_until&user_id=eq.'+r.id),rpc('admin_courses')]);
  const A={};(all||[]).forEach(c=>A[c.course_id]=c);
  return {mine:(m||[]).filter(x=>A[x.course_id]&&(!x.valid_until||new Date(x.valid_until)>new Date())).map(x=>Object.assign({},A[x.course_id],{role:x.role,status:x.status}))
    .sort((a,b)=>(a.state==='beendet')-(b.state==='beendet')||String(b.starts_on).localeCompare(String(a.starts_on))),all:all||[]}}
function lgDraw(r,d){const box=$('lgBox');if(!box)return;const fn=esc(r.first_name||'Die Person');
  const L=d.mine.map(c=>{const sub=(LGR[c.role]||c.role)+(c.status==='wartet'?' · wartet auf Bestätigung':'')+' · '+(LGS[c.state]||c.state);
    return c.role==='leitung'?row('lgU'+c.course_id,CAPI,'b',esc(c.name),sub+' · antippen zum Abberufen'):`<div class="row"><span class="ic b">${CAPI}</span><span class="tx"><b>${esc(c.name)}</b><span>${sub}</span></span></div>`}).join('');
  box.innerHTML=(L||`<div class="row"><span class="tx"><span>${fn} ist in keinem Lehrgang.</span></span></div>`)+row('lgLead',PLUSI,'b','Als Leitung eintragen','Lehrgang wählen');
  $('lgLead').onclick=()=>lgPick(r,d);
  d.mine.filter(c=>c.role==='leitung').forEach(c=>{const b=document.getElementById('lgU'+c.course_id);if(b)b.onclick=()=>lgUnlead(r,c)})}
/* Lehrgang wählen → admin_set_lead. Lehrgänge mit 2 Leitungen sind zu sehen, aber nicht wählbar. */
function lgPick(r,d){const fn=r.first_name||'Die Person',open=d.all.filter(c=>c.state!=='beendet');
  const rowC=c=>{const is=d.mine.some(x=>x.course_id===c.course_id&&x.role==='leitung'),full=!is&&c.leads>=2;
    return `<button class="row${is||full?' off4':''}" data-c="${c.course_id}" ${is||full?'disabled':''}><span class="ic b">${CAPI}</span><span class="tx"><b>${esc(c.name)}</b><span>${LGS[c.state]||c.state} · ${lgDate(c.starts_on)} bis ${lgDate(c.ends_on)}</span></span><span class="val">${is?'schon Leitung':full?'voll · 2 von 2':c.leads+' von 2'}</span></button>`};
  openSheet(`<div class="stitle">Als Leitung eintragen</div><div class="stext">${esc(fn)} wird Leitung im gewählten Lehrgang. Höchstens 2 Leitungen je Lehrgang.</div>`+
    (open.length?`<div class="group glass" style="margin-top:12px">${open.map(rowC).join('')}</div>`:'<div class="hint">Es gibt keinen laufenden oder geplanten Lehrgang.</div>'),()=>{
    document.querySelectorAll('#sb .row[data-c]:not([disabled])').forEach(b=>b.onclick=()=>{const c=open.find(x=>x.course_id===b.dataset.c);b.disabled=true;
      rpc('admin_set_lead',{c:c.course_id,u:r.id}).then(()=>{toast(fn+' ist Leitung in „'+c.name+'“');liveUserSheet(r)})
        .catch(e=>{b.disabled=false;toast(/Höchstens 2/.test(e.message)?'„'+c.name+'“ hat schon 2 Leitungen':'Ging nicht: '+e.message)})})})}
/* Leitung abberufen → admin_unset_lead (danach Lehrer im Lehrgang). Ist es die einzige Leitung, muss eine Nachfolge aus dem Team mit. */
async function lgUnlead(r,c){const fn=r.first_name||'Die Person';let team=[];
  if(c.leads<=1){try{team=((await rpc('course_people',{c:c.course_id}))||[]).filter(p=>p.user_id!==r.id&&p.status==='aktiv'&&(p.role==='lehrer'||p.role==='vertretung'))}catch(e){toast('Ging nicht: '+e.message);return}}
  const last=c.leads<=1;let succ=null;
  const go=()=>{rpc('admin_unset_lead',{c:c.course_id,u:r.id,successor:succ}).then(()=>{toast(fn+' ist keine Leitung mehr in „'+c.name+'“');liveUserSheet(r)})
    .catch(e=>toast(/Mindestens eine Leitung/.test(e.message)?'Erst eine Nachfolge wählen':'Ging nicht: '+e.message))};
  openSheet(`<div class="stitle">Leitung abberufen</div><div class="stext">${esc(fn)} bleibt als Lehrer in „${esc(c.name)}“. ${last?'Es ist die einzige Leitung: Wähle eine Nachfolge aus dem Team.':'Die zweite Leitung bleibt.'}</div>`+
    (last?(team.length?`<div class="group glass" style="margin-top:12px">${team.map(p=>`<button class="row" data-s="${p.user_id}"><span class="tx"><b>${esc(p.name)}</b><span>${LGR[p.role]||p.role}</span></span><span class="tog"></span></button>`).join('')}</div>`
      :'<div class="hint">Im Team ist niemand für die Nachfolge. Trag zuerst eine zweite Leitung ein, dann geht das Abberufen.</div>'):'')+
    (last&&!team.length?'':`<button class="btn red" style="margin-top:14px" id="lgUgo" ${last?'disabled':''}>Abberufen</button>`),()=>{
    document.querySelectorAll('#sb .row[data-s]').forEach(b=>b.onclick=()=>{succ=b.dataset.s;document.querySelectorAll('#sb .row[data-s] .tog').forEach(t=>t.classList.toggle('on',t.parentNode===b));$('lgUgo').disabled=false});
    if($('lgUgo'))$('lgUgo').onclick=()=>{$('lgUgo').disabled=true;go()}})}
if(LIVE&&typeof liveUserSheet==='function'){const _us=liveUserSheet;liveUserSheet=function(r,after){_us(r,after);if(!r||r.is_admin||!(U[0]&&U[0].admin))return;
  const anchor=$('roSeg');if(!anchor)return;const h=anchor.nextElementSibling;
  (h||anchor).insertAdjacentHTML('afterend','<div class="section">Lehrkraft</div><div class="seg in" id="teSeg"><div class="lens"></div><button>Aus</button><button>Lehrkraft</button></div><div class="hint">Lehrkraft: Lehrer-Rechte in Chats und Lehrgängen, darf eigene Lehrgänge anlegen.</div>'+
    '<div class="section">Lehrgänge</div><div class="group glass" id="lgBox"><div class="row"><span class="tx"><span>Lädt …</span></span></div></div><div class="hint">Höchstens 2 Leitungen je Lehrgang. Lehrer und Vertretungen holt die Leitung im Lehrerzimmer per Code.</div>');
  let inCourse=false;
  api('profiles?select=teacher&id=eq.'+r.id).then(a=>{const t=!!(a&&a[0]&&a[0].teacher);if(!$('teSeg'))return;
    seg($('teSeg'),t?1:0,i=>rpc('admin_set_teacher',{u:r.id,t:!!i}).then(()=>{const k=ux(r.id);if(U[k])U[k].teacher=!!i||inCourse;toast((r.first_name||'')+(i?' ist jetzt Lehrkraft':' ist keine Lehrkraft mehr'))}).catch(e=>toast('Ging nicht: '+e.message)))}).catch(()=>{});
  lgLoad(r).then(d=>{inCourse=d.mine.some(c=>c.state!=='beendet'&&c.status==='aktiv'&&c.role!=='lernend');lgDraw(r,d)})
    .catch(e=>{const b=$('lgBox');if(b)b.innerHTML='<div class="row"><span class="tx"><span>Lehrgänge nicht geladen: '+esc(e.message)+'</span></span></div>'})}}
})();
