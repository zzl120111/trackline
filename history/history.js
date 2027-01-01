'use strict';
const q=s=>document.querySelector(s),qv=new URLSearchParams(location.search).get('date');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const href=x=>{try{const v=new URL(x);return v.protocol==='https:'?v.href:''}catch{return ''}};
function link(x,t){const u=href(x);return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':''}
const editions=[...window.Issues].sort((a,b)=>b.date.localeCompare(a.date));
for(const i of editions)q('#issue').add(new Option(i.date+(i.local?' · 站内可查':' · 原刊'),i.date));
if(editions.some(x=>x.date===qv))q('#issue').value=qv;
else if(editions.length>1)q('#issue').value=editions[1].date;
let token=0;
function archiveSong(t,r,date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(r.rank)||r.rank<1||typeof t.name!=='string')return esc(r.title);
 const qp=new URLSearchParams({date,platform:t.name,rank:String(r.rank)});
 if(r.sid&&/^[a-z0-9-]{1,128}$/.test(r.sid))qp.set('id',r.sid);
 // Weekly period is not the daily issue date. Route to exact selected historical chart.
 if(t.name==='YouTube Music KR'&&t.weeklyReference&&/^\d{4}-\d{2}-\d{2}$/.test(t.periodEnd??'')&&r.rank<=100)
  return '<a href="../ytm-kr.html?'+esc(new URLSearchParams({week:t.periodEnd,rank:String(r.rank)}))+'">'+esc(r.title)+'</a>';
 return '<a href="../song.html?'+esc(qp.toString())+'">'+esc(r.title)+'</a>';
}
function grid(edition){q('#archive-chart').innerHTML='<h2>分榜</h2><p>展开某榜查看所有已保存名次。带日期不代表所有平台使用同一统计周期。</p>'+edition.charts.filter(t=>!(edition.date>='2027-01-01'&&t.name==='VIBE')).map(t=>'<details class="details panel"><summary>'+esc(t.name)+' · '+(t.provisionalActual===true?'暂定实际 · 参考快照 · ':t.referenceOnly?'参考 · ':'')+t.rows.length+' 名</summary><p class="muted">'+esc(t.period??'历史采集快照，统计期以来源为准')+' '+link(t.source,'来源')+'</p>'+(t.rows.length?'<div class="scroller"><table><thead><tr><th>名次</th><th>曲目 / 艺人</th></tr></thead><tbody>'+t.rows.map(r=>'<tr><td class="rank">'+esc(r.rank)+'</td><td>'+archiveSong(t,r,edition.date)+' <small>'+esc(r.artist)+'</small></td></tr>').join('')+'</tbody></table></div>':'<p>缺可核数据。</p>')+ (window.TracklineChartViz?TracklineChartViz.render(t,t.rows,edition.date):'')+'</details>').join('');
q('#archive-news').innerHTML='<h2>新闻</h2>'+edition.news.map(n=>'<article class="panel news-card"><small>'+esc(n.tag??'动态')+' '+esc(n.time??'')+'</small><h3>'+esc(n.title)+'</h3><p>'+esc(n.summary??'')+'</p>'+link(typeof n.source==='string'?n.source:n.source?.url,'来源')+'</article>').join('')}
async function update(){const seq=++token,id=q('#issue').value,i=window.Issues.find(x=>x.date===id);if(!i)return;
 history.replaceState(null,'','?date='+encodeURIComponent(id));q('#original').href='https://zzl120111.github.io/kpop-daily-board/daily/'+id+'.html';q('#archive-chart').innerHTML='';q('#archive-news').innerHTML='';
 if(!i.local){q('#archive-status').innerHTML='<p>这期尚未转成新版资料，'+link(q('#original').href,'打开原刊')+'。不拿别天数据代替。</p>';return}
 q('#archive-status').textContent='读取 '+id+'…';try{const r=await fetch(id+'.json',{cache:'no-cache'});if(!r.ok)throw Error('not found');const d=await r.json();if(seq!==token)return;if(d.date!==id||!Array.isArray(d.charts)||!Array.isArray(d.news))throw Error('刊期不符');q('#archive-status').textContent=id+' · 独立留存版';grid(d)}catch{if(seq===token)q('#archive-status').textContent='加载失败，请查原刊。'}}
q('#issue').addEventListener('change',update);update();
