/* Chat: Fotos, Dateien (PDF), Sprachnachrichten, Umfragen, Quiz, Termine und „Gemeinsam lernen“ – echt über den Server
   (Wunsch 10.12.2026: „alles muss funktionieren“). Wird nach chat-live.js geladen und tut ohne Server nichts.
   · Dateien liegen im Speicher „media“ unter <chat-id>/<zufall>.<endung>; nur Mitglieder dürfen lesen (server/supabase-chat.sql).
   · Fotos werden vorher verkleinert (lange Seite 1600 px, JPEG), Sprachnachrichten höchstens 5 Minuten, PDFs bis zur Admin-Grenze.
   · Stimmen, Zusagen, Quiz-Punkte und Mitmachen stehen in msg_acts (server/supabase-chat-teil8-medien.sql). */
(function(){
if(typeof rpc!=='function'||typeof sendRow!=='function')return;
const BUCKET='media',MAXV=300;   // Sprachnachricht: höchstens 5 Minuten
const fmtSize=b=>b>=1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB';
const maxMB=()=>[5,10,25][RULES&&RULES.size!==undefined?RULES.size:1]||10;
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));

/* ---------- Speicher ---------- */
async function upload(c,blob,ext,mime){const path=c.id+'/'+uid()+'.'+ext;
  let r;try{r=await fetch(SB.url+'/storage/v1/object/'+BUCKET+'/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':mime,'x-upsert':'false'},body:blob})}
  catch(e){throw Object.assign(new Error('Keine Internetverbindung'),{offline:true})}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(/size|large/i.test(j.message||'')?'Datei ist zu groß':/mime|type/i.test(j.message||'')?'Diese Dateiart geht nicht':(j.message||'Hochladen ging nicht ('+r.status+')'))}
  return path}
