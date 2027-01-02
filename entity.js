'use strict';
const host=document.getElementById('entity'),kind=document.body.dataset.kind,id=new URLSearchParams(location.search).get('id')??'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link=(x,n)=>{try{const u=new URL(x);return u.protocol==='https:'?'<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">'+esc(n)+'</a>':''}catch{return ''}};
const known=x=>/^(?:artist|member)-[A-Za-z0-9_-]+$/.test(x??'');
const artist=x=>{
 const match=window.TracklineArtistRoute?.resolve(x.artist);if(match&&known(match.id))return '<a href="artists/'+esc(match.id)+'.html">'+esc(x.artist)+'</a>';
 const rank=(x.ranks??[]).find(r=>/^\d{4}-\d{2}-\d{2}/.test(r.period??''));
 const fallback=x.kind==='song'?'credit.html?song='+encodeURIComponent(x.id||id):x.cid?'credit.html?id='+encodeURIComponent(x.cid):rank?'credit.html?date='+encodeURIComponent(rank.period.slice(0,10))+'&name='+encodeURIComponent(x.artist):null;
 if(fallback&&window.TracklineCreditParts)return window.TracklineCreditParts.render(x.artist,fallback,esc,{contributors:x.participants});
 if(known(x.artistId))return '<a href="artists/'+esc(x.artistId)+'.html">'+esc(x.artist)+'</a>';
 return fallback?'<a href="'+esc(fallback)+'">'+esc(x.artist)+'</a>':esc(x.artist);
};
const paths=(x,kind)=>Object.entries(x??{}).map(([k,t])=>'<li><a href="'+kind+'.html?id='+encodeURIComponent(k)+'">'+esc(t)+'</a></li>').join('');
const namedParams=new URLSearchParams(location.search),name=namedParams.get('name'),date=namedParams.get('date');
const songCanonical=window.TracklineSongCanonical,legacySong=namedParams.get('legacy')==='1';
let renderedId=id;
function resolveSong(id){return !legacySong&&kind==='song'?songCanonical?.resolve(id)??id:id;}
function resolveChartSong(row,chart){return !legacySong?songCanonical?.fromChart(row,chart.name)??row.sid:row.sid;}
function useCanonicalUrl(next){if(kind!=='song'||legacySong||next===id||!entityIdOK(next))return;try{const u=new URL(location.href);u.searchParams.set('id',next);history.replaceState(history.state,'',u.href);}catch{}}

