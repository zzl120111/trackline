'use strict';
(()=>{
const START=Date.parse('2026-12-24T16:00:00Z'),END=Date.parse('2027-01-05T12:00:00Z');
const active=now=>now>=START&&now<END;
// Only the dual holiday uses UTC. Lunar celebrations are explicitly 2027
// and otherwise follow the visitor's own local calendar (including DST).
const localTheme=(year,month,day)=>{
 if(year<2027 || (year===2027&&month===1))return 'normal';
 if(year===2027&&month===2)return day<16?'spring-festival':'lantern-festival';
 return month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
};
const themeAt=now=>{
 if(active(now))return 'dual';
 if(typeof Date!=='function')return 'normal';
 const date=new Date(now);
 return localTheme(date.getFullYear(),date.getMonth()+1,date.getDate());
};
const nextRefresh=now=>{
 if(typeof Date!=='function')return 60000;
 const date=new Date(now);
 const midnight=new Date(date.getFullYear(),date.getMonth(),date.getDate()+1).getTime();
 const transitions=[midnight,START,END].filter(t=>t>now);
 return Math.max(1,Math.min(60000,...transitions.map(t=>t-now+5)));
};
if(typeof module!=='undefined'&&module.exports)module.exports={active,START,END,localTheme,themeAt,nextRefresh};
if(typeof document==='undefined'||!document.documentElement||!document.head)return;
const root=document.documentElement,base='https://zzl120111.github.io/trackline/',version='20261228-season1';
const ordinary=['spring','summer','autumn','winter'],festivals=['spring-festival','lantern-festival'],names=[...festivals,...ordinary];
const labels={'dual':'音序 双节特别标志','spring-festival':'音序 春节特别标志','lantern-festival':'音序 元宵特别标志','spring':'音序 春季标志','summer':'音序 夏季标志','autumn':'音序 秋季标志','winter':'音序 冬季标志'};
const iconFor=t=>base+(t==='dual'?'holiday-mark.svg?v=20261225-3':'assets/seasonal/'+t+'.svg?v='+version);
let timer,style,theme,effects,seasonStyle,originals=new Map(),marks=new Map(),lastTheme=null;
function refresh(){
 const now=Date.now(),current=themeAt(now),on=current==='dual',season=names.includes(current),changed=lastTheme!==current;
 if(changed){
  root.toggleAttribute('data-tl-holiday-logo',on);
  for(const t of names)root.toggleAttribute('data-tl-theme-'+t,current===t);
  lastTheme=current;
 }
 // Existing Christmas/New Year canvas and stylesheet retain their exact behavior.
 if(on){
  if(!effects){effects=document.createElement('script');effects.id='tl-holiday-effects';effects.src=base+'holiday-effects.js?v=20261228-season1';effects.defer=true;document.head.append(effects)}
  if(!theme){theme=document.createElement('link');theme.rel='stylesheet';theme.id='tl-holiday-theme';theme.href=base+'holiday-theme.css?v=20261225-2';document.head.append(theme)}
  if(!style){style=document.createElement('style');style.id='tl-holiday-logo-style';style.textContent='html[data-tl-holiday-logo] .brand .brandmark{content:url("'+iconFor('dual')+'") !important;object-fit:contain}';document.head.append(style)}
 }else if(theme){theme.remove();theme=null}
 if(season&&!seasonStyle){
  seasonStyle=document.createElement('link');seasonStyle.rel='stylesheet';seasonStyle.id='tl-season-theme';seasonStyle.href=base+'seasonal-theme.css?v='+version;document.head.append(seasonStyle);
 }else if(!season&&seasonStyle){seasonStyle.remove();seasonStyle=null}
 if(on||season){
  const icon=iconFor(current);
  // Preserve the original SVG or image node exactly, including event listeners.
  for(const [image,original] of marks){if(!image.isConnected){marks.delete(image);continue}if(changed){image.src=icon;image.alt=labels[current]}}
  for(const el of document.querySelectorAll('.brand .brandmark')){
   if(el.hasAttribute('data-tl-holiday-mark'))continue;
   const image=document.createElement('img');image.className='brandmark';image.width=32;image.height=32;image.alt=labels[current];image.src=icon;image.setAttribute('data-tl-holiday-mark','');marks.set(image,el);el.replaceWith(image);
  }
  for(const el of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')){
   if(!originals.has(el))originals.set(el,{href:el.getAttribute('href'),type:el.getAttribute('type')});
   if(el.getAttribute('href')!==icon)el.setAttribute('href',icon);
   if(el.getAttribute('type')!=='image/svg+xml')el.setAttribute('type','image/svg+xml');
  }
 }else{
  for(const [image,original] of marks)if(image.isConnected)image.replaceWith(original);
  marks.clear();
  for(const [el,old] of originals)for(const k of ['href','type']){if(old[k]===null)el.removeAttribute(k);else el.setAttribute(k,old[k])}
  originals.clear();
 }
 clearTimeout(timer);timer=setTimeout(refresh,nextRefresh(now));
}
refresh();document.addEventListener('DOMContentLoaded',refresh);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
})();
