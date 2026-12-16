/* Chat: Karten-Duell, Kartei der Gruppe, Lehrer-Bereich (Aufgaben, Tests, Fragen), Klassensprecher-Wahl (14.12.2026).
   Eine Quelle für Vorschau und App: In der Vorschau (chat.html) spielt sim/seed die anderen Leute nach, in der App (LV) kommt
   alles vom Server (server/supabase-chat-teil15-lernen.sql). Was jemand nicht sehen darf, schickt der Server gar nicht erst.
   Lädt nach allen anderen chat-*.js. Aussehen und Bedienung kommen aus chat.css (quiz, seg, row, btn). */
(function(){
const LV=!!window.LIVE;
/* ================= 0) Server =================
   SRV = der Server kennt Teil 15 (sonst bleiben die Funktionen unsichtbar, die App läuft trotzdem).
   OBJ hält je Nachricht genau EIN Duell/Test/… – ein offenes Spiel zeigt so immer auf den neuesten Stand. */
let SRV=!LV,tryAt=0,autoAt=0,OBJ={},ST={},SID='';
const on15=()=>!LV||SRV;
const bad=e=>toast(e&&e.offline?'Keine Verbindung – bitte gleich nochmal':(e&&e.message)||'Ging nicht, bitte nochmal');
const rowOf=id=>{for(const k in RAW){const r=RAW[k].get(id);if(r)return r}};
const LK=['duel','task','test','wahl'];
const same=()=>{if(LV&&S&&SID!==S.uid){SID=S.uid;OBJ={};ST={}}};   // anderes Konto: nichts mitnehmen
function build(r){const d=r.data||{},by=r.sender?ux(r.sender):-1,id=r.id,add=(l,k)=>(l||[]).filter(c=>c&&c.q).map((c,i)=>addMC(c,id+':'+k+i));
  if(r.kind==='duel')return {title:d.title,by,to:null,st:'wait',q:d.q.map((q,i)=>({id:addMC(q.c,id+':d'+i),o:q.o,r:q.r})),res:{}};
  if(r.kind==='task'){const cards=add(d.cards,'t'),p=LS.get('lernprog',{})[id];return {title:d.title,due:d.due,note:d.note||'',by,done:[],focus:{topic:d.title,cards,prog:p?{0:p}:{}}}}
  if(r.kind==='test')return {title:d.title,by,min:+d.min,due:d.due,pts:!!d.pts,q:d.q.map((q,i)=>({id:addMC(q.c,id+':e'+i),o:q.o})),res:{}};
  if(r.kind==='wahl')return {by,ph:'cand',days:d.days,end:Date.now(),cand:[],v:{},n:0,mine:null,win:[]};
  return {q:d.q||'',by:d.by?ux(d.by):null,a:d.a||''}}
/* Stand vom Server eintragen */
function put(id,o,s){o.sv=s;const r=rowOf(id);if(!s||!r)return;
  if(r.kind==='duel'){o.to=s.opp?ux(s.opp):null;o.st=s.st;for(const u in s.res){const i=ux(u),n=s.res[u],a=o.res[i];
      if(i===0&&a&&a.n>=n.n)continue;   // eigener Stand auf dem Gerät ist schon weiter
      o.res[i]={n:n.n,ok:n.ok,ms:n.ms,w:(n.w||[]).map(k=>o.q[k]&&o.q[k].id).filter(x=>x!==undefined)}}if(o.onOpp)o.onOpp()}
  else if(r.kind==='task')o.done=s.who?[...s.who.map(ux),...(s.mine&&!s.who.includes(S.uid)?[0]:[])]:s.mine?[0]:[];
  else if(r.kind==='test'){const w=o.res[0]&&o.res[0].w;o.res={};(s.who||[]).forEach(u=>o.res[ux(u)]={ok:s.pts?s.pts[u]:null});
    if(s.ok!==null&&s.ok!==undefined)o.res[0]={ok:s.ok,w};
    if(s.left!==undefined&&!o.start){o.start=Date.now()+s.left*1e3-o.min*6e4;o.a={};(s.ans||[]).forEach((v,i)=>{if(v!==null)o.a[i]=v})}}
  else if(r.kind==='wahl'){if(o.rnd!==s.rnd)delete o.sel;Object.assign(o,{ph:s.ph,rnd:s.rnd,run:s.rnd>1,cand:s.cand.map(ux),win:s.win.map(ux),n:s.n,mine:s.voted?true:null,end:Date.now()+s.left*1e3})}}
const frozen=id=>{const s=ST[id],r=rowOf(id);return !!s&&!!r&&(r.kind==='wahl'?s.ph==='done':r.kind==='duel'&&(s.st==='no'||Object.values(s.res).filter(x=>x.n>=r.data.q.length).length>1))};
async function state(ids,all){same();if(!SRV&&Date.now()-tryAt<3e5)return new Set();
  ids=ids.filter(i=>{const r=!isTmp(i)&&rowOf(i);return r&&LK.includes(r.kind)&&(all||!frozen(i))});if(SRV&&!ids.length)return new Set();
  const ch=new Set();tryAt=Date.now();
  for(let k=0;k<Math.max(1,ids.length);k+=200){let R;try{R=await rpc('lern_state',{ids:ids.slice(k,k+200)});SRV=true}catch(e){if(e.status===404)SRV=false;return ch}
    for(const id in R){const a={...R[id]},b={...(ST[id]||{})};delete a.left;delete b.left;const diff=JSON.stringify(a)!==JSON.stringify(b);ST[id]=R[id];if(OBJ[id])put(+id,OBJ[id],R[id]);if(diff)ch.add(+id)}}
  return ch}
const redo=ch=>{if(ch.size&&cur&&shown==='pChat'&&(!cur.grp||gtab===0))cur.msgs.forEach(m=>{if(ch.has(m.id)&&!m.del)refresh(m)})};
const pull=async m=>{redo(await state([m.id],true));if(cur)refresh(m)};
/* Aufruf mit Meldung bei Fehlern; danach den neuen Stand holen */
const call=async(m,fn,args)=>{try{await rpc(fn,args);await pull(m);return true}catch(e){bad(e);pull(m);return false}};
async function post(c,k,d,s){try{const r=await rpc('lern_post',{c:c.id,k,d,s:s||null});(RAW[c.id]||(RAW[c.id]=new Map())).set(r.id,r);await state([r.id],true);applyChat(c);if(cur===c)scrollEnd(true);markRead(c);return true}catch(e){bad(e);return false}}
if(LV){
  const _tm=toMsg;toMsg=function(r){const m=_tm(r);if(!(LK.includes(r.kind)||r.kind==='qa')||!r.data)return m;same();
    try{let o=OBJ[r.id];if(!o){o=OBJ[r.id]=build(r);if(ST[r.id])put(r.id,o,ST[r.id])}m.t=r.kind;m.text='';m[r.kind]=o;if(r.kind==='task')m.focus=o.focus}catch(e){console.warn(e)}return m};
  const _lr=loadReacts;loadReacts=async function(ids,replace){await _lr(ids,replace);redo(await state(ids,Date.now()-lastFull>3e5));
    // „Auch in meinen Karten“: alle 10 Minuten nach Neuem sehen
    if(SRV&&Date.now()-autoAt>6e5&&C.length){autoAt=Date.now();for(const c of C)if(c.grp&&kk(c).auto)await kkLoad(c)}};
  // Duell, Aufgabe, Test und Wahl gehören zu ihrer Gruppe, weiterleiten geht nicht
  const _cx=window.ctxItems;window.ctxItems=(L,m)=>{if(_cx)_cx(L,m);if(H[m.t])for(let i=L.length-1;i>=0;i--)if(['Weiterleiten','Kopieren'].includes(L[i][0]))L.splice(i,1)}}

const X={
  duel:'<svg viewBox="0 0 24 24"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
  task:'<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="16" rx="3"/><path d="M9 5V3.5h6V5M9 13.5l2.2 2.2L15.5 11"/></svg>',
  vote:'<svg viewBox="0 0 24 24"><path d="M4 13h16v7H4zM7 13l2-9h6l2 9M10 8.5l1.5 1.5L14.5 7"/></svg>',
  test:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4"/></svg>',
  ask:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H11l-4 4v-4H4zM10 9a2 2 0 1 1 2.6 1.9c-.4.1-.6.4-.6.8M12 13.4v.1"/></svg>',
  stuck:'<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V5M19 20v-6M3 20h18"/></svg>',
  cap:'<svg viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.2 9 2.2 12 0v-5"/></svg>',
  hist:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z"/></svg>',
  seal:'<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  flag:'<svg viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-2 4 2 4H6"/></svg>'};
const who=u=>u===0?'Du':esc(U[u]?U[u].fn:'?'),rnd=n=>Math.floor(Math.random()*n),mix=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const isT=()=>!!((LV||adminMode)&&U[0]&&(LV?amTeacher(cur):(U[0].admin||tchIn(cur,0)))),   // Lehrer-Rechte nur in Klassen-/Lehrgangs-Gruppen (Teil 26)
lead=c=>isT()||(c.admins||[]).includes(0);
// Karten der Gruppe prüfen: Lehrer und Klassensprecher
const isKS=c=>((c.roles&&c.roles[0])||[]).some(r=>r==='ks1'||r==='ks2'),canCheck=c=>isT()||isKS(c);
const flat=a=>plain(a).replace(/([,;:(]|\b(?:oder|und))\s*\n\s*/g,'$1 ').replace(/\s*\n\s*(?=(?:oder|und)\b|\()/g,' ').replace(/\s*\n\s*/g,' · ').replace(/\s+/g,' ').trim(),nK=n=>n===1?'1 Karte':n+' Karten';
const upd=(c,m)=>{if(cur===c&&shown==='pChat'&&(!c.grp||gtab===0))refresh(m)};
const sys=(c,t)=>push({t:'sys',text:t},c),toChat=f=>{const b=$('gseg').querySelectorAll('button')[0];if(cur.grp&&gtab!==0&&b)b.click();setTimeout(f,120)},goMsg=id=>{closeSheet();toChat(()=>jump(id))};
const pt=(ic,t)=>`<div class="pt">${ic}${t}</div>`;

/* ================= 1) Karten-Duell =================
   Zwei Leute, dieselben Karten in derselben Reihenfolge. Mehr Richtige gewinnt, bei Gleichstand der Schnellere.
   Beide da: live, man sieht den Stand des anderen. Sonst spielt jeder, wann er will. */
const LEN=170,WINS={};
const playable=c=>{const l=flat(c.a).length;return l>0&&l<=LEN};
const pool=d=>CARDS.filter(c=>c.deck===d&&playable(c));
/* Falsche Antworten sind echte Antworten anderer Karten. Was der richtigen Antwort oder der Frage zu ähnlich ist, fällt raus –
   sonst stünden zwei richtige zur Wahl. */
const wset=s=>new Set(flat(s).toLowerCase().match(/[\p{L}\d]{4,}/gu)||[]);
const alike=(p,q)=>{const a=wset(p),b=wset(q),n=[...a].filter(x=>b.has(x)).length;return n/Math.max(1,Math.min(a.size,b.size))};
function quest(c){const a=flat(c.a),seen=new Set([a.toLowerCase()]),o=[];
  const near=l=>l.filter(x=>x!==c&&playable(x)&&alike(x.a,c.a)<.5&&alike(x.q,c.q)<.6).map(x=>flat(x.a)).sort((p,q)=>Math.abs(p.length-a.length)-Math.abs(q.length-a.length)).slice(0,10);
  for(const t of [...mix(near(CARDS.filter(x=>x.deck===c.deck&&x.kind===c.kind))),...mix(near(CARDS))]){if(o.length>2)break;const k=t.toLowerCase();if(!seen.has(k)){seen.add(k);o.push(t)}}
  const all=mix([a,...o]);return {id:c.id,o:all,r:all.indexOf(a)}}
const opp=d=>d.by===0?d.to:d.by,fin=(d,u)=>d.res[u]&&d.res[u].n>=d.q.length;
const winner=d=>{const u=[d.by,d.to],a=d.res[u[0]],b=d.res[u[1]];return a.ok!==b.ok?(a.ok>b.ok?u[0]:u[1]):a.ms===b.ms?null:a.ms<b.ms?u[0]:u[1]};
const secs=ms=>{const s=Math.round(ms/1000);return s<60?s+' Sek.':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' Min.'};
/* Wie steht es zwischen uns? In der App aus allen Duellen gezählt, die auf dem Gerät liegen */
const tally=o=>{if(!LV)return WINS[o]||[0,0];const s=[0,0];Object.keys(OBJ).forEach(id=>{const d=OBJ[id],r=rowOf(+id);if(!r||r.kind!=='duel'||d.to===null||!((d.by===0&&d.to===o)||(d.by===o&&d.to===0))||!fin(d,0)||!fin(d,o))return;const w=winner(d);if(w!==null)s[w===0?0:1]++});return s};
function duelHTML(m){const d=m.duel,o=opp(d),both=d.to!==null&&fin(d,d.by)&&fin(d,d.to),w=both?winner(d):null;
  const side=u=>{const r=u===null?null:d.res[u];return `<div class="dls${both&&w===u?' win':''}">${u===null?'<span class="av q" style="--s:46px">?</span>':av(u,46,false)}<b>${u===null?'Wer will?':who(u)}</b><span>${both?r.ok+' richtig':r&&r.n?(fin(d,u)?'fertig':r.n+'/'+d.q.length):'&nbsp;'}</span></div>`};
  let s='',b='';const watch=d.by!==0&&d.to!==null&&d.to!==0;   // Duell zwischen zwei anderen: nur zuschauen
  if(d.st==='no')s=d.to===0?'Du hast abgelehnt':who(d.to)+' möchte gerade nicht';
  else if(watch)s=both?(w===null?'Unentschieden':who(w)+' hat gewonnen'):d.st==='wait'?who(d.to)+' ist gefragt':'Läuft gerade';
  else if(both){s=w===null?'Unentschieden':w===0?'Du hast gewonnen':who(w)+' hat gewonnen';b=`<button class="btn ghost sm" data-a="res">Ergebnis</button><button class="btn pri sm" data-a="again">Revanche</button>`}
  else if(d.st==='wait'&&d.by!==0)b=(d.to===null?'':`<button class="btn ghost sm" data-a="no">Nicht jetzt</button>`)+`<button class="btn pri sm" data-a="yes">Annehmen</button>`;
  else if(d.st==='wait'){s=d.to===null?'Wartet, bis jemand annimmt':who(d.to)+' ist gefragt'}
  else if(fin(d,0))s=who(o)+' spielt noch';
  else b=`<button class="btn pri sm" data-a="go">${d.res[0]&&d.res[0].n?'Weiterspielen':'Spielen'}</button>`;
  return `<div class="quiz lx">${pt(X.duel,'Karten-Duell')}<div class="qs">${esc(d.title)} · ${nK(d.q.length)}</div><div class="dlv">${side(d.by)}<i>gegen</i>${side(d.to)}</div>${s?`<div class="dlst">${s}</div>`:''}${b?`<div class="lxb">${b}</div>`:''}</div>`}
/* Vorschau: der andere spielt von selbst mit */
function sim(c,m,slow){if(LV)return;const d=m.duel,o=opp(d);if(m._sim||fin(d,o))return;d.res[o]=d.res[o]||{n:0,ok:0,ms:0};const skill=.55+Math.random()*.35;
  const t=()=>{m._sim=setTimeout(()=>{const r=d.res[o];r.n++;if(Math.random()<skill)r.ok++;r.ms+=3500+rnd(5000);if(m.onOpp)m.onOpp();if(fin(d,o)){m._sim=null;ended(c,m)}else{upd(c,m);t()}},slow?700:3200+rnd(3600))};t()}
function ended(c,m){const d=m.duel;if(fin(d,0)&&fin(d,opp(d))&&!d.cnt){d.cnt=1;const w=winner(d),s=WINS[opp(d)]||(WINS[opp(d)]=[0,0]);if(w!==null)s[w===0?0:1]++}upd(c,m)}
/* n Karten eines Moduls zum Ankreuzen; eine Karte braucht mindestens drei Antworten zur Wahl */
const draw=(deck,n)=>{const o=[];for(const x of mix(pool(deck))){if(o.length>=n)break;const q=quest(x);if(q.o.length>2)o.push(q)}return o};
const noCards=()=>openSheet('<div class="stitle">Noch keine passenden Karten</div><div class="stext">Dafür braucht ein Stapel mindestens 5 Karten mit kurzen Antworten. Leg eigene Karten an oder speichere welche aus dem Chat.</div><button class="btn pri" id="ncX" style="margin-top:10px">OK</button>',()=>$('ncX').onclick=closeSheet);
function newDuel(c,title,Q,to){if(LV)return post(c,'duel',{title,to:to===null?null:uu(to),q:Q.map(q=>({c:pack(CARDS[q.id]),o:q.o,r:q.r}))});
  const m={t:'duel',duel:{title,by:0,to,st:'wait',q:Q,res:{}}};sendMine(m);
  setTimeout(()=>{const d=m.duel;if(d.to===null)d.to=mix(c.mem.filter(u=>u!==0&&U[u]&&U[u].on))[0];d.st='run';upd(c,m);toast(U[d.to].fn+' nimmt das Duell an')},2600)}
function duelMaker(){const c=cur,decks=DECKS().filter(d=>pool(d).length>=5);let deck=decks[0],n=10,to=c.grp?null:LV?c.mem.find(u=>u!==0):c.with;if(!deck)return noCards();
  openSheet(`<div class="stitle">Karten-Duell</div><div class="stext">Ihr bekommt dieselben Karten. Wer mehr weiß, gewinnt. Bei Gleichstand zählt die Zeit.</div>
    ${c.grp?`<div class="lbl">Gegen wen?</div><div class="dlw"><button class="on" data-u=""><span class="av q" style="--s:46px">?</span><span>Wer will</span></button>${c.mem.filter(u=>u!==0&&U[u]).map(u=>`<button data-u="${u}">${av(u,46)}<span>${esc(U[u].fn)}</span></button>`).join('')}</div>`:''}
    <div class="lbl">Karten aus</div><div class="chips" id="dlD">${decks.map((d,i)=>`<button class="${i?'':'on'}">${esc(d)}</button>`).join('')}</div>
    <div class="lbl">Wie viele?</div><div class="seg in" id="dlN"><div class="lens"></div><button>5</button><button>10</button><button>15</button></div>
    <button class="btn pri" id="dlGo" style="margin-top:18px">Herausfordern</button>`,()=>{
    $('sb').querySelectorAll('.dlw button').forEach(b=>b.onclick=()=>{to=b.dataset.u===''?null:+b.dataset.u;$('sb').querySelectorAll('.dlw button').forEach(x=>x.classList.toggle('on',x===b))});
    $('dlD').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{deck=decks[i];$('dlD').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});
    seg($('dlN'),1,i=>n=[5,10,15][i]);
    $('dlGo').onclick=()=>{const Q=draw(deck,n);if(Q.length<3)return toast('Aus diesem Stapel geht kein Duell, nimm einen anderen');closeSheet();toChat(()=>newDuel(c,deck,Q,to))}})}
function playDuel(m){const c=cur,d=m.duel,o=opp(d),N=d.q.length,my=d.res[0]||(d.res[0]={n:0,ok:0,ms:0,w:[]});let t0=0,run=true;
  const bar=u=>{const r=d.res[u]||{n:0,ok:0};return `<div class="dlp" data-u="${u}">${av(u,34,false)}<div><b>${who(u)}</b><span class="tr"><i style="width:${r.n/N*100}%"></i></span></div><em>${r.n}/${N}</em></div>`};
  const top=()=>`<div class="dlt">${bar(0)}${bar(o)}</div>`;
  const live=()=>{const open=run&&$('sh').classList.contains('on')&&$('sb').querySelector('.dlg');if(!open)return;[0,o].forEach(u=>{const e=open.querySelector(`.dlp[data-u="${u}"]`),r=d.res[u]||{n:0};if(e){e.querySelector('i').style.width=r.n/N*100+'%';e.querySelector('em').textContent=r.n+'/'+N}});
    if(open.dataset.s==='wait'&&fin(d,o))setTimeout(end,500)};
  d.onOpp=m.onOpp=live;sim(c,m,!U[o].on&&my.n>=N);
  // Stand nach jeder Karte melden (der andere sieht ihn live); die letzte Meldung wird bei schlechtem Netz wiederholt
  let busy=false,again=false;const send=async()=>{if(!LV)return;if(busy){again=true;return}busy=true;const n=my.n;
    try{await rpc('duel_save',{m:m.id,n,ok:my.ok,ms:Math.round(my.ms),w:my.w.map(i=>d.q.findIndex(q=>q.id===i))})}catch(e){if(e.offline&&n>=N)setTimeout(send,4000);else if(!e.offline)bad(e)}
    busy=false;if(again){again=false;send()}else if(n>=N)pull(m)};
  if(my.n>=N)send();
  const count=k=>{if(!run)return;if(!k)return step();$('sb').innerHTML=`<div class="dlg">${top()}<div class="dlc"><b>${k}</b></div></div>`;setTimeout(()=>{if($('sh').classList.contains('on')&&$('sb').querySelector('.dlc'))count(k-1);else run=false},750)};
  const step=()=>{if(my.n>=N)return done();const q=d.q[my.n],k=CARDS[q.id];t0=Date.now();
    $('sb').innerHTML=`<div class="dlg" data-s="q">${top()}<div class="qc glass"><div class="deck">${esc(k.deck)} · Karte ${my.n+1} von ${N}</div><div class="q">${red(k.q)}</div></div><div class="dlo">${q.o.map((t,i)=>`<button data-i="${i}">${esc(t)}</button>`).join('')}</div></div>`;
    $('sb').scrollTop=0;$('sb').querySelectorAll('.dlo button').forEach(b=>b.onclick=()=>pick(b,q,k))};
  const pick=(b,q)=>{const ok=+b.dataset.i===q.r;my.ms+=Math.min(Date.now()-t0,120000);my.n++;if(ok)my.ok++;else my.w.push(q.id);send();
    $('sb').querySelectorAll('.dlo button').forEach((x,i)=>{x.disabled=true;x.classList.add(i===q.r?'ok':x===b?'no':'dim')});live();if(my.n>=N)ended(c,m);else upd(c,m);
    if(ok)setTimeout(()=>{if($('sb').contains(b))step()},700);
    else{$('sb').querySelector('.dlg').insertAdjacentHTML('beforeend','<button class="btn pri" id="dlX" style="margin-top:14px">Weiter</button>');$('dlX').onclick=step;$('dlX').scrollIntoView({block:'nearest',behavior:'smooth'})}};
  const done=()=>{if(fin(d,o))return end();
    $('sb').innerHTML=`<div class="dlg" data-s="wait">${top()}<div class="score"><b>${my.ok}/${N}</b><span>${U[o].on?who(o)+' spielt noch. Das Ergebnis kommt gleich.':who(o)+' spielt später. Das Ergebnis steht dann im Chat.'}</span></div><button class="btn ghost" id="dlE" style="margin-top:8px">Zurück zum Chat</button></div>`;
    $('dlE').onclick=closeSheet;if(!U[o].on){sim(c,m,true)}};
  const end=()=>{if(!run)return;run=false;d.onOpp=m.onOpp=null;ended(c,m);resDuel(m,true)};
  openSheet('<div></div>',()=>my.n>=N?done():my.n?step():count(3))}
function resDuel(m,fresh){const d=m.duel,o=opp(d),w=winner(d),a=d.res[0],b=d.res[o],N=d.q.length,s=tally(o),c=cur;
  const col=(u,r)=>`<div class="dlr${w===u?' win':''}">${av(u,60,false)}<b>${who(u)}</b><strong>${r.ok}<small>/${N}</small></strong><span>${secs(r.ms)}</span></div>`;
  const tie=a.ok===b.ok&&w!==null?'Gleich viele richtig, '+(w===0?'du warst':who(w)+' war')+' schneller.':'';
  openSheet(`<div class="dlg"><div class="stitle" style="text-align:center">${w===null?'Unentschieden':w===0?'Gewonnen':who(w)+' gewinnt'}</div><div class="dlrs">${col(0,a)}${col(o,b)}</div>
    <div class="stext" style="text-align:center">${tie}${tie?'<br>':''}Zwischen euch steht es ${s[0]} : ${s[1]}.</div>
    ${a.w.length?`<div class="section">Wusstest du nicht · ${a.w.length}</div><div class="gcards" id="dlF"></div>`:''}
    <div class="btns" style="margin-top:14px">${a.w.length?'<button class="btn ghost" id="dlS">In meine Karten</button>':''}<button class="btn pri" id="dlA">Revanche</button></div></div>`,()=>{
    a.w.forEach(i=>{const e=document.createElement('div');e.innerHTML=cardHTML(CARDS[i],true);$('dlF').appendChild(e);wireCard(e.querySelector('.kc'),CARDS[i])});
    if($('dlS'))$('dlS').onclick=()=>{const n=saveMany(a.w);toast(n?nK(n)+' gespeichert':'Schon gespeichert');$('dlS').disabled=true};
    $('dlA').onclick=()=>{closeSheet();again(c,m)};if(fresh&&w===0)confetti()})}
// Revanche mit neuen Karten aus demselben Modul; hat man das Modul nicht selbst, kommen dieselben Karten neu gemischt
function again(c,m){const d=m.duel;let Q=draw(CARDS[d.q[0].id].deck,d.q.length);if(Q.length<d.q.length)Q=mix(d.q.map(q=>{const a=q.o[q.r],o=mix(q.o);return {id:q.id,o,r:o.indexOf(a)}}));
  // Neue Duelle laufen nach dem Regelwerk für 2 bis 4 (Teil 25); fehlt es auf dem Server, wie früher 1 gegen 1
  probe2().then(ok=>ok?newDuel2(c,d.title,Q,[opp(d)]):newDuel(c,d.title,Q,opp(d)))}
function wireDuel(w,m){const on=(a,f)=>{const b=w.querySelector(`[data-a="${a}"]`);if(b)b.onclick=e=>{e.stopPropagation();f()}},d=m.duel,c=cur;
  on('yes',async()=>{if(LV){if(!await call(m,'duel_act',{m:m.id,yes:true}))return}else d.st='run';upd(c,m);playDuel(m)});on('no',()=>{if(LV)return call(m,'duel_act',{m:m.id,yes:false});d.st='no';upd(c,m)});on('go',()=>playDuel(m));on('res',()=>resDuel(m));on('again',()=>again(c,m))}

/* ================= 1b) Karten-Duell für 2 bis 4 (Nachrichtenart duel2, Server Teil 25, 16.12.2026) =================
   Ersteller + bis zu 3 andere (Gruppe: auswählen oder „Offen“ = die ersten 3), 5/10/15 Fragen, 24 Std. zum Zusagen,
   24 Std. zum Spielen, Aufgeben, Rangliste (fertig vor nicht fertig, dann Punkte, dann Zeit). Lehrer dürfen mitspielen.
   Alle neuen Duelle laufen so. Kennt der Server Teil 25 nicht (404), legt die App das alte 1-gegen-1-Duell an (oben);
   alte Duelle bleiben, wie sie sind. In der Vorschau (chat.html) spielen die anderen von selbst mit. */
let SRV2=LV?null:true,try2=0,OBJ2={},ST2={},SID2='';
const same2=()=>{if(LV&&S&&SID2!==S.uid){SID2=S.uid;OBJ2={};ST2={}}};
async function probe2(){if(SRV2===true)return true;if(SRV2===false&&Date.now()-try2<3e5)return false;try2=Date.now();
  try{await rpc('duel2_state',{ids:[]});SRV2=true}catch(e){if(!e.offline)SRV2=false}return SRV2===true}
const D2H=864e5,NS2=[5,10,15],RC2=2*Math.PI*21;
const I2={yes:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',no:'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  inv:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 8.5V12l2.2 1.4"/></svg>',plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'};
const N2=d=>d.q.length;
const in2=d=>d.P.filter(u=>d.pl[u]&&(d.pl[u].st==='yes'||d.pl[u].st==='gave'));
const pend2=d=>d.P.filter(u=>d.pl[u]&&d.pl[u].st==='inv');
const fin2=(d,u)=>!!d.pl[u]&&d.pl[u].st==='yes'&&d.pl[u].n>=N2(d);
const whoA=u=>u===0?'dich':who(u);
const names2=l=>l.length<2?l.map(whoA).join(''):l.slice(0,-1).map(whoA).join(', ')+' und '+whoA(l[l.length-1]);
const left2=t=>{const s=Math.max(0,t-Date.now())/1000;return s>=3600?'noch '+Math.ceil(s/3600)+' Std.':s>=60?'noch '+Math.ceil(s/60)+' Min.':'gleich vorbei'};
const blank2=()=>({st:'inv',n:0,ok:0,ms:0,w:[]});
// Unter einer Minute mit Zehnteln: bei vier Spielern liegen Zeiten oft in derselben Sekunde
const secs2=ms=>ms<59950?(Math.round(ms/100)/10).toLocaleString('de-DE')+' Sek.':secs(ms);
function mk2(by,title,Q,inv,open,at){const d={title,by,q:Q,open:!!open,st:'wait',why:'',P:[by],pl:{},invEnd:(at||Date.now())+D2H,playEnd:0};
  d.pl[by]={...blank2(),st:'yes'};(inv||[]).forEach(u=>{if(u!==by&&!d.pl[u]){d.P.push(u);d.pl[u]=blank2()}});return d}
/* Rangliste: fertig gespielt vor aufgegeben/nicht fertig; dann Punkte, dann Zeit. Gleiche Punkte und Zeit = gleicher Platz */
function rank2(d){const A=in2(d),f=u=>fin2(d,u)&&!d.pl[u].unf,P=d.pl;
  const a=A.filter(f).sort((x,y)=>P[y].ok-P[x].ok||P[x].ms-P[y].ms),b=A.filter(u=>!f(u)).sort((x,y)=>P[y].ok-P[x].ok||P[y].n-P[x].n),o=[];
  a.forEach((u,i)=>o.push({u,fin:true,place:i&&P[a[i-1]].ok===P[u].ok&&P[a[i-1]].ms===P[u].ms?o[i-1].place:i+1}));
  b.forEach((u,i)=>{const k=a.length+i;o.push({u,fin:false,place:i&&P[b[i-1]].ok===P[u].ok&&P[b[i-1]].n===P[u].n?o[k-1].place:k+1})});return o}

/* Server: Stand eintragen (der eigene Stand auf dem Gerät gewinnt, wenn er schon weiter ist) */
function build2(r){const d=r.data||{},id=r.id;return mk2(r.sender?ux(r.sender):-1,d.title||'',(d.q||[]).map((q,i)=>({id:addMC(q.c,id+':d'+i),o:q.o,r:q.r})),[],false,Date.parse(r.created_at)||Date.now())}
function put2(o,s){if(!s)return;o.sv=s;Object.assign(o,{st:s.st,open:!!s.open,why:s.why||'',invEnd:Date.now()+(s.inv_left||0)*1e3,playEnd:s.play_left==null?0:Date.now()+s.play_left*1e3});
  const P=[],pl={};(s.pl||[]).forEach(x=>{const u=ux(x.u),a=o.pl[u];P.push(u);
    if(u===0&&a&&a.st==='yes'&&x.st==='yes'&&a.n>x.n){pl[u]=a;return}
    pl[u]={st:x.st,n:x.n,ok:x.ok,ms:x.ms,unf:!!x.unf,w:u===0?(x.w||[]).map(k=>o.q[k]&&o.q[k].id).filter(v=>v!==undefined):[]}});
  if(P.length){o.P=P;o.pl=pl}if(o.onOpp)o.onOpp()}
const frozen2=id=>{const s=ST2[id];return !!s&&(s.st==='end'||s.st==='off')};
async function state2(ids,all){same2();const ch=new Set();if(SRV2===false&&Date.now()-try2<3e5)return ch;
  ids=ids.filter(i=>{const r=!isTmp(i)&&rowOf(i);return r&&r.kind==='duel2'&&(all||!frozen2(i))});if(!ids.length)return ch;
  for(let k=0;k<ids.length;k+=200){let R;try{R=await rpc('duel2_state',{ids:ids.slice(k,k+200)});SRV2=true}catch(e){if(e.status===404){SRV2=false;try2=Date.now()}return ch}
    for(const id in R){const a={...R[id]},b={...(ST2[id]||{})};['inv_left','play_left'].forEach(x=>{delete a[x];delete b[x]});
      if(JSON.stringify(a)!==JSON.stringify(b))ch.add(+id);ST2[id]=R[id];if(OBJ2[id])put2(OBJ2[id],R[id])}}
  return ch}
const pull2=async m=>{redo(await state2([m.id],true));if(cur)refresh(m)};
const call2=async(m,fn,args)=>{try{await rpc(fn,args);await pull2(m);return true}catch(e){bad(e);pull2(m);return false}};
async function post2(c,d){try{const r=await rpc('duel2_post',{c:c.id,d});(RAW[c.id]||(RAW[c.id]=new Map())).set(r.id,r);await state2([r.id],true);applyChat(c);if(cur===c)scrollEnd(true);markRead(c);return true}
  catch(e){if(e.status===404){SRV2=false;try2=Date.now()}bad(e);return false}}
if(LV){
  const _tm2=toMsg;toMsg=function(r){const m=_tm2(r);if(r.kind!=='duel2'||!r.data)return m;same2();
    try{let o=OBJ2[r.id];if(!o){o=OBJ2[r.id]=build2(r);if(ST2[r.id])put2(o,ST2[r.id])}m.t='duel2';m.text='';m.duel2=o}catch(e){console.warn(e)}return m};
  const _lr2=loadReacts;loadReacts=async function(ids,replace){await _lr2(ids,replace);redo(await state2(ids,Date.now()-lastFull>3e5))}}

/* Vorschau: dieselben Regeln wie der Server */
function answer2(c,m,u,yes){const d=m.duel2;if(d.st!=='wait')return false;
  if(d.open&&!d.pl[u]){if(!yes||in2(d).length>=4)return false;d.P.push(u);d.pl[u]={...blank2(),st:'yes'}}
  else if(d.pl[u]&&d.pl[u].st==='inv')d.pl[u].st=yes?'yes':'no';else return false;
  check2(c,m);return true}
function start2(c,m){const d=m.duel2;d.st='run';d.playEnd=Date.now()+D2H;pend2(d).forEach(u=>d.pl[u].st='late');
  sys(c,'Das Karten-Duell „'+d.title+'“ beginnt – '+in2(d).length+' Spieler');in2(d).forEach(u=>{if(u!==0)sim2(c,m,u)});upd(c,m)}
function check2(c,m){if(LV)return;const d=m.duel2;
  if(d.st==='wait'){const y=in2(d).length;if((d.open?y>=4:!pend2(d).length)||Date.now()>d.invEnd){if(y>=2)return start2(c,m);d.st='off';d.why='none'}}
  if(d.st==='run'){const open=d.P.filter(u=>d.pl[u].st==='yes'&&d.pl[u].n<N2(d));
    if(!open.length||Date.now()>d.playEnd){d.st='end';open.forEach(u=>d.pl[u].unf=true);const w=rank2(d).filter(x=>x.place===1&&x.fin);
      sys(c,w.length===1?(w[0].u===0?'Du gewinnst':U[w[0].u].fn+' gewinnt')+' das Karten-Duell „'+d.title+'“':'Das Karten-Duell „'+d.title+'“ endet unentschieden');if(d.onOpp)d.onOpp()}}
  upd(c,m)}
function sim2(c,m,u){if(LV||!U[u]||!U[u].on)return;const d=m.duel2,p=d.pl[u],sk=.55+Math.random()*.35;
  const t=()=>setTimeout(()=>{if(d.st!=='run'||p.st!=='yes'||p.n>=N2(d))return;p.n++;if(Math.random()<sk)p.ok++;p.ms+=3000+rnd(5000);if(d.onOpp)d.onOpp();check2(c,m);if(d.st==='run')t()},2600+rnd(3400));t()}
function invite2(c,m){if(LV)return;const d=m.duel2;
  const L=d.open?mix(c.mem.filter(u=>u!==0&&U[u]&&U[u].on)).slice(0,3):pend2(d).filter(u=>u!==0&&U[u]&&U[u].on);
  L.forEach((u,i)=>setTimeout(()=>{const yes=d.open||Math.random()<.85;if(answer2(c,m,u,yes))toast(U[u].fn+(yes?' macht beim Duell mit':' möchte gerade nicht'))},1500+i*1100+rnd(900)))}
async function act2(m,a){const d=m.duel2,c=cur;if(LV)return call2(m,'duel2_act',{m:m.id,a});
  if(a==='yes'||a==='no'){if(!answer2(c,m,0,a==='yes'))return false}
  else if(a==='start'){if(in2(d).length<2)return false;start2(c,m)}
  else if(a==='cancel'){d.st='off';d.why='cancel'}
  else if(a==='gave'){if(d.pl[0])d.pl[0].st='gave';check2(c,m)}
  upd(c,m);return true}

/* Anlegen */
function newDuel2(c,title,Q,to){if(LV)return post2(c,{title,q:Q.map(q=>({c:pack(CARDS[q.id]),o:q.o,r:q.r})),to:c.grp?to.map(uu):[]});
  const m={t:'duel2',duel2:mk2(0,title,Q,c.grp?to:[c.with],c.grp&&!to.length)};sendMine(m);invite2(c,m)}
async function duelGo(){if(!LV||await probe2())return duel2Maker();duelMaker()}
// Duell-Rangliste (chat-rang.js): „Zum Duell herausfordern“ öffnet dieses Blatt mit der Person schon ausgewählt
window.duelMit=async pre=>{if(!cur)return;if(!LV||await probe2())return duel2Maker(pre);duelMaker()};
function duel2Maker(pre){const c=cur,decks=DECKS().filter(d=>pool(d).length>=5);let deck=decks[0],n=10;if(!deck)return noCards();
  const others=c.grp?c.mem.filter(u=>u!==0&&U[u]):[];let sel=(pre||[]).filter(u=>others.includes(u)).slice(0,3);
  openSheet(`<div class="stitle">Karten-Duell</div><div class="stext">Alle bekommen dieselben Karten. Wer am meisten weiß, gewinnt. Bei Gleichstand zählt die Zeit.</div>
    ${c.grp?`<div class="lbl d2l">Mit wem?<em id="d2C">bis zu 3</em></div><div class="dlw" id="d2W"><button class="on" data-u=""><span class="av q" style="--s:46px">?</span><span>Offen</span></button>${others.map(u=>`<button data-u="${u}">${av(u,46,false)}<span>${esc(U[u].fn)}</span></button>`).join('')}</div><div class="d2h" id="d2H"></div>`:''}
    <div class="lbl">Karten aus</div><div class="chips" id="dlD">${decks.map((d,i)=>`<button class="${i?'':'on'}">${esc(d)}</button>`).join('')}</div>
    <div class="lbl">Wie viele Fragen?</div><div class="seg in" id="dlN"><div class="lens"></div>${NS2.map(x=>`<button>${x}</button>`).join('')}</div>
    <div class="d2h" id="d2T"></div>
    <button class="btn pri" id="dlGo" style="margin-top:16px">Herausfordern</button>`,()=>{
    const pick=i=>{n=NS2[i];sync()};
    const sync=()=>{const W=$('d2W');
      if(W){W.querySelectorAll('button').forEach(b=>{const u=b.dataset.u===''?null:+b.dataset.u;b.classList.toggle('on',u===null?!sel.length:sel.includes(u));b.classList.toggle('full',u!==null&&sel.length>=3&&!sel.includes(u))});
        $('d2C').textContent=sel.length?sel.length+' von 3 gewählt':'bis zu 3';
        $('d2H').textContent=sel.length?'Startet, sobald '+names2(sel)+(sel.length>1?' zugesagt haben.':' zugesagt hat.'):'Offen: Die ersten 3, die mitmachen, sind dabei.'}
      // Fragenzahl, die der Stapel nicht hergibt, ist ausgegraut
      const k=pool(deck).length;$('dlN').querySelectorAll('button').forEach((b,i)=>b.disabled=NS2[i]>k);
      if(n>k){n=NS2.filter(x=>x<=k).pop()||5;seg($('dlN'),NS2.indexOf(n),pick)}
      $('d2T').textContent='Etwa '+Math.max(1,Math.round(n/3))+' Min. Spielzeit · 24 Std. Zeit zum Spielen'};
    if($('d2W'))$('d2W').querySelectorAll('button').forEach(b=>b.onclick=()=>{const u=b.dataset.u===''?null:+b.dataset.u;
      if(u===null)sel=[];else if(sel.includes(u))sel=sel.filter(x=>x!==u);else if(sel.length>=3)return toast('Höchstens 4 Spieler – du und 3 andere');else sel.push(u);sync()});
    $('dlD').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{deck=decks[i];$('dlD').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));sync()});
    seg($('dlN'),1,pick);sync();
    $('dlGo').onclick=()=>{const Q=draw(deck,n);if(Q.length<3)return toast('Aus diesem Stapel geht kein Duell, nimm einen anderen');closeSheet();toChat(()=>newDuel2(c,deck,Q,c.grp?sel:[]))}})}
function again2(c,m){const d=m.duel2,k=d.q.find(q=>CARDS[q.id]);let Q=k?draw(CARDS[k.id].deck,N2(d)):[];
  if(Q.length<N2(d))Q=mix(d.q.map(q=>{const a=q.o[q.r],o=mix(q.o);return {id:q.id,o,r:o.indexOf(a)}}));
  toChat(()=>newDuel2(c,d.title,Q,in2(d).filter(u=>u!==0)))}

/* Karte im Chat */
function duel2HTML(m){const d=m.duel2,N=N2(d),me=d.pl[0];let h='',s='',b='';
  const head=`<div class="pt">${X.duel}Karten-Duell<span class="d2ph d2-${d.st}">${{wait:'Einladung',run:'Läuft',end:'Beendet',off:'Fällt aus'}[d.st]||''}</span></div><div class="qs">${esc(d.title)} · ${N} Fragen</div>`;
  if(d.st==='wait'||d.st==='off'){
    const S=d.P.map(u=>{const p=d.pl[u].st,t=u===d.by?['yes','lädt ein']:p==='yes'?['yes','dabei']:p==='no'?['no','nicht jetzt']:p==='late'?['no','zu spät']:['inv','gefragt'];
      return `<div class="d2s"><span class="d2a">${av(u,40,false)}<i class="d2b ${t[0]}">${I2[t[0]]}</i></span><b>${who(u)}</b><span class="${t[0]==='inv'?'':t[0]}">${t[1]}</span></div>`});
    if(d.open&&d.st==='wait')for(let i=d.P.length;i<4;i++)S.push(`<div class="d2s"><span class="d2a"><span class="av q d2f" style="--s:40px">${I2.plus}</span></span><b class="d2fb">Platz frei</b><span>&nbsp;</span></div>`);
    h=`<div class="d2ss" style="--n:${S.length}">${S.join('')}</div>`;
    if(d.st==='off')s=d.why==='cancel'?'Abgesagt':'Niemand hat zugesagt';
    else{const P=pend2(d),y=in2(d).length,dl=left2(d.invEnd);
      if(d.by===0){s=d.open?(4-y)+(4-y===1?' Platz ist':' Plätze sind')+' frei<small>Startet, wenn alle Plätze voll sind · '+dl+'</small>':P.length?'Wartet auf '+names2(P)+'<small>Startet, wenn alle geantwortet haben · '+dl+'</small>':'Startet gleich';
        b=`<button class="btn ghost sm" data-a="cancel">Absagen</button><button class="btn pri sm" data-a="start"${y<2?' disabled':''}>Jetzt starten${y>=2?' · '+y:''}</button>`}
      else if(me&&me.st==='inv'){s=who(d.by)+' fordert dich heraus<small>'+dl+' zum Zusagen</small>';b=`<button class="btn ghost sm" data-a="no">Nicht jetzt</button><button class="btn pri sm" data-a="yes">Mitmachen</button>`}
      else if(d.open&&!me&&y<4){s='Wer will mitmachen?<small>'+dl+'</small>';b=`<button class="btn pri sm" data-a="yes">Mitmachen</button>`}
      else if(me&&me.st==='yes')s='Du bist dabei'+(P.length?'<small>Wartet noch auf '+names2(P)+'</small>':'');
      else if(me&&me.st==='no')s='Du hast abgesagt';
      else s=P.length?'Wartet auf '+names2(P):'Wartet auf Zusagen'}}
  else{const R=d.st==='end'?rank2(d):null,L=R?R.map(x=>x.u):in2(d),win=R?R.filter(x=>x.place===1&&x.fin).map(x=>x.u):[];
    h=`<div class="d2rs">${L.map(u=>{const p=d.pl[u],x=R&&R.find(r=>r.u===u),gv=p.st==='gave'||p.unf;
      const tag=p.st==='gave'?'<em class="gv">aufgegeben</em>':p.unf?'<em class="gv">nicht fertig</em>':fin2(d,u)?(R?`<em>${secs2(p.ms)}</em>`:'<em class="ok">fertig</em>'):`<em>${p.n}/${N}</em>`;
      return `<div class="d2r${gv?' gv':''}${win.length===1&&win[0]===u?' win':''}">${R?`<span class="d2p">${x.place}</span>`:''}${av(u,28,false)}<div class="d2m"><b><span>${who(u)}</span>${tag}</b><span class="tr"><i style="width:${p.n/N*100}%"></i></span></div>${R?`<span class="d2pt">${p.ok}<small>/${N}</small></span>`:''}</div>`}).join('')}</div>`;
    const out=d.P.filter(u=>d.pl[u].st==='late'||d.pl[u].st==='no'),mine=me&&(me.st==='yes'||me.st==='gave');
    if(d.st==='run'){const f=in2(d).filter(u=>fin2(d,u)||d.pl[u].st==='gave').length;s=f+' von '+in2(d).length+' fertig<small>'+left2(d.playEnd)+' zum Spielen'+(out.length?' · ohne '+names2(out):'')+'</small>';
      b=me&&me.st==='yes'&&!fin2(d,0)?`<button class="btn pri sm" data-a="go">${me.n?'Weiterspielen':'Spielen'}</button>`:`<button class="btn ghost sm" data-a="res">Zwischenstand</button>`}
    else{s=win.length===1?(win[0]===0?'Du hast gewonnen':who(win[0])+' hat gewonnen'):R.some(x=>x.fin)?'Unentschieden':'Niemand ist fertig geworden';
      b=`<button class="btn ghost sm" data-a="res">Rangliste</button>`+(mine?`<button class="btn pri sm" data-a="again">Revanche</button>`:'')}}
  return `<div class="quiz lx d2">${head}${h}${s?`<div class="dlst">${s}</div>`:''}${b?`<div class="lxb">${b}</div>`:''}</div>`}
function wireDuel2(w,m){const on=(a,f)=>{const b=w.querySelector(`[data-a="${a}"]`);if(b)b.onclick=e=>{e.stopPropagation();f()}},c=cur;
  on('yes',()=>act2(m,'yes'));on('no',()=>act2(m,'no'));on('start',()=>act2(m,'start'));
  on('cancel',()=>confirm2('Duell absagen?','Alle Eingeladenen sehen, dass es abgesagt ist.','Absagen',()=>act2(m,'cancel')));
  on('go',()=>play2(m));on('res',()=>res2(m));on('again',()=>again2(c,m))}

/* Spielen: oben die Ringe aller Spieler (live), Aufgeben jederzeit */
function rings2(d){const N=N2(d);return `<div class="d2g">${in2(d).map(u=>{const p=d.pl[u];return `<div class="d2c${fin2(d,u)?' fin':''}${p.st==='gave'?' gave':''}" data-u="${u}"><span class="d2rc"><svg viewBox="0 0 48 48"><circle class="bg" cx="24" cy="24" r="21"/><circle class="fg" cx="24" cy="24" r="21" stroke-dasharray="${RC2}" style="stroke-dashoffset:${RC2*(1-p.n/N)}"/></svg>${av(u,38,false)}</span><b>${who(u)}</b><em>${p.st==='gave'?'aufgegeben':fin2(d,u)?p.ok+' richtig':p.n+'/'+N}</em></div>`}).join('')}</div>`}
function play2(m){const c=cur,d=m.duel2,N=N2(d),my=d.pl[0];if(!my||my.st!=='yes')return;my.w=my.w||[];let t0=0,run=true;
  const shown=()=>run&&$('sh').classList.contains('on')&&$('sb').querySelector(`.dlg[data-d2="${m.id}"]`);
  const head=t=>`<div class="d2t"><span>${t}</span>${my.n<N?`<button class="btn ghost sm" data-g="1">${X.flag}Aufgeben</button>`:''}</div>${rings2(d)}`;
  const live=()=>{const o=shown();if(!o)return;o.querySelectorAll('.d2c').forEach(r=>{const u=+r.dataset.u,p=d.pl[u];if(!p)return;r.classList.toggle('fin',fin2(d,u));r.classList.toggle('gave',p.st==='gave');
      r.querySelector('.fg').style.strokeDashoffset=RC2*(1-p.n/N);r.querySelector('em').textContent=p.st==='gave'?'aufgegeben':fin2(d,u)?p.ok+' richtig':p.n+'/'+N});
    if(o.dataset.s==='wait'&&d.st==='end')setTimeout(end,500)};
  d.onOpp=live;
  // Stand nach jeder Karte melden; die letzte Meldung wird bei schlechtem Netz wiederholt
  let busy=false,again=false;const send=async()=>{if(!LV)return;if(busy){again=true;return}busy=true;const n=my.n;
    try{await rpc('duel2_save',{m:m.id,n,ok:my.ok,ms:Math.round(my.ms),w:my.w.map(i=>d.q.findIndex(q=>q.id===i))})}catch(e){if(e.offline&&n>=N)setTimeout(send,4000);else if(!e.offline)bad(e)}
    busy=false;if(again){again=false;send()}else if(n>=N)pull2(m)};
  if(my.n>=N)send();
  const give=()=>{const g=$('sb').querySelector('.d2t');if(!g||$('d2cf'))return;
    g.insertAdjacentHTML('afterend',`<div class="d2cf" id="d2cf"><p><b>Aufgeben?</b> Deine ${N-my.n} offenen Fragen zählen als falsch. Du stehst dann hinter allen, die fertig spielen.</p><div class="lxb"><button class="btn ghost sm" id="d2N">Weiterspielen</button><button class="btn sm d2no" id="d2Y">Aufgeben</button></div></div>`);
    $('d2N').onclick=()=>$('d2cf').remove();$('d2Y').onclick=()=>{run=false;d.onOpp=null;closeSheet();act2(m,'gave')}};
  const wireG=()=>{const b=$('sb').querySelector('[data-g]');if(b)b.onclick=give};
  const count=k=>{if(!run)return;if(!k)return step();$('sb').innerHTML=`<div class="dlg" data-d2="${m.id}">${head('Gleich geht’s los')}<div class="dlc"><b>${k}</b></div></div>`;wireG();setTimeout(()=>{if(shown()&&!$('d2cf'))count(k-1);else if(!shown())run=false;else setTimeout(()=>count(k),400)},750)};
  const step=()=>{if(!run)return;if(my.n>=N)return done();const q=d.q[my.n],k=CARDS[q.id];t0=Date.now();
    $('sb').innerHTML=`<div class="dlg" data-d2="${m.id}" data-s="q">${head('Frage '+(my.n+1)+' von '+N)}<div class="qc glass"><div class="deck">${esc(k.deck)}</div><div class="q">${red(k.q)}</div></div><div class="dlo">${q.o.map((t,i)=>`<button data-i="${i}">${esc(t)}</button>`).join('')}</div></div>`;
    wireG();$('sb').scrollTop=0;$('sb').querySelectorAll('.dlo button').forEach(b=>b.onclick=()=>pick(b,q))};
  const pick=(b,q)=>{if(b.disabled||my.st!=='yes')return;const ok=+b.dataset.i===q.r;my.ms+=Math.min(Date.now()-t0,120000);my.n++;if(ok)my.ok++;else my.w.push(q.id);send();
    $('sb').querySelectorAll('.dlo button').forEach((x,i)=>{x.disabled=true;x.classList.add(i===q.r?'ok':x===b?'no':'dim')});
    if($('d2cf'))$('d2cf').remove();if(my.n>=N){const g=$('sb').querySelector('[data-g]');if(g)g.remove()}
    live();check2(c,m);upd(c,m);
    if(ok)setTimeout(()=>{if(shown()&&$('sb').contains(b))step()},700);
    else{$('sb').querySelector('.dlg').insertAdjacentHTML('beforeend',`<button class="btn pri" id="dlX" style="margin-top:14px">${my.n>=N?'Fertig':'Weiter'}</button>`);$('dlX').onclick=step;$('dlX').scrollIntoView({block:'nearest',behavior:'smooth'})}};
  const done=()=>{if(d.st==='end')return end();const r=rank2(d).filter(x=>x.fin),me=r.find(x=>x.u===0);
    $('sb').innerHTML=`<div class="dlg" data-d2="${m.id}" data-s="wait">${head('Du bist fertig')}<div class="score"><b>${my.ok}/${N}</b><span>${me&&r.length>1?'Unter den Fertigen gerade Platz '+me.place+'. ':''}Die Rangliste steht, wenn alle fertig sind oder die Zeit um ist (${left2(d.playEnd)}).</span></div><button class="btn ghost" id="dlE" style="margin-top:8px">Zurück zum Chat</button></div>`;
    $('dlE').onclick=closeSheet};
  const end=()=>{if(!run)return;run=false;d.onOpp=null;res2(m,true)};
  openSheet('<div></div>',()=>my.n>=N?done():my.n?step():count(3))}

/* Rangliste (auch als Zwischenstand, solange noch jemand spielt) */
function res2(m,fresh){const c=cur,d=m.duel2,N=N2(d),R=rank2(d),endL=d.st==='end',win=R.filter(x=>x.place===1&&x.fin).map(x=>x.u),my=d.pl[0];
  const t=!endL?'Zwischenstand':win.length===1?(win[0]===0?'Gewonnen':who(win[0])+' gewinnt'):'Unentschieden';
  let tie='';if(endL&&R.length>1&&R[0].fin&&R[1].fin&&d.pl[R[0].u].ok===d.pl[R[1].u].ok&&R[0].place!==R[1].place)tie='Gleich viele Punkte – '+(R[0].u===0?'du warst ':who(R[0].u)+' war ')+secs2(d.pl[R[1].u].ms-d.pl[R[0].u].ms)+' schneller.';
  const row=x=>{const p=d.pl[x.u],sub=p.st==='gave'?'<span class="gv">aufgegeben</span>':p.unf?'<span class="gv">bis zum Schluss nicht fertig</span>':x.fin?`<span>${secs2(p.ms)}</span>`:`<span>spielt noch · ${p.n}/${N}</span>`;
    return `<div class="d2k${endL&&win.length===1&&win[0]===x.u?' win':''}"><span class="d2p">${x.fin||endL?x.place:'–'}</span>${av(x.u,40,false)}<div class="d2m"><b>${who(x.u)}</b>${sub}</div><strong>${p.ok}<small>/${N}</small></strong></div>`};
  const W=my?(my.w||[]).filter(i=>CARDS[i]):[],again=endL&&my&&(my.st==='yes'||my.st==='gave');
  openSheet(`<div class="dlg"><div class="stitle" style="text-align:center">${t}</div><div class="stext" style="text-align:center">${esc(d.title)} · ${N} Fragen${endL?'':' · '+left2(d.playEnd)}</div><div class="d2rk">${R.map(row).join('')}</div>${tie?`<div class="stext" style="text-align:center">${tie}</div>`:''}
    ${W.length?`<div class="section">Wusstest du nicht · ${W.length}</div><div class="gcards" id="dlF"></div>`:''}
    ${W.length||again?`<div class="btns" style="margin-top:14px">${W.length?'<button class="btn ghost" id="dlS">In meine Karten</button>':''}${again?'<button class="btn pri" id="dlA">Revanche</button>':''}</div>`:''}</div>`,()=>{
    W.forEach(i=>{const e=document.createElement('div');e.innerHTML=cardHTML(CARDS[i],true);$('dlF').appendChild(e);wireCard(e.querySelector('.kc'),CARDS[i])});
    if($('dlS'))$('dlS').onclick=()=>{const n=saveMany(W);toast(n?nK(n)+' gespeichert':'Schon gespeichert');$('dlS').disabled=true};
    if($('dlA'))$('dlA').onclick=()=>{closeSheet();again2(c,m)};if(fresh&&endL&&win.length===1&&win[0]===0)confetti()})}

/* ================= 2) Aufgaben vom Lehrer =================
   Karten, eine Frist, fertig ist, wer alle einmal gelernt hat. Der Lehrer sieht, wer fertig ist – keine Fehler.
   Die anderen sehen nur, wie viele fertig sind. */
const pupils=(c,t)=>c.mem.filter(u=>U[u]&&!tchIn(c,u)&&u!==t.by);
// wie viele sind fertig / gibt es – in der App zählt der Server (Namen bekommt nur der Lehrer)
const tally2=(c,t,f)=>{if(LV)return t.sv?[t.sv.n,t.sv.all]:[0,pupils(c,t).length];const P=pupils(c,t);return [P.filter(f).length,P.length]};
const boss=t=>t.by===0||!!(LV&&tchIn(cur,0));   // wer die Aufgabe gestellt hat; jeder Lehrer der Gruppe sieht den Stand auch
/* eigene Nachricht für alle zurückziehen */
const undo=async(m,t)=>{if(LV){try{await api('messages?id=eq.'+m.id,{method:'PATCH',body:{deleted:true}})}catch(e){return bad(e)}}m.del=true;closeSheet();renderChat(false);toast(t)};
const remind=async m=>{if(LV){try{await rpc('lern_remind',{m:m.id})}catch(e){return bad(e)}}else push({t:'ann',f:0,time:now(),text:'Erinnerung an '+(m.t==='task'?'die Aufgabe':'den Test')+' „'+m[m.t].title+'“, '+due(m[m.t])},cur);closeSheet();toast('Erinnerung steht im Chat')};
const due=t=>{const n=daysTo(t.due),d=new Date(t.due+'T12:00');return n<0?'abgelaufen':n===0?'bis heute':n===1?'bis morgen':'bis '+d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'})};
function taskHTML(m){const t=m.task,c=cur,[n,nP]=tally2(c,t,u=>t.done.includes(u)),mine=boss(t),fi=t.done.includes(0),p=(m.focus.prog[0]||{n:0}).n,N=m.focus.cards.length;
  return `<div class="quiz lx">${pt(X.task,'Aufgabe · '+due(t))}<div class="pq">${esc(t.title)}</div><div class="qs">${N?nK(N):'Ohne Karten'}${t.note?' · '+esc(t.note):''}</div>
   ${!mine&&N?`<div class="tkb"><span class="tr"><i style="width:${fi?100:p/N*100}%"></i></span><em>${fi?N:p}/${N}</em></div>`:''}
   <div class="lxb">${mine?'<button class="btn ghost sm" data-a="who">Wer ist fertig?</button>':fi?'<button class="btn ghost sm" disabled>✓ Fertig</button>':`<button class="btn pri sm" data-a="do">${N?(p?'Weiter lernen':'Jetzt lernen'):'Erledigt'}</button>`}</div>
   <div class="tkf">${n} von ${nP} fertig</div></div>`}
function taskDone(c,m,u){const t=m.task;if(t.done.includes(u))return;if(LV)return call(m,'task_done',{m:m.id});t.done.push(u);upd(c,m)}
const _fp=window.onFocusProg;window.onFocusProg=function(m,p){if(m.t!=='task')return _fp&&_fp(m,p);
  // wie weit man ist, bleibt nur auf dem Gerät (die letzten 40 Aufgaben)
  if(LV){const A=LS.get('lernprog',{});A[m.id]=p;Object.keys(A).slice(0,-40).forEach(k=>delete A[k]);LS.set('lernprog',A)}if(p.n>=m.focus.cards.length)taskDone(cur,m,0)};
function wireTask(w,m){const b=w.querySelector('[data-a="do"]'),s=w.querySelector('[data-a="who"]');
  if(b)b.onclick=e=>{e.stopPropagation();if(m.focus.cards.length)studyFocus(m);else{taskDone(cur,m,0);if(!LV)toast('Als erledigt gemeldet')}};if(s)s.onclick=e=>{e.stopPropagation();taskWho(m)}}
function taskWho(m){const t=m.task,c=cur,P=pupils(c,t),A=P.filter(u=>t.done.includes(u)),B=P.filter(u=>!t.done.includes(u));
  const list=L=>`<div class="group glass">${L.map(u=>`<div class="row">${av(u,32)}<span class="tx"><b>${esc(name(u))}</b></span></div>`).join('')||'<div class="row"><span class="tx"><span>Niemand</span></span></div>'}</div>`;
  openSheet(`<div class="stitle">${esc(t.title)}</div><div class="stext">Aufgabe ${due(t)}${due(t).endsWith('.')?'':'.'} Du siehst nur, wer fertig ist, nicht was jemand falsch hatte. Die Namen sehen nur Lehrer.</div><div class="section">Fertig · ${A.length}</div>${list(A)}<div class="section">Noch offen · ${B.length}</div>${list(B)}
   ${B.length?'<button class="btn pri" id="tkR" style="margin-top:14px">Klasse erinnern</button><div class="hint">Als Ansage im Chat, ohne Namen</div>':''}${t.by===0?'<button class="btn ghost" id="tkX" style="margin-top:8px">Aufgabe zurückziehen</button>':''}`,()=>{
   if($('tkR'))$('tkR').onclick=()=>remind(m);if($('tkX'))$('tkX').onclick=()=>undo(m,'Aufgabe zurückgezogen')})}
function taskMaker(pre){const c=cur,S=[...(pre?[pre]:[]),...DECKS().flatMap(d=>{const I=CARDS.filter(x=>x.deck===d).map(x=>x.id),o=[];   // höchstens 200 Karten je Aufgabe, große Module in Teilen
     for(let i=0;i<I.length;i+=200)o.push({t:d+(I.length>200?' Teil '+(i/200+1):''),ids:I.slice(i,i+200)});return o}),{t:'Ohne Karten',ids:[]}];let s=S[0],d=isoIn(3);
  openSheet(`<div class="stitle">Aufgabe stellen</div><div class="stext">Fertig ist, wer alle Karten einmal gelernt hat. Du siehst, wer fertig ist, aber keine Fehler.</div>
   <div class="lbl">Was lernen?</div><div class="chips" id="tkS">${S.map((x,i)=>`<button class="${i?'':'on'}">${esc(x.t)}${x.ids.length?' ('+x.ids.length+')':''}</button>`).join('')}</div>
   <div class="lbl">Überschrift</div><input class="inp" id="tkT" maxlength="60" value="${esc(s.t)} lernen">
   <div class="lbl">Bis wann?</div><input class="inp" id="tkD" type="date" value="${d}" min="${isoIn(0)}">
   <div class="lbl">Hinweis (freiwillig)</div><input class="inp" id="tkH" maxlength="120" placeholder="z. B. Wortlaute bitte genau">
   <button class="btn pri" id="tkGo" style="margin-top:16px">Aufgabe stellen</button>`,()=>{let auto=true;
   const ok=()=>$('tkGo').disabled=!$('tkT').value.trim()||!$('tkD').value;$('tkT').oninput=()=>{auto=false;ok()};$('tkD').onchange=ok;
   $('tkS').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{s=S[i];$('tkS').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(auto)$('tkT').value=s.ids.length?s.t+' lernen':'';ok()});
   $('tkGo').onclick=()=>{if(LV){const D={title:$('tkT').value.trim(),due:$('tkD').value,note:$('tkH').value.trim(),cards:s.ids.map(i=>pack(CARDS[i]))};closeSheet();return toChat(()=>post(c,'task',D))}
     const m=mkTask($('tkT').value.trim(),s.ids,$('tkD').value,$('tkH').value.trim(),0);closeSheet();toChat(()=>{sendMine(m);
     pupils(c,m.task).slice(0,3).forEach((u,i)=>setTimeout(()=>{if(!m.del)taskDone(c,m,u)},4000+i*3500))})}})}
const mkTask=(title,ids,d,note,by)=>({t:'task',task:{title,due:d,note,by,done:[]},focus:{topic:title,cards:ids,prog:{}}});

/* ================= 3) Klassensprecher-Wahl =================
   Nur Gruppen der Art „Klasse“ ab 5 Mitgliedern. Erst aufstellen, dann geheim wählen. Die zwei mit den meisten Stimmen gewinnen,
   bei Gleichstand um den zweiten Platz gibt es eine Stichwahl. */
const MIN=5,electors=c=>c.mem.filter(u=>U[u]&&!tchIn(c,u)),running=c=>[...c.msgs].reverse().find(m=>m.t==='wahl'&&!m.del&&m.wahl.ph!=='done');
const left=w=>{const h=Math.ceil((w.end-Date.now())/36e5);return h<=24?'noch '+h+' Std.':'noch '+Math.ceil(h/24)+' Tage'};
function wahlHTML(m){const w=m.wahl,c=cur,E=electors(c),nE=LV&&w.sv?w.sv.all:E.length,voter=E.includes(0),me0=w.cand.includes(0),boss=w.by===0||isT();let h='';
  if(w.ph==='cand')h=`<div class="pq">Wer möchte Klassensprecher werden?</div><div class="qs">Aufstellen · ${left(w)}</div><div class="whc">${w.cand.map(u=>`<span>${av(u,42,false)}<small>${who(u)}</small></span>`).join('')||'<em>Noch niemand</em>'}</div>
    ${voter?`<div class="lxb"><button class="btn ${me0?'ghost':'pri'} sm" data-a="me">${me0?'Doch nicht':'Ich stelle mich auf'}</button></div>`:''}${boss?`<button class="link whn" data-a="vote" ${w.cand.length<2?'disabled':''}>${w.cand.length<2?'Ab 2 Leuten kann gewählt werden':'Abstimmung jetzt starten'}</button>`:''}`;
  else if(w.ph==='vote')h=`<div class="pq">${w.run?'Stichwahl um den zweiten Platz':'Klassensprecher wählen'}</div><div class="qs">Geheim · ${left(w)}</div>
    ${!voter?`<div class="whc">${w.cand.map(u=>`<span>${av(u,42,false)}<small>${who(u)}</small></span>`).join('')}</div>`:w.mine===null?`<div class="whl">${w.cand.map(u=>`<button data-c="${u}" class="${w.sel===u?'on':''}">${av(u,32,false)}<b>${u===0?'Du':esc(name(u))}</b><i>${I.chk}</i></button>`).join('')}</div><div class="lxb"><button class="btn pri sm" data-a="send" ${w.sel===undefined?'disabled':''}>Stimme abgeben</button></div>`:'<div class="dlst">✓ Du hast gewählt</div>'}
    <div class="tkf">${w.n} von ${nE} haben gewählt</div>${boss?`<button class="link whn" data-a="end" ${w.n<3?'disabled':''}>${w.n<3?'Auszählen geht ab 3 Stimmen':'Wahl beenden und auszählen'}</button>`:''}`;
  else if(!w.win.length)h='<div class="pq">Die Wahl ist ausgefallen</div>';
  else h=`<div class="pq">${w.win.length>1?'Eure Klassensprecher':'Klassensprecher'}</div><div class="whw">${w.win.map(u=>`<span>${av(u,56,false)}<b>${u===0?'Du':esc(name(u))}</b></span>`).join('')}</div><div class="tkf">${w.n} von ${nE} haben gewählt</div><div class="lxb"><button class="btn ghost sm" data-a="may">Was dürfen sie?</button></div>`;
  return `<div class="quiz lx">${pt(X.vote,'Klassensprecher-Wahl')}${h}</div>`}
function wireWahl(el,m){const w=m.wahl,c=cur,on=(a,f)=>{const b=el.querySelector(`[data-a="${a}"]`);if(b)b.onclick=e=>{e.stopPropagation();f()}};
  on('me',()=>{if(LV)return call(m,'wahl_act',{m:m.id,a:'me'});w.cand=w.cand.includes(0)?w.cand.filter(u=>u!==0):[...w.cand,0];upd(c,m)});
  on('vote',()=>{if(w.cand.length<2)return;LV?call(m,'wahl_act',{m:m.id,a:'start'}):startVote(c,m)});
  el.querySelectorAll('.whl button').forEach(b=>b.onclick=e=>{e.stopPropagation();w.sel=+b.dataset.c;el.querySelectorAll('.whl button').forEach(x=>x.classList.toggle('on',x===b));el.querySelector('[data-a="send"]').disabled=false});
  on('send',()=>{if(w.sel===undefined)return;openSheet(`<div class="prof">${av(w.sel,72,false)}<b>${w.sel===0?'Dich selbst':esc(name(w.sel))} wählen?</b></div><div class="stext" style="text-align:center;margin-top:8px">Niemand sieht, wen du gewählt hast, auch der Lehrer nicht. Ändern geht danach nicht mehr.</div><div class="btns" style="margin-top:14px"><button class="btn ghost" id="whX">Zurück</button><button class="btn pri" id="whY">Stimme abgeben</button></div>`,()=>{
    $('whX').onclick=closeSheet;$('whY').onclick=async()=>{if(LV){const b=$('whY');b.disabled=true;const ok=await call(m,'wahl_vote',{m:m.id,u:uu(w.sel)});closeSheet();if(ok)toast('Deine Stimme ist abgegeben');return}
      w.v[w.sel]=(w.v[w.sel]||0)+1;w.mine=true;delete w.sel;w.n++;closeSheet();upd(c,m);toast('Deine Stimme ist abgegeben')}})});
  on('end',()=>confirm2('Wahl beenden?','Es wird sofort ausgezählt. Wer noch nicht gewählt hat, kann es dann nicht mehr.','Auszählen',()=>LV?call(m,'wahl_act',{m:m.id,a:'end'}).then(()=>poll()):endVote(c,m)));
  on('may',mayKS)}
function startVote(c,m){const w=m.wahl;w.ph='vote';w.v={};w.n=0;w.mine=null;w.end=Date.now()+w.days*864e5;upd(c,m);if(!w.run)sys(c,'Die Klassensprecher-Wahl läuft – jetzt abstimmen');
  mix(electors(c).filter(u=>u!==0)).slice(0,5).forEach((u,i)=>setTimeout(()=>{if(w.ph!=='vote')return;const k=w.cand[rnd(w.cand.length)];w.v[k]=(w.v[k]||0)+1;w.n++;if(!w.sel&&w.sel!==0)upd(c,m)},1800+i*1700))}
/* Auszählen: zwei Plätze; Gleichstand an der Grenze → Stichwahl nur unter den Gleichen */
function count(cand,v,seats){const L=cand.map(u=>[u,v[u]||0]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);if(L.length<=seats)return {win:L.map(x=>x[0]),tie:[]};
  const cut=L[seats-1][1];if(L[seats][1]!==cut)return {win:L.slice(0,seats).map(x=>x[0]),tie:[]};
  return {win:L.filter(x=>x[1]>cut).map(x=>x[0]),tie:L.filter(x=>x[1]===cut).map(x=>x[0])}}
function endVote(c,m){const w=m.wahl,r=count(w.cand,w.v,2-w.win.length);w.win=[...w.win,...r.win];
  if(r.tie.length){w.run=true;w.cand=r.tie;sys(c,'Gleichstand – es gibt eine Stichwahl zwischen '+new Intl.ListFormat('de').format(r.tie.map(u=>u===0?me.fn:U[u].fn)));startVote(c,m);return}
  w.ph='done';c.roles=c.roles||{};Object.keys(c.roles).forEach(u=>c.roles[u]=c.roles[u].filter(x=>!x.startsWith('ks')));
  w.win.forEach((u,i)=>c.roles[u]=[...(c.roles[u]||[]),'ks'+(i+1)]);sys(c,w.win.map(u=>u===0?me.fn:U[u].fn).join(' und ')+(w.win.length>1?' sind jetzt Klassensprecher':' ist jetzt Klassensprecher'));
  renderChat(false);scrollEnd(false);if(w.win.includes(0))confetti()}
function mayKS(){openSheet(`<div class="stitle">Das dürfen Klassensprecher</div><div class="stext">Nur in dieser Gruppe. Der Lehrer kann die Rolle jederzeit wieder ändern.</div><div class="group glass">${[['b','Ansagen machen','Hervorgehoben und oben angeheftet',I.flag],['','Nachrichten anheften','',I.pin],['g','Karten prüfen','In der Kartei der Gruppe als geprüft markieren',X.seal]].map(r=>`<div class="row"><span class="ic ${r[0]}">${r[3]}</span><span class="tx"><b>${r[1]}</b>${r[2]?`<span>${r[2]}</span>`:''}</span></div>`).join('')}</div>`)}
function wahlMaker(){const c=cur;let d=1;openSheet(`<div class="stitle">Klassensprecher wählen</div><div class="stext">Erst stellt sich auf, wer möchte. Danach wählen alle geheim, jeder mit einer Stimme. Die zwei mit den meisten Stimmen werden Klassensprecher.</div>
  <div class="lbl">Zeit zum Aufstellen und danach zum Wählen</div><div class="seg in" id="whD"><div class="lens"></div><button>je 1 Tag</button><button>je 3 Tage</button><button>je 1 Woche</button></div>
  <button class="btn pri" id="whGo" style="margin-top:18px">Wahl starten</button>`,()=>{seg($('whD'),0,i=>d=[1,3,7][i]);
  $('whGo').onclick=()=>{closeSheet();toChat(()=>{if(LV)return post(c,'wahl',{days:d});const m={t:'wahl',wahl:{by:0,ph:'cand',days:d,end:Date.now()+d*864e5,cand:[],v:{},n:0,mine:null,win:[]}};sendMine(m);
    electors(c).filter(u=>u!==0).slice(0,3).forEach((u,i)=>setTimeout(()=>{if(m.wahl.ph==='cand'){m.wahl.cand.push(u);upd(c,m)}},1600+i*1500))})}})}

/* ================= 4) Kartei der Gruppe =================
   Im Reiter „Regal“ ganz oben. Jeder darf ergänzen und verbessern, jede frühere Fassung bleibt (höchstens 20 je Karte).
   Lehrer und Klassensprecher können Karten prüfen; nach einer Änderung muss neu geprüft werden. */
let kkOpen=false,kkChat=null,kkQ='';
const kk=c=>c.kk||(c.kk={cards:[],auto:LV&&!!((LOC.chats[c.id]||{}).kk),at:0});let kkId=1;
const tag=t=>{const d=new Date(t),h=new Date();return d.toDateString()===h.toDateString()?'heute':d.toLocaleDateString('de-DE',{day:'numeric',month:'numeric',year:'2-digit'})};
const kRow=r=>({id:r.id,q:r.q,a:r.a,src:r.src||'',x:r.x||null,by:r.by_id?ux(r.by_id):-1,ed:r.ed_id?ux(r.ed_id):null,ok:!!r.ok,n:r.hist||0,hist:[],up:r.updated_at,t:tag(r.updated_at)});
/* Kartei vom Server holen; force = auch wenn gerade erst geholt. Gibt true zurück, wenn sich etwas geändert hat */
async function kkLoad(c,force){const k=kk(c);if(!LV||!SRV||k.busy||!force&&Date.now()-k.at<8000)return false;k.busy=true;
  try{const R=[];for(let o=0;;o+=1000){const p=await api('kk_cards?select=id,q,a,src,x,by_id,ed_id,ok,hist,updated_at&chat_id=eq.'+c.id+'&order=created_at.desc,id&limit=1000&offset='+o);R.push(...p);if(p.length<1000)break}
    const s=R.map(r=>r.id+r.updated_at+r.ok).join();k.at=Date.now();if(s===k.sig)return false;k.sig=s;k.cards=R.map(kRow);kkSync(c);return true}
  catch(e){k.at=Date.now();if(force)bad(e);return false}finally{k.busy=false}}
const kkShow=()=>{if(cur&&cur.grp&&gtab===1&&shown==='pChat'){if(kkOpen)redraw();else{const e=$('kkH');if(e)e.querySelector('.tx span').textContent=kkSub(kk(cur))}}};
const kkGo=async(fn,args,txt)=>{const c=cur;try{await rpc(fn,args)}catch(e){bad(e);if(await kkLoad(c,true))kkShow();return false}await kkLoad(c,true);kkShow();if(txt)toast(txt);return true};
const kkSub=k=>k.cards.length?nK(k.cards.length)+' · '+k.cards.filter(x=>x.ok).length+' geprüft':'Karten, die ihr zusammen sammelt';
/* „Auch in meinen Karten“: Neues kommt dazu, Verbessertes ersetzt den alten Text (der Lernstand bleibt). Selbst geänderte oder
   gelöschte Karten bleiben, wie sie sind. Gemerkt wird je Karte die zuletzt übernommene Fassung. */
function kkSync(c){const k=kk(c);if(!k.auto||!APP)return 0;const M=LOC.kk=LOC.kk||{},m=M[c.id]=M[c.id]||{},deck=('Kartei '+cName(c)).slice(0,60),neu=[];let n=0;
  for(const x of k.cards){const f=ckey(x);if(m[x.id]===undefined)neu.push(x);else if(m[x.id]!==f){const [q,a]=m[x.id].split('\u0001');
      try{if(Android.swapCard(q,a,x.q,x.a)){HAVE.delete(m[x.id]);HAVE.add(f);n++}}catch(e){}}m[x.id]=f}
  if(neu.length)n+=storeCards(neu.map(x=>({kind:'normal',...(x.x||{}),deck,q:x.q,a:x.a})));saveLoc();if(n)loadCards();return n}
const mkK=(q,a,src,by,t)=>({id:'k'+kkId++,q,a,src,by,t:t||'heute',ed:null,ok:false,hist:[]});
const _rg=renderGCards;renderGCards=function(B){const c=cur;if(kkChat!==c){kkChat=c;kkOpen=false;kkQ=''}
  if(!c.grp||!on15())return _rg(B);if(LV)kkLoad(c).then(x=>x&&cur===c&&kkShow());if(kkOpen)return drawKK(B);
  const k=kk(c);B.insertAdjacentHTML('beforeend',`<button class="kkh glass press" id="kkH"><span class="ic">${I.deck}</span><span class="tx"><b>Kartei der Gruppe</b><span>${kkSub(k)}</span></span><span class="chev">›</span></button>`);
  $('kkH').onclick=()=>{kkOpen=true;renderChat(false);B.scrollTop=0};_rg(B)};
const vn=u=>u===0?'dir':u<0||!U[u]?'jemandem':who(u),byl=x=>'von '+vn(x.by)+(x.ed!==null?' · geändert von '+vn(x.ed):'');
function drawKK(B){const c=cur,k=kk(c);B.innerHTML='';
  B.insertAdjacentHTML('beforeend',`<div class="kkv"><div class="rgcrumb"><button class="press" id="kkU">‹ Regal</button><b>Kartei der Gruppe</b></div>
   <div class="btns"><button class="btn ghost sm" id="kkP" ${k.cards.length?'':'disabled'}>Lernen</button><button class="btn pri sm" id="kkA">+ Karte</button></div>
   <div class="group glass" style="margin-top:10px"><div class="row"><span class="tx"><b>Auch in meinen Karten</b><span>Neues und Verbessertes kommt von selbst dazu</span></span><span class="tog ${k.auto?'on':''}" id="kkT"></span></div></div>
   ${k.cards.length>5?`<div class="search glass" style="margin:12px 0 0">${I.search}<input id="kkS" placeholder="In der Kartei suchen" value="${esc(kkQ)}"></div>`:''}<div class="kkl" id="kkL"></div></div>`);
  const list=()=>{const L=k.cards.filter(x=>!kkQ||flat(x.q+' '+x.a).toLowerCase().includes(kkQ.toLowerCase()));$('kkL').innerHTML=L.map(x=>`<button class="kki glass press" data-k="${x.id}"><b>${red(x.q)}</b><span>${x.ok?`<i class="kko">${X.seal}Geprüft</i>`:''}${byl(x)}</span></button>`).join('')||`<div class="empty">${k.cards.length?'Keine Karte gefunden':'Noch keine Karten. Fang mit der ersten an.'}</div>`;
    $('kkL').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>kkCard(k.cards.find(x=>x.id===b.dataset.k)))};list();
  $('kkU').onclick=()=>{kkOpen=false;renderChat(false)};$('kkA').onclick=kkAdd;
  $('kkT').onclick=()=>{k.auto=!k.auto;$('kkT').classList.toggle('on',k.auto);
    if(LV){const l=LOC.chats[c.id]||(LOC.chats[c.id]={});l.kk=k.auto;if(!k.auto&&LOC.kk)delete LOC.kk[c.id];saveLoc();if(k.auto)kkSync(c)}toast(k.auto?'Die Kartei steht jetzt auch in deinen Karten':'Die Kartei bleibt nur in der Gruppe')};
  $('kkP').onclick=()=>kkLearn(k);if($('kkS'))$('kkS').oninput=()=>{kkQ=$('kkS').value.trim();list()}}
const redraw=()=>{if(kkOpen&&gtab===1){const y=$('cbody').scrollTop;drawKK($('cbody'));$('cbody').scrollTop=y}};
function kkCard(x){if(!x)return;const c=cur,k=kk(c),nH=LV?x.n:x.hist.length;openSheet(`<div class="qc glass" style="margin-top:6px"><div class="deck">Kartei der Gruppe</div><div class="q">${red(x.q)}</div><div class="a" style="white-space:pre-line">${red(x.a)}</div>${x.src?`<div class="kks">Fundstelle: ${esc(x.src)}</div>`:''}</div>
   <div class="stext" style="margin-top:10px">${byl(x)}${x.ok?' · geprüft':''}</div><div class="group glass">
   ${canCheck(c)?row('kcO',X.seal,'g',x.ok?'Prüfung zurücknehmen':'Als geprüft markieren',x.ok?'':'Alle sehen, dass die Karte stimmt',''):''}${row('kcE',I.edit,'b','Verbessern','Die alte Fassung bleibt gespeichert')}${nH?row('kcH',X.hist,'','Frühere Fassungen',nH===1?'1 Fassung':nH+' Fassungen'):''}
   ${x.by===0||lead(c)?row('kcD',I.trash,'r','Aus der Kartei nehmen','','','danger'):''}</div>`,()=>{
   if($('kcO'))$('kcO').onclick=()=>{closeSheet();if(LV)return kkGo('kk_check',{i:x.id,on_:!x.ok,alt:x.up},x.ok?'Prüfung zurückgenommen':'Als geprüft markiert');x.ok=!x.ok;redraw();toast(x.ok?'Als geprüft markiert':'Prüfung zurückgenommen')};
   $('kcE').onclick=()=>kkEdit(x);if($('kcH'))$('kcH').onclick=()=>kkHist(x);
   if($('kcD'))$('kcD').onclick=()=>confirm2('Karte aus der Kartei nehmen?','Sie verschwindet für die ganze Gruppe. Wer sie schon in seinen Karten hat, behält sie.','Herausnehmen',()=>{if(LV)return kkGo('kk_del',{i:x.id},'Karte herausgenommen');k.cards=k.cards.filter(y=>y!==x);redraw();toast('Karte herausgenommen')})})}
function kkEdit(x){openSheet(`<div class="stitle">${x?'Karte verbessern':'Neue Karte'}</div><div class="lbl">Frage</div><textarea class="inp" id="keQ" rows="2" maxlength="500"></textarea><div class="lbl">Antwort</div><textarea class="inp" id="keA" rows="5" maxlength="3000"></textarea>
   <div class="lbl">Fundstelle (freiwillig)</div><input class="inp" id="keS" maxlength="80" placeholder="z. B. Ril 408.0101"><button class="btn pri" id="keG" style="margin-top:16px">${x?'Speichern':'In die Kartei legen'}</button>`,()=>{
   const q=$('keQ'),a=$('keA'),s=$('keS');if(x){q.value=plain(x.q);a.value=plain(x.a);s.value=x.src||''}
   const ok=()=>$('keG').disabled=!q.value.trim()||!a.value.trim()||(!!x&&q.value.trim()===plain(x.q).trim()&&a.value.trim()===plain(x.a).trim()&&s.value.trim()===(x.src||''));ok();[q,a,s].forEach(e=>e.oninput=ok);
   $('keG').onclick=async()=>{const k=kk(cur);if(LV){const N={q:q.value.trim(),a:a.value.trim(),src:s.value.trim()};$('keG').disabled=true;   // bei einem Fehler bleibt der Text stehen
       const g=x?await kkGo('kk_edit',{i:x.id,nq:N.q,na:N.a,nsrc:N.src,alt:x.up},x.ok?'Gespeichert – die Prüfung ist wieder offen':'Gespeichert'):await kkGo('kk_add',{c:cur.id,cards:[N]},'Karte liegt in der Kartei');
       if(g)closeSheet();else if($('keG'))$('keG').disabled=false;return}
     if(x){x.hist.unshift({q:x.q,a:x.a,src:x.src,u:x.ed===null?x.by:x.ed,t:x.t});const was=x.ok;Object.assign(x,{q:q.value.trim(),a:a.value.trim(),src:s.value.trim(),ed:0,t:'heute',ok:false});closeSheet();redraw();toast(was?'Gespeichert – die Prüfung ist wieder offen':'Gespeichert')}
     else{k.cards.unshift(mkK(q.value.trim(),a.value.trim(),s.value.trim(),0));closeSheet();redraw();toast('Karte liegt in der Kartei')}}})}
async function kkHist(x){if(LV)try{x.hist=(await api('kk_hist?select=id,q,a,by_id,at&card_id=eq.'+x.id+'&order=id.desc')).map(h=>({id:h.id,q:h.q,a:h.a,u:h.by_id?ux(h.by_id):-1,t:tag(h.at)}))}catch(e){return bad(e)}
  openSheet(`<div class="stitle">Frühere Fassungen</div>${x.hist.map((h,i)=>`<div class="section">Von ${vn(h.u)} · ${esc(h.t)}</div><div class="qc glass"><div class="q">${red(h.q)}</div><div class="a" style="white-space:pre-line">${red(h.a)}</div></div><button class="btn ghost sm" data-h="${i}" style="margin-top:8px">Diese Fassung zurückholen</button>`).join('')}`,()=>{
   $('sb').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{if(LV){closeSheet();return kkGo('kk_back',{h:x.hist[+b.dataset.h].id},'Fassung zurückgeholt')}const h=x.hist.splice(+b.dataset.h,1)[0];x.hist.unshift({q:x.q,a:x.a,src:x.src,u:x.ed===null?x.by:x.ed,t:x.t});Object.assign(x,{q:h.q,a:h.a,src:h.src,ed:0,ok:false,t:'heute'});closeSheet();redraw();toast('Fassung zurückgeholt')})})}
