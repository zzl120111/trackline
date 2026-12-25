'use strict';
const q=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), normal=x=>String(x??'').toLowerCase().normalize('NFKC').trim();
const search=window.TracklineArtistSearch, a=search.prepare(window.ArtistIndex??[],window.TracklineMemberSearch??[],window.TracklineMetaData?.artists);const params=new URLSearchParams(location.search);let page=Math.max(1,Number.parseInt(params.get('page'),10)||1);

// Directory browse ordering is separate from search scoring. Canonical name starts
// determine the section; a leading symbol is never stripped just to force A–Z.
const sort=window.TracklineDirectorySort=(()=>{
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').normalize('NFC').trim();
 const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
 const han=/\p{Script=Han}/u, hangul=/\p{Script=Hangul}/u;
 const latin=/^[A-Za-z]/u;
 const syllables=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
 const vowels=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
 const finals=['','k','k','ks','n','nj','nh','t','l','lk','lm','lb','ls','lt','lp','lh','m','p','ps','t','t','ng','t','t','k','t','p','h'];
 const korean=s=>[...s].map(c=>{const n=c.codePointAt(0)-0xAC00;return n>=0&&n<11172?syllables[Math.floor(n/588)]+vowels[Math.floor(n%588/28)]+finals[n%28]:c;}).join('');
 const pinyin=s=>[...s].map(c=>han.test(c)?(window.TracklinePinyin?.(c)?.find(x=>/^[a-z]+$/i.test(x))??c):c).join('');
 function nameKey(row){
  const n=norm(row.name),first=[...n][0]??'';
  if(/^\p{N}$/u.test(first))return [1,n];
  if(latin.test(n))return [0,n];
  if(han.test(first))return [0,pinyin(n)];
  if(hangul.test(first)){
   // Prefer an actual Latin-script alias. Do not infer an artist identity from a
   // search hit or romanize an English alias whose content is not a name.
   const alias=(row.aliases??[]).map(norm).find(v=>/^[A-Za-z][A-Za-z0-9 .’'_-]*$/.test(v));
   return [0,alias??korean(n)];
  }
  return [2,n];
 }
 const zhDigits={'零':0,'〇':0,'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
 function genNumber(text){
  const m=String(text??'').match(/(?:^|[ ·（(])第?([0-9]+|[零〇一二两三四五六七八九十百千]+)代/);
  if(!m)return null;
  if(/^\d+$/.test(m[1]))return Number(m[1])||null;
  let total=0,part=0;
  for(const c of m[1])if(c in zhDigits)part=zhDigits[c];else {const unit={十:10,百:100,千:1000}[c];total+=(part||1)*unit;part=0;}
  return total+part||null;
 }
 const groupKey=x=>norm(x).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const soloIDs=new Set(['artist-boa']) // BoA's existing profile explicitly records solo status.;
 function category(row){
  const m=String(row.meta??'');
  if(row.scope==='artist'&&(soloIDs.has(row.id)||/个人|独唱|solo/i.test(m)))return [2,0];
  const g=genNumber(m);
  return g==null?[1,0]:[0,g];
 }
 function attach(rows,meta){
  const map=new Map();
  for(const r of rows.filter(x=>x.scope==='artist')){
   // Prefer explicit category in a verified metadata field if the directory
   // label does not itself establish generation.
   let value=category(r);
   if(value[0]===1){
    const field=(meta?.[r.id]?.fields??[]).find(x=>/^(?:代际|团体代际|艺人类型|档案类型)$/.test(x[0])&&/^https:\/\//.test(x[2]??''));
    if(field)value=category({...r,meta:field[1]});
   }
   r.directoryCategory=value;const key=groupKey(r.name);if(!map.has(key))map.set(key,value);else map.set(key,null);
  }
  for(const r of rows.filter(x=>x.scope==='member'))r.directoryCategory=map.get(r.group)||map.get(groupKey(r.meta))||[1,0];
  return map;
 }
 function compare(a,b,mode='alpha'){
  if(mode==='generation'){
   const ac=a.directoryCategory??[1,0],bc=b.directoryCategory??[1,0];
   if(ac[0]!==bc[0])return ac[0]-bc[0];
   if(ac[1]!==bc[1])return ac[1]-bc[1];
  }
  const ak=a.directoryNameKey??(a.directoryNameKey=nameKey(a)),bk=b.directoryNameKey??(b.directoryNameKey=nameKey(b));
  return ak[0]-bk[0]||collator.compare(ak[1],bk[1]);
 }
 function ordered(rows,mode,hasQuery){
  // Array.sort is stable; equal keys retain their original order.
  return [...rows].sort((a,b)=>(hasQuery?((b.matchScore??0)-(a.matchScore??0)):0)||compare(a,b,mode));
 }
 return {nameKey,category,genNumber,attach,compare,ordered};
})();
const groupCategories=sort.attach(a,window.TracklineMetaData?.artists);

const term=q('#term');term.value=params.get('q')??'';
let typingTimer,composing=false;
const applyQuery=()=>{clearTimeout(typingTimer);page=1;show()};
const scheduleQuery=()=>{clearTimeout(typingTimer);typingTimer=setTimeout(applyQuery,120)};
term.addEventListener('compositionstart',()=>{composing=true;clearTimeout(typingTimer)});
term.addEventListener('compositionend',()=>{composing=false;scheduleQuery()});
term.addEventListener('input',e=>{if(!composing&&!e.isComposing)scheduleQuery()});
const generationBox=q('#generation');const genNames=['','一','二','三','四','五','六','七','八','九','十'];
for(const n of Array.from(new Set(a.map(r=>r.directoryCategory).filter(x=>x?.[0]===0).map(x=>x[1]))).sort((a,b)=>a-b)){if(![...generationBox.options].some(o=>sort.genNumber(o.value)===n)&&document.createElement){const option=document.createElement('option');option.value=(genNames[n]??String(n))+'代';option.textContent=option.value;generationBox.appendChild(option)}}
q('#generation').value=[...q('#generation').options].some(o=>o.value===params.get('gen'))?params.get('gen'):'';
q('#record-type').value=['artist','member','song','album','limited'].includes(params.get('type'))?params.get('type'):'';
const sortBox=q('#directory-sort');sortBox.value=params.get('sort')==='generation'?'generation':'alpha';sortBox.addEventListener('change',applyQuery);
q('#record-type').addEventListener('change',applyQuery);
q('#generation').addEventListener('change',applyQuery);
const workSearch=window.TracklineWorkSearch;
let workRows=null,workRequest=null,workError=false,worker,workKey='',currentResults=null,sequence=0,latestFallback=null,workerDisabled=false;
// Load/search the large works catalog off-thread. Keep the synchronous fallback for
// environments without Worker and never allow an old query to replace a newer one.
const scriptVersion=document.currentScript?.src?.split('?')[1]??'v=1';
function requestWorks(term,scope){
 const key=JSON.stringify([term,scope]);
 if(key===workKey&&(workRequest||currentResults||workError))return;
 workKey=key;currentResults=null;workError=false;
 const request=++sequence;
 workRequest=request;
 const finish=results=>{if(request!==sequence)return;workRequest=null;currentResults=results;workError=!results;show();};
 async function prepareInChunks(items){
  const rows=[];
  for(let i=0;i<items.length;i+=500){rows.push(...workSearch.prepare(items.slice(i,i+500)));if(i+500<items.length)await new Promise(resolve=>setTimeout(resolve,0));}
  return rows;
 }
 function fallback(){
  if(!workRows)workRows=fetch('work-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('work index');return r.json()}).then(prepareInChunks);
  workRows.then(rows=>{if(request===sequence)finish(workSearch.search(rows,term,scope));}).catch(()=>finish(null));
 }
 latestFallback=fallback;
 if(workerDisabled||typeof Worker!=='function'){fallback();return;}
 try{
  if(!worker){
   worker=new Worker('work-search-worker.js?'+scriptVersion);
   worker.onmessage=({data})=>{if(data.request!==sequence)return;workRequest=null;currentResults=data.results??null;workError=Boolean(data.error);show();};
   worker.onerror=()=>{workerDisabled=true;worker?.terminate();worker=null;latestFallback?.();};
  }
  worker.postMessage({request,term,scope});
 }catch{fallback();}
}
function show(){const t=q('#term').value, gen=q('#generation').value, scope=q('#record-type').value, onlyWorks=scope==='song'||scope==='album', worksEnabled=Boolean(workSearch&&(onlyWorks||(!scope&&!gen&&t.trim())));
if(worksEnabled)requestWorks(t,onlyWorks?scope:'');
const {matches:people,suggested}=onlyWorks?{matches:[],suggested:false}:search.search(a,t,{generation:gen,scope});
const works=worksEnabled?(currentResults??[]):[];
const workResults=works.map(x=>({...x,directoryCategory:groupCategories.get(x.artistKey)||[1,0]}));
const list=sort.ordered([...people,...workResults],sortBox.value,Boolean(t.trim()));
const pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(pages,Math.max(1,page));
q('#cards').innerHTML=list.slice((page-1)*12,page*12).map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.href??(x.id+'.html'))+'">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div>'+(x.matchReason?'<div><small>关联字/词：'+esc(x.matchReason.term)+' <span class="muted">（'+esc(x.matchReason.label)+'）</span></small></div>':'')+'<small>'+esc(x.status)+'</small></article>').join('');
q('#count').textContent=(suggested&&!works.length?'没有精确结果，以下是近似拼写：':'')+list.length+(worksEnabled?' 条结果':' 份档案')+(worksEnabled&&!currentResults?(workError?'，作品索引暂时不可用。':'，正在查找歌曲及发行…'):!list.length?'，可换一种拼法或清除筛选。':'');q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:q('#term').value,page:String(page),...(gen?{gen}:{}),...(scope?{type:scope}:{}),...(sortBox.value==='generation'?{sort:'generation'}:{})}).toString())}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();if(!composing)applyQuery()});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
