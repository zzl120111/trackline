'use strict';
const host=document.getElementById('entity'),kind=document.body.dataset.kind,id=new URLSearchParams(location.search).get('id')??'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link=(x,n)=>{try{const u=new URL(x);return u.protocol==='https:'?'<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">'+esc(n)+'</a>':''}catch{return ''}};
const known=x=>/^artist-[A-Za-z0-9_-]+$/.test(x??'');
const artist=x=>known(x.artistId)?'<a href="artists/'+esc(x.artistId)+'.html">'+esc(x.artist)+'</a>':x.cid?'<a href="credit.html?id='+esc(x.cid)+'">'+esc(x.artist)+'</a>':esc(x.artist);
const paths=(x,kind)=>Object.entries(x??{}).map(([k,t])=>'<li><a href="'+kind+'.html?id='+encodeURIComponent(k)+'">'+esc(t)+'</a></li>').join('');
if(!['song','credit','album'].includes(kind)||!/^[a-f0-9]{20}$|^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id))host.innerHTML='<p>没有对应的资料。<a href="./#charts">返回分榜</a></p>';
else fetch('entities/'+kind+'-'+id+'.json').then(r=>{if(!r.ok)throw Error('not found');return r.json()}).then(x=>{
 if(x.kind!==kind)throw Error('bad type');document.title=x.title+' · 音序';
 let body='';
 if(kind==='song'){
  body='<p>'+artist(x)+'</p><div class="panel board"><h2>榜单记录</h2>'+(x.ranks.length?'<div class="scroller"><table><thead><tr><th>平台</th><th>榜期 / 名次</th><th>变化</th><th>来源</th></tr></thead><tbody>'+x.ranks.map(r=>'<tr><td>'+esc(r.platform)+'</td><td>'+esc(r.period)+' · #'+esc(r.rank)+'</td><td>'+esc(r.movement==='new_entry'?'新进':r.movement==='reentry'?'回榜':Number.isInteger(r.delta)?(r.delta>0?'↑ '+r.delta:r.delta<0?'↓ '+(-r.delta):'持平'):'—')+'</td><td>'+link(r.source,'原榜')+' '+link(r.trackUrl,'曲目')+'</td></tr>').join('')+'</tbody></table></div>':'<p>本期未收录到可核榜位。</p>')+'</div><div class="panel details"><h2>已核实的专辑</h2>'+(Object.keys(x.albums).length?'<ul>'+paths(x.albums,'album')+'</ul>':'<p>还没有核实专辑关系，不自动猜测。</p>')+'</div>';
 }else if(kind==='credit'){
  body='<p>这是平台上的原始署名，不等于已确认的独立艺人身份。</p>'+(known(x.artistId)?'<p><a href="artists/'+esc(x.artistId)+'.html">打开已识别的艺人档案</a></p>':'')+'<div class="panel board"><h2>以这个署名收录的曲目</h2><ul>'+paths(x.tracks,'song')+'</ul></div>';
 }else{
  body='<p>'+artist(x)+' · '+esc(x.date)+' · '+esc(x.count)+' 首</p><div class="panel board"><h2>发行资料</h2><p>'+esc(x.rights)+'</p><p>'+link(x.url,'原始发行页面')+'</p>'+(Object.keys(x.links).length?'<h3>本站已接通的曲目</h3><ul>'+paths(x.links,'song')+'</ul>':'<p>本站暂未接入本专辑曲目页。</p>')+'</div>';
 }
 host.innerHTML='<p class="eyebrow">'+({song:'SONG',credit:'ARTIST CREDIT',album:'ALBUM'}[kind])+'</p><h1>'+esc(x.title)+'</h1>'+ (window.TracklineMeta?.entity(kind,id)??'')+ (kind==='credit'?'':(window.TracklineWorkIntro?.entity(kind,id,x,esc,link)??'')) +body;
}).catch(()=>{host.innerHTML='<p>暂时读取不到这份资料。<a href="./#charts">返回分榜</a></p>'});
