/* Gruppenchat mit drei Reitern (14.12.2026): Chat · Regal · Medien. Die Gruppeninfo ist eine eigene Seite –
   Antippen des Namens oben oder ⋯ › Gruppeninfo. Zurück führt zu dem Reiter, von dem man kam. Lädt nach allen chat-*.js. */
(function(){
const box=$('chatBox'),knopf=i=>$('gseg').querySelectorAll('button')[i];let von=0;
const PF='<svg class="wpf" viewBox="0 0 24 24"><path d="M9.500 6l6 6-6 6"/></svg>';
const info=()=>!!(cur&&cur.grp&&gtab===3);
const _rh=renderHead;renderHead=function(...a){const r=_rh.apply(this,a),i=info();box.classList.toggle('infos',i);if(!i&&cur&&cur.grp)von=gtab;
  if(i)$('cWho').innerHTML='<b class="it">Gruppeninfo</b>';else if(cur&&cur.grp){const b=$('cWho').querySelector('.tx>b');if(b)b.insertAdjacentHTML('beforeend',PF)}return r};
const _bk=$('cBack').onclick;$('cBack').onclick=function(e){if(info()){knopf(von).click();return}return _bk.call(this,e)};
const _wh=$('cWho').onclick;$('cWho').onclick=function(e){if(info())return;return _wh.call(this,e)};
// Suchen und Medien haben im Gruppenchat schon ihren festen Platz
const _ri=renderInfo;renderInfo=function(B){_ri(B);['gkS','gkMed'].forEach(id=>{const e=$(id);if(e)e.remove()})};
})();