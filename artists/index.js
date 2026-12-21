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
q('#record-type').value=['artist','member'].includes(params.get('type'))?params.get('type'):'';
q('#record-type').addEventListener('change',applyQuery);
q('#generation').addEventListener('change',applyQuery);
function show(){const t=q('#term').value, gen=q('#generation').value, scope=q('#record-type').value, {matches:list,suggested}=search.search(a,t,{generation:gen,scope}), pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(pages,Math.max(1,page));
q('#cards').innerHTML=list.slice((page-1)*12,page*12).map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.id)+'.html">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div>'+(x.matchReason?'<div><small>关联字/词：'+esc(x.matchReason.term)+' <span class="muted">（'+esc(x.matchReason.label)+'）</span></small></div>':'')+'<small>'+esc(x.status)+'</small></article>').join('');
q('#count').textContent=(suggested?'没有精确结果，以下是近似拼写：':'')+list.length+' 份档案'+(!list.length?'，可换一种拼法或清除筛选。':'');q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:q('#term').value,page:String(page),...(gen?{gen}:{}),...(scope?{type:scope}:{})}).toString())}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();if(!composing)applyQuery()});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