function kkAdd(){openSheet(`<div class="stitle">Karte in die Kartei</div><div class="group glass" style="margin-top:10px">${row('kaN',I.newcard,'b','Neue Karte schreiben','')}${row('kaM',I.card,'g','Aus meinen Karten','Einzelne oder mehrere auswählen')}</div>`,()=>{$('kaN').onclick=()=>kkEdit(null);$('kaM').onclick=kkPick})}
function kkPick(){if(!DECKS().length)return toast('Du hast noch keine eigenen Karten');const k=kk(cur),sel=new Set();let deck=DECKS()[0],q='';openSheet(`<div class="stitle">Aus meinen Karten</div><div class="search glass" style="margin:6px 0 8px">${I.search}<input id="kpQ" placeholder="In deinen Karten suchen"></div>
   <div class="filt" id="kpD" style="margin:0 -16px 8px;padding:0 16px">${DECKS().map((d,i)=>`<button class="${i?'':'on'}">${esc(d)}</button>`).join('')}</div><div id="kpL"></div><div class="pick-bar glass" id="kpB"><span id="kpN"></span><button class="btn pri sm" id="kpG">Hinzufügen</button></div>`,()=>{
   const bar=()=>{$('kpN').textContent=nK(sel.size)+' ausgewählt';$('kpB').classList.toggle('on',sel.size>0)};
   const draw=()=>{const L=CARDS.filter(x=>(q?flat(x.q+' '+x.a).toLowerCase().includes(q):x.deck===deck)&&!k.cards.some(y=>y.q===x.q)).slice(0,80);
     $('kpL').innerHTML=L.map(x=>`<button class="pc2 ${sel.has(x.id)?'on':''}" data-i="${x.id}"><i>${I.chk}</i><span class="tx"><small>${esc(x.deck)}</small><b>${esc(plain(x.q))}</b></span></button>`).join('')||'<div class="empty">Keine Karte gefunden</div>';
     $('kpL').querySelectorAll('.pc2').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle('on',sel.has(i));bar()})};
   $('kpQ').oninput=()=>{q=$('kpQ').value.trim().toLowerCase();draw()};$('kpD').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{deck=DECKS()[i];$('kpD').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));draw()});
   $('kpG').onclick=async()=>{if(LV){const L=[...sel].slice(0,200).map(i=>{const {deck,q,a,...x}=pack(CARDS[i]);return {q,a,src:'',x}});$('kpG').disabled=true;if(await kkGo('kk_add',{c:cur.id,cards:L},nK(L.length)+' in die Kartei gelegt'))closeSheet();else if($('kpG'))$('kpG').disabled=false;return}
     [...sel].forEach(i=>k.cards.unshift(mkK(CARDS[i].q,CARDS[i].a,'',0)));closeSheet();redraw();toast(nK(sel.size)+' in die Kartei gelegt')};draw();bar()})}
