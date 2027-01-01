'use strict';
(()=>{
const asText=x=>typeof x==='string'?x.trim():'';
const sourceKey=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.origin+u.pathname+u.search:null}catch{return null}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const db=window.TracklineScheduleDetails??[];
function key(x){return typeof x?.id==='string'&&x.id?x.id:[x?.date,asText(x?.artist),sourceKey(x?.source)].join('|')}
function get(x){return ['schedule','release'].includes(x?.kind)?db.find(r=>r.key===key(x)||r.id===x.id):null}
function url(x){const d=get(x);return d?'event.html?id='+encodeURIComponent(d.id):null}
function names(x){const d=get(x);return d?.participants?.filter(p=>!p.matchDisabled).flatMap(p=>[p.name,...(p.aliases??[])])??[]}
function displayArtist(x){const d=get(x);return d?.displayArtist??x?.artist??''}
function href(u,t){if(!sourceKey(u))return '';return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>'}
function person(p){const label=esc(p.name);const m=typeof p.artistId==='string'&&/^(artist|member)-[a-z0-9-]+$/.test(p.artistId)?'artists/'+p.artistId+'.html':null;return m?'<a href="'+m+'">'+label+'</a>':label}
function poster(d,field='image'){
 const im=d?.[field];if(!im||!im.source||!im.alt||!im.credit||!im.displayAllowed)return null;
 if(/^assets\/schedule-images\/[a-z0-9._-]+\.(?:jpg|png|webp)$/.test(im.path??''))return {url:im.path,...im};
 const u=sourceKey(im.url);if(!u)return null;
 // Only individually source-verified, display-authorised press or promotional images; never screenshots.
 return {url:u,...im};
}
function posterHTML(d,field,title){const p=poster(d,field);
 if(!p)return '<section class="panel artist-card"><h2>'+esc(title)+'</h2><p class="muted">暂未确认本场可直接展示的原图。</p></section>';
 return '<section class="panel artist-card"><h2>'+esc(title)+'</h2><figure class="schedule-poster"><img class="schedule-poster-img" loading="eager" decoding="async" src="'+esc(p.url)+'" alt="'+esc(p.alt)+'" '+(Number.isInteger(p.w)&&p.w>0&&Number.isInteger(p.h)&&p.h>0?'width="'+p.w+'" height="'+p.h+'" ':'')+'style="max-width:100%;height:auto;display:block;margin:auto"><figcaption>'+esc(p.credit)+' · '+href(p.source,'原图出处')+'</figcaption><p class="muted schedule-image-error" hidden>原图暂时加载失败，未替换成其他场次。</p></figure></section>';
}
function videoHTML(d,field,title){
 const v=d?.[field];if(!v?.displayAllowed||!v.source||!v.credit||!/^[-_A-Za-z0-9]{11}$/.test(v.youtubeId??''))return '';
 return '<section class="panel artist-card"><h2>'+esc(title)+'</h2><iframe title="'+esc(title)+'" loading="lazy" src="https://www.youtube-nocookie.com/embed/'+esc(v.youtubeId)+'" style="width:100%;aspect-ratio:16/9;border:0" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="muted">'+esc(v.credit)+' · '+href(v.source,'官方视频出处')+'</p></section>';
}
function render(id){const d=db.find(r=>r.id===id);if(!d)return '<h1>未找到该公开日程</h1><p>请返回<a href="calendar.html">月历</a>选择已收录日程。</p>';
 const dl=(k,v)=>'<dt>'+esc(k)+'</dt><dd>'+esc(v||'尚未公布或待核实')+'</dd>';
 const people=d.participants??[];
 return '<p class="eyebrow">公开日程</p><h1>'+esc(d.title)+'</h1><dl>'+dl('活动日期',d.date)+dl('当地时间',d.time)+dl('时区',d.timezone)+dl('场地或平台',d.place)+dl('主办或公布方',d.organizer)+'</dl><section class="panel artist-card"><h2>公开艺人名单及角色</h2>'+(people.length?'<ul>'+people.map(p=>'<li>'+person(p)+(p.role?' · '+esc(p.role):'')+'</li>').join('')+'</ul>':'<p>尚未确认出演名单。</p>')+(d.lineupNote?'<p class="muted">'+esc(d.lineupNote)+'</p>':'')+'</section>'+(d.description?'<section class="panel artist-card"><h2>日程介绍</h2><p>'+esc(String(d.description).replace('此为已公布的未来公开日程，不代表已经举行。','这是已公布的公开日程，是否实际举行以主办方后续公告为准。'))+'</p></section>':'')+posterHTML(d,'image','活动宣传图')+videoHTML(d,'promoVideo','官方宣传视频')+posterHTML(d,'lineupImage','出演阵容图')+videoHTML(d,'lineupVideo','官方阵容视频')+'<section class="panel artist-card"><h2>官方或原始依据</h2><ul>'+(d.sources??[]).map((s,i)=>'<li>'+href(s,'资料 '+(i+1))+'</li>').join('')+'</ul></section><p><a href="calendar.html">返回月历</a></p>';
}
window.TracklineSchedule={key,get,url,names,displayArtist,render,poster};
if(typeof document!=='undefined'&&document.querySelector){const root=document.querySelector('#event-detail');if(root){const id=new URLSearchParams(location.search).get('id');root.innerHTML=render(id);root.addEventListener('error',event=>{const a=event.target;if(a?.classList?.contains('schedule-poster-img')){a.hidden=true;a.style.display='none';const m=a.parentElement?.querySelector('.schedule-image-error');if(m)m.hidden=false}},true);const d=db.find(r=>r.id===id);if(d)document.title=d.title+' · 音序｜由 ChatGPT Dot 制作'}}
})();
