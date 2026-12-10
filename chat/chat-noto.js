/* Noto-Emojis im Chat: überall die Google-Noto-Emojis (eingebaute Schrift, auf jedem Handy gleich).
   Schalter im Emoji-Feld: „Still“ oder „Animiert“. Animiert bewegen sich große Einzel-Emojis, Reaktionen und das Emoji-Feld.
   Animationen: Noto Emoji Animation (Google, CC BY 4.0), abgespielt mit lottie-web (MIT). Alles liegt in der App, nichts wird geladen. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'emoji/';
const HAS=new Set((window.EMA_LIST||'').split(' ').filter(Boolean));
let anim=localStorage.getItem('emoAnim')!=='0';            // Standard: animiert
const seg=window.Intl&&Intl.Segmenter?new Intl.Segmenter('de',{granularity:'grapheme'}):null;
const PIC=/\p{Extended_Pictographic}/u;

/* Emoji → Dateiname der Animation (z. B. ❤️ → 2764_fe0f) */
function code(e){const a=[...e].map(c=>c.codePointAt(0).toString(16));const k=a.join('_');if(HAS.has(k))return k;
  const k2=a.filter(x=>x!=='fe0f').join('_');if(HAS.has(k2))return k2;const k3=a[0]+'_fe0f';return HAS.has(k3)?k3:null}

/* Animationen werden erst geladen, wenn sie gebraucht werden (je ein kleines Skript) */
const DATA={},WAIT={};
window.EMA=function(k,d){DATA[k]=d;(WAIT[k]||[]).forEach(f=>f(d));delete WAIT[k]};
function load(k){return new Promise(r=>{if(DATA[k])return r(DATA[k]);if(WAIT[k]){WAIT[k].push(r);return}WAIT[k]=[r];
  const s=document.createElement('script');s.src=BASE+'anim/'+k+'.js';s.onerror=()=>{(WAIT[k]||[]).forEach(f=>f(null));delete WAIT[k]};document.head.appendChild(s)})}

/* Nur sichtbare Emojis spielen – spart Akku und bleibt flüssig */
const LIVE=new Map();
const io=new IntersectionObserver(es=>es.forEach(en=>{const a=LIVE.get(en.target);if(!a)return;en.isIntersecting?a.play():a.pause()}),{rootMargin:'40px'});
function start(el){const k=el.dataset.k;if(!anim||!k||el.dataset.on||!window.lottie)return;el.dataset.on='1';
  load(k).then(d=>{if(!d||!anim||!el.isConnected){delete el.dataset.on;return}
    const box=document.createElement('i');box.className='ea-box';el.appendChild(box);
    const a=lottie.loadAnimation({container:box,renderer:'svg',loop:true,autoplay:false,animationData:d,rendererSettings:{progressiveLoad:true}});
    a.addEventListener('DOMLoaded',()=>{el.classList.add('ea-on')});LIVE.set(el,a);io.observe(el)})}
function stop(el){const a=LIVE.get(el);if(a){a.destroy();LIVE.delete(el);io.unobserve(el)}el.querySelectorAll('.ea-box').forEach(b=>b.remove());el.classList.remove('ea-on');delete el.dataset.on}

/* Text eines Elements: Emojis in <span class="ea"> packen (Text bleibt kopierbar) */
function wrap(node){
  const tw=document.createTreeWalker(node,NodeFilter.SHOW_TEXT,{acceptNode:t=>PIC.test(t.data)&&!t.parentNode.closest('.ea,.meta,small')?1:2});
  const list=[];while(tw.nextNode())list.push(tw.currentNode);
  list.forEach(t=>{const parts=seg?[...seg.segment(t.data)].map(x=>x.segment):[...t.data];const f=document.createDocumentFragment();let buf='';
    parts.forEach(p=>{if(PIC.test(p)){if(buf){f.appendChild(document.createTextNode(buf));buf=''}const s=document.createElement('span');s.className='ea';s.textContent=p;const k=code(p);if(k)s.dataset.k=k;f.appendChild(s)}else buf+=p});
    if(buf)f.appendChild(document.createTextNode(buf));t.parentNode.replaceChild(f,t)});
  node.querySelectorAll('.ea[data-k]').forEach(el=>near.observe(el))}
/* erst laden, wenn das Emoji in die Nähe des Bildschirms kommt */
const near=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){near.unobserve(en.target);start(en.target)}}),{rootMargin:'120px'});

/* Wo sich Emojis bewegen: Emoji-Feld, große Einzel-Emojis, Reaktionen */
const SEL='#emoG button, .bub.big, .reacts button';
function scan(root){(root.matches&&root.matches(SEL)?[root]:[]).concat([...(root.querySelectorAll?root.querySelectorAll(SEL):[])]).forEach(wrap)}
let q=new Set(),t=0;
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)q.add(n);else if(n.parentNode)q.add(n.parentNode)}));
  if(!t)t=requestAnimationFrame(()=>{t=0;const s=q;q=new Set();s.forEach(n=>n.isConnected&&scan(n))})}).observe(document.body,{childList:true,subtree:true,characterData:true});

/* Schalter oben im Emoji-Feld */
function setAnim(on){anim=on;localStorage.setItem('emoAnim',on?'1':'0');document.querySelectorAll('.eaSw button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===on));
  document.querySelectorAll('.ea[data-k]').forEach(el=>on?near.observe(el):stop(el));if(window.Android&&Android.emojiAnim)try{Android.emojiAnim(on)}catch(e){}}
function addSwitch(){const eh=document.querySelector('#emo .eh, .eh');if(!eh||eh.querySelector('.eaSw'))return;
  const w=document.createElement('div');w.className='eaSw';w.innerHTML='<button data-v="0">Still</button><button data-v="1">Animiert</button><i></i>';
  w.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.preventDefault();setAnim(b.dataset.v==='1')});eh.appendChild(w);setAnim(anim)}
window.emojiAnim=setAnim;
function init(){addSwitch();scan(document.body)}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
