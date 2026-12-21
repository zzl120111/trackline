'use strict';
window.TracklineArtistRelations=(()=>{
 const releaseKeys={"artist-2ne1":"2ne1","artist-apink":"apink","artist-begritz":"begritz","artist-chuu":"chuu","artist-day6":"day6","artist-fx":"fx","artist-hyolyn":"hyolyn","artist-izna":"izna","artist-kep1er":"kep1er","artist-kim-jae-hwan":"kim-jae-hwan","artist-kwon-eunbi":"kwon-eunbi","artist-meaningful-stone":"meaningful-stone","artist-nmixx":"nmixx","artist-o3ohn":"o3ohn","artist-s2it":"s2it","artist-sole":"sole","artist-treasure":"treasure","artist-wayf-boys":"wayf-boys","artist-youra":"youra","artist-yves":"yves","artist-zerobaseone":"zerobaseone"};
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 function prepare(rows,meta={}){
  const groups=new Map(),members=new Map();
  for(const row of rows){
   if(row.scope==='artist'){const key=norm(row.name);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
   if(row.scope==='member'&&row.group){if(!members.has(row.group))members.set(row.group,[]);members.get(row.group).push(row);}
  }
  const profile=r=>r.id+'.html';
  return r=>{
   let links=[];
   const ownGroup=r.scope==='member'?(groups.get(r.group)??[]):[];
   if(ownGroup.length===1)links.push({kind:'团体资料',label:ownGroup[0].name,href:profile(ownGroup[0])});
   if(r.scope==='artist'&&(groups.get(norm(r.name))??[]).length===1){
    for(const member of (members.get(norm(r.name))??[]))links.push({kind:'成员档案',label:member.name,href:profile(member)});
   }
   for(const [url,label] of (meta?.[r.id]?.works??[])){
    if(/^(song|album)\.html\?id=[a-z0-9-]+$/.test(url)&&typeof label==='string')
     links.push({kind:url.startsWith('song')?'歌曲':'专辑',label,href:'../'+url});
   }
   const generation=/^[一二三四五]代(?= ·)/.exec(r.meta??'')?.[0];
   if(!links.length&&!releaseKeys[r.id]){
    if(generation)links.push({kind:'目录',label:'浏览'+generation+'艺人',href:'?'+new URLSearchParams({gen:generation,type:'artist'})});
    else links.push({kind:'档案',label:'查看资料与出处',href:profile(r)});
   }
   return {links,key:releaseKeys[r.id]??null};
  };
 }
 async function loadReleases(id,key){
  if(!/^[a-z0-9-]+$/.test(key)||releaseKeys[id]!==key)return [];
  const res=await fetch('../releases/'+key+'.json',{cache:'no-cache'});
  if(!res.ok)throw Error('availability');
  const d=await res.json();
  if(d.artistId!==id||!Array.isArray(d.releases))return [];
  return d.releases.map((x,i)=>({x,i})).filter(({x})=>typeof x?.title==='string'&&x.title.trim())
   .sort((a,b)=>String(b.x.date??'').localeCompare(String(a.x.date??''))||a.i-b.i).slice(0,4)
   .map(({x,i})=>({kind:'发行',label:x.title,href:'../release.html?'+new URLSearchParams({artist:key,id:String(i)})}));
 }
 return {prepare,loadReleases};
})();
