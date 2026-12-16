/* Kontakte (Vorschau): Man sieht nur Kontakte und Leute aus gemeinsamen Gruppen.
   Kontakt hinzufügen per eigenem Code / QR, Einladungslink oder E-Mail (verrät nie, ob es das Konto gibt).
   Anfragen annehmen, ablehnen (still) oder blockieren. */
(function(){
const LV=!!window.LIVE,APPV=LV&&typeof Android!=='undefined';
const fmt=c=>{c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.startsWith('FF')&&c.length>6)c=c.slice(2);return c?'FF-'+c.slice(0,4)+'-'+c.slice(4,6):''};
const VIA={code:'Code',mail:'E-Mail',link:'Link'};
function ago(iso){const s=(Date.now()-Date.parse(iso))/1000;if(s<90)return 'gerade eben';if(s<3600)return 'vor '+Math.round(s/60)+' Min.';
  if(s<86400)return 'vor '+Math.round(s/3600)+' Std.';if(s<172800)return 'gestern';return new Date(iso).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}

/* ---------- Server (nur im Live-Chat der App): Kontakte, Anfragen, Code ----------
   Wen man sehen darf, entscheidet der Server (server/supabase-chat-teil4-kontakte.sql). */
const K={
  async load(){if(!LV||typeof S==='undefined'||!S)return;
    try{const [mc,rows,sent]=await Promise.all([rpc('my_contact'),rpc('my_contacts'),rpc('sent_names')]);
      if(mc){me.code=fmt(mc.code);me.findMail=mc.find_by_mail!==false;me.courseDm='course_dm' in mc?mc.course_dm!==false:undefined}
      // Lehrgang (Server Teil 21): wen ich über einen gemeinsamen Lehrgang ohne Anfrage erreiche – ohne Teil 21 einfach niemand
      const mates=await rpc('my_course_mates').catch(()=>null);
      Object.values(U).forEach(p=>{if(p){delete p.rel;delete p.via;delete p.when;delete p.lg}});
      (mates||[]).forEach(r=>{const p=U[ux(r.user_id)];if(p)p.lg=r.course_name||'Lehrgang'});
      (sent||[]).forEach(p=>{const i=ux(p.id);if(!U[i])U[i]={fn:p.first_name||'?',ln:p.last_name||'',c:hashC(p.id)%10,st:'off',on:false,pend:true,ghost:true,img:p.avatar_path?avUrl(p.avatar_path):undefined}});
      K.fremd=false;(rows||[]).forEach(r=>{const i=ux(r.other),p=U[i];if(!p){K.fremd=true;return}
        p.rel=r.status==='accepted'?'contact':(r.dir==='in'?'in':'out');p.via=VIA[r.via]||'Code';p.when=ago(r.created_at)});
      K.sig=JSON.stringify(rows);   // zuerst: ein Fehler beim Zeichnen darunter darf das Neu-Zeichnen der Liste nie verhindern
      try{presRedraw()}catch(e){}   // „online nur für Kontakte“ hängt am Kontaktstand
      try{if(registered)home()}catch(e){}   // offene Anfragen zählen am Chat-Reiter mit
      // Neue Anfragen: im Hintergrund sofort aufs Handy melden; gezeigte nicht nochmal vom Hintergrund-Abruf
      const inc=(rows||[]).filter(r=>r.status==='pending'&&r.dir==='in');
      if(APPV){const fresh=K.known?inc.filter(r=>!K.known.has(r.other)):[];
        if(fresh.length&&!visible&&!(window.ruheZeit&&ruheZeit()))fresh.forEach(r=>{const p=U[ux(r.other)]||{};try{Android.notify('kontakt','Neue Kontaktanfrage',((p.fn||'')+' '+(p.ln||'')).trim()+' möchte sich mit dir verbinden')}catch(e){}});
        const lastIn=inc.map(r=>r.created_at).sort().pop();if(lastIn&&(visible||K.known))try{Android.reqSeen(lastIn)}catch(e){}}
      K.known=new Set(inc.map(r=>r.other))}catch(e){}},
  async refresh(full){if(!LV)return;const old=K.sig,altIn=incoming().join();if(full)await loadAll();else await K.load();
    // Was die Liste zeigt, zählt: hat sich die Reihe offener Anfragen geändert, immer neu zeichnen (auch wenn ein anderer Abgleich K.sig schon nachgezogen hat)
    if(incoming().join()!==altIn&&typeof shown!=='undefined'){renderListIfShown();try{home()}catch(e){}}
    // Jemand Neues (Anfrage von einer Person, die die App noch nicht kennt) oder eigene Anfrage angenommen (bis jetzt nur Platzhalter):
    // einmal alles laden, sonst taucht die Person erst nach einem Neustart auf (Fehler 09.12. und 14.12.2026)
    if(!full&&K.sig!==old&&(K.fremd||Object.values(U).some(p=>p&&p.ghost&&p.rel==='contact')))
      try{await loadAll()}catch(e){K.sig='';throw e}   // Netz weg: beim nächsten Nachsehen nochmal versuchen
    if(K.sig!==old&&typeof shown!=='undefined')renderListIfShown();
    if(K.sig!==old&&window.infoNeu&&typeof cur!=='undefined'&&cur)infoNeu(cur)},   // offene Mitgliederliste zieht mit
  renew:()=>LV?rpc('renew_contact_code').then(c=>me.code=fmt(c)):Promise.resolve(me.code=fmt(Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join(''))),
  async lookup(c6){if(!LV){if(c6!=='NB427K')return null;const p=U[11];return {u:11,fn:p.fn,ln:p.ln,rel:p.rel==='contact'?'contact':p.rel==='out'?'sent':'none'}}
    const r=((await rpc('lookup_code',{code:c6}))||[])[0];if(!r)return null;return {id:r.id,fn:r.first_name,ln:r.last_name,rel:r.rel}},
  async request(c6,hit){if(!LV){const p=U[hit.u];p.rel='out';p.via='Code';p.when='gerade eben';return 'sent'}
    const st=await rpc('request_by_code',{code:c6,via:'code'});ktSag(hit.id);await K.refresh(st==='contact');return st},
  // Mitglied einer gemeinsamen Gruppe anfragen (Server Teil 16); still = beim Sammeln erst am Ende neu laden
  async member(u,still){if(!LV){U[u].rel='out';U[u].via='Link';U[u].when='gerade eben';return 'sent'}
    const st=await rpc('request_member',{u:uu(u)});if(st==='none')throw new Error('An diese Person geht keine Anfrage');
    ktSag(uu(u));if(!still)await K.refresh(st==='contact');return st},
  mail:m=>LV?rpc('request_by_mail',{mail:m}):Promise.resolve(),
  async answer(u,ok){if(!LV){if(ok)U[u].rel='contact';else delete U[u].rel;return}
    await rpc('answer_request',{from_user:uu(u),ok});if(ok)ktSag(uu(u));await K.refresh(ok)},
  async withdraw(u){if(!LV){delete U[u].rel;return}await rpc('withdraw_request',{to_user:uu(u)});ktSag(uu(u));await K.load()},
  async remove(u){if(!LV){delete U[u].rel;return}await rpc('remove_contact',{u:uu(u)});await K.refresh(true)},
  async block(u){if(!LV){U[u].blocked=true;delete U[u].rel;return}await rpc('block_user',{u:uu(u)});BLK.add(uu(u));U[u].blocked=true;await K.refresh(true)},
  findMail:on=>LV?rpc('set_find_by_mail',{on_:on}):Promise.resolve(),
  share(){const t='Füg mich in „Fahrt frei“ als Kontakt hinzu.\nMein Code: '+me.code+'\n(Chats → + → Kontakt hinzufügen → Code eingeben)';
    if(APPV&&Android.share)Android.share(t);else{try{navigator.clipboard.writeText(t)}catch(e){}toast('In der App öffnet sich jetzt „Teilen“')}},
  scan(){if(APPV&&Android.scanQr)Android.scanQr();else toast('In der App öffnet sich jetzt die Kamera')}};
window.Kontakte=K;
const fail=e=>toast('Ging nicht: '+(e&&e.message||'bitte nochmal'));
// Code aus dem Scanner (App): Feld füllen und gleich nachschlagen
// Gruppen-QR („FFGRUPPE:<Code>“): gleich beitreten (chat-info.js), egal von wo aus gescannt wurde
window.onQr=t=>{t=String(t||'').trim().toUpperCase();const g=t.match(/^FFGRUPPE:([A-Z0-9]{10})$/);if(g){joinByQr(g[1]);return}const m=t.match(/^FFKONTAKT:([A-Z0-9]{4})([A-Z0-9]{2})$/)||t.match(/\bFF-([A-Z0-9]{4})-([A-Z0-9]{2})\b/);if(!m){toast('Das ist kein Fahrt-frei-Code');return}
  const go=()=>{const i=$('kIn');if(!i)return;i.value=m[1]+m[2];i.dispatchEvent(new Event('input'))};
  if($('kIn'))go();else{addSheet(1);setTimeout(go,420)}};
if(LV){
  const _la=loadAll;loadAll=async function(){await _la();await K.load()};
  // Der erste Ladevorgang startet schon vor dieser Datei: danach einmal nachholen
  const kick=()=>{if(typeof registered!=='undefined'&&registered)K.refresh(false).catch(()=>{});else if(typeof S!=='undefined'&&S)setTimeout(kick,500)};kick();
  // Neue Anfragen auch bei offenem Chat zeitnah zeigen
  // (sofort über die offene Leitung „kt“, sonst alle 10 s; und gleich, wenn die App wieder nach vorn kommt – 14.12.2026)
  let at=0,war=false,lauf=false;
  const los=()=>{if(lauf||typeof registered==='undefined'||!registered)return;lauf=true;at=Date.now();K.refresh(false).catch(()=>{}).finally(()=>{lauf=false})};
  setInterval(()=>{const da=visible&&fg();if(da&&!war||Date.now()-at>(da?10000:60000))los();war=da},1000);
  window.ktDa=to=>{if(to===S?.uid)setTimeout(los,150)};
  // Benachrichtigung „Neue Kontaktanfrage“ angetippt: Übersicht mit den Anfragen zeigen
  const _oc=openChatId;openChatId=function(id){if(id!=='kontakt')return _oc(id);
    const t=()=>{if(!registered){setTimeout(t,500);return}closeSheet();lf='all';$('q').value='';go('pList');K.refresh(false).catch(()=>{}).then(()=>renderList(false))};t()};
}

// ---------- Demo-Daten (nur Vorschau): Beziehungen + zwei Fremde ----------
function demo(){if(LV||typeof U==='undefined'||!U||!U[0])return;
  [1,2,4].forEach(u=>U[u]&&(U[u].rel='contact'));
  U[10]={fn:'Mara',ln:'Schulz',c:10,st:'av',on:true,rel:'in',via:'Code',when:'vor 5 Min.'};
  U[11]={fn:'Niklas',ln:'Braun',c:11,st:'av',on:true};             // fremd: unsichtbar
  U[12]={fn:'Jana',ln:'Koch',c:3,st:'away',on:false,rel:'out',via:'E-Mail',when:'gestern'};
  me.code=me.code||'FF-7K2Q-9D';me.findMail=me.findMail!==false;
}
// Ohne Server: in der Vorschau sofort Demo-Daten
if(!LV){
  demo();
  const _init=init;init=function(){_init();demo()};
}

const ids=()=>Object.keys(U).map(Number).filter(u=>u!==0&&U[u]);
const inGroupWith=u=>C.some(c=>c.grp&&(c.mem||[]).includes(0)&&(c.mem||[]).includes(u));
window.canSee=u=>{const p=U[u];if(!p||p.blocked||p.ghost)return false;return p.rel==='contact'||!!p.lg||inGroupWith(u)||C.some(c=>!c.grp&&c.with===u)};
const incoming=()=>ids().filter(u=>U[u].rel==='in'&&!U[u].blocked);
const outgoing=()=>ids().filter(u=>U[u].rel==='out');

// ---------- Neuer Chat: nur Sichtbare, getrennt nach Kontakten und Gruppen ----------
pickPerson=function(){
  const ok=u=>!U[u].pend&&!U[u].ban&&!U[u].blocked;
  const KK=ids().filter(u=>ok(u)&&U[u].rel==='contact').sort((a,b)=>name(a).localeCompare(name(b),'de'));
  const G=ids().filter(u=>ok(u)&&U[u].rel!=='contact'&&inGroupWith(u)).sort((a,b)=>name(a).localeCompare(name(b),'de'));
  // Lehrgang: Mitglieder gemeinsamer Lehrgänge (ohne Anfrage), sofern nicht schon Kontakt oder in einer Gruppe
  const LG=ids().filter(u=>ok(u)&&U[u].lg&&U[u].rel!=='contact'&&!inGroupWith(u)).sort((a,b)=>name(a).localeCompare(name(b),'de'));
  // Das Adressbuch: alle Kontakte von A bis Z, darunter Leute aus gemeinsamen Gruppen. Ab 7 Leuten mit Suche
  const O=outgoing().length,viele=KK.length+G.length+LG.length>6;
  const pr=u=>`<button class="row" data-u="${u}" data-n="${esc(name(u).toLowerCase())}">${av(u,40)}<span class="tx"><b>${esc(name(u))}</b><span>${dotOf(u)[0]}</span></span></button>`;
  openSheet(`<div class="stitle">Neuer Chat</div>
    ${viele?`<label class="l3search glass nks"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="nkQ" placeholder="Name suchen" autocomplete="off"></label>`:''}
    <div id="nkL"><div class="group glass nkA">${row('kAdd',I.userp||I.user,'b','Kontakt hinzufügen',O?(O===1?'1 Anfrage wartet':O+' Anfragen warten')+' auf Antwort':'Per QR-Code, Code oder E-Mail')}${row('kGrp',I.grp,'u','Neue Gruppe','Klasse, Lerngruppe oder Kurs')}</div>
    ${KK.length?`<div class="section">${KK.length===1?'1 Kontakt':KK.length+' Kontakte'}</div><div class="group glass nkG">${KK.map(pr).join('')}</div>`:'<div class="l3empty"><b>Noch keine Kontakte</b>Mit Kontakten kannst du jederzeit schreiben, auch ohne gemeinsame Gruppe.</div>'}
    ${G.length?`<div class="section">Aus deinen Gruppen</div><div class="group glass nkG">${G.map(pr).join('')}</div>`:''}
    ${LG.length?`<div class="section">Aus deinem Lehrgang</div><div class="group glass nkG">${LG.map(pr).join('')}</div>`:''}</div>`,()=>{
    $('kAdd').onclick=()=>addSheet(0);$('kGrp').onclick=()=>{newSheet();$('nG').click()};
    if($('nkQ'))$('nkQ').oninput=()=>{const q=$('nkQ').value.trim().toLowerCase();document.querySelector('#nkL .nkA').hidden=!!q;
      document.querySelectorAll('#nkL .nkG').forEach(g=>{let n=0;g.querySelectorAll('[data-n]').forEach(b=>{const da=!q||b.dataset.n.includes(q);b.hidden=!da;n+=da});g.hidden=!n;g.previousElementSibling.hidden=!n})};
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>startDm(+b.dataset.u))})};

