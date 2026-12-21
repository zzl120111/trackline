(()=>{
'use strict';
const d=window.RoomData,list=document.querySelector('#follow-list'),feed=document.querySelector('#follow-feed');
if(!d||!list||!feed)return;
const key='seoul-tracks.preferences.v1';
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const good=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.href:null}catch{return null}};
const aliases=a=>[a.name,...(a.fields??[]).filter(([k])=>k==='其他写法').flatMap(([,v])=>v.split(/\s*[/／、]\s*/))].map(norm).filter(Boolean);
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
 const recurring=window.RoomCalendar??{};
 const members=(recurring.birthdays??[]).filter(x=>x.stage&&(x.group||x.artist));
 const memberNames=x=>[x.stage,...(Array.isArray(x.aliases)?x.aliases:[])].map(norm).filter(Boolean);
 const hidden=new Set(Array.isArray(p.hide)?p.hide.map(norm):[]);
 const names=[...new Set(Array.isArray(p.follow)?p.follow.filter(x=>typeof x==='string').map(norm):[])].filter(k=>k&&!hidden.has(k));
 const profiles=new Map(names.map(k=>{const a=find(k);return [a?.id??k,{a,k}]}));
 const matches=n=>{const k=norm(n),a=find(k);return !hidden.has(k)&&(names.includes(k)||(a&&profiles.has(a.id)))};
 const hiddenName=n=>{const k=norm(n),a=find(k);return hidden.has(k)||(a&&aliases(a).some(v=>hidden.has(v)))};
 const groupsFor=(n,id)=>{const k=norm(n);const candidates=members.filter(x=>id?x.id===id:memberNames(x).includes(k));return candidates.length===1?[candidates[0].group??candidates[0].artist]:[]};
 const memberMatches=x=>!memberNames(x).some(hiddenName)&&(matches(x.group??x.artist)||memberNames(x).some(k=>groupsFor(k).length===1&&matches(k)));
 const agendaMatches=x=>{
  const k=norm(x.artist);
  if(hiddenName(k))return false;
  const direct=matches(k)||matches(x.group);
  const sourceMember=x.memberId?members.find(m=>m.id===x.memberId):null;
  if(sourceMember&&memberNames(sourceMember).some(hiddenName))return false;
  if(direct)return true;
  const related=sourceMember??(!find(k)&&groupsFor(k).length===1?members.find(m=>memberNames(m).includes(k)):null);
  return Boolean(related&&!memberNames(related).some(hiddenName)&&(memberNames(related).some(matches)||matches(related.group??related.artist)));
 };
 const row=({a,k})=>'<li>'+(a?'<a href="artists/'+encodeURIComponent(a.id)+'.html">'+esc(a.name)+'</a>':esc(k))+'</li>';
 const people=[...profiles.values()];
 list.innerHTML=people.length?'<ul>'+people.slice(0,8).map(row).join('')+'</ul>'+(people.length>8?'<details><summary>其余 '+(people.length-8)+' 位</summary><ul>'+people.slice(8).map(row).join('')+'</ul></details>':''):'<p class="muted">还没有关注。打开艺人资料页，点击「关注」即可。</p>';
 if(!people.length){feed.innerHTML='<p class="muted">关注艺人或团体后，这里会显示近期新闻和接下来 14 天已收录的月历动态。</p>';return;}
 const now=new Date(),offset=i=>localDate(new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,12));
 const today=offset(0),days=Array.from({length:14},(_,i)=>offset(-i));
 const calendarDays=Array.from({length:28},(_,i)=>offset(i-13));
 const countdown=new Map(Array.from({length:15},(_,i)=>[offset(i),i?i+' 天后':'今天']));
 const hasDate=x=>valid(x)&&days.includes(x);
 const other=(window.Issues??[]).filter(x=>x.local&&x.date!==d.date&&hasDate(x.date));
 const editions=[...(hasDate(d.date)?[d]:[]),...(await Promise.all(other.map(x=>archive(x.date)))).filter(Boolean)];
 if(turn!==seq)return;
 const news=editions.flatMap(ed=>ed.news.filter(x=>matches(x.title.split(' · ')[0])).map(x=>({title:x.title,date:ed.date,kind:'新闻',url:good(typeof x.source==='string'?x.source:x.source?.url)})));
 const agenda=(d.calendar??[]).filter(x=>agendaMatches(x)&&calendarDays.includes(x.date)&&['schedule','release'].includes(x.kind)).map(x=>({id:x.id,title:x.title,date:x.date,kind:x.kind==='release'?'发行':'公开日程',url:good(x.source),time:x.time,place:x.place}));
 const rec=(items,kind)=>(items??[]).filter(x=>valid(x.date)&&(x.stage?memberMatches(x):matches(x.artist)||matches(x.group))).flatMap(x=>calendarDays.filter(z=>z.slice(5)===x.date.slice(5)&&z>=x.date).map(date=>({id:x.id,title:(x.stage??x.name??x.artist)+(x.stage&&(x.group||x.artist)?' · '+(x.group??x.artist):''),date,kind,url:good(x.source)})));
 const all=[...news,...agenda,...rec(recurring.birthdays,'生日'),...rec(recurring.debuts,'出道纪念')];
 const items=[...new Map(all.map(a=>[[a.kind,a.date,a.id??norm(a.title)].join('|'),a])).values()];
 const yesterday=offset(-1);
 const entry=x=>{
  const when=x.date===yesterday?'昨天':x.kind!=='新闻'?countdown.get(x.date):null;
  const tone=when?(x.date===today?'today':x.date===yesterday?'past':'next'):'';
  return '<li'+(tone?' class="follow-event follow-'+tone+'"':'')+'><small><time datetime="'+esc(x.date)+'">'+esc(x.date)+'</time>'+(when?' · <span class="follow-when">'+esc(when)+'</span>':'')+([x.kind,x.time,x.place].filter(Boolean).map(v=>' · '+esc(v)).join(''))+'</small><br>'+(x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>':esc(x.title))+'</li>';
 };
 const show=(title,rows,empty)=>'<h4>'+title+'</h4>'+(rows.length?'<ul>'+rows.slice(0,5).map(entry).join('')+'</ul>'+(rows.length>5?'<details><summary>查看其余 '+(rows.length-5)+' 条</summary><ul>'+rows.slice(5).map(entry).join('')+'</ul></details>':''):'<p class="muted">'+empty+'</p>');
 const upcoming=items.filter(x=>x.kind!=='新闻'&&x.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
 const recent=items.filter(x=>x.date<today||x.kind==='新闻').sort((a,b)=>b.date.localeCompare(a.date));
 feed.innerHTML=show('今天及未来 14 天',upcoming,'还没有已收录的生日、发行或公开日程。')+show('近期动态',recent,'近 14 天没有已收录的相关消息。');
}
render();
window.addEventListener('pageshow',render);
window.addEventListener('focus',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
window.addEventListener('storage',e=>{if(e.key===key)render()});
})();
