'use strict';
(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const valid=x=>typeof x==='string'&&/^[a-z0-9-]+$/.test(x);
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
const profile=(key,name)=>valid(key)?'<a href="artist-'+key+'.html">'+esc(name)+'</a>':esc(name);
const release=(key,id)=>'../release.html?artist='+encodeURIComponent(key)+'&amp;id='+id;
const safeSource=x=>{try{const u=new URL(x);return u.protocol==='https:'?u.href:''}catch{return ''}};
const cite=x=>safeSource(x)?'<a href="'+esc(safeSource(x))+'" target="_blank" rel="noopener noreferrer">阵容来源</a>':'';
const person=(u,key,id,members,names,historical=false)=>{
 const r=members[id];if(!r||!valid(id))return '';
 const cn=names['member-'+id]?.name; const href=valid(r.artist_id)?'artist-'+r.artist_id+'.html':'member-'+id+'.html';
 const name=esc(r.name)+(cn?'（'+esc(cn)+'）':'');
 return '<li><a href="'+href+'">'+name+'</a>'+(r.roles?.[key]?' · '+esc(r.roles[key])+(safeSource(r.roleSources?.[key])?' <a href="'+esc(safeSource(r.roleSources[key]))+'" target="_blank" rel="noopener noreferrer">职责出处</a>':''):'')+(historical?' <span class="badge">历史成员</span>':'')+'</li>';
};
const roster=(u,key,members={},names={})=>{
 const ids=u.member_ids??[];
 const listed=new Set(ids.flatMap(id=>[members[id]?.name,...(members[id]?.roster_names??[])]).filter(Boolean).map(norm));
 const resolved=ids.map(id=>person(u,key,id,members,names)).filter(Boolean).join('');
 const unresolved=u.members.filter(x=>!listed.has(norm(x))).map(m=>'<li>'+esc(m)+'</li>').join('');
 const historical=(u.historical_member_ids??[]).map(id=>person(u,key,id,members,names,true)).filter(Boolean).join('');
 return '<p class="muted">'+esc(u.roster_label)+' · '+cite(u.source)+'</p><ul>'+resolved+unresolved+'</ul>'+(historical?'<h4>历史成员</h4><ul>'+historical+'</ul>':'');
};
const unitCard=(key,u,members,names)=>'<details class="details"><summary><strong>'+profile(key,u.name)+'</strong> <span class="badge">'+esc(u.generation)+'</span> <span class="muted">'+esc(u.kind)+' · '+esc(u.debut)+'</span></summary>'+roster(u,key,members,names)+'</details>';
const groupMatches=(r,key,name)=>r.releases.flatMap((w,i)=>(w.tracks??[]).map((t,j)=>({w,i,t,j})).filter(x=>norm(x.t.credit)===norm(name)).map(({w,i,t,j})=>({title:t.title,album:w.title,url:release(key,w.routeId||i)+'&amp;track='+encodeURIComponent(t.routeId||j)})));
function unitReleases(key,u,r){
 const rows=r?.releases??[];
 return '<details class="panel details"><summary><strong>'+profile(key,u.name)+'</strong> · '+rows.length+' 份已收录发行 · '+rows.reduce((n,r)=>n+(r.tracks?.length??0),0)+' 条曲目</summary>'+(!rows.length?'<p>此分队发行暂未接入。</p>':rows.map((w,i)=>'<details class="details"><summary>'+esc(w.title)+' · '+esc(w.date)+' · '+esc(window.TracklineReleaseTypes?.[w.type]??'类型待核')+'</summary><h4><a href="'+release(key,w.routeId||i)+'">'+esc(w.title)+'</a></h4><ol>'+((w.tracks??[]).map((t,j)=>'<li><a href="'+release(key,w.routeId||i)+'&amp;track='+encodeURIComponent(t.routeId||j)+'">'+esc(t.title)+'</a> · '+esc(t.credit)+'</li>').join(''))+'</ol></details>').join(''))+'</details>';
}
function render(data,key,kind,catalogs,members={},names={}){
 if(kind==='project'){
  const p=data.projects[key],ids=p?.unit_ids.filter(k=>valid(k)&&data.units[k])??[];
  if(!p)return {relation:'<h2>分队及成员档案</h2><p>暂未读取企划。</p>',works:''};
  if(!ids.length)return {relation:'<h2>团体成员档案</h2><p>'+esc(p.member_label??'已核成员')+' · '+cite(p.member_source??p.source)+'</p><ul>'+(p.member_ids??[]).map(id=>person({},key,id,members,names)).join('')+'</ul>',works:''};
  return {relation:'<h2>分队及成员档案</h2><p>分队独立列入团体目录。阵容按具体发行或来源标明时间，不把历史阵容当现役名单。 '+cite(p.source)+'</p>'+ids.map(k=>unitCard(k,data.units[k],members,names)).join('')+((p.member_ids??[]).length?'<details class="details"><summary><strong>'+esc(p.member_label??'完整团体成员')+' · '+p.member_ids.length+' 人</strong></summary><p>'+cite(p.member_source)+'</p><ul>'+p.member_ids.map(id=>person({},key,id,members,names)).join('')+'</ul></details>':''),works:'<h2>分队发行与曲目</h2><p class="muted">仅显示各分队已收录的发行；点击作品与曲目进入原独立资料页，数据不重复存储。</p>'+ids.map(k=>unitReleases(k,data.units[k],catalogs[k])).join('')};
 }
 const u=data.units[key];if(!u)return {relation:'<h2>团体成员档案</h2><p>暂未读取分队。</p>',works:''};
 const p=data.projects[u.project],refs=groupMatches(catalogs[u.project]??{releases:[]},u.project,u.name);
 return {relation:'<h2>团体成员档案</h2><p>所属企划：'+profile(u.project,p?.name??u.project)+' · '+esc(u.kind)+' · '+esc(u.generation)+'</p><h3>已收录的成员档案</h3>'+roster(u,key,members,names),works:refs.length?'<h2>联合发行中的本队曲目</h2><p class="muted">曲目仍归属于原联合专辑，引用实际署名，不重复建立数据。</p><ul>'+refs.map(r=>'<li><a href="'+r.url+'">'+esc(r.title)+'</a> · '+esc(r.album)+'</li>').join('')+'</ul>':''};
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
 const [people,chinese]=await Promise.all([fetchJSON('project-members.json').catch(()=>({records:{}})),fetchJSON('member-chinese-names.json').catch(()=>({records:{}}))]);const r=render(data,key,kind,catalogs,people.records??{},chinese.records??{});host.innerHTML=r.relation;
 if(host.dataset.embedded==='true'){
  host.querySelector(':scope > h2')?.remove();
  if(kind==='unit')host.querySelector(':scope > h3')?.remove();
  const outer=host.closest('section[data-embedded-roster]'),staticRoster=outer?.querySelector('[data-static-roster]');
  const id=x=>{try{return new URL(x.querySelector('a[href]')?.href,location.href).pathname.match(/\/((?:member|artist)-[a-z0-9-]+)\.html$/)?.[1]}catch{return null}};
  const known=new Map([...staticRoster?.querySelectorAll('li')??[]].map(x=>[id(x),x]).filter(([k])=>k));
  // Drop exact duplicate main roster entries; preserve role/notes and all distinct subunit rosters.
  const rows=kind==='unit'?[...host.querySelectorAll(':scope > ul > li')]:[...host.querySelectorAll(':scope > details > ul > li')].filter(x=>!x.closest('details')?.querySelector('summary a[href]'));
  for(const row of rows){const match=known.get(id(row));if(!match)continue;
   const extra=[...row.childNodes].filter(n=>n.nodeType!==1||n.nodeName!=='A').map(n=>n.textContent).join('').trim().replace(/^·\s*/,'');
   if(extra&&!match.textContent.includes(extra)){const note=document.createElement('span');note.className='muted';note.textContent=' · '+extra;match.append(note)}
   row.remove();
  }
  for(const ul of host.querySelectorAll('ul'))if(!ul.querySelector('li')){const d=ul.closest('details');if(d&&!d.querySelector('summary a[href]')){const p=d.querySelector('p');if(p&&staticRoster)staticRoster.prepend(p);d.remove()}else ul.remove()}
 }
 if(r.works){const target=document.createElement('section');target.className='panel artist-card';target.innerHTML=r.works;const own=document.querySelector('#artist-releases');(own??host.closest('section')??host).after(target)}
}).catch(()=>{host.innerHTML=(host.dataset.embedded==='true'?'':kind==='unit'?'<h2>团体成员档案</h2>':'<h2>分队及成员档案</h2>')+'<p>资料读取失败，请稍后刷新。</p>'});
})();