// „+“-Menü: Kontakt hinzufügen als erste Zeile
const _newSheet=newSheet;newSheet=function(){_newSheet();
  const g=document.querySelector('#sb .group');if(!g)return;
  g.insertAdjacentHTML('beforeend',row('nK',I.userp||I.user,'b','Kontakt hinzufügen','Per Code, QR oder E-Mail'));
  $('nK').onclick=()=>addSheet(0)};

// ---------- QR (Vorschau: Muster aus dem Code; die App erzeugt einen echten QR-Code) ----------
function qr(code){const n=25,s=8;let h=0;for(const ch of code)h=(h*131+ch.charCodeAt(0))>>>0;
  const rnd=()=>(h=(h*1103515245+12345)>>>0)/4294967296;let r='';
  const fin=(x,y)=>`<rect x="${x*s+s/2}" y="${y*s+s/2}" width="${6*s}" height="${6*s}" rx="${s*1.4}" fill="none" stroke="#0b1020" stroke-width="${s}"/><rect x="${(x+2)*s}" y="${(y+2)*s}" width="${3*s}" height="${3*s}" rx="${s*.8}" fill="#0b1020"/>`;
  const inF=(x,y)=>(x<8&&y<8)||(x>n-9&&y<8)||(x<8&&y>n-9);
  // Punkte bauen sich beim Öffnen als Welle von der Mitte nach außen auf
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!inF(x,y)&&rnd()<.48){const d=Math.round(Math.hypot(x-12,y-12)*22);
    r+=`<rect class="qp" style="--d:${d}ms" x="${x*s+.6}" y="${y*s+.6}" width="${s-1.2}" height="${s-1.2}" rx="2" fill="#0b1020"/>`}
  return `<svg viewBox="0 0 ${n*s} ${n*s}">${r}<g class="fd">${fin(0,0)}${fin(n-7,0)}${fin(0,n-7)}</g></svg>`}

