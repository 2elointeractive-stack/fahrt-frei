/* Glas-Stärke der App auch im Chat (12.12.2026) – Wunsch: Chat überall einheitlich mit der App.
   Der Chat ist eine Webseite, die durchsichtig über der App liegt. Die Webseite sieht den Hintergrund der App nicht,
   Liquid Glass muss ihn aber verbiegen können. Darum malt der Chat bei Frosted/Liquid Glass denselben Hintergrund
   (Farbflecken + Lichtwellen in den Design-Farben, wie webapp #bg) selbst – bei Standard bleibt alles unsichtbar wie gehabt.
   Das Glas selbst kommt unverändert aus webapp/glas-brechung.js (als app-glas4.js kopiert, chat_in_app.ps1).
   Stufe: Android schickt appGlas(0|0.5|1) (Anlagen.kt themeJs), Web-App/Browser lesen sie aus dem Speicher „ff.glasStark“. */
(function(){
  const html=document.documentElement,body=document.body;
  /* Stufe beim Laden: Android gibt sie in der Adresse mit (?glas=, sonst kurz falsches Glas bis appGlas kommt),
     sonst gespeicherte Wahl; ohne Wahl Stufe Standard (Grundeinstellung, Wunsch 13.12.2026) */
  let lv=0;try{const s=JSON.parse(localStorage.getItem('ff.glasStark'));if(typeof s==='number')lv=s}catch(e){}
  const qg=new URLSearchParams(location.search).get('glas');if(qg!==null&&!isNaN(+qg))lv=+qg;
  window.G4opt=Object.assign({level:lv},window.G4opt||{});
  // Hintergrund wie in der App: Grundfarbe + drei weiche Farbflecken; das Lichtwellen-Muster malt app-glas4.js hinein
  const ph=document.getElementById('ph')||body;
  const web=!!window.WEBAPP;   // Web-App (bridge.js setzt WEBAPP); Android-App und Vorschau = Hintergrund wie Backdrop.kt
  if(!document.getElementById('bg')){const bg=document.createElement('div');bg.id='bg';bg.className='cg4bg'+(web?' cg4web':'');
    if(web)bg.innerHTML='<i class="b1"></i><i class="b2"></i><i class="b3"></i>';
    ph.insertBefore(bg,ph.firstChild)}
  // Farbflecken genau wie der App-Hintergrund (Backdrop.kt drawBase: Ellipsen in dp, außen ab 70 % durchsichtig)
  const st=document.createElement('style');st.textContent=
   '.cg4bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .45s cubic-bezier(.2,.9,.25,1);'+
   'background:radial-gradient(420px 320px at 8% 0%,var(--blob1),transparent 70%),radial-gradient(380px 360px at 105% 55%,var(--blob2),transparent 70%),'+
   'radial-gradient(360px 300px at 0% 100%,var(--blob3),transparent 70%),var(--bg)}'+
   'html.g4 .cg4bg{opacity:1}'+
   // Web-App (iPhone): dort ist der Hintergrund aus drei weichen Kreisen (webapp/app.css #bg) – genau den nachbauen
   '.cg4web.cg4bg{background:var(--bg)}.cg4web i{position:absolute;border-radius:50%;filter:blur(70px)}'+
   '.cg4web .b1{width:70vmax;height:70vmax;left:-25vmax;top:-20vmax;background:var(--blob1)}'+
   '.cg4web .b2{width:60vmax;height:60vmax;right:-25vmax;top:30vh;background:var(--blob2)}'+
   '.cg4web .b3{width:55vmax;height:55vmax;left:-10vmax;bottom:-30vmax;background:var(--blob3)}';
  document.head.appendChild(st);
  // Farben setzt die App auf <body> (Themes.webJs / bridge.js), das Glas liest sie an <html> – spiegeln
  function mirror(){const s=body.style;for(let i=0;i<s.length;i++){const k=s[i];if(k.startsWith('--')){const v=s.getPropertyValue(k);if(html.style.getPropertyValue(k)!==v)html.style.setProperty(k,v)}}
    const d=body.dataset.design||'';if((html.dataset.design||'')!==d){if(d)html.dataset.design=d;else delete html.dataset.design}}
  mirror();new MutationObserver(mirror).observe(body,{attributes:true,attributeFilter:['style','data-design']});
  window.appGlas=l=>{l=+l||0;window.G4opt.level=l;if(window.G4)G4.set({level:l})};
  // Web-App: Regler in den Einstellungen ändert den Speicher → hier gleich mitziehen
  addEventListener('storage',e=>{if(e.key==='ff.glasStark')try{appGlas(JSON.parse(e.newValue))}catch(_){}});
})();
