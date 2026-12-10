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
function rolesOf(c,u){const p=U[u];if(!c||!c.grp||!p)return [];const ex=(c.roles&&c.roles[u])||[],r=[];
  if(p.teacher)r.push('l');['ks1','ks2'].forEach(k=>ex.includes(k)&&r.push(k));
  if((c.admins||[]).includes(u)&&!p.teacher)r.push('admin');['material','pate','clown'].forEach(k=>ex.includes(k)&&r.push(k));
  // „Neu dabei“: 7 Tage nach dem Beitritt – nicht für alle, die beim Gründen schon dabei waren
  const j=c.joinedAt&&c.joinedAt[u];if(j&&Date.now()-j<7*864e5&&c.createdAt&&j-c.createdAt>864e5)r.push('neu');
  return r}
const amTeacher=c=>!!c&&!!U[0]&&(U[0].admin||(U[0].teacher&&c.mem.includes(0)));
const canAnn=c=>!!c&&c.grp&&(amTeacher(c)||(c.admins||[]).includes(0)||((c.roles&&c.roles[0])||[]).some(r=>r==='ks1'||r==='ks2'));
window.rolesOf=rolesOf;

/* 1) Übersicht: Art der Gruppe als kleines Abzeichen neben dem Namen, drehender Ring für Lernende */
const _rl=renderList;renderList=function(anim){_rl(anim);
  document.querySelectorAll('#l3body .gcard .r1 .tx').forEach(tx=>{const b=tx.querySelector('b'),s=tx.querySelector('small');if(!b||!s||b.querySelector('.tg4'))return;
    const p=s.textContent.split(' · ');if(p.length<2)return;
    b.innerHTML=`<span class="nm4">${b.innerHTML}</span><span class="tg4">${esc(p[0])}</span>`;s.textContent=p.slice(1).join(' · ')});
  document.querySelectorAll('#l3body .l3now button').forEach(b=>{if(b.querySelector('.lr'))b.querySelector('.ring').classList.add('lrn')})};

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
  const T=all.filter(u=>U[u].teacher),K=all.filter(u=>!U[u].teacher&&rolesOf(c,u).some(r=>r.startsWith('ks'))),R=all.filter(u=>!T.includes(u)&&!K.includes(u));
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
  const g=document.querySelector('#sb .group');if(amTeacher(c)&&!U[u].teacher&&g&&!$('mRo')){g.insertAdjacentHTML('afterbegin',row('mRo',IC.ks,'b','Rollen vergeben','Klassensprecher, Material, Lernpate …'));$('mRo').onclick=()=>roleSheet(u)}}}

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

/* 7) Verwaltung: Lehrer festlegen (nur App-Admin) */
if(LIVE&&typeof liveUserSheet==='function'){const _us=liveUserSheet;liveUserSheet=function(r,after){_us(r,after);if(!r||r.is_admin||!(U[0]&&U[0].admin))return;
  const anchor=$('roSeg');if(!anchor)return;const h=anchor.nextElementSibling;
  (h||anchor).insertAdjacentHTML('afterend','<div class="section">Lehrer</div><div class="seg in" id="teSeg"><div class="lens"></div><button>Kein Lehrer</button><button>Lehrer</button></div><div class="hint">Lehrer vergeben in ihren Gruppen Rollen (Klassensprecher, Material, Lernpate, Klassenclown) und machen Ansagen.</div>');
  api('profiles?select=teacher&id=eq.'+r.id).then(a=>{const t=!!(a&&a[0]&&a[0].teacher);if(!$('teSeg'))return;
    seg($('teSeg'),t?1:0,i=>rpc('admin_set_teacher',{u:r.id,t:!!i}).then(()=>{const k=ux(r.id);if(U[k])U[k].teacher=!!i;toast((r.first_name||'')+(i?' ist jetzt Lehrer':' ist kein Lehrer mehr'))}).catch(e=>toast('Ging nicht: '+e.message)))}).catch(()=>{})}}
})();