// ---------- Kontakt hinzufügen ----------
function addSheet(tab){
  const T=['Mein Code','Code eingeben','E-Mail'];
  openSheet(`<div class="stitle">Kontakt hinzufügen</div>
    <div class="seg in ksg" id="kSeg"><div class="lens"></div>${T.map(t=>`<button>${t}</button>`).join('')}</div>
    <div id="kBody"></div>`,()=>{
    const s=$('kSeg'),bs=[...s.querySelectorAll('button')],lens=s.querySelector('.lens');
    const put=(i,inst)=>{const b=bs[i];if(inst)lens.style.transition='none';lens.style.left=b.offsetLeft+'px';lens.style.width=b.offsetWidth+'px';if(inst){lens.offsetWidth;lens.style.transition=''}bs.forEach((x,k)=>x.classList.toggle('on',k===i))};
    let at=tab;
    bs.forEach((b,i)=>b.onclick=()=>{if(i===at)return;const dir=i>at?1:-1;at=i;put(i);
      // alter Inhalt weicht zur Seite, neuer gleitet aus der Richtung des Tabs herein
      const B=$('kBody');B.style.setProperty('--dx',(-dir*28)+'px');B.classList.add('leave');
      setTimeout(()=>{B.classList.remove('leave');B.style.setProperty('--dx',(dir*34)+'px');draw(i,true,true)},150)});
    requestAnimationFrame(()=>put(tab,true));draw(tab,true)})}

