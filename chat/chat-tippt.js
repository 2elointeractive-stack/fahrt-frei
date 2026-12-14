/* ---------- „schreibt …“, „nimmt auf …“ und sofortige Zustellung (14.12.2026) ----------
   Über dieselbe offene Leitung wie die Online-Anzeige (chat-live.js). Jeder Chat hat dort einen eigenen Kanal, dessen Name die
   geheime Chat-Nummer enthält. Verschickt wird nie ein Inhalt, nur: „wer tippt gerade“ und „es gibt etwas Neues, sieh nach“.
   Fällt die Leitung aus, läuft der normale Abgleich alle paar Sekunden weiter. Lädt als Letztes. */
(function(){
if(typeof presSend!=='function'||typeof api!=='function')return;
const KOPF='realtime:chat:',J=new Map(),TY=new Map(),HALT=6500,TAKT=3000;
const roh=(topic,event,payload,jr)=>{if(PW&&PW.readyState===1)PW.send(JSON.stringify({topic,event,payload,ref:String(++presRef),join_ref:jr}))};
const funk=(id,event,payload)=>{const jr=J.get(KOPF+id);if(jr)roh(KOPF+id,'broadcast',{type:'broadcast',event,payload},jr)};
function kanaele(){if(!PW||PW.readyState!==1||!registered)return;const soll=new Set(C.slice(0,80).map(c=>KOPF+c.id));
  soll.forEach(t=>{if(J.has(t))return;const jr=String(presRef+1);J.set(t,jr);roh(t,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:'',enabled:false},postgres_changes:[],private:false}},jr)});
  [...J.keys()].forEach(t=>{if(!soll.has(t)){roh(t,'phx_leave',{},J.get(t));J.delete(t)}})}
window.tpJoin=()=>{J.clear();kanaele()};
setInterval(kanaele,3000);

/* ---------- Empfangen ---------- */
window.tpDa=m=>{if(typeof m.topic!=='string'||!m.topic.startsWith(KOPF))return false;
  if(m.event==='phx_error'||m.event==='phx_close'){J.delete(m.topic);return true}
  if(m.event!=='broadcast'||!m.payload)return true;const c=chatOf(m.topic.slice(KOPF.length)),p=m.payload.payload||{};if(!c)return true;
  if(m.payload.event==='tt')tippt(c,p);
  else if(m.payload.event==='neu')holen(Math.random()*120);
  // Gelesen: nur nachsehen, wenn mir in diesem Chat noch blaue Haken fehlen
  else if(m.payload.event==='ls'&&cur===c&&shown==='pChat'&&c.msgs.some(x=>x.f===0&&x.r===1))holen(500);
  return true};
let hT=null,offen=false;
function holen(ms){if(hT)return;hT=setTimeout(()=>{hT=null;if(polling)offen=true;else poll()},ms)}
const _poll=poll;poll=async function(){await _poll();if(offen&&!polling){offen=false;holen(0)}};

const gleich=(c,u)=>c.grp?c.mem.includes(u):c.with===u;
function tippt(c,p){if(!p.u||p.u===S.uid)return;const u=ux(p.u);if(!U[u]||U[u].blocked||!gleich(c,u))return;
  const M=TY.get(c.id)||new Map(),alt=M.get(u);if(alt)clearTimeout(alt.t);
  if(!p.k)M.delete(u);else M.set(u,{k:p.k==='a'?'a':'t',t:setTimeout(()=>{M.delete(u);zeigen(c)},HALT)});
  TY.set(c.id,M);if((alt?alt.k:0)!==(p.k||0))zeigen(c)}
function zeigen(c){if(cur===c&&shown==='pChat'){renderHead();showTyping(true)}else if(shown==='pList')renderListIfShown()}
window.tippWer=c=>{const M=TY.get(c.id);return M&&M.size?[...M.keys()].filter(u=>U[u]):[]};
window.tippArt=(c,u)=>{const e=TY.get(c.id)&&TY.get(c.id).get(u);return e?e.k:'t'};
// Nachricht ist da → die Person tippt nicht mehr, die Punkte machen der Blase Platz
const _push=push;push=function(m,c=cur){const M=TY.get(c.id);if(M&&M.has(m.f)){clearTimeout(M.get(m.f).t);M.delete(m.f);if(cur===c&&shown==='pChat')showTyping(M.size>0)}return _push(m,c)};

/* ---------- Senden ---------- */
let letzt=0,an=null;
const darf=()=>cur&&registered&&me.show!==false&&!(!cur.grp&&U[cur.with]&&U[cur.with].blocked);
function sag(k){if(!k){if(an){funk(an,'tt',{u:S.uid,k:0});an=null}letzt=0;return}
  if(!darf()||Date.now()-letzt<TAKT)return;letzt=Date.now();an=cur.id;funk(an,'tt',{u:S.uid,k})}
$('msg').addEventListener('input',()=>{if(editing)return;$('msg').value.trim()?sag('t'):sag(0)});
const _st=sendText;sendText=function(){letzt=0;an=null;return _st()};   // kein „hört auf“: die Nachricht selbst räumt die Punkte weg
const _go=go;go=function(p,...a){if(p!=='pChat')sag(0);return _go(p,...a)};
const RH=window.recHook;if(RH){let iv=null;const s=RH.start,x=RH.cancel,st=RH.stop;
  RH.start=function(r){clearInterval(iv);letzt=0;sag('a');iv=setInterval(()=>sag('a'),TAKT+50);return s.call(this,r)};
  RH.stop=function(){clearInterval(iv);letzt=0;an=null;return st.call(this)};
  RH.cancel=function(){clearInterval(iv);sag(0);return x.call(this)}}

/* Alles, was den Verlauf ändert, den anderen gleich sagen: neue Nachricht, Bearbeiten, Löschen, Reaktion, Stimme, Gelesen */
const _api=api;api=async function(path,o={}){const r=await _api(path,o);
  if(o.method&&o.method!=='GET'){const b=o.body||{},id=b.chat_id||(/chat_id=eq\.([^&]+)/.exec(path)||[])[1]||(cur&&cur.id);
    if(/^(messages|reactions)(\?|$)|^rpc\/(msg_act|set_chat_ttl)/.test(path))id&&funk(id,'neu',{});
    else if(/^chat_members\?/.test(path)&&b.last_read_at&&me.receipts!==false&&id)funk(id,'ls',{})}
  return r};
})();
