/* ---------- Sprachnachricht als Text (14.12.2026) ----------
   Nur in der Android-App und nur, wenn das Handy Sprache selbst erkennen kann (Android 13+, VoiceText.kt).
   Die Seite entpackt die Aufnahme, rechnet sie auf 16 kHz um und gibt sie stückweise an Android. Nichts geht an einen Dienst im Internet.
   Der Text bleibt auf dem Gerät (ff_vtext) und steht unter der Aufnahme. Lädt nach chat-medien.js. */
(function(){
const da=typeof Android!=='undefined'&&!window.WEBAPP&&Android.voiceCan;
const kann=()=>{try{return !!(da&&Android.voiceCan())}catch(e){return false}};
const KEY='ff_vtext';let T={};try{T=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
const merken=()=>{const k=Object.keys(T);if(k.length>200)k.sort((a,b)=>a-b).slice(0,k.length-200).forEach(x=>delete T[x]);try{localStorage.setItem(KEY,JSON.stringify(T))}catch(e){}};
const LAUF={},GR={leer:'Darin war nichts zu verstehen',laden:'Android lädt gerade das deutsche Sprachpaket. Versuch es in ein paar Minuten noch einmal.',sprache:'Dein Handy hat kein deutsches Sprachpaket','zu lang':'Das hat zu lange gedauert'};
const finde=id=>{for(const c of C){const m=c.msgs.find(x=>String(x.id)===String(id));if(m)return m}return null};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
async function ton(m){const q=m.path?await mediaUrl(m.path):URL.createObjectURL(m.blob),r=await fetch(q);if(!r.ok)throw new Error('Aufnahme nicht gefunden');
  const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();let a;try{a=await ac.decodeAudioData(await r.arrayBuffer())}finally{ac.close().catch(()=>{})}
  const o=new OfflineAudioContext(1,Math.max(1,Math.ceil(a.duration*16000)),16000),s=o.createBufferSource();s.buffer=a;s.connect(o.destination);s.start();
  const f=(await o.startRendering()).getChannelData(0),p=new Int16Array(f.length);
  for(let i=0;i<f.length;i++){const x=Math.max(-1,Math.min(1,f[i]));p[i]=x<0?x*32768:x*32767}return new Uint8Array(p.buffer)}
async function umwandeln(m){if(Object.keys(LAUF).length)return toast('Eine Aufnahme wird gerade umgewandelt');LAUF[m.id]=1;refresh(m);
  // kommt von Android keine Antwort (Dienst beendet), nach 90 s wieder freigeben
  setTimeout(()=>{if(LAUF[m.id]){delete LAUF[m.id];toast('Umwandeln ging nicht');const x=finde(m.id);if(x&&cur&&cur.msgs.includes(x)&&shown==='pChat')refresh(x)}},90000);
  try{const u=await ton(m);Android.voiceBegin();for(let i=0;i<u.length;i+=393216){Android.voiceChunk(b64(u.subarray(i,i+393216)));await new Promise(r=>setTimeout(r))}Android.voiceRun(String(m.id))}
  catch(e){delete LAUF[m.id];refresh(m);toast('Ging nicht: '+(e.message||'bitte nochmal'))}}
window.voiceTextDone=(id,t,e)=>{delete LAUF[id];if(t){T[id]=t[0].toUpperCase()+t.slice(1);merken()}else toast(GR[e]||'Umwandeln ging nicht');
  const m=finde(id);if(!m||!cur||!cur.msgs.includes(m)||shown!=='pChat'||gtab!==0)return;
  const B=$('cbody'),unten=B.scrollHeight-B.scrollTop-B.clientHeight<80;refresh(m);const x=B.querySelector(`.m[data-id="${m.id}"] .vtx`);if(x&&t)x.classList.add('neu');if(unten)scrollEnd(true)};
const SY='<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h9"/></svg>';
const _el=msgEl;msgEl=function(m,...a){const w=_el(m,...a);if(m.t!=='voice'||m.del)return w;const b=w.querySelector('.bub.voice');if(!b)return w;const t=T[m.id];
  if(t)b.insertAdjacentHTML('afterend',`<div class="vtx">${esc(t)}</div>`);
  else if(LAUF[m.id])b.insertAdjacentHTML('afterend','<div class="vtx lauf"><i></i><i></i><i></i></div>');
  else if(m.f!==0&&m.path&&kann()){b.insertAdjacentHTML('afterend',`<button class="vtb">${SY}Als Text zeigen</button>`);const k=w.querySelector('.vtb');k.onclick=e=>{e.stopPropagation();umwandeln(m)};['pointerdown','pointerup'].forEach(x=>k.addEventListener(x,e=>e.stopPropagation()))}
  return w};
// Gedrückt halten: eigene Aufnahmen umwandeln, vorhandenen Text kopieren oder ausblenden
const _cx=window.ctxItems;window.ctxItems=(L,m)=>{if(_cx)_cx(L,m);if(m.t!=='voice'||m.del)return;const i=L.findIndex(x=>x[0]==='Auswählen'),an=i<0?L.length:i;
  if(T[m.id])L.splice(an,0,['Text kopieren',I.copy,()=>{navigator.clipboard?.writeText(T[m.id]).catch(()=>{});toast('Text kopiert')}],['Text ausblenden',SY,()=>{delete T[m.id];merken();refresh(m)}]);
  else if(m.path&&kann())L.splice(an,0,['Als Text zeigen',SY,()=>umwandeln(m)])};
})();
