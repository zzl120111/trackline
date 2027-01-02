'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), crypto=require('node:crypto');
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const safe=x=>/^[a-z0-9-]{1,128}$/.test(String(x??''));
const chartKey=(date,platform,rank)=>date+'|'+platform+'|'+rank;
const keyfile=k=>crypto.createHash('sha1').update(k).digest('hex');
const read=(root,f)=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
function readData(root){return JSON.parse(fs.readFileSync(path.join(root,'data.js'),'utf8').replace(/^[^=]*=/,'').trim().replace(/;$/,''))}
function providerId(u){try{const t=new URL(u);const h=t.hostname,p=t.pathname.split('/').filter(Boolean);if(h.includes('melon.com'))return t.searchParams.get('songId')?'Melon|'+t.searchParams.get('songId'):null;if(h.includes('genie.co.kr'))return t.searchParams.get('xgnm')?'Genie|'+t.searchParams.get('xgnm'):null;if(h.includes('music.bugs.co.kr'))return /^\d+$/.test(p.at(-1))?'Bugs|'+p.at(-1):null;if(h.includes('music-flo.com')){let i=p.indexOf('track');return i>=0&&p[i+1]?'FLO|'+p[i+1]:null}if(h==='open.spotify.com'&&p.includes('track'))return 'Spotify KR|'+p[p.indexOf('track')+1];if(h==='music.apple.com'){const id=t.searchParams.get('i')??(p.includes('song')?p.at(-1):null);return /^\d+$/.test(id??'')?'Apple Music KR|'+id:null}if(h==='www.youtube.com'||h==='music.youtube.com'){const id=t.searchParams.get('v');return id?'YouTube Music KR|'+id:null}}catch{}return null}
function build(root){
 const latest=readData(root), win={RoomData:latest};
 const ctx=vm.createContext({window:win});
 for(const f of ['artists/catalog.js','artists/member-search.js','artist-directory-route.js','chart-identity.js','credit-parts.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
 const artistId=(title,artist)=>{let r=win.TracklineChartIdentity?.resolve({title,artist});return r?.profileId??null};
 const identity=(title,artist)=>{const id=artistId(title,artist);return id?'a:'+id:'n:'+norm(artist)};
 const titleKey=(title,artist)=>norm(title)+'|'+identity(title,artist);
 const validProfile=id=>/^(artist|member)-[a-z0-9-]+$/.test(id??'')&&fs.existsSync(path.join(root,'artists',id+'.html'));
 const people=(title,artist)=>{const full=artistId(title,artist);if(validProfile(full))return[full];const p=win.TracklineCreditParts?.parts(artist)??[];return p.length>1?[...new Set(p.filter(x=>x.name).map(x=>artistId(title,x.name)).filter(validProfile))]:[]};
 const catalogByProvider=new Map(),catalogByTitle=new Map(),routeKeys=new Map();
 function append(map,k,v){if(!k)return;if(!map.has(k))map.set(k,new Set());map.get(k).add(v)}
 for(const f of fs.readdirSync(path.join(root,'releases'))){if(!/^[a-z0-9-]+\.json$/.test(f))continue;const k=f.slice(0,-5),d=read(root,'releases/'+f);for(const r of d.releases??[]){if(r.identityExcluded||r.identityPending||!/^e[a-f0-9]{20}$/.test(r.routeId??''))continue;for(const t of r.tracks??[]){if(t.identityExcluded||t.identityPending||!/^t[a-f0-9]{20}$/.test(t.routeId??''))continue;
 const url='release.html?artist='+k+'&id='+r.routeId+'&track='+t.routeId, ref='r:'+k+'|'+r.routeId+'|'+t.routeId;routeKeys.set(url,ref);const raw=t.credit??r.credit??d.artist, rawId=identity(t.title,raw);if(rawId.startsWith('a:')||norm(raw)===norm(d.artist))append(catalogByTitle,titleKey(t.title,raw),url);
 for(const u of [t.url,t.spotify_source,t.apple_source,t.source,t.youtubeMusicUrl,t.videoUrl])append(catalogByProvider,providerId(u),url);
 }}}
 const d0=Date.parse(latest.date+'T00:00:00Z');if(!Number.isFinite(d0))throw Error('bad issue date');
 const dates=Array.from({length:7},(_,i)=>new Date(d0-(6-i)*86400000).toISOString().slice(0,10)),editions=[];
 for(const date of dates){if(date===latest.date)editions.push(latest);else{const f=path.join(root,'history',date+'.json');if(fs.existsSync(f)){const d=JSON.parse(fs.readFileSync(f,'utf8'));if(d.date===date)editions.push(d)}}}
 // Keep one weekly snapshot per real ending date, independent of the daily issue date.
 const weekSources=new Map(), weeklyEnds={};
 const rememberWeek=(chart,issue)=>{const end=chart.periodEnd??chart.chartDate;if(!/^\d{4}-\d{2}-\d{2}$/.test(end??'')||end>latest.date||!chart.rows?.length)return;const k=chart.name+'|'+end,old=weekSources.get(k);if(!old||(!chart.archiveReference&&old.chart.archiveReference)||(Boolean(chart.archiveReference)===Boolean(old.chart.archiveReference)&&issue>old.issue))weekSources.set(k,{chart,issue});};
 for(const edition of editions)for(const c of edition.charts??[])if(c.weeklyReference||c.kind==='weekly')rememberWeek(c,edition.date);
 for(const f of fs.readdirSync(root).filter(f=>/^ytm-kr-\d{4}-\d{2}-\d{2}\.json$/.test(f))){const a=read(root,f);if(a.region!=='KR'||a.chart!=='Weekly Top Songs'||a.platform!=='YouTube Music KR'||a.rows?.length!==100||new Set(a.rows.map(r=>r.rank)).size!==100)continue;rememberWeek({name:a.platform,kind:'weekly',weeklyReference:true,archiveReference:!!a.referenceOnly,periodStart:a.periodStart,periodEnd:a.periodEnd,source:a.source,rows:a.rows,archiveOnly:true},a.periodEnd);}
 for(const {chart:c} of weekSources.values()){const end=c.periodEnd??c.chartDate;if(!weeklyEnds[c.name]||end>weeklyEnds[c.name])weeklyEnds[c.name]=end;}
 const weeklyDates=Object.fromEntries(Object.entries(weeklyEnds).map(([p,d])=>[p,Array.from({length:7},(_,i)=>new Date(Date.parse(d+'T00:00:00Z')-(6-i)*7*86400000).toISOString().slice(0,10))]));
 const weeklyCompletePeriods={};
 for(const {chart:c} of weekSources.values()){
  const end=c.periodEnd??c.chartDate;
  if(c.rows?.length===100&&c.rows.every((r,i)=>r.rank===i+1)){
   (weeklyCompletePeriods[c.name]??=[]).push(end);
  }
 }
 const archiveEditions=[...weekSources.values()].filter(({chart:c})=>weeklyDates[c.name]?.includes(c.periodEnd??c.chartDate)).map(({chart:c,issue})=>({date:issue,charts:[c]}));
 const rows=[],links={},profiles=new Map(),parent=new Map(),weeklyByRank=new Map();
 function find(k){if(!parent.has(k))parent.set(k,k);let p=parent.get(k);if(p!==k){p=find(p);parent.set(k,p)}return p}
 function union(a,b){if(a&&b){a=find(a);b=find(b);if(a!==b)parent.set(b,a)}}
 const existing=id=>safe(id)&&fs.existsSync(path.join(root,'entities','song-'+id+'.json'));
 // Only explicit provider track IDs / existing stable route / unique exact catalog title+artist matches.
 for(const edition of [...editions.map(e=>({...e,charts:(e.charts??[]).filter(c=>!c.weeklyReference&&c.kind!=='weekly')})),...archiveEditions])for(const chart of edition.charts??[]){
  const counts=new Map();for(const r of chart.rows??[]){const k=titleKey(r.title,r.artist);counts.set(k,(counts.get(k)??0)+1)}
  for(const r of chart.rows??[]){
   if(!Number.isInteger(r.rank)||r.rank<1||!r.title||!r.artist)continue;const key=chartKey(edition.date,chart.name,r.rank),entry='c:'+key,sid=existing(r.sid)?'s:'+r.sid:null,provider=r.platform_track_id?chart.name+'|'+r.platform_track_id:(r.videoId?'YouTube Music KR|'+r.videoId:providerId(r.url));let exactRoutes=provider?[...(catalogByProvider.get(provider)??[])]:[];
   const rawRoute=String(r.siteTrackRoute??'').replace(/^https:\/\/zzl120111\.github\.io\/trackline\//,'');if(routeKeys.has(rawRoute)&&!exactRoutes.includes(rawRoute))exactRoutes.push(rawRoute);
   let evidence=exactRoutes.length?'platform-id or verified track route':null;
   // Song-level relationship, not a claim about the audio edition. Require one unique exact
   // title + independently resolved artist; exclude duplicate same-credit rows in one chart.
   if(sid&&!exactRoutes.length&&counts.get(titleKey(r.title,r.artist))===1&&artistId(r.title,r.artist)){const candidates=[...(catalogByTitle.get(titleKey(r.title,r.artist))??[])];if(candidates.length===1){exactRoutes=candidates;evidence='unique exact title + verified artist; edition not asserted'}}
   const rec={date:edition.date,weekEnd:chart.weeklyReference?chart.periodEnd??chart.chartDate:undefined,weeklyReferenceSource:chart.weeklyReference?!!chart.archiveReference:undefined,archiveOnly:!!chart.archiveOnly,platform:chart.name,rank:r.rank,title:r.title,artist:r.artist,mode:chart.weeklyReference?'weekly':chart.provisionalActual?'provisional':chart.referenceOnly?'reference':'formal',period:chart.weeklyReference?(chart.periodStart??'')+' — '+(chart.periodEnd??''):(chart.referenceOnly||chart.provisionalActual||chart.name==='FLO')?String(chart.period??chart.chartDate??edition.date).slice(0,110):(chart.chartDate??edition.date),sourceKey:crypto.createHash('sha1').update(String(chart.source??'')).digest('hex').slice(0,10),sid:sid?r.sid:undefined,digitalIndex:r.digitalIndex,views:r.views,lastWeek:r.lastWeek,weeks:r.weeks,delta:!chart.referenceOnly&&Number.isInteger(r.delta)?r.delta:undefined,route:evidence&&exactRoutes.length===1?exactRoutes[0]:null};
   rows.push({entry,row:rec,sid,provider,exactRoutes});
   if(rec.mode==='weekly'&&rec.weekEnd)weeklyByRank.set(rec.platform+'|'+rec.weekEnd+'|'+rec.rank,{entry,row:rec});
   find(entry);if(sid)union(entry,sid);if(provider)union(entry,'p:'+provider);for(const u of exactRoutes)union(entry,routeKeys.get(u));
   for(const id of people(r.title,r.artist)){if(!profiles.has(id))profiles.set(id,[]);profiles.get(id).push(rec)}
   // Prefer real release track page only when there is a unique proven candidate,
   // otherwise keep the selected song entity, or exact source entry as a last resort.
   if(edition.date===latest.date&&!chart.archiveOnly&&exactRoutes.length===1){links[key]={url:exactRoutes[0],basis:evidence}}
  }
 }
 // Bridge official adjacent weekly rankings only where the platform's reported previous
 // rank explicitly identifies a row with the exact same title and artist. Do not infer
 // matching studio editions or merge duplicate names merely from their text.
 for(const {entry,row:r} of weeklyByRank.values()){
  if(r.weeklyReferenceSource||!Number.isInteger(r.lastWeek)||r.lastWeek<1||r.lastWeek>100||!r.weekEnd)continue;
  const prevDate=new Date(Date.parse(r.weekEnd+'T00:00:00Z')-7*86400000).toISOString().slice(0,10);
  const prev=weeklyByRank.get(r.platform+'|'+prevDate+'|'+r.lastWeek);
  if(!prev||prev.row.weeklyReferenceSource)continue;
  if(norm(prev.row.title)!==norm(r.title)||norm(prev.row.artist)!==norm(r.artist))continue;
  if(Number.isInteger(r.weeks)&&Number.isInteger(prev.row.weeks)&&r.weeks!==prev.row.weeks+1)continue;
  union(entry,prev.entry);
 }
 // Existing song entity historical provider links bridge distinct source-row SIDs only with exact provider IDs.
 for(const f of fs.readdirSync(path.join(root,'entities'))){if(!/^song-[a-z0-9-]+\.json$/.test(f))continue;const id=f.slice(5,-5),s='s:'+id;if(!parent.has(s))continue;const x=read(root,'entities/'+f);for(const rr of x.ranks??[]){const p=providerId(rr.trackUrl??rr.url);if(p&&parent.has('p:'+p))union(s,'p:'+p)}}
 const groups=new Map();
 for(const r of rows){const k=find(r.entry);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r.row)}
 const folder=path.join(root,'chart-profile');fs.mkdirSync(folder,{recursive:true});for(const f of ['artists','groups','access'])fs.mkdirSync(path.join(folder,f),{recursive:true});
 const write=(f,d)=>fs.writeFileSync(path.join(folder,f),JSON.stringify(d)+'\n');
 const periodsFor=list=>Object.fromEntries([...new Set(list.filter(r=>r.mode==='weekly').map(r=>r.platform))].map(p=>[p,weeklyDates[p]]));
 for(const [id,list] of profiles)write('artists/'+id+'.json',{kind:'artist',date:latest.date,dates,weeklyDates:periodsFor(list),weeklyCompletePeriods:Object.fromEntries(Object.keys(periodsFor(list)).map(p=>[p,weeklyCompletePeriods[p]??[]])),rows:list});
 for(const [rootKey,list] of groups){const hash=keyfile(rootKey);write('groups/'+hash+'.json',{kind:'song',date:latest.date,dates,weeklyDates:periodsFor(list),weeklyCompletePeriods:Object.fromEntries(Object.keys(periodsFor(list)).map(p=>[p,weeklyCompletePeriods[p]??[]])),rows:list});}
 const needEntry=new Set(rows.filter(r=>!r.sid).map(r=>r.entry));
 for(const k of parent.keys()){if(k.startsWith('p:')||k.startsWith('c:')&&!needEntry.has(k))continue;const rootKey=find(k);write('access/'+keyfile(k)+'.json',{group:keyfile(rootKey)});}
 // Only current chart table routes are needed by the primary listing; no duplicate row data.
 fs.writeFileSync(path.join(root,'chart-routes.js'),'window.TracklineChartRoutes='+JSON.stringify({date:latest.date,links})+';\n');
 return {date:latest.date,days:editions.length,rows:rows.length,artists:profiles.size,groups:groups.size,releaseRoutes:Object.keys(links).length};
}
module.exports={build,keyfile,providerId};
if(require.main===module)console.log(build(process.argv[2]??process.cwd()));
