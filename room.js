'use strict';
const D=window.RoomData, q=s=>document.querySelector(s), fmt=n=>new Intl.NumberFormat('zh-CN').format(n);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function url(x){try{const u=new URL(x);return u.protocol==='https:'?u.href:null}catch{return null}}
const link=(u,t)=>url(u)?'<a href="'+esc(url(u))+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':'';
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const label={day:'日榜',snapshot:'快照',archive:'日期存档',weekly:'歌曲周榜',missing:'未核实'};
const dateLocal=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const currentCharts=D.charts.filter(t=>!(D.date>='2027-01-01'&&t.name==='VIBE'));
const availableCharts=()=>currentCharts.filter(x=>x.rows.length);
const stagedChart=x=>x.provisionalActual===true;
const published=()=>availableCharts().filter(x=>!x.referenceOnly&&!stagedChart(x));
const provisional=()=>availableCharts().filter(stagedChart);
const references=()=>availableCharts().filter(x=>x.referenceOnly&&!stagedChart(x)&&!x.weeklyReference);
const chartState=x=>x.weeklyReference?'周榜 · 参考':stagedChart(x)?'暂定实际 · 参考快照':x.referenceOnly?'参考':'正式';
const delta=r=>Number.isInteger(r.delta)?r.delta:null;
function movement(r,t){
 if(t.weeklyReference){if(Number.isInteger(r.lastWeek)&&r.lastWeek>0)return {d:r.lastWeek-r.rank,label:'周榜',type:'delta'};if(Number.isInteger(r.weeks)&&r.weeks>0)return {type:r.weeks===1?'new':'reentry',label:'周榜'};return null}
 if(t.observedComparison?.kind==='adjacent_midnight_rolling_observation'){if(r.observedMovement==='new')return {type:'new',label:'观察'};if(Number.isInteger(r.observedDelta))return {type:'delta',d:r.observedDelta,label:'观察'}}
 if(t.referenceOnly||stagedChart(t)){if(r.sourceMovementText==='Re-entry')return {type:'reentry',label:'参考'};if(Number.isInteger(r.sourcePreviousRank)&&r.sourcePreviousRank>0&&Number.isInteger(r.sourceReportedDelta)&&r.sourcePreviousRank-r.rank===r.sourceReportedDelta)return {type:'delta',d:r.sourceReportedDelta,label:'参考'};return null}
 if(r.movement==='new_entry'||r.movement==='new'||r.providerDailyStatus==='new')return {type:'new',label:''};
 if(r.movement==='reentry'||r.providerDailyStatus==='reentry')return {type:'reentry',label:''};
 if(t.directionOnly&&['up','down'].includes(r.officialDirection))return {type:r.officialDirection,label:''};if(t.movement&&delta(r)!==null)return {type:'delta',d:delta(r),label:''};return null;
}
function move(r,t){const m=movement(r,t);if(m&&(m.label||m.type==='new'||m.type==='reentry')){let label=m.label+(m.type==='new'?'新进':m.type==='reentry'?'回榜':m.d>0?'↑ '+m.d:m.d<0?'↓ '+(-m.d):'=');return '<span class="'+(m.type==='new'||m.type==='reentry'||m.d>0?'up':m.d<0?'down':'muted')+'">'+esc(label)+'</span>'}if(stagedChart(t))return '<span class="muted" title="暂定参考快照未核实正式升降">—</span>';if(t.observedComparison?.kind==='adjacent_midnight_rolling_observation'){if(r.observedMovement==='new')return '<span class="up" title="午夜滚动榜观察变化">观察新进</span>';if(Number.isInteger(r.observedDelta)){const n=r.observedDelta;return '<span class="'+(n>0?'up':n<0?'down':'muted')+'" title="相邻午夜滚动榜观察变化，不是平台公布升降">'+(n>0?'↑ '+n:n<0?'↓ '+(-n):'=')+'</span>'}}if(t.directionOnly&&r.officialDirection==='up')return '<span class="up" title="来源仅提供升降方向">↑</span>';if(t.directionOnly&&r.officialDirection==='down')return '<span class="down" title="来源仅提供升降方向">↓</span>';if(r.movement==='new_entry')return '<span class="up">新进</span>';if(r.movement==='reentry')return '<span class="up">回榜</span>';if(t.movement&&delta(r)!==null){const n=delta(r);return '<span class="'+(n>0?'up':n<0?'down':'muted')+'">'+(n>0?'↑ '+n:n<0?'↓ '+(-n):'=')+'</span>'}return '<span class="muted" title="无可比数据">—</span>'}
function identity(name){if(window.TracklineArtistRoute)return window.TracklineArtistRoute.resolve(name);const k=norm(name);return D.artists.find(a=>norm(a.name)===k||a.fields.some(([key,v])=>key==='其他写法'&&v.split(/\s*[/／、]\s*/).some(x=>norm(x)===k)))}
const creditFallback=(x,t)=>'credit.html?'+new URLSearchParams({date:D.date,name:String(x??''),...(t?{platform:t.name}:{})}).toString();
const artistLink=(x,cid,row,t)=>{const hit=row?window.TracklineChartIdentity?.resolve(row):null;const a=hit?(hit.profileId?{id:hit.profileId}:null):identity(x);const ctx=t&&row?'?'+new URLSearchParams({date:D.date,platform:t.name,rank:String(row.rank)}).toString():'';if(a)return '<a class="credit" href="artists/'+esc(a.id)+'.html'+esc(ctx)+'">'+esc(x)+'</a>';const fallback=creditFallback(x,t);if(window.TracklineCreditParts?.render&&window.TracklineCreditParts.parts(x).filter(p=>p.name).length>1)return '<span class="credit">'+window.TracklineCreditParts.render(x,fallback,esc,{contributors:row?.participants??[]}).replace(/href="(artists\/[a-z0-9-]+\.html)"/g,(m,p)=>'href="'+p+esc(ctx)+'"')+'</span>';return '<a class="credit" href="'+esc(fallback)+'">'+esc(x)+'</a>'};
function chartSongHref(t,x){const q=new URLSearchParams({date:D.date,platform:t.name,rank:String(x.rank)});const r=window.TracklineChartRoutes?.date===D.date?window.TracklineChartRoutes.links?.[D.date+'|'+t.name+'|'+x.rank]?.url:null;if(typeof r==='string'&&/^release\.html\?artist=[a-z0-9-]+&id=e[a-f0-9]{20}&track=t[a-f0-9]{20}$/.test(r))return r+'&'+q.toString();if(x.sid&&/^[a-z0-9-]{1,128}$/.test(x.sid))q.set('id',x.sid);return 'song.html?'+q.toString()}
const chartSongLink=(t,x)=>'<a href="'+esc(chartSongHref(t,x))+'">'+esc(x.title)+'</a>';
if(q('#overview')){
q('#edition-code').textContent=D.date+' KST';
q('#date-note').textContent='刊期 '+D.date+' · 韩国时间 · 非实时榜';
q('#stats').innerHTML=[[published().length+'/'+currentCharts.length,provisional().length?'正式音源分榜':'非参考音源分榜'],[fmt(published().reduce((n,x)=>n+x.rows.length,0)),provisional().length?'正式榜位记录':'非参考榜位记录'],...(provisional().length?[[fmt(provisional().reduce((n,x)=>n+x.rows.length,0)),'暂定实际榜位（参考快照）']]:[]),[fmt(references().reduce((n,x)=>n+x.rows.length,0)),'参考榜位记录'],[D.news.length,'可追溯新闻']].map(([n,t])=>'<div class="signal-row"><b>'+n+'</b><span>'+t+'</span></div>').join('');
}
if(q('#charts')){
const selectedPlatform=new URLSearchParams(location.search).get('platform');let current=Math.max(0,currentCharts.findIndex(t=>t.name===selectedPlatform));
function renderPlatforms(){
 q('#platforms').innerHTML=currentCharts.map((t,i)=>'<button type="button" data-chart="'+i+'" aria-pressed="'+(i===current)+'"><span>'+esc(t.name)+'</span><small>'+ (t.rows.length?(stagedChart(t)?'暂定实际 · ':t.weeklyReference?'周榜 · ':t.referenceOnly?'参考 · ':'')+fmt(t.rows.length)+' 名':'缺榜')+'</small></button>').join('');
}
function chart(){
 const t=currentCharts[current], query=norm(q('#chart-search').value),sort=q('#chart-sort').value;
 const r=t.rows.filter(x=>!query||norm(x.title+' '+x.artist).includes(query)||identity(x.artist)?.find&&norm(identity(x.artist).find).includes(query));
 const classified=r.map(x=>({x,m:movement(x,t)}));const matches=(m,sort)=>m&&(sort==='new'?['new','reentry'].includes(m.type):sort==='up'?m.type==='up'||m.d>0:sort==='down'?m.type==='down'||m.d<0:true);
 const filtered=sort==='all'?r:classified.filter(z=>matches(z.m,sort)).sort((a,b)=>sort==='up'?(b.m.d??0)-(a.m.d??0)||a.x.rank-b.x.rank:sort==='down'?(a.m.d??0)-(b.m.d??0)||a.x.rank-b.x.rank:a.x.rank-b.x.rank).map(z=>z.x);
 const canCompare=t.rows.some(x=>movement(x,t)!==null);
 q('#chart-name').textContent=t.name;
 q('#chart-info').textContent=(stagedChart(t)?'暂定实际 · 参考快照':label[t.kind]??'未核实')+' · '+(t.period??D.date)+(stagedChart(t)?' · 暂定快照不作正式升降':t.movement?(t.name==='VIBE'?'':' · 升降依来源公布'):(t.observedComparison?' · 观察位次变化（非官方）':' · 未核实同口径升降'));
 const a=q('#chart-source');a.hidden=!url(t.source);if(!a.hidden)a.href=url(t.source);
 q('#chart-count').textContent=t.rows.length?(filtered.length+' / '+t.rows.length+' 名'):'没有可核的本期榜单，不用别日数据填充。';
 q('#chart-table').innerHTML=filtered.length?'<div class="scroller"><table><thead><tr><th>名次</th><th>曲目 / 艺人</th><th class="num">变化</th>'+(t.name==="Hanteo Digital"?'<th class="num">数字指数</th>':t.weeklyReference?'<th class="num">上周</th><th class="num">在榜周数</th><th class="num">周观看量</th>':'')+'</tr></thead><tbody>'+filtered.map(x=>'<tr><td class="rank">'+esc(x.rank)+'</td><td><div class="track">'+chartSongLink(t,x)+'</div>'+artistLink(x.artist,x.cid,x,t)+'</td><td class="num">'+move(x,t)+'</td>'+(t.name==="Hanteo Digital"?'<td class="num">'+(Number.isFinite(x.digitalIndex)?x.digitalIndex.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—')+'</td>':t.weeklyReference?'<td class="num">'+esc(x.lastWeek??'—')+'</td><td class="num">'+esc(x.weeks)+'</td><td class="num">'+fmt(x.views)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>':t.rows.length?'<p>'+esc(sort==='new'&&!query?(canCompare?'本期无已核实新进或回榜。':'此榜未提供可核实的同口径新进记录。'):'没有符合条件的曲目。')+'</p>':'';
 if(window.TracklineChartViz) q('#chart-visual').innerHTML=TracklineChartViz.render(t,filtered,D.date);
}
q('#platforms').addEventListener('click',e=>{const b=e.target.closest('[data-chart]');if(!b)return;current=+b.dataset.chart;q('#chart-sort').value='all';q('#platforms').querySelectorAll('button').forEach((v,i)=>v.setAttribute('aria-pressed',String(i===current)));chart()});
q('#chart-search').addEventListener('input',chart);q('#chart-sort').addEventListener('change',chart);
const matrixRows=(window.TracklineChartIdentity?.aggregate(availableCharts())??[]).sort((a,b)=>Object.keys(b.cells).length-Object.keys(a.cells).length||Math.min(...Object.values(a.cells).map(x=>x.rank))-Math.min(...Object.values(b.cells).map(x=>x.rank)));
q('#matrix').innerHTML='<div class="scroller"><table><thead><tr><th>艺人</th>'+availableCharts().map(x=>'<th>'+esc(x.name)+'<br><small class="muted" title="'+esc(x.period??D.date)+'">'+chartState(x)+'</small></th>').join('')+'</tr></thead><tbody>'+matrixRows.map(r=>'<tr><th>'+(r.profileId?'<a class="credit" href="artists/'+esc(r.profileId)+'.html">'+esc(r.name)+'</a>':artistLink(r.raw,r.cid))+(r.aliases.size>1?'<br><small class="muted" title="平台原始署名">'+[...r.aliases].map(esc).join(' / ')+'</small>':'')+'</th>'+availableCharts().map(t=>{const x=r.cells[t.name];return x?'<td'+(t.referenceOnly||stagedChart(t)?' class="reference-rank"':'')+'><strong>#'+x.rank+'</strong>'+(stagedChart(t)?' <small class="muted">暂定实际</small>':t.referenceOnly?' <small class="muted">参考</small>':'')+'<br><span class="credit">'+chartSongLink(t,x)+'</span></td>':'<td>—</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>';
const contexts=[['Circle 数字周榜',D.period?.circle_digital],['Circle 全球 K-pop 周榜',D.period?.circle_global_kpop],...D.misc.map(x=>[x.name,x])];
q('#weeks').innerHTML=contexts.filter(([,x])=>x?.rows?.length).map(([name,x])=>'<details class="panel details week-card"><summary>'+esc(name)+' · '+x.rows.length+' 名</summary><p class="muted">'+esc(x.from?x.from+' 至 '+x.to:x.period??'见来源榜期')+' · '+link(x.source,'来源')+'</p><ol>'+x.rows.map(r=>'<li value="'+esc(r.rank)+'">'+esc([r.title??r.album,r.artist??r.name,r.index??r.copies??r.sales].filter(v=>v!=null).join(' · '))+'</li>').join('')+'</ol></details>').join('');
renderPlatforms();chart();
}
if(q('#news')){
const category=x=>typeof x.tag==='string'?x.tag:'动态';
const A=window.TracklineNewsAnalysis?.date===D.date?window.TracklineNewsAnalysis:null;
const tones={positive:'正面进展',neutral:'普通／中性',setback:'波折／不利变动',unreviewed:'待分析'};
const idset=new Set(D.news.map(x=>x.id)),cls=new Map();
for(const k of ['positive','neutral','setback'])for(const id of A?.[k]??[])if(idset.has(id))cls.set(id,cls.has(id)?'unreviewed':k);
const tone=x=>cls.get(x.id)??'unreviewed',tally=Object.fromEntries(Object.keys(tones).map(k=>[k,D.news.filter(x=>tone(x)===k).length]));
const list=entries=>(entries??[]).map(e=>'<li>'+esc(e.text)+'<small>'+e.ids.filter(id=>idset.has(id)).map(id=>{const n=D.news.find(x=>x.id===id);return link(typeof n.source==='string'?n.source:n.source?.url,n.title)}).join(' · ')+'</small></li>').join('');
const analyzed=D.news.length-tally.unreviewed;if(q('#news-analysis'))q('#news-analysis').innerHTML='<h3>本期新闻分析 · '+esc(D.date)+'</h3><p>已分析 '+analyzed+' / '+D.news.length+' 条 · '+(D.news.length?(100*analyzed/D.news.length).toFixed(1)+'%':'待核')+' 分类覆盖</p><p class="muted">'+esc(A?.method??'本期尚未完成新闻分类，待复核。')+'</p><div class="news-tone-summary">'+Object.entries(tones).map(([k,label])=>'<div class="tone-'+k+'"><b>'+tally[k]+'</b><small>'+esc(label)+'</small></div>').join('')+'</div>'+(A?'<p>事件类型：'+Object.entries(A.types).map(([t,ids])=>esc(t)+' '+ids.filter(id=>idset.has(id)).length+'条').join(' · ')+'</p><h4>重点与趋势</h4><ul>'+list(A.insights)+'</ul><h4>风险及待核事项</h4><ul>'+list(A.watch)+'</ul>':'');
for(const cat of [...new Set(D.news.map(category))])q('#news-filter').add(new Option(cat,cat));
function news(){const cat=q('#news-filter').value;const target=q('#news-tone')?.value;q('#news-list').innerHTML=D.news.filter(x=>(!cat||category(x)===cat)&&(!target||tone(x)===target)).map(x=>'<article class="panel news-card"><small><span class="news-tone tone-'+tone(x)+'">'+esc(tones[tone(x)])+'</span>'+esc(category(x))+' · '+esc(x.time??'')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary)+'</p>'+link(typeof x.source==='string'?x.source:x.source?.url,x.source_text??'查看来源')+'</article>').join('')}
q('#news-filter').addEventListener('change',news);q('#news-tone')?.addEventListener('change',news);news();
}
if(q('#calendar')){
const storage='seoul-tracks.calendar.v1',prefKey='seoul-tracks.preferences.v1';
const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
let own=readLocal(storage,[]);if(!Array.isArray(own))own=[];
let prefs=readLocal(prefKey,{});if(!prefs||typeof prefs!=='object')prefs={};
for(const k of ['follow','hide','saved'])if(!Array.isArray(prefs[k]))prefs[k]=[];
const localPut=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const has=(mode,v)=>prefs[mode].includes(norm(v));
function flip(mode,value){const k=norm(value);if(!k)return;if(has(mode,k))prefs[mode]=prefs[mode].filter(x=>x!==k);else{prefs[mode].push(k);if(mode==='follow')prefs.hide=prefs.hide.filter(x=>x!==k);if(mode==='hide')prefs.follow=prefs.follow.filter(x=>x!==k)}return localPut(prefKey,prefs)}
const dateFmt=(y,m,d)=>y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'),real=x=>/^\d{4}-\d{2}-\d{2}$/.test(x??'')&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().startsWith(x);
let selected=dateLocal(),[year,month]=selected.split('-').map(Number);month--;
const data=window.RoomCalendar??{birthdays:[],debuts:[]};
const eventID=x=>x.id??[x.date,x.kind,x.artist,x.title].join('|');
function dayEvents(d){
 const y=Number(d.slice(0,4)),ann=x=>x.date.slice(5)===d.slice(5)&&d>=x.date;
 return [...D.calendar.filter(x=>x.date===d),...own.filter(x=>x.date===d),
 ...data.birthdays.filter(ann).map(x=>({...x,date:d,kind:'birthday',recurringId:x.id,id:'birth:'+x.id+':'+d,title:x.deceased?x.stage+' 诞辰纪念 · 已故'+(Number.isInteger(x.ageAtDeath)?' · 享年 '+x.ageAtDeath+' 岁':''):x.stage+' 的生日 · '+(y-Number(x.date.slice(0,4)))+' 周岁'+(x.historical?'（历史成员）':'')})),
 ...data.debuts.filter(x=>ann(x)&&y>+x.date.slice(0,4)).map(x=>({...x,date:d,kind:'debut',recurringId:x.id,id:'debut:'+x.id+':'+d,title:x.artist+' 出道 '+(y-+x.date.slice(0,4))+' 周年'}))];
}
function match(x){const view=q('#event-view').value,filter=q('#event-filter').value;if(filter&&x.kind!==filter)return false;
 const pref=window.TracklinePreferences;const child=x.kind==='birthday'&&String(x.id).startsWith('birth:')?'member-'+String(x.id).split(':')[1]:x.memberId?'member-'+x.memberId:null;const named=window.TracklineSchedule?.get(x)?window.TracklineSchedule.names(x):[x.artist,x.stage,...(x.aliases??[])].filter(Boolean);const states=pref?(child?[pref.effective(prefs,child)]:named.map(n=>pref.effective(prefs,n))):[];const known=states.filter(s=>s.source);const childState=child&&known[0];if(view==='hidden'&&known.length)return known.some(s=>s.kind==='hide');if(childState?.kind==='hide')return false;if(!child&&known.length&&known.every(s=>s.kind==='hide'))return false;if(view==='following'&&known.length)return known.some(s=>s.kind==='follow');
 if(view==='hidden')return x.kind!=='personal'&&has('hide',x.artist);
 if(x.kind!=='personal'&&has('hide',x.artist))return false;
 if(view==='following')return x.kind!=='personal'&&(window.TracklineSchedule?.get(x)?window.TracklineSchedule.names(x).some(n=>has('follow',n)&&!has('hide',n)):has('follow',x.artist)||[x.stage,...(x.aliases??[])].filter(Boolean).some(n=>has('follow',n)&&!has('hide',n)));
 if(view==='saved')return x.kind==='personal'||has('saved',eventID(x));
 return true;
}
const btn=(mode,x,t)=>'<button type="button" data-pref="'+mode+'" data-value="'+esc(x)+'" aria-pressed="'+has(mode,x)+'">'+esc(t)+'</button>';
const monthDays=()=>new Date(Date.UTC(year,month+1,0)).getUTCDate();
function calendar(){
 const today=dateLocal(),view=q('#event-view').value,status=window.TracklineEventStatus;
 q('#month').textContent=year+' 年 '+(month+1)+' 月';
 const off=new Date(Date.UTC(year,month,1)).getUTCDay();
 const dates=Array.from({length:monthDays()},(_,i)=>dateFmt(year,month,i+1));
 q('#days').innerHTML='<span></span>'.repeat(off)+dates.map((d,i)=>{
  const shown=dayEvents(d).filter(match).sort(status.order),n=shown.length+(d===D.date?1:0),s=status.info(d,today),press=d===selected&&!view,primary=status.kind(shown[0]?.kind);
  return '<button type="button" data-day="'+d+'" class="day-'+s.level+(d===today?' today':'')+(n?' has-events':'')+'" aria-label="'+d+' · '+s.label+' · '+n+' 条"'+(d===today?' aria-current="date"':'')+' aria-pressed="'+press+'"><span class="cal-day-number">'+(i+1)+'</span><span class="cal-day-count'+(n?' dot'+(primary?' kind-'+primary:''):' cal-day-empty')+'" aria-hidden="true">'+(n?n:'')+'</span></button>';
 }).join('');
 const range=view?dates:[selected],items=range.flatMap(dayEvents).filter(match).sort((a,b)=>a.date.localeCompare(b.date)||status.order(a,b));
 q('#selected-date').textContent=view?q('#month').textContent+' · '+q('#event-view').selectedOptions[0].textContent:selected+' · '+status.info(selected,today).label;
 const row=x=>{const url=window.TracklineContentRoute?.calendar(x,D.date)??window.TracklineSchedule?.url(x);return '<article class="event-card event-'+status.info(x.date,today).level+'"><small><time datetime="'+esc(x.date)+'">'+esc(x.date)+'</time> · '+status.badgeDate(x.date,today,esc)+' · '+status.badge(x.kind,esc)+(x.time?' · '+esc(x.time):'')+'</small><p><b>'+(window.TracklineContentRoute?.internal(url)?'<a href="'+esc(url)+'">'+esc(x.title)+'</a>':esc(x.title))+'</b></p><p class="muted">'+esc([window.TracklineSchedule?.displayArtist(x)??x.artist,x.place].filter(Boolean).join(' · '))+'</p><div class="line">'+link(x.source,'公开出处')+(x.kind==='personal'?'<button type="button" class="delete" data-delete-event="'+esc(x.id)+'">删除</button>':btn('saved',eventID(x),has('saved',eventID(x))?'取消收藏':'收藏日程')+(x.artist?' '+btn('follow',x.artist,has('follow',x.artist)?'已关注':'关注')+' '+btn('hide',x.artist,has('hide',x.artist)?'取消不感兴趣':'不感兴趣'):''))+'</div></article>'};
 q('#events').innerHTML=(range.includes(D.date)&&(!view||view==='month')?'<article><a href="charts.html">本期榜单</a> · <a href="news.html">本期新闻</a></article>':'')+
 (items.length?(view?status.groups(items,today).filter(([, ,rows])=>rows.length).map(([level,title,rows])=>'<section class="event-group event-'+level+'"><h4>'+title+'</h4>'+rows.map(row).join('')+'</section>').join(''):items.map(row).join('')):'<p class="muted">没有该类日程。</p>');
}
function step(n){const d=new Date(Date.UTC(year,month+n,1));year=d.getUTCFullYear();month=d.getUTCMonth();selected=dateFmt(year,month,1);calendar()}
q('#today-local').addEventListener('click',()=>{selected=dateLocal();[year,month]=selected.split('-').map(Number);month--;q('#event-view').value='';calendar()});
q('#prev-month').addEventListener('click',()=>step(-1));q('#next-month').addEventListener('click',()=>step(1));
q('#days').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;selected=b.dataset.day;q('#event-view').value='';calendar();q('#days [aria-pressed="true"]')?.focus()});
q('#event-filter').addEventListener('change',calendar);q('#event-view').addEventListener('change',calendar);
q('#event-form').addEventListener('submit',e=>{e.preventDefault();const title=q('#event-title').value.trim(),t=q('#event-time').value;if(!title||!real(selected)||own.length>=300)return;const id=globalThis.crypto?.randomUUID?.()??String(Date.now());const next=[...own,{id,date:selected,title,time:t?t+' KST':'',kind:'personal'}];if(localPut(storage,next)){own=next;e.target.reset();q('#event-view').value='';calendar();q('#event-feedback').textContent='已保存到此浏览器。'}else q('#event-feedback').textContent='此浏览器不允许本地保存。'});
q('#events').addEventListener('click',e=>{const b=e.target.closest('[data-delete-event]');if(b){const next=own.filter(x=>x.id!==b.dataset.deleteEvent);if(localPut(storage,next)){own=next;calendar()}}const v=e.target.closest('[data-pref]');if(v){flip(v.dataset.pref,v.dataset.value);calendar()}});
window.addEventListener('storage',e=>{if(e.key===prefKey)location.reload()});
calendar();
let lastLocal=dateLocal();function midnightRefresh(){const now=dateLocal();if(now===lastLocal)return;const wasToday=selected===lastLocal;lastLocal=now;if(wasToday){selected=now;[year,month]=selected.split('-').map(Number);month--;}calendar()}
window.addEventListener('focus',midnightRefresh);if(typeof setInterval==='function')setInterval(midnightRefresh,60000);
}
