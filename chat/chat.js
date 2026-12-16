/* Fahrt frei – Gruppen & Chat · Vorschau 2 · 2Elo Interactive
   Alles hier ist Vorschau: Namen und Nachrichten sind ausgedacht, die Karteikarten sind echt (aus der Lernkartei der App). */
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const now=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const red=s=>esc(s).replace(/\[\[(.+?)\]\]/g,'<b class="rd">$1</b>');
const plain=s=>String(s??'').replace(/\[\[|\]\]/g,'');
const BIG=/^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u;

/* ---------- Grunddaten ---------- */
const COL=['linear-gradient(135deg,#5b8cff,#3d6ff5)','linear-gradient(135deg,#f08aa6,#d6577c)','linear-gradient(135deg,#4fd0a6,#1e9e78)','linear-gradient(135deg,#f2b25c,#d9822b)','linear-gradient(135deg,#a98bf2,#7a5bd6)','linear-gradient(135deg,#5cc6e8,#2f95c4)','linear-gradient(135deg,#9aa6bd,#6d7a93)','linear-gradient(135deg,#e88b6a,#c9603f)','linear-gradient(135deg,#7bc96f,#4c9a40)','linear-gradient(135deg,#e6c34f,#c49a1c)'];
const NCOL=['#6f9dff','#f08aa6','#3fc79a','#eba24a','#a98bf2','#4fb8e0','#9aa6bd','#e88b6a','#7bc96f','#d9b030'];
const STAT={av:['Verfügbar','#34c77b'],busy:['Beschäftigt','#e25555'],dnd:['Nicht stören','#e25555'],away:['Gleich zurück','#e7a64a'],off:['Offline anzeigen','#9aa6bd'],focus:['Lernt gerade','#7a5bd6']};
const TYPES={klasse:'Klasse',lern:'Lerngruppe',ausb:'Ausbildung',kurs:'Kurs'};
const QUICK=['👍','❤️','😂','😮','😢','🙏'];
let CARDS=[];
let U,C,REPORTS,RULES,me,saved,savedEv,prefs,recent,adminMode=true,cur=null,gtab=0,registered=false,mid=1,reply=null,editing=null,archOpen=false,typingIn=null,playing=null;

/* ---------- Icons ---------- */
const I={
 card:'<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M7.5 10h9M7.5 13.5h5"/></svg>',
 deck:'<svg viewBox="0 0 24 24"><rect x="3.5" y="8" width="14" height="11" rx="2.5"/><path d="M7 5h11.5A2 2 0 0 1 20.5 7v9"/></svg>',
 userp:'<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.600"/><path d="M3.500 20c.600-3.900 3.200-6 6.500-6 1.500 0 2.800.400 3.900 1.200M18 13.500v6M15 16.500h6"/></svg>',
 mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/></svg>',
 photo:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4 4 3 3-2 4 3"/></svg>',
 cam:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
 file:'<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg>',
 poll:'<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V5M19 20v-6"/></svg>',
 quiz:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1V14M12 17v.2"/></svg>',
 cal:'<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
 focus:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 3h4"/></svg>',
 user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
 grp:'<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.4"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14 19a4 4 0 0 1 7 0"/></svg>',
 mute:'<svg viewBox="0 0 24 24"><path d="M7.15 5.47A6 6 0 0 1 18 9v4.5l1.5 3H18"/><path d="M15 16.5H4.5L6 13.5V9a6 6 0 0 1 .13-1.25"/><path d="M10 19.5a2 2 0 0 0 4 0"/><path d="M3.5 3.5l17 17"/></svg>',
 pin:'<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>',
 arch:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="4" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg>',
 block:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/></svg>',
 flag:'<svg viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-2 4 2 4H6"/></svg>',
 out:'<svg viewBox="0 0 24 24"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/></svg>',
 link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
 reply:'<svg viewBox="0 0 24 24"><path d="M10 8L5 12.5l5 4.5M5.5 12.5H14a5 5 0 0 1 5 5V19"/></svg>',
 copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
 fwd:'<svg viewBox="0 0 24 24"><path d="M14 8l5 4.5-5 4.5M18.5 12.5H10a5 5 0 0 0-5 5V19"/></svg>',
 edit:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
 info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.2"/></svg>',
 trash:'<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
 save:'<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/></svg>',
 newcard:'<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M12 9.5v5M9.5 12h5"/></svg>',
 tick1:'<svg class="tick" viewBox="0 0 16 11"><path d="M2 5.8l3 3L11 2.5"/></svg>',
 tick2:r=>`<svg class="tick ${r?'read':''}" viewBox="0 0 16 11"><path d="M1 5.8l3 3L10 2.5M6.5 8.6L7 9l6-6.5"/></svg>`,
 clock:'<svg class="clock" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.6V6l1.6 1"/></svg>',
 ok:'<svg class="ok" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 chk:'<svg viewBox="0 0 14 14"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
 play:'<svg viewBox="0 0 16 16"><path d="M4.5 2.8v10.4L13 8z"/></svg>',
 pause:'<svg viewBox="0 0 16 16"><rect x="3.5" y="2.8" width="3" height="10.4" rx="1"/><rect x="9.5" y="2.8" width="3" height="10.4" rx="1"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 send:'<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>'};

/* ---------- Karten der Lernkartei ---------- */
function kindName(k){return k==='definition'?'Definition':k==='wortlaut'?'Wortlaut':'Karte'}
const DECKS=()=>[...new Set(CARDS.map(c=>c.deck))];
function cardBy(start){const i=CARDS.findIndex(c=>plain(c.q).startsWith(start));return i<0?0:i}

/* ---------- Ausgangslage ---------- */
function init(){
  mid=1;
  U={0:{fn:'Selman',ln:'',c:0,st:'av',on:true,msg:'',admin:true,show:true,receipts:true,learn:true},
     1:{fn:'Lena',ln:'Hoffmann',c:1,st:'av',on:true,msg:'Lerne gerade Modul 10',week:190},
     2:{fn:'Jonas',ln:'Weber',c:2,st:'busy',on:true,msg:'Im Dienst bis 16 Uhr',week:105},
     3:{fn:'Ayşe',ln:'Demir',c:3,st:'away',on:false,last:'zuletzt online 14:20',week:150},
     4:{fn:'Tim',ln:'Krüger',c:4,st:'dnd',on:true,msg:'LEK morgen – bitte nicht stören',week:245},
     5:{fn:'Marie',ln:'Schulz',c:5,st:'off',on:false,last:'zuletzt online gestern',week:50},
     6:{fn:'Paul',ln:'Becker',c:6,pend:true,joined:'heute, 17:02'},
     7:{fn:'Kevin',ln:'Lorenz',c:7,st:'av',on:false,last:'zuletzt online vor 3 Tagen'},
     8:{fn:'Max',ln:'Fischer',c:8,ban:'Für immer · Beleidigungen'},
     9:{fn:'Sabine',ln:'Berger',c:9,st:'av',on:true,msg:'Ausbilderin',week:0,teacher:true}};
  const K=q=>({t:'card',card:cardBy(q)});
  const wave=n=>Array.from({length:34},(_,i)=>.25+.75*Math.abs(Math.sin(i*.55+n)*Math.cos(i*.23+n*2)));
  const tMin=m=>Date.now()-m*60000;
  C=[
   {id:'g1',grp:true,type:'ausb',name:'Lehrgang FDL 2026',desc:'Fortbildung Fahrdienstleiter · Fragen, Termine und Unterlagen für alle aus dem Lehrgang.',created:'05.10.2026',c:5,mem:[0,1,2,3,4,5,7,9],admins:[1,9],unread:3,pin:null,msgs:[
     {d:'Gestern'},{t:'sys',text:'Lena hat die Gruppe erstellt'},
     {f:2,t:'text',text:'Hat jemand das Tafelbild von Modul 4?',time:'17:58'},
     {f:1,t:'photo',text:'Tafelbild Modul 4',time:'18:03',react:{'🙏':[2,3]}},
     {f:0,t:'text',text:'Danke dir!',time:'18:10',r:2},
     {f:9,t:'event',ev:{title:'LEK 10',date:isoIn(1),time:'08:30',loc:'Schulungsraum 2',rsvp:{yes:[1,2,3,4],maybe:[5],no:[]}},time:'18:30'},
     {d:'Heute'},
     {f:4,t:'focus',focus:{topic:'Modul 10 wiederholen',min:45,start:tMin(12),who:[4,3]},time:'19:18'},
     {f:1,...K('Was ist rangieren?'),time:'19:31'},
     {f:1,t:'text',text:'Die kommt bestimmt dran 😉',time:'19:31'},
     {f:3,t:'text',text:'😂😂',time:'19:33'}]},
   {id:'d1',with:1,unread:2,msgs:[
     {d:'Heute'},{f:1,t:'text',text:'Lernst du heute Abend noch?',time:'18:40'},
     {f:0,t:'text',text:'Ja, Modul 3 und Signale',time:'18:42',r:2,react:{'👍':[1]}},
     {f:1,t:'voice',dur:14,wave:wave(1),time:'18:43'},
     {f:1,...K('Eine Zugfahrt darf erst zugelassen werden'),time:'18:44'},{f:1,t:'text',text:'Die vergesse ich immer 🙈',time:'18:44'}]},
   {id:'g2',grp:true,type:'lern',name:'Lerngruppe Signale',desc:'Wir üben jeden Mittwoch die Signale.',created:'12.11.2026',c:2,mem:[0,1,3],admins:[0],unread:0,msgs:[
     {d:'Gestern'},{t:'sys',text:'Du hast die Gruppe erstellt'},
     {f:3,t:'deck',deck:{name:'Modul 4',ids:CARDS.map((c,i)=>c.deck==='Modul 4'?i:-1).filter(i=>i>=0).slice(0,12)},time:'20:15'},
     {f:0,t:'text',text:'Super, danke!',time:'20:21',r:2},
     {f:1,t:'poll',poll:{q:'Wann treffen wir uns diese Woche?',multi:false,opts:[{t:'Mittwoch 18 Uhr',v:[1,3]},{t:'Donnerstag 17 Uhr',v:[]},{t:'Lieber online',v:[]}]},time:'20:30'},
     {f:1,t:'file',text:'Signale_Notizen.pdf',size:'1,2 MB',time:'20:40'}]},
   {id:'d2',with:2,unread:0,msgs:[
     {d:'Montag'},{f:2,t:'text',text:'Kannst du mir die Karte zu den Bahnanlagen schicken?',time:'12:05'},
     {f:0,...K('Wie werden Bahnanlagen unterschieden?'),time:'12:07',r:2},{f:2,t:'text',text:'Top, gespeichert 👍',time:'12:09'}]},
   {id:'d3',with:4,unread:0,muted:true,msgs:[{d:'Montag'},{f:4,t:'text',text:'Bis morgen im Unterricht',time:'15:30'},{f:0,t:'text',text:'Bis morgen!',time:'15:31',r:2}]},
   {id:'d4',with:9,unread:0,archived:true,msgs:[{d:'02.12.'},{f:9,t:'text',text:'Willkommen im Lehrgang! Bei Fragen einfach melden.',time:'09:00'},{f:0,t:'text',text:'Danke, mache ich!',time:'09:12',r:2}]}];
  C.forEach(c=>c.msgs.forEach(m=>{if(!m.d)m.id=mid++}));
  REPORTS=[{id:1,by:5,about:7,where:'Lehrgang FDL 2026',text:'Verkaufe Lösungen für die LEKs, schreibt mir privat',why:'Spam oder Betrug',when:'heute, 16:12'}];
  RULES={approve:true,invite:false,media:true,cards:true,size:1,dm:true,voice:true,polls:true,groupsBy:0,filter:'',maint:false,appLock:false,code:'FAHRT-7K2Q'};LOG=[];initSet();
  me=U[0];saved=new Set();savedEv=new Set();prefs={wall:1,fs:1,enter:true,auto:true};recent=['👍','😂','❤️','🙏','🔥','💪','📚','🚆'];
  cur=null;gtab=0;registered=false;reply=null;editing=null;archOpen=false;typingIn=null;
}
function isoIn(d){const x=new Date();x.setDate(x.getDate()+d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}   // Ortszeit: toISOString rechnete nachts mit gestern

/* ---------- Bausteine ---------- */
const name=u=>U[u]?U[u].fn+(U[u].ln?' '+U[u].ln:''):'Gelöschtes Konto';
function dotOf(u){const p=U[u];if(!p)return STAT.off;if(u===0)return STAT[p.st];if(p.focusing)return STAT.focus;if(!p.on)return ['Offline','#9aa6bd'];return STAT[p.st]}
function av(u,s,dot=true){const p=U[u]||{fn:'?',c:6};const ini=(p.fn[0]+(p.ln?p.ln[0]:'')).toUpperCase();const st=dotOf(u);
  const d=dot&&!p.pend&&!p.ban&&U[u]?`<i class="sd ${(u===0?p.st:(p.on?p.st:''))==='dnd'?'dnd':''}${u!==0&&!p.on&&!p.focusing?' off':''}" style="background:${st[1]}"></i>`:'';
  return `<span class="av" style="--s:${s}px;background:${COL[p.c%COL.length]}">${p.img?`<img src="${p.img}" alt="">`:ini}${d}</span>`}
function gav(c,s){const ini=c.name.split(/\s+/).filter(w=>/\p{L}/u.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase();return `<span class="av grp" style="--s:${s}px;background:${COL[c.c%COL.length]}">${ini}</span>`}
const cAv=(c,s)=>c.grp?gav(c,s):av(c.with,s);
const cName=c=>c.grp?c.name:name(c.with);
const chatOf=id=>C.find(c=>c.id===id);
const msgOf=(c,id)=>c.msgs.find(m=>m.id===id);
function preview(m){if(m.del)return 'Nachricht gelöscht';
  switch(m.t){case 'card':return 'Karteikarte · '+plain(CARDS[m.card].q);case 'deck':return 'Kartenstapel · '+m.deck.name+' ('+m.deck.ids.length+')';
   case 'photo':return 'Foto'+(m.text?' · '+m.text:'');case 'file':return 'Datei · '+m.text;case 'voice':return 'Sprachnachricht ('+fmtDur(m.dur)+')';
   case 'poll':return 'Umfrage · '+m.poll.q;case 'quiz':return 'Gruppen-Quiz · '+m.quiz.title;case 'event':return 'Termin · '+m.ev.title;case 'focus':return 'Gemeinsam lernen · '+m.focus.topic;
   default:return m.text}}
function last(c){const m=[...c.msgs].reverse().find(x=>x.t);if(!m)return '';if(m.t==='sys')return esc(m.text);
  const who=m.f===0?'Du: ':(c.grp?U[m.f]?.fn+': ':'');
  const icon={card:I.card,deck:I.deck,photo:I.photo,file:I.file,voice:I.focus,poll:I.poll,quiz:I.quiz,event:I.cal,focus:I.focus}[m.t];
  return (who?`<em>${esc(who)}</em>`:'')+(icon&&!m.del?icon.replace('<svg','<svg class="k"'):'')+esc(preview(m))}
// Zeit der letzten Nachricht wie bei großen Messengern: heute Uhrzeit, gestern „Gestern“, diese Woche Wochentag, sonst Datum
// (vorher nur Uhrzeit – eine Nachricht von gestern 22:05 sah aus wie aus der Zukunft, 12.12.2026)
const lastTime=c=>{const m=[...c.msgs].reverse().find(x=>x.time);if(!m)return '';if(!m.at)return m.time;
  const d=new Date(m.at);if(isNaN(d))return m.time;const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
  const k=Math.round((day(new Date())-day(d))/864e5);
  return k<=0?m.time:k===1?'Gestern':k<7?d.toLocaleDateString('de-DE',{weekday:'long'}):d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'})};
const unreadAll=()=>C.filter(c=>!c.archived&&!c.muted).reduce((s,c)=>s+(c.unread||0),0);
const fmtDur=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function fmtDate(iso){const d=new Date(iso+'T12:00');return d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'})}
function daysTo(iso){const a=new Date();a.setHours(0,0,0,0);return Math.round((new Date(iso+'T00:00')-a)/864e5)}
function focusActive(m){return m.t==='focus'&&Date.now()<m.focus.start+m.focus.min*60000}
function learnersIn(c){const s=new Set();c.msgs.forEach(m=>{if(focusActive(m))m.focus.who.forEach(u=>s.add(u))});return s}

/* ---------- Seitenwechsel ---------- */
const order=['pHome','pReg','pList','pSet','pChat','pAdmin'];let shown='pHome';
function go(to){if(to===shown)return;const b=order.indexOf(to),a=order.indexOf(shown),from=$(shown),t=$(to);
  if(b>a){from.classList.add('left');from.classList.remove('right')}else{from.classList.add('right');from.classList.remove('left')}
  t.classList.remove('right','left');
  order.forEach(p=>{if(p!==to&&p!==shown){$(p).classList.toggle('right',order.indexOf(p)>b);$(p).classList.toggle('left',order.indexOf(p)<b)}});
  if(shown==='pChat'){emo(false);stopVoice()}
  shown=to;$('ph').classList.toggle('inchat',to==='pChat');closeSheet();closeCtx(true)}

/* ---------- Start ---------- */
function home(){const n=unreadAll();$('homeBadge').style.display=n?'':'none';$('homeBadge').textContent=n;
  const g=chatOf('g1');if(!g)return;$('tAv').innerHTML=gav(g,44);$('tN').style.display=g.unread?'':'none';$('tN').textContent=g.unread;
  const l=learnersIn(g).size;const m=[...g.msgs].reverse().find(x=>x.t&&x.t!=='sys');
  $('tTx').textContent=l?l+' lernen gerade gemeinsam':(m.f===0?'Du':U[m.f]?.fn)+': '+preview(m)}
$('chatBtn').onclick=()=>{registered?(renderList(true),go('pList')):(regTo(0),go('pReg'))};
$('teaser').onclick=()=>{if(!registered){regTo(0);go('pReg');return}renderList(false);openChat('g1')};
$('shareDemo').onclick=()=>{if(!registered){toast('Zum Teilen zuerst registrieren');return}shareSheet({t:'card',card:cardBy('Was sind Bahnanlagen?')})};

/* ---------- Registrieren ---------- */
let rs=0;
function regTo(n){rs=n;document.querySelectorAll('.step').forEach(s=>{const k=+s.dataset.s;s.classList.toggle('prev',k<n);s.classList.toggle('next',k>n)});
  document.querySelectorAll('#dots i').forEach((d,i)=>d.classList.toggle('on',i===Math.min(n,3)));
  setTimeout(()=>{const f={1:'mail',2:'code',3:'ln'}[n];f&&$(f).focus({preventScroll:true})},350)}
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>regTo(rs-1));
$('r0').onclick=$('r0b').onclick=()=>regTo(1);
$('mail').oninput=()=>$('r1').disabled=!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('mail').value);
$('mail').onkeydown=e=>{if(e.key==='Enter'&&!$('r1').disabled)$('r1').click()};
$('r1').onclick=()=>{$('codeTx').textContent='Wir haben dir einen 6-stelligen Code an '+$('mail').value+' geschickt.';regTo(2)};
$('code').oninput=()=>{$('code').value=$('code').value.replace(/\D/g,'');$('r2').disabled=$('code').value.length<6;if($('code').value.length===6)setTimeout(()=>regTo(3),250)};
$('r2').onclick=()=>regTo(3);
function chk3(){$('r3').disabled=!($('fn').value.trim()&&$('ln').value.trim()&&$('dsg').classList.contains('on'))}
$('fn').oninput=$('ln').oninput=chk3;$('dsg').onclick=()=>{$('dsg').classList.toggle('on');chk3()};
$('file').onchange=e=>readImg(e.target.files[0],src=>{me.img=src;$('pick').innerHTML=`<img src="${src}" alt=""><input type="file" accept="image/*" id="file" hidden>`;$('file').onchange=e2=>readImg(e2.target.files[0],s=>{me.img=s;$('pick').querySelector('img').src=s})});
function readImg(f,cb){if(!f)return;const r=new FileReader();r.onload=()=>cb(r.result);r.readAsDataURL(f)}
$('r3').onclick=()=>{me.fn=$('fn').value.trim();me.ln=$('ln').value.trim();if(!adminMode&&RULES.approve){regTo(4);return}done()};
$('r4').onclick=done;
function done(){registered=true;renderList(true);go('pList')}   // ohne „Willkommen, …!“ (Wunsch 12.12.2026)

/* ---------- Chatliste ---------- */
let lf='all';
function renderList(anim){
  $('meRow').innerHTML=`${av(0,46)}<span class="tx"><b>${esc(name(0))}</b><span>${STAT[me.st][0]}${me.msg?' · '+esc(me.msg):' · Status festlegen'}</span></span><span class="chev">›</span>`;
  $('adminBtn').style.display=adminMode?'':'none';
  const open=REPORTS.length+Object.values(U).filter(u=>u.pend).length;$('admBadge').style.display=open?'':'none';$('admBadge').textContent=open;
  const q=$('q').value.trim().toLowerCase();const L=$('clist');L.innerHTML='';let k=0;
  const arch=C.filter(c=>c.archived);
  if(arch.length&&!q&&lf==='all'){const a=document.createElement('button');a.className='arch'+(anim?' st':'');a.style.setProperty('--i',k++);
    a.innerHTML=`<i>${I.arch}</i><span>Archiviert</span><b style="font-size:13px">${arch.length}</b>`;a.onclick=()=>{archOpen=!archOpen;renderList(true)};L.appendChild(a)}
  const list=C.filter(c=>(archOpen||!c.archived||q)).filter(c=>lf==='all'||(lf==='unread'&&c.unread)||(lf==='grp'&&c.grp)||(lf==='dm'&&!c.grp))
    .filter(c=>!q||cName(c).toLowerCase().includes(q)).sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(a.archived?1:0)-(b.archived?1:0));
  list.forEach(c=>{const b=document.createElement('button');b.className='ci'+(anim?' st':'');b.style.setProperty('--i',k++);
    const ty=tippText(c);const lrn=c.grp?learnersIn(c).size:0;
    b.innerHTML=`${cAv(c,50)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b>${c.grp?`<span class="tag">${TYPES[c.type]}</span>`:''}<time class="${c.unread&&!c.muted?'u':''}">${lastTime(c)}</time></span>
      <span class="l2"><span class="${ty||lrn?'typ':''}">${ty?esc(ty):lrn?lrn+(lrn===1?' lernt':' lernen')+' gerade gemeinsam':last(c)}</span>${c.archived?I.arch.replace('<svg','<svg class="ico"'):''}${c.muted?I.mute.replace('<svg','<svg class="ico"'):''}${c.pinned?I.pin.replace('<svg','<svg class="ico"'):''}${c.unread?`<i class="n ${c.muted?'mut':''}">${c.unread}</i>`:''}</span></span>`;
    longPress(b,()=>rowMenu(c),()=>openChat(c.id));L.appendChild(b)});
  if(q){const hits=[];C.forEach(c=>c.msgs.forEach(m=>{if(m.t&&m.t!=='sys'&&!m.del&&preview(m).toLowerCase().includes(q))hits.push([c,m])}));
    if(hits.length){L.insertAdjacentHTML('beforeend',`<div class="section">Nachrichten</div>`);
      hits.slice(0,12).forEach(([c,m])=>{const b=document.createElement('button');b.className='ci';const p=preview(m);const i=p.toLowerCase().indexOf(q);
        b.innerHTML=`${cAv(c,40)}<span class="tx"><span class="l1"><b>${esc(cName(c))}</b><time>${m.time||''}</time></span><span class="l2"><span>${esc(p.slice(0,i))}<mark>${esc(p.slice(i,i+q.length))}</mark>${esc(p.slice(i+q.length))}</span></span></span>`;
        b.onclick=()=>{openChat(c.id);setTimeout(()=>jump(m.id),500)};L.appendChild(b)})}}
  if(!L.querySelector('.ci'))L.insertAdjacentHTML('beforeend','<div class="empty">Nichts gefunden.</div>');
  home()}
document.querySelectorAll('#lf button').forEach(b=>b.onclick=()=>{lf=b.dataset.f;document.querySelectorAll('#lf button').forEach(x=>x.classList.toggle('on',x===b));renderList(true)});
$('q').oninput=()=>renderList(false);
$('lBack').onclick=()=>{home();go('pHome')};
$('meRow').onclick=()=>statusSheet();$('newBtn').onclick=()=>newSheet();
$('adminBtn').onclick=()=>{renderAdmin(0);go('pAdmin')};
function longPress(el,onLong,onTap){let t,lp=false,sx,sy;
  el.addEventListener('pointerdown',e=>{lp=false;sx=e.clientX;sy=e.clientY;t=setTimeout(()=>{lp=true;el.classList.add('held');setTimeout(()=>el.classList.remove('held'),350);onLong()},450)});
  el.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8)clearTimeout(t)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>clearTimeout(t)));
  el.addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(t);if(!lp){lp=true;onLong()}});
  el.addEventListener('click',()=>{if(lp){lp=false;return}onTap()})}
