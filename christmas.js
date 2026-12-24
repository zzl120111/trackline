'use strict';
(function () {
 function isChristmasLocal(date = new Date()) {
  return date instanceof Date && !Number.isNaN(date.getTime()) && date.getMonth() === 11 && date.getDate() === 25;
 }
 if(typeof module !== 'undefined' && module.exports) module.exports={isChristmasLocal};
 if(typeof document === 'undefined') return;
 const trigger=document.querySelector('#tl-gift-trigger'), dialog=document.querySelector('#tl-christmas-dialog');
 if(!trigger || !dialog) return;
 const reveal=dialog.querySelector('#tl-open-gift'), message=dialog.querySelector('#tl-christmas-message'), stage=dialog.querySelector('.tl-gift-stage'), close=dialog.querySelector('.tl-gift-close');
 function reset(){stage.classList.remove('is-revealed');message.hidden=true;reveal.hidden=false;reveal.setAttribute('aria-expanded','false');}
 function dismiss(returnFocus=true){
  if(dialog.open && typeof dialog.close==='function') dialog.close();
  else dialog.removeAttribute('open');
  reset();
  if(returnFocus&&!trigger.hidden)trigger.focus({preventScroll:true});
 }
 function sync(){
  const active=isChristmasLocal();
  trigger.hidden=!active;
  if(!active && dialog.open)dismiss(false);
 }
 function openGift(){
  sync();if(trigger.hidden || dialog.open)return;reset();
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  close.focus({preventScroll:true});
 }
 trigger.addEventListener('click',openGift);
 close.addEventListener('click',()=>dismiss());
 dialog.addEventListener('cancel',()=>reset());
 dialog.addEventListener('close',()=>{reset();if(!trigger.hidden)trigger.focus({preventScroll:true});});
 dialog.addEventListener('click',e=>{if(e.target===dialog)dismiss();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape' && typeof dialog.showModal!=='function')dismiss();});
 reveal.addEventListener('click',()=>{
  if(!isChristmasLocal()){sync();return;}
  stage.classList.add('is-revealed');message.hidden=false;reveal.hidden=true;reveal.setAttribute('aria-expanded','true');message.focus({preventScroll:true});
 });
 sync();
 window.addEventListener('pageshow',sync);window.addEventListener('focus',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
 // One lightweight local-date check; no network or personal data.
 window.setInterval(sync,30000);
})();
