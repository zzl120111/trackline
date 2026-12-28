'use strict';
(()=>{
 const parse=s=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s??''))return null;
  const a=s.split('-').map(Number),d=new Date(Date.UTC(a[0],a[1]-1,a[2]));
  return d.getUTCFullYear()===a[0]&&d.getUTCMonth()+1===a[1]&&d.getUTCDate()===a[2]?a:null;
 };
 const local=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()];
 const age=(birth,on=new Date())=>{
  const b=parse(birth),t=typeof on==='string'?parse(on):local(on);
  if(!b||!t)return null;
  const y=t[0]-b[0]-((t[1]<b[1]||t[1]===b[1]&&t[2]<b[2])?1:0);
  return y>=0&&y<150?y:null;
 };
 function whole(p,on) {
  if(!p)return null;
  if(p.deceased) return p.death?age(p.birth,p.death):null;
  return age(p.birth,on);
 }
 function average(records,roster,on){
  if(!roster)return null;
  const all=[...new Set(roster.ids??[])], ids=all.filter(i=>!records[i]?.deceased), nums=ids.map(i=>whole(records[i],on)).filter(Number.isFinite);
  const total=Math.max(ids.length,(Number(roster.total)||0)-(all.length-ids.length));
  return {count:nums.length,total,value:nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:null,label:roster.label};
 }
 window.TracklineAge={age,whole,average};
 const path=location.pathname.split('/').pop()?.replace(/\.html$/,'');
 if(!/^artist-|^member-/.test(path??'')||!document.querySelector('main'))return;
 const root=document.querySelector('main');
 let db,queued=false,last='';
 const row=(label,value)=>{const p=document.createElement('p');p.className='muted';p.dataset.ageSummary='true';const b=document.createElement('strong');b.textContent=label+'：';p.append(b,document.createTextNode(value));return p};
 function draw(){
  if(!db)return;
  const now=new Date(), stamp=local(now).join('-');
  if(last!==stamp){root.querySelectorAll('[data-age-summary],[data-age-member]').forEach(n=>n.remove());last=stamp;}
  const p=db.people[path], roster=db.groups[path], top=root.querySelector('h1');
  if(top&&!root.querySelector('[data-age-summary]')){
   if(p){
    const v=whole(p,now),text=p.deceased?(v===null?'已故 · 享年资料待核':'已故 · 享年 '+v+' 岁'):(v===null?'年龄待核':v+' 周岁');
    let e=row('生日 / 年龄',p.birth+' · '+text);
    if(p.source&&/^https:\/\//.test(p.source)){const a=document.createElement('a');a.href=p.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent=' · 出处';e.append(a);}
    top.after(e);
   }else if(roster){
    const x=average(db.people,roster,now),n=x?.value;
    let value=roster.noActiveRoster?'无固定现役阵容，不计算':n===null?'暂缺已核日期':n.toFixed(1)+' 岁';
    if(x.count<x.total&&n!==null)value+='（部分成员，不代表全团）';
    top.after(row('平均年龄',value+' · '+(x.total?x.count+'/'+x.total+' 人 · ':'')+x.label));
   }else if(path.startsWith('member-'))top.after(row('生日 / 年龄','待核'));
  }
  const sections=Array.from(root.querySelectorAll('section')).filter(section=>section.querySelector('h2')?.textContent?.includes('成员'));
  for(const a of sections.flatMap(section=>Array.from(section.querySelectorAll('li a[href]')).filter(a=>a.closest('section')===section))){
   let m;try{const u=new URL(a.getAttribute('href')||'',location.href);if(u.origin!==location.origin)continue;m=u.pathname.match(/^\/trackline\/artists\/((?:member|artist)-[a-z0-9-]+)\.html$/)}catch{continue}
   if(!m)continue;
   const li=a.closest('li'),member=db.people[m[1]];
   if(!member||li.querySelector(':scope > [data-age-member]'))continue;
   const section=li.closest('section'),heading=section?.querySelector('h2')?.textContent??'';
   if(!heading.includes('成员'))continue;
   const value=whole(member,now);
   if(value===null&&!member.deceased)continue;
   const small=document.createElement('small');small.dataset.ageMember='true';small.className='muted';small.textContent=' · '+(member.deceased?'已故 · '+(value===null?'享年待核':'享年 '+value+' 岁'):value+' 周岁');li.append(small);
  }
 }
 // The release search, photo controls, and preference widgets do not change membership.
 // Preserve first draw, day/focus refresh, async/dynamic unit rosters and heading changes.
 function rosterChanges(records){
  const isBadge=n=>n?.nodeType===1&&n.matches?.('[data-age-summary],[data-age-member]');
  const isStructure=n=>n?.nodeType===1&&(n.matches?.('section,h1,h2')||n.querySelector?.('section,h1,h2'));
  return records.some(r=>{
   const target=r.target?.nodeType===1?r.target:r.target?.parentElement;
   if(!target)return false;
   const added=Array.from(r.addedNodes??[]),removed=Array.from(r.removedNodes??[]);
   // Own appended age badges should not trigger another full DOM walk.
   if(added.length&&!removed.length&&added.every(isBadge))return false;
   if(removed.some(isBadge))return true;
   if(target.closest?.('h1,h2'))return true;
   const section=target.closest?.('section');
   if(section?.querySelector('h2')?.textContent?.includes('成员'))return true;
   // The release panel intentionally has a nested, lazy track list, never a roster.
   if(target.closest?.('#artist-releases,[data-catalog]'))return false;
   return added.some(isStructure)||removed.some(isStructure);
  });
 }
 function schedule(records){if(queued||!rosterChanges(records))return;queued=true;queueMicrotask(()=>{queued=false;draw()});}
 const projection=window.TracklineMetaData?.profileData;
 const ageData=projection?.id===path&&projection.ages?Promise.resolve(projection.ages):fetch('ages.json?v=20261224-0610',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('ages');return r.json()});
 ageData.then(x=>{db=x;draw();new MutationObserver(schedule).observe(root,{childList:true,subtree:true})}).catch(()=>{});
 window.addEventListener('pageshow',draw);window.addEventListener('focus',draw);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
 setInterval(draw,60000);
})();