function rowMenu(c){openSheet(`<div class="prof">${cAv(c,60)}<b>${esc(cName(c))}</b></div><div class="group glass" style="margin-top:12px">
  ${row('rPin',I.pin,'',c.pinned?'Nicht mehr anheften':'Oben anheften','')}
  ${row('rRead',I.ok.replace('class="ok"',''),'u',c.unread?'Als gelesen markieren':'Als ungelesen markieren','')}
  ${row('rMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten','')}
  ${row('rArch',I.arch,'b',c.archived?'Aus dem Archiv holen':'Archivieren','Bleibt erhalten, nur aus dem Blick')}</div>`,()=>{
  $('rPin').onclick=()=>{c.pinned=!c.pinned;closeSheet();renderList(false);toast(c.pinned?'Oben angeheftet':'Nicht mehr angeheftet')};
  $('rRead').onclick=()=>{c.unread=c.unread?0:1;closeSheet();renderList(false)};
  $('rMute').onclick=()=>{c.muted=!c.muted;closeSheet();renderList(false);toast(c.muted?'Stummgeschaltet':'Ton wieder an')};
  $('rArch').onclick=()=>{c.archived=!c.archived;closeSheet();renderList(true);toast(c.archived?'Archiviert':'Zurück in der Liste')}})}

/* ---------- Chat öffnen ---------- */
function openChat(id){cur=chatOf(id);if(!cur)return;const unread=cur.unread||0;cur.unread=0;gtab=0;reply=null;editing=null;RV.c=null;
  $('gseg').style.display=cur.grp?'':'none';if(cur.grp)seg($('gseg'),0,i=>{gtab=i;renderChat(true)});
  applyPrefs();renderHead();renderChat(true,unread);renderReply();go('pChat');
  setTimeout(()=>{const n=$('cbody').querySelector('.newsep');n?n.scrollIntoView({block:'center'}):scrollEnd(false)},30);home();bkCount()}
function bkCount(){const n=C.filter(c=>c!==cur&&!c.archived&&!c.muted).reduce((s,c)=>s+(c.unread||0),0);$('bkN').textContent=n||'';$('bkN').style.display=n?'':'none'}
function applyPrefs(){$('wall').className='wall w'+prefs.wall;$('cbody').className='cbody fs'+prefs.fs}
/* Wer schreibt gerade: echte Anzeige aus chat-tippt.js, in der Vorschau typingIn */
const tipp=c=>window.tippWer&&tippWer(c).length?tippWer(c):typingIn&&typingIn.c===c.id?[typingIn.u]:[];
function tippText(c){const L=tipp(c);if(!L.length)return '';const a=L.length===1&&window.tippArt&&tippArt(c,L[0])==='a';
  if(!c.grp)return a?'nimmt auf …':'schreibt …';const n=u=>U[u]?U[u].fn:'?';
  return L.length===1?n(L[0])+(a?' nimmt auf …':' schreibt …'):L.length===2?n(L[0])+' und '+n(L[1])+' schreiben …':L.length+' Personen schreiben …'}
function renderHead(){const c=cur,typer=tipp(c)[0];let sub,cls='';
  if(c.grp){const l=learnersIn(c).size;const on=c.mem.filter(u=>U[u]&&U[u].on).length;
    if(typer!==undefined){sub=tippText(c);cls='typ'}else if(l){sub=l+(l===1?' lernt':' lernen')+' gerade gemeinsam';cls='typ'}else sub=`${TYPES[c.type]} · ${c.mem.length} Mitglieder · ${on} online`}
  else{const p=U[c.with];if(typer!==undefined){sub=tippText(c);cls='typ'}else sub=!p?'':p.on?STAT[p.st][0]+(p.msg?' · '+p.msg:''):p.last}
  $('cWho').innerHTML=`${cAv(c,40)}<span class="tx"><b>${esc(cName(c))}</b><span class="${cls}">${esc(sub)}</span></span>`;
  $('gsK').textContent=c.grp?'Karten ('+groupCards(c).length+')':'Karten';
  const pm=c.pin&&msgOf(c,c.pin);
  $('pinWrap').innerHTML=pm&&!pm.del&&gtab===0?`<button class="pinbar glass" id="pinBar">${I.pin}<span class="tx"><b>Angeheftet</b><span>${esc(preview(pm))}</span></span></button>`:'';
  if(pm)$('pinBar')&&($('pinBar').onclick=()=>jump(pm.id))}
const blocked=()=>!cur.grp&&U[cur.with]&&U[cur.with].blocked;
function renderChat(anim,unread=0){const B=$('cbody');B.innerHTML='';
  const isChat=!cur.grp||gtab===0;
  $('comp').style.display=isChat&&!blocked()?'':'none';$('blockbar').style.display=isChat&&blocked()?'':'none';$('replyWrap').style.display=isChat?'':'none';
  if(!isChat)emo(false);
  if(blocked())$('blockTx').textContent='Du hast '+U[cur.with].fn+' blockiert. Ihr könnt euch nicht schreiben.';
  renderHead();
  if(!isChat){[null,renderGCards,renderMedia,renderInfo][gtab](B);return}
  const real=cur.msgs.filter(m=>m.id);const sepAt=unread?real[real.length-unread]?.id:null;
  const ab=abWo(unread);
  cur.msgs.forEach((m,i)=>{if(i<ab)return;if(m.id&&m.id===sepAt)B.insertAdjacentHTML('beforeend',`<div class="newsep">${unread} ungelesene Nachricht${unread>1?'en':''}</div>`);
    B.appendChild(msgEl(m,cur.msgs[i-1],cur.msgs[i+1],anim?Math.max(0,i-cur.msgs.length+9):-1))});
  if(tipp(cur).length)showTyping(true)}
/* Lange Gespräche (14.12.2026): Es stehen nur die neuesten Nachrichten im Bild, beim Hochblättern kommen ältere stückweise dazu.
   500 Nachrichten auf einmal aufzubauen dauerte auf dem Handy spürbar, und jede neue Nachricht ließ alle neu ausrichten. */
const VIEL=70,STUECK=50,RV={c:null,id:0};let aelter=false;
function abWo(unread){const M=cur.msgs;let i=RV.c===cur&&RV.id?M.findIndex(m=>m.id===RV.id):-1;
  if(i<0)i=Math.max(0,M.length-Math.max(VIEL,unread+20));if(i&&M[i-1].d)i--;const f=M.slice(i).find(m=>m.id);RV.c=cur;RV.id=f?f.id:0;return i}
function mehrOben(){if(!cur||aelter||gtab!==0||shown!=='pChat'||RV.c!==cur||!RV.id)return;const B=$('cbody'),M=cur.msgs;let i=M.findIndex(m=>m.id===RV.id);if(i<0)return;
  if(i&&M[i-1].d)i--;
  if(i<=0){if(window.aeltereHolen){aelter=true;const c=cur;aeltereHolen(c).then(da=>{aelter=false;if(da&&cur===c)mehrOben()}).catch(()=>aelter=false)}return}
  let a=Math.max(0,i-STUECK);if(a&&M[a-1].d)a--;const f=document.createDocumentFragment();for(let k=a;k<i;k++)f.appendChild(msgEl(M[k],M[k-1],M[k+1],-1));
  const h=B.scrollHeight,y=B.scrollTop;B.style.overflowAnchor='none';B.insertBefore(f,B.firstChild);B.scrollTop=y+B.scrollHeight-h;B.style.overflowAnchor='';
  const e=M.slice(a).find(m=>m.id);RV.id=e.id}
/* ---------- Unten bleiben (14.12.2026) ----------
   Wer unten steht, BLEIBT unten: egal ob die Tastatur kommt, das Eingabefeld schrumpft, eine Blase ausgetauscht wird oder ein Bild fertig lädt.
   Vorher rollte der Browser selbst („smooth“) und wurde von genau diesen Dingen abgebrochen – die eigene Nachricht blieb halb abgeschnitten.
   Jetzt fährt eine Feder und misst das Ende in jedem Bild neu. Wer selbst scrollt, übernimmt sofort. */
let UNTEN=true,FAHRT=null;
const bEnde=()=>{const B=$('cbody');return Math.max(0,B.scrollHeight-B.clientHeight)};
function scrollEnd(smooth){const B=$('cbody');UNTEN=true;
  if(FAHRT&&FAHRT.c===cur){B.scrollTop=Math.min(FAHRT.y,bEnde());return}          // fährt schon: läuft einfach weiter zum neuen Ende
  FAHRT=null;const e=bEnde(),y=B.scrollTop,H=B.clientHeight;
  if(!smooth||document.hidden||e-y<1||matchMedia('(prefers-reduced-motion:reduce)').matches){B.scrollTop=e;return}
  const F=FAHRT={c:cur,y:Math.max(y,e-H*1.5),v:0,t:0};B.scrollTop=F.y;              // weit oben: das meiste überspringen, nur das letzte Stück fahren
  const bild=t=>{if(FAHRT!==F)return;if(F.c!==cur||!B.clientHeight){FAHRT=null;return}
    const dt=F.t?Math.min(.034,(t-F.t)/1000):.016;F.t=t;const z=bEnde(),w=17;for(let i=0;i<4;i++){const h=dt/4;F.v+=(w*w*(z-F.y)-2*w*F.v)*h;F.y+=F.v*h}
    if(z-F.y<.4&&Math.abs(F.v)<6){B.scrollTop=z;FAHRT=null;return}
    B.scrollTop=F.y;requestAnimationFrame(bild)};
  requestAnimationFrame(bild);setTimeout(()=>{if(FAHRT===F){FAHRT=null;if(F.c===cur&&UNTEN)B.scrollTop=bEnde()}},1500)}   // Sicherheitsnetz, falls keine Bilder kommen
const kleben=()=>{if(UNTEN&&!FAHRT&&gtab===0){const B=$('cbody'),e=bEnde();if(Math.abs(e-B.scrollTop)>.5)B.scrollTop=e}};
/* Tastatur oder Emoji-Feld geht auf/zu: der Verlauf schiebt sich mit, die unterste sichtbare Nachricht bleibt unten stehen */
{const B=$('cbody');let H=0,y=0,W=0,ANK=null,aT=0;
 /* Gedreht, aufgeklappt, geteilter Bildschirm: Zeilen brechen anders um, die Höhen ändern sich. Wer mitten im Verlauf liest, behält
    dieselbe Nachricht an derselben Stelle (14.12.2026, vorher rutschte der Verlauf bis zu 900 px weg). */
 const anker=()=>{ANK=null;if(UNTEN||gtab!==0||!B.clientHeight||B.clientWidth!==W)return;const q=B.getBoundingClientRect().bottom;for(const e of B.querySelectorAll('.m[data-id]')){const r=e.getBoundingClientRect();if(r.bottom>q+1)break;ANK={c:cur,id:e.dataset.id,ab:q-r.bottom}}};
 const halt=()=>{const e=ANK&&ANK.c===cur&&[...B.querySelectorAll('.m[data-id]')].find(x=>x.dataset.id===ANK.id);if(!e)return false;B.scrollTop+=e.getBoundingClientRect().bottom-(B.getBoundingClientRect().bottom-ANK.ab);return true};
 B.addEventListener('scroll',()=>{clearTimeout(aT);aT=setTimeout(anker,80)},{passive:true});
 addEventListener('resize',()=>{const w=innerWidth;if(w===B._w)return;B._w=w;if($('ctx').classList.contains('on'))closeCtx(true);if(window.pmClose)pmClose()});   // Menüs hängen an einer Stelle, die es nach dem Drehen nicht mehr gibt
 const selbst=()=>{FAHRT=null;UNTEN=bEnde()-B.scrollTop<60};
 B.addEventListener('scroll',()=>{if(B.clientHeight!==H||B.clientWidth!==W)return;y=B.scrollTop;if(!FAHRT)UNTEN=bEnde()-y<60},{passive:true});
 B.addEventListener('touchmove',selbst,{passive:true});B.addEventListener('wheel',selbst,{passive:true});
 B.addEventListener('load',kleben,true);B.addEventListener('loadedmetadata',kleben,true);
 new ResizeObserver(()=>{const h=B.clientHeight,w=B.clientWidth;if(!h)return;if(W&&w!==W&&!UNTEN&&gtab===0){W=w;if(halt()){H=h;y=B.scrollTop;return}}W=w;if(H&&h!==H){if(UNTEN&&gtab===0){if(FAHRT)FAHRT.y+=H-h;else B.scrollTop=bEnde()}else if(gtab===0)B.scrollTop=y+H-h}else kleben();H=h;y=B.scrollTop}).observe(B);
 /* Stelle von außen gesetzt (Rückkehr aus Regal, Medien, Gruppeninfo): Maße gleich mitnehmen, sonst schiebt der Ausgleich mit alten Werten */
 window.stelleGesetzt=unten=>{FAHRT=null;UNTEN=!!unten;H=B.clientHeight;W=B.clientWidth;y=B.scrollTop}}
let downN=0;
$('cbody').addEventListener('scroll',()=>{const B=$('cbody');const far=B.scrollHeight-B.scrollTop-B.clientHeight>180;$('down').classList.toggle('on',far&&gtab===0);if(!far){downN=0;$('downN').textContent=''}if(B.scrollTop<1200&&gtab===0)mehrOben()});
$('down').onclick=()=>{scrollEnd(true);downN=0;$('downN').textContent=''};
function jump(id){let el=$('cbody').querySelector(`[data-id="${id}"]`);
  // ältere Nachricht, die noch nicht im Bild steht: den Verlauf bis kurz davor aufbauen
  if(!el&&cur&&gtab===0){const i=cur.msgs.findIndex(m=>m.id===id);if(i>=0){const f=cur.msgs.slice(Math.max(0,i-15)).find(m=>m.id);RV.c=cur;RV.id=f.id;renderChat(false);el=$('cbody').querySelector(`[data-id="${id}"]`)}}
  if(!el){toast('Nachricht nicht mehr da');return}
  FAHRT=null;UNTEN=false;el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}

/* ---------- Eine Nachricht bauen ---------- */
function same(a,b){return a&&b&&a.f===b.f&&a.id&&b.id&&a.t!=='sys'&&b.t!=='sys'}
function msgEl(m,prev,next,delay){
  const w=document.createElement('div');
  if(m.d){w.className='day';w.textContent=m.d;return w}
  if(m.t==='sys'){w.className='sys';w.textContent=m.text;w.dataset.id=m.id;return w}
  const mine=m.f===0,first=!same(prev,m),lastOf=!same(m,next);
  w.className='m'+(mine?' mine':'')+(first?' gap':'');w.dataset.id=m.id;
  if(delay>=0)w.style.animationDelay=delay*35+'ms';else w.style.animation='none';
  const showAv=cur.grp&&!mine;
  w.innerHTML=`<span class="swipe">${I.reply}</span>`+(cur.grp?`<span class="sp-av">${showAv&&lastOf?av(m.f,28,false):''}</span>`:'')+`<div class="col">${showAv&&first?`<span class="from" style="color:${NCOL[(U[m.f]?.c||6)%NCOL.length]}">${esc(U[m.f]?.fn||'?')}${(typeof tchIn==='function'?tchIn(cur,m.f):U[m.f]?.teacher)?'<small>Ausbilderin</small>':''}</span>`:''}${body(m,mine,lastOf)}${reacts(m)}</div>`;
  wire(w,m);gest(w,m);return w}
function meta(m,mine){const st=!mine?'':m.r===-1?I.clock:m.r===undefined||m.r===0?I.tick1:I.tick2(m.r===2);
  return `<span class="meta">${m.edited&&!m.del?'bearbeitet · ':''}${m.time||''}${st}</span>`}
function quote(m){if(!m.reply)return '';const q=msgOf(cur,m.reply);if(!q)return '';
  return `<button class="quote" data-j="${q.id}" style="--qc:${NCOL[(U[q.f]?.c||0)%NCOL.length]}"><b>${q.f===0?'Du':esc(U[q.f]?.fn)}</b><span>${esc(preview(q))}</span></button>`}
function body(m,mine,tail){const T=tail?' tail':'';const fw=m.fwd?`<span class="fwd">${I.fwd}Weitergeleitet</span>`:'';
  if(m.del)return `<div class="bub del${T}">🚫 ${mine?'Du hast diese Nachricht gelöscht':'Diese Nachricht wurde gelöscht'}${meta(m,false)}</div>`;
  switch(m.t){
  case 'text':{const big=!m.reply&&!m.fwd&&BIG.test(m.text.trim());return `<div class="bub${T}${big?' big':''}">${fw}${quote(m)}${esc(m.text)}${meta(m,mine)}</div>`}
  case 'photo':return `<div class="bub photo${T}">${fw}${quote(m)}<div class="ph"${m.w&&m.h?` style="height:${Math.round(224*Math.max(.56,Math.min(1.34,m.h/m.w)))}px"`:''}>${m.src?`<img alt="" decoding="async" src="${m.src}" style="width:100%;height:100%;object-fit:cover">`:m.path?'':PHOTO}${mine&&m.r===-1&&!(m.failed&&!m.offline)?'<i class="dreh"></i>':''}</div>${m.text?`<div class="cap">${esc(m.text)}${meta(m,mine)}</div>`:`<div class="cap solo">${meta(m,mine)}</div>`}</div>`;
  case 'file':return `<div class="bub${T}">${fw}${quote(m)}<div class="file"><span class="fi">PDF</span><span><b>${esc(m.text)}</b><small>${m.size||''}</small></span></div>${meta(m,mine)}</div>`;
  case 'voice':return `<div class="bub voice${T}"><button class="play" aria-label="Abspielen">${I.play}</button><span class="wv">${m.wave.map(h=>`<i style="height:${Math.round(h*100)}%"></i>`).join('')}</span><button class="spd">1×</button><span class="vm"><span class="vt">${fmtDur(m.dur)}</span>${meta(m,mine)}</span></div>`;
  
  case 'card':return cardHTML(CARDS[m.card],mine)+metaOut(m,mine);
  case 'deck':return deckHTML(m,mine)+metaOut(m,mine);
  case 'poll':return pollHTML(m)+metaOut(m,mine);
  case 'quiz':return quizHTML(m)+metaOut(m,mine);
  case 'event':return eventHTML(m)+metaOut(m,mine);
  case 'focus':return focusHTML(m)+metaOut(m,mine);}
  return ''}
const metaOut=(m,mine)=>meta(m,mine).replace('class="meta"','class="meta out"');
const PHOTO='<svg viewBox="0 0 120 80"><rect x="4" y="6" width="112" height="68" rx="6" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.5)"/><path d="M14 58h30M14 48h52M14 38h40M14 28h60M14 18h34" stroke="rgba(255,255,255,.75)" stroke-width="3" stroke-linecap="round"/><circle cx="92" cy="40" r="14" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="3"/><path d="M84 40h16M92 32v16" stroke="rgba(255,255,255,.7)" stroke-width="3"/></svg>';
function reacts(m){if(!m.react)return '';const ks=Object.keys(m.react).filter(k=>m.react[k].length);if(!ks.length)return '';
  return `<div class="reacts">${ks.map(k=>`<button data-r="${esc(k)}" class="${m.react[k].includes(0)?'mine':''}">${esc(k)}${m.react[k].length>1?`<small>${m.react[k].length}</small>`:''}</button>`).join('')}</div>`}
/* Antwort im Aussehen der Karte (Aufzählung, Linien, Tabelle, Mindmap) – liest das gleiche Textformat wie looks.js / CardLook.kt.
   Vorher stand im Chat der Rohtext mit „|“ und „- “ (Fehler 10.12.2026). */
function ansHTML(c){const t=String(c.a||''),L=t.split('\n').filter(l=>l.trim());let mo={};try{mo=JSON.parse(c.lm||'{}')||{}}catch(e){}
  const BUL=/^\s*[-•◦]\s*/;
  switch(c.look){
    case 'list':return `<div class="ka-list">${L.map(l=>`<div class="${/^\s{2,}|^\s*◦/.test(l)?'sub':''}"><i></i><span>${red(l.replace(BUL,'').trim())}</span></div>`).join('')}</div>`;
    case 'lines':return `<div class="ka-lines">${L.map(l=>`<div>${red(l)}</div>`).join('')}</div>`;
    case 'table':{const rows=L.map(l=>l.includes('|')?l.split('|').map(x=>x.trim()):[l.trim()]);const n=Math.min(5,Math.max(2,...rows.map(r=>r.length)));
      // Breiten kommen aus fremden Nachrichten → nur echte Zahlen 1–100 (sonst ließe sich HTML einschleusen)
      const wOf=j=>{const v=Number(Array.isArray(mo.w)&&mo.w.length===n?mo.w[j]:NaN);return v>=1&&v<=100?v:100/n};
      return `<div class="ka-table">${rows.map((r,i)=>`<div class="kr${mo.head&&i===0?' kh':''}" lang="de">${Array.from({length:n},(_,j)=>`<div style="flex:${wOf(j)} 1 0">${red(r[j]||'')}</div>`).join('')}</div>`).join('')}</div>`}
    case 'mind':{if(!L.length)return '';const noRoot=L[0].startsWith('- ');const kids=[];
      for(const l of noRoot?L:L.slice(1)){if(/^\s{2,}-/.test(l)&&kids.length)kids[kids.length-1].d.push(l.replace(BUL,''));else kids.push({t:l.replace(BUL,''),d:[]})}
      return `<div class="ka-mind">${noRoot?'':`<div class="root">${red(L[0].trim())}</div>`}${kids.map(k=>`<div class="kid"><b>${red(k.t)}</b>${k.d.map(d=>`<span>– ${red(d)}</span>`).join('')}</div>`).join('')}</div>`}
  }
  return red(t)}
function cardHTML(c,mine,extra=''){const s=saved.has(c.id);
  return `<div class="kc"><span class="stripe"></span><div class="top">${I.card}<span>${esc(c.deck)}</span><span class="kind">${kindName(c.kind)}</span></div>
  <div class="q">${red(c.q)}</div><div class="a"><div><div class="line"></div>${ansHTML(c)}</div></div>
  <div class="bar"><button class="fl">Antwort zeigen</button>${mine?'':`<button class="sv ${s?'done':''}">${s?'✓ Gespeichert':'Speichern'}</button>`}</div>${extra}</div>`}
function deckHTML(m,mine){const ids=m.deck.ids;const left=ids.filter(i=>!saved.has(i)).length;const qs=ids.slice(0,2).map(i=>`<li>${esc(plain(CARDS[i].q))}</li>`).join('');
  return `<div class="deckm"><div class="stack"><i></i><i></i><div class="kc mini"><span class="stripe"></span><div class="top">${I.deck}<span>${esc(m.deck.name)}</span><span class="kind">${ids.length} Karten</span></div><ul>${qs}</ul>${ids.length>2?`<div class="more">+ ${ids.length-2} weitere</div>`:''}</div></div>
   <div class="bar"><button class="dv">Ansehen</button>${mine?'':`<button class="ds ${left?'':'done'}">${left?'Alle speichern ('+left+')':'✓ Alle gespeichert'}</button>`}</div></div>`}