const SV={
  share:'<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>',
  cam:'<svg viewBox="0 0 24 24"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  no:'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  mail:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 7.5l7.5 6 7.5-6"/></svg>',
  shield:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
  via:{Code:'<svg viewBox="0 0 24 24"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/></svg>',
       'E-Mail':'<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 7.5l7.5 6 7.5-6"/></svg>',
       Link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'}};
const codeParts=c=>c.split('-').map((p,k)=>`<span class="${k?'':'pf'}">${p}</span>`).join('<i>·</i>');

function draw(i,anim,slide){const B=$('kBody');if(!B)return;B.classList.toggle('slide',!!slide);
  if(i===0){
    B.innerHTML=`<div class="kpass kin">
        <div class="kp-top">${av(0,40,false)}<span class="tx"><b>${esc(name(0))}</b><span>Fahrt frei · Kontakt</span></span></div>
        <div class="qbox">${qr(me.code)}</div>
        <button class="kcode" id="kCopy" aria-label="Code kopieren">${codeParts(me.code)}${SV.copy}</button>
      </div>
      <div class="kpills kin" style="--i:1"><button class="kpill pri" id="kShare">${SV.share}<span>Einladung teilen</span></button></div>
      <p class="khint kin" style="--i:2">Wer deinen Code scannt oder die Einladung öffnet, schickt dir eine Anfrage. Du entscheidest, ob du annimmst.</p>
      <button class="klink kin" style="--i:2" id="kNew">Neuen Code erzeugen</button>
      ${outList()}`;
    $('kShare').onclick=()=>K.share();
    if(APPV&&Android.qrSvg)try{const q=Android.qrSvg('FFKONTAKT:'+me.code.replace(/[^A-Z0-9]/g,'').slice(2));if(q)B.querySelector('.qbox').innerHTML=q}catch(e){}
    $('kCopy').onclick=()=>{try{navigator.clipboard.writeText(me.code)}catch(e){}
      const b=$('kCopy'),ic=b.querySelector('svg');b.classList.remove('done');b.offsetWidth;b.classList.add('done');ic.outerHTML=SV.ok.replace('<svg','<svg class="okic"');
      clearTimeout(b._t);b._t=setTimeout(()=>{const o=b.querySelector('svg');if(o)o.outerHTML=SV.copy;b.classList.remove('done')},1600);toast('Code kopiert')};
    $('kNew').onclick=()=>confirm2('Neuen Code erzeugen?','Dein alter Code und alle verschickten Einladungslinks funktionieren danach nicht mehr. Bestehende Kontakte bleiben.','Neuer Code',()=>{
      K.renew().then(()=>{addSheet(0);toast('Neuer Code: '+me.code)}).catch(fail)});
  }else if(i===1){
    B.innerHTML=`<button class="kscan kin" id="kScan"><span class="vf"><i></i><i></i><i></i><i></i><span class="ln"></span></span><b>QR-Code scannen</b><span>Halte die Kamera auf den Code der anderen Person</span></button>
      <div class="kor kin" style="--i:1"><span>oder Code eintippen</span></div>
      <label class="kotp kin" style="--i:1"><span class="pf">FF</span><span class="bx" id="kBx">${'<i></i>'.repeat(6)}</span><input id="kIn" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code"></label>
      <div id="kHit"></div>
      ${LV?'':'<p class="khint kin" style="--i:2">Zum Ausprobieren: NB42-7K</p>'}
      ${outList()}`;
    $('kScan').onclick=()=>K.scan();
    const bx=[...$('kBx').children];
    let prev='';
    const paint=v=>{bx.forEach((b,k)=>{b.textContent=v[k]||'';b.classList.toggle('on',k===v.length);b.classList.toggle('full',!!v[k]);b.classList.toggle('gap',k===4);
        if(v[k]&&v[k]!==prev[k]){b.classList.remove('pop');b.offsetWidth;b.classList.add('pop')}});
      if(v.length<6)$('kBx').classList.remove('ok');prev=v};
    let seq=0;
    $('kIn').onfocus=()=>$('kBx').classList.add('f');$('kIn').onblur=()=>$('kBx').classList.remove('f');
    paint('');
    $('kIn').oninput=()=>{let v=$('kIn').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(v.startsWith('FF')&&v.length>6)v=v.slice(2);v=v.slice(0,6);
      $('kIn').value=v;paint(v);$('kBx').classList.remove('bad');
      const H=$('kHit');if(v.length<6){H.innerHTML='';return}
      if(me.code&&v===me.code.replace(/[^A-Z0-9]/g,'').slice(2)){$('kBx').classList.add('bad');H.innerHTML='<p class="khint bad kin">Das ist dein eigener Code.</p>';return}
      const my=++seq;H.innerHTML='<p class="khint kin">Suche …</p>';
      K.lookup(v).then(hit=>{if(my!==seq||!$('kHit'))return;
        if(!hit){$('kBx').classList.add('bad');H.innerHTML=`<p class="khint bad kin">Zu diesem Code gibt es kein Konto. Vielleicht wurde er erneuert – frag nach dem neuen.</p>`;return}
        $('kBx').classList.add('ok');
        const ini=((hit.fn||'?')[0]+((hit.ln||'')[0]||'')).toUpperCase(),nm=((hit.fn||'')+' '+(hit.ln||'')).trim()||'Ohne Namen';
        const pic=hit.u!==undefined?av(hit.u,52,false):`<span class="av" style="--s:52px;background:${COL[hashC(hit.id)%COL.length]}">${esc(ini)}</span>`;
        const st=hit.rel==='contact'?'Ist schon dein Kontakt':hit.rel==='sent'?'Anfrage ist schon unterwegs':hit.rel==='incoming'?'Hat dir schon eine Anfrage geschickt':'';
        H.innerHTML=`<div class="khit kin">${pic}<span class="tx"><b>${esc(nm)}</b><span>${st||'Code gefunden'}</span></span>${hit.rel==='contact'||hit.rel==='sent'?'':`<button class="kpill pri" id="kReq">${hit.rel==='incoming'?SV.ok:SV.plus}<span>${hit.rel==='incoming'?'Annehmen':'Anfrage'}</span></button>`}</div>`;
        if($('kReq'))$('kReq').onclick=()=>{const b=$('kReq');b.disabled=true;
          K.request(v,hit).then(r=>{b.classList.add('sent');b.innerHTML=SV.ok.replace('<svg','<svg class="okic"')+'<span>'+(r==='contact'?'Verbunden':'Gesendet')+'</span>';
            setTimeout(()=>$('kIn')&&draw(1),900);toast(r==='contact'?(hit.fn||'Ihr')+' und du seid jetzt verbunden':'Anfrage an '+(hit.fn||'die Person')+' verschickt')})
          .catch(e=>{b.disabled=false;fail(e)})}})
      .catch(e=>{if(my===seq&&$('kHit'))H.innerHTML='<p class="khint bad kin">'+esc(e.message||'Keine Verbindung')+'</p>'})};
  }else{
    B.innerHTML=`<div class="kmail kin"><span class="ic">${SV.mail}</span><input id="kMail" type="email" placeholder="E-Mail der Person" autocomplete="off"></div>
      <button class="btn pri kin" style="--i:1;margin-top:12px" id="kSend" disabled>Anfrage senden</button>
      <div class="knote kin" style="--i:2">${SV.shield}<span>Ob es zu einer Adresse ein Konto gibt, verrät die App nie. Wer „Per E-Mail findbar“ ausgeschaltet hat, bekommt keine Anfrage.</span></div>
      ${outList()}`;
    const ok=()=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('kMail').value.trim());
    $('kMail').oninput=()=>$('kSend').disabled=!ok();
    $('kSend').onclick=async()=>{const m=$('kMail').value.trim();$('kSend').disabled=true;
      try{await K.mail(m)}catch(e){$('kSend').disabled=false;fail(e);return}
      openSheet(`<div class="kdone"><span class="ck">${SV.ok.replace('<path','<path class="draw"')}</span><div class="stitle">Anfrage verschickt</div>
        <div class="stext">Falls es zu <b>${esc(m)}</b> ein Konto gibt, bekommt die Person deine Anfrage. Sobald sie annimmt, seht ihr euch und könnt schreiben.</div></div>
        <button class="btn ghost" id="kOk" style="margin-top:12px">Fertig</button>`,()=>$('kOk').onclick=closeSheet)};
  }
  if(!anim)B.classList.add('still');else B.classList.remove('still');
  B.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const u=+b.dataset.x,k=b.closest('.ko');b.disabled=true;
    try{await K.withdraw(u)}catch(e){b.disabled=false;fail(e);return}toast('Anfrage zurückgezogen');
    k.style.height=k.offsetHeight+'px';k.offsetHeight;k.classList.add('fold');k.style.height='0px';setTimeout(()=>draw(i),420)});
}
function outList(){const O=outgoing();if(!O.length)return '';
  return `<div class="l3cap kin" style="--i:3;margin-top:22px"><span>Gesendet</span><em>${O.length}</em></div><div class="kout glass kin" style="--i:3">${O.map(u=>`<div class="ko">${av(u,38,false)}<span class="tx"><b>${esc(name(u))}</b><span><i class="wt"></i>wartet · per ${U[u].via} · ${U[u].when}</span></span><button class="kx" data-x="${u}" aria-label="Zurückziehen">${SV.no}</button></div>`).join('')}</div>`}

