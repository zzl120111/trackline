'use strict';
(()=>{
const root=document.querySelector('#activity-detail'),q=new URLSearchParams(location.search),api=window.TracklineContentRoute;
if(!root||!api)return;
const kind=q.get('kind'),date=q.get('date'),id=q.get('id'),edition=q.get('edition')||date;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function ext(u,label){try{const x=new URL(u);return x.protocol==='https:'?'<a href="'+e(x.href)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>':''}catch{return ''}}
const dl=(k,v)=>v?'<dt>'+e(k)+'</dt><dd>'+e(v)+'</dd>':'';
async function issue(d){if(window.RoomData?.date===d)return window.RoomData;if(!api.safeDate(d))return null;const res=await fetch('history/'+d+'.json',{cache:'no-cache'});if(!res.ok)return null;const j=await res.json();return j?.date===d?j:null;}
function unavailable(){root.innerHTML='<h1>暂未找到这条历史动态</h1><p>可以回到<a href="./">我的关注</a>或<a href="history/">历史刊期</a>。不会自动跳到外站。</p>'}
(async()=>{
 if(!api.safeDate(date)||!id||id.length>600||!['news','release','schedule','birthday','debut'].includes(kind)){unavailable();return}
 let row,title,description,artist,tag,other='';
 if(kind==='news'){const x=await issue(date);row=x?.news?.find(n=>api.key(n)===id);if(row){title=row.title;description=row.summary;artist=row.artist;tag='新闻 · '+(row.tag??'');other='<a href="news.html">最新新闻</a> · <a href="history/">历史刊期</a>';}}
 else if(kind==='release'||kind==='schedule'){const x=await issue(edition);row=x?.calendar?.find(n=>n.date===date&&api.key(n)===id&&n.kind===kind);if(row){title=row.title;artist=row.artist;tag=kind==='release'?'发行安排':'公开日程';other='<a href="calendar.html">返回月历</a>';description='根据当期收录的原公开资料，未公布的信息不作推测。'}}
 else {const rows=kind==='birthday'?window.RoomCalendar?.birthdays:window.RoomCalendar?.debuts;row=rows?.find(n=>String(n.id)===id&&n.date.slice(5)===date.slice(5));if(row){artist=row.stage??row.artist;title=artist+(kind==='birthday'?(row.deceased?' 诞辰纪念':' 的生日'):' 出道纪念');tag=kind==='birthday'?(row.deceased?'诞辰纪念':'生日'):'出道纪念';description='资料日期：'+row.date+'；'+(kind==='birthday'&&row.deceased?'已故'+(Number.isInteger(row.ageAtDeath)?' · 享年 '+row.ageAtDeath+' 岁':''):(kind==='birthday'?'周年年龄':'出道周年')+' '+(Number(date.slice(0,4))-Number(row.date.slice(0,4))));other='<a href="calendar.html">返回月历</a>';}}
 if(!row){unavailable();return}
 const pr=api.profile({...row,artist},kind);
 document.title=title+' · 音序｜由 ChatGPT Dot 制作';
 root.innerHTML='<p class="eyebrow">FOLLOWING ACTIVITY</p><h1>'+e(title)+'</h1><dl>'+dl('动态类型',tag)+dl('日期',date)+dl('时间',row.time)+dl('地点',row.place)+dl('关联艺人',artist)+'</dl><p>'+e(description??'')+'</p>'+(pr?'<p><a href="'+e(pr)+'">查看关联艺人资料</a></p>':'')+'<p>'+ext(api.source(row),'核对原始出处')+'</p><p>'+other+' · <a href="./">返回我的关注</a></p>';
})().catch(unavailable);
})();