function pollHTML(m){const p=m.poll;const tot=p.opts.reduce((s,o)=>s+o.v.length,0);const voters=new Set(p.opts.flatMap(o=>o.v)).size;
  return `<div class="poll ${p.multi?'multi':''}"><div class="pt">${I.poll}Umfrage</div><div class="pq">${esc(p.q)}</div><div class="ph2">${p.multi?'Mehrere Antworten möglich':'Eine Antwort wählen'}</div>
  ${p.opts.map((o,i)=>`<button class="opt ${o.v.includes(0)?'on':''}" data-o="${i}"><span class="ol"><i>${I.chk}</i><span>${esc(o.t)}</span><span class="av-st">${o.v.slice(0,3).map(u=>av(u,18,false)).join('')}</span><b>${o.v.length}</b></span><span class="tr"><i style="width:${tot?o.v.length/tot*100:0}%"></i></span></button>`).join('')}
  <div class="pf"><span>${voters} ${voters===1?'Stimme':'Stimmen'}</span><button class="pvw" style="color:var(--accent);font-weight:650;font-size:12px">Ergebnis ansehen</button></div></div>`}
function quizHTML(m){const q=m.quiz;const rs=Object.entries(q.res).sort((a,b)=>b[1]-a[1]);const n=q.cards.length;const done=q.res[0]!==undefined;
  return `<div class="quiz"><div class="pt">${I.quiz}Gruppen-Quiz</div><div class="pq">${esc(q.title)}</div><div class="qs">${n===1?'1 Karte':n+' Karten'} · ${rs.length?rs.length+(rs.length===1?' hat':' haben')+' mitgemacht':'noch offen'}</div>
  ${rs.slice(0,5).map(([u,s],i)=>`<div class="lbrow"><span class="pl ${i===0?'g1':''}">${i===0?'🏆':i+1}</span>${av(+u,24,false)}<b>${+u===0?'Du':esc(U[u]?.fn)}</b><span>${s}/${n}</span></div>`).join('')}
  <button class="btn ${done?'ghost':'pri'} sm go">${done?'Nochmal spielen':'Mitmachen'}</button></div>`}
function eventHTML(m){const e=m.ev;const d=new Date(e.date+'T12:00');const dt=daysTo(e.date);const s=savedEv.has(m.id);const r=e.rsvp;const mineR=['yes','maybe','no'].find(k=>r[k].includes(0));
  const when=dt<0?'vorbei':dt===0?'heute':dt===1?'morgen':'in '+dt+' Tagen';
  return `<div class="evm"><div class="evh"><div class="evd"><small>${d.toLocaleDateString('de-DE',{month:'short'}).replace('.','')}</small><b>${d.getDate()}</b></div><div class="evt"><div class="pt">${I.cal}Termin · ${when}</div><b>${esc(e.title)}</b><span>${esc(fmtDate(e.date))}${e.time?' · '+esc(e.time)+' Uhr':''}${e.loc?' · '+esc(e.loc):''}</span></div></div>
  <div class="rsvp">${[['yes','Dabei'],['maybe','Vielleicht'],['no','Nicht dabei']].map(([k,l])=>`<button data-v="${k}" class="${mineR===k?'on':''}">${l}<small>${r[k].length}</small></button>`).join('')}</div>
  <button class="evs ${s?'done':''}">${s?'✓ In deinem Kalender':'In meinen Kalender'}</button></div>`}
function focusHTML(m){const f=m.focus;const end=f.start+f.min*60000;const left=Math.max(0,end-Date.now());const p=1-left/(f.min*60000);const C2=2*Math.PI*21;const joined=f.who.includes(0);
  return `<div class="fm" data-focus="${m.id}"><div class="fr"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" class="bg"/><circle cx="25" cy="25" r="21" class="fg" style="stroke-dasharray:${C2};stroke-dashoffset:${C2*(1-p)}"/></svg><b>${left?fmtDur(Math.ceil(left/1000)).replace(/:\d+$/,'')+'′':'✓'}</b></div>
  <div class="ft"><div class="pt">${I.focus}Gemeinsam lernen</div><b>${esc(f.topic)}</b><span>${left?f.min+' Min · noch '+fmtDur(Math.ceil(left/1000)):'Fertig – '+f.min+' Min gelernt'}</span>
  <div class="fw">${f.who.map(u=>av(u,22,false)).join('')}<em>${f.who.length} dabei</em></div>
  ${(f.cards||[]).length?`<div class="fpl">${f.cards.length} Karten${Object.keys(f.prog||{}).map(u=>` · ${esc(+u===0?'Du':name(+u))} ${Math.min(f.prog[u].n,f.cards.length)}/${f.cards.length}`).join('')}</div>`:''}</div>
  <div class="fbs">${left?`<button class="fj ${joined?'on':''}">${joined?'Verlassen':'Mitmachen'}</button>`:''}${(f.cards||[]).length?`<button class="fk">Karten lernen</button>`:''}</div></div>`}

/* ---------- Knöpfe in Nachrichten ---------- */
function wire(w,m){
  w.querySelectorAll('.quote').forEach(q=>q.onclick=e=>{e.stopPropagation();jump(+q.dataset.j)});
  w.querySelectorAll('.reacts button').forEach(b=>b.onclick=()=>reactWho(m,b.dataset.r));
  if(m.del)return;
  if(m.t==='card')wireCard(w.querySelector('.kc'),CARDS[m.card]);
  if(m.t==='deck'){w.querySelector('.dv').onclick=()=>deckSheet(m);const ds=w.querySelector('.ds');if(ds)ds.onclick=()=>{if(askSave(m.deck.ids,m.deck.name,m))return;const n=saveMany(m.deck.ids);if(n)toast(n+' Karten gespeichert – Stapel „'+m.deck.name+'“');refresh(m)}}
  if(m.t==='voice')wireVoice(w,m);
  if(m.t==='poll'){w.querySelectorAll('.opt').forEach(o=>o.onclick=()=>vote(m,+o.dataset.o));w.querySelector('.pvw').onclick=()=>pollSheet(m)}
  if(m.t==='quiz')w.querySelector('.go').onclick=()=>playQuiz(m);
  if(m.t==='event'){w.querySelector('.evs').onclick=()=>{if(savedEv.has(m.id))return;savedEv.add(m.id);toast('„'+m.ev.title+'“ steht jetzt in deinem Kalender');refresh(m)};
    w.querySelectorAll('.rsvp button').forEach(b=>b.onclick=()=>{const r=m.ev.rsvp;const k=b.dataset.v;const had=r[k].includes(0);['yes','maybe','no'].forEach(x=>r[x]=r[x].filter(u=>u!==0));if(!had)r[k].push(0);refresh(m)})}
  if(m.t==='focus'){const b=w.querySelector('.fj');if(b)b.onclick=()=>{const f=m.focus;if(f.who.includes(0)){f.who=f.who.filter(u=>u!==0);me.focusing=false;toast('Du hast die Lernzeit verlassen')}else{f.who.push(0);me.focusing=true;toast('Du lernst mit – viel Erfolg!')}refresh(m);renderHead()}
    // Karten lernen: wer noch nicht dabei ist, macht damit automatisch mit (über „Mitmachen“, damit es auch am Server ankommt)
    const kb=w.querySelector('.fk');if(kb)kb.onclick=e=>{e.stopPropagation();if(!m.focus.who.includes(0)&&b)b.click();studyFocus(m)}}}
function wireCard(el,c){el.querySelector('.fl').onclick=e=>{e.stopPropagation();el.classList.toggle('open');el.querySelector('.fl').textContent=el.classList.contains('open')?'Antwort verbergen':'Antwort zeigen';
    const B=el.closest('.cbody');if(el.classList.contains('open')&&B)setTimeout(()=>{const r=el.getBoundingClientRect(),b=B.getBoundingClientRect();if(r.bottom>b.bottom)B.scrollBy({top:r.bottom-b.bottom+14,behavior:'smooth'})},220)};
  const sv=el.querySelector('.sv');if(sv)sv.onclick=e=>{e.stopPropagation();if(saved.has(c.id))return;
    if(askSave([c.id],c.deck,null,ok=>{sv.classList.toggle('done',ok);sv.textContent=ok?'✓ Gespeichert':'Speichern'}))return;saved.add(c.id);sv.classList.add('done');sv.textContent='✓ Gespeichert';toast('In deinen Karten gespeichert – Stapel „'+c.deck+'“')}}
function saveMany(ids){let n=0;ids.forEach(i=>{if(!saved.has(i)){saved.add(i);n++}});return n}
/* Karten speichern: in der App öffnet sich erst das Blatt „In deine Karten“ (chat-live.js); hier ohne App gleich speichern → false */
function askSave(ids,name,m,paint){return false}
/* Austausch einer Blase (gesendet → zugestellt → gelesen): läuft ihr Hereinfliegen noch, macht die neue genau dort weiter statt ins Ziel zu springen */
function refresh(m){const el=$('cbody').querySelector(`.m[data-id="${m.id}"]`);if(!el||!cur)return;const i=cur.msgs.indexOf(m);
  const an=el.getAnimations().find(a=>a.animationName==='min'&&a.playState==='running'),n=msgEl(m,cur.msgs[i-1],cur.msgs[i+1],an?0:-1);el.replaceWith(n);
  if(an&&an.currentTime!==null){const z=n.getAnimations().find(a=>a.animationName==='min');if(z)z.currentTime=an.currentTime}kleben()}

/* ---------- Gesten: lang drücken, wischen, doppelt tippen ---------- */
function gest(w,m){const col=w.querySelector('.col'),sw=w.querySelector('.swipe');let sx=null,sy,t,moved=false,lp=false,dx=0,lastTap=0;
  w.addEventListener('pointerdown',e=>{if(e.button>0)return;sx=e.clientX;sy=e.clientY;moved=false;lp=false;dx=0;t=setTimeout(()=>{lp=true;openCtx(m,w)},430)});
  w.addEventListener('pointermove',e=>{if(sx===null)return;const x=e.clientX-sx,y=e.clientY-sy;
    if(!moved&&(Math.abs(x)>8||Math.abs(y)>8)){moved=true;clearTimeout(t)}
    if(moved&&x>0&&Math.abs(y)<x*.8&&!m.del&&!blocked()&&gtab===0){dx=Math.min(x*.55,72);col.style.transition='none';col.style.transform=`translateX(${dx}px)`;const k=Math.min(dx/48,1);sw.style.opacity=k;sw.style.transform=`scale(${.4+k*.6})`;
      if(dx>48&&!w._buzz){w._buzz=1;sw.animate([{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:250})}}});
  const end=e=>{clearTimeout(t);if(sx===null)return;sx=null;
    if(dx>0){col.style.transition='';col.style.transform='';sw.style.opacity=0;sw.style.transform='';if(dx>48)setReply(m);dx=0;w._buzz=0;return}
    if(!moved&&!lp&&e.type==='pointerup'&&!e.target.closest('button,.wv,input')){const n=Date.now();if(n-lastTap<320){heart(m,w);lastTap=0}else lastTap=n}};
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>w.addEventListener(ev,end));
  w.addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(t);if(!lp){lp=true;openCtx(m,w)}})}
function heart(m,w){if(m.del)return;setReact(m,'❤️',true);const h=document.createElement('div');h.className='heart';h.textContent='❤️';const c=$('cbody').querySelector(`.m[data-id="${m.id}"] .col`);if(c){c.style.position='relative';c.appendChild(h);setTimeout(()=>h.remove(),950)}}
function setReact(m,e,only){m.react=m.react||{};const had=(m.react[e]||[]).includes(0);Object.keys(m.react).forEach(k=>m.react[k]=m.react[k].filter(u=>u!==0));
  if(!had||only){(m.react[e]=m.react[e]||[]).push(0)}refresh(m)}
function reactWho(m,e){const L=Object.entries(m.react).flatMap(([k,us])=>us.map(u=>[k,u]));
  openSheet(`<div class="stitle">Reaktionen</div><div class="group glass" style="margin-top:10px">${L.map(([k,u])=>`<button class="row" data-u="${u}" data-k="${esc(k)}">${av(u,36)}<span class="tx"><b>${u===0?'Du':esc(name(u))}</b>${u===0?'<span>Tippen zum Entfernen</span>':''}</span><span style="font-size:24px">${esc(k)}</span></button>`).join('')}</div>`,()=>{
    document.querySelectorAll('#sb [data-u="0"]').forEach(b=>b.onclick=()=>{closeSheet();setReact(m,b.dataset.k)})})}

/* Lang-drücken-Menü */
function openCtx(m,w){if(m.del&&m.f!==0)return;emo(false);const ctx=$('ctx'),P=$('ph').getBoundingClientRect(),col=w.querySelector('.col'),R=col.getBoundingClientRect();
  if(navigator.vibrate)navigator.vibrate(12);
  const mine=m.f===0,items=[];
  if(!blocked()&&!m.del)items.push(['Antworten',I.reply,()=>setReply(m)]);
  if(m.t==='text'&&!m.del)items.push(['Kopieren',I.copy,()=>{navigator.clipboard?.writeText(m.text).catch(()=>{});toast('Kopiert')}]);
  if(m.t==='card'&&!mine&&!saved.has(m.card))items.push(['In meine Karten',I.save,()=>{if(askSave([m.card],CARDS[m.card].deck,m))return;saved.add(m.card);refresh(m);toast('In deinen Karten gespeichert')}]);
  if(m.t==='text'&&!m.del)items.push(['Als Karteikarte',I.newcard,()=>makeCard(m)]);
  if(!m.del)items.push([cur.pin===m.id?'Lösen':'Anheften',I.pin,()=>{cur.pin=cur.pin===m.id?null:m.id;renderHead();toast(cur.pin?'Oben angeheftet':'Gelöst')}]);
  if(!m.del)items.push(['Weiterleiten',I.fwd,()=>fwdSheet(m)]);
  if(mine&&m.t==='text'&&!m.del)items.push(['Bearbeiten',I.edit,()=>startEdit(m)]);
  if(mine&&!m.del)items.push(['Info',I.info,()=>infoSheet(m)]);
  if(!mine&&!m.del)items.push(['Melden',I.flag,()=>reportSheet(m.f,null,m),'red']);
  if(adminMode&&!mine&&!m.del&&cur.grp)items.push(['Für alle löschen (Admin)',I.trash,()=>{m.del=true;delete m.react;refresh(m);log('Nachricht in „'+cur.name+'“ gelöscht');toast('Für alle gelöscht')},'red']);
  items.push(['Löschen',I.trash,()=>delSheet(m),'red']);
  if(window.ctxItems)window.ctxItems(items,m);items.sort((x,y)=>(x[3]==='red')-(y[3]==='red'));   // Gefährliches immer unten, abgesetzt   // App: Einträge an den Server anbinden oder ausblenden
  ctx.querySelectorAll('.lift,.rbar,.menu').forEach(x=>x.remove());
  // Die Kopie bleibt in einer .m-Hülle: sonst verliert sie Farbe, Schriftgröße und Ecken der eigenen Nachricht
  const lift=document.createElement('div');lift.className='lift';lift.style.cssText=`left:${R.left-P.left}px;top:${R.top-P.top}px;width:${Math.ceil(R.width)}px`;lift.style.setProperty('--fs',getComputedStyle(col).getPropertyValue('--fs'));
  {const h=document.createElement('div');h.className='m'+(mine?' mine':'');h.style.cssText='max-width:none;animation:none;margin:0';const k=col.cloneNode(true);k.style.width='100%';h.appendChild(k);lift.appendChild(h)}
  const H=P.height,W=P.width,rand=k=>parseFloat(getComputedStyle($('ph')).getPropertyValue(k))||0,oben=rand('--top')+8,unten=rand('--bot')+8,mz=H<720?44:48,nr=items.findIndex(x=>x[3]==='red'),mh=items.length*mz+16+(nr>0?13:0),top0=R.top-P.top;
  // Quer gehalten oder sehr niedrig: Menü NEBEN die Nachricht statt darunter (sonst liegt es darüber); notfalls rollt es
  const quer=W>H&&H<mh+Math.min(R.height,120)+64+oben+unten,o1=Math.max(112,oben+60);
  let tgt=Math.min(Math.max(top0,o1),H-mh-unten-26-R.height);if(R.height>H-mh-180)tgt=Math.max(o1,H-mh-unten-26-Math.min(R.height,H-mh-180));if(tgt<oben+60)tgt=oben+60;
  if(quer)tgt=Math.max(oben+60,Math.min(top0,H-unten-R.height));const shift=tgt-top0;
  const rb=document.createElement('div');rb.className='rbar';const rw=Math.min(W-16,QUICK.length*42+12+40);rb.style.setProperty('--rb',Math.min(40,(rw-12-QUICK.length*2)/(QUICK.length+1))+'px');
  const mineR=m.react&&Object.keys(m.react).find(k=>m.react[k].includes(0));
  rb.innerHTML=QUICK.map(e=>`<button class="${mineR===e?'mine':''}">${e}</button>`).join('')+'<button class="more">＋</button>';
  let rl=mine?R.right-P.left-rw:R.left-P.left;rl=Math.max(8,Math.min(rl,W-rw-8));rb.style.cssText+=`;left:${rl}px;top:${tgt-56}px;--ox:${mine?'90%':'10%'}`;
  const mn=document.createElement('div');mn.className='menu';let ml=mine?R.right-P.left-248:R.left-P.left;if(quer)ml=mine?R.left-P.left-260:R.right-P.left+12;ml=Math.max(8,Math.min(ml,W-256));// mindestens 60 px der Nachricht bleiben sichtbar; auf sehr niedrigen Handys rollt dafür das Menü (320×568: Menü lag auf der Nachricht, 14.12.2026)
  const mt=quer?Math.max(oben,Math.min(tgt-56,H-unten-mh)):tgt+Math.min(R.height,Math.max(60,H-mh-180))+8;
  mn.style.cssText=`left:${ml}px;top:${mt}px;max-height:${H-unten-mt}px;--mz:${mz}px;--ox:${mine?'90%':'10%'}`;
  mn.innerHTML=items.map((it,i)=>`${i===nr&&i?'<div class="trenn"></div>':''}<button data-i="${i}" class="${it[3]||''}">${it[1]}${it[0]}</button>`).join('');
  if(m.del){rb.style.display='none'}
  // Lange Nachricht auf kleinem Bildschirm: oben zeigen und weich ausblenden, statt unter das Menü zu rutschen (gehoben wird sie 3 % größer)
  if(!quer){const frei=(mt-tgt-4)/1.03;if(R.height>frei+1)lift.style.cssText+=`;max-height:${Math.max(40,frei)}px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 calc(100% - 28px),transparent);mask-image:linear-gradient(#000 calc(100% - 28px),transparent)`}
  ctx.append(lift,rb,mn);w.style.visibility='hidden';ctx._w=w;
  requestAnimationFrame(()=>{ctx.classList.add('on');lift.style.transform=`translateY(${shift}px) scale(1.03)`});
  rb.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(b.classList.contains('more')){closeCtx();setTimeout(()=>emo(true,e2=>{setReact(m,e2,true)}),250);return}closeCtx();setTimeout(()=>setReact(m,QUICK[i]),200)});
  mn.querySelectorAll('button').forEach(b=>b.onclick=()=>{const it=items[+b.dataset.i];closeCtx();setTimeout(it[2],180)})}
function closeCtx(fast){const ctx=$('ctx');if(!ctx.classList.contains('on')&&!fast)return;ctx.classList.remove('on');const l=ctx.querySelector('.lift');if(l)l.style.transform='';
  setTimeout(()=>{ctx.querySelectorAll('.lift,.rbar,.menu').forEach(x=>x.remove());if(ctx._w){ctx._w.style.visibility='';ctx._w=null}},fast?0:300)}
$('ctxDim').onclick=()=>closeCtx();

/* ---------- Schreiben, antworten, bearbeiten ---------- */
function setReply(m){editing=null;reply=m;renderReply();$('msg').focus({preventScroll:true})}
function startEdit(m){reply=null;editing=m;$('msg').value=m.text;renderReply();syncComp();$('msg').focus({preventScroll:true})}
function renderReply(){const W=$('replyWrap');
  if(editing)W.innerHTML=`<div class="replybar glass"><span class="tx"><b>Nachricht bearbeiten</b><span>${esc(editing.text)}</span></span><button id="rX">${I.x}</button></div>`;
  else if(reply)W.innerHTML=`<div class="replybar glass" style="--qc:${NCOL[(U[reply.f]?.c||0)%NCOL.length]}"><span class="tx"><b>${reply.f===0?'Dir antworten':'Antwort an '+esc(U[reply.f]?.fn)}</b><span>${esc(preview(reply))}</span></span><button id="rX">${I.x}</button></div>`;
  else W.innerHTML='';
  const x=$('rX');if(x)x.onclick=()=>{if(editing)clearMsg();reply=null;editing=null;renderReply();syncComp()}}
/* Eingabe leeren (Fehler 10.12.2026, iPhone: ein Wort blieb hängen und ließ sich nicht mehr löschen).
   Die Tastatur hält das letzte Wort noch als Vorschlag; leert man das Feld einfach, schreibt sie es wieder hinein.
   Darum erst den Vorschlag abschließen (Fokus kurz weg), dann leeren und das Feld wieder fokussieren – Tastatur bleibt offen. */
function clearMsg(){const m=$('msg'),had=document.activeElement===m;if(had)m.blur();m.value='';if(had)m.focus({preventScroll:true})}
function syncComp(){$('comp').classList.toggle('typing-on',!!$('msg').value.trim())}
$('msg').oninput=()=>{syncComp();if($('msg').value.length===1&&cur&&!cur.grp&&cur.with===1)maybeLenaTypes()};
$('msg').onkeydown=e=>{if(e.key==='Enter'&&prefs.enter){e.preventDefault();sendText()}};
$('msg').onfocus=()=>emo(false);
function sendText(){const t=$('msg').value.trim();if(!t)return;clearMsg();syncComp();
  if(editing){editing.text=t;editing.edited=true;refresh(editing);editing=null;renderReply();toast('Bearbeitet');return}
  const r=reply?reply.id:undefined;reply=null;renderReply();sendMine({t:'text',text:t,reply:r})}
function push(m,c=cur){m.id=m.id||mid++;c.msgs.push(m);if(c!==cur||shown!=='pChat'||(cur.grp&&gtab!==0)){if(c===cur)renderHead();return}
  const B=$('cbody');const near=UNTEN||bEnde()-B.scrollTop<200||m.f===0;
  const prev=c.msgs[c.msgs.length-2];if(prev&&prev.id){const pe=B.querySelector(`.m[data-id="${prev.id}"]`);if(pe)refresh(prev)}
  const ty=B.querySelector('.typing');B.insertBefore(msgEl(m,prev,null,0),ty);
  if(near)scrollEnd(true);else{downN++;$('downN').textContent=downN;$('down').classList.add('on')}renderHead()}
function sendMine(m){m.f=0;m.time=now();m.r=-1;push(m);
  setTimeout(()=>{m.r=0;refresh(m)},380);setTimeout(()=>{m.r=1;refresh(m)},900);
  setTimeout(()=>{if(!cur.grp&&U[cur.with]&&!U[cur.with].on)return;m.r=2;refresh(m)},2100);react2(m)}
$('act').onclick=()=>{if($('comp').classList.contains('typing-on'))sendText()};
$('cam').onclick=()=>pickPhoto(true);
$('clip').onclick=attachSheet;
$('cBack').onclick=()=>{stopVoice();renderList(false);go('pList')};
// Dasselbe kleine Menü wie beim Gedrückthalten, direkt am Knopf; das Blatt bleibt die Quelle der Einträge
$('cMenu').onclick=()=>{const b=$('cMenu'),r=b.getBoundingClientRect();emo(false);
  if(!window.pmFromSheet||!pmFromSheet(()=>{chatMenu();const n=$('pMsg');if(n)n.remove()},{x:r.right,y:r.bottom+6,right:true}))chatMenu()};   // nicht chatMenu direkt: sonst kommen spätere Ergänzungen (chat-live, chat-gruppe) nie an
$('cWho').onclick=()=>{if(cur.grp){seg($('gseg'),3,i=>{gtab=i;renderChat(true)});gtab=3;renderChat(true)}else profileSheet(cur.with)};
$('cSearch').onclick=chatSearch;
$('unblock').onclick=()=>{U[cur.with].blocked=false;renderChat(false);toast(U[cur.with].fn+' ist nicht mehr blockiert')};

/* ---------- Emojis ---------- */
let emoPick=null,emoCat=0;
function emo(on,pick){const E=$('emo');if(on===undefined)on=!E.classList.contains('on');emoPick=pick||null;
  E.classList.toggle('on',on);$('emoBtn').classList.toggle('on',on);if(on){$('msg').blur();drawEmo();setTimeout(()=>scrollEnd(true),300)}else{$('emoQ').value=''}}
