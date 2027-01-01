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
const root=document.documentElement,base='https://zzl120111.github.io/trackline/',version='20270101-depth1';
const ordinary=['spring','summer','autumn','winter'],festivals=['spring-festival','lantern-festival'],names=[...festivals,...ordinary];
const labels={'dual':'音序 双节特别标志','spring-festival':'音序 春节特别标志','lantern-festival':'音序 元宵特别标志','spring':'音序 春季标志','summer':'音序 夏季标志','autumn':'音序 秋季标志','winter':'音序 冬季标志'};
const iconFor=t=>base+(t==='dual'?'holiday-mark.svg?v=20261225-3':'assets/seasonal/'+t+'.svg?v='+version);
const bundled=window.TracklineThemeBundled===true;
let timer,style,theme,effects,seasonStyle,depthStyle,originals=new Map(),marks=new Map(),lastTheme=null;
// Only decoration is added to the existing logo link. No buttons or content
// nodes change identity; the original logo is still the accessible foreground.
function refreshDepth(current,changed){
 if(!bundled&&!depthStyle){depthStyle=document.createElement('link');depthStyle.id='tl-theme-depth-css';depthStyle.rel='stylesheet';depthStyle.href=base+'theme-depth.css?v='+version;document.head.append(depthStyle)}
 for(const brand of document.querySelectorAll('.brand')){
  const mark=brand.querySelector('.brandmark');if(!mark)continue;
  let scene=brand.querySelector('.tl-theme-depth');
  if(scene&&scene.dataset.depthTheme===current)continue;
  if(!scene){scene=document.createElement('span');scene.className='tl-theme-depth';scene.setAttribute('aria-hidden','true');scene.innerHTML='<i></i><i></i><i></i><i></i>';brand.append(scene)}
  scene.dataset.depthTheme=current;
  let source;
  if(current!=='normal')source=iconFor(current);
  else if(mark.tagName.toLowerCase()==='svg'){
   const copy=mark.cloneNode(true);copy.removeAttribute('class');copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
   source='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
  }else if(mark.tagName.toLowerCase()==='img')source=mark.src;
  if(source&&(source.startsWith(base)||source.startsWith('data:image/'))){
   scene.style.setProperty('--tl-theme-art','url('+JSON.stringify(source)+')');
   const hero=document.querySelector('.hero');
   if(hero){
    let stage=hero.querySelector('.tl-theme-stage');
    if(!stage){stage=document.createElement('span');stage.className='tl-theme-stage';stage.setAttribute('aria-hidden','true');stage.innerHTML='<i></i><i></i><i></i><i></i>';hero.append(stage)}
    stage.dataset.depthTheme=current;stage.style.setProperty('--tl-theme-art','url('+JSON.stringify(source)+')');
   }
  }
 }
}
function refresh(){
 const now=Date.now(),current=themeAt(now),on=current==='dual',season=names.includes(current),changed=lastTheme!==current;
 if(changed){
  root.toggleAttribute('data-tl-holiday-logo',on);
  for(const t of names)root.toggleAttribute('data-tl-theme-'+t,current===t);
  lastTheme=current;
 }
 // Existing Christmas/New Year canvas and stylesheet retain their exact behavior.
 if(on){
  if(!bundled&&!effects){effects=document.createElement('script');effects.id='tl-holiday-effects';effects.src=base+'holiday-effects.js?v=20270101-depth1';effects.defer=true;document.head.append(effects)}
  if(!bundled&&!theme){theme=document.createElement('link');theme.rel='stylesheet';theme.id='tl-holiday-theme';theme.href=base+'holiday-theme.css?v=20261225-2';document.head.append(theme)}
  if(!style){style=document.createElement('style');style.id='tl-holiday-logo-style';style.textContent='html[data-tl-holiday-logo] .brand .brandmark{content:url("'+iconFor('dual')+'") !important;object-fit:contain}';document.head.append(style)}
 }else if(theme){theme.remove();theme=null}
 if(!bundled&&season&&!seasonStyle){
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
 refreshDepth(current,changed);clearTimeout(timer);timer=setTimeout(refresh,nextRefresh(now));
}
refresh();document.addEventListener('DOMContentLoaded',refresh);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
})();
