'use strict';
const fs=require('node:fs'),path=require('node:path');
function buildWorkIndex(paths,read,canonicalSong=null){
 const rows=[], used=new Set();
 const str=s=>typeof s==='string'?s.trim():'';
 const n=s=>str(s).normalize('NFKC').toLowerCase();
 const keys=new Set(paths);
 function obj(path,script=false){const raw=read(path);return JSON.parse((script?raw.replace(/^[^=]*=/,'').trim().replace(/;$/,''):raw));}
 const md=obj('metadata-data.js',true);
 const releaseMeta=new Map((md.releases??[]).map(([artist,title,track,x])=>[JSON.stringify([artist,n(title),n(track)]),x]));
 const alt=x=>(x?.fields??[]).filter(([k])=>k==='中文名').flatMap(([,v])=>str(v).split(/[、／；;]/u).map(p=>p.replace(/[（(].*?[）)]/gu,'').trim())).filter(Boolean);
 const put=(kind,title,artist,url,x,detail,year,aliases=[])=>{if(!str(title)||used.has(url))return;used.add(url);rows.push([kind,str(title),str(artist),url,[...new Set([...alt(x),...(Array.isArray(aliases)?aliases.map(str).filter(Boolean):[])])],str(detail),str(year).slice(0,10)]);};
 for(const p of paths)if(/^entities\/album-/.test(p)&&p.endsWith('.json')){
  const id=p.slice('entities/album-'.length,-5),x=obj(p);if(x.kind==='album')put('album',x.title,x.artist,'album.html?id='+id,md.entities?.['album-'+id],'专辑',x.date);
 }
 for(const p of paths)if(/^releases\/[a-z0-9-]+\.json$/.test(p)){
  const k=p.slice(9,-5),d=obj(p);
  (d.releases??[]).forEach((r,i)=>{
   if(r.identityExcluded||r.identityPending)return;
   const href='release.html?artist='+k+'&id='+(r.routeId??i);
   const kind=({'single-album':'单曲专辑',single:'单曲发行',album:'专辑',ep:'EP',ost:'OST'}[r.type]??'发行')+(r.sourceMotherEdition===true?' · 完整来源母版':'');
   const a=r.credit??d.artist;
   put('album',r.title,a,href,releaseMeta.get(JSON.stringify([k,n(r.title),''])),kind,r.date,r.aliases);
   (r.tracks??[]).forEach((t,j)=>put('song',t.title,t.credit??a,href+'&track='+(t.routeId??j),releaseMeta.get(JSON.stringify([k,n(r.title),n(t.title)])),r.title,r.date,t.aliases));
  });
 }
 const editions=['data.js',...paths.filter(p=>/^history\/\d{4}-\d{2}-\d{2}\.json$/.test(p)).reverse()];
 // Reuse only exact existing stable song route AND exact provider recording identifier.
 // This is a search-alias enrichment, not a new musical identity/edition merge.
 const providerTitles=new Map();
 for(const p of editions){const d=obj(p,p==='data.js');for(const chart of d.charts??[]){for(const row of chart.rows??[]){const id=row.sid;if(typeof id!=='string'||!keys.has('entities/song-'+id+'.json'))continue;
  const href='song.html?id='+id;put('song',row.title,row.artist,href,md.entities?.['song-'+id],'榜单曲目','');
  const track=String(row.platform_track_id??row.videoId??'').trim(), provider=str(chart.name);
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(track)||!provider||!str(row.title))continue;
  const k=JSON.stringify([href,provider,track]);let item=providerTitles.get(k);if(!item){item={href,titles:new Set()};providerTitles.set(k,item)}item.titles.add(str(row.title));
 }}}
 const chartRows=new Map(rows.filter(r=>r[0]==='song'&&r[3].startsWith('song.html?id=')).map(r=>[r[3],r]));
 for(const {href,titles} of providerTitles.values()){if(titles.size<2)continue;const item=chartRows.get(href);if(!item)continue;item[4]=[...new Set([...item[4],...[...titles].filter(t=>n(t)!==n(item[1]))])];}
 if(canonicalSong?.resolve){
  const chartRows=new Map(rows.filter(r=>r[0]==='song'&&r[3].startsWith('song.html?id=')).map(r=>[r[3],r]));
  const drop=new Set();
  for(const row of chartRows.values()){
   const id=row[3].slice('song.html?id='.length),target=canonicalSong.resolve(id);if(target===id)continue;
   const dest=chartRows.get('song.html?id='+target);if(!dest)continue;
   dest[4]=[...new Set([...dest[4],row[1],...row[4]])].filter(t=>n(t)!==n(dest[1]));drop.add(row[3]);
  }
  return rows.filter(r=>!drop.has(r[3]));
 }
 return rows;
}
const root=process.argv[2]??process.cwd();
require('./stable-ids.cjs').build(root);
require('./stable-ids.cjs').build(root);
require('./stable-ids.cjs').build(root);
const paths=['entities','history','releases'].flatMap(dir=>fs.readdirSync(path.join(root,dir)).map(p=>dir+'/'+p)).sort();
const canonicalPath=path.join(root,'song-canonical-aliases.js');
const canonicalSong=fs.existsSync(canonicalPath)?require(path.resolve(canonicalPath)):null;
const index=buildWorkIndex(paths,p=>fs.readFileSync(path.join(root,p),'utf8'),canonicalSong);
if(!index.length)throw new Error('No indexed work records');
fs.writeFileSync(path.join(root,'artists','work-index.json'),JSON.stringify(index)+'\n');
// Keep the complete canonical JSON; only Pages uses the smaller, lossless projection.
if(path.basename(path.resolve(root))==='public'){
 const compact=require('./work-index-compact.cjs').encode(index,root);
 fs.writeFileSync(path.join(root,'artists','work-index-compact.json'),JSON.stringify(compact)+'\n');
}

console.log('Indexed '+index.length+' verified work routes.');
require('./build-directory-meta.cjs').build(root);
// Only the staged Pages artifact needs a new shared-script URL, preventing stale browser cache.
// Leave source HTML unchanged when catalog jobs build indexes in their worktrees.
if(path.basename(path.resolve(root))==='public'){console.log('Compact chart profile index:',require('./build-chart-profile-index.cjs').build(root));console.log('Verified genre overrides:',require('./apply-genre-overrides.cjs').apply(root));require('./build-genre-shards.cjs').build(root);console.log('Profile metadata shards:',require('./build-profile-meta-shards.cjs').build(root));console.log('Holiday brand cache version:',require('./build-holiday-cache.cjs').refresh(root));}
