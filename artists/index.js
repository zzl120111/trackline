'use strict';
const q=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), normal=x=>String(x??'').toLowerCase().normalize('NFKC').trim();
const search=window.TracklineArtistSearch, a=search.prepare(window.ArtistIndex??[],window.TracklineMemberSearch??[],window.TracklineMetaData?.artists);const params=new URLSearchParams(location.search);let page=Math.max(1,Number.parseInt(params.get('page'),10)||1);
const rel=window.TracklineArtistRelations, related=rel?.prepare(a,window.TracklineMetaData?.artists);
const listLinks=items=>items.map(x=>'<li><small>'+esc(x.kind)+'</small> <a href="'+esc(x.href)+'">'+esc(x.label)+'</a></li>').join('');
function relationCard(row){
 const data=related?.(row);
 if(!data)return '';
 const defer=data.key?'<p data-release-status>展开后读取关联发行。</p>':'';
 return '<details class="search-related" data-artist="'+esc(row.id)+'" data-catalog="'+esc(data.key)+'"><summary>关联项</summary>'+(data.links.length?'<ul>'+listLinks(data.links)+'</ul>':'')+defer+'</details>';
}
q('#cards').addEventListener('toggle',async e=>{
 const d=e.target;
 if(!d.matches?.('details.search-related')||!d.open||!d.dataset.catalog||d.dataset.loaded)return;
 d.dataset.loaded='1';const pending=d.querySelector('[data-release-status]');
 try{
  const items=await rel.loadReleases(d.dataset.artist,d.dataset.catalog);
  if(items.length)pending.outerHTML='<ul>'+listLinks(items)+'</ul>';
  else pending.textContent='暂无已收录的关联发行。';
 }catch{pending.textContent='暂时没读到关联发行；可进入艺人档案查看。';delete d.dataset.loaded;}
},true);
q('#term').value=params.get('q')??'';
q('#generation').value=[...q('#generation').options].some(o=>o.value===params.get('gen'))?params.get('gen'):'';
q('#record-type').value=['artist','member'].includes(params.get('type'))?params.get('type'):'';
q('#record-type').addEventListener('change',()=>{page=1;show()});
q('#generation').addEventListener('change',()=>{page=1;show()});
function show(){const t=q('#term').value, gen=q('#generation').value, scope=q('#record-type').value, {matches:list,suggested}=search.search(a,t,{generation:gen,scope}), pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(pages,Math.max(1,page));
q('#cards').innerHTML=list.slice((page-1)*12,page*12).map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.id)+'.html">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div>'+(x.namedMatch?'<div><small>匹配'+esc(x.namedMatch.label)+'：'+esc(x.namedMatch.term)+'</small></div>':'')+'<small>'+esc(x.status)+'</small>'+relationCard(x)+'</article>').join('');
q('#count').textContent=(suggested?'没有精确结果，以下是近似拼写：':'')+list.length+' 份档案'+(!list.length?'，可换一种拼法或清除筛选。':'');q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:q('#term').value,page:String(page),...(gen?{gen}:{}),...(scope?{type:scope}:{})}).toString())}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();page=1;show()});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