function kkLearn(k){const L=mix(k.cards);let i=0,ok=0;const step=()=>{const x=L[i];$('sb').innerHTML=`<div class="qz fz"><div class="fzh"><b>Kartei der Gruppe</b><span>Karte ${i+1} von ${L.length}</span></div><div class="fbar"><i style="width:${i/L.length*100}%"></i></div><div class="qc glass"><div class="q">${red(x.q)}</div><div id="qa"></div></div><div class="btns" id="qb"><button class="btn pri" id="qS">Antwort zeigen</button></div></div>`;
   $('qS').onclick=()=>{$('qa').innerHTML=`<div class="a" style="white-space:pre-line">${red(x.a)}</div>`;$('qb').innerHTML='<button class="btn ghost" id="qN">Nicht gewusst</button><button class="btn pri" id="qY">Gewusst</button>';$('qN').onclick=()=>next(0);$('qY').onclick=()=>next(1)}};
  const next=v=>{ok+=v;if(++i<L.length)return step();$('sb').innerHTML=`<div class="qz fz"><div class="score"><b>${ok}/${L.length}</b><span>gewusst</span></div><div class="btns"><button class="btn pri" id="qE">Fertig</button></div></div>`;$('qE').onclick=closeSheet};openSheet('<div></div>',step)}

