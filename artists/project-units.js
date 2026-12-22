'use strict';
(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const valid=x=>typeof x==='string'&&/^[a-z0-9-]+$/.test(x);
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
const profile=(key,name)=>valid(key)?'<a href="artist-'+key+'.html">'+esc(name)+'</a>':esc(name);
const release=(key,id)=>'../release.html?artist='+encodeURIComponent(key)+'&amp;id='+id;
const safeSource=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.href:''}catch{return ''}};
const cite=x=>safeSource(x)?'<a href="'+esc(safeSource(x))+'" target="_blank" rel="noopener noreferrer">阵容来源</a>':'';
const roster=u=>'<p class="muted">'+esc(u.roster_label)+' · '+cite(u.source)+'</p><ul>'+u.members.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>';
const unitCard=(key,u)=>'<details class="details"><summary><strong>'+profile(key,u.name)+'</strong> <span class="badge">'+esc(u.generation)+'</span> <span class="muted">'+esc(u.kind)+' · '+esc(u.debut)+'</span></summary>'+roster(u)+'</details>';
const groupMatches=(r,key,name)=>r.releases.flatMap((w,i)=>(w.tracks??[]).map((t,j)=>({w,i,t,j})).filter(x=>norm(x.t.credit)===norm(name)).map(({w,i,t,j})=>({title:t.title,album:w.title,url:release(key,i)+'&amp;track='+j})));
function unitReleases(key,u,r){
 const rows=r?.releases??[];
 return '<details class="panel details"><summary><strong>'+profile(key,u.name)+'</strong> · '+rows.length+' 份已收录发行 · '+rows.reduce((n,r)=>n+(r.tracks?.length??0),0)+' 条曲目</summary>'+(!rows.length?'<p>此分队发行暂未接入。</p>':rows.map((w,i)=>'<details class="details"><summary>'+esc(w.title)+' · '+esc(w.date)+' · '+esc(window.TracklineReleaseTypes?.[w.type]??'类型待核')+'</summary><h4><a href="'+release(key,i)+'">'+esc(w.title)+'</a></h4><ol>'+((w.tracks??[]).map((t,j)=>'<li><a href="'+release(key,i)+'&amp;track='+j+'">'+esc(t.title)+'</a> · '+esc(t.credit)+'</li>').join(''))+'</ol></details>').join(''))+'</details>';
}
function render(data,key,kind,catalogs){
 if(kind==='project'){
  const p=data.projects[key],ids=p?.unit_ids.filter(k=>valid(k)&&data.units[k])??[];
  if(!p)return {relation:'<h2>分队及成员档案</h2><p>暂未读取企划。</p>',works:''};
  return {relation:'<h2>分队及成员档案</h2><p>分队独立列入团体目录。阵容按具体发行或来源标明时间，不把历史阵容当现役名单。 '+cite(p.source)+'</p>'+ids.map(k=>unitCard(k,data.units[k])).join(''),works:'<h2>分队发行与曲目</h2><p class="muted">仅显示各分队已收录的发行；点击作品与曲目进入原独立资料页，数据不重复存储。</p>'+ids.map(k=>unitReleases(k,data.units[k],catalogs[k])).join('')};
 }
 const u=data.units[key];if(!u)return {relation:'<h2>所属企划与成员档案</h2><p>暂未读取分队。</p>',works:''};
 const p=data.projects[u.project],refs=groupMatches(catalogs[u.project]??{releases:[]},u.project,u.name);
 return {relation:'<h2>团体成员档案</h2><p>所属企划：'+profile(u.project,p?.name??u.project)+' · '+esc(u.kind)+' · '+esc(u.generation)+'</p>'+roster(u),works:refs.length?'<h2>联合发行中的本队曲目</h2><p class="muted">曲目仍归属于原联合专辑，引用实际署名，不重复建立数据。</p><ul>'+refs.map(r=>'<li><a href="'+r.url+'">'+esc(r.title)+'</a> · '+esc(r.album)+'</li>').join('')+'</ul>':''};
}
window.TracklineProjectUnits={render,groupMatches};
const host=document.querySelector('#project-units');if(!host)return;
const key=host.dataset.projectKey,kind=host.dataset.projectKind;
if(!valid(key))return;
const fetchJSON=p=>fetch(p,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(p);return r.json()});
fetchJSON('project-units.json').then(async data=>{
 const ids=kind==='project'?data.projects[key]?.unit_ids??[]:[data.units[key]?.project];
 const catalogs={};
 await Promise.all(ids.filter(valid).map(async k=>{try{catalogs[k]=await fetchJSON('../releases/'+k+'.json')}catch{catalogs[k]={releases:[]}}}));
 const r=render(data,key,kind,catalogs);host.innerHTML=r.relation;
 if(r.works){const target=document.createElement('section');target.className='panel artist-card';target.innerHTML=r.works;const own=document.querySelector('#artist-releases');(own??host).after(target)}
}).catch(()=>{host.innerHTML='<h2>分队及成员档案</h2><p>资料读取失败，请稍后刷新。</p>'});
})();