const creditNorm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const sourceSong=namedParams.get('song'),contributor=namedParams.get('contributor');
const selectedCredit=raw=>{const selected=window.TracklineCreditParts?.chosen(raw,contributor)??(contributor?null:raw);if(!selected)throw Error('credit');return selected;};
const chartPlatform=namedParams.get('platform'),chartRankText=namedParams.get('rank');
const chartContextRequested=kind==='song'&&(chartPlatform!==null||chartRankText!==null||date!==null);
const entityIdOK=x=>typeof x==='string'&&x.length<=128&&/^(?:[a-f0-9]{12,40}|[a-z0-9]+(?:-[a-z0-9]+)+)$/.test(x);
const safeSource=u=>link(u,'原始来源');
const chartBack=p=>p?'charts.html?'+new URLSearchParams({platform:p}).toString():'charts.html';
const rankDateValid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'');
function artistIdFor(title,a){const hit=window.TracklineChartIdentity?.resolve({title,artist:a});return hit?hit.profileId??null:window.TracklineArtistRoute?.resolve(a)?.id??null}
function chartCredit(row,edition,chart){const target='credit.html?'+new URLSearchParams({date:edition,name:row.artist,...(chart?{platform:chart.name}:{})}).toString();const knownId=artistIdFor(row.title,row.artist);if(known(knownId))return '<a href="artists/'+esc(knownId)+'.html">'+esc(row.artist)+'</a>';return window.TracklineCreditParts?.parts(row.artist).filter(p=>p.name).length>1?window.TracklineCreditParts.render(row.artist,target,esc,{contributors:row.participants??[]}):'<a href="'+esc(target)+'">'+esc(row.artist)+'</a>'}
function chartRank(c){const {chart,row}=c;return {platform:chart.name,period:chart.period??chart.chartDate??c.edition,rank:row.rank,delta:chart.referenceOnly?null:row.delta??null,movement:chart.referenceOnly?undefined:row.movement,observedMovement:chart.referenceOnly?undefined:row.observedMovement,observedDelta:chart.referenceOnly?undefined:row.observedDelta,source:chart.source,trackUrl:row.url,referenceOnly:!!chart.referenceOnly}}
function chartEvidence(c){const {chart,row,edition}=c;const notes=[chart.weeklyReference?'官方歌曲周榜 · 独立参考':chart.provisionalActual?'暂定参考':chart.referenceOnly?'参考快照':'已核榜位',chart.period??chart.chartDate??edition,'#'+row.rank];if(Number.isFinite(row.digitalIndex))notes.push('数字指数 '+row.digitalIndex.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}));if(Number.isFinite(row.views))notes.push('周观看量 '+row.views.toLocaleString('zh-CN'));if(Number.isInteger(row.lastWeek))notes.push('上周 #'+row.lastWeek);if(Number.isInteger(row.weeks))notes.push('在榜 '+row.weeks+' 周');const d=chart.referenceOnly?null:row.delta;if(Number.isInteger(d))notes.push(d>0?'上升 '+d:d<0?'下降 '+Math.abs(d):'持平');return '<div class="panel board" id="chart-entry-evidence"><p class="eyebrow">当前跳转的原始榜位</p><h2>'+esc(chart.name)+' #'+esc(row.rank)+'</h2><p>'+esc(notes.join(' · '))+'</p><p>'+chartCredit(row,edition,chart)+'</p><p>'+safeSource(chart.source)+' · <a href="'+esc(chartBack(chart.name))+'">返回 '+esc(chart.name)+' 分榜</a></p></div>'}
function canonicalMatches(entity,row,chart,expected=row.sid){if(!entity||entity.kind!=='song'||(entity.id!=null&&entity.id!==expected))return false;const a=artistIdFor(row.title,row.artist),b=artistIdFor(entity.title,entity.artist);if(creditNorm(entity.title)===creditNorm(row.title)&&(creditNorm(entity.artist)===creditNorm(row.artist)||a&&a===b))return true;const pid=String(row.platform_track_id??'');if(!pid)return false;return (entity.ranks??[]).some(r=>r.platform===chart.name&&[r.trackUrl,r.url].some(u=>{try{const x=new URL(u);return x.searchParams.get('songId')===pid||x.searchParams.get('xgnm')===pid||x.searchParams.get('i')===pid||x.pathname.split('/').includes(pid)}catch{return false}}))}
function chartFallback(c){const {row,chart,edition}=c;document.title=row.title+' · 音序｜由 ChatGPT Dot 制作';let related='';if(row.siteTrackRoute&&/^https:\/\/zzl120111\.github\.io\/trackline\/release\.html\?artist=[a-z0-9-]+&id=[a-z0-9-]+&track=[a-z0-9-]+$/.test(row.siteTrackRoute))related='<p><a href="'+esc(row.siteTrackRoute)+'">查看已核发行曲目</a></p>';host.innerHTML='<p class="eyebrow">歌曲 · 原榜记录</p><h1>'+esc(row.title)+'</h1><p>'+chartCredit(row,edition,chart)+'</p>'+chartEvidence(c)+related+'<p class="muted">此处仅展示已核实的榜单信息；尚未确定独立录音档案，不将同名歌曲强行合并。</p><p><a href="'+esc(chartBack(chart.name))+'">返回分榜</a></p>'}
async function openChartEntry(){if(!rankDateValid(date)||!chartPlatform||chartPlatform.length>100||!/^\d{1,5}$/.test(chartRankText??''))throw Error('chart route');const response=await fetch('history/'+date+'.json',{cache:'no-cache'});if(!response.ok)throw Error('archive');const d=await response.json();if(d.date!==date)throw Error('wrong issue');const chart=(d.charts??[]).find(t=>t.name===chartPlatform);const row=chart?.rows?.find(r=>r.rank===Number(chartRankText));if(!chart||!row)throw Error('wrong rank');const c={chart,row,edition:d.date};const original=row.sid,canon=resolveChartSong(row,chart);if(entityIdOK(original)&&(id===original||id===canon)){for(const key of [...new Set([canon,original])]){if(!entityIdOK(key))continue;try{const e=await fetch('entities/song-'+key+'.json',{cache:'no-cache'});if(e.ok){const x=await e.json();if(canonicalMatches(x,row,chart,key)){renderedId=key;renderEntity(x,c);useCanonicalUrl(key);return}}}catch{}}}chartFallback(c)}
if(chartContextRequested)openChartEntry().catch(()=>{host.innerHTML='<p>无法核实这条榜位记录。<a href="charts.html">返回分榜</a></p>'});
else if(kind==='credit'&&!id&&!name&&sourceSong&&sourceSong.length<=128&&/^(?:[a-f0-9]{12,40}|[a-z0-9]+(?:-[a-z0-9]+)+)$/.test(sourceSong)){
 fetch('entities/song-'+sourceSong+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('song');return r.json()}).then(s=>{
  if(s.kind!=='song'||(s.id!=null&&s.id!==sourceSong)||!s.artist)throw Error('identity');
  const selected=selectedCredit(s.artist);document.title=selected+' · 曲目署名 · 音序｜由 ChatGPT Dot 制作';
  const period=(s.ranks??[]).find(r=>/^\d{4}-\d{2}-\d{2}/.test(r.period??''))?.period?.slice(0,10);
  const rest=s.cid?'credit.html?id='+encodeURIComponent(s.cid):period?'credit.html?date='+encodeURIComponent(period)+'&name='+encodeURIComponent(s.artist):null;
  host.innerHTML='<p class="eyebrow">SONG CREDIT</p><h1>'+esc(selected)+'</h1><p>曲目原始署名：'+esc(s.artist)+'。未据此推定独立艺人身份。</p><p><a href="song.html?id='+encodeURIComponent(sourceSong)+'">'+esc(s.title)+'</a></p>'+(rest?'<p><a href="'+esc(rest)+'">查看其他同署名曲目</a></p>':'');
 }).catch(()=>{host.innerHTML='<p>未找到该曲目的署名记录。<a href="charts.html">返回分榜</a></p>'});
}else if(kind==='credit'&&!id&&name&&name.length<=512&&/^\d{4}-\d{2}-\d{2}$/.test(date)){
 fetch('history/'+date+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('archive');return r.json()}).then(d=>{
  if(d.date!==date||!Array.isArray(d.charts))throw Error('edition');
  const blocks=d.charts.map(t=>{
   const rows=(t.rows??[]).filter(r=>creditNorm(r.artist)===creditNorm(name));
   if(!rows.length)return '';
   return '<div class="panel board"><h2>'+esc(t.name)+'</h2><p>'+esc(t.period??date)+'</p><ol>'+rows.map(r=>'<li value="'+(Number.isSafeInteger(r.rank)&&r.rank>0?r.rank:1)+'">'+('<a href="song.html?'+esc(new URLSearchParams({date,platform:t.name,rank:String(r.rank),...(r.sid?{id:r.sid}:{})}).toString())+'">'+esc(r.title)+'</a>')+'</li>').join('')+'</ol></div>';
  }).filter(Boolean);
  if(!blocks.length)throw Error('name');const selected=selectedCredit(name);document.title=selected+' · 原榜署名 · 音序｜由 ChatGPT Dot 制作';host.innerHTML='<p class="eyebrow">艺人署名</p><h1>'+esc(selected)+'</h1><p>原始署名：'+esc(name)+' · '+esc(date)+' 刊 · 平台原始署名；不拆分合作艺人，不据此认定同名者。</p>'+blocks.join('')+'<a href="'+esc(chartBack(chartPlatform))+'">返回分榜</a>';
 }).catch(()=>{host.innerHTML='<p>这份刊期没有可核对的同名署名。<a href="charts.html">返回分榜</a></p>'});
}else if(!['song','credit','album'].includes(kind)||!(/^[a-f0-9]{12,40}$/.test(id)||/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id)&&id.length<=128))host.innerHTML='<p>没有对应的资料。<a href="charts.html">返回分榜</a></p>';
else (async()=>{for(const key of [...new Set([resolveSong(id),id])]){try{const r=await fetch('entities/'+kind+'-'+key+'.json',{cache:'no-cache'});if(!r.ok)continue;const x=await r.json();if(x.kind!==kind||kind==='song'&&x.id!=null&&x.id!==key)continue;renderedId=key;renderEntity(x);useCanonicalUrl(key);return}catch{}}throw Error('not found')})().catch(()=>{host.innerHTML='<p>暂时读取不到这份资料。<a href="charts.html">返回分榜</a></p>'});
function renderEntity(x,context){ if(x.kind!==kind)throw Error('bad type');document.title=(context?.row.title??x.title)+' · 音序｜由 ChatGPT Dot 制作';
 let body='',displayTitle=kind==='credit'&&contributor?selectedCredit(x.artist||x.title):(context?.row.title??x.title);
 if(kind==='song'){
  if(context){const current=chartRank(context);const ranks=Array.isArray(x.ranks)?x.ranks:[];x={...x,ranks:[current,...ranks.filter(r=>!(r.platform===current.platform&&r.period===current.period&&r.rank===current.rank))]};}
  body=(context?chartEvidence(context):'')+'<p>'+artist(x)+'</p><div class="panel board"><h2>榜单记录</h2>'+(x.ranks.length?'<div class="scroller"><table><thead><tr><th>平台</th><th>榜期 / 名次</th><th>变化</th><th>来源</th></tr></thead><tbody>'+x.ranks.map(r=>'<tr><td>'+esc(r.platform)+'</td><td>'+esc(r.period)+' · #'+esc(r.rank)+'</td><td>'+esc(r.observedMovement==='new'?'观察新进（相邻午夜滚动榜）':Number.isInteger(r.observedDelta)?('观察 '+(r.observedDelta>0?'↑ '+r.observedDelta:r.observedDelta<0?'↓ '+(-r.observedDelta):'持平')):r.movement==='new_entry'?'新进':r.movement==='reentry'?'回榜':Number.isInteger(r.delta)?(r.delta>0?'↑ '+r.delta:r.delta<0?'↓ '+(-r.delta):'持平'):r.officialDirection==='up'?'↑（幅度未公布）':r.officialDirection==='down'?'↓（幅度未公布）':'—')+'</td><td>'+link(r.source,'原榜')+' '+link(r.trackUrl,'曲目')+'</td></tr>').join('')+'</tbody></table></div>':'<p>本期未收录到可核榜位。</p>')+'</div><div class="panel details"><h2>已核实的专辑</h2>'+(Object.keys(x.albums).length?'<ul>'+paths(x.albums,'album')+'</ul>':'<p>还没有核实专辑关系，不自动猜测。</p>')+'</div>';
 }else if(kind==='credit'){
  body='<p>这是平台上的原始署名，不等于已确认的独立艺人身份。</p>'+(known(x.artistId)?'<p><a href="artists/'+esc(x.artistId)+'.html">打开已识别的艺人档案</a></p>':'')+(Array.isArray(x.participants)&&x.participants.some(p=>known(p.id))?'<p>已识别的合作署名：'+x.participants.filter(p=>known(p.id)).map(p=>'<a href="artists/'+esc(p.id)+'.html">'+esc(p.name)+'</a>').join(' · ')+'</p>':'')+'<div class="panel board"><h2>以这个署名收录的曲目</h2><ul>'+paths(x.tracks,'song')+'</ul></div>';
 }else{
  body='<p>'+artist(x)+' · '+esc(x.date)+' · '+esc(x.count)+' 首</p><div class="panel board"><h2>发行资料</h2><p>'+esc(x.rights)+'</p><p>'+link(x.url,'原始发行页面')+'</p>'+(Object.keys(x.links).length?'<h3>本站已接通的曲目</h3><ul>'+paths(x.links,'song')+'</ul>':'<p>本站暂未接入本专辑曲目页。</p>')+'</div>';
 }
 host.innerHTML='<p class="eyebrow">'+({song:'歌曲',credit:'艺人署名',album:'专辑'}[kind])+'</p><h1>'+esc(displayTitle)+'</h1>'+ (window.TracklineMeta?.entity(kind,renderedId)??'')+ (kind==='credit'?'':(window.TracklineWorkIntro?.entity(kind,renderedId,x,esc,link)??''))+(kind==='song'?'<div class="panel details" data-trackline-genre><h2>曲风</h2><p class="muted">正在读取曲风资料…</p></div>'+(window.TracklineTrackLanguages?.render(x,true)??''):'') +body;
 if(kind==='song')window.TracklineWorkIntro?.drawGenre?.(host,renderedId,'song',esc,link);
}
