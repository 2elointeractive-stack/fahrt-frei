/* Stummschalten wie bei WhatsApp (Wunsch 09.12.2026): 8 Stunden, 1 Woche oder immer.
   Stumm = keine Benachrichtigung, kein Banner; Nachrichten kommen weiter an, die Zahl bleibt grau.
   Wieder einschalten geht mit einem Tipp. Nach Ablauf klingelt der Chat von selbst wieder. */
(function(){
const LV=!!window.LIVE;
const OPT=[['8 Stunden',8*3600e3],['1 Woche',7*864e5],['Immer',-1]];
const store=()=>{try{return JSON.parse(localStorage.getItem('ff_mute')||'{}')}catch(e){return {}}};
let MU=store();const save=()=>{try{localStorage.setItem('ff_mute',JSON.stringify(MU))}catch(e){}};
// Bis wann? (Zeitpunkt in ms, -1 = immer)
window.muteUntil=c=>c&&c.muted?(MU[c.id]>0?MU[c.id]:-1):0;
// Für die Benachrichtigungen der App: Chat-Kennung, bei Ablaufzeit mit „@ms“
window.muteKey=c=>String(c.id)+(MU[c.id]>0?'@'+MU[c.id]:'');

function when(t){if(t<0)return 'bis du es wieder einschaltest';const d=new Date(t),n=new Date();
  const day=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);
  const hm=d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
  return 'bis '+(day===0?'heute':day===1?'morgen':d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}))+', '+hm+' Uhr'}
const short=t=>t<0?'Immer':when(t).replace(/^bis /,'bis ').replace(' Uhr','');

function setMuted(c,until,quiet){if(!c)return;const on=until!==0;
  if(on&&until>0)MU[c.id]=until;else delete MU[c.id];save();
  // Ablaufzeit auch an den Server (Push, Teil 9: nach Ablauf wieder melden). Ohne Spalte (älterer Server) nur „muted“.
  if(LV){const was=c.muted,q='chat_members?chat_id=eq.'+c.id+'&user_id=eq.'+S.uid,mu=on&&until>0?new Date(until).toISOString():null;
    api(q,{method:'PATCH',body:{muted:on,muted_until:mu}})
      .catch(e=>/muted_until/.test(e.message||'')?api(q,{method:'PATCH',body:{muted:on}}):Promise.reject(e))
      .catch(e=>{c.muted=was;renderListIfShown();toast('Ging nicht: '+e.message)})}
  c.muted=on;if(typeof renderListIfShown==='function')renderListIfShown();if(cur===c&&shown==='pChat'&&c.grp&&gtab===3)window.infoNeu?infoNeu(c):renderChat(false);
  if(!quiet)toast(on?'Stumm '+short(until):'Ton wieder an');
  if(LV&&typeof seenNow==='function')seenNow()}
window.setMuted=setMuted;

// Auswahl: wie lange?
function muteSheet(c){let pick=0;
  openSheet(`<div class="mu-head"><span class="mu-ic">${I.mute}</span><div><div class="stitle">Stummschalten</div><div class="mu-who">${esc(cName(c))}</div></div></div>
    <div class="stext">Du bekommst keine Benachrichtigungen. Nachrichten kommen trotzdem an, die Zahl in der Liste bleibt grau.</div>
    <div class="group glass" style="margin-top:12px">${OPT.map((o,i)=>`<button class="row mu-o ${i===pick?'sel':''}" data-i="${i}"><span class="tx"><b style="font-weight:500">${o[0]}</b><span>${o[1]<0?'Bis du es wieder einschaltest':when(Date.now()+o[1])}</span></span>${I.ok}</button>`).join('')}</div>
    <div class="btns"><button class="btn ghost" id="muNo">Abbrechen</button><button class="btn pri" id="muYes">Stummschalten</button></div>`,()=>{
    const rs=[...document.querySelectorAll('#sb .mu-o')];
    rs.forEach(r=>r.onclick=()=>{pick=+r.dataset.i;rs.forEach(x=>x.classList.toggle('sel',x===r))});
    $('muNo').onclick=closeSheet;
    $('muYes').onclick=()=>{closeSheet();const o=OPT[pick];setMuted(c,o[1]<0?-1:Date.now()+o[1])}})}
window.muteSheet=muteSheet;

// Die Zeile „Stummschalten“ überall gleich: stumm → „Ton wieder an“ (ein Tipp), sonst → Auswahl
function wire(id,c,close){const b=$(id);if(!b||!c)return;
  const t=muteUntil(c),tx=b.querySelector('.tx');
  tx.innerHTML=t?`<b>Ton wieder an</b><span>Stumm ${esc(when(t))}</span>`:'<b>Stummschalten</b><span>8 Stunden, 1 Woche oder immer</span>';
  b.onclick=()=>{if(t){if(close)closeSheet();setMuted(c,0)}else muteSheet(c)}}

let ctx=null;
const _os=openSheet;openSheet=function(h,after){_os(h,()=>{after&&after();
  if(ctx){wire('rMute',ctx,true);wire('pMute',ctx,true)}
  if(cur){wire('mMute',cur,true)}})};
const _rm=rowMenu;rowMenu=function(c){ctx=c;try{_rm(c)}finally{ctx=null}};
const _ps=profileSheet;profileSheet=function(u){ctx=C.find(x=>!x.grp&&x.with===u)||null;try{_ps(u)}finally{ctx=null}};
const _ri=renderInfo;renderInfo=function(B){_ri(B);wire('iMute',cur,false)};

// Abgelaufen? Dann klingelt der Chat wieder
function sweep(){if(typeof C==='undefined'||!C)return;const now=Date.now();
  // Vorschau: Demo-Chat „d3“ ist für 8 Stunden stumm
  if(!LV){const d=C.find(c=>c.id==='d3');if(d&&d.muted&&!MU.d3)MU.d3=now+8*3600e3}
  C.forEach(c=>{if(c.muted&&MU[c.id]>0&&now>=MU[c.id])setMuted(c,0,true)});
  if(!LV)Object.keys(MU).forEach(id=>{if(!C.some(c=>String(c.id)===id))delete MU[id]})}
setInterval(sweep,30000);setTimeout(sweep,800);
})();
