'use strict';
(()=>{
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const n=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
const loose=s=>n(s).replace(/[\p{P}\p{S}\s]+/gu,'');
const array=x=>Array.isArray(x)?x.flatMap(array):typeof x==='string'?[x]:[];
const label=x=>window.TracklineReleaseTypes?.[x]??'类型待核';
const type=w=>Object.prototype.hasOwnProperty.call(window.TracklineReleaseTypes??{},w.type)?w.type:'unknown';
const year=w=>/^\d{4}(?:-|$)/.test(w.date??'')?w.date.slice(0,4):'unknown';
// Normalize once for each catalog item and once per query, not once per keystroke per alias.
const indexed=(parts,cache)=>{const result=[];for(const raw of parts){
 const key=String(raw??'');
 let item=cache?.get(key);
 if(item===undefined){ const text=n(key);item=text?{text,clean:loose(text)}:null;cache?.set(key,item); }
 if(item)result.push(item);
 }return result;};
const searchQuery=q=>{const text=n(q);return {text,clean:loose(text),tokens:text.split(/\s+/)}};
const matches=(parts,q)=>!q.text||parts.some(s=>s.text.includes(q.text)||(q.clean.length>1&&s.clean.includes(q.clean)))||q.tokens.every(t=>parts.some(s=>s.text.includes(t)));
const extra=x=>(x?.fields??[]).filter(([k])=>/别名|中文名|原名|其他写法|译名|异名|原曲/.test(k)).flatMap(([,v])=>array(v));
function prepare(releases,metadata=[],name=''){
 const aliases=new Map(),normalizedParts=new Map();
 for(const row of metadata){
  if(!Array.isArray(row)||row[0]!==name)continue;
  aliases.set(n(row[1])+'\0'+n(row[2]),extra(row[3]));
 }
 return releases.map((w,i)=>{
  const releaseKey=n(w.title)+'\0';
  const parts=[w.title,w.credit,...array(w.aliases),...array(w.altTitles),...array(w.zhTitle),...aliases.get(releaseKey)??[]];
  const tracks=(w.tracks??[]).map((t,j)=>({t,j,parts:[t.title,t.credit,...array(t.aliases),...array(t.altTitles),...array(t.zhTitle),...aliases.get(releaseKey+n(t.title))??[]]})).sort((a,b)=>(Number(a.t.disc)||1)-(Number(b.t.disc)||1)||(Number(a.t.number)||a.j+1)-(Number(b.t.number)||b.j+1)||a.j-b.j);
  return {w,i,parts,search:indexed(parts,normalizedParts),tracks:tracks.map(t=>({...t,search:indexed(t.parts,normalizedParts)})),type:type(w),year:year(w)};
 }).filter(r=>!r.w.identityExcluded);
}
function filter(rows,{q='',scope='all',kind='',y=''}={}){
 const query=searchQuery(q);
 return rows.flatMap(row=>{
  if((kind&&row.type!==kind)||(y&&row.year!==y))return [];
  if(!query.text)return [{...row,matchedTracks:row.tracks,trackOnly:false}];
  const releaseMatch=scope!=='song'&&matches(row.search??indexed(row.parts),query);
  // A matching release already returns every track; scanning all track aliases cannot change this result.
  if(releaseMatch)return [{...row,matchedTracks:row.tracks,trackOnly:false}];
  const matched=scope==='release'?[]:row.tracks.filter(t=>matches(t.search??indexed(t.parts),query));
  if(!releaseMatch&&!matched.length)return [];
  return [{...row,matchedTracks:releaseMatch?row.tracks:matched,trackOnly:!releaseMatch}];
 });
}
function ordered(rows,order='asc'){
 const valid=r=>/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(r.w.date??'');
 return [...rows].sort((a,b)=>{const av=valid(a),bv=valid(b);if(av!==bv)return av?-1:1;return (av?(order==='desc'?-1:1)*a.w.date.localeCompare(b.w.date):0)||a.i-b.i;});
}
const PAGE_SIZE=24;
function pageSlice(rows,page=0,size=PAGE_SIZE){
 const pages=Math.max(1,Math.ceil(rows.length/size));
 const index=Math.min(pages-1,Math.max(0,Math.floor(page)||0));
 return {pages,index,rows:rows.slice(index*size,(index+1)*size)};
}
window.TracklineReleaseSearch={prepare,filter,ordered,pageSlice};
const area=document.querySelector('#artist-releases'),name=area?.dataset.catalog;
if(!area||!name||!/^[a-z0-9-]+$/.test(name))return;
// Legacy profile pages may include this script twice; initialize each release panel only once.
if(area.dataset.tracklineReleaseInitialized==='1')return;
area.dataset.tracklineReleaseInitialized='1';
const opt=(value,title)=>'<option value="'+e(value)+'">'+e(title)+'</option>';
const revision=window.TracklineMetaData?.profileData?.releaseVersions?.[name];
const versioned=/^[a-f0-9]{16}$/.test(revision||'');
const requestJSON=async (url,cache='no-cache')=>{
 const controller=typeof AbortController==='function'?new AbortController():null;
 let timer;if(controller)timer=setTimeout(()=>controller.abort(),22000);
 try{const r=await fetch(url,{cache,...(controller?{signal:controller.signal}:{})});if(!r.ok)throw Error('catalog');return await r.json()}
 finally{if(timer)clearTimeout(timer)}
};
function load(){
 requestJSON('../releases/'+name+'.json'+(versioned?'?v='+revision:''),versioned?'default':'no-cache').then(x=>{
 if(!Array.isArray(x.releases))throw Error('catalog');

 const works=x.releases.filter(w=>!w.identityPending && !w.sourceOnly && Array.isArray(w.tracks)&&w.tracks.length);
 // Keep the original fallback available when personal data fails or is unavailable.
 // With a real loaded catalog, remove only the stale duplicate placeholder from display.
 if(name.startsWith('member-')&&works.some(w=>!w.identityExcluded&&!w.videoOnly&&w.type!=='video-only')) {
  for(const panel of document.querySelectorAll?.('section.panel.artist-card')??[]) {
   if(panel===area)continue;const heading=panel.querySelector?.('h2'),p=panel.querySelector?.('p');
   if(heading?.textContent?.trim()==='发行与曲目'&&p?.textContent?.trim()==='团体作品目录。个人发行待完整核实，不将团体发行算作个人。') panel.hidden=true;
  }
 }
 const dated=works.filter(w=>/^\d{4}(?:-\d{2}){0,2}$/.test(w.date)).sort((a,b)=>a.date.localeCompare(b.date));
 const link=(w,t)=>'<a href="../release.html?artist='+encodeURIComponent(name)+'&amp;id='+encodeURIComponent(w.routeId)+(t?'&amp;track='+encodeURIComponent(t.routeId):'')+'">'+e(t?t.title:w.title)+'</a>';
 if(works.length){
  const info=document.createElement('section');info.className='panel artist-card';info.style.overflowWrap='anywhere';
  const years=new Set(dated.map(w=>w.date.slice(0,4)));
  const kinds=new Map();for(const w of works){const l=label(type(w));kinds.set(l,(kinds.get(l)||0)+1)}
  const edge=w=>e(w.date)+' · '+link(w);
  info.innerHTML='<h2>作品足迹</h2><p>已收录 '+works.length+' 个发行版本'+(years.size?'，分布在 '+years.size+' 个有记录的年份':'')+'。含合作及参与作品。</p><p>'+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,v])=>e(k)+' × '+v).join(' · ')+'</p>'+(dated.length?'<dl><dt>最早收录的发行</dt><dd>'+edge(dated[0])+'</dd>'+(dated.length>1?'<dt>最近收录的发行</dt><dd>'+edge(dated.at(-1))+'</dd>':'')+'</dl>':'');
  area.before(info);
  const projectedStyles=window.TracklineMetaData?.profileData?.styles;
  const stylePromise=projectedStyles&&Object.hasOwn(projectedStyles,name)?Promise.resolve(projectedStyles[name]):requestJSON('../artists/style-index.json');
  stylePromise.then(index=>{
   if(!index)return;const styles=new Map();
   for(const w of works)for(const t of w.tracks){
    const tags=index[t.routeId];if(!tags)continue;
    for(const tag of tags){if(!styles.has(tag))styles.set(tag,new Map());const m=styles.get(tag);if(!m.has(t.title))m.set(t.title,link(w,t))}
   }
   if(!styles.size)return;
   const list=[...styles].sort((a,b)=>b[1].size-a[1].size);
   const rows=list.map(([k,v])=>'<dt>'+e(k)+'</dt><dd>'+[...v.values()].slice(0,3).join(' · ')+'</dd>');
   info.insertAdjacentHTML('beforeend','<h3>曲风与听歌示例</h3><p class="muted">来自已核实的单曲风格及融合元素，点击曲名查看依据。</p><dl>'+rows.slice(0,5).join('')+'</dl>'+(rows.length>5?'<details><summary>另有 '+(rows.length-5)+' 种风格与元素</summary><dl>'+rows.slice(5).join('')+'</dl></details>':''));
  }).catch(()=>{});
 }

 const rows=prepare(x.releases,window.TracklineMetaData?.releases??[],name);
 const kinds=[...new Set(rows.map(r=>r.type))].sort((a,b)=>label(a).localeCompare(label(b),'zh-CN'));
 const years=[...new Set(rows.map(r=>r.year))].sort((a,b)=>a==='unknown'?1:b==='unknown'?-1:b.localeCompare(a));
 area.innerHTML='<h2>发行与曲目</h2><p>收录 '+rows.length+' 份发行记录。逐版核验状态见作品详情；不同版本保留原平台日期和署名。</p>'+
 '<div class="release-filter" role="search" aria-label="发行与曲目筛选">'+
 '<label class="release-filter-query">搜索发行或曲目<input type="search" id="release-query" placeholder="输入专辑、歌曲名称或别名" autocomplete="off"></label>'+
 '<label>搜索范围<select id="release-scope">'+opt('all','发行和曲目')+opt('release','仅发行')+opt('song','仅曲目')+'</select></label>'+
 '<label>发行类型<select id="release-kind">'+opt('','全部类型')+kinds.map(k=>opt(k,label(k))).join('')+'</select></label>'+
 '<label>发行年份<select id="release-year">'+opt('','全部年份')+years.map(y=>opt(y,y==='unknown'?'年份待核':y+' 年')).join('')+'</select></label>'+
 '<label>排列顺序<select id="release-sort">'+opt('asc','从早到晚')+opt('desc','从新到旧')+'</select></label>'+
 '<label class="release-filter-jump">快速定位发行<select id="release-jump"><option value="">选择一份发行</option></select></label>'+
 '<button type="button" id="release-clear">清除筛选</button></div>'+
 '<p id="release-result-count" class="muted" role="status" aria-live="polite"></p><div id="release-results"></div><div role="navigation" id="release-pages" aria-label="发行结果分页" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.6rem;padding:.5rem 0" hidden><button type="button" id="release-prev">上一页</button><span id="release-page-number" aria-live="polite"></span><button type="button" id="release-next">下一页</button></div>';
 const q=area.querySelector('#release-query'),scope=area.querySelector('#release-scope'),kind=area.querySelector('#release-kind'),y=area.querySelector('#release-year'),sort=area.querySelector('#release-sort'),jump=area.querySelector('#release-jump'),status=area.querySelector('#release-result-count'),results=area.querySelector('#release-results');
 const pages=area.querySelector('#release-pages'),prev=area.querySelector('#release-prev'),next=area.querySelector('#release-next'),pageNumber=area.querySelector('#release-page-number');
 // Preserve all matches in memory and all jump options; mount only the current result page.
 const asc=ordered(rows,'asc'),desc=ordered(rows,'desc');
 let filtered=[],page=0,lastOpts='',searching=false;
 function trackList(items,url){
  const discs=new Map();
  for(const x of items){const d=Number.isInteger(x.t.disc)&&x.t.disc>0?x.t.disc:1;if(!discs.has(d))discs.set(d,[]);discs.get(d).push(x);}
  return [...discs].map(([d,ts])=>(discs.size>1||d>1?'<h5>第'+d+'碟</h5>':'')+'<ol>'+ts.map(({t,j})=>'<li value="'+(Number.isInteger(t.number)&&t.number>0?t.number:j+1)+'"><a href="'+url+'&amp;track='+encodeURIComponent(t.routeId||j)+'">'+e(t.title)+'</a>'+(window.TracklineTrackRoles?.render(t)??'')+(window.TracklineTrackLanguages?.render(t)??'')+(t.credit?' <small>· '+e(t.credit)+'</small>':'')+((t.originalArtist||t.originalTitle||t.originalWork||t.cover===true||t.coverSong===true||t.isCover===true||t.version==='cover')?' <span class="badge">'+e(t.version==='cover'||t.cover===true?'翻唱版':t.version||'原作／版本资料')+'</span>':'')+'</li>').join('')+'</ol>').join('');
 }
 let pendingDetails=new Map();
 function populate(el){const data=pendingDetails.get(el.id);if(!data)return;const target=el.querySelector("[data-release-tracks]");if(target){target.innerHTML=trackList(data.tracks,data.url);pendingDetails.delete(el.id);}}
 results.addEventListener("toggle",ev=>{if(ev.target.open)populate(ev.target)},true);
 function renderPage(){
  pendingDetails=new Map();
  const part=pageSlice(filtered,page);page=part.index;
  pages.hidden=part.pages<=1;pages.style.display=part.pages<=1?'none':'flex';
  pageNumber.textContent='第 '+(page+1)+' / '+part.pages+' 页';
  prev.disabled=page===0;next.disabled=page+1>=part.pages;
  results.innerHTML=filtered.length?part.rows.map(({w,i,tracks,matchedTracks,trackOnly})=>{
   const url='../release.html?artist='+encodeURIComponent(name)+'&amp;id='+encodeURIComponent(w.routeId||i);
   if(w.identityPending)return '<details class="panel details release-entry" id="release-entry-'+i+'"><summary><strong>'+e(w.title)+'</strong> <span class="badge">归属待核</span></summary><p>'+e(w.identityNote)+'</p><p><a href="'+url+'">查看待核版本及出处</a></p></details>';
   if(!trackOnly)pendingDetails.set('release-entry-'+i,{tracks:matchedTracks,url});
   return '<details class="panel details release-entry" id="release-entry-'+i+'"'+(trackOnly?' open':'')+'><summary><strong>'+e(w.title)+'</strong> <span class="badge">'+e(label(type(w)))+'</span> <span class="release-meta">'+e(w.date??'日期待核')+' · '+tracks.length+(Number.isInteger(w.catalogCount)&&w.catalogCount>tracks.length?' / '+w.catalogCount+' 个曲位（部分）':' 首')+(trackOnly?'（匹配 '+matchedTracks.length+' 首）':'')+'</span></summary><h3><a href="'+url+'">'+e(w.title)+'</a></h3><p>'+e(w.credit)+(Array.isArray(w.artistParticipationPositions)?(w.full?' · 完整发行；该艺人署名 ':' · 仅列该艺人署名 ')+w.artistParticipationPositions.length+' 个曲位'+(!w.full&&w.fullEditionLink?'；完整母版见发行详情':''):w.full?'':' · 仅收录该艺人署名曲目')+'</p><h4>曲目'+(trackOnly?'（仅显示匹配项目）':'')+'</h4>'+(trackOnly?trackList(matchedTracks,url):'<div data-release-tracks></div>')+(trackOnly&&matchedTracks.length<tracks.length?'<p class="muted"><a href="'+url+'">查看所属发行的完整曲目</a></p>':'')+(w.rights?.name?'<p class="muted">录音版权署名：'+e(w.rights.name)+'</p>':'')+'</details>';
  }).join(''):'<p class="muted">没有匹配项。试试其他名称、别名，或清除筛选。</p>';
 }
 function render(){
  const opts={q:q.value,scope:scope.value,kind:kind.value,y:y.value};
  const signature=JSON.stringify([n(opts.q),opts.scope,opts.kind,opts.y,sort.value]);
  if(signature===lastOpts)return;lastOpts=signature;
  page=0;filtered=filter(sort.value==='desc'?desc:asc,opts);
  searching=!!n(opts.q);
  const count=filtered.reduce((a,r)=>a+r.matchedTracks.length,0);
  status.textContent='显示 '+filtered.length+' / '+rows.length+' 份发行 · '+count+' 条'+(searching?'显示曲目':'曲目')+(searching?'（搜索命中所属发行或曲目）':'');
  jump.innerHTML=opt('','选择一份发行')+filtered.map(({w,i})=>opt(i,w.title+' · '+(w.date??'日期待核')+' · '+label(type(w)))).join('');
  jump.disabled=!filtered.length;
  renderPage();
 }
 let frame=0;
 q.addEventListener('input',()=>{if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=0;render()})});
 q.addEventListener('compositionend',render);
 for(const ctl of [scope,kind,y,sort])ctl.addEventListener('change',render);
 area.querySelector('#release-clear').addEventListener('click',()=>{q.value='';scope.value='all';kind.value='';y.value='';sort.value='asc';render();q.focus()});
 prev.addEventListener('click',()=>{page--;renderPage();results.scrollIntoView({block:'start',behavior:'auto'})});
 next.addEventListener('click',()=>{page++;renderPage();results.scrollIntoView({block:'start',behavior:'auto'})});
 jump.addEventListener('change',()=>{if(!/^\d+$/.test(jump.value))return;const index=filtered.findIndex(r=>r.i===Number(jump.value));if(index<0)return;const selected=Math.floor(index/PAGE_SIZE);if(selected!==page){page=selected;renderPage();}const target=area.querySelector('#release-entry-'+jump.value);if(!target)return;target.open=true;populate(target);target.scrollIntoView({block:'start',behavior:'auto'});target.querySelector('summary')?.focus({preventScroll:true})});
 render();
}).catch(()=>{area.innerHTML='<h2>发行与曲目</h2><p>发行资料暂时读取失败，其他档案仍可浏览。</p><button type="button" id="tl-release-retry">重新加载发行资料</button>';
 area.querySelector('#tl-release-retry')?.addEventListener('click',()=>{area.innerHTML='<h2>发行与曲目</h2><p role="status">正在重新读取发行资料…</p>';load()},{once:true});
});
}
load();
})();
