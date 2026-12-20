'use strict';
const q=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]), normal=x=>String(x??'').toLowerCase().normalize('NFKC').trim();
const a=window.ArtistIndex;const params=new URLSearchParams(location.search);let page=Math.max(1,Number.parseInt(params.get('page'),10)||1);
q('#term').value=params.get('q')??'';
function show(){const t=normal(q('#term').value), list=a.filter(x=>!t||normal(x.name+' '+x.find).includes(t)), pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(pages,Math.max(1,page));
q('#cards').innerHTML=list.slice((page-1)*12,page*12).map(x=>'<article class="panel artist-card"><strong><a href="'+esc(x.id)+'.html">'+esc(x.name)+'</a></strong><div class="muted">'+esc(x.meta)+'</div><small>'+esc(x.status)+'</small></article>').join('');
q('#count').textContent=list.length+' 份档案';q('#page').textContent=page+' / '+pages;q('#prev').disabled=page<=1;q('#next').disabled=page>=pages;
history.replaceState(null,'','?'+new URLSearchParams({q:q('#term').value,page:String(page)}).toString())}
q('#directory-search').addEventListener('submit',e=>{e.preventDefault();page=1;show()});q('#prev').onclick=()=>{page--;show()};q('#next').onclick=()=>{page++;show()};show();