$('emoBtn').onclick=()=>emo();
function drawEmo(){EMO[0].e=recent.slice(0,24);const Cc=$('emoC');Cc.querySelectorAll('button').forEach(b=>b.remove());
  EMO.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c.i;b.title=c.t;b.onclick=()=>{const t=$('emoG').querySelector(`[data-c="${i}"]`);t&&$('emoG').scrollTo({top:t.offsetTop-4,behavior:'smooth'});setCat(i)};Cc.appendChild(b)});
  const q=$('emoQ').value.trim().toLowerCase();const G=$('emoG');
  if(q){const hits=[...new Set(Object.entries(EMOK).filter(([k])=>k.includes(q)||q.includes(k)).flatMap(([,v])=>v.split(' ')))];
    G.innerHTML=`<div class="et">${hits.length?'Treffer':'Nichts gefunden – versuch z. B. „lachen“, „Herz“, „Zug“'}</div>`+hits.map(e=>`<button>${e}</button>`).join('')}
  else G.innerHTML=EMO.map((c,i)=>c.e.length?`<div class="et" data-c="${i}">${c.t}</div>`+c.e.map(e=>`<button>${e}</button>`).join(''):'').join('');
  G.querySelectorAll('button').forEach(b=>b.onclick=()=>pickEmo(b.textContent,b));setCat(q?-1:emoCat)}
function setCat(i){emoCat=Math.max(i,0);const bs=[...$('emoC').querySelectorAll('button')];bs.forEach((b,j)=>b.classList.toggle('on',j===i));const b=bs[i],L=$('emoL');if(b){L.style.opacity=1;L.style.left=b.offsetLeft+'px';L.style.width=b.offsetWidth+'px'}else L.style.opacity=0}
/* Gerät gedreht oder Fenster geändert: Markierung rutscht mit */
new ResizeObserver(()=>{const b=$('emoC').querySelector('button.on'),L=$('emoL');if(b&&b.offsetWidth){L.style.left=b.offsetLeft+'px';L.style.width=b.offsetWidth+'px'}}).observe($('emoC'));
$('emoG').addEventListener('scroll',()=>{if($('emoQ').value)return;const G=$('emoG');let k=0;G.querySelectorAll('.et').forEach(t=>{if(t.offsetTop-G.scrollTop<30)k=+t.dataset.c});if(k!==emoCat)setCat(k)});
$('emoQ').oninput=drawEmo;
function pickEmo(e,b){recent=[e,...recent.filter(x=>x!==e)].slice(0,24);
  if(emoPick){const f=emoPick;emo(false);f(e);return}
  const inp=$('msg');const s=inp.selectionStart??inp.value.length;inp.value=inp.value.slice(0,s)+e+inp.value.slice(inp.selectionEnd??s);inp.selectionStart=inp.selectionEnd=s+e.length;syncComp();
  const P=$('ph').getBoundingClientRect(),r=b.getBoundingClientRect(),t=inp.getBoundingClientRect();const f=document.createElement('div');f.className='fly';f.textContent=e;
  f.style.left=(r.left-P.left+6)+'px';f.style.top=(r.top-P.top+4)+'px';$('ph').appendChild(f);
  requestAnimationFrame(()=>{f.style.transform=`translate(${t.left+Math.min(t.width-20,inp.value.length*7)-r.left}px,${t.top-r.top}px) scale(.6)`;f.style.opacity=0});setTimeout(()=>f.remove(),480)}

/* ---------- Sprachnachrichten ---------- */
// Neu 10.12.2026 (wie WhatsApp, Vorschau aufnahme-neu.html): halten = aufnehmen, loslassen = senden,
// nach links = abbrechen (Mikro hüpft in den Korb), nach oben = sperren (freihändig, Welle, Korb + Senden).
// Flüssig: ein Bildtakt (requestAnimationFrame), nur transform/opacity, feste Wellen-Balken.
let rec=null;
const RC={comp:$('comp'),act:$('act'),N:34,bars:[]};
(()=>{const w=document.createElement('span');w.className='actw';w.id='actw';w.innerHTML='<span class="recHalo" id="recHalo"></span>';RC.act.before(w);w.appendChild(RC.act);
  const l=document.createElement('div');l.className='reclock';l.id='recLock';l.innerHTML='<svg class="sh" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><svg class="up" viewBox="0 0 24 24"><path d="M7 14l5-5 5 5"/></svg>';RC.comp.appendChild(l);
  for(let i=0;i<RC.N;i++)$('recW').appendChild(document.createElement('i'));RC.bars=[...$('recW').children]})();
/* Federn (11.12.2026, Wunsch: wie WhatsApp, flüssig, mit unserem Wackeln): EIN Bildtakt bewegt Kreis, Lage, Ring und Schloss.
   Kreis wächst auf 2,2× (wie WhatsApp), das Symbol darin nur leicht. Beim Zurückgehen landet der Knopf mit landPress (Wackeln). */
{ // eigener Bereich: Namen wie BIG/SP gibt es anderswo schon
const BIG=2.2;
const SP={s:{x:1,v:0,t:1},h:{x:0,v:0,t:0},px:{x:0,v:0,t:0},py:{x:0,v:0,t:0},lk:{x:0,v:0,t:0}};
const SK={s:[430,25],h:[260,20],px:[1300,68],py:[1300,68],lk:[400,30]};   // Steifigkeit, Dämpfung (s: leicht nachfedern)
let spRaf=0,spLast=0,landing=false;
function spGo(){if(!spRaf){spLast=performance.now();spRaf=requestAnimationFrame(spStep)}}
function spStep(now){const dt=Math.min(.032,Math.max(.001,(now-spLast)/1000));spLast=now;let busy=!!rec;
  for(const k in SP){const p=SP[k],[kk,c]=SK[k];p.v+=(-kk*(p.x-p.t)-c*p.v)*dt;p.x+=p.v*dt;
    if(Math.abs(p.v)<.002&&Math.abs(p.x-p.t)<.002){p.x=p.t;p.v=0}else busy=true}
  if(rec)recTick();
  // Landen: auf dem Weg zurück zur Normalgröße übernimmt unser Wackeln (landPress)
  if(landing&&SP.s.t===1&&SP.s.x<1.04){landing=false;SP.s.x=1;SP.s.v=0;RC.act.style.scale='';RC.act.querySelectorAll('svg').forEach(g=>g.style.scale='');
    if(window.landPress)landPress(RC.act,()=>RC.act.classList.remove('sp'));else RC.act.classList.remove('sp')}
  paint();spRaf=busy||landing?requestAnimationFrame(spStep):0}
function paint(){const s=SP.s.x;
  $('actw').style.transform=SP.px.x||SP.py.x?`translate(${SP.px.x.toFixed(2)}px,${SP.py.x.toFixed(2)}px)`:'';
  if(landing||rec){RC.act.style.scale=s.toFixed(4);const ic=(1+(s-1)*.22)/s;RC.act.querySelectorAll('svg').forEach(g=>g.style.scale=ic.toFixed(4))}
  $('recHalo').style.transform=`scale(${Math.max(0,SP.h.x).toFixed(4)})`;
  const lk=Math.max(0,Math.min(1.2,SP.lk.x)),L=$('recLock');L.style.opacity=Math.min(1,lk);L.style.transform=`translateY(${((1-lk)*36).toFixed(2)}px) scale(${(.85+.15*lk).toFixed(4)})`;
  const sl=$('recSl').firstElementChild||$('recSl');sl.style.transform=`translateX(${SP.px.x.toFixed(2)}px)`;sl.style.opacity=Math.max(0,1+SP.px.x/120).toFixed(3)}
function recEl(){return rec?(rec.acc+(rec.go?Date.now()-rec.go:0))/1000:0}
function recTick(){const r=rec,t=recEl(),s=Math.floor(t);
  $('recbar').classList.toggle('wait',!r.go&&!r.paused);
  if(s!==r.sec){r.sec=s;$('recT').textContent=fmtDur(s)}
  const raw=r.level?Math.max(0,Math.min(1,r.level())):(window.recHook?0:.15+.5*Math.abs(Math.sin(t*5.3)*Math.cos(t*2.1)));
  r.lv+=((r.paused?0:raw)-r.lv)*.3;
  if(r.go&&!r.paused){r.k++;if(r.k%6===0)r.wave.push(Math.max(.1,Math.min(1,r.lv*1.2)))}
  if(t>=(window.VMAX||300)){recSend();return}
  if(!r.locked){
    const dx=Math.min(0,r.dx),dy=Math.min(0,r.dy);const dd=Math.hypot(dx,dy);if(dd<10)r.axis=null;else if(!r.axis)r.axis=-dx>-dy?'x':'y';   // zurück zur Mitte = Richtung neu wählen
    const CAN=r.can;
    SP.px.t=r.axis==='x'?dx:0;SP.py.t=r.axis==='y'?Math.max(dy,-120):0;
    SP.h.t=BIG*(1.06+.55*r.lv);SP.lk.t=1;
    $('recLock').querySelector('.up').style.opacity=r.axis==='y'?Math.max(0,1+dy/80):'';
    RC.comp.classList.toggle('rcancel',SP.px.t<CAN*.7);
    if(SP.px.t<=CAN){recCancel();return}
    if(SP.py.t<=-100)recLock()}
  else if(r.k%3===0){const h=r.wave.slice(-RC.N);RC.bars.forEach((b,i)=>{const v=h[i-(RC.N-h.length)];b.style.transform=`scaleY(${v==null?.08:Math.min(1,v)})`})}}
function recBack(){SP.s.t=1;SP.px.t=0;SP.py.t=0;SP.h.t=0;SP.lk.t=0;landing=true;spGo()}
function recOff(){RC.comp.classList.remove('rec-on','locked','rcancel','weg');$('recbar').classList.remove('paused','wait');RC.act.classList.remove('rec');RC.bars.forEach(b=>b.style.transform='')}
function recStop(){const r=rec;rec=null;if(r)recBack();return r}
function recLock(){const r=rec;if(!r||r.locked)return;r.locked=true;if(navigator.vibrate)navigator.vibrate(10);
  SP.px.t=0;SP.py.t=0;SP.h.t=0;SP.lk.t=0;SP.s.t=1;landing=true;RC.comp.classList.remove('rcancel');RC.comp.classList.add('locked')}
window.recCancel=function(){const r=recStop();if(!r)return;if(window.recHook)recHook.cancel(r);if(navigator.vibrate)navigator.vibrate([8,40,8]);
  RC.comp.classList.remove('locked','rcancel');RC.comp.classList.add('weg');
  setTimeout(recOff,matchMedia('(prefers-reduced-motion:reduce)').matches?0:900)};
window.recSend=function(){const r=rec;if(!r)return;const t=recEl(),held=(Date.now()-r.t0)/1000;recStop();recOff();
  if(r.failed||t<.5){if(window.recHook)recHook.cancel(r);if(!r.failed)toast(held<.8?'Zum Aufnehmen gedrückt halten':'Zu kurz – halte etwas länger');return}
  const n=34,w=Array.from({length:n},(_,i)=>{const a=r.wave;if(!a.length)return .3;return a[Math.floor(i/n*a.length)]});const rp=reply?reply.id:undefined;reply=null;renderReply();
  const go=blob=>sendMine({t:'voice',dur:Math.max(1,Math.round(t)),wave:w,reply:rp,blob});
  if(!window.recHook){go(null);return}
  recHook.stop(r).then(b=>{if(b&&b.size>800)go(b);else toast('Die Aufnahme war leer – bitte nochmal')})};
RC.act.addEventListener('pointerdown',e=>{if(rec&&rec.locked){e.preventDefault();recSend();return}
  if(rec||RC.comp.classList.contains('typing-on')||RC.comp.classList.contains('weg')||blocked())return;e.preventDefault();RC.act.setPointerCapture(e.pointerId);
  rec={can:-Math.min(170,RC.comp.querySelector('.field').offsetWidth*.5),t0:Date.now(),x:e.clientX,y:e.clientY,dx:0,dy:0,lv:0,k:0,sec:-1,wave:[],locked:false,acc:0,go:window.recHook?0:Date.now(),paused:false,
    onGo(){if(rec===this&&!this.go){this.go=Date.now();if(navigator.vibrate)navigator.vibrate(12)}}};   // Zeit zählt erst, wenn das Mikro wirklich läuft
  if(window.recHook)recHook.start(rec);
  if(window.landPress&&RC.act._lp){cancelAnimationFrame(RC.act._lp);RC.act._lp=0}RC.act.style.transform='';
  landing=false;RC.act.classList.add('rec','sp');RC.comp.classList.add('rec-on');$('recT').textContent='0:00';
  SP.s.t=BIG;SP.h.t=BIG*1.06;SP.lk.t=1;spGo()});
RC.act.addEventListener('pointermove',e=>{if(!rec||rec.locked)return;rec.dx=e.clientX-rec.x;rec.dy=e.clientY-rec.y});
RC.act.addEventListener('pointerup',()=>{if(rec&&!rec.locked)recSend()});
RC.act.addEventListener('pointercancel',()=>{if(rec&&!rec.locked)recCancel()});
$('recX').onclick=()=>recCancel();
$('recP').onclick=()=>{const r=rec;if(!r||!r.go&&!r.paused)return;
  if(!r.paused){r.acc+=Date.now()-r.go;r.go=0;r.paused=true;window.recHook&&recHook.pause&&recHook.pause()}
  else{r.go=Date.now();r.paused=false;window.recHook&&recHook.resume&&recHook.resume()}
  $('recbar').classList.toggle('paused',r.paused)};
}
function wireVoice(w,m){const pb=w.querySelector('.play'),bars=[...w.querySelectorAll('.wv i')],vt=w.querySelector('.vt'),sp=w.querySelector('.spd');
  const draw=p=>{const k=Math.floor(p*bars.length);bars.forEach((b,i)=>b.classList.toggle('on',i<k));vt.textContent=fmtDur(p>0?m.dur*(1-p):m.dur)};
  if(playing&&playing.m===m){playing.draw=draw;pb.innerHTML=I.pause;draw(playing.p)}
  sp.textContent=(m.spd||1)+'×';
  sp.onclick=e=>{e.stopPropagation();m.spd=m.spd===1.5?2:m.spd===2?1:1.5;sp.textContent=m.spd+'×'};
  pb.onclick=e=>{e.stopPropagation();if(playing&&playing.m===m){stopVoice();return}stopVoice();
    playing={m,p:0,draw,pb};pb.innerHTML=I.pause;if(m.f!==0&&cur){}
    playing.iv=setInterval(()=>{const P=playing;P.p+=.05*(m.spd||1)/m.dur;if(P.p>=1){stopVoice();return}P.draw(P.p)},50)};
  w.querySelector('.wv').onclick=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();const p=(e.clientX-r.left)/r.width;if(!(playing&&playing.m===m))pb.click();if(playing)playing.p=Math.min(.99,Math.max(0,p))}}
function stopVoice(){if(!playing)return;clearInterval(playing.iv);playing.draw(0);const el=$('cbody').querySelector(`.m[data-id="${playing.m.id}"] .play`);if(el)el.innerHTML=I.play;playing=null}

/* ---------- Anhängen ---------- */
function attachSheet(){if(blocked())return;emo(false);
  const it=[['aK','Karteikarten','var(--accent-grad)',I.card.replace('<svg','<svg style="stroke:var(--on-accent)"'),RULES.cards],
   ['aP','Foto','linear-gradient(180deg,#4fd0a6,#1e9e78)',I.photo,RULES.media],['aC','Kamera','linear-gradient(180deg,#a98bf2,#7a5bd6)',I.cam,RULES.media],
   ['aF','Datei','linear-gradient(180deg,#f2b25c,#d9822b)',I.file,RULES.media],['aU','Umfrage','linear-gradient(180deg,#5cc6e8,#2f95c4)',I.poll,true],
   ['aQ','Quiz','linear-gradient(180deg,#f08aa6,#d6577c)',I.quiz,RULES.cards],['aT','Termin','linear-gradient(180deg,#e88b6a,#c9603f)',I.cal,true],
   ['aL','Gemeinsam lernen','linear-gradient(180deg,#7bc96f,#4c9a40)',I.focus,true]];
  openSheet(`<div class="stitle">Teilen</div><div class="attach">${it.map(([id,l,bg,ic,ok])=>`<button id="${id}" ${ok?'':'disabled'}><i style="background:${bg}">${ic}</i>${l}</button>`).join('')}</div>
   ${RULES.media?'':'<div class="hint">Fotos und Dateien sind gerade vom Admin ausgeschaltet.</div>'}`,()=>{
    $('aK').onclick=()=>pickCards();$('aP').onclick=()=>pickPhoto(false);$('aC').onclick=()=>pickPhoto(true);
    $('aF').onclick=()=>{closeSheet();sendMine({t:'file',text:'Zusammenfassung_Modul3.pdf',size:'480 KB'})};
    $('aU').onclick=pollMaker;$('aQ').onclick=quizMaker;$('aT').onclick=eventMaker;$('aL').onclick=focusMaker})}
function pickPhoto(cam){closeSheet();const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.capture='environment';
  i.onchange=()=>readImg(i.files[0],src=>sendMine({t:'photo',src,text:''}));i.click();
  setTimeout(()=>{if(!i.files||!i.files.length){}},0)}

/* Karteikarten wählen: einzeln, mehrere, suchen, ganzes Modul */
function pickCards(){let deck='',q='';const sel=new Set();
  const decks=DECKS();
  openSheet(`<div class="stitle">Karteikarten teilen</div><div class="stext">Wähle einzelne Karten, mehrere oder einen ganzen Stapel. Wer sie bekommt, kann sie in seine eigenen Karten speichern.</div>
   <div class="search glass" style="margin:6px 0 8px">${I.search}<input id="pq" placeholder="In deinen Karten suchen"></div>
   <div class="filt" id="pdf" style="margin:0 -16px 8px;padding:0 16px"><button class="on" data-d="">Alle (${CARDS.length})</button>${decks.map(x=>`<button data-d="${esc(x)}">${esc(x)}</button>`).join('')}</div>
   <div id="pwhole"></div><div id="pcl"></div><div class="pick-bar glass" id="pbar"><span id="pn">Tippe Karten an</span><button class="btn pri sm" id="pgo" disabled>Schicken</button></div>`,()=>{
    const draw=()=>{const list=CARDS.filter(c=>(!deck||c.deck===deck)&&(!q||plain(c.q+' '+c.a).toLowerCase().includes(q)));
      $('pwhole').innerHTML=deck&&!q?`<button class="whole glass" id="pW"><span class="stk">${I.deck}</span><span class="tx"><b>Ganzen Stapel schicken</b><span>${esc(deck)} · ${list.length} Karten</span></span><span class="go">${I.send}</span></button>`:'';
      if($('pW'))$('pW').onclick=()=>{closeSheet();sendMine({t:'deck',deck:{name:deck,ids:list.map(c=>c.id)}})};
      $('pcl').innerHTML=list.slice(0,80).map(c=>`<button class="pc2 ${sel.has(c.id)?'on':''}" data-i="${c.id}"><i>${I.chk}</i><span class="tx"><small>${esc(c.deck)} · ${kindName(c.kind)}</small><b>${esc(plain(c.q))}</b></span></button>`).join('')+(list.length>80?`<div class="hint">… und ${list.length-80} weitere. Such genauer oder schick den ganzen Stapel.</div>`:'')+(!list.length?'<div class="empty">Keine Karte gefunden.</div>':'');
      $('pcl').querySelectorAll('.pc2').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle('on',sel.has(i));bar()})};
    const bar=()=>{$('pn').textContent=sel.size?sel.size+(sel.size===1?' Karte':' Karten')+' ausgewählt':'Tippe Karten an';$('pgo').disabled=!sel.size;$('pgo').textContent=sel.size>1?'Als Stapel schicken':'Schicken';$('pbar').classList.toggle('on',sel.size>0)};
    $('pq').oninput=()=>{q=$('pq').value.trim().toLowerCase();draw()};
    document.querySelectorAll('#pdf button').forEach(b=>b.onclick=()=>{deck=b.dataset.d;document.querySelectorAll('#pdf button').forEach(x=>x.classList.toggle('on',x===b));draw()});
    $('pgo').onclick=()=>{const ids=[...sel];closeSheet();if(ids.length===1)sendMine({t:'card',card:ids[0]});else sendMine({t:'deck',deck:{name:'Auswahl von '+me.fn,ids}})};
    draw();bar()})}
function deckSheet(m){const ids=m.deck.ids;
  openSheet(`<div class="stitle">${esc(m.deck.name)}</div><div class="stext">${ids.length} Karten · geteilt von ${m.f===0?'dir':esc(U[m.f]?.fn)}</div>
   ${m.f!==0?`<button class="btn pri sm" id="dsAll" style="margin:4px 0 12px">Alle speichern (${ids.filter(i=>!saved.has(i)).length})</button>`:''}<div class="gcards" id="dsl"></div>`,()=>{
    ids.forEach((i,k)=>{const d=document.createElement('div');d.className='st';d.style.setProperty('--i',Math.min(k,12));d.innerHTML=cardHTML(CARDS[i],m.f===0);$('dsl').appendChild(d);wireCard(d.querySelector('.kc'),CARDS[i])});
    const a=$('dsAll');if(a)a.onclick=()=>{if(askSave(ids,m.deck.name,m)){closeSheet();return}const n=saveMany(ids);closeSheet();refresh(m);toast(n?n+' Karten gespeichert':'Schon alle gespeichert')}})}
function makeCard(m){openSheet(`<div class="stitle">Als Karteikarte speichern</div><div class="stext">Aus einer Nachricht wird eine Lernkarte in deinen Karten.</div>
  <div class="lbl">Frage (Vorderseite)</div><textarea class="inp" id="mcQ" rows="2">${esc(m.text)}</textarea>
  <div class="lbl">Antwort (Rückseite)</div><textarea class="inp" id="mcA" rows="3" placeholder="Antwort eintragen"></textarea>
  <div class="lbl">Stapel</div><div class="chips" id="mcD">${DECKS().map((d,i)=>`<button class="${i===0?'on':''}">${esc(d)}</button>`).join('')}<button>Eigene Karten</button></div>
  <button class="btn pri" id="mcGo" style="margin-top:16px">Speichern</button>`,()=>{let d=DECKS()[0];
   document.querySelectorAll('#mcD button').forEach(b=>b.onclick=()=>{d=b.textContent;document.querySelectorAll('#mcD button').forEach(x=>x.classList.toggle('on',x===b))});
   $('mcGo').onclick=()=>{if(!$('mcQ').value.trim()){$('mcQ').focus();return}closeSheet();toast('Neue Karte in „'+d+'“ gespeichert')}})}

/* Umfrage */
function pollMaker(){openSheet(`<div class="stitle">Umfrage</div><div class="lbl">Frage</div><input class="inp" id="poQ" placeholder="Was möchtest du fragen?">
  <div class="lbl">Antworten</div><div id="poO"></div><button class="link" id="poAdd" style="margin-top:6px">+ Antwort hinzufügen</button>
  <div class="group glass" style="margin-top:10px"><div class="row"><span class="tx"><b>Mehrere Antworten erlauben</b></span><span class="tog" id="poM"></span></div></div>
  <button class="btn pri" id="poGo" style="margin-top:16px" disabled>Umfrage schicken</button>`,()=>{let multi=false;
  const add=v=>{const n=$('poO').children.length;if(n>=8)return;const d=document.createElement('div');d.className='optin';d.innerHTML=`<input class="inp" placeholder="Antwort ${n+1}" value="${esc(v||'')}"><button>${I.x}</button>`;
    d.querySelector('button').onclick=()=>{if($('poO').children.length>2){d.remove();chk()}};d.querySelector('input').oninput=chk;$('poO').appendChild(d);$('poAdd').style.display=$('poO').children.length>=8?'none':''};
  const vals=()=>[...$('poO').querySelectorAll('input')].map(i=>i.value.trim()).filter(Boolean);
  const chk=()=>$('poGo').disabled=!($('poQ').value.trim()&&vals().length>=2);
  add();add();$('poAdd').onclick=()=>{add();$('poO').lastChild.querySelector('input').focus()};$('poQ').oninput=chk;
  $('poM').onclick=()=>{multi=!multi;$('poM').classList.toggle('on',multi)};
  $('poGo').onclick=()=>{const m={t:'poll',poll:{q:$('poQ').value.trim(),multi,opts:vals().map(t=>({t,v:[]}))}};closeSheet();sendMine(m)}})}
