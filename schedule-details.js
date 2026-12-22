'use strict';
(()=>{
const asText=x=>typeof x==='string'?x.trim():'';
const sourceKey=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.origin+u.pathname+u.search:null}catch{return null}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const db=window.TracklineScheduleDetails??[];
function key(x){return typeof x?.id==='string'&&x.id?x.id:[x?.date,asText(x?.artist),sourceKey(x?.source)].join('|')}
function get(x){return x?.kind==='schedule'?db.find(r=>r.key===key(x)):null}
function url(x){const d=get(x);return d?'event.html?id='+encodeURIComponent(d.id):null}
function names(x){const d=get(x);return d?.participants?.filter(p=>!p.matchDisabled).flatMap(p=>[p.name,...(p.aliases??[])])??[]}
function displayArtist(x){const d=get(x);return d?.displayArtist??x?.artist??''}
function href(u,t){if(!sourceKey(u))return '';return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>'}
function person(p){const label=esc(p.name);const m=typeof p.artistId==='string'&&/^(artist|member)-[a-z0-9-]+$/.test(p.artistId)?'artists/'+p.artistId+'.html':null;return m?'<a href="'+m+'">'+label+'</a>':label}
function render(id){const d=db.find(r=>r.id===id);if(!d)return '<h1>未找到该公开日程</h1><p>请返回<a href="calendar.html">月历</a>选择已收录日程。</p>';
 const dl=(k,v)=>'<dt>'+esc(k)+'</dt><dd>'+esc(v||'尚未公布或待核实')+'</dd>';
 const people=d.participants??[];
 return '<p class="eyebrow">PUBLIC SCHEDULE</p><h1>'+esc(d.title)+'</h1><dl>'+dl('活动日期',d.date)+dl('当地时间',d.time)+dl('时区',d.timezone)+dl('场地或平台',d.place)+dl('主办或公布方',d.organizer)+'</dl><section class="panel artist-card"><h2>公开艺人名单及角色</h2>'+(people.length?'<ul>'+people.map(p=>'<li>'+person(p)+(p.role?' · '+esc(p.role):'')+'</li>').join('')+'</ul>':'<p>尚未确认出演名单。</p>')+(d.lineupNote?'<p class="muted">'+esc(d.lineupNote)+'</p>':'')+'</section>'+(d.posterSource?'<p>'+href(d.posterSource,'查看官方原宣传图／公告')+'</p>':'')+(d.description?'<section class="panel artist-card"><h2>日程介绍</h2><p>'+esc(d.description)+'</p></section>':'')+(d.image&&/^assets\/schedule-images\/[a-z0-9._-]+\.(?:jpg|png|webp)$/.test(d.image.path??'')&&d.image.source?'<figure><img loading="lazy" decoding="async" src="'+esc(d.image.path)+'" alt="'+esc(d.image.alt??d.title)+'" style="max-width:100%;height:auto"><figcaption>'+href(d.image.source,'活动原图来源')+'</figcaption></figure>':'')+'<section class="panel artist-card"><h2>官方或原始依据</h2><ul>'+(d.sources??[]).map((s,i)=>'<li>'+href(s,'资料 '+(i+1))+'</li>').join('')+'</ul></section><p><a href="calendar.html">返回月历</a></p>';
}
window.TracklineSchedule={key,get,url,names,displayArtist,render};
if(typeof document!=='undefined'&&document.querySelector){const root=document.querySelector('#event-detail');if(root){const id=new URLSearchParams(location.search).get('id');root.innerHTML=render(id);const d=db.find(r=>r.id===id);if(d)document.title=d.title+' · 音序｜由 ChatGPT 制作'}}
})();
