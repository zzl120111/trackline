'use strict';
(()=>{const START=Date.parse('2026-12-24T16:00:00Z'),END=Date.parse('2027-01-05T12:00:00Z');
const active=now=>now>=START&&now<END;
if(typeof module!=='undefined'&&module.exports)module.exports={active,START,END};
if(typeof document==='undefined'||!document.documentElement||!document.head)return;
const root=document.documentElement,base='https://zzl120111.github.io/trackline/',icon=base+'holiday-mark.svg?v=20261225-1';
let timer,style,originals=new Map();
function refresh(){
 const now=Date.now(),on=active(now);root.toggleAttribute('data-tl-holiday-logo',on);
 if(on){
 if(!style){style=document.createElement('style');style.id='tl-holiday-logo-style';style.textContent='html[data-tl-holiday-logo] .brand .brandmark{content:url("'+icon+'") !important;object-fit:contain}';document.head.append(style)}
 for(const el of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')){if(!originals.has(el))originals.set(el,{href:el.getAttribute('href'),type:el.getAttribute('type')});el.setAttribute('href',icon);el.setAttribute('type','image/svg+xml')}
 }else{for(const [el,old] of originals){for(const k of ['href','type']){if(old[k]===null)el.removeAttribute(k);else el.setAttribute(k,old[k])}} originals.clear()}
 clearTimeout(timer);const next=now<START?START:now<END?END:null;if(next!==null)timer=setTimeout(refresh,Math.min(next-now+5,60000));
}
refresh();document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
})();