/* ================= 5) Lehrer-Bereich =================
   Aufgaben, Tests, „Wo hakt es?“ (ohne Namen), Fragen an den Lehrer, Ruhe im Chat – gesammelt an einer Stelle. */
const lt=c=>c.lt||(c.lt={ask:[],stat:{}}),SHOWN=3;   // „Wo hakt es?“ erst ab 3 Antworten je Karte, sonst wäre es nicht ohne Namen
/* Fragen und „Wo hakt es?“ gehören zum Lehrer-Bereich und werden erst geholt, wenn er gebraucht wird */
const realT=()=>!LV||tchIn(cur,0);
async function ltLoad(c){if(!LV||!SRV||!isT())return false;const l=lt(c),old=JSON.stringify(l);
  try{if(realT())l.ask=(await rpc('ask_list',{c:c.id})).map(a=>({id:a.id,q:a.q,by:a.by?ux(a.by):null}));l.hard=(await rpc('lern_stuck',{c:c.id})).length}catch(e){return false}return JSON.stringify(l)!==old}
const note=(c,id,ok)=>{const s=lt(c).stat[id]||(lt(c).stat[id]={n:0,ok:0});s.n++;if(ok)s.ok++};
const fmtT=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

/* Test: alle bekommen dieselben Karten, Antworten erst nach der Abgabe, ein Versuch, mit Zeit */
const tOver=t=>daysTo(t.due)<0;
function testHTML(m){const t=m.test,c=cur,[n,nP]=tally2(c,t,u=>t.res[u]),r=t.res[0],mine=boss(t);
  return `<div class="quiz lx">${pt(X.test,'Test · '+due(t))}<div class="pq">${esc(t.title)}</div><div class="qs">${nK(t.q.length)} · ${t.min} Minuten · ein Versuch</div>
   ${!mine&&r?`<div class="dlst">${r.ok} von ${t.q.length} richtig</div>`:''}<div class="lxb">${mine?'<button class="btn ghost sm" data-a="res">Ergebnisse</button>':r?'<button class="btn ghost sm" data-a="my">Ansehen</button>':`<button class="btn pri sm" data-a="go" ${tOver(t)?'disabled':''}>${tOver(t)?'Abgelaufen':t.start?'Weiter':'Starten'}</button>`}</div>
   <div class="tkf">${n} von ${nP} abgegeben</div></div>`}