const SIGN={},SIGNING={};
async function signed(path){const s=SIGN[path];if(s&&s.exp>Date.now())return s.u;
  if(SIGNING[path])return SIGNING[path];
  SIGNING[path]=(async()=>{const r=await fetch(SB.url+'/storage/v1/object/sign/'+BUCKET+'/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({expiresIn:21600})});
    const j=await r.json().catch(()=>({}));if(!r.ok||!j.signedURL)throw new Error(j.message||'Datei nicht gefunden');
    const u=SB.url+'/storage/v1'+j.signedURL;SIGN[path]={u,exp:Date.now()+5.5*3600e3};return u})().finally(()=>delete SIGNING[path]);
  return SIGNING[path]}
window.mediaUrl=signed;

/* Fotos nachladen: Bild-Adresse holen, dann die Nachricht neu zeichnen */
/* Ging das Holen schief (Foto gelöscht, Fehler): 5 Minuten Ruhe für diese Datei – sonst bei jedem Abruf eine neue Anfrage */
const SIGNFAIL={};
function wantSrc(m){if(!m.path||m.src)return;const s=SIGN[m.path];if(s&&s.exp>Date.now()){m.src=s.u;return}
  if((SIGNFAIL[m.path]||0)>Date.now())return;
  signed(m.path).then(u=>{m.src=u;if(cur&&cur.msgs.includes(m)&&shown==='pChat'&&gtab===0)refresh(m)}).catch(()=>{SIGNFAIL[m.path]=Date.now()+300000})}

/* Die Adressen des Speichers gelten 6 Stunden. Bleibt die App länger offen, lädt ein Bild sonst nicht mehr: einmal neu holen. */
document.addEventListener('error',e=>{const im=e.target;if(!im||im.tagName!=='IMG'||!/\/object\/sign\//.test(im.src))return;
  const p=Object.keys(SIGN).find(p=>im.src===SIGN[p].u)||decodeURIComponent(im.src.split('/object/sign/'+BUCKET+'/')[1]||'').split('?')[0];if(!p||im._neu>1)return;im._neu=(im._neu||0)+1;delete SIGN[p];
  signed(p).then(u=>{im.src=u;C.forEach(c=>c.msgs.forEach(m=>{if(m.path===p&&m.t==='photo')m.src=u}))}).catch(()=>{})},true);

/* ---------- Mitmachen (Stimmen, Zusagen, Punkte, Lernzeit) ---------- */
const AX={};   // message_id → [{u,k,v}]
async function loadActs(ids,replace){ids=ids.filter(i=>!isTmp(i));const changed=new Set();
  for(let k=0;k<ids.length;k+=150){const part=ids.slice(k,k+150);
    const rows=await api('msg_acts?select=message_id,user_id,k,v&message_id=in.('+part.join(',')+')');
    const next={};rows.forEach(r=>(next[r.message_id]=next[r.message_id]||[]).push({u:ux(r.user_id),k:r.k,v:r.v}));
    part.forEach(i=>{const a=JSON.stringify(AX[i]||[]),b=JSON.stringify(next[i]||[]);if(next[i]||replace){if(a!==b)changed.add(i);if(next[i])AX[i]=next[i];else delete AX[i]}})}
  return changed}
function applyActs(m){const A=AX[m.id]||[],by=k=>A.filter(x=>x.k===k);
  if(m.t==='poll')m.poll.opts.forEach((o,i)=>o.v=by('vote').filter(x=>Array.isArray(x.v)&&x.v.includes(i)).map(x=>x.u));
  if(m.t==='event'){const r={yes:[],maybe:[],no:[]};by('rsvp').forEach(x=>(x.v==='yes'||x.v==='maybe'||x.v==='no')&&r[x.v].push(x.u));m.ev.rsvp=r}
  if(m.t==='quiz'){const r={};by('score').forEach(x=>r[x.u]=+x.v||0);m.quiz.res=r}
  if(m.t==='focus'){const w=[m.f];by('join').forEach(x=>{if(x.v===false)return;if(!w.includes(x.u))w.push(x.u)});
    by('join').forEach(x=>{if(x.v===false){const i=w.indexOf(x.u);if(i>=0)w.splice(i,1)}});m.focus.who=w;
    // Fortschritt beim gemeinsamen Abarbeiten der Karten (k „score“, v {n, ok}); eigene Liste „nicht gewusst“ bleibt auf dem Gerät
    const old=m.focus.prog||{},P={};by('score').forEach(x=>{if(x.v&&typeof x.v==='object')P[x.u]={n:+x.v.n||0,ok:+x.v.ok||0,w:x.u===0&&old[0]?old[0].w:[]}});
    if(old[0]&&(!P[0]||P[0].n<old[0].n))P[0]=old[0];m.focus.prog=P}}
/* Fortschritt beim gemeinsamen Lernen melden: gesammelt, höchstens alle 1,5 s ein Aufruf */
const FPT={};window.onFocusProg=(m,p)=>{clearTimeout(FPT[m.id]);FPT[m.id]=setTimeout(()=>{if(!isTmp(m.id))act(m,'score',{n:p.n,ok:p.ok})},1500)};
const act=(m,k,v)=>{if(isTmp(m.id)){toast('Kurz warten, bis die Nachricht gesendet ist');return Promise.resolve(false)}
  const A=AX[m.id]=(AX[m.id]||[]).filter(x=>!(x.u===0&&x.k===k));if(v!==null)A.push({u:0,k,v});
  return rpc('msg_act',{m:m.id,kk:k,vv:v}).then(()=>true).catch(e=>{toast('Nicht gespeichert: '+e.message);return false})};

/* ---------- Nachrichten vom Server lesen ---------- */
const _toMsg=toMsg;toMsg=function(r){const m=_toMsg(r),d=r.data||{};
  if(r.kind==='photo'&&r.file_path){m.t='photo';m.path=r.file_path;m.text=r.body||'';m.w=+d.w||0;m.h=+d.h||0;wantSrc(m)}
  else if(r.kind==='file'&&r.file_path){m.t='file';m.path=r.file_path;m.text=r.file_name||r.body||'Datei';m.size=r.file_size?fmtSize(r.file_size):''}
  else if(r.kind==='voice'&&r.file_path){m.t='voice';m.path=r.file_path;m.dur=Math.max(1,+d.dur||1);m.wave=Array.isArray(d.wave)&&d.wave.length?d.wave.map(Number):Array(34).fill(.4);m.text=''}
  else if(r.kind==='poll'&&d.q&&Array.isArray(d.opts)){m.t='poll';m.poll={q:d.q,multi:!!d.multi,opts:d.opts.map(t=>({t:String(t),v:[]}))}}
  else if(r.kind==='quiz'&&Array.isArray(d.cards)&&d.cards.length){m.t='quiz';m.quiz={title:d.title||'Gruppen-Quiz',cards:d.cards.map((c,k)=>addMC(c,r.id+':q'+k)),res:{}}}
  else if(r.kind==='event'&&d.ev&&d.ev.date){m.t='event';m.ev={title:d.ev.title||'Termin',date:d.ev.date,time:d.ev.time||'',loc:d.ev.loc||'',rsvp:{yes:[],maybe:[],no:[]}}}
  else if(r.kind==='focus'&&d.min){m.t='focus';m.focus={topic:d.topic||'Gemeinsam lernen',min:+d.min,start:Date.parse(r.created_at),who:[],prog:{},
    cards:Array.isArray(d.cards)?d.cards.filter(c=>c&&c.q).map((c,k)=>addMC(c,r.id+':f'+k)):[]}}
  applyActs(m);return m};

/* Beim Abgleich auch die Stimmen usw. holen; geänderte Nachrichten im offenen Chat neu zeichnen */
const _lr=loadReacts;loadReacts=async function(ids,replace){await _lr(ids,replace);const ch=await loadActs(ids,replace).catch(()=>new Set());
  if(ch.size&&cur)cur.msgs.forEach(m=>{if(ch.has(m.id)&&['poll','event','quiz','focus'].includes(m.t)){applyActs(m);if(shown==='pChat'&&gtab===0)refresh(m)}})};

/* ---------- Senden ---------- */
const ok=['text','card','deck','evs','photo','file','voice','poll','quiz','event','focus'];
const _sendMine=sendMine;sendMine=function(m){if(!ok.includes(m.t)){toast('Kommt mit dem nächsten Update');return}
  if(['photo','file','voice'].includes(m.t)&&RULES&&RULES.media===false){toast('Fotos und Dateien sind gerade vom Admin ausgeschaltet');return}
  if(['text','card','deck','evs'].includes(m.t))return _sendMine(m);
  sendTo(cur,m)};
const _sendRow=sendRow;sendRow=async function(c,m){
  if(['text','card','deck','evs'].includes(m.t))return _sendRow(c,m);
  if(!(PEND[c.id]||(PEND[c.id]=[])).includes(m))PEND[c.id].push(m);m.failed=false;
  const body={chat_id:c.id,sender:S.uid,kind:m.t,body:null,reply_to:m.reply&&!isTmp(m.reply)?m.reply:null,forwarded:!!m.fwd};
  try{
    if(m.t==='photo'||m.t==='file'||m.t==='voice'){
      if(!m.path){const blob=m.blob&&m.blob.then?await m.blob:m.blob;if(!blob)throw new Error('Aufnahme fehlt');
        m.blob=blob;const ext=m.t==='photo'?'jpg':m.t==='file'?'pdf':((blob.type||'').includes('mp4')?'m4a':(blob.type||'').includes('ogg')?'ogg':'webm');
        m.path=await upload(c,blob,ext,m.t==='photo'?'image/jpeg':m.t==='file'?'application/pdf':(blob.type||'audio/webm').split(';')[0]);m.bytes=blob.size}
      Object.assign(body,{file_path:m.path,file_name:m.t==='file'?String(m.text).slice(0,200):null,file_size:m.bytes||null,body:m.t==='photo'?(m.text||null):m.t==='file'?String(m.text).slice(0,200):null,
        data:m.t==='voice'?{dur:m.dur,wave:m.wave.map(h=>Math.round(h*100)/100)}:m.t==='photo'?{w:m.w||null,h:m.h||null}:null})}
    else if(m.t==='poll')Object.assign(body,{body:m.poll.q.slice(0,300),data:{q:m.poll.q.slice(0,300),multi:!!m.poll.multi,opts:m.poll.opts.map(o=>o.t.slice(0,120)).slice(0,8)}});
    else if(m.t==='quiz')Object.assign(body,{body:m.quiz.title.slice(0,200),data:{title:m.quiz.title.slice(0,200),cards:m.quiz.cards.slice(0,50).map(i=>pack(CARDS[i]))}});
    else if(m.t==='event')Object.assign(body,{body:m.ev.title.slice(0,200),data:{ev:{title:m.ev.title.slice(0,200),date:m.ev.date,time:/^\d\d:\d\d$/.test(m.ev.time||'')?m.ev.time:'',loc:(m.ev.loc||'').slice(0,200)}}});
    else if(m.t==='focus')Object.assign(body,{body:m.focus.topic.slice(0,200),data:{topic:m.focus.topic.slice(0,200),min:m.focus.min,
      cards:(m.focus.cards||[]).slice(0,200).map(i=>CARDS[i]).filter(Boolean).map(pack)}});
    const rows=await api('messages',{method:'POST',prefer:'return=representation',body});
    const row=rows[0];PEND[c.id]=PEND[c.id].filter(x=>x!==m);
    const old=m.id;m.id=row.id;m.at=row.created_at;m.time=hm(row.created_at);m.r=1;
    (RAW[c.id]||(RAW[c.id]=new Map())).set(row.id,row);
    // doppelte Blase vermeiden, wenn eine Abfrage die Zeile schon geholt hat (wie sendRow in chat-live.js)
    const dup=c.msgs.filter(x=>x!==m&&x.id===row.id);
    if(dup.length){c.msgs=c.msgs.filter(x=>!dup.includes(x));document.querySelectorAll('#cbody .m[data-id="'+row.id+'"]').forEach(e=>e.remove())}
    const el=document.querySelector('#cbody .m[data-id="'+old+'"]');if(el)el.dataset.id=row.id;
    // eigene Stimme/Zusage, die schon vor dem Senden gesetzt war (Termin: „Dabei“), nachtragen
    if(m.t==='event'&&m.ev.rsvp.yes.includes(0))act(m,'rsvp','yes');
    if(m.path&&m.blob&&m.t==='photo'&&!m.src)wantSrc(m);
    if(cur===c)refresh(m);markRead(c);if(shown==='pList')renderList(false)}
  catch(e){m.failed=true;m.offline=!!e.offline;toast(e.offline?'Nicht gesendet – keine Verbindung. Wird nachgeholt.':'Nicht gesendet: '+e.message)}};

/* Fotos: verkleinern, gleich zeigen, dann hochladen */
function pick(accept,cam){return new Promise(r=>{const i=document.createElement('input');i.type='file';i.accept=accept;if(cam)i.capture='environment';i.style.display='none';
  document.body.appendChild(i);i.onchange=()=>{r(i.files&&i.files[0]);i.remove()};i.click()})}
async function pickFile(){closeSheet();const f=await pick('application/pdf,.pdf');if(!f)return;
  if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){toast('Bitte eine PDF-Datei wählen');return}
  if(f.size>maxMB()*1048576){toast('Zu groß – höchstens '+maxMB()+' MB');return}
  sendMine({t:'file',text:f.name.slice(0,200),size:fmtSize(f.size),blob:f,bytes:f.size})}
const _att=attachSheet;attachSheet=function(){_att();const b=$('aF');if(b)b.onclick=pickFile};
$('clip').onclick=()=>attachSheet();   // chat.js hat die alte Fassung fest verbunden

/* Dateien öffnen: App → Android-Ansicht (PDF-Programm), Browser → neuer Tab */
/* iPhone-Web-App: Safari lässt neue Fenster nur direkt beim Antippen zu – darum das Fenster sofort öffnen
   und die (erst danach erzeugte) Adresse nachreichen (10.12.2026). Android: unverändert über Android.openUrl. */
function openSigned(path,name){const pre=window.WEBAPP?window.open('about:blank','_blank'):null;
  return signed(path).then(u=>{if(pre){pre.location.href=u;return}
    if(typeof Android!=='undefined'&&Android.openUrl)Android.openUrl(u,name);else window.open(u,'_blank','noopener')})
    .catch(e=>{try{pre&&pre.close()}catch(_){}toast('Öffnen ging nicht: '+e.message)})}
function openFile(m){if(!m.path){toast('Wird noch hochgeladen …');return}toast('Datei wird geöffnet …');openSigned(m.path,m.text||'Datei.pdf')}
window.openChatFile=openFile;

/* ---------- Sprachnachrichten: echtes Mikrofon ---------- */
let MR=null;
window.recHook={
  start(rec){if(!navigator.mediaDevices||!window.MediaRecorder){rec.failed=true;toast('Aufnehmen geht auf diesem Gerät nicht');return}
    const st={chunks:[],rec};MR=st;
    // Klang (11.12.2026, „klingt abgehackt“): keine Rauschunterdrückung (schnitt leise Silben weg), 64 kbit/s statt 24,
    // ohne Zeitscheiben aufnehmen (die Stückelung gab kleine Lücken, bei 1,5×/2× noch hörbarer)
    navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true,channelCount:1}}).then(stream=>{
      if(MR!==st||!st.rec||st.done){stream.getTracks().forEach(t=>t.stop());return}
      st.stream=stream;const type=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
      st.mr=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:type.includes('mp4')?64000:40000}:{});st.mr.ondataavailable=e=>e.data&&e.data.size&&st.chunks.push(e.data);
      st.mr.onstart=()=>rec.onGo&&rec.onGo();st.mr.start();
      try{const AC=window.AudioContext||window.webkitAudioContext;st.ac=new AC();const an=st.ac.createAnalyser();an.fftSize=512;st.ac.createMediaStreamSource(stream).connect(an);
        const buf=new Uint8Array(an.fftSize);rec.level=()=>{an.getByteTimeDomainData(buf);let s=0;for(const v of buf){const x=(v-128)/128;s+=x*x}return Math.sqrt(s/buf.length)*4}}catch(e){}
      window.VMAX=MAXV;   // nach 5 Min sendet chat.js automatisch (zählt ohne Pausen)
    }).catch(e=>{rec.failed=true;const no=e&&e.name==='NotAllowedError';
      if(!no)toast('Mikrofon lässt sich gerade nicht starten – nutzt eine andere App es?');
      else if(!window.Android)toast('Mikrofon ist nicht erlaubt – bitte im Browser erlauben');/* in der App sagt Android selbst Bescheid (Chooser.kt) */
      if(window.recSend)recSend()})},   // Aufnahme-Zeile schließen (r.failed → nichts senden)
  stop(){const st=MR;MR=null;if(!st)return Promise.resolve(null);st.done=true;clearTimeout(st.lim);
    return new Promise(res=>{const fin=()=>{st.stream&&st.stream.getTracks().forEach(t=>t.stop());st.ac&&st.ac.close().catch(()=>{});
        res(st.chunks.length?new Blob(st.chunks,{type:(st.mr&&st.mr.mimeType)||'audio/webm'}):null)};
      if(st.mr&&st.mr.state!=='inactive'){st.mr.onstop=fin;st.mr.stop()}else fin()})},
  pause(){const st=MR;try{st&&st.mr&&st.mr.state==='recording'&&st.mr.pause()}catch(e){}},
  resume(){const st=MR;try{st&&st.mr&&st.mr.state==='paused'&&st.mr.resume()}catch(e){}},
  cancel(){const st=MR;MR=null;if(!st)return;st.done=true;clearTimeout(st.lim);try{st.mr&&st.mr.state!=='inactive'&&st.mr.stop()}catch(e){}
    st.stream&&st.stream.getTracks().forEach(t=>t.stop());st.ac&&st.ac.close().catch(()=>{})}};

