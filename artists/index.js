'use strict';
const q=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), normal=x=>String(x??'').toLowerCase().normalize('NFKC').trim();
const search=window.TracklineArtistSearch, a=search.prepare(window.ArtistIndex??[],window.TracklineMemberSearch??[],window.TracklineMetaData?.artists);const params=new URLSearchParams(location.search);let page=Math.max(1,Number.parseInt(params.get('page'),10)||1);
const term=q('#term');term.value=params.get('q')??'';
let typingTimer,composing=false;
const applyQuery=()=>{clearTimeout(typingTimer);page=1;show()};
const scheduleQuery=()=>{clearTimeout(typingTimer);typingTimer=setTimeout(applyQuery,120)};
term.addEventListener('compositionstart',()=>{composing=true;clearTimeout(typingTimer)});
term.addEventListener('compositionend',()=>{composing=false;scheduleQuery()});
term.addEventListener('input',e=>{if(!composing&&!e.isComposing)scheduleQuery()});
q('#generation').value=[...q('#generation').options].some(o=>o.value===params.get('gen'))?params.get('gen'):'';
q('#record-type').value=['artist','member','song','album'].includes(params.get('type'))?params.get('type'):'';
q('#record-type').addEventListener('change',applyQuery);
q('#generation').addEventListener('change',applyQuery);
const workSearch=window.TracklineWorkSearch;
let workRows=null, workRequest=null, workError=false;
function ensureWorks(){
 if(!workSearch||workRows||workRequest||workError)return;
 workRequest=fetch('work-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('work index');return r.json();})
  .then(x=>{workRows=workSearch.prepare(x);}).catch(()=>{workError=true;}).finally(()=>{workRequest=null;show();});
}
function show(){const t=q('#term').value, gen=q('#generation').value, scope=q('#record-type').value, onlyWorks=scope==='song'||scope==='album', worksEnabled=Boolean(workSearch&&(onlyWorks||(!scope&&!gen&&t.trim())));
if(worksEnabled)ensureWorks();
const {matches:people,suggested}=onlyWorks?{matches:[],suggested:false}:search.search(a,t,{generation:gen,scope});
const works=worksEnabled&&workRows?workSearch.search(workRows,t,onlyWorks?scope:''):[];
const list=works.length?[...people,...works].sort((a,b)=>(b.matchScore??0)-(a.matchScore??0)):people;
const pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(pages,Math.max(1,page));
q('#cards').innerHTML=list.slice((page-1)*12,page*12).map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.href??(x.id+'.html'))+'">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div>'+(x.matchReason?'<div><small>关联字/词：'+esc(x.matchReason.term)+' <span class="muted">（'+esc(x.matchReason.label)+'）</span></small></div>':'')+'<small>'+esc(x.status)+'</small></article>').join('');
q('#count').textContent=(suggested&&!works.length?'没有精确结果，以下是近似拼写：':'')+list.length+(worksEnabled?' 条结果':' 份档案')+(worksEnabled&&!workRows?(workError?'，作品索引暂时不可用。':'，正在查找歌曲及发行…'):!list.length?'，可换一种拼法或清除筛选。':'');q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:q('#term').value,page:String(page),...(gen?{gen}:{}),...(scope?{type:scope}:{})}).toString())}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();if(!composing)applyQuery()});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
