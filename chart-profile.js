'use strict';
(()=>{
const base='https://zzl120111.github.io/trackline/',url=new URL(location.href),q=url.searchParams,relative=url.pathname.replace(/^\/trackline\//,'');
if(url.origin!=='https://zzl120111.github.io'||!url.pathname.startsWith('/trackline/'))return;
const isArtist=/^artists\/(?:artist|member)-[a-z0-9-]+\.html$/.test(relative);
const isSong=relative==='song.html',isTrack=relative==='release.html'&&q.has('track')&&q.get('credit')!=='1';
if(!isArtist&&!isSong&&!isTrack)return;
const root=isArtist?document.querySelector('main'):document.querySelector(isSong?'#entity':'#release-detail');if(!root||root.querySelector('[data-chart-profile]'))return;
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const num=n=>new Intl.NumberFormat('zh-CN').format(n);
const modes={formal:'正式',reference:'参考',provisional:'暂定实际',weekly:'周榜'};
const idSafe=x=>/^[a-z0-9-]{1,128}$/.test(x??'');
const fetchJSON=async u=>{const ctl=typeof AbortController==='function'?new AbortController():null;let timer;
 try{if(ctl)timer=setTimeout(()=>ctl.abort(),14000);const r=await fetch(base+u,{cache:'no-cache',...(ctl?{signal:ctl.signal}:{})});return r.ok?await r.json():null}
 catch{return null}finally{if(timer)clearTimeout(timer)}};

async function hash(s){const b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const weeklyArchiveRoute=r=>r?.mode==='weekly'&&r.platform==='YouTube Music KR'&&r.archiveOnly&&!r.previousEvidence&&/^\d{4}-\d{2}-\d{2}$/.test(r.weekEnd??'')&&Number.isInteger(r.rank)&&r.rank>=1&&r.rank<=100;
const chartRoute=(r)=>{if(weeklyArchiveRoute(r))return base+'ytm-kr.html?'+new URLSearchParams({week:r.weekEnd,rank:String(r.rank)});const params=new URLSearchParams({date:r.date,platform:r.platform,rank:String(r.rank)});if(r.route&&/^release\.html\?artist=[a-z0-9-]+&id=e[a-f0-9]{20}&track=t[a-f0-9]{20}$/.test(r.route))return base+r.route+'&'+params;if(idSafe(r.sid))params.set('id',r.sid);return base+'song.html?'+params};
const getAccess=async k=>{const access=await fetchJSON('chart-profile/access/'+await hash(k)+'.json');return access&&/^[a-f0-9]{40}$/.test(access.group)?fetchJSON('chart-profile/groups/'+access.group+'.json'):null};
const currentContext=q.get('platform')&&/^\d{4}-\d{2}-\d{2}$/.test(q.get('date')??'')&&/^\d+$/.test(q.get('rank')??'')?{date:q.get('date'),platform:q.get('platform'),rank:+q.get('rank')}:null;
async function load(){
 if(isArtist)return fetchJSON('chart-profile/artists/'+relative.split('/').pop().replace(/\.html$/,'')+'.json');
 if(isTrack&&/^[a-z0-9-]+$/.test(q.get('artist')??'')&&/^e[a-f0-9]{20}$/.test(q.get('id')??'')&&/^t[a-f0-9]{20}$/.test(q.get('track')??''))return getAccess('r:'+q.get('artist')+'|'+q.get('id')+'|'+q.get('track'));
 if(isSong&&idSafe(q.get('id'))){const group=await getAccess('s:'+q.get('id'));if(group)return group}
 if(isSong&&currentContext)return getAccess('c:'+currentContext.date+'|'+currentContext.platform+'|'+currentContext.rank);
 return null;
}
function metric(r){const s=[];if(Number.isFinite(r.digitalIndex))s.push('数字指数 '+r.digitalIndex.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}));if(Number.isFinite(r.views))s.push('周观看量 '+num(r.views));if(Number.isInteger(r.lastWeek))s.push('上周 #'+r.lastWeek);if(Number.isInteger(r.weeks))s.push('在榜 '+r.weeks+' 周');if(Number.isInteger(r.delta))s.push(r.delta===0?'持平':r.delta>0?'↑ '+r.delta:'↓ '+Math.abs(r.delta));return s.join(' · ')}
function plot(data,platform){
 const weekly=Array.isArray(data.weeklyDates?.[platform]),dates=weekly?data.weeklyDates[platform]:data.dates;
 const list=data.rows.filter(r=>r.platform===platform&&(weekly?r.mode==='weekly':r.mode!=='weekly'));
 const points=dates.map(d=>list.filter(r=>(weekly?r.weekEnd:r.date)===d).sort((a,b)=>a.rank-b.rank)[0]??null);
 // The official chart explicitly supplies prior-week position for each recording.
 // This is safe for a song, not a whole-artist best rank on incomplete weeks.
 if(weekly&&!isArtist){for(let i=1;i<points.length;i++){const r=points[i];if(!r||!Number.isInteger(r.lastWeek)||r.lastWeek<1)continue;if(!points[i-1]&&!r.weeklyReferenceSource&&!data.weeklyCompletePeriods?.[platform]?.includes(dates[i-1]))points[i-1]={...r,weekEnd:dates[i-1],rank:r.lastWeek,previousEvidence:true,archiveOnly:true,views:undefined,lastWeek:undefined};}}
 const official=r=>r.mode==='formal'||r.mode==='weekly'&&!r.weeklyReferenceSource;
 const when=r=>weekly?r.weekEnd:r.date;
 if(!points.some(Boolean))return '<p class="muted">此平台暂无可核的对应榜期位次。</p>';
 const W=500,H=104,left=31,right=12,top=9,bottom=23,max=Math.max(10,...points.filter(Boolean).map(x=>x.rank));const limit=max<=10?10:max<=20?20:max<=50?50:max<=100?100:max<=200?200:Math.ceil(max/100)*100;
 const x=i=>left+i*(W-left-right)/6,y=r=>top+(Math.min(r,limit)-1)/(limit-1)*(H-top-bottom);let out='';
 for(const n of [1,Math.round((limit+1)/2),limit])out+='<line x1="'+left+'" x2="'+(W-right)+'" y1="'+y(n)+'" y2="'+y(n)+'" stroke="currentColor" opacity=".12"/><text x="'+(left-5)+'" y="'+(y(n)+3)+'" text-anchor="end" font-size="10">#'+n+'</text>';
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(!a||!b||a.mode!==b.mode||official(a)!==official(b)||!official(a)&&a.sourceKey!==b.sourceKey)continue;out+='<line x1="'+x(i-1)+'" y1="'+y(a.rank)+'" x2="'+x(i)+'" y2="'+y(b.rank)+'" stroke="#7257ca" stroke-width="2.4" '+(official(a)?'':'stroke-dasharray="4 3"')+'/>'}
 for(let i=0;i<points.length;i++){const r=points[i];out+='<text x="'+x(i)+'" y="'+(H-5)+'" text-anchor="middle" font-size="10">'+esc(dates[i].slice(5))+'</text>';if(!r)continue;const px=x(i),py=y(r.rank);out+=(r.archiveOnly&&!weeklyArchiveRoute(r)?'<g>':'<a href="'+esc(chartRoute(r))+'" aria-label="'+esc(when(r)+' '+platform+' #'+r.rank+' '+modes[r.mode])+'">')+'<circle cx="'+px+'" cy="'+py+'" r="4.5" fill="'+(official(r)?'#7257ca':'white')+'" stroke="#7257ca" stroke-width="2"><title>'+esc(when(r)+' · #'+r.rank+' · '+(r.weeklyReferenceSource?'历史参考':modes[r.mode])+(r.previousEvidence?' · 来源上周名次':'')+' · '+r.title)+'</title></circle><text x="'+px+'" y="'+Math.max(9,py-7)+'" text-anchor="middle" font-size="10" font-weight="650">#'+r.rank+'</text>'+(r.archiveOnly&&!weeklyArchiveRoute(r)?'</g>':'</a>')}
 return '<svg viewBox="0 0 '+W+' '+H+'" class="tl-rank-plot" role="img" aria-label="'+esc(platform+(weekly?' 最近七周':' 最近七天')+'名次折线图，名次越小越靠上')+'" fill="currentColor">'+out+'</svg><p class="tl-rank-note">实点为正式榜；空心点/虚线为参考或暂定，缺失榜期断开。点击已有刊期节点查看原榜位。'+(weekly?' 周榜横轴为榜期结束日。':'')+'</p>'
}
function make(data){
 if(!data||!Array.isArray(data.rows)||!data.rows.length||!Array.isArray(data.dates)||data.dates.length!==7)return null;
 const all=data.rows.filter(r=>Number.isInteger(r.rank)&&r.rank>0),latest=all.filter(r=>r.date===data.date&&!r.archiveOnly),lastBy=new Map();
 for(const r of (latest.length?latest:all.filter(r=>!r.archiveOnly&&r.date===all.filter(x=>!x.archiveOnly).map(x=>x.date).sort().at(-1)))){let p=lastBy.get(r.platform);if(!p||r.rank<p.rank)lastBy.set(r.platform,r)}
 const items=[...lastBy.values()].sort((a,b)=>a.mode==='weekly'&&b.mode!=='weekly'?1:b.mode==='weekly'&&a.mode!=='weekly'?-1:a.rank-b.rank);
 const plats=[...new Set(all.map(r=>r.platform))];
 plats.sort((a,b)=>all.filter(r=>r.platform===b&&r.mode==='formal').length-all.filter(r=>r.platform===a&&r.mode==='formal').length);
 if(currentContext&&plats.includes(currentContext.platform)){plats.splice(plats.indexOf(currentContext.platform),1);plats.unshift(currentContext.platform)}
 const panel=document.createElement('section');panel.className='panel artist-card tl-rank-mini';panel.dataset.chartProfile='1';
 const chosen=currentContext?all.find(r=>r.date===currentContext.date&&r.platform===currentContext.platform&&r.rank===currentContext.rank):null;
 const head='<div class="tl-rank-h"><h2>'+(isArtist?'音源榜位':'歌曲榜位')+'</h2><span>'+esc(data.date)+' · 日榜7天 / 周榜7周</span></div>';
 const chips='<div class="tl-rank-chips">'+items.map(r=>'<a href="'+esc(chartRoute(r))+'" title="'+esc(r.title+' · '+r.period)+'"><span>'+esc(r.platform)+'</span><b>#'+r.rank+'</b><small>'+esc(modes[r.mode])+'</small></a>').join('')+'</div>';
 const select=plats.length?'<label class="tl-rank-select">平台 <select aria-label="选择日榜或周榜平台">'+plats.map(p=>'<option>'+esc(p)+'</option>').join('')+'</select></label><div class="tl-rank-chart">'+plot(data,plats[0])+'</div>':'<p class="muted">暂无可比榜期。</p>';
 const recorded=all.filter(r=>!r.archiveOnly||weeklyArchiveRoute(r));
 const table='<details class="tl-rank-details"><summary>全部榜位记录（'+recorded.length+'）</summary></details>';
 const active=chosen?'<p class="tl-rank-current">'+esc(chosen.platform+' #'+chosen.rank+' · '+modes[chosen.mode]+' · '+(chosen.mode==='weekly'?chosen.period:chosen.date)+(metric(chosen)?' · '+metric(chosen):''))+' · <a href="'+base+'charts.html?'+new URLSearchParams({platform:chosen.platform})+'">返回原分榜</a></p>':'';
 panel.innerHTML=head+(isArtist?'<p class="tl-rank-note">各平台为艺人在所示刊期的最高名次；合作署名仅收录已核实身份。不同作品不可当作一首曲目。</p>':'<p class="tl-rank-note">仅列此歌曲已确认或唯一精确曲名与艺人匹配的榜位；不推定同一录音版次。</p>')+active+chips+select+table;
 const details=panel.querySelector('.tl-rank-details');
 let tableBuilt=false;
 const materialize=()=>{
  if(tableBuilt||!details?.open)return;
  const ordered=recorded.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.platform.localeCompare(b.platform)||a.rank-b.rank);
  details.insertAdjacentHTML('beforeend','<div class="scroller"><table><thead><tr><th>榜期 / 平台</th><th>名次</th><th>曲目 / 指标</th></tr></thead><tbody>'+ordered.map(r=>'<tr><td>'+esc(r.date)+'<br>'+esc(r.platform)+' · '+esc(r.weeklyReferenceSource?'周榜参考':modes[r.mode])+(r.mode==='weekly'?'<br>'+esc(r.period):'')+'</td><td>#'+r.rank+'</td><td><a href="'+esc(chartRoute(r))+'">'+esc(r.title)+'</a>'+(metric(r)?'<br><small>'+esc(metric(r))+'</small>':'')+'</td></tr>').join('')+'</tbody></table></div>');
  tableBuilt=true;
 };
 details?.addEventListener('toggle',materialize);
 materialize();
 panel.querySelector('select')?.addEventListener('change',e=>{panel.querySelector('.tl-rank-chart').innerHTML=plot(data,e.target.value)});
 return panel;
}
function style(){if(document.getElementById('tl-rank-mini-css'))return;const css=document.createElement('style');css.id='tl-rank-mini-css';css.textContent='.tl-rank-mini{padding:12px 14px!important;margin:10px 0!important;min-width:0}.tl-rank-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.tl-rank-h h2{font-size:1.05rem;margin:0!important}.tl-rank-h span,.tl-rank-note,.tl-rank-current{font-size:.76rem;color:var(--muted,#64708a);margin:5px 0}.tl-rank-chips{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0}.tl-rank-chips a{display:inline-flex;gap:4px;align-items:center;border:1px solid rgba(114,87,202,.22);border-radius:8px;padding:4px 7px;font-size:.76rem;text-decoration:none;color:inherit}.tl-rank-chips b{color:#7257ca}.tl-rank-chips small{font-size:.65rem;opacity:.75}.tl-rank-select{display:flex;align-items:center;gap:6px;font-size:.78rem;margin:4px 0}.tl-rank-select select{max-width:100%;font-size:.8rem;padding:3px 8px}.tl-rank-plot{display:block;width:100%;max-height:125px;overflow:visible}.tl-rank-details summary{font-size:.8rem;cursor:pointer;padding:5px 0}.tl-rank-details table{font-size:.78rem}.tl-rank-details td,.tl-rank-details th{padding:6px}.tl-rank-details .scroller{max-height:310px;overflow:auto}.tl-rank-details small{font-size:.7rem}@media(max-width:500px){.tl-rank-mini{padding:10px!important}.tl-rank-plot{max-height:108px}.tl-rank-chips a{font-size:.72rem}}';document.head.append(css)}
load().then(data=>{if(!data)return;const panel=make(data);if(!panel)return;style();function inject(){if(root.querySelector('[data-chart-profile]'))return true;if(isArtist){const before=root.querySelector('#artist-releases')??root.querySelector('.panel.artist-card');if(before)before.before(panel);else root.append(panel);return true}const h=root.querySelector('h1');if(!h)return false;const evidence=root.querySelector('#chart-entry-evidence');h.after(panel);if(evidence)evidence.hidden=true;if(isSong){const historical=[...root.querySelectorAll('h2')].find(x=>x.textContent.trim()==='榜单记录')?.parentElement;if(historical&&historical!==panel&&!historical.closest('details')){const box=document.createElement('details');box.className='panel details';const label=document.createElement('summary');label.textContent='历史完整榜单记录';historical.before(box);box.append(label,historical);}}return true}if(inject())return;const obs=new MutationObserver(()=>{if(inject())obs.disconnect()});obs.observe(root,{childList:true,subtree:true});setTimeout(()=>obs.disconnect(),10000)}).catch(()=>{});
})();