function wireTest(w,m){const on=(a,f)=>{const b=w.querySelector(`[data-a="${a}"]`);if(b)b.onclick=e=>{e.stopPropagation();f()}};on('res',()=>testRes(m));on('my',()=>testMy(m));on('go',()=>m.test.start?playTest(m):testAsk(m))}
function testAsk(m){const t=m.test;openSheet(`<div class="stitle">${esc(t.title)}</div><div class="group glass" style="margin-top:10px"><div class="row"><span class="tx"><b>Karten</b></span><span class="val">${t.q.length}</span></div><div class="row"><span class="tx"><b>Zeit</b><span>Läuft weiter, auch wenn du die App schließt</span></span><span class="val">${t.min} Min.</span></div><div class="row"><span class="tx"><b>Das sieht der Lehrer</b><span>${t.pts?'Deine Punkte':'Nur, dass du abgegeben hast, und den Schnitt der Klasse'}</span></span></div></div><button class="btn pri" id="teY" style="margin-top:16px">Test starten</button>`,()=>{$('teY').onclick=async()=>{if(LV){$('teY').disabled=true;if(!await call(m,'test_start',{m:m.id}))return closeSheet();if(!t.start)return closeSheet();return playTest(m)}t.start=Date.now();t.a={};upd(cur,m);playTest(m)}})}
function playTest(m){const t=m.test,c=cur,N=t.q.length,end=t.start+t.min*6e4;let k=Math.min(Object.keys(t.a).length,N-1),iv=0;
  const arr=()=>t.q.map((_,i)=>t.a[i]===undefined?null:t.a[i]);let sv=0;
  const keep=()=>{if(!LV)return;clearTimeout(sv);sv=setTimeout(()=>{if(!t.res[0])rpc('test_save',{m:m.id,a:arr()}).catch(()=>{})},800)};
  let giving=false;const give=async()=>{clearInterval(iv);clearTimeout(sv);if(t.res[0]||giving)return;
    if(LV){giving=true;openSheet('<div class="stitle" style="text-align:center">Wird abgegeben …</div>');   // ohne Netz weiter versuchen, die Antworten liegen noch hier
      for(let i=0;;i++){try{await rpc('test_give',{m:m.id,a:arr()});break}catch(e){if(!e.offline||i>14){giving=false;closeSheet();return bad(e)}await new Promise(r=>setTimeout(r,2000))}}
      await pull(m);giving=false;return t.res[0]?testMy(m):closeSheet()}const w=[];let ok=0;t.q.forEach((q,i)=>{const r=t.a[i]===q.r;r?ok++:w.push(q.id);note(c,q.id,r)});t.res[0]={ok,w};upd(c,m);testMy(m)};
  const step=()=>{const q=t.q[k],K=CARDS[q.id];$('sb').innerHTML=`<div class="teg"><div class="teh"><b>Karte ${k+1} von ${N}</b><span id="teC"></span></div><div class="fbar"><i style="width:${(k+1)/N*100}%"></i></div><div class="qc glass"><div class="q">${red(K.q)}</div></div>
     <div class="dlo chs">${q.o.map((x,i)=>`<button class="${t.a[k]===i?'on':''}">${esc(x)}</button>`).join('')}</div><div class="btns" style="margin-top:14px"><button class="btn ghost" id="teB" ${k?'':'disabled'}>Zurück</button><button class="btn pri" id="teN">${k<N-1?'Weiter':'Abgeben'}</button></div></div>`;
     $('sb').scrollTop=0;tick();$('sb').querySelectorAll('.chs button').forEach((b,i)=>b.onclick=()=>{t.a[k]=i;keep();$('sb').querySelectorAll('.chs button').forEach(x=>x.classList.toggle('on',x===b))});
     $('teB').onclick=()=>{k--;step()};$('teN').onclick=()=>{if(k<N-1){k++;return step()}const o=N-Object.keys(t.a).length;if(!o)return give();
       frage('Jetzt abgeben?',(o===1?'Eine Karte ist':o+' Karten sind')+' noch ohne Antwort und '+(o===1?'zählt':'zählen')+' als falsch.',[['Offene ausfüllen',()=>{k=t.q.findIndex((_,i)=>t.a[i]===undefined);step()}],['Abgeben',give]])}};
  const tick=()=>{const e=$('teC'),s=Math.max(0,Math.ceil((end-Date.now())/1e3));if(!e||!$('sh').classList.contains('on')){clearInterval(iv);return}e.textContent=fmtT(s);e.classList.toggle('low',s<60);if(!s){fragZu();toast('Die Zeit ist um');give()}};
  const go=()=>{step();clearInterval(iv);iv=setInterval(tick,500)};if(Date.now()>=end)return give();openSheet('<div></div>',go)}