// ---------- Anfragen in der Chat-Übersicht ----------
function reqBlock(){const R=incoming();if(!R.length)return null;
  const w=document.createElement('div');w.className='kreq l3in';w.dataset.k='kreq';
  w.innerHTML=`<div class="l3cap"><span>Anfragen</span><em>${R.length}</em></div><div class="kreqs glass">`+R.map(u=>`<div class="kr" data-r="${u}">
    <button class="kav" data-m="${u}" aria-label="Mehr zu ${esc(U[u].fn)}">${av(u,48,false)}<span class="via">${SV.via[U[u].via]||SV.via.Link}</span></button>
    <span class="tx"><b>${esc(name(u))}</b><span>möchte sich verbinden · ${U[u].when}</span></span>
    <button class="kb no" data-no="${u}" aria-label="Ablehnen">${SV.no}</button><button class="kb yes" data-yes="${u}" aria-label="Annehmen">${SV.ok}</button></div>`).join('')+`</div>`+(R.length>1?`<button class="kalle" id="kAlle">Alle annehmen</button>`:'');
  const al=w.querySelector('#kAlle');if(al)al.onclick=async()=>{al.disabled=true;al.textContent='Nehme an …';let n=0;
    for(const u of R)try{await K.answer(u,true);n++}catch(e){if(!n){al.disabled=false;al.textContent='Alle annehmen';fail(e);return}break}
    renderList(false);toast(n===1?'1 neuer Kontakt':n+' neue Kontakte')};
  // Server-Antwort läuft parallel zur Animation; erst danach neu aufbauen
  const answer=(b,u,ok)=>{const p=K.answer(u,ok).then(()=>true,e=>{fail(e);return false});
    gone(b,()=>p.then(good=>{renderList(false);if(good)toast(ok?U[u].fn+' ist jetzt dein Kontakt':'Abgelehnt – '+U[u].fn+' erfährt das nicht')}))};
  w.querySelectorAll('[data-yes]').forEach(b=>b.onclick=()=>answer(b,+b.dataset.yes,true));
  w.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>answer(b,+b.dataset.no,false));
  w.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const u=+b.dataset.m;
    openSheet(`<div class="prof">${av(u,64,false)}<b>${esc(name(u))}</b></div><div class="group glass" style="margin-top:12px">${row('kB',I.block||I.user,'r','Blockieren','Keine Anfragen mehr von dieser Person','','danger')}${row('kR',I.flag||I.user,'r','Melden','Spam oder Belästigung','','danger')}</div>`,()=>{
      $('kB').onclick=()=>{closeSheet();K.block(u).then(()=>{renderList(false);toast(U[u].fn+' ist blockiert')},fail)};
      $('kR').onclick=()=>{closeSheet();reportSheet(u,null,null)}})});
  return w}
