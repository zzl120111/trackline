'use strict';
{if(!Array.from(document.scripts??[]).some(s=>/(?:^|\/)member-names\.js(?:\?|$)/.test(s.src??''))){const script=document.createElement('script');script.src='member-names.js?v=20261222-1754';script.defer=true;document.head.append(script);}}
if(document.getElementById('profile-actions')){
const host=document.getElementById('profile-actions'), result=document.getElementById('pref-result'), key='seoul-tracks.preferences.v1', id=host.dataset.artist.normalize('NFKC').toLowerCase().trim();
let p={};try{p=JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{}
for(const f of ['follow','hide','saved'])if(!Array.isArray(p[f]))p[f]=[];
function draw(){host.replaceChildren();for(const [f,base,active] of [['follow','关注','取消关注'],['hide','不感兴趣','取消不感兴趣']]){const b=document.createElement('button'),on=p[f].includes(id);b.type='button';b.textContent=on?active:base;b.setAttribute('aria-pressed',String(on));b.onclick=()=>{if(on)p[f]=p[f].filter(x=>x!==id);else{p[f].push(id);const other=f==='follow'?'hide':'follow';p[other]=p[other].filter(x=>x!==id)}try{localStorage.setItem(key,JSON.stringify(p));result.textContent='已保存到此浏览器，月历会采用此偏好。'}catch{result.textContent='此浏览器未允许保存。'}draw()};host.append(b)}}draw();

}

// Keep the calendar on the canonical GitHub site when former custom-domain redirects were cached.
if(typeof document.querySelectorAll==='function')for(const a of document.querySelectorAll('header.top nav a'))if(a.textContent.trim()==='月历')a.setAttribute('href',"https://zzl120111.github.io/trackline/calendar.html?tlroute=20261223-0152");

// Group roster precedes release sections, including dynamically generated project units.
if(/^artist-/.test(location.pathname.split('/').pop()||'')){
 const main=document.querySelector('main');
 if(main){
  const arrange=()=>{
   const sections=Array.from(main.children).filter(x=>x.tagName==='SECTION');
   const title=x=>x.querySelector('h2')?.textContent?.trim()||'';
   const release=sections.find(x=>x.id==='artist-releases'||/^(发行与曲目|发行资料|早期活动或发行)$/.test(title(x)));
   if(!release)return;
   for(const x of sections.filter(x=>title(x).includes('成员档案')))if(sections.indexOf(x)>sections.indexOf(release))main.insertBefore(x,release);
  };
  arrange();
  const observer=new MutationObserver(records=>{
   if(!records.some(r=>[...r.addedNodes,...r.removedNodes].some(node=>node.tagName==='SECTION')))return;
   arrange();
   // Moving an existing roster is synchronous; discard only the records generated
   // by this arrange, avoiding a redundant callback for our own moves.
   observer.takeRecords();
  });
  observer.observe(main,{childList:true});
 }
}