async function testMy(m){const t=m.test,r=t.res[0],N=t.q.length;
  if(LV&&!r.w)try{r.w=(await rpc('test_mine',{m:m.id})).map((c,i)=>addMC(c,m.id+':w'+i))}catch(e){return bad(e)}openSheet(`<div class="stitle" style="text-align:center">${esc(t.title)}</div><div class="score"><b>${r.ok}/${N}</b><span>richtig · ${Math.round(r.ok/N*100)} %</span></div>${r.w.length?`<div class="section">Nochmal ansehen · ${r.w.length}</div><div class="gcards" id="teF"></div>`:''}
   <div class="btns" style="margin-top:14px">${r.w.length?'<button class="btn ghost" id="teS">In meine Karten</button>':''}<button class="btn pri" id="teX">Fertig</button></div>`,()=>{
   r.w.forEach(i=>{const e=document.createElement('div');e.innerHTML=cardHTML(CARDS[i],true);$('teF').appendChild(e);wireCard(e.querySelector('.kc'),CARDS[i])});
   if($('teS'))$('teS').onclick=()=>{const n=saveMany(r.w);toast(n?nK(n)+' gespeichert':'Schon gespeichert');$('teS').disabled=true};$('teX').onclick=closeSheet})}
function testRes(m){const t=m.test,c=cur,P=pupils(c,t),A=P.filter(u=>t.res[u]),B=P.filter(u=>!t.res[u]),N=t.q.length,avg=LV?(t.sv&&t.sv.avg!==undefined?t.sv.avg:null):A.length>=SHOWN?A.reduce((s,u)=>s+t.res[u].ok,0)/A.length/N*100:null,pts=t.pts&&(!LV||!!(t.sv&&t.sv.pts));
  const L=(l,v)=>`<div class="group glass">${l.map(u=>`<div class="row">${av(u,32)}<span class="tx"><b>${u===0?'Du':esc(name(u))}</b></span>${v?`<span class="val">${t.res[u].ok}/${N}</span>`:''}</div>`).join('')}</div>`;
  openSheet(`<div class="stitle">${esc(t.title)}</div><div class="score"><b>${avg!==null?Math.round(avg)+' %':'–'}</b><span>${avg!==null?'Schnitt der Klasse':'Der Schnitt kommt, wenn der Test zu Ende ist und mindestens '+SHOWN+' abgegeben haben'} · ${A.length} von ${P.length} abgegeben</span></div>
   ${A.length?`<div class="section">Abgegeben · ${A.length}</div>${L(A,pts)}`:''}${B.length?`<div class="section">Fehlt noch · ${B.length}</div>${L(B)}`:''}<div class="btns" style="margin-top:14px">${B.length&&!tOver(t)?'<button class="btn ghost" id="trR">Klasse erinnern</button>':''}<button class="btn pri" id="trH">Wo hakt es?</button></div>${t.by===0?'<button class="btn ghost" id="trX" style="margin-top:8px">Test zurückziehen</button>':''}`,()=>{$('trH').onclick=()=>stuck(m);if($('trR'))$('trR').onclick=()=>remind(m);
    if($('trX'))$('trX').onclick=()=>confirm2('Test zurückziehen?','Er verschwindet für alle, die Ergebnisse auch.','Zurückziehen',()=>undo(m,'Test zurückgezogen'))})}