function vote(m,i){const p=m.poll;const o=p.opts[i];const had=o.v.includes(0);if(!p.multi)p.opts.forEach(x=>x.v=x.v.filter(u=>u!==0));if(had)o.v=o.v.filter(u=>u!==0);else o.v.push(0);refresh(m)}
function pollSheet(m){const p=m.poll;openSheet(`<div class="stitle">${esc(p.q)}</div>${p.opts.map(o=>`<div class="section">${esc(o.t)} · ${o.v.length}</div><div class="group glass">${o.v.length?o.v.map(u=>`<div class="row">${av(u,32)}<span class="tx"><b>${u===0?'Du':esc(name(u))}</b></span></div>`).join(''):'<div class="row"><span class="tx"><span>Noch keine Stimme</span></span></div>'}</div>`).join('')}`)}

/* Gruppen-Quiz */
function groupCards(c){const ids=[];c.msgs.forEach(m=>{if(m.del)return;if(m.t==='card')ids.push(m.card);if(m.t==='deck')ids.push(...m.deck.ids)});return [...new Set(ids)]}
function quizMaker(){const gc=cur.grp?groupCards(cur):[];let src=gc.length?'g':'d',deck=DECKS()[0],n=5;
  openSheet(`<div class="stitle">Gruppen-Quiz</div><div class="stext">Alle bekommen dieselben Karten. Wer weiß am meisten? Die Rangliste steht direkt im Chat.</div>
   <div class="lbl">Karten aus</div><div class="chips" id="qzS">${gc.length?`<button data-s="g" class="on">Karten dieser Gruppe (${gc.length})</button>`:''}${DECKS().map((d,i)=>`<button data-s="d" data-d="${esc(d)}" class="${!gc.length&&i===0?'on':''}">${esc(d)}</button>`).join('')}</div>
   <div class="lbl">Wie viele?</div><div class="seg in" id="qzN"><div class="lens"></div><button>5</button><button>10</button><button>20</button></div>
   <button class="btn pri" id="qzGo" style="margin-top:18px">Quiz starten</button>`,()=>{
    document.querySelectorAll('#qzS button').forEach(b=>b.onclick=()=>{src=b.dataset.s;deck=b.dataset.d||deck;document.querySelectorAll('#qzS button').forEach(x=>x.classList.toggle('on',x===b))});
    seg($('qzN'),0,i=>n=[5,10,20][i]);
    $('qzGo').onclick=()=>{const pool=src==='g'?gc:CARDS.filter(c=>c.deck===deck).map(c=>c.id);const ids=pool.slice().sort(()=>Math.random()-.5).slice(0,n);
      const m={t:'quiz',quiz:{title:(src==='g'?'Karten der Gruppe':deck)+' · '+(ids.length===1?'1 Frage':ids.length+' Fragen'),cards:ids,res:{}}};closeSheet();sendMine(m)}})}
function playQuiz(m){const ids=m.quiz.cards;let k=0,ok=0;const res=[];
  const step=()=>{const c=CARDS[ids[k]];$('sb').innerHTML=`<div class="qz"><div class="qp">${ids.map((_,i)=>`<i class="${i<k?(res[i]?'d':'w'):''}"></i>`).join('')}</div>
    <div class="qc glass"><div class="deck">${esc(c.deck)} · Frage ${k+1} von ${ids.length}</div><div class="q">${red(c.q)}</div><div id="qa"></div></div>
    <div class="btns" id="qb"><button class="btn pri" id="qShow">Antwort zeigen</button></div></div>`;
    $('qShow').onclick=()=>{$('qa').innerHTML=`<div class="a">${ansHTML(c)}</div>`;$('qb').innerHTML=`<button class="btn ghost" id="qNo">Nicht gewusst</button><button class="btn pri" id="qYes">Gewusst</button>`;
      $('qNo').onclick=()=>next(false);$('qYes').onclick=()=>next(true)}};
  const next=v=>{res.push(v);if(v)ok++;k++;k<ids.length?step():fin()};
  const fin=()=>{m.quiz.res[0]=ok;const pct=ok/ids.length;const rank=Object.values(m.quiz.res).filter(s=>s>ok).length+1;
    $('sb').innerHTML=`<div class="qz"><div class="qp">${ids.map((_,i)=>`<i class="${res[i]?'d':'w'}"></i>`).join('')}</div><div class="score"><b>${ok}/${ids.length}</b><span>${pct>=.8?'Stark! ':pct>=.5?'Gut gemacht. ':'Dranbleiben – '}Platz ${rank} in der Gruppe</span></div>
      ${res.every(x=>x)?'':'<div class="hint" style="text-align:center">Karten, die du nicht wusstest, kannst du direkt speichern und üben.</div>'}
      <div class="btns"><button class="btn ghost" id="qSave" ${res.every(x=>x)?'hidden':''}>Falsche speichern (${res.filter(x=>!x).length})</button><button class="btn pri" id="qEnd">Fertig</button></div></div>`;
    if(pct>=.8)confetti();
    $('qSave').onclick=()=>{const n=saveMany(ids.filter((_,i)=>!res[i]));toast(n?n+' Karten zum Üben gespeichert':'Nichts zu speichern');$('qSave').disabled=true};
    $('qEnd').onclick=()=>{closeSheet();refresh(m)}};
  openSheet('<div></div>',step)}
function confetti(){const P=$('ph');const cols=['#5b8cff','#34c77b','#f2b25c','#f08aa6','#a98bf2'];for(let i=0;i<46;i++){const c=document.createElement('i');c.className='conf';
  c.style.cssText=`left:${50+Math.random()*10-5}%;top:42%;background:${cols[i%5]};--dx:${(Math.random()-.5)*360}px;--dy:${-80-Math.random()*260}px;--r:${Math.random()*720}deg;animation-delay:${Math.random()*120}ms`;P.appendChild(c);setTimeout(()=>c.remove(),1700)}}

/* Termin */
function eventMaker(){openSheet(`<div class="stitle">Termin teilen</div><div class="stext">Alle können zusagen und den Termin mit einem Tipp in ihren Kalender übernehmen.</div>
  <div class="lbl">Was?</div><input class="inp" id="evT" placeholder="z. B. Lerngruppe Modul 4, LEK 11">
  <div class="two"><div><div class="lbl">Datum</div><input class="inp" id="evD" type="date" value="${isoIn(2)}"></div><div><div class="lbl">Uhrzeit</div><input class="inp" id="evH" type="time" value="18:00"></div></div>
  <div class="lbl">Wo? (freiwillig)</div><input class="inp" id="evL" placeholder="z. B. Bibliothek, online">
  <button class="btn pri" id="evGo" style="margin-top:16px" disabled>Termin schicken</button>`,()=>{
  $('evT').oninput=()=>$('evGo').disabled=!$('evT').value.trim();
  $('evGo').onclick=()=>{const m={t:'event',ev:{title:$('evT').value.trim(),date:$('evD').value||isoIn(2),time:$('evH').value,loc:$('evL').value.trim(),rsvp:{yes:[0],maybe:[],no:[]}}};closeSheet();sendMine(m);savedEv.add(m.id)}})}

/* Gemeinsam lernen */
/* Wunsch 10.12.2026: ein Modul oder die Karten der Gruppe mitschicken – alle arbeiten dieselben Karten ab,
   jeder sieht, wie weit die anderen sind (Fortschritt über „score“ am Server, keine neue Tabelle nötig). */
function focusMaker(){let min=25,src='';const gc=cur&&cur.grp?groupCards(cur):[];const decks=DECKS();
  const nOf=d=>CARDS.filter(c=>c.deck===d).length;
  openSheet(`<div class="stitle">Gemeinsam lernen</div><div class="stext">Wählt einen Stapel – alle arbeiten dieselben Karten ab und sehen, wie weit die anderen sind. Wer mitmacht, bekommt den Status „Lernt gerade“.</div>
  <div class="lbl">Welche Karten?</div><div class="chips" id="foS"><button data-s="" class="on">Ohne Karten</button>${gc.length?`<button data-s="g">Karten dieser Gruppe (${gc.length})</button>`:''}${decks.map(d=>`<button data-s="d:${esc(d)}">${esc(d)} (${nOf(d)})</button>`).join('')}</div>
  <div class="lbl">Was lernt ihr?</div><input class="inp" id="foT" placeholder="z. B. Signale wiederholen" value="">
  <div class="lbl">Wie lange?</div><div class="seg in" id="foM"><div class="lens"></div><button>25 Min</button><button>45 Min</button><button>60 Min</button></div>
  <button class="btn pri" id="foGo" style="margin-top:18px">Starten</button>`,()=>{seg($('foM'),0,i=>min=[25,45,60][i]);
  let auto=true;$('foT').oninput=()=>{auto=!$('foT').value.trim()};
  document.querySelectorAll('#foS button').forEach(b=>b.onclick=()=>{src=b.dataset.s;document.querySelectorAll('#foS button').forEach(x=>x.classList.toggle('on',x===b));
    if(auto)$('foT').value=src.startsWith('d:')?src.slice(2):src==='g'?'Karten der Gruppe':''});
  $('foGo').onclick=()=>{const ids=src==='g'?gc:src?CARDS.filter(c=>c.deck===src.slice(2)).map(c=>c.id):[];
    if(ids.length>200)toast('Die ersten 200 Karten kommen mit');
    const m={t:'focus',focus:{topic:$('foT').value.trim()||'Gemeinsam lernen',min,start:Date.now(),who:[0],cards:ids.slice(0,200),prog:{}}};
    me.focusing=true;closeSheet();sendMine(m);if(m.focus.cards.length)setTimeout(()=>studyFocus(m),420)}})}
/* Karten der Lernzeit abarbeiten: umdrehen, gewusst / nicht gewusst. Stand bleibt (Pause = Blatt schließen). */
function studyFocus(m){const f=m.focus,ids=(f.cards||[]).filter(i=>CARDS[i]);if(!ids.length){toast('In dieser Lernzeit sind keine Karten');return}
  const P=f.prog||(f.prog={});const mine=P[0]||{n:0,ok:0,w:[]};let k=mine.n>=ids.length?0:mine.n,ok=mine.n>=ids.length?0:mine.ok||0;const wrong=new Set(mine.n>=ids.length?[]:mine.w||[]);
  const save=()=>{P[0]={n:k,ok,w:[...wrong]};if(typeof window.onFocusProg==='function')window.onFocusProg(m,P[0])};
  const others=()=>Object.keys(P).filter(u=>+u!==0).map(u=>`<span>${esc(name(+u))} ${Math.min(P[u].n,ids.length)}/${ids.length}</span>`).join('');
  const step=()=>{const c=CARDS[ids[k]];$('sb').innerHTML=`<div class="qz fz"><div class="fzh"><b>${esc(f.topic)}</b><span>Karte ${k+1} von ${ids.length}</span></div>
    <div class="fbar"><i style="width:${k/ids.length*100}%"></i></div>${others()?`<div class="fpl">${others()}</div>`:''}
    <div class="qc glass"><div class="deck">${esc(c.deck)}</div><div class="q">${red(c.q)}</div><div id="qa"></div></div>
    <div class="btns" id="qb"><button class="btn ghost" id="qPause">Pause</button><button class="btn pri" id="qShow">Antwort zeigen</button></div></div>`;
    $('qPause').onclick=()=>{closeSheet();refresh(m)};
    $('qShow').onclick=()=>{$('qa').innerHTML=`<div class="a">${ansHTML(c)}</div>`;$('qb').innerHTML=`<button class="btn ghost" id="qNo">Nicht gewusst</button><button class="btn pri" id="qYes">Gewusst</button>`;
      $('qNo').onclick=()=>next(false);$('qYes').onclick=()=>next(true)}};
  const next=v=>{if(v)ok++;else wrong.add(ids[k]);k++;save();k<ids.length?step():fin()};
  const fin=()=>{const pct=ok/ids.length;
    $('sb').innerHTML=`<div class="qz fz"><div class="fzh"><b>${esc(f.topic)}</b><span>Geschafft</span></div><div class="fbar"><i style="width:100%"></i></div>
      <div class="score"><b>${ok}/${ids.length}</b><span>${pct>=.8?'Stark! ':pct>=.5?'Gut gemacht. ':'Dranbleiben – '}gewusst</span></div>${others()?`<div class="fpl">${others()}</div>`:''}
      <div class="btns"><button class="btn ghost" id="qSave">Nicht gewusste speichern (${wrong.size})</button><button class="btn pri" id="qEnd">Fertig</button></div></div>`;
    if(pct>=.8)confetti();
    $('qSave').onclick=()=>{const n=saveMany([...wrong]);toast(n?n+' Karten zum Üben gespeichert':'Schon gespeichert');$('qSave').disabled=true};
    $('qEnd').onclick=()=>{closeSheet();refresh(m)}};
  openSheet('<div></div>',step)}
/* Laufende Lernzeit: jede Sekunde nur Uhr und Ring weiterstellen. Ganz neu gezeichnet wird erst am Ende – sonst ginge ein Tipp verloren, der genau auf die Sekunde fällt. */
setInterval(()=>{if(shown!=='pChat'||!cur||document.hidden)return;$('cbody').querySelectorAll('[data-focus]').forEach(el=>{const m=cur.msgs.find(x=>String(x.id)===el.dataset.focus);if(!m||m.t!=='focus')return;
  const f=m.focus,left=f.start+f.min*60000-Date.now(),b=el.querySelector('.fr b'),s=el.querySelector('.ft>span');if(left<=0){if(el.querySelector('.fj'))refresh(m);return}
  const L=fmtDur(Math.ceil(left/1000));b.textContent=L.replace(/:\d+$/,'')+'′';s.textContent=f.min+' Min · noch '+L;el.querySelector('.fg').style.strokeDashoffset=2*Math.PI*21*left/(f.min*60000)})},1000);

/* ---------- Gruppen-Reiter ---------- */
function renderGCards(B){const ids=groupCards(cur);const left=ids.filter(i=>!saved.has(i));
  B.insertAdjacentHTML('beforeend',`<div class="ghead"><span>${ids.length===1?'1 Karte':ids.length+' Karten'} in dieser Gruppe geteilt</span>${left.length?`<button class="pill acc press" id="saveAll">Alle speichern (${left.length})</button>`:''}</div>`);
  if(!ids.length){B.insertAdjacentHTML('beforeend','<div class="empty">Noch keine Karten geteilt.<br>Über die Büroklammer kannst du Karten oder ganze Stapel schicken.</div>');return}
  const by={};ids.forEach(i=>(by[CARDS[i].deck]=by[CARDS[i].deck]||[]).push(i));let k=0;
  Object.entries(by).forEach(([d,list])=>{B.insertAdjacentHTML('beforeend',`<div class="section">${esc(d)} · ${list.length}</div>`);const g=document.createElement('div');g.className='gcards';B.appendChild(g);
    list.forEach(i=>{const x=document.createElement('div');x.className='st';x.style.setProperty('--i',Math.min(k++,14));x.innerHTML=cardHTML(CARDS[i],false);g.appendChild(x);wireCard(x.querySelector('.kc'),CARDS[i])})});
  const sa=$('saveAll');if(sa)sa.onclick=()=>{const ds=new Set(left.map(i=>CARDS[i].deck));if(askSave(left,ds.size===1?[...ds][0]:'',null,()=>renderChat(false)))return;const n=saveMany(left);toast(n+' Karten in deinen Karten gespeichert');renderChat(false)}}
function renderMedia(B){const L=t=>cur.msgs.filter(m=>m.t===t&&!m.del).reverse(),ph=L('photo'),fi=L('file'),vo=L('voice'),wer=m=>(m.f===0?'Du':esc(U[m.f]?.fn||''))+' · '+(m.at?dayLabel(m.at)+', ':'')+m.time;
  if(!ph.length&&!fi.length&&!vo.length){B.insertAdjacentHTML('beforeend',`<div class="mleer st"><i>${I.photo}</i><b>Noch keine Medien</b><span>Fotos, Dateien und Sprachnachrichten aus diesem Chat stehen hier gesammelt.</span></div>`);return}
  const teil=(n,L,h)=>L.length?`<div class="section">${n} · ${L.length}</div>${h}`:'',zeile=(m,ic,k,t)=>`<button class="row" data-j="${m.id}"><span class="ic ${k}">${ic}</span><span class="tx"><b>${t}</b><span>${wer(m)}</span></span><span class="chev">›</span></button>`;
  B.insertAdjacentHTML('beforeend',teil('Fotos',ph,`<div class="mgrid">${ph.map(m=>`<button class="ph" data-j="${m.id}">${m.src?`<img src="${m.src}" loading="lazy" decoding="async">`:PHOTO}</button>`).join('')}</div>`)
   +teil('Dateien',fi,`<div class="group glass">${fi.map(m=>zeile(m,I.file,'o',esc(m.text)+(m.size?` <small>${m.size}</small>`:''))).join('')}</div>`)
   +teil('Sprachnachrichten',vo,`<div class="group glass">${vo.map(m=>zeile(m,I.mic,'g',fmtDur(m.dur)+' Minuten')).join('')}</div>`));  B.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{const id=+b.dataset.j;seg($('gseg'),0,i=>{gtab=i;renderChat(true)});gtab=0;renderChat(false);setTimeout(()=>jump(id),60)})}
function renderInfo(B){const c=cur;const isAdm=c.admins.includes(0);
  B.insertAdjacentHTML('beforeend',`<div class="ginfo glass st" style="--i:0"><b>${TYPES[c.type]}</b> · erstellt am ${c.created||'heute'}<br>${esc(c.desc||'Keine Beschreibung')}</div>
   <div class="group glass st" style="--i:1">${row('iInv',I.link,'','Einladungslink','fahrtfrei.app/g/'+c.id)}${row('iMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten','')}</div>
   <div class="section">${c.mem.length} Mitglieder</div><div class="group glass" id="iMem"></div>`);
  const M=$('iMem');c.mem.slice().sort((a,b)=>(c.admins.includes(b)?1:0)-(c.admins.includes(a)?1:0)).forEach((u,i)=>{const p=U[u];if(!p)return;const b=document.createElement('button');b.className='mem';
    b.innerHTML=`${av(u,40)}<span class="tx"><b>${esc(u===0?name(0)+' (du)':name(u))}</b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}</span></span>${c.admins.includes(u)?`<span class="role">${(typeof tchIn==='function'?tchIn(c,u):p.teacher)?'Ausbilderin':'Gruppen-Admin'}</span>`:''}`;
    b.onclick=()=>u!==0&&memberSheet(u,isAdm);M.appendChild(b)});
  const rows=c.mem.filter(u=>U[u]&&(u===0?me.learn:U[u].week>0)).map(u=>[u===0?'Du':U[u].fn,u===0?140:U[u].week]);const mx=Math.max(1,...rows.map(r=>r[1]));
  const l=document.createElement('div');l.className='lern glass';
  l.innerHTML='<h4>Gelernt diese Woche</h4>'+rows.sort((a,b)=>b[1]-a[1]).map(r=>`<div class="lr"><span class="nm">${esc(r[0])}</span><span class="tr"><i data-w="${r[1]/mx*100}"></i></span><span class="v">${Math.floor(r[1]/60)} h ${String(r[1]%60).padStart(2,'0')}</span></div>`).join('')+'<div class="hint" style="margin:8px 0 0">Nur wer es im Profil erlaubt, taucht hier auf.</div>';
  B.appendChild(l);setTimeout(()=>l.querySelectorAll('.tr i').forEach(i=>i.style.width=i.dataset.w+'%'),150);
  B.insertAdjacentHTML('beforeend',`<div class="btns"><button class="btn ghost sm" id="iAdd">Leute einladen</button><button class="btn ghost sm" id="iOut" style="color:#e25555">Gruppe verlassen</button></div>`);
  $('iInv').onclick=()=>{navigator.clipboard?.writeText('https://fahrtfrei.app/g/'+c.id).catch(()=>{});toast('Link kopiert')};
  $('iMute').onclick=()=>{c.muted=!c.muted;renderChat(false);toast(c.muted?'Stummgeschaltet':'Ton wieder an')};
  $('iAdd').onclick=addMembers;$('iOut').onclick=leaveGroup}
function memberSheet(u,isAdm){const c=cur;isAdm=isAdm||adminMode;const p=U[u];
  openSheet(`<div class="prof">${av(u,72)}<b>${esc(name(u))}</b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}</span></div><div class="group glass" style="margin-top:12px">
   ${row('mMsg',I.user,'','Nachricht schreiben','')}
   ${isAdm?row('mAdm',I.star,'b',c.admins.includes(u)?'Admin-Rechte entziehen':'Zum Gruppen-Admin machen',''):''}
   ${isAdm?row('mRm',I.out,'r','Aus der Gruppe entfernen','','<span class="chev">›</span>','danger'):''}</div>`,()=>{
   $('mMsg').onclick=()=>startDm(u);
   if($('mAdm'))$('mAdm').onclick=()=>{c.admins.includes(u)?c.admins=c.admins.filter(x=>x!==u):c.admins.push(u);closeSheet();renderChat(false)};
   if($('mRm'))$('mRm').onclick=()=>confirm2(p.fn+' entfernen?',p.fn+' bekommt keine Nachrichten mehr aus dieser Gruppe.','Entfernen',()=>{c.mem=c.mem.filter(x=>x!==u);push({t:'sys',text:'Du hast '+p.fn+' entfernt'});renderChat(false)})})}

/* ---------- Blätter ---------- */
function openSheet(html,after){$('sb').innerHTML=html;$('sb').scrollTop=0;$('sh').classList.add('on');$('scrim').classList.add('on');
  // Profilbild antippen = groß ansehen wie bei WhatsApp (11.12.2026). Dein eigenes Bild im Status-Blatt wählt weiter ein neues.
  $('sb').querySelectorAll('.prof .av').forEach(a=>{const im=a.querySelector('img');if(!im||a.closest('label'))return;a.classList.add('zoomable');
    a.onclick=e=>{e.stopPropagation();picView(im.src,(a.parentElement.querySelector('b')||{}).textContent||'',a)}});
  after&&after()}
/* Bild groß: wächst aus dem Kreis heraus, Antippen oder Zurück schließt es wieder dorthin */
function picView(src,title,from){if(!src)return;const r=from?from.getBoundingClientRect():null,ph=$('ph');
  const v=document.createElement('div');v.className='pview';v.innerHTML=`<div class="pvh"><b>${esc(title)}</b></div><img alt="" src="${src}">`;ph.appendChild(v);
  const img=v.querySelector('img');const pr=ph.getBoundingClientRect();
  const fly=back=>{const t=img.getBoundingClientRect();if(!r||!t.width)return null;const s=r.width/t.width;
    return img.animate([{transform:`translate(${r.left+r.width/2-(t.left+t.width/2)}px,${r.top+r.height/2-(t.top+t.height/2)}px) scale(${s})`,borderRadius:'50%'},{transform:'none',borderRadius:'0'}],
      {duration:back?280:420,easing:back?'cubic-bezier(.4,0,.2,1)':'cubic-bezier(.2,.9,.25,1)',direction:back?'reverse':'normal',fill:'both'})};
  requestAnimationFrame(()=>{v.classList.add('on');fly(false)});
  const close=()=>{if(v._c)return;v._c=1;v.classList.remove('on');const a=fly(true);setTimeout(()=>v.remove(),a?290:260);picView.cur=null};
  v.onclick=close;picView.cur=close}
