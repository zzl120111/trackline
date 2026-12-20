(()=>{
'use strict';
const d=window.RoomData,list=document.querySelector('#follow-list'),feed=document.querySelector('#follow-feed');
if(!d||!list||!feed)return;
const key='seoul-tracks.preferences.v1';
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const good=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.href:null}catch{return null}};
const aliases=a=>[a.name,...a.fields.filter(([k])=>k==='其他写法').flatMap(([,v])=>v.split(/\s*[/／、]\s*/))].map(norm).filter(Boolean);
const find=k=>d.artists.find(a=>norm(a.name)===k)??(()=>{const a=d.artists.filter(x=>aliases(x).includes(k));return a.length===1?a[0]:null})();
function render(){
 let p={};try{p=JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{}
 const hidden=new Set(Array.isArray(p.hide)?p.hide.map(norm):[]);
 const names=[...new Set(Array.isArray(p.follow)?p.follow.filter(x=>typeof x==='string').map(norm):[])].filter(k=>k&&!hidden.has(k));
 const profiles=new Map(names.map(k=>{const a=find(k);return [a?.id??k,{a,k}]}));
 const matches=n=>{const k=norm(n),a=find(k);return !hidden.has(k)&&(names.includes(k)||(a&&profiles.has(a.id)))};
 const row=({a,k})=>'<li>'+(a?'<a href="artists/'+encodeURIComponent(a.id)+'.html">'+esc(a.name)+'</a>':esc(k))+'</li>';
 const people=[...profiles.values()];
 list.innerHTML=people.length?'<ul>'+people.slice(0,8).map(row).join('')+'</ul>'+(people.length>8?'<details><summary>其余 '+(people.length-8)+' 位</summary><ul>'+people.slice(8).map(row).join('')+'</ul></details>':''):'<p class="muted">还没有关注。打开艺人资料页，点击「关注」即可。</p>';
 if(!people.length){feed.innerHTML='<p class="muted">关注艺人后，这里会显示已收录的相关消息。</p>';return;}
 const news=d.news.filter(x=>matches(x.title.split(' · ')[0])).map(x=>({title:x.title,date:d.date,kind:'新闻',url:good(typeof x.source==='string'?x.source:x.source?.url)}));
 const agenda=d.calendar.filter(x=>matches(x.artist)&&['schedule','release'].includes(x.kind)).map(x=>({title:x.title,date:x.date,kind:x.kind==='release'?'发行':'公开日程',url:good(x.source)}));
 const items=[...news,...agenda].sort((a,b)=>b.date.localeCompare(a.date));
 const item=x=>'<li><small>'+esc(x.date)+' KST · '+esc(x.kind)+'</small><br>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>':esc(x.title))+'</li>';
 feed.innerHTML=items.length?'<ul>'+items.slice(0,5).map(item).join('')+'</ul>'+(items.length>5?'<details><summary>更多已收录动态</summary><ul>'+items.slice(5).map(item).join('')+'</ul></details>':''):'<p class="muted">已收录的内容里暂无这些艺人的新闻或公开日程。</p>';
}
render();
window.addEventListener('pageshow',render);
window.addEventListener('storage',e=>{if(e.key===key)render()});
})();