// Annehmen: Zeile färbt sich kurz, Text wird zu „Ihr seid verbunden“, dann klappt sie weich zu.
// Ablehnen: Zeile gleitet nach links weg und klappt zu. Danach erst neu aufbauen (kein Springen).
function gone(b,cb){const k=b.closest('.kr'),yes=b.classList.contains('yes');
  k.querySelectorAll('.kb').forEach(x=>x.disabled=true);
  const fold=()=>{k.style.height=k.offsetHeight+'px';k.offsetHeight;k.classList.add('fold');k.style.height='0px';
    const box=k.parentElement;if(box&&box.querySelectorAll('.kr:not(.fold)').length===0)box.closest('.kreq').classList.add('fold');setTimeout(cb,430)};
  if(yes){const u=+b.dataset.yes;k.classList.add('acc');
    k.querySelector('.tx').innerHTML=`<b>${esc(name(u))}</b><span class="ok">Ihr seid jetzt verbunden</span>`;setTimeout(fold,750)}
  else{k.classList.add('out');setTimeout(fold,240)}}

const _rl=renderList;renderList=function(anim){_rl(anim);
  if($('q').value.trim())return;const B=$('l3body');if(!B)return;
  // Noch niemand sichtbar: kurz erklären, wie man Leute findet
  if(!ids().some(u=>canSee(u))&&lf==='all'){const e=document.createElement('div');e.className='kempty glass l3in';e.dataset.k='kempty';
    e.innerHTML=`<div class="art"><span class="c c1"></span><span class="c c2">${av(0,54,false)}</span><span class="c c3"></span><span class="pl">${SV.plus}</span></div>
      <b>Noch keine Kontakte</b><span>Hier siehst du nur Leute, mit denen du verbunden bist, und Mitglieder deiner Gruppen.</span>
      <div class="kact"><button class="kpill pri" id="kE1">${SV.plus}<span>Kontakt hinzufügen</span></button><button class="kpill" id="kE2"><span>Gruppe beitreten</span></button></div>`+
      (outgoing().length?`<span class="kwait"><i class="wt"></i>${outgoing().length} ${outgoing().length===1?'Anfrage wartet':'Anfragen warten'} auf Antwort</span>`:'');
    B.querySelectorAll('.l3empty').forEach(x=>x.remove());   // sagt sonst dasselbe zweimal
    const d0=B.querySelector('.dock5');B.insertBefore(e,d0?d0.nextSibling:B.firstChild);   // Dock bleibt oben (Übersicht E, 11.12.2026)
    $('kE1').onclick=()=>addSheet(0);$('kE2').onclick=()=>{newSheet();setTimeout(()=>$('nJ')&&$('nJ').click(),50)}}
  // Anfragen stehen oben in der Liste unter „Alle“
  // auch unter „Ungelesen“: eine neue Anfrage ist etwas Neues (15.12.2026 – dort fehlte sie, erst ein Neustart sprang zurück auf „Alle“)
  const R=lf==='all'||lf==='neu'?incoming():[],zu=R.length>2&&!anfAuf,r=R.length?(zu?anfZeile(R):reqBlock()):null,d1=B.querySelector('.dock5');
  if(r){if(lf==='neu')B.querySelectorAll('.l3empty').forEach(x=>x.remove());B.insertBefore(r,d1?d1.nextSibling:B.firstChild)}};