function closeSheet(){$('sh').classList.remove('on');$('scrim').classList.remove('on')}
$('scrim').onclick=closeSheet;
function row(id,ic,cls,title,sub,right='<span class="chev">›</span>',extra=''){return `<button class="row ${extra}" id="${id}"><span class="ic ${cls}">${ic}</span><span class="tx"><b>${title}</b>${sub?`<span>${sub}</span>`:''}</span>${right}</button>`}
function shareSheet(m){openSheet(`<div class="stitle">Teilen mit …</div><div class="group glass" style="margin-top:10px">${C.filter(c=>!c.archived).map(c=>`<button class="row" data-c="${c.id}">${cAv(c,36)}<span class="tx"><b>${esc(cName(c))}</b><span>${c.grp?TYPES[c.type]+' · '+c.mem.length+' Mitglieder':'Direkt'}</span></span><span class="chev">›</span></button>`).join('')}</div>`,()=>{
  document.querySelectorAll('#sb [data-c]').forEach(b=>b.onclick=()=>{renderList(false);openChat(b.dataset.c);setTimeout(()=>sendMine(JSON.parse(JSON.stringify(m))),650)})})}
function fwdSheet(m){openSheet(`<div class="stitle">Weiterleiten an …</div><div class="group glass" style="margin-top:10px">${C.filter(c=>c!==cur&&!c.archived).map(c=>`<button class="row" data-c="${c.id}">${cAv(c,36)}<span class="tx"><b>${esc(cName(c))}</b></span><span class="chev">›</span></button>`).join('')}</div>`,()=>{
  document.querySelectorAll('#sb [data-c]').forEach(b=>b.onclick=()=>{const c=chatOf(b.dataset.c);const copy=JSON.parse(JSON.stringify(m));delete copy.id;delete copy.react;delete copy.reply;copy.fwd=true;copy.f=0;copy.time=now();copy.r=2;push(copy,c);closeSheet();toast('Weitergeleitet an '+cName(c))})})}
function infoSheet(m){const c=cur;const others=c.grp?c.mem.filter(u=>u!==0):[c.with];const read=m.r===2?others.filter(u=>U[u]&&U[u].on):[];const got=others.filter(u=>!read.includes(u));
  openSheet(`<div class="stitle">Nachrichteninfo</div><div class="stext">Gesendet um ${m.time}</div><div class="section">Gelesen</div><div class="group glass">${read.map(u=>`<div class="row">${av(u,32)}<span class="tx"><b>${esc(name(u))}</b></span><span class="val">${m.time}</span></div>`).join('')||'<div class="row"><span class="tx"><span>Noch von niemandem</span></span></div>'}</div>
   <div class="section">Zugestellt</div><div class="group glass">${got.map(u=>`<div class="row">${av(u,32)}<span class="tx"><b>${esc(name(u))}</b></span></div>`).join('')||'<div class="row"><span class="tx"><span>–</span></span></div>'}</div>
   <div class="hint">Wer Lesebestätigungen ausgeschaltet hat, taucht hier nicht auf.</div>`)}
/* Nachfragen: ein Dialog in der Mitte wie bei WhatsApp – Titel, ein Satz, Antworten als Textknöpfe rechts.
   L = [[Text, Aktion, rot?], …]; „Abbrechen“ kommt von selbst dazu. Ab zwei Antworten untereinander. Ein offenes Blatt bleibt darunter stehen. */
{const d=document.createElement('div');d.id='frg';d.innerHTML='<div class="frg-k" role="alertdialog" aria-modal="true"></div>';$('ph').appendChild(d);
 d.onclick=e=>{if(e.target===d)fragZu()};addEventListener('keydown',e=>{if(e.key==='Escape'&&d.classList.contains('on')){e.stopPropagation();fragZu()}},true)}
function fragZu(){$('frg').classList.remove('on')}
function frage(t,x,L){const K=$('frg').firstElementChild;K.innerHTML=`<b class="frg-t">${esc(t)}</b>${x?`<p>${esc(x)}</p>`:''}<div class="frg-a${L.length>1?' viele':''}"></div>`;const A=K.lastElementChild;
  const knopf=(s,f,rot)=>{const b=document.createElement('button');b.textContent=s;if(rot)b.className='rot';b.onclick=()=>{fragZu();f&&f()};return b};
  const L2=L.map(([s,f,rot])=>knopf(s,f,rot)),ab=knopf('Abbrechen');(L.length>1?[...L2,ab]:[ab,...L2]).forEach(b=>A.appendChild(b));$('frg').classList.add('on')}
function loesche(m,alle){if(alle){m.del=true;delete m.react;refresh(m);if(cur.pin===m.id){cur.pin=null;renderHead()}return}
  const el=$('cbody').querySelector(`.m[data-id="${m.id}"]`);if(el){el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.9)'}],{duration:260,easing:'ease-in'}).onfinish=()=>{cur.msgs=cur.msgs.filter(x=>x!==m);renderChat(false)}}}
function delSheet(m){frage('Nachricht löschen?','',[...(m.f===0&&!m.del&&!(window.isTmp&&isTmp(m.id))?[['Für alle löschen',()=>loesche(m,true),1]]:[]),['Für mich löschen',()=>loesche(m,false),1]])}
function chatSearch(){openSheet(`<div class="stitle">Im Chat suchen</div><div class="search glass" style="margin-top:8px">${I.search}<input id="csq" placeholder="Wort eingeben"></div><div id="csr" class="group glass" style="margin-top:10px;display:none"></div>`,()=>{
  setTimeout(()=>$('csq').focus(),300);$('csq').oninput=()=>{const q=$('csq').value.trim().toLowerCase();const R=$('csr');if(!q){R.style.display='none';return}
   const hits=cur.msgs.filter(m=>m.t&&m.t!=='sys'&&!m.del&&preview(m).toLowerCase().includes(q));R.style.display='';
   R.innerHTML=hits.map(m=>`<button class="row" data-j="${m.id}">${m.f!==undefined?av(m.f,32,false):''}<span class="tx"><b>${m.f===0?'Du':esc(U[m.f]?.fn)} · ${m.time||''}</b><span>${esc(preview(m))}</span></span></button>`).join('')||'<div class="row"><span class="tx"><span>Nichts gefunden</span></span></div>';
   R.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{closeSheet();if(gtab!==0){seg($('gseg'),0,i=>{gtab=i;renderChat(true)});gtab=0;renderChat(false)}setTimeout(()=>jump(+b.dataset.j),120)})}})}
function chatMenu(){const c=cur;
  if(c.grp){openSheet(`<div class="prof">${gav(c,72)}<b>${esc(c.name)}</b><span>${TYPES[c.type]} · ${c.mem.length} Mitglieder</span></div>
   <div class="group glass" style="margin-top:14px">${row('mInv',I.link,'','Einladungslink teilen','Wer den Link hat, kann beitreten')}${row('mAdd',I.grp,'u','Leute hinzufügen','')}${row('mMute',I.mute,'g',c.muted?'Ton wieder an':'Stummschalten','')}${row('mSet',I.edit,'b','Chat-Einstellungen','Hintergrund, Schriftgröße')}</div>
   <div class="group glass" style="margin-top:12px">${row('mRep',I.flag,'b','Gruppe melden','')}${row('mOut',I.out,'r','Gruppe verlassen','','<span class="chev">›</span>','danger')}</div>`,()=>{
     $('mInv').onclick=()=>{closeSheet();toast('Link kopiert: fahrtfrei.app/g/'+c.id)};$('mAdd').onclick=addMembers;$('mSet').onclick=chatSettings;
     $('mMute').onclick=()=>{c.muted=!c.muted;closeSheet();toast(c.muted?'Stummgeschaltet':'Ton wieder an')};$('mRep').onclick=()=>reportSheet(null,c.name);$('mOut').onclick=leaveGroup})}
  else profileSheet(c.with)}
function leaveGroup(){const c=cur;confirm2('Gruppe verlassen?','Du bekommst keine Nachrichten mehr aus „'+c.name+'“. Gespeicherte Karten und Termine bleiben bei dir.','Verlassen',()=>{C=C.filter(x=>x!==c);renderList(false);go('pList');toast('Gruppe verlassen')})}
function profileSheet(u){const p=U[u];if(!p)return;const c=C.find(x=>x.with===u);const common=C.filter(x=>x.grp&&x.mem.includes(u));
  openSheet(`<div class="prof">${av(u,80)}<b>${esc(name(u))}</b><span>${dotOf(u)[0]}${p.msg?' · '+esc(p.msg):''}${!p.on&&p.last?' · '+p.last:''}</span></div>
   ${common.length?`<div class="section">Gemeinsame Gruppen</div><div class="group glass">${common.map(g=>`<div class="row">${gav(g,32)}<span class="tx"><b>${esc(g.name)}</b><span>${TYPES[g.type]}</span></span></div>`).join('')}</div>`:''}
   <div class="group glass" style="margin-top:12px">${row('pMsg',I.user,'','Nachricht schreiben','')}${row('pMute',I.mute,'g',c&&c.muted?'Ton wieder an':'Stummschalten','')}
   ${row('pBlock',I.block,'r',p.blocked?'Nicht mehr blockieren':'Blockieren','Ihr könnt euch dann nicht mehr schreiben','<span class="chev">›</span>','danger')}${row('pRep',I.flag,'b','Melden','Geht an den Admin der App')}</div>`,()=>{
    $('pMsg').onclick=()=>startDm(u);
    $('pMute').onclick=()=>{if(c)c.muted=!c.muted;closeSheet();toast(c&&c.muted?'Stummgeschaltet':'Ton wieder an')};
    $('pBlock').onclick=()=>{if(p.blocked){p.blocked=false;closeSheet();if(cur)renderChat(false);return}
      confirm2(p.fn+' blockieren?','Ihr könnt euch nicht mehr schreiben. '+p.fn+' sieht deinen Status nicht mehr und bekommt keine Nachricht darüber.','Blockieren',()=>{p.blocked=true;if(cur)renderChat(false);toast(p.fn+' blockiert')})};
    $('pRep').onclick=()=>reportSheet(u,null)})}
function startDm(u){let c=C.find(x=>x.with===u);if(!c){c={id:'d'+u+Date.now(),with:u,unread:0,msgs:[]};C.unshift(c)}c.archived=false;renderList(false);openChat(c.id)}
function reportSheet(u,grp,m){const R=['Spam oder Betrug','Beleidigung oder Mobbing','Unangemessene Inhalte','Etwas anderes'];let pick=-1;
  openSheet(`<div class="stitle">${u!==null?esc(U[u].fn)+' melden':'Gruppe melden'}</div><div class="stext">Die Meldung geht an den Admin. ${u!==null?esc(U[u].fn)+' erfährt nicht, wer gemeldet hat.':''}${m?' Die gemeldete Nachricht wird mitgeschickt – nur diese, nicht der ganze Chat.':''}</div>
   <div class="group glass">${R.map((r,i)=>`<button class="row" data-r="${i}"><span class="tx"><b style="font-weight:500">${r}</b></span>${I.ok}</button>`).join('')}</div>
   <div class="btns"><button class="btn ghost" id="rN">Abbrechen</button><button class="btn red" id="rY" disabled style="opacity:.4">Melden</button></div>`,()=>{
    document.querySelectorAll('#sb [data-r]').forEach(b=>b.onclick=()=>{pick=+b.dataset.r;document.querySelectorAll('#sb [data-r]').forEach(x=>x.classList.toggle('sel',x===b));$('rY').disabled=false;$('rY').style.opacity=''});
    $('rN').onclick=closeSheet;
    $('rY').onclick=()=>{const t=m?preview(m):u!==null?([...cur.msgs].reverse().find(x=>x.f===u&&x.t==='text')||{text:'(Profil)'}).text:'(ganze Gruppe)';
      REPORTS.push({id:Date.now(),by:0,about:u,where:grp||cName(cur),text:t,why:R[pick],when:'gerade eben'});closeSheet();toast('Danke – die Meldung ist beim Admin')}})}
function confirm2(t,x,yes,cb){frage(t,x,[[yes,()=>{closeSheet();cb()},1]])}
function newSheet(){openSheet(`<div class="stitle">Neu</div><div class="group glass" style="margin-top:10px">${row('nD',I.user,'','Neuer Chat','Mit einer Person schreiben')}${row('nG',I.grp,'u','Neue Gruppe','Klasse, Lerngruppe, Ausbildung oder Kurs')}${row('nJ',I.link,'b','Mit Link beitreten','Einladungslink oder Code')}</div>`,()=>{
  $('nD').onclick=pickPerson;$('nG').onclick=newGroup;$('nJ').onclick=()=>{openSheet(`<div class="stitle">Mit Link beitreten</div><input class="inp" id="jl" placeholder="Link oder Code einfügen" style="margin-top:8px"><button class="btn pri" id="jGo" style="margin-top:14px">Beitreten</button>`,()=>{$('jGo').onclick=()=>{closeSheet();toast($('jl').value.trim()?'In der echten App trittst du jetzt bei':'Bitte Link einfügen')}})}})}
const people=()=>Object.keys(U).map(Number).filter(u=>u!==0&&!U[u].pend&&!U[u].ban&&!U[u].blocked);
function pickPerson(){openSheet(`<div class="stitle">Neuer Chat</div><div class="group glass" style="margin-top:10px">${people().map(u=>`<button class="row" data-u="${u}">${av(u,36)}<span class="tx"><b>${esc(name(u))}</b><span>${dotOf(u)[0]}</span></span><span class="chev">›</span></button>`).join('')}</div>`,()=>{
  document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>startDm(+b.dataset.u))})}
function newGroup(){const sel=new Set();let type='lern';
  openSheet(`<div class="stitle">Neue Gruppe</div><div class="lbl">Art</div><div class="chips" id="gTy">${Object.entries(TYPES).map(([k,v])=>`<button data-t="${k}" class="${k===type?'on':''}">${v}</button>`).join('')}</div>
   <div class="lbl">Name</div><input class="inp" id="gName" placeholder="z. B. Lerngruppe Modul 4" autocomplete="off">
   <div class="lbl">Beschreibung (freiwillig)</div><input class="inp" id="gDesc" placeholder="Worum geht es?" autocomplete="off">
   <div class="section" style="margin-top:16px">Wer soll rein?</div><div class="group glass">${people().map(u=>`<button class="row" data-u="${u}">${av(u,36)}<span class="tx"><b>${esc(name(u))}</b></span>${I.ok}</button>`).join('')}</div>
   <button class="btn pri" id="gGo" disabled style="margin-top:16px">Erstellen</button>`,()=>{
    const chk=()=>$('gGo').disabled=!($('gName').value.trim()&&sel.size);$('gName').oninput=chk;
    document.querySelectorAll('#gTy button').forEach(b=>b.onclick=()=>{type=b.dataset.t;document.querySelectorAll('#gTy button').forEach(x=>x.classList.toggle('on',x===b))});
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>{const u=+b.dataset.u;sel.has(u)?sel.delete(u):sel.add(u);b.classList.toggle('sel',sel.has(u));chk()});
    $('gGo').onclick=()=>{const c={id:'g'+Date.now(),grp:true,type,name:$('gName').value.trim(),desc:$('gDesc').value.trim(),created:new Date().toLocaleDateString('de-DE'),c:C.length+3,mem:[0,...sel],admins:[0],unread:0,
      msgs:[{d:'Heute'},{t:'sys',text:'Du hast die Gruppe erstellt'},{t:'sys',text:[...sel].map(u=>U[u].fn).join(', ')+' '+(sel.size===1?'ist':'sind')+' dabei'}]};
      c.msgs.forEach(m=>{if(!m.d)m.id=mid++});C.unshift(c);renderList(false);openChat(c.id)}})}
function addMembers(){const c=cur;const sel=new Set();const cand=people().filter(u=>!c.mem.includes(u));
  openSheet(`<div class="stitle">Leute hinzufügen</div>${cand.length?`<div class="group glass" style="margin-top:10px">${cand.map(u=>`<button class="row" data-u="${u}">${av(u,36)}<span class="tx"><b>${esc(name(u))}</b></span>${I.ok}</button>`).join('')}</div><button class="btn pri" id="aGo" style="margin-top:16px" disabled>Hinzufügen</button>`:'<div class="stext">Alle sind schon in der Gruppe.</div>'}`,()=>{
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>{const u=+b.dataset.u;sel.has(u)?sel.delete(u):sel.add(u);b.classList.toggle('sel',sel.has(u));$('aGo').disabled=!sel.size});
    const g=$('aGo');if(g)g.onclick=()=>{sel.forEach(u=>c.mem.push(u));closeSheet();push({t:'sys',text:'Du hast '+[...sel].map(u=>U[u].fn).join(', ')+' hinzugefügt'});renderChat(false)}})}
function statusSheet(){const ex=['Nie','Heute','1 Woche'];
  openSheet(`<div class="prof"><label class="press" style="cursor:pointer">${av(0,80)}<input type="file" accept="image/*" id="meImg" hidden></label><b>${esc(name(0))}</b><span style="color:var(--accent);font-weight:600">Profilbild ändern</span></div>
   <div class="section">Dein Name</div><div style="display:flex;gap:8px"><input class="inp" id="meFn" maxlength="40" placeholder="Vorname" value="${esc(me.fn)}" style="flex:1;min-width:0"><input class="inp" id="meLn" maxlength="40" placeholder="Nachname" value="${esc(me.ln||'')}" style="flex:1;min-width:0"></div>
   <div class="lbl" style="margin-top:6px">So sehen dich die anderen im Chat.</div>
   <div class="section">Status</div><div class="group glass">${['av','busy','dnd','away','off'].map(k=>`<button class="row ${me.st===k?'sel':''}" data-st="${k}"><span class="dot" style="background:${STAT[k][1]}"></span><span class="tx"><b style="font-weight:500">${STAT[k][0]}</b>${k==='dnd'?'<span>Keine Benachrichtigungen</span>':k==='off'?'<span>Andere sehen dich als offline</span>':''}</span>${I.ok}</button>`).join('')}</div>
   <div class="section">Statusnachricht</div><input class="inp" id="smsg" maxlength="60" placeholder="z. B. Lerne gerade Modul 4" value="${esc(me.msg)}">
   <div class="lbl">Löschen nach</div><div class="seg in" id="exSeg"><div class="lens"></div>${ex.map(x=>`<button>${x}</button>`).join('')}</div>
   <button class="btn ghost" style="margin-top:16px" id="sDone">Fertig</button>`,()=>{   // Privatsphäre, Aussehen, Abmelden: alles unter Einstellungen (chat-einst.js)
    document.querySelectorAll('#sb [data-st]').forEach(b=>b.onclick=()=>{me.st=b.dataset.st;document.querySelectorAll('#sb [data-st]').forEach(x=>x.classList.toggle('sel',x===b));
      const big=document.querySelector('#sb .prof .sd');if(big){big.style.background=STAT[me.st][1];big.classList.toggle('dnd',me.st==='dnd')}renderList(false)});
    seg($('exSeg'),0);document.querySelectorAll('#sb .tog').forEach(t=>t.onclick=()=>{const o=t.dataset.o;me[o]=!me[o];t.classList.toggle('on',me[o])});
    $('smsg').oninput=()=>{me.msg=$('smsg').value;renderList(false)};
    const nm=()=>{const f=$('meFn').value.trim();if(!f)return;me.fn=f;me.ln=$('meLn').value.trim();const b=document.querySelector('#sb .prof b');if(b)b.textContent=name(0);renderList(false)};
    $('meFn').oninput=nm;$('meLn').oninput=nm;
    $('meImg').onchange=e=>readImg(e.target.files[0],src=>{me.img=src;statusSheet();renderList(false)});
    $('sDone').onclick=closeSheet})}
function chatSettings(){const W=window.WALLS||[{n:'Standard'}];
  openSheet(`<div class="stitle">Aussehen und Tippen</div><div class="section">Farbe deiner Blasen</div><div class="own-sw" id="ownS">${(window.OWNC||[]).map((o,i)=>`<button class="${(prefs.bub|0)===i?'on':''}" data-o="${i}"><i style="--c:${ownCss(o)}"></i>${o.n}</button>`).join('')}</div>
   <div class="section">Hintergrund</div><div class="wp" id="wpG">${W.map((w,i)=>`<button class="${(prefs.wall|0)===i?'on':''}" data-w="${i}"><div class="wall" style="background:${window.wallCss?wallCss(i):'none'}"></div><span>${w.n}</span></button>`).join('')}</div>
   <div class="section">Schriftgröße</div><div class="seg in" id="fsS"><div class="lens"></div><button>Klein</button><button>Normal</button><button>Groß</button></div>
   <div class="section">Bedienung</div><div class="group glass">
    <div class="row"><span class="tx"><b>Enter-Taste sendet</b><span>Sonst macht Enter eine neue Zeile</span></span><span class="tog ${prefs.enter?'on':''}" data-p="enter"></span></div></div>
   <button class="btn ghost" style="margin-top:16px" id="csDone">Fertig</button>`,()=>{
   document.querySelectorAll('#ownS button').forEach(b=>b.onclick=()=>{prefs.bub=+b.dataset.o;document.querySelectorAll('#ownS button').forEach(x=>x.classList.toggle('on',x===b));window.paintOwn&&paintOwn();window.landPress&&landPress(b.querySelector('i'))});
   document.querySelectorAll('#wpG button').forEach(b=>b.onclick=()=>{prefs.wall=+b.dataset.w;document.querySelectorAll('#wpG button').forEach(x=>x.classList.toggle('on',x===b));if(cur)applyPrefs()});
   seg($('fsS'),prefs.fs,i=>{prefs.fs=i;if(cur)applyPrefs()});
   document.querySelectorAll('#sb .tog').forEach(t=>t.onclick=()=>{const k=t.dataset.p;prefs[k]=!prefs[k];t.classList.toggle('on',prefs[k])});$('csDone').onclick=closeSheet})}

