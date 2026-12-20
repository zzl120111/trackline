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
const localDate=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-');
const valid=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
const archives=new Map();
async function archive(date){
 if(archives.has(date))return archives.get(date);
 const req=fetch('history/'+date+'.json').then(r=>r.ok?r.json():null).then(x=>x?.date===date&&Array.isArray(x.news)?x:null).catch(()=>null);
 archives.set(date,req);
 const x=await req;if(!x)archives.delete(date);return x;
}
let seq=0;
async function render(){
 const turn=++seq;
 let p={};try{p=JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{}
 const hidden=new Set(Array.isArray(p.hide)?p.hide.map(norm):[]);
 const names=[...new Set(Array.isArray(p.follow)?p.follow.filter(x=>typeof x==='string').map(norm):[])].filter(k=>k&&!hidden.has(k));
 const profiles=new Map(names.map(k=>{const a=find(k);return [a?.id??k,{a,k}]}));
 const matches=n=>{const k=norm(n),a=find(k);return !hidden.has(k)&&(names.includes(k)||(a&&profiles.has(a.id)))};
 const row=({a,k})=>'<li>'+(a?'<a href="artists/'+encodeURIComponent(a.id)+'.html">'+esc(a.name)+'</a>':esc(k))+'</li>';
 const people=[...profiles.values()];
 list.innerHTML=people.length?'<ul>'+people.slice(0,8).map(row).join('')+'</ul>'+(people.length>8?'<details><summary>其余 '+(people.length-8)+' 位</summary><ul>'+people.slice(8).map(row).join('')+'</ul></details>':''):'<p class="muted">还没有关注。打开艺人资料页，点击「关注」即可。</p>';
 if(!people.length){feed.innerHTML='<p class="muted">关注艺人后，这里会显示近 14 天已收录的相关消息和月历动态。</p>';return;}
 const now=new Date(),days=Array.from({length:14},(_,i)=>localDate(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i,12)));
 const hasDate=x=>valid(x)&&days.includes(x);
 const other=(window.Issues??[]).filter(x=>x.local&&x.date!==d.date&&hasDate(x.date));
 const editions=[...(hasDate(d.date)?[d]:[]),...(await Promise.all(other.map(x=>archive(x.date)))).filter(Boolean)];
 if(turn!==seq)return;
 const news=editions.flatMap(ed=>ed.news.filter(x=>matches(x.title.split(' · ')[0])).map(x=>({title:x.title,date:ed.date,kind:'新闻',url:good(typeof x.source==='string'?x.source:x.source?.url)})));
 const agenda=(d.calendar??[]).filter(x=>matches(x.artist)&&hasDate(x.date)&&['schedule','release'].includes(x.kind)).map(x=>({title:x.title,date:x.date,kind:x.kind==='release'?'发行':'公开日程',url:good(x.source)}));
 const recurring=window.RoomCalendar??{};
 const rec=(items,kind)=>(items??[]).filter(x=>matches(x.artist)||matches(x.group)||matches(x.stage)).flatMap(x=>days.filter(z=>z.slice(5)===String(x.date??'').slice(5)&&z>=x.date).map(date=>({title:(x.stage??x.name??x.artist)+(x.stage&&x.artist?' · '+x.artist:x.group&&x.group!==x.artist?' · '+x.group:''),date,kind,url:good(x.source)})));
 const all=[...news,...agenda,...rec(recurring.birthdays,'生日'),...rec(recurring.debuts,'出道纪念')].sort((a,b)=>b.date.localeCompare(a.date));
 const items=[...new Map(all.map(a=>[[a.kind,a.date,norm(a.title)].join('|'),a])).values()];
 const entry=x=>'<li><small>'+esc(x.date)+' · '+esc(x.kind)+'</small><br>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>':esc(x.title))+'</li>';
 feed.innerHTML=items.length?'<ul>'+items.slice(0,5).map(entry).join('')+'</ul>'+(items.length>5?'<details><summary>更多近 14 天动态</summary><ul>'+items.slice(5).map(entry).join('')+'</ul></details>':''):'<p class="muted">近 14 天已收录的资料里，没有这些艺人的新闻或月历动态。</p>';
}
render();
window.addEventListener('pageshow',render);
window.addEventListener('focus',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
window.addEventListener('storage',e=>{if(e.key===key)render()});
})();