window.anfZahl=()=>{try{return incoming().length}catch(e){return 0}};
/* Viele Anfragen: erst eine Zeile mit den Gesichtern, Antippen klappt sie auf – sonst verschwänden die Chats nach unten */
let anfAuf=false;
function anfZeile(R){const w=document.createElement('div');w.className='l3dm glass l3in';w.dataset.k='kreq';
  w.innerHTML=`<button class="anfz"><span class="gs">${R.slice(0,3).map(u=>av(u,36,false)).join('')}</span><span class="tx"><b>${R.length} Anfragen</b><span>${esc(R.slice(0,2).map(u=>U[u].fn).join(', '))} und ${R.length-2} weitere</span></span><span class="chev">›</span></button>`;
  w.firstChild.onclick=()=>{anfAuf=true;renderList(true)};return w}

/* Kontakte in der Suche. Antippen = Chat öffnen, gedrückt halten = Menü der Person (chat-einst.js) */
const meine=()=>ids().filter(u=>U[u].rel==='contact'&&!U[u].blocked).sort((a,b)=>name(a).localeCompare(name(b),'de'));
function kZeile(u,halt){const p=U[u],b=document.createElement('button');b.className='drow';b.dataset.k='k'+u;
  const st=p.focusing?'<em class="da">Lernt gerade</em>':p.on&&p.st==='av'?'<em class="da">Online</em>':p.on?STAT[p.st][0]:'';
  b.innerHTML=`${av(u,44)}<span class="tx"><span class="l1"><b>${esc(name(u))}</b></span><span class="l2"><span>${[st,p.msg?esc(p.msg):''].filter(Boolean).join(' · ')||'Offline'}</span></span></span>`;
  b.onclick=()=>startDm(u);halt(b,()=>window.personMenue&&personMenue(u,b));return b}
window.kontaktListe=(L,i,halt)=>{const w=document.createElement('div');w.className='l3dm glass l3in kcs';w.dataset.k='kcs';w.style.setProperty('--i',i);let bu='';
  L.forEach(u=>{if(L.length>9){const x=(name(u)[0]||'#').toUpperCase().normalize('NFD')[0];if(x!==bu){bu=x;const d=document.createElement('div');d.className='klt';d.textContent=x;w.append(d)}}w.append(kZeile(u,halt))});return w};
window.kontaktTreffer=q=>meine().filter(u=>name(u).toLowerCase().includes(q)&&!C.some(c=>!c.grp&&c.with===u));
})();