/* Abspielen: echte Tonspur (eigene noch nicht hochgeladene direkt aus dem Speicher des Geräts) */
/* 14.12.2026: läuft im Bildtakt statt in 34 Stufen, Punkt zum Ziehen, Pause merkt sich die Stelle, die nächste Aufnahme kommt von
   selbst, Tempo gilt für alle, blauer Punkt = noch nicht gehört. Bewegt werden nur clip-path und transform, nichts wird neu aufgebaut. */
let AU=null,TEMPO=+localStorage.getItem('ff_tempo')||1;
const GEH=(()=>{let o;try{o=JSON.parse(localStorage.getItem('ff_gehoert'))}catch(e){}if(!o){o={ab:Date.now(),ids:[]};localStorage.setItem('ff_gehoert',JSON.stringify(o))}return o})();
const ungehoert=m=>m.f!==0&&!isTmp(m.id)&&Date.parse(m.at)>GEH.ab&&!GEH.ids.includes(m.id);
const gehoert=m=>{if(!ungehoert(m))return;GEH.ids.push(m.id);GEH.ids=GEH.ids.slice(-400);try{localStorage.setItem('ff_gehoert',JSON.stringify(GEH))}catch(e){}};
const vw=m=>{const e=$('cbody').querySelector('.m[data-id="'+m.id+'"]');return e&&e._vo};
const laenge=a=>isFinite(a.duration)&&a.duration?a.duration:0;
function vPause(){const o=AU;if(!o)return;AU=null;cancelAnimationFrame(o.raf);clearTimeout(o.lt);o.a.pause();const v=vw(o.m);v&&v.stand(false)}
window.stimmePause=vPause;
function vLauf(){const o=AU;if(!o)return;const d=laenge(o.a)||o.m.dur;o.m.pos=Math.min(1,o.a.currentTime/d);const v=vw(o.m);v&&v.mal(o.m.pos);o.raf=requestAnimationFrame(vLauf)}
async function vSpiel(m){vPause();if(typeof stopVoice==='function')stopVoice();const a=new Audio(),o=AU={m,a};a.preservesPitch=true;const v0=vw(m);v0&&v0.stand(true);
  o.lt=setTimeout(()=>{const v=vw(m);if(AU===o&&a.readyState<3&&v)v.laedt(true)},200);const geht=()=>{const v=vw(m);v&&v.laedt(false)};
  const aus=t=>{if(AU!==o)return;vPause();geht();if(t)toast(t)};
  try{a.src=m.path?await signed(m.path):URL.createObjectURL(m.blob)}catch(e){aus('Abspielen ging nicht');return}
  if(AU!==o)return;a.playbackRate=a.defaultPlaybackRate=TEMPO;const ab=m.pos&&m.pos<.98?m.pos:0;if(ab)a.addEventListener('loadedmetadata',()=>{a.currentTime=ab*(laenge(a)||m.dur)},{once:true});
  a.onplaying=()=>{geht();if(AU===o){cancelAnimationFrame(o.raf);vLauf()}};
  a.onpause=()=>{if(AU===o&&!a.ended)vPause()};   // vom Handy angehalten (Anruf, Kopfhörer raus): Zeichnen stoppena.onerror=()=>aus('Abspielen ging nicht');
  a.onended=()=>{if(AU!==o)return;m.pos=0;vPause();const v=vw(m);v&&v.mal(0);const c=cur,i=c?c.msgs.indexOf(m):-1,n=i>=0&&c.msgs[i+1];if(n&&n.t==='voice'&&n.f!==0&&!n.del&&m.f!==0&&ungehoert(n))setTimeout(()=>{if(!AU&&cur===c&&shown==='pChat')vSpiel(n)},350)};
  a.play().then(()=>{gehoert(m);const w=vw(m);w&&w.neu(false)}).catch(()=>aus('Abspielen ging nicht'))}
