'use strict';
(()=>{
const area=document.querySelector('#artist-releases'), name=area?.dataset.catalog;
if(!area||!name||!/^[a-z0-9-]+$/.test(name))return;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const label=x=>window.TracklineReleaseTypes?.[x]??'类型待核';
fetch('../releases/'+name+'.json'+(name==='apink'?'?v=7.2.42':'')).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(x=>{
 area.innerHTML='<h2>发行与曲目</h2><p>已核 '+x.releases.length+' 份发行记录。点发行标题展开曲目；不同版本保留原平台日期和署名。</p>'+x.releases.map((w,i)=>{
  const url='../release.html?artist='+encodeURIComponent(name)+'&amp;id='+i;
  return '<details class="panel details"><summary><strong>'+e(w.title)+'</strong> <span class="badge">'+e(label(w.type))+'</span> <span class="release-meta">'+e(w.date)+' · '+w.tracks.length+' 首</span></summary><h3><a href="'+url+'">'+e(w.title)+'</a></h3><p>'+e(w.credit)+(w.full?'':' · 仅收录该艺人署名曲目')+'</p><h4>曲目</h4><ol>'+w.tracks.map((t,j)=>'<li><a href="'+url+'&amp;track='+j+'">'+e(t.title)+'</a>'+(t.credit&&t.credit!==w.credit?' <small>· '+e(t.credit)+'</small>':'')+'</li>').join('')+'</ol>'+(w.rights?.name?'<p class="muted">录音版权署名：'+e(w.rights.name)+'</p>':'')+'</details>';
 }).join('');
}).catch(()=>{area.innerHTML='<h2>发行与曲目</h2><p>发行资料暂时读取失败，请刷新后重试。</p>'});
})();