function testMaker(){const c=cur,D=DECKS().filter(d=>pool(d).length>=5);let deck=D[0],n=10,min=10,pts=false;if(!deck)return noCards();
  openSheet(`<div class="stitle">Test schreiben lassen</div><div class="stext">Alle bekommen dieselben Karten zum Ankreuzen. Die Lösungen sieht jeder erst nach der Abgabe.</div>
   <div class="lbl">Karten aus</div><div class="chips" id="tmD">${D.map((d,i)=>`<button class="${i?'':'on'}">${esc(d)}</button>`).join('')}</div><div class="lbl">Überschrift</div><input class="inp" id="tmT" maxlength="60" value="Test ${esc(deck)}">
   <div class="lbl">Wie viele Karten?</div><div class="seg in" id="tmN"><div class="lens"></div><button>5</button><button>10</button><button>20</button></div>
   <div class="lbl">Zeit</div><div class="seg in" id="tmM"><div class="lens"></div><button>10 Min</button><button>20 Min</button><button>30 Min</button></div>
   <div class="lbl">Bis wann abgeben?</div><input class="inp" id="tmU" type="date" value="${isoIn(1)}" min="${isoIn(0)}">
   <div class="lbl">Was siehst du?</div><div class="seg in" id="tmP"><div class="lens"></div><button>Nur den Schnitt</button><button>Punkte je Person</button></div><div class="hint">Das steht auch vor dem Start, damit alle Bescheid wissen.</div>
   <button class="btn pri" id="tmGo" style="margin-top:16px">Test stellen</button>`,()=>{let auto=true;const ok=()=>$('tmGo').disabled=!$('tmT').value.trim()||!$('tmU').value;
   $('tmT').oninput=()=>{auto=false;ok()};$('tmU').onchange=ok;$('tmD').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{deck=D[i];$('tmD').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(auto)$('tmT').value='Test '+deck});
   seg($('tmN'),1,i=>n=[5,10,20][i]);seg($('tmM'),0,i=>min=[10,20,30][i]);seg($('tmP'),0,i=>pts=!!i);
   $('tmGo').onclick=()=>{const Q=draw(deck,n);if(Q.length<3)return toast('Aus diesem Stapel geht kein Test, nimm einen anderen');
     // Fragen und Antworten zur Wahl gehen an alle, die Lösungen (s) bleiben auf dem Server
     if(LV){const D={title:$('tmT').value.trim(),due:$('tmU').value,min,pts,q:Q.map(q=>({c:{deck:CARDS[q.id].deck,q:CARDS[q.id].q},o:q.o}))},s={key:Q.map(q=>q.r),cards:Q.map(q=>pack(CARDS[q.id]))};closeSheet();return toChat(()=>post(c,'test',D,s))}
     const m={t:'test',test:{title:$('tmT').value.trim(),by:0,min,due:$('tmU').value,pts,q:Q,res:{}}};closeSheet();toChat(()=>{sendMine(m);
     pupils(c,m.test).slice(0,4).forEach((u,i)=>setTimeout(()=>{let ok=0;m.test.q.forEach(q=>{const r=Math.random()<.68;if(r)ok++;note(c,q.id,r)});m.test.res[u]={ok,w:[]};upd(c,m)},3000+i*2200))})}})}