wireVoice=function(w,m){const pb=w.querySelector('.play'),wv=w.querySelector('.wv'),vt=w.querySelector('.vt'),sp=w.querySelector('.spd');
  wv.insertAdjacentHTML('beforeend','<span class="wvf">'+wv.innerHTML+'</span><b class="wvk"></b>');const f=wv.querySelector('.wvf'),kn=wv.querySelector('.wvk');let br=0,sek=-1;
  const v=w._vo={mal(p){if(!br)br=wv.offsetWidth;f.style.clipPath='inset(0 '+(100-p*100).toFixed(2)+'% 0 0)';kn.style.transform='translate('+(p*br).toFixed(1)+'px,-50%)';
      const s=Math.round(p>0?m.dur*p:m.dur);if(s!==sek){sek=s;vt.textContent=fmtDur(s)}},
    stand(an){pb.innerHTML=an?I.pause:I.play;pb.setAttribute('aria-label',an?'Pause':'Abspielen');wv.classList.toggle('an',an||!!m.pos);const g=pb.firstElementChild;g&&g.animate&&g.animate([{transform:'scale(.5)',opacity:.3},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none'}],{duration:260,easing:'ease-out'})},
    laedt(j){pb.classList.toggle('laedt',j)},neu(j){w.querySelector('.bub.voice').classList.toggle('neu',j)}};
  if(AU&&AU.m===m){pb.innerHTML=I.pause;wv.classList.add('an')}else if(m.pos)wv.classList.add('an');
  if(m.pos)requestAnimationFrame(()=>v.mal(m.pos));v.neu(ungehoert(m));
  const tempo=()=>{sp.textContent=String(TEMPO).replace('.',',')+'×'};tempo();
  sp.onclick=e=>{e.stopPropagation();TEMPO=TEMPO===1.5?2:TEMPO===2?1:1.5;try{localStorage.setItem('ff_tempo',TEMPO)}catch(x){}if(AU)AU.a.playbackRate=TEMPO;$('cbody').querySelectorAll('.spd').forEach(x=>x.textContent=String(TEMPO).replace('.',',')+'×')};
  pb.onclick=e=>{e.stopPropagation();if(!m.path&&!(m.blob&&!m.blob.then))return toast('Wird noch vorbereitet …');AU&&AU.m===m?vPause():vSpiel(m)};
  // Ziehen oder Antippen setzt die Stelle; beim Ziehen läuft der Ton erst nach dem Loslassen weiter
  let zieht=false;const setz=e=>{const r=wv.getBoundingClientRect();br=r.width;m.pos=Math.max(0,Math.min(.99,(e.clientX-r.left)/r.width));v.mal(m.pos)};
  wv.addEventListener('pointerdown',e=>{e.stopPropagation();zieht=true;try{wv.setPointerCapture(e.pointerId)}catch(x){}if(AU&&AU.m===m)cancelAnimationFrame(AU.raf);wv.classList.add('an','zieh');setz(e)});
  wv.addEventListener('pointermove',e=>{if(zieht){e.stopPropagation();setz(e)}});
  ['pointerup','pointercancel'].forEach(t=>wv.addEventListener(t,e=>{if(!zieht)return;e.stopPropagation();zieht=false;wv.classList.remove('zieh');if(AU&&AU.m===m){AU.a.currentTime=m.pos*(laenge(AU.a)||m.dur);cancelAnimationFrame(AU.raf);vLauf()}}))};
// Gespräch verlassen oder selbst aufnehmen: Wiedergabe hält an, die Stelle bleibt
const _goV=go;go=function(p,...a){if(p!=='pChat')vPause();return _goV(p,...a)};
{const s=recHook.start;recHook.start=function(r){vPause();return s.call(this,r)}}

/* ---------- Knöpfe in Nachrichten mit dem Server verbinden ---------- */
const _vote=vote;vote=function(m,i){_vote(m,i);const mine=m.poll.opts.map((o,k)=>o.v.includes(0)?k:-1).filter(k=>k>=0);act(m,'vote',mine.length?mine:null)};
const _wire=wire;wire=function(w,m){_wire(w,m);if(m.del)return;
  if(m.t==='file'){const f=w.querySelector('.file');if(f){f.style.cursor='pointer';f.onclick=e=>{e.stopPropagation();openFile(m)}}}
  if(m.t==='photo'){const p=w.querySelector('.ph img');if(p&&m.path)p.onclick=e=>{e.stopPropagation();openSigned(m.path,'Foto.jpg')}}
  if(m.t==='event'){w.querySelectorAll('.rsvp button').forEach(b=>{const o=b.onclick;b.onclick=()=>{o();const r=m.ev.rsvp,k=['yes','maybe','no'].find(x=>r[x].includes(0));act(m,'rsvp',k||null)}});
    const ev=w.querySelector('.evs');if(ev&&typeof Android!=='undefined'&&Android.calAdopt)ev.onclick=()=>{if(savedEv.has(m.id))return;
      const n=Android.calAdopt(JSON.stringify([{ev:{title:m.ev.title,date:m.ev.date,time:m.ev.time||'',loc:m.ev.loc||'',type:'own'}}]));
      if(n){savedEv.add(m.id);toast('„'+m.ev.title+'“ steht jetzt in deinem Kalender');refresh(m)}else toast('Übernehmen ging nicht')}}
  if(m.t==='focus'){const b=w.querySelector('.fj');if(b){const o=b.onclick;b.onclick=()=>{o();act(m,'join',m.focus.who.includes(0)?true:false)}}}
  if(m.t==='quiz'){const g=w.querySelector('.go');if(g){const o=g.onclick;g.onclick=()=>{const before=m.quiz.res[0];o();
    const iv=setInterval(()=>{if(m.quiz.res[0]!==before&&m.quiz.res[0]!==undefined){clearInterval(iv);act(m,'score',m.quiz.res[0])}if(!$('sh').classList.contains('on'))clearInterval(iv)},400)}}}};

/* „Medien“-Reiter: Dateien öffnen statt nur zum Chat springen */
const _rm=renderMedia;renderMedia=function(B){_rm(B);B.querySelectorAll('.mlist [data-j]').forEach(b=>{const m=cur.msgs.find(x=>String(x.id)===b.dataset.j);
  if(m&&m.t==='file')b.onclick=()=>openFile(m)});B.querySelectorAll('.mgrid [data-j]').forEach(b=>{const m=cur.msgs.find(x=>String(x.id)===b.dataset.j);if(m)wantSrc(m)})};
})();
