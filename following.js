(()=>{
'use strict';
const d=window.RoomData,list=document.querySelector('#follow-list'),feed=document.querySelector('#follow-feed');
if(!d||!list||!feed)return;
const key='seoul-tracks.preferences.v1';
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const good=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.href:null}catch{return null}};
const aliases=a=>[a.name,...(a.fields??[]).filter(([k])=>k==='其他写法').flatMap(([,v])=>v.split(/\s*[/／、]\s*/))].map(norm).filter(Boolean);
const find=k=>{const g=window.TracklinePreferences?.resolve(k);if(g)return {id:g,name:window.TracklinePreferences.label(g)};return window.TracklineArtistRoute?window.TracklineArtistRoute.resolve(k):d.artists.find(a=>norm(a.name)===k)??(()=>{const a=d.artists.filter(x=>aliases(x).includes(k));return a.length===1?a[0]:null})();};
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
 const recurring=window.RoomCalendar??{};
 const members=(recurring.birthdays??[]).filter(x=>x.stage&&(x.group||x.artist));
 const memberKeys=new Map(),memberById=new Map(),memberAliases=new WeakMap();
 const memberNames=x=>{if(!memberAliases.has(x))memberAliases.set(x,[x.stage,...(Array.isArray(x.aliases)?x.aliases:[])].map(norm).filter(Boolean));return memberAliases.get(x)};
 for(const m of members){if(m.id&&!memberById.has(m.id))memberById.set(m.id,m);for(const k of new Set(memberNames(m))){if(!memberKeys.has(k))memberKeys.set(k,[]);memberKeys.get(k).push(m)}}
 const found=new Map(),findCached=k=>{k=norm(k);if(!found.has(k))found.set(k,find(k));return found.get(k)};
 const pref=window.TracklinePreferences,lookup=pref?.prepare?.(p);
 const effectiveCache=new Map(),effective=id=>{if(!effectiveCache.has(id))effectiveCache.set(id,lookup?lookup.effective(id):pref?.effective(p,id));return effectiveCache.get(id)};
 const explicit=id=>lookup?lookup.explicit(id):pref?.explicit(p,id);
 const hidden=new Set(Array.isArray(p.hide)?p.hide.map(norm):[]);
 const names=[...new Set(Array.isArray(p.follow)?p.follow.filter(x=>typeof x==='string').map(norm):[])].filter(k=>k&&!hidden.has(k));
 const profiles=new Map(names.map(k=>{const a=findCached(k);return [a?.id??k,{a,k}]}));
 const matches=n=>{const k=norm(n),a=findCached(k),v=effective(a?.id??k);return v?v.kind==='follow':!hidden.has(k)&&(names.includes(k)||(a&&profiles.has(a.id)))};
 const hiddenName=n=>{const k=norm(n),a=findCached(k),v=effective(a?.id??k);return v?v.kind==='hide':hidden.has(k)||(a&&aliases(a).some(v=>hidden.has(v)))};
 const groupsFor=(n,id)=>{const k=norm(n);const candidates=id?(memberById.has(id)?[memberById.get(id)]:[]):(memberKeys.get(k)??[]);return candidates.length===1?[candidates[0].group??candidates[0].artist]:[]};
 const memberMatches=x=>{const id=x.id?'member-'+x.id:null,v=id&&effective(id);if(v&&v.source)return v.kind==='follow';return !memberNames(x).some(hiddenName)&&(matches(x.group??x.artist)||memberNames(x).some(k=>groupsFor(k).length===1&&matches(k)))};
 const agendaMatches=x=>{
  const k=norm(x.artist);
  if(hiddenName(k))return false;
  if(window.TracklineSchedule?.get(x))return window.TracklineSchedule.names(x).some(n=>matches(n)&&!hiddenName(n));
  const direct=matches(k)||matches(x.group);
  const sourceMember=x.memberId?memberById.get(x.memberId):null;
  if(sourceMember){const child=effective('member-'+sourceMember.id);if(child?.source)return child.kind==='follow';if(memberNames(sourceMember).some(hiddenName))return false;}
  if(direct)return true;
  const related=sourceMember??(!findCached(k)&&groupsFor(k).length===1?memberKeys.get(k)?.[0]:null);
  return Boolean(related&&!memberNames(related).some(hiddenName)&&(memberNames(related).some(matches)||matches(related.group??related.artist)));
 };
 const row=({a,k})=>'<li>'+(a?'<a href="artists/'+encodeURIComponent(a.id)+'.html">'+esc(a.name)+'</a>':'<a href="artists/?q='+encodeURIComponent(k)+'">'+esc(k)+'</a>')+'</li>';
 const inherited=names.length?Object.keys(pref?.people??{}).filter(id=>effective(id)?.kind==='follow'&&!explicit(id)):[];const people=[...profiles.values()];
 list.innerHTML=people.length?'<ul>'+people.slice(0,8).map(row).join('')+'</ul>'+(people.length>8?'<details><summary>其余 '+(people.length-8)+' 位</summary><ul>'+people.slice(8).map(row).join('')+'</ul></details>':'')+(inherited.length?'<p class="muted">另有 '+inherited.length+' 个成员／分队继承团体关注。</p>':''):'<p class="muted">还没有关注。打开艺人资料页，点击「关注」即可。</p>';
 if(!people.length){feed.innerHTML='<p class="muted">关注艺人或团体后，这里会显示近期新闻和接下来 14 天已收录的月历动态。</p>';return;}
 const now=new Date(),offset=i=>localDate(new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,12));
 const today=offset(0),days=Array.from({length:14},(_,i)=>offset(-i));
 const calendarDays=Array.from({length:28},(_,i)=>offset(i-13));
 const recurringDates=new Map(calendarDays.map(date=>[date.slice(5),date]));
 const hasDate=x=>valid(x)&&days.includes(x);
 const other=(window.Issues??[]).filter(x=>x.local&&x.date!==d.date&&hasDate(x.date));
 const editions=[...(hasDate(d.date)?[d]:[]),...(await Promise.all(other.map(x=>archive(x.date)))).filter(Boolean)];
 if(turn!==seq)return;
 const news=editions.flatMap(ed=>ed.news.filter(x=>matches(x.artist??x.title.split(' · ')[0])).map(x=>({title:x.title,date:ed.date,kind:'新闻',url:window.TracklineContentRoute?.news(x,ed.date)})));
 const agenda=(d.calendar??[]).filter(x=>calendarDays.includes(x.date)&&['schedule','release'].includes(x.kind)&&agendaMatches(x)).map(x=>({id:x.id,title:x.title,date:x.date,kind:x.kind==='release'?'发行':'公开日程',url:window.TracklineContentRoute?.agenda(x,d.date),time:x.time,place:x.place}));
 const rec=(items,kind)=>(items??[]).filter(x=>valid(x.date)&&recurringDates.has(x.date.slice(5))&&recurringDates.get(x.date.slice(5))>=x.date&&(x.stage?memberMatches(x):matches(x.artist)||matches(x.group))).flatMap(x=>[recurringDates.get(x.date.slice(5))].map(date=>({id:x.id,title:(x.stage??x.name??x.artist)+(x.stage&&(x.group||x.artist)?' · '+(x.group??x.artist):'')+(kind==='生日'?(x.deceased?' · 诞辰纪念 · 已故'+(Number.isInteger(x.ageAtDeath)?' · 享年 '+x.ageAtDeath+' 岁':''):' · '+(Number(date.slice(0,4))-Number(x.date.slice(0,4)))+' 周岁'+(x.historical?' · 历史成员':'')):''),date,kind,url:window.TracklineContentRoute?.recurring(x,kind==='生日'?'birthday':'debut',date)})));
 const all=[...news,...agenda,...rec(recurring.birthdays,'生日'),...rec(recurring.debuts,'出道纪念')];
 const items=[...new Map(all.map(a=>[[a.kind,a.date,a.id??norm(a.title)].join('|'),a])).values()];
 const status=window.TracklineEventStatus;
 const entry=x=>{
  const s=status.info(x.date,today);
  return '<li class="event-card event-'+s.level+'"><small><time datetime="'+esc(x.date)+'">'+esc(x.date)+'</time> · '+status.badgeDate(x.date,today,esc)+' · '+status.badge(x.kind,esc)+([x.time,x.place].filter(Boolean).map(v=>' · '+esc(v)).join(''))+'</small><br>'+(window.TracklineContentRoute?.internal(x.url)?'<a href="'+esc(x.url)+'">'+esc(x.title)+'</a>':esc(x.title))+'</li>';
 };
 const show=(level,title,rows)=>'<section class="event-group event-'+level+'"><h4>'+title+'</h4><ul>'+rows.slice(0,5).map(entry).join('')+'</ul>'+(rows.length>5?'<details><summary>查看其余 '+(rows.length-5)+' 条</summary><ul>'+rows.slice(5).map(entry).join('')+'</ul></details>':'')+'</section>';
 feed.innerHTML=status.groups(items,today).filter(([, ,rows])=>rows.length).map(([level,title,rows])=>show(level,level==='next'?title+' · 未来 14 天':title,rows)).join('')||'<p class="muted">还没有已收录的相关日程或新闻。</p>';
}
let lastSignature=null,inFlight=null;
function requestRender(force=false){
 let signature=localDate(new Date());try{signature+='|'+(localStorage.getItem(key)||'{}')}catch{}
 if(!force&&signature===lastSignature)return inFlight;
 lastSignature=signature;
 inFlight=render().catch(()=>{lastSignature=null});return inFlight;
}
requestRender();
window.addEventListener('pageshow',()=>requestRender());
window.addEventListener('focus',()=>requestRender());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestRender()});
window.addEventListener('storage',e=>{if(e.key===key)requestRender()});
if(typeof setInterval==='function')setInterval(()=>requestRender(),60000);
})();