/* Wo hakt es? Aus Tests und Aufgaben, ohne Namen; daraus mit einem Tipp eine Aufgabe */
async function stuck(m){const c=cur,only=m&&m.test.q.map(q=>q.id);let S=lt(c).stat;
  if(LV)try{S={};(await rpc('lern_stuck',{c:c.id,only_m:m?m.id:null})).forEach(x=>S[addMC(x.card,'st:'+ckey(x.card))]={n:x.n,ok:x.ok})}catch(e){return bad(e)}
  const L=Object.keys(S).map(Number).filter(i=>S[i].n>=SHOWN&&(LV||!only||only.includes(i))).map(i=>({i,p:S[i].ok/S[i].n,n:S[i].n})).filter(x=>x.p<.8).sort((a,b)=>a.p-b.p).slice(0,10);
  openSheet(`<div class="stitle">Wo hakt es?</div><div class="stext">Diese Karten wusste die Klasse am wenigsten. Ohne Namen, ab ${SHOWN} Antworten je Karte.</div>${L.length?`<div class="stl">${L.map(x=>`<button class="kki glass press" data-i="${x.i}"><b>${red(CARDS[x.i].q)}</b><span class="tkb"><span class="tr"><i style="width:${x.p*100}%"></i></span><em>${Math.round(x.p*100)} % gewusst</em></span></button>`).join('')}</div><button class="btn pri" id="stA" style="margin-top:14px">${L.length===1?'Diese Karte':'Diese '+L.length+' Karten'} als Aufgabe stellen</button>`:'<div class="empty">Noch zu wenig Antworten.<br>Wenn ein Test zu Ende ist, steht hier, was fehlt.</div>'}`,()=>{
   $('sb').querySelectorAll('.stl [data-i]').forEach(b=>b.onclick=()=>{const K=CARDS[+b.dataset.i],o=b.nextElementSibling;if(o&&o.classList.contains('sta'))return o.remove();b.insertAdjacentHTML('afterend',`<div class="sta">${ansHTML(K)}</div>`)});
   if($('stA'))$('stA').onclick=()=>taskMaker({t:'Schwierige Karten',ids:L.map(x=>x.i)})})}

/* Frag den Lehrer: landet nur beim Lehrer, auf Wunsch ohne Namen; die Antwort steht für alle im Chat */
function askSheet(){const c=cur;let anon=false;openSheet(`<div class="stitle">Frag den Lehrer</div><div class="stext">Deine Frage sieht zuerst nur der Lehrer. Seine Antwort steht danach für alle im Chat.</div><textarea class="inp" id="asT" rows="3" maxlength="500" placeholder="Was ist dir unklar?"></textarea>
   <div class="group glass" style="margin-top:10px"><div class="row"><span class="tx"><b>Ohne Namen fragen</b><span>Auch der Lehrer sieht nicht, von wem sie ist</span></span><span class="tog" id="asN"></span></div></div><button class="btn pri" id="asG" style="margin-top:14px" disabled>Frage abschicken</button>`,()=>{
   $('asT').oninput=()=>$('asG').disabled=!$('asT').value.trim();$('asN').onclick=()=>{anon=!anon;$('asN').classList.toggle('on',anon)};
   $('asG').onclick=async()=>{if(LV){$('asG').disabled=true;try{await rpc('ask_send',{c:c.id,txt:$('asT').value.trim(),anon})}catch(e){if($('asG'))$('asG').disabled=false;return bad(e)}closeSheet();return toast('Deine Frage ist beim Lehrer')}
     lt(c).ask.push({q:$('asT').value.trim(),by:anon?null:0});closeSheet();toast('Deine Frage ist beim Lehrer')}})}
function askBox(){const c=cur,A=lt(c).ask;openSheet(`<div class="stitle">Fragen an dich</div>${A.length?A.map((a,i)=>`<div class="asb glass"><small>${a.by===null?'Ohne Namen':a.by===0?'Von dir':'Von '+esc(name(a.by))}</small><b>${esc(a.q)}</b><div class="btns"><button class="btn ghost sm" data-x="${i}">Verwerfen</button><button class="btn pri sm" data-y="${i}">Antworten</button></div></div>`).join(''):'<div class="empty">Keine offenen Fragen</div>'}`,()=>{
   $('sb').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{if(LV){b.disabled=true;try{await rpc('ask_answer',{i:A[+b.dataset.x].id,txt:''})}catch(e){return bad(e)}await ltLoad(c);return askBox()}A.splice(+b.dataset.x,1);askBox()});
   $('sb').querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{const a=A[+b.dataset.y];openSheet(`<div class="stitle">Antworten</div><div class="stext">${esc(a.q)}</div><textarea class="inp" id="anA" rows="4" maxlength="2000" placeholder="Deine Antwort für alle"></textarea><button class="btn pri" id="anS" style="margin-top:14px" disabled>In den Chat stellen</button>`,()=>{
     $('anA').oninput=()=>$('anS').disabled=!$('anA').value.trim();$('anS').onclick=async()=>{if(LV){$('anS').disabled=true;try{await rpc('ask_answer',{i:a.id,txt:$('anA').value.trim()})}catch(e){if($('anS'))$('anS').disabled=false;return bad(e)}A.splice(A.indexOf(a),1);closeSheet();toChat(()=>poll());return}
     const m={t:'qa',qa:{q:a.q,by:a.by,a:$('anA').value.trim()}};A.splice(A.indexOf(a),1);closeSheet();toChat(()=>sendMine(m))}})})})}
const qaHTML=m=>`<div class="quiz lx">${pt(X.ask,'Frage an den Lehrer')}<div class="pq">${esc(m.qa.q)}</div><div class="qs">${m.qa.by===null?'Ohne Namen':m.qa.by===0?'Von dir':'Von '+esc(name(m.qa.by))}</div><div class="qaa">${esc(m.qa.a)}</div></div>`;

/* Übersicht */
function teacherSheet(fresh){const c=cur,L=lt(c),T=c.msgs.filter(m=>(m.t==='task'||m.t==='test')&&!m.del),q=()=>!!(c.rules&&c.rules.send);
  const st=m=>{const t=m[m.t],[n,a]=tally2(c,t,u=>m.t==='task'?t.done.includes(u):t.res[u]);return n+' von '+a+(m.t==='task'?' fertig':' abgegeben')+' · '+due(t)};
  if(LV&&fresh!==true)ltLoad(c).then(x=>{if(x&&cur===c&&$('lbA')&&$('sh').classList.contains('on'))teacherSheet(true)});
  const nS=LV?L.hard||0:Object.values(L.stat).filter(s=>s.n>=SHOWN&&s.ok/s.n<.8).length;
  openSheet(`<div class="stitle">Lehrer-Bereich</div><div class="stext">${esc(c.name)}</div><div class="teq"><button class="glass press" id="lbA"><i>${X.task}</i>Aufgabe stellen</button><button class="glass press" id="lbT"><i>${X.test}</i>Test schreiben</button></div>
   <div class="group glass">${realT()?row('lbF',X.ask,'b','Fragen an dich',L.ask.length?L.ask.length+(L.ask.length===1?' offene Frage':' offene Fragen'):'Keine offenen'):''}${row('lbH',X.stuck,'r','Wo hakt es?',nS?nK(nS)+' weiß die Klasse noch nicht sicher':'Nach dem ersten Test')}
   <div class="row"><span class="ic g">${I.mute}</span><span class="tx"><b>Ruhe im Chat</b><span>Nur Lehrer und Admins schreiben</span></span><span class="tog ${q()?'on':''}" id="lbQ"></span></div></div>
   <div class="section">Läuft gerade</div><div class="group glass">${T.filter(m=>!tOver(m[m.t])).map(m=>row('lb_'+m.id,X[m.t],m.t==='task'?'b':'p',esc(m[m.t].title),st(m))).join('')||'<div class="row"><span class="tx"><span>Keine Aufgabe und kein Test</span></span></div>'}</div>`,()=>{
   $('lbA').onclick=()=>taskMaker();$('lbT').onclick=testMaker;if($('lbF'))$('lbF').onclick=askBox;$('lbH').onclick=()=>stuck();
   $('lbQ').onclick=async()=>{if(LV){const v=!q();$('lbQ').classList.toggle('on',v);try{await rpc('group_quiet',{c:c.id,on_:v});c.rules.send=v;poll()}catch(e){$('lbQ').classList.toggle('on',!v);bad(e)}return}
     c.rules=c.rules||{send:false,info:true,add:false};c.rules.send=!c.rules.send;$('lbQ').classList.toggle('on',q());sys(c,q()?'Ruhe im Chat: Gerade schreiben nur Lehrer und Admins':'Alle können wieder schreiben')};
   T.forEach(m=>{const b=$('lb_'+m.id);if(b)b.onclick=()=>m.t==='task'?taskWho(m):testRes(m)})})}

/* ================= Einhängen ================= */
const H={test:[testHTML,wireTest,m=>'Test · '+m.test.title],qa:[qaHTML,()=>{},m=>'Antwort vom Lehrer · '+m.qa.q],duel:[duelHTML,wireDuel,m=>'Karten-Duell · '+m.duel.title],duel2:[duel2HTML,wireDuel2,m=>'Karten-Duell · '+m.duel2.title],task:[taskHTML,wireTask,m=>'Aufgabe · '+m.task.title],wahl:[wahlHTML,wireWahl,()=>'Klassensprecher-Wahl']};
const _b=body;body=function(m,mine,tail){return H[m.t]&&!m.del?H[m.t][0](m)+metaOut(m,mine):_b(m,mine,tail)};
const _w=wire;wire=function(w,m){_w(w,m);if(H[m.t]&&!m.del)H[m.t][1](w,m)};
const _p=preview;preview=function(m){return m&&H[m.t]&&!m.del?H[m.t][2](m):_p(m)};
const _a=attachSheet;attachSheet=function(...a){const r=_a.apply(this,a),g=$('sb').querySelector('.attach');if(!g||$('aD')||!on15())return r;
  const tile=(id,l,bg,ic)=>g.insertAdjacentHTML('beforeend',`<button id="${id}"><i style="background:${bg}">${ic}</i>${l}</button>`);
  tile('aD','Duell','linear-gradient(180deg,#f2a05c,#d9702b)',X.duel);$('aD').onclick=duelGo;
  if(cur.grp&&isT()){tile('aA','Aufgabe','linear-gradient(180deg,#6fa2f5,#3f6fd6)',X.task);$('aA').onclick=()=>taskMaker();tile('aE','Test','linear-gradient(180deg,#b08cf0,#8a63d8)',X.test);$('aE').onclick=testMaker}
  else if(cur.grp&&cur.mem.some(u=>tchIn(cur,u))){tile('aW','Frag den Lehrer','linear-gradient(180deg,#6fa2f5,#3f6fd6)',X.ask);$('aW').onclick=askSheet}return r};
$('clip').onclick=()=>attachSheet();
const _i=renderInfo;renderInfo=function(B){_i(B);const c=cur;if(!c||!c.grp||!on15())return;if(LV&&isT()&&Date.now()-(lt(c).at||0)>15000){lt(c).at=Date.now();ltLoad(c).then(()=>{const e=$('lbI'),n=lt(c).ask.length;if(e&&n&&cur===c)e.querySelector('.tx span').textContent=n+(n===1?' offene Frage':' offene Fragen')})}const at=$('iInv')&&$('iInv').closest('.group'),T=c.msgs.filter(m=>m.t==='task'&&!m.del&&daysTo(m.task.due)>=0),run=running(c),few=electors(c).length<MIN,nA=lt(c).ask.length;let h=isT()?row('lbI',X.cap,'b','Lehrer-Bereich',nA?nA+(nA===1?' offene Frage':' offene Fragen'):'Aufgaben, Tests, Fragen der Klasse'):'';
  T.forEach((m,i)=>h+=row('tkI'+i,X.task,'b',esc(m.task.title),'Aufgabe '+due(m.task)+(m.task.by!==0&&m.task.done.includes(0)?' · fertig':'')));
  if(c.type==='klasse'&&(run||lead(c)))h+=row('whI',X.star,'p',run?'Klassensprecher-Wahl läuft':'Klassensprecher wählen',run?'Ansehen':few?'Ab '+MIN+' Mitgliedern':'Aufstellen, dann geheim abstimmen');
  if(!h||!at)return;const g=document.createElement('div');g.className='group glass st';g.style.setProperty('--i',2);g.innerHTML=h;at.after(g);if($('lbI'))$('lbI').onclick=teacherSheet;
  T.forEach((m,i)=>$('tkI'+i).onclick=()=>goMsg(m.id));if($('whI'))$('whI').onclick=()=>run?goMsg(run.id):few?toast('Eine Wahl geht ab '+MIN+' Mitgliedern'):wahlMaker()};

/* Beispiele der Vorschau: nur echte Karten aus der Lernkartei, nichts Fachliches erfunden */
function seed(){const g=chatOf('g1'),d=chatOf('d1'),l=chatOf('g2');if(!g||g.kk)return;g.type='klasse';g.name='Klasse FDL 2026';kkOpen=false;
  const K=(x,by,ok)=>{const y=mkK(x.q,x.a,'',by,'gestern');y.ok=ok;return y},C4=CARDS.filter(x=>x.deck==='Modul 4'),C3=CARDS.filter(x=>x.deck==='Modul 3');
  g.kk={auto:false,cards:[...C4.slice(0,4).map((x,i)=>K(x,[1,3,2,1][i],i<3)),...C3.slice(0,4).map((x,i)=>K(x,[4,1,5,3][i],i===0))]};l.kk={auto:false,cards:[]};
  const t=mkTask('Modul 4 lernen',C4.slice(0,5).map(x=>x.id),isoIn(3),'Wortlaute bitte genau',9);t.task.done=[1,4,2];
  Object.assign(t,{f:9,time:'19:36',id:mid++});g.msgs.push(t);
  g.lt={ask:[{q:'Können wir vor der LEK nochmal Modul 4 durchgehen?',by:null},{q:'Muss der Wortlaut ganz genau stimmen?',by:3}],stat:{}};
  C4.slice(0,6).forEach((x,i)=>g.lt.stat[x.id]={n:6,ok:[1,2,3,3,4,6][i]});
  const p=mix(pool('Modul 3').length>=5?pool('Modul 3'):CARDS.filter(playable)).slice(0,5);
  d.msgs.push({id:mid++,f:1,time:'18:46',t:'duel',duel:{title:p[0].deck,by:1,to:0,st:'wait',q:p.map(quest),res:{}}});d.unread++;
  // Duell zu viert: jemand aus der Klasse lädt dich und zwei andere ein, eine hat schon zugesagt
  const o=g.mem.filter(u=>u!==0&&U[u]&&U[u].on),dk=DECKS().find(x=>pool(x).length>=10);
  if(o.length>=3&&dk){const D=mk2(o[0],dk,draw(dk,10),[0,o[1],o[2]],false);D.pl[o[1]].st='yes';g.msgs.push({id:mid++,f:o[0],time:'19:40',t:'duel2',duel2:D});
    const m=g.msgs[g.msgs.length-1];setTimeout(()=>answer2(g,m,o[2],true),9000)}}
// chat.js lädt die Karten erst und ruft dann init() auf. Nur wenn das schon durch ist, hier gleich füllen.
let direct=/[?&]gruppe\b/.test(location.search);   // chat.html?gruppe: gleich in die Beispielklasse
const ready=()=>{seed();if(direct){direct=false;setTimeout(()=>{registered=true;renderList(false);go('pList');openChat('g1')},300)}};
if(!LV){const _in=init;init=function(){_in();ready()};if(C)ready()}
window.LERNEN={count,quest,pool,playable};
})();