/* ---------- Verwaltung (nur du: volle Kontrolle über App und Chat) ---------- */
let at=0,LOG=[],aq='',af='all';
function log(t){LOG.unshift({t,when:now()})}
const ROLE={user:'Nutzer',mod:'Moderator',admin:'Admin'};
function renderAdmin(t){at=t;const all=Object.keys(U).map(Number);
  const T=[[all.filter(u=>!U[u].pend).length,'Nutzer'],[all.filter(u=>U[u].on&&!U[u].pend&&!U[u].ban).length,'online'],[all.filter(u=>U[u].pend).length,'warten'],[REPORTS.length,'Meldungen']];
  $('tiles').innerHTML=T.map((x,i)=>`<div class="tile glass ${i>=2&&x[0]?'warn':''}"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  seg($('aseg'),t,i=>{at=i;drawAdmin(true)});drawAdmin(true)}
function drawAdmin(anim){const A=$('abody');A.innerHTML='';
  if(RULES.maint)A.insertAdjacentHTML('beforeend','<div class="banner2">Wartung ist an: Niemand außer dir kann gerade schreiben.</div>');
  if(at===0){
    A.insertAdjacentHTML('beforeend',`<div class="search glass" style="margin:4px 0 8px">${I.search}<input id="aq" placeholder="Name suchen" value="${esc(aq)}"></div>
      <div class="filt" id="af">${[['all','Alle'],['pend','Warten'],['ban','Gesperrt'],['mod','Moderatoren']].map(([k,l])=>`<button data-f="${k}" class="${af===k?'on':''}">${l}</button>`).join('')}</div>`);
    $('aq').oninput=()=>{aq=$('aq').value;const p=$('aq').selectionStart;drawAdmin(false);$('aq').focus();$('aq').selectionStart=$('aq').selectionEnd=p};
    A.querySelectorAll('#af button').forEach(b=>b.onclick=()=>{af=b.dataset.f;drawAdmin(true)});
    Object.keys(U).map(Number).filter(u=>{const p=U[u];return (!aq||name(u).toLowerCase().includes(aq.toLowerCase()))&&(af==='all'||(af==='pend'&&p.pend)||(af==='ban'&&p.ban)||(af==='mod'&&(p.role==='mod'||p.role==='admin')))})
     .sort((a,b)=>(U[b].pend?2:0)-(U[a].pend?2:0)).forEach((u,i)=>{const p=U[u];const b=document.createElement('button');b.className='urow'+(anim?' st':'');b.style.setProperty('--i',i);
      const sub=u===0?'Du · Admin der App':p.pend?'registriert '+p.joined:p.ban?'gesperrt · '+p.ban+(p.banScope==='app'?' · ganze App':' · nur Chat'):(p.on?'online':p.last)+(p.mute?' · darf nicht schreiben':'');
      b.innerHTML=`${av(u,42,!p.pend&&!p.ban)}<span class="tx"><b>${esc(name(u))}</b><span>${esc(sub)}</span></span>${p.pend?'<span class="tagx w">wartet</span>':p.ban?'<span class="tagx b">gesperrt</span>':u===0?'<span class="tagx a">Admin</span>':p.role==='mod'?'<span class="tagx a">Moderator</span>':''}`;
      if(u!==0)b.onclick=()=>userSheet(u);A.appendChild(b)});
    if(!A.querySelector('.urow'))A.insertAdjacentHTML('beforeend','<div class="empty">Niemand gefunden.</div>')}
  else if(at===1){const G=C.filter(c=>c.grp);
    A.insertAdjacentHTML('beforeend',`<div class="hint" style="margin:2px 4px 10px">Alle Gruppen der App. Inhalte liest du hier nicht – nur gemeldete Nachrichten. Steuern kannst du alles.</div>`);
    G.forEach((c,i)=>{const b=document.createElement('button');b.className='urow'+(anim?' st':'');b.style.setProperty('--i',i);
      b.innerHTML=`${gav(c,42)}<span class="tx"><b>${esc(c.name)}</b><span>${TYPES[c.type]} · ${c.mem.length} Mitglieder${c.frozen?' · nur lesen':''}</span></span>${c.frozen?'<span class="tagx b">eingefroren</span>':''}`;
      b.onclick=()=>groupAdminSheet(c);A.appendChild(b)});
    if(!G.length)A.insertAdjacentHTML('beforeend','<div class="empty">Noch keine Gruppen.</div>')}
  else if(at===2){if(!REPORTS.length){A.insertAdjacentHTML('beforeend','<div class="empty glass" style="border-radius:20px">Keine offenen Meldungen.</div>');return}
    REPORTS.forEach((r,i)=>{const d=document.createElement('div');d.className='rep glass'+(anim?' st':'');d.style.setProperty('--i',i);
      d.innerHTML=`<div class="rh"><b>${r.about!==null&&U[r.about]?esc(name(r.about)):esc(r.where)}</b> gemeldet von ${r.by===0?'dir':esc(U[r.by]?.fn)} · ${esc(r.why)}<br>in „${esc(r.where)}“ · ${r.when}</div><div class="rq">${esc(r.text)}</div>
      <div class="racts"><button class="d" data-a="del">Nachricht löschen</button>${r.about!==null&&U[r.about]?'<button class="d" data-a="ban">Nutzer sperren</button><button data-a="warn">Verwarnen</button>':''}<button data-a="ok">Erledigt</button></div>`;
      d.querySelectorAll('button').forEach(b=>b.onclick=()=>{const a=b.dataset.a;const fin=msg=>{d.classList.add('gone');setTimeout(()=>{REPORTS=REPORTS.filter(x=>x!==r);renderAdmin(2);renderList(false)},320);msg&&toast(msg)};
        if(a==='ban')userSheet(r.about,()=>fin());else if(a==='warn')warnSheet(r.about,()=>fin());else{log((a==='del'?'Gemeldete Nachricht gelöscht':'Meldung erledigt')+' ('+r.why+')');fin(a==='del'?'Nachricht gelöscht':'Meldung erledigt')}});A.appendChild(d)})}
  else{const tg=(k,t,s)=>`<div class="row"><span class="tx"><b>${t}</b>${s?`<span>${s}</span>`:''}</span><span class="tog ${RULES[k]?'on':''}" data-r="${k}"></span></div>`;
    A.insertAdjacentHTML('beforeend',`<div class="section st" style="--i:0">Wer darf rein?</div><div class="group glass st" style="--i:0">
      ${tg('approve','Neue Konten erst nach Freischaltung','Du entscheidest, wer reinkommt')}${tg('invite','Nur mit Einladungscode','Den Code gibst du in der Klasse weiter')}</div>
      <div class="codebox glass st" style="--i:1;${RULES.invite?'':'display:none'}" id="cbx"><span>Code</span><b id="code1">${RULES.code}</b><button class="pill acc" id="newCode">Neu</button></div>
      <div class="section st" style="--i:2">Was ist erlaubt?</div><div class="group glass st" style="--i:2">
      ${tg('dm','Nachrichten zu zweit','Aus: nur Gruppen')}${tg('media','Fotos und Dateien','Speicher: 1 GB frei (Gratis-Stufe)')}${tg('voice','Sprachnachrichten','')}${tg('cards','Karteikarten und Quiz teilen','')}${tg('polls','Umfragen und Termine','')}</div>
      <div class="section st" style="--i:3">Wer darf Gruppen gründen?</div><div class="seg in st" style="--i:3" id="grSeg"><div class="lens"></div><button>Alle</button><button>Moderatoren</button><button>Nur ich</button></div>
      <div class="section st" style="--i:4">Größte Datei</div><div class="seg in st" style="--i:4" id="szSeg"><div class="lens"></div><button>5 MB</button><button>10 MB</button><button>25 MB</button></div>
      <div class="section st" style="--i:5">Wortfilter</div><input class="inp st" style="--i:5" id="wf" placeholder="Verbotene Wörter, mit Komma getrennt" value="${esc(RULES.filter)}">
      <div class="hint st" style="--i:5">Nachrichten mit diesen Wörtern werden gar nicht erst verschickt.</div>
      <div class="section st" style="--i:6">Für alle</div><div class="group glass st" style="--i:6">
      ${row('aBc',I.flag,'b','Mitteilung an alle','Erscheint oben bei jedem in der App')}
      ${tg('maint','Wartung: Chat für alle pausieren','Lesen geht, schreiben nicht – außer dir')}
      ${tg('appLock','Ganze App nur für Freigeschaltete','Wer nicht freigeschaltet ist, kommt auch nicht in den Lernteil')}</div>
      <div class="section st" style="--i:7">Protokoll</div><div class="group glass st" style="--i:7">${LOG.length?LOG.slice(0,12).map(l=>`<div class="row"><span class="tx"><b style="font-weight:500">${esc(l.t)}</b><span>heute ${l.when}</span></span></div>`).join(''):'<div class="row"><span class="tx"><span>Noch keine Aktionen. Alles, was du hier entscheidest, wird mitgeschrieben.</span></span></div>'}</div>`);
    A.querySelectorAll('.tog[data-r]').forEach(t=>t.onclick=()=>{const k=t.dataset.r;RULES[k]=!RULES[k];t.classList.toggle('on',RULES[k]);log((RULES[k]?'Eingeschaltet: ':'Ausgeschaltet: ')+t.previousElementSibling.querySelector('b').textContent);if(k==='invite')$('cbx').style.display=RULES.invite?'':'none';if(k==='maint'){drawAdmin(false);toast(RULES.maint?'Chat pausiert – nur du kannst schreiben':'Chat läuft wieder')}});
    $('newCode').onclick=()=>{RULES.code='FAHRT-'+Math.random().toString(36).slice(2,6).toUpperCase();$('code1').textContent=RULES.code;log('Neuer Einladungscode');toast('Alter Code gilt nicht mehr')};
    seg($('grSeg'),RULES.groupsBy,i=>{RULES.groupsBy=i;log('Gruppen gründen: '+['Alle','Moderatoren','Nur ich'][i])});seg($('szSeg'),RULES.size,i=>RULES.size=i);
    $('wf').onchange=()=>{RULES.filter=$('wf').value;log('Wortfilter geändert')};
    $('aBc').onclick=()=>openSheet(`<div class="stitle">Mitteilung an alle</div><div class="stext">Erscheint bei allen oben in der App, bis sie sie wegtippen.</div><textarea class="inp" id="bcT" rows="3" placeholder="z. B. Morgen kein Unterricht, LEK verschoben auf Freitag"></textarea><button class="btn pri" id="bcGo" style="margin-top:14px">An alle schicken</button>`,()=>{
      $('bcGo').onclick=()=>{const t=$('bcT').value.trim();if(!t)return;closeSheet();log('Mitteilung an alle: '+t);const B=$('banner');B.innerHTML=`<span class="av" style="--s:40px;background:${COL[0]}">${I.flag.replace('<svg','<svg style="width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2"')}</span><span class="tx"><b>Mitteilung von der Verwaltung</b><span>${esc(t)}</span></span><small>jetzt</small>`;B.classList.add('on');setTimeout(()=>B.classList.remove('on'),4200);setTimeout(()=>drawAdmin(false),400)}})}}
$('aBack').onclick=()=>{renderList(false);go('pList')};
function userSheet(u,after){const p=U[u];const ds=['1 Tag','1 Woche','30 Tage','Für immer'];let dur=1,scope=0;
  const mail=(p.fn+'.'+(p.ln[0]||'')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace('ş','s')+'•••@gmail.com';
  openSheet(`<div class="prof">${av(u,76,!p.pend&&!p.ban)}<b>${esc(name(u))}</b><span>${mail}</span></div>
   <div class="group glass" style="margin-top:12px"><div class="row"><span class="tx"><b>Registriert</b></span><span class="val">${p.pend?p.joined:'02.10.2026'}</span></div>
     <div class="row"><span class="tx"><b>Gruppen</b></span><span class="val">${C.filter(c=>c.grp&&c.mem.includes(u)).length}</span></div>
     <div class="row"><span class="tx"><b>Gemeldet</b></span><span class="val">${REPORTS.filter(r=>r.about===u).length}×</span></div>
     <div class="row"><span class="tx"><b>Verwarnt</b></span><span class="val">${p.warned||0}×</span></div></div>
   ${p.pend?`<div class="btns"><button class="btn ghost" id="uNo">Ablehnen</button><button class="btn pri" id="uOk">Freischalten</button></div>`:
     p.ban?`<button class="btn pri" style="margin-top:16px" id="uUnban">Sperre aufheben</button>`:
     `<div class="section">Rolle</div><div class="seg in" id="roSeg"><div class="lens"></div><button>Nutzer</button><button>Moderator</button><button>Admin</button></div>
      <div class="hint">Moderatoren dürfen Meldungen bearbeiten und Nutzer verwarnen – aber nicht sperren oder löschen.</div>
      <div class="group glass" style="margin-top:10px">${row('uWarn',I.flag,'b','Verwarnen','Nachricht von der Verwaltung an '+esc(p.fn))}
       <div class="row"><span class="tx"><b>Darf nicht mehr schreiben</b><span>Liest weiter mit, kann aber nichts schicken</span></span><span class="tog ${p.mute?'on':''}" id="uMute"></span></div></div>
      <div class="section">Sperren</div><div class="seg in" id="durSeg"><div class="lens"></div>${ds.map(x=>`<button>${x}</button>`).join('')}</div>
      <div class="lbl">Gilt für</div><div class="seg in" id="scSeg"><div class="lens"></div><button>Nur Chat</button><button>Ganze App</button></div>
      <input class="inp" id="why" style="margin-top:10px" placeholder="Grund (sieht ${esc(p.fn)})"><button class="btn red" style="margin-top:12px" id="uBan">${esc(p.fn)} sperren</button>
      <div class="hint">„Ganze App“: Beim Öffnen fragt die App den Server. Ist kein Internet da, bleibt der Lernteil höchstens 3 Tage nutzbar.</div>`}
   <button class="link" style="width:100%;color:#e25555" id="uDel">Konto löschen</button><div class="hint" style="text-align:center">Private Nachrichten von ${esc(p.fn)} kannst du nicht lesen.</div>`,()=>{
    if($('uOk'))$('uOk').onclick=()=>{p.pend=false;p.st='av';p.on=true;p.week=0;log(name(u)+' freigeschaltet');closeSheet();renderAdmin(at);renderList(false);toast(p.fn+' ist freigeschaltet')};
    if($('uNo'))$('uNo').onclick=()=>{log(name(u)+' abgelehnt');delete U[u];closeSheet();renderAdmin(at);renderList(false);toast('Anfrage abgelehnt')};
    if($('uUnban'))$('uUnban').onclick=()=>{p.ban=false;p.st='av';log('Sperre von '+name(u)+' aufgehoben');closeSheet();renderAdmin(at);toast('Sperre aufgehoben')};
    if($('roSeg'))seg($('roSeg'),['user','mod','admin'].indexOf(p.role||'user'),i=>{p.role=['user','mod','admin'][i];log(name(u)+' ist jetzt '+ROLE[p.role]);toast(p.fn+' ist jetzt '+ROLE[p.role])});
    if($('uWarn'))$('uWarn').onclick=()=>warnSheet(u);
    if($('uMute'))$('uMute').onclick=()=>{p.mute=!p.mute;$('uMute').classList.toggle('on',p.mute);log(name(u)+(p.mute?' darf nicht mehr schreiben':' darf wieder schreiben'))};
    if($('durSeg'))seg($('durSeg'),dur,i=>dur=i);if($('scSeg'))seg($('scSeg'),0,i=>scope=i);
    if($('uBan'))$('uBan').onclick=()=>{p.ban=ds[dur]+($('why').value.trim()?' · '+$('why').value.trim():'');p.banScope=scope?'app':'chat';p.on=false;log(name(u)+' gesperrt: '+ds[dur]+(scope?', ganze App':', nur Chat'));closeSheet();renderAdmin(at);renderList(false);toast(p.fn+' ist gesperrt ('+ds[dur]+')');after&&after()};
    $('uDel').onclick=()=>confirm2(name(u)+' löschen?','Konto, Profilbild und alle Nachrichten von '+p.fn+' werden gelöscht. Das geht nicht rückgängig.','Löschen',()=>{log('Konto gelöscht: '+name(u));delete U[u];C.forEach(c=>{if(c.mem)c.mem=c.mem.filter(x=>x!==u)});C=C.filter(c=>c.with!==u);REPORTS=REPORTS.filter(r=>r.about!==u);renderAdmin(at);renderList(false);toast('Konto gelöscht')})})}
function warnSheet(u,after){const p=U[u];openSheet(`<div class="stitle">${esc(p.fn)} verwarnen</div><div class="stext">${esc(p.fn)} bekommt eine Nachricht von der Verwaltung. Nach 3 Verwarnungen schlägt dir die App eine Sperre vor.</div>
  <textarea class="inp" id="wT" rows="3">Bitte halte dich an die Regeln der Gruppe. Beim nächsten Mal folgt eine Sperre.</textarea><button class="btn pri" id="wGo" style="margin-top:14px">Verwarnung schicken</button>`,()=>{
  $('wGo').onclick=()=>{p.warned=(p.warned||0)+1;log(name(u)+' verwarnt ('+p.warned+'×)');closeSheet();toast(p.fn+' wurde verwarnt');if(p.warned>=3)setTimeout(()=>toast('Schon '+p.warned+' Verwarnungen – Sperre?'),2700);after&&after()}})}
function groupAdminSheet(c){openSheet(`<div class="prof">${gav(c,72)}<b>${esc(c.name)}</b><span>${TYPES[c.type]} · ${c.mem.length} Mitglieder · erstellt ${c.created||'heute'}</span></div>
  <div class="group glass" style="margin-top:12px">
   <div class="row"><span class="tx"><b>Einfrieren (nur lesen)</b><span>Keiner kann mehr schreiben, alles bleibt sichtbar</span></span><span class="tog ${c.frozen?'on':''}" id="gFr"></span></div>
   ${row('gOwn',I.star,'b','Gruppen-Admins festlegen',c.admins.map(u=>U[u]?.fn).filter(Boolean).join(', '))}
   ${row('gLink',I.link,'','Einladungslink zurücksetzen','Der alte Link geht dann nicht mehr')}</div>
  <div class="group glass" style="margin-top:12px">${row('gDel',I.trash,'r','Gruppe löschen','Für alle Mitglieder, mit allen Nachrichten','<span class="chev">›</span>','danger')}</div>`,()=>{
  $('gFr').onclick=()=>{c.frozen=!c.frozen;$('gFr').classList.toggle('on',c.frozen);log(c.name+(c.frozen?' eingefroren':' aufgetaut'));drawAdmin(false)};
  $('gLink').onclick=()=>{log('Einladungslink von '+c.name+' erneuert');toast('Neuer Link – der alte gilt nicht mehr')};
  $('gOwn').onclick=()=>openSheet(`<div class="stitle">Gruppen-Admins</div><div class="group glass" style="margin-top:10px">${c.mem.filter(u=>U[u]).map(u=>`<button class="row ${c.admins.includes(u)?'sel':''}" data-u="${u}">${av(u,34)}<span class="tx"><b>${esc(name(u))}</b></span>${I.ok}</button>`).join('')}</div><button class="btn pri" id="goOk" style="margin-top:14px">Fertig</button>`,()=>{
    document.querySelectorAll('#sb [data-u]').forEach(b=>b.onclick=()=>{const u=+b.dataset.u;c.admins.includes(u)?c.admins=c.admins.filter(x=>x!==u):c.admins.push(u);b.classList.toggle('sel')});$('goOk').onclick=()=>{log('Gruppen-Admins von '+c.name+' geändert');closeSheet();drawAdmin(false)}});
  $('gDel').onclick=()=>confirm2('„'+c.name+'“ löschen?','Die Gruppe und alle Nachrichten verschwinden für alle '+c.mem.length+' Mitglieder. Gespeicherte Karten bleiben bei den Leuten.','Löschen',()=>{C=C.filter(x=>x!==c);log('Gruppe gelöscht: '+c.name);renderAdmin(1);renderList(false);toast('Gruppe gelöscht')})})}

/* ---------- Einstellungen (wie bei WhatsApp, plus Lernen) ---------- */
let SET,SP=['main'];
function initSet(){SET={lastSeen:'Alle',photo:'Alle',about:'Alle',groupsAdd:'Alle',disappear:'Aus',lock:false,lockAfter:'Sofort',theme:'Automatisch',gallery:true,voiceSeq:true,cardsTo:'Eigener Stapel „Aus Chats“',
  notif:true,nTone:'Glocke',nVib:true,nPrev:true,gNotif:true,reacts:true,mention:true,quiet:false,quietT:'22:00 – 07:00',focusDnd:true,nudge:true,quizFrom:'Alle aus meinen Gruppen',
  wifi:{Fotos:true,Sprachnachrichten:true,Dateien:true},mob:{Fotos:false,Sprachnachrichten:true,Dateien:false},quality:'Normal',saver:false,
  bk:{last:'Gestern, 02:14',size:'38,4 MB',freq:'Täglich',net:'Nur WLAN',media:true,enc:false,acct:'Dein Google-Konto'}}}
const SIC={pr:['linear-gradient(180deg,#5cc6e8,#2f95c4)','<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'],
 ch:['linear-gradient(180deg,#4fd0a6,#1e9e78)','<svg viewBox="0 0 24 24"><path d="M5 17.5V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H9l-4 3.5z"/></svg>'],
 bk:['linear-gradient(180deg,#5b8cff,#3d6ff5)','<svg viewBox="0 0 24 24"><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8z"/><path d="M12 11v6M9.5 13.5L12 11l2.5 2.5"/></svg>'],
 no:['linear-gradient(180deg,#e88b6a,#c9603f)','<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/></svg>'],
 da:['linear-gradient(180deg,#7bc96f,#4c9a40)','<svg viewBox="0 0 24 24"><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/></svg>'],
 le:['linear-gradient(180deg,#a98bf2,#7a5bd6)','<svg viewBox="0 0 24 24"><path d="M4 6.5L12 3l8 3.5-8 3.5z"/><path d="M7 8.5V14c0 1.5 2.2 3 5 3s5-1.5 5-3V8.5M20 6.5V12"/></svg>'],
 he:['linear-gradient(180deg,#9aa6bd,#6d7a93)','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1V14M12 17v.2"/></svg>'],
 ko:['linear-gradient(180deg,#f2b25c,#d9822b)','<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>'],
 in:['linear-gradient(180deg,#f08aa6,#d6577c)','<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>']};
const TITLE={main:'Einstellungen',konto:'Konto',privacy:'Datenschutz',chats:'Chats',backup:'Chat-Backup',notif:'Benachrichtigungen',data:'Speicher und Daten',storage:'Speicher verwalten',learn:'Lernen im Chat',help:'Hilfe',blocked:'Blockiert'};
const ALL3=['Alle','Meine Gruppen','Niemand'];
function PAGES(k){const blockedN=Object.values(U).filter(p=>p.blocked).length;switch(k){
 case 'main':return [{html:`<button class="me glass press" id="spMe">${av(0,58)}<span class="tx"><b>${esc(name(0))}</b><span>${me.msg?esc(me.msg):'Status festlegen'}</span></span><span class="chev">›</span></button>`},
   {items:[['link','konto','Konto','E-Mail, Konto löschen, deine Daten','ko'],['link','privacy','Datenschutz','Online, Profilbild, blockieren, App-Sperre','pr'],['link','chats','Chats','Design, Hintergrund, Schrift, Verlauf','ch'],['link','backup','Chat-Backup','Zuletzt: '+SET.bk.last,'bk']]},
   {items:[['link','notif','Benachrichtigungen','Töne, Ruhezeiten, Lernzeit','no'],['link','data','Speicher und Daten','Automatisch laden, Speicher verwalten','da'],['link','learn','Lernen im Chat','Karten speichern, Quiz, gemeinsam lernen','le']]},
   {items:[['link','help','Hilfe','Kontakt, Datenschutzerklärung, App-Info','he'],['act','invite','Freunde einladen','Link zur App teilen','in']]},
   {items:[['act','logout','Abmelden','','',true]]}];
 case 'konto':return [{items:[['info','E-Mail-Adresse',$('mail').value||'test@…'],['act','mailchg','E-Mail-Adresse ändern','Neuer Code an die neue Adresse']]},
   {items:[['act','export','Meine Daten anfordern','Alles, was der Server über dich hat, als Datei'],['act','delacc','Konto löschen','Löscht Konto, Profil und Nachrichten','',true]]},
   {foot:'Karteikarten, Lernstand und Kalender liegen auf deinem Handy, nicht auf dem Server. Sie bleiben, auch wenn du dein Konto löschst.'}];
 case 'privacy':return [{h:'Wer sieht meine persönlichen Infos',items:[['choice','lastSeen','Zuletzt online und online',ALL3],['choice','photo','Profilbild',ALL3],['choice','about','Statusnachricht',ALL3],['tog',null,'Lesebestätigungen','Aus: Du siehst auch bei anderen keine blauen Haken','receipts']]},
   {h:'Nachrichten',items:[['choice','disappear','Selbstlöschende Nachrichten',['Aus','24 Stunden','7 Tage','90 Tage'],'Standard für neue Chats'],['choice','groupsAdd','Wer darf mich zu Gruppen hinzufügen',['Alle','Meine Gruppen','Niemand – nur mit Einladung']]]},
   {h:'Schutz',items:[['link','blocked','Blockiert',blockedN?blockedN+' Person'+(blockedN>1?'en':''):'Niemand'],['tog','lock','App-Sperre','Fingerabdruck oder Handy-PIN beim Öffnen des Chats'],...(SET.lock?[['choice','lockAfter','Sperren nach',['Sofort','1 Minute','30 Minuten']]]:[])]},
   {foot:'„Meine Gruppen“ heißt: nur Leute, mit denen du in einer Gruppe bist. Den Admin der App betrifft das nicht – er sieht aber nie deine privaten Nachrichten.'}];
 case 'blocked':{const b=Object.keys(U).map(Number).filter(u=>U[u].blocked);return [{items:b.length?b.map(u=>['user',u]):[['info','Niemand blockiert','']]},{foot:'Blockierte können dir nicht schreiben und sehen deinen Status nicht. Tippen hebt die Blockierung auf.'}]}
 case 'chats':return [{h:'Anzeige',items:[['choice','theme','Design',['Automatisch','Hell','Dunkel']],['act','wall','Hintergrund und Schriftgröße',((window.WALLS||[])[prefs.wall|0]||{n:'Standard'}).n+' · '+['Klein','Normal','Groß'][prefs.fs]]]},
   {h:'Chat-Einstellungen',items:[['tog',null,'Enter-Taste sendet','','enter'],['tog','gallery','Fotos in der Galerie zeigen','Bilder aus Chats landen auch in deiner Galerie'],['tog','voiceSeq','Sprachnachrichten nacheinander abspielen','']]},
   {h:'Verlauf',items:[['link','backup','Chat-Backup','Zuletzt: '+SET.bk.last],['act','exportChat','Chat exportieren','Ein Chat als Textdatei, mit oder ohne Fotos'],['act','archAll','Alle Chats archivieren',''],['act','clearAll','Alle Chats leeren','Nachrichten weg, Gruppen bleiben','',true]]}];
 case 'backup':{const b=SET.bk;return [{html:`<div class="bkc glass"><div class="bki">${SIC.bk[1]}</div><div class="bkt"><b>Letzte Sicherung</b><span id="bkL">${b.last} · ${b.size}</span></div>
     <div class="bkp" id="bkP"><i id="bkF"></i></div><div class="bks" id="bkS">Sichert deine Chats, Fotos und Sprachnachrichten in <b>deinem eigenen</b> Google Drive. Weder der Admin noch 2Elo Interactive können sie lesen.</div>
     <button class="btn pri" id="bkGo">Jetzt sichern</button></div>`},
   {h:'Einstellungen',items:[['info','Google-Konto',b.acct],['choice','bk.freq','Automatisch sichern',['Nie','Täglich','Wöchentlich','Monatlich','Nur wenn ich auf „Sichern“ tippe']],['choice','bk.net','Sichern über',['Nur WLAN','WLAN und mobile Daten']],['tog','bk.media','Fotos und Sprachnachrichten einschließen','Ohne: kleiner und schneller'],['tog','bk.enc','Verschlüsselte Sicherung','Nur mit deinem Passwort lesbar – vergisst du es, ist die Sicherung weg']]},
   {h:'Was steckt drin',items:[['info','Chats und Gruppen','✓'],['info','Fotos, Dateien, Sprachnachrichten',b.media?'✓':'–'],['info','Deine Karteikarten, Lernstand, Kalender','✓'],['info','Einstellungen','✓']]},
   {items:[['act','bkLocal','Sicherung als Datei speichern','Zum Beispiel auf einen USB-Stick oder PC'],['act','restore','Aus Sicherung wiederherstellen','Neues Handy: nach dem Anmelden fragt die App automatisch']]},
   {foot:'Zusätzlich sichert der Server selbst jede Woche (das richtet der Admin ein). Dein Backup ist für dich: Handy weg, neues Handy, Konto gewechselt.'}]}
 case 'notif':return [{items:[['tog','notif','Benachrichtigungen','Alles an oder aus']]},
   {h:'Nachrichten',items:[['choice','nTone','Ton',['Glocke','Pfiff','Signalhorn','Leise Note','Kein Ton']],['tog','nVib','Vibration',''],['tog','nPrev','Text in der Benachrichtigung zeigen','Aus: nur „Neue Nachricht“']]},
   {h:'Gruppen',items:[['tog','gNotif','Gruppen-Benachrichtigungen',''],['tog','mention','Wenn mich jemand erwähnt, immer melden','Auch wenn die Gruppe stumm ist'],['tog','reacts','Reaktionen melden','„Lena hat mit ❤️ reagiert“']]},
   {h:'Ruhe',items:[['tog','quiet','Ruhezeiten','Nachts keine Töne'],...(SET.quiet?[['choice','quietT','Zeit',['21:00 – 06:00','22:00 – 07:00','23:00 – 08:00']]]:[]),['tog','focusDnd','Beim Lernen nicht stören','Während „Gemeinsam lernen“ oder Üben keine Töne'],['tog','nudge','Lern-Anstupser der Gruppe','„Lena hat heute schon 20 Min gelernt“']]}];
 case 'data':{const dl=o=>Object.keys(o).filter(k=>o[k]).join(', ')||'Nichts';return [{items:[['link','storage','Speicher verwalten','124 MB auf dem Handy']]},
   {h:'Automatisch herunterladen',items:[['multi','wifi','Im WLAN',dl(SET.wifi)],['multi','mob','Mit mobilen Daten',dl(SET.mob)]]},
   {h:'Senden',items:[['choice','quality','Foto-Qualität',['Normal','HD']],['tog','saver','Datensparmodus','Weniger Daten bei Sprachnachrichten und Fotos']]}]}
 case 'storage':return [{html:`<div class="stor glass"><div class="sbar"><i style="flex:62;background:#5b8cff"></i><i style="flex:21;background:#34c77b"></i><i style="flex:11;background:#f2b25c"></i><i style="flex:6;background:#a98bf2"></i><i style="flex:76;background:rgba(var(--fg),.08)"></i></div>
     <div class="slg"><span><i style="background:#5b8cff"></i>Fotos 62 MB</span><span><i style="background:#34c77b"></i>Sprache 21 MB</span><span><i style="background:#f2b25c"></i>Dateien 11 MB</span><span><i style="background:#a98bf2"></i>Karten 6 MB</span></div></div>`},
   {h:'Nach Chat',items:C.map(c=>['chatsize',c])},{foot:'Antippen = alles von diesem Chat vom Handy löschen. Nachrichten bleiben auf dem Server und im Chat sichtbar, Fotos laden bei Bedarf neu.'}];
 case 'learn':return [{h:'Karteikarten aus Chats',items:[['choice','cardsTo','Gespeicherte Karten landen in',['Eigener Stapel „Aus Chats“','Im ursprünglichen Stapel','Jedes Mal fragen']]]},
   {h:'Gemeinsam',items:[['choice','quizFrom','Quiz-Einladungen von',['Alle aus meinen Gruppen','Nur meine Lerngruppen','Niemand']],['tog',null,'Lernzeit in Gruppen zeigen','„Gelernt diese Woche“','learn'],['tog','focusDnd','Beim gemeinsamen Lernen „Lernt gerade“ zeigen','']]}];
 case 'help':return [{items:[['act','contact','Hilfe und Kontakt','2elo.interactive@gmail.com'],['act','dse','Datenschutzerklärung',''],['act','terms','Nutzungsbedingungen und Regeln','']]},{items:[['info','App','Fahrt frei 0.6 · Vorschau'],['info','Von','2Elo Interactive'],['info','Kosten','Kostenlos, ohne Werbung, ohne Tracking']]}];}}
function getS(k){return k.split('.').reduce((o,x)=>o[x],SET)}
function setS(k,v){const p=k.split('.');const l=p.pop();p.reduce((o,x)=>o[x],SET)[l]=v}
/* setVon='app': aus den Einstellungen der App geöffnet – Zurück führt dorthin, nicht in die Chat-Liste. setY: Scroll-Stelle je Seite */
const setY={};function openSet(page,push=true){const da=$('sTitle').dataset.p;if(da&&shown==='pSet')setY[da]=$('setScroll').scrollTop;$('sTitle').dataset.p=page;if(push){if(page==='main')SP=['main'];else SP.push(page)}
  $('sTitle').textContent=TITLE[page];$('sBack').textContent='‹ '+(SP.length>1?TITLE[SP[SP.length-2]]:window.setVon==='app'?'Einstellungen':'Chats');drawSet(page);$('setScroll').scrollTop=push?0:setY[page]||0;if(shown!=='pSet')go('pSet')}
$('sBack').onclick=()=>{if(SP.length>1){SP.pop();const B=$('sbody');B.animate([{transform:'translateX(-30px)',opacity:.3},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});openSet(SP[SP.length-1],false)}else{const l=()=>{renderList(false);go('pList')};if(window.setVon==='app'&&window.Android&&Android.close){window.setVon='';Android.close();setTimeout(l,500)}else l()}};
$('setBtn').onclick=()=>{window.setVon='';openSet('main')};
function drawSet(page){const B=$('sbody');let k=0,h='';
  PAGES(page).forEach(s=>{if(s.html){h+=`<div class="st" style="--i:${k++}">${s.html}</div>`;return}
    if(s.foot){h+=`<div class="hint st" style="--i:${k++};margin:10px 6px">${s.foot}</div>`;return}
    if(s.h)h+=`<div class="section st" style="--i:${k}">${s.h}</div>`;
    h+=`<div class="group glass st" style="--i:${k++};margin-bottom:12px">`+s.items.map((it,j)=>setRow(it,j)).join('')+'</div>'});
  B.innerHTML=h;
  B.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{B.animate([{transform:'translateX(30px)',opacity:.3},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});openSet(b.dataset.go)});
  B.querySelectorAll('[data-tg]').forEach(t=>t.onclick=()=>{const k=t.dataset.tg;setS(k,!getS(k));t.classList.toggle('on',getS(k));if(['lock','quiet','bk.media'].includes(k))setTimeout(()=>drawSet(page),250)});
  B.querySelectorAll('[data-me]').forEach(t=>t.onclick=()=>{const k=t.dataset.me;if(k==='enter')prefs.enter=!prefs.enter;else me[k]=!me[k];t.classList.toggle('on',k==='enter'?prefs.enter:me[k])});
  B.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>choose(b.dataset.ch,JSON.parse(b.dataset.o),b.querySelector('b').textContent,page));
  B.querySelectorAll('[data-mu]').forEach(b=>b.onclick=()=>multi(b.dataset.mu,b.querySelector('b').textContent,page));
  B.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>setAct(b.dataset.act,page));
  B.querySelectorAll('[data-ub]').forEach(b=>b.onclick=()=>{U[+b.dataset.ub].blocked=false;toast(U[+b.dataset.ub].fn+' ist nicht mehr blockiert');drawSet(page)});
  B.querySelectorAll('[data-cs]').forEach(b=>b.onclick=()=>{b.querySelector('.val').textContent='0 MB';toast('Platz frei gemacht')});
  if($('spMe'))$('spMe').onclick=statusSheet;
  if($('bkGo'))$('bkGo').onclick=runBackup}
function ico(k){return k&&SIC[k]?`<span class="ic" style="background:${SIC[k][0]}">${SIC[k][1]}</span>`:''}
function setRow(it){const [t,a,b,c,d,e]=it;
  switch(t){
  case 'link':return `<button class="row" data-go="${a}">${ico(d)}<span class="tx"><b>${b}</b>${c?`<span>${esc(c)}</span>`:''}</span><span class="chev">›</span></button>`;
  case 'act':return `<button class="row ${e?'danger':''}" data-act="${a}">${ico(d)}<span class="tx"><b ${e?'style="color:#e25555"':''}>${b}</b>${c?`<span>${esc(c)}</span>`:''}</span>${e?'':'<span class="chev">›</span>'}</button>`;
  case 'tog':{const on=a?getS(a):(d==='enter'?prefs.enter:me[d]);return `<div class="row"><span class="tx"><b>${b}</b>${c?`<span>${c}</span>`:''}</span><span class="tog ${on?'on':''}" ${a?`data-tg="${a}"`:`data-me="${d}"`}></span></div>`}
  case 'choice':return `<button class="row" data-ch="${a}" data-o='${esc(JSON.stringify(c))}'><span class="tx"><b>${b}</b>${d?`<span>${d}</span>`:''}</span><span class="val">${esc(getS(a))}</span><span class="chev">›</span></button>`;
  case 'multi':return `<button class="row" data-mu="${a}"><span class="tx"><b>${b}</b><span>${esc(c)}</span></span><span class="chev">›</span></button>`;
  case 'info':return `<div class="row"><span class="tx"><b style="font-weight:500">${b}</b></span><span class="val">${esc(c)}</span></div>`;
  case 'user':return `<button class="row" data-ub="${a}">${av(a,36,false)}<span class="tx"><b>${esc(name(a))}</b><span>Tippen zum Entsperren</span></span></button>`;
  case 'chatsize':{const mb=[38,24,17,9,4,2][C.indexOf(a)%6];return `<button class="row" data-cs="${a.id}">${cAv(a,36)}<span class="tx"><b>${esc(cName(a))}</b></span><span class="val">${mb} MB</span></button>`}}
  return ''}
function choose(k,opts,title,page){openSheet(`<div class="stitle">${esc(title)}</div><div class="group glass" style="margin-top:10px">${opts.map(o=>`<button class="row ${getS(k)===o?'sel':''}" data-v="${esc(o)}"><span class="tx"><b style="font-weight:500">${esc(o)}</b></span>${I.ok}</button>`).join('')}</div>`,()=>{
  document.querySelectorAll('#sb [data-v]').forEach(b=>b.onclick=()=>{setS(k,b.dataset.v);document.querySelectorAll('#sb [data-v]').forEach(x=>x.classList.toggle('sel',x===b));
    if(k==='theme')document.body.dataset.theme=b.dataset.v==='Hell'?'':b.dataset.v==='Dunkel'?'dark':document.body.dataset.theme;setTimeout(()=>{closeSheet();drawSet(page)},260)})})}
function multi(k,title,page){const o=SET[k];openSheet(`<div class="stitle">${esc(title)}</div><div class="group glass" style="margin-top:10px">${Object.keys(o).map(x=>`<div class="row"><span class="tx"><b style="font-weight:500">${x}</b></span><span class="tog ${o[x]?'on':''}" data-x="${x}"></span></div>`).join('')}</div><button class="btn ghost" id="muOk" style="margin-top:14px">Fertig</button>`,()=>{
  document.querySelectorAll('#sb [data-x]').forEach(t=>t.onclick=()=>{o[t.dataset.x]=!o[t.dataset.x];t.classList.toggle('on',o[t.dataset.x])});$('muOk').onclick=()=>{closeSheet();drawSet(page)}})}
let bkRun=false;
function runBackup(){if(bkRun)return;bkRun=true;const F=$('bkF'),S=$('bkS'),G=$('bkGo');G.disabled=true;G.textContent='Wird gesichert …';$('bkP').classList.add('on');
  const steps=[[0,'Chats werden zusammengepackt …'],[.25,'Karteikarten und Lernstand …'],[.45,SET.bk.media?'Fotos und Sprachnachrichten werden hochgeladen …':'Wird hochgeladen …'],[.9,'Wird geprüft …']];let p=0;
  const iv=setInterval(()=>{p=Math.min(1,p+.02+Math.random()*.02);F.style.width=p*100+'%';const s=[...steps].reverse().find(x=>p>=x[0]);if(S&&s)S.textContent=s[1]+' '+Math.round(p*100)+' %';
    if(p>=1){clearInterval(iv);bkRun=false;SET.bk.last='Heute, '+now();SET.bk.size=SET.bk.media?'38,6 MB':'4,1 MB';$('bkL').textContent=SET.bk.last+' · '+SET.bk.size;S.innerHTML='✓ Fertig. Deine Sicherung liegt in deinem Google Drive.';G.disabled=false;G.textContent='Jetzt sichern';
      setTimeout(()=>$('bkP')&&$('bkP').classList.remove('on'),900)}},80)}
function setAct(a,page){const say=t=>toast(t);switch(a){
  case 'logout':return confirm2('Abmelden?','Deine Chats bleiben auf dem Server. Deine Karten und dein Lernstand bleiben auf dem Handy.','Abmelden',()=>{registered=false;home();go('pHome')});
  case 'invite':navigator.clipboard?.writeText('https://fahrtfrei.app').catch(()=>{});return say('Link zur App kopiert');
  case 'mailchg':return openSheet(`<div class="stitle">E-Mail-Adresse ändern</div><input class="inp" id="nm" placeholder="Neue E-Mail-Adresse" style="margin-top:8px"><button class="btn pri" id="nmGo" style="margin-top:14px">Code schicken</button>`,()=>{$('nmGo').onclick=()=>{closeSheet();say('In der echten App kommt jetzt ein Code an die neue Adresse')}});
  case 'export':return say('Wird vorbereitet – du bekommst die Datei in ein paar Minuten');
  case 'delacc':return confirm2('Konto wirklich löschen?','Dein Konto, Profilbild und deine Nachrichten werden vom Server gelöscht. Karten und Lernstand auf dem Handy bleiben. Das geht nicht rückgängig.','Löschen',()=>say('In der echten App wäre dein Konto jetzt gelöscht'));
  case 'wall':return chatSettings();
  case 'exportChat':return say('Chat auswählen → als Textdatei teilen');
  case 'archAll':C.forEach(c=>c.archived=true);renderList(false);return say('Alle Chats archiviert');
  case 'clearAll':return confirm2('Alle Chats leeren?','Alle Nachrichten verschwinden von deinem Handy. Gruppen und Mitglieder bleiben.','Leeren',()=>{C.forEach(c=>c.msgs=c.msgs.filter(m=>m.t==='sys'||m.d));say('Alle Chats geleert')});
  case 'bkLocal':return say('Datei „FahrtFrei-Sicherung.zip“ wird gespeichert');
  case 'restore':return confirm2('Wiederherstellen?','Ersetzt deine Chats auf diesem Handy durch die Sicherung vom '+SET.bk.last+'.','Wiederherstellen',()=>say('Wiederhergestellt'));
  case 'contact':return say('Öffnet eine Mail an 2elo.interactive@gmail.com');
  default:return say('Kommt mit dem Einbau in die App')}}

/* ---------- Leben in der Vorschau (die anderen antworten) ---------- */
/* In der Gruppe mit Bild und Name der Person, zu zweit nur die Punkte; bei einer Aufnahme ein Mikrofon */
function showTyping(on){const B=$('cbody'),alt=B.querySelector('.typing'),L=on&&shown==='pChat'&&cur&&gtab===0?tipp(cur):[];
  const art=u=>window.tippArt?tippArt(cur,u):'t',sig=L.map(u=>u+art(u)).join();if(alt&&alt.dataset.s===sig)return;
  const unten=B.scrollHeight-B.scrollTop-B.clientHeight<160;if(!L.length){alt&&alt.remove();return}
  const t=alt||document.createElement('div');t.className='typing';t.dataset.s=sig;const auf=L.length===1&&art(L[0])==='a';
  t.innerHTML=(cur.grp?`<span class="tpa">${L.slice(0,3).map(u=>av(u,28,false)).join('')}</span>`:'')+`<span class="tpc">${cur.grp?`<span class="from" style="color:${L.length>1?'var(--muted)':NCOL[(U[L[0]]?.c||6)%NCOL.length]}">${esc(L.length>2?L.length+' Personen':L.map(u=>U[u]?.fn||'?').join(', '))}</span>`:''}<span class="tpb${auf?' auf':''}">${auf?I.mic:'<i></i><i></i><i></i>'}</span></span>`;
  if(!alt)B.appendChild(t);if(unten)scrollEnd(true)}
async function otherTypes(cid,u,ms,m){typingIn={c:cid,u};if(cur&&cur.id===cid){renderHead(u);showTyping(true)}renderListIfShown();await wait(ms);typingIn=null;
  if(cur&&cur.id===cid&&shown==='pChat'){showTyping(false);renderHead()}incoming(cid,{f:u,time:now(),...m})}
function renderListIfShown(){if(shown==='pList')renderList(false)}
function incoming(cid,m){const c=chatOf(cid);if(!c)return;
  if(cur===c&&shown==='pChat'){push(m,c);c.msgs.filter(x=>x.f===0&&x.r!==undefined&&x.r<2).forEach(x=>{x.r=2;refresh(x)})}
  else{m.id=mid++;c.msgs.push(m);c.unread=(c.unread||0)+1;if(!c.muted)banner(c,m);renderListIfShown();home();if(cur)bkCount()}}
let lenaBusy=false;function maybeLenaTypes(){}
function react2(m){const c=cur;if(!c||window.LIVE)return;
  if(!c.grp&&c.with===1&&!lenaBusy){lenaBusy=true;setTimeout(()=>{const rep=m.t==='card'||m.t==='deck'?'Danke, hab ich gespeichert! 📚':m.t==='voice'?'Hab’s mir angehört 👍':m.t==='poll'?'Hab abgestimmt!':m.t==='quiz'?'Bin dabei!':'Klingt gut, bis später! 😊';
      otherTypes(c.id,1,1700,{t:'text',text:rep}).then(()=>{lenaBusy=false;if(m.t==='text'&&!m.react){m.react={'👍':[1]};refresh(m)}})},1300)}
  if(c.grp){if(m.t==='poll')[[1,1800],[4,3200],[3,4600]].forEach(([u,t],k)=>setTimeout(()=>{if(!c.mem.includes(u))return;const o=m.poll.opts[k%m.poll.opts.length];o.v.push(u);if(cur===c)refresh(m)},t));
    if(m.t==='quiz')setTimeout(()=>{m.quiz.res[1]=Math.max(1,m.quiz.cards.length-1);if(cur===c)refresh(m);incoming(c.id,{f:1,t:'text',text:'Geschafft – '+m.quiz.res[1]+'/'+m.quiz.cards.length+' 💪 Wer schlägt das?'})},4200);
    if(m.t==='event')setTimeout(()=>{m.ev.rsvp.yes.push(1);m.ev.rsvp.maybe.push(3);if(cur===c)refresh(m)},2600);
    if(m.t==='focus')setTimeout(()=>{m.focus.who.push(1);U[1].focusing=true;if(cur===c){refresh(m);renderHead()}},2400);
    if(m.t==='text'&&c.id==='g1'&&!c._timDone&&(c._timDone=1))setTimeout(()=>otherTypes(c.id,4,1600,{t:'text',text:'👍',reply:m.id}),1500);
    if(m.t==='card'||m.t==='deck')setTimeout(()=>{m.react={'🙏':[1,3]};if(cur===c)refresh(m)},2200)}}
let bT=null;function banner(c,m){const B=$('banner');B.innerHTML=`${cAv(c,40)}<span class="tx"><b>${esc(cName(c))}</b><span>${c.grp?esc(U[m.f]?.fn)+': ':''}${esc(preview(m))}</span></span><small>jetzt</small>`;
  B.classList.add('on');clearTimeout(bT);bT=setTimeout(()=>B.classList.remove('on'),3800);B.onclick=()=>{B.classList.remove('on');openChat(c.id)}}

/* ---------- Kleinkram ---------- */
function seg(el,i,cb){const bs=[...el.querySelectorAll('button')],l=el.querySelector('.lens');
  const put=k=>{bs.forEach((b,j)=>b.classList.toggle('on',j===k));const b=bs[k];if(!b)return;l.style.left=b.offsetLeft+'px';l.style.width=b.offsetWidth+'px'};
  requestAnimationFrame(()=>put(i));bs.forEach((b,j)=>b.onclick=()=>{put(j);cb&&cb(j)})}
let tT=null;
/* Kurze Meldung oben unter der Kopfzeile (Kapsel in webapp/kapsel.js): im Chat unter Titel, Umschalter und Angeheftetem, damit nie eine Nachricht verdeckt ist */
function toast(m,zurueck){const P=$('ph'),B=$('cbody'),im=shown==='pChat'&&!$('sh').classList.contains('on')&&B.offsetWidth;
  Kapsel.zeig(m,{host:P,oben:im?Math.round(B.getBoundingClientRect().top-P.getBoundingClientRect().top)+8:null,zurueck})}
$('theme').onclick=()=>{document.body.dataset.theme=document.body.dataset.theme==='dark'?'':'dark'};
$('asUser').onclick=()=>{adminMode=!adminMode;$('asUser').textContent=adminMode?'Als normaler Nutzer ansehen':'Als Admin ansehen';if(shown==='pAdmin')go('pList');renderList(false);toast(adminMode?'Du siehst die App als Admin':'Du siehst die App wie alle anderen')};
$('incoming').onclick=()=>{if(!registered){toast('Erst registrieren');return}otherTypes('d1',1,1400,{t:'card',card:cardBy('Signale in Kleinstadt: P1')})};
$('resetB').onclick=()=>{init();lf='all';$('q').value='';document.querySelectorAll('#lf button').forEach((x,i)=>x.classList.toggle('on',i===0));
  ['mail','code','ln'].forEach(i=>$(i).value='');$('fn').value='Selman';$('dsg').classList.remove('on');$('r1').disabled=$('r2').disabled=$('r3').disabled=true;
  if(shown!=='pHome')go('pHome');order.forEach(p=>{if(p!=='pHome'){$(p).classList.add('right');$(p).classList.remove('left')}});home()};

/* ---------- Start ---------- */
// In der App (chat-app.html) übernimmt chat-live.js mit echten Daten vom Server
if(!window.LIVE)fetch('karten-app.json').then(r=>r.json()).then(a=>{CARDS=a.map((c,i)=>({id:i,deck:c.deck,kind:c.kind,q:c.q,a:c.a}))})
 .catch(()=>{CARDS=[{id:0,deck:'Modul 10',kind:'definition',q:'Was ist rangieren?',a:'Rangieren ist das Bewegen von Fahrzeugen im Bahnbetrieb mit Ausnahme das Fahren von Zügen.'}]})
 .finally(()=>{init();home()});