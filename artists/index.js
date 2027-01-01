'use strict';
const q=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), normal=x=>String(x??'').toLowerCase().normalize('NFKC').trim();
const search=window.TracklineArtistSearch,rawArtists=window.ArtistIndex??[],rawMembers=window.TracklineMemberSearch??[],directoryMeta=window.TracklineDirectoryMeta??window.TracklineMetaData?.artists;let browseRows=search.browse(rawArtists,rawMembers),preparedRows=null;const params=new URLSearchParams(location.search);let page=Math.max(1,Number.parseInt(params.get('page'),10)||1);

const sort=window.TracklineDirectorySort;
const groupCategories=sort.attach(browseRows,directoryMeta);
// The default directory only needs display rows and ordering; exact search preparation waits for a real query.
function fullSearchRows(){if(!preparedRows){const cachedKeys=new Map(browseRows.filter(r=>r.directoryNameKey).map(r=>[r.id,r.directoryNameKey]));preparedRows=search.prepare(rawArtists,rawMembers,directoryMeta);sort.attach(preparedRows,directoryMeta);for(const r of preparedRows)if(cachedKeys.has(r.id))r.directoryNameKey=cachedKeys.get(r.id);browseRows=preparedRows;}return preparedRows;}

const term=q('#term');term.value=params.get('q')??'';
let typingTimer,composing=false;
const applyQuery=()=>{clearTimeout(typingTimer);page=1;show()};
const scheduleQuery=()=>{clearTimeout(typingTimer);typingTimer=setTimeout(applyQuery,120)};
term.addEventListener('compositionstart',()=>{composing=true;clearTimeout(typingTimer)});
term.addEventListener('compositionend',()=>{composing=false;scheduleQuery()});
term.addEventListener('input',e=>{if(!composing&&!e.isComposing)scheduleQuery()});
const generationBox=q('#generation');const genNames=['','一','二','三','四','五','六','七','八','九','十'];
for(const n of Array.from(new Set(browseRows.map(r=>r.directoryCategory).filter(x=>x?.[0]===0).map(x=>x[1]))).sort((a,b)=>a-b)){if(![...generationBox.options].some(o=>sort.genNumber(o.value)===n)&&document.createElement){const option=document.createElement('option');option.value=(genNames[n]??String(n))+'代';option.textContent=option.value;generationBox.appendChild(option)}}
q('#generation').value=[...q('#generation').options].some(o=>o.value===params.get('gen'))?params.get('gen'):'';
q('#record-type').value=['artist','member','song','album','limited'].includes(params.get('type'))?params.get('type'):'';
const sortBox=q('#directory-sort');sortBox.value=params.get('sort')==='generation'?'generation':'alpha';sortBox.addEventListener('change',applyQuery);
q('#record-type').addEventListener('change',applyQuery);
q('#generation').addEventListener('change',applyQuery);
const workSearch=window.TracklineWorkSearch;
let workRows=null,workRequest=null,workError=false,worker,workKey='',currentResults=null,sequence=0,latestFallback=null,workerDisabled=false;
const scriptVersion=document.currentScript?.src?.split('?')[1]??'v=1';
const sections=[...groupCategories];
let peopleKey='',peopleCache=null;
function peopleFor(t,gen,scope,onlyWorks,mode){
 const key=JSON.stringify([t,gen,scope,mode]);
 if(key!==peopleKey||!peopleCache){
  peopleKey=key;
  const {matches,suggested}=onlyWorks?{matches:[],suggested:false}:search.search(t.trim()?fullSearchRows():browseRows,t,{generation:gen,scope});
  const rows=sort.ordered(matches,mode,Boolean(t.trim()));
  peopleCache={rows,suggested,wire:rows.map(({id,name,meta,status,scope,aliases,matchReason,matchScore,directoryCategory,directoryNameKey})=>({id,name,meta,status,scope,aliases,matchReason,matchScore,directoryCategory,directoryNameKey}))};
 }
 return peopleCache;
}
// Worker returns only the selected page, not tens of thousands of rows. The same
// shared ordering comparator is used on both sides, including ties and generation.
function requestWorks(term,scope,people,mode,requestedPage){
 const key=JSON.stringify([term,scope,mode,requestedPage]);
 if(key===workKey&&(workRequest||currentResults||workError))return;
 workKey=key;currentResults=null;workError=false;
 const request=++sequence;
 workRequest=request;
 const finish=results=>{if(request!==sequence)return;workRequest=null;currentResults=results;workError=!results;show();};
 async function prepareInChunks(items){
  const rows=[];
  // Workerless fallback remains interruptible between chunks.
  const compact=workSearch.isCompact(items);
  items=workSearch.expand(items);
  for(let i=0;i<items.length;i+=500){rows.push(...workSearch.prepare(items.slice(i,i+500)));if(i+500<items.length)await new Promise(resolve=>setTimeout(resolve,0));}
  if(compact&&rows.length!==items.length)throw Error('Incomplete compact work index');
  return rows;
 }
 const params={request,term,scope,mode,page:requestedPage,people:people.wire,categories:sections};
 function fallback(){
  if(!workRows)workRows=workSearch.load(undefined,prepareInChunks).catch(error=>{workRows=null;throw error});
  workRows.then(rows=>{if(request===sequence)finish(workSearch.page(rows,params,sort));}).catch(()=>finish(null));
 }
 latestFallback=fallback;
 if(workerDisabled||typeof Worker!=='function'){fallback();return;}
 try{
  if(!worker){
   worker=new Worker('work-search-worker.js?'+scriptVersion);
   worker.onmessage=({data})=>{if(data.request!==sequence)return;workRequest=null;currentResults=data.result??null;workError=Boolean(data.error);show();};
   worker.onerror=()=>{workerDisabled=true;worker?.terminate();worker=null;latestFallback?.();};
  }
  worker.postMessage(params);
 }catch{fallback();}
}
function show(){
const t=q('#term').value,gen=q('#generation').value,scope=q('#record-type').value,mode=sortBox.value,onlyWorks=scope==='song'||scope==='album',worksEnabled=Boolean(workSearch&&(onlyWorks||(!scope&&!gen&&t.trim())));
const people=peopleFor(t,gen,scope,onlyWorks,mode);
if(worksEnabled)requestWorks(t,onlyWorks?scope:'',people,mode,page);
else if(workRequest||workKey){++sequence;workRequest=null;workKey='';currentResults=null;workError=false;}
const result=worksEnabled?currentResults:null, pending=worksEnabled&&workRequest!=null;
const count=result?.total??people.rows.length,pages=Math.max(1,Math.ceil(count/12));
page=result?.page??(pending?page:Math.min(pages,Math.max(1,page)));
if(result)workKey=JSON.stringify([t,onlyWorks?scope:'',mode,page]);
const visible=result?.rows??people.rows.slice((page-1)*12,page*12);
q('#cards').innerHTML=visible.map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.href??(x.id+'.html'))+'">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div>'+(x.matchReason?'<div><small>关联字/词：'+esc(x.matchReason.term)+(x.matchReason.exactTerm&&x.matchReason.exactTerm!==x.matchReason.term?' / '+esc(x.matchReason.exactTerm):'')+' <span class="muted">（'+esc(x.matchReason.label)+'）</span></small></div>':'')+'<small>'+esc(x.status)+'</small></article>').join('');
q('#count').textContent=(people.suggested&&!(result?.workCount)?'没有精确结果，以下是近似拼写：':'')+count+(worksEnabled?' 条结果':' 份档案')+(worksEnabled&&!result?(workError?'，作品索引暂时不可用，保留已显示的艺人结果；点击搜索可重试。':'，正在查找歌曲及发行…'):!count?'，可换一种拼法或清除筛选。':'');q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=pending||page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:t,page:String(page),...(gen?{gen}:{}),...(scope?{type:scope}:{}),...(mode==='generation'?{sort:'generation'}:{})}).toString())
}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();if(!composing){if(workError){workKey='';workError=false;}applyQuery()}});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
