'use strict';
(()=>{
const rx=/^\/trackline\/artists\/(member-[a-z0-9-]+)\.html$/;
function identify(url){return rx.exec(new URL(url,'https://zzl120111.github.io').pathname)?.[1]??null}
// Reuse the existing member release card; never append a second instance.
const releaseHeading=/^(?:个人发行与曲目|发行与曲目)$/;
function ensureReleaseArea(main){
 const cards=Array.from(main.children??[]).filter(e=>e.tagName==='SECTION'&&(e.id==='artist-releases'||releaseHeading.test(e.querySelector('h2')?.textContent?.trim()??'')));
 let area=cards.find(e=>e.dataset.catalog)??cards.find(e=>e.id==='artist-releases')??cards[0]??null;
 if(!area)return null;
 area.id='artist-releases';area.setAttribute('aria-live','polite');
 for(const card of cards)if(card!==area){
  if(!area.dataset.catalog)for(const child of Array.from(card.children??[])){
   if(child.tagName!=='H2'&&(child.querySelector?.('a,li,table')||['UL','OL','TABLE'].includes(child.tagName)))area.append(child);
  }
  card.remove();
 }
 return area;
}
window.TracklineMemberParity={identify,ensureReleaseArea};
if(typeof document==='undefined')return;
const id=identify(location.href);if(!id)return;
const main=document.querySelector('main'),first=main?.querySelector('section');if(!first)return;
const h=first.querySelector('h1')??first.querySelector('h2');if(!h)return;
const display=h.textContent.trim(),base='https://zzl120111.github.io/trackline/',pref='seoul-tracks.preferences.v1';
let area=ensureReleaseArea(main);
async function loadCatalog(){
 let catalog=null;const projection=window.TracklineMetaData?.profileData;
 if(projection?.id===id&&Object.hasOwn(projection,'memberCatalog'))catalog=projection.memberCatalog;
 else try{const r=await fetch(base+'artists/member-catalogs.json',{cache:'no-cache'});if(!r.ok)throw Error('catalog index');catalog=(await r.json()).members?.[id]??null;}catch{}
 if(!area){area=document.createElement('section');area.id='artist-releases';area.className='panel artist-card';area.setAttribute('aria-live','polite');main.append(area)}
 if(!catalog){if(!area.dataset.catalog&&!area.querySelector('h2')){area.innerHTML='<h2>个人发行与曲目</h2><p>个人发行目录待完整核验；这不表示本人没有作品，团体作品不会冒称为个人作品。</p>'}return}
 if(!/^[a-z0-9-]+$/.test(catalog))return;
 if(area.dataset.catalog===catalog&&(area.querySelector('.release-filter')||Array.from(document.scripts).some(s=>s.src.includes('/artist-releases.js'))))return;
 area.dataset.catalog=catalog;area.innerHTML='<h2>个人发行与曲目</h2><p>正在读取个人发行资料…</p>';
 function js(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=base+url;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
 try{if(!window.TracklineReleaseTypes)await js('release-types.js?v=20261227-2310');await js('artist-releases.js?v=20261228-profileperf1')}catch{area.innerHTML='<h2>个人发行与曲目</h2><p>资料暂时读取失败，请刷新重试。</p>'}
}
loadCatalog();
})();
