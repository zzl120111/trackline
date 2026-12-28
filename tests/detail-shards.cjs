'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),{performance}=require('node:perf_hooks');
const repo=path.resolve(process.argv[2]??path.join(__dirname,'..'));
const site=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'trackline-detail-test-'));
process.on('exit',()=>fs.rmSync(site,{recursive:true,force:true}));
const {read,project,build}=require('../scripts/build-detail-shards.cjs');
for(const f of ['album.html','song.html','release.html','metadata-data.js','metadata.js','work-intro.js','release.js','entity.js'])fs.copyFileSync(path.join(repo,f),path.join(site,f));
build(site,fs.existsSync(path.join(repo,'detail-loader.js'))?path.join(repo,'detail-loader.js'):path.join(__dirname,'..','detail-loader.js'));
const raw=read(repo),groups=project(raw);
const msrc=fs.readFileSync(path.join(repo,'metadata.js'),'utf8'),wsrc=raw.workText,wrt=fs.readFileSync(path.join(site,'detail-shards/work-intro-runtime.js'),'utf8');
const e=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const out=(s,t)=>s?'<a href="'+e(s)+'">'+e(t)+'</a>':'';
const stable=s=>JSON.stringify(s);
function box(meta,intro,full=false){
 const window={TracklineMetaData:meta,TracklineWorkIntroData:intro};
 const d={querySelector:()=>null,addEventListener:()=>{}};
 const c=vm.createContext({window,document:d,location:{pathname:'/release.html'},URL,console});
 vm.runInContext(msrc,c);vm.runInContext(full?wsrc:wrt,c);
 return window;
}
const baseline=box(raw.metadata,null,true);
let loadCases=0,entityCases=0,releaseCases=0,trackCases=0,coverVariantCases=0,genreCases=0;
for(const [key,p] of groups.release){
 const file=path.join(site,'detail-shards/release',key+'.json');
 const data=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.deepEqual(data,p);
 assert.deepEqual(data.metadata.releases,raw.metadata.releases.filter(r=>r[0]===key));
 assert.deepEqual(data.intro.rows,raw.rows.filter(r=>r[0]===key));
 const local=box(data.metadata,data.intro);
 const catalogFile=path.join(repo,'releases',key+'.json');
 if(!fs.existsSync(catalogFile))continue;
 const cat=JSON.parse(fs.readFileSync(catalogFile,'utf8'));
 // Preserve same-name edition ambiguity and all metadata/track data. Compare
 // every edition's shell plus one track, with extra multi-cover and last tracks.
 for(const x of cat.releases??[]){
  const ambiguous=cat.releases.filter(r=>r.title.normalize('NFKC').toLowerCase().trim()===x.title.normalize('NFKC').toLowerCase().trim()).length>1;
  const version={release:x,ambiguous};
  assert.equal(local.TracklineMeta.release(key,x.title,null,version),baseline.TracklineMeta.release(key,x.title,null,version),'metadata '+key+' '+x.title);
  assert.equal(local.TracklineWorkIntro.release(key,x,null,0,{},e,out),baseline.TracklineWorkIntro.release(key,x,null,0,{},e,out),'intro '+key+' '+x.title);
  if(x.coverVariants?.length)coverVariantCases++;
  releaseCases++;
  const choices=[...new Set([0,(x.tracks??[]).length-1])].filter(n=>n>=0&&x.tracks[n]);
  for(const ti of choices){
   const track=x.tracks[ti],ver={...version,track};
   assert.equal(local.TracklineMeta.release(key,x.title,track.title,ver),baseline.TracklineMeta.release(key,x.title,track.title,ver),'track meta '+key+' '+track.title);
   assert.equal(local.TracklineWorkIntro.release(key,x,track,ti,{},e,out),baseline.TracklineWorkIntro.release(key,x,track,ti,{},e,out),'track intro '+key+' '+track.title);
   trackCases++;
  }
 }
}
for(const [key,p] of groups.entity){
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(site,'detail-shards/entity',key+'.json'),'utf8')),p);
 const local=box(p.metadata,p.intro),kind=key.split('-')[0],id=key.slice(kind.length+1);
 assert.equal(local.TracklineMeta.entity(kind,id),baseline.TracklineMeta.entity(kind,id));
 const file=path.join(repo,'entities',key+'.json'),x=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{title:'x',artist:'a'};
 assert.equal(local.TracklineWorkIntro.entity(kind,id,x,e,out),baseline.TracklineWorkIntro.entity(kind,id,x,e,out));
 entityCases++;
}
const empty=box({artists:{},entities:{},releases:[]},{rows:[],entities:{}});
const absentArtist='__absent__',absentEntity='__absent__';
let emptyReleaseCases=0;
for(const file of fs.readdirSync(path.join(repo,'releases'))){
 const key=file.replace(/\.json$/,'');if(!file.endsWith('.json')||groups.release.has(key))continue;
 const cat=JSON.parse(fs.readFileSync(path.join(repo,'releases',file),'utf8'));
 const x=(cat.releases??[]).find(v=>v.cover&&v.tracks?.length);if(!x)continue;
 const track=x.tracks[0],version={release:x,track};
 assert.equal(empty.TracklineMeta.release(key,x.title,track.title,version),baseline.TracklineMeta.release(key,x.title,track.title,version));
 assert.equal(empty.TracklineWorkIntro.release(key,x,track,0,{},e,out),baseline.TracklineWorkIntro.release(key,x,track,0,{},e,out));
 if(++emptyReleaseCases>=100)break;
}
assert.equal(empty.TracklineMeta.release(absentArtist,'x',null,{}),baseline.TracklineMeta.release(absentArtist,'x',null,{}));
assert.equal(empty.TracklineMeta.entity('song',absentEntity),baseline.TracklineMeta.entity('song',absentEntity));
const rec={primary:'测试',secondary:['第二'],kind:'specific-style',source:'https://example.org/genre',note:'有出处'};
assert.equal(empty.TracklineWorkIntro.genre('a','track',e,out,rec),baseline.TracklineWorkIntro.genre('a','track',e,out,rec));genreCases++;
for(const f of ['album.html','song.html','release.html']){
 const html=fs.readFileSync(path.join(site,f),'utf8');assert(!/src="[^"]*(?:metadata-data|work-intro\.js|metadata\.js|entity\.js|release\.js)(?:\?[^"]*)?"/.test(html));assert(html.includes('detail-shards/detail-entry.js'));
 assert(html.includes('credit-parts.js'));assert(html.includes('route-guard.js'));assert(html.includes('artists/catalog.js'));
}
const entry=fs.readFileSync(path.join(site,'detail-shards/detail-entry.js'),'utf8');
async function simulate(href,expectShard,failShard=false){
 const fetched=[],loaded=[],window={},location=new URL(href),host={querySelector:()=>null,append:()=>{}};
 const doc={body:{dataset:{kind:location.pathname.includes('album')?'album':'song'}},head:{append(script){
  const p=new URL(script.src).pathname.split('/').pop();loaded.push(p);
  if(p==='metadata-data.js')window.TracklineMetaData=raw.metadata;
  if(p==='work-intro.js')window.TracklineWorkIntro={};
  if(p==='metadata.js'){assert(window.TracklineMetaData||failShard);window.TracklineMeta={};}
  if(p==='work-intro-runtime.js'){assert(window.TracklineWorkIntroData||failShard);window.TracklineWorkIntro={};}
  if(['release.js','entity.js'].includes(p)){assert(window.TracklineMeta);assert(window.TracklineWorkIntro);}
  queueMicrotask(()=>script.onload());
 }},createElement:()=>({dataset:{},setAttribute:()=>{}}),querySelector:()=>host};
 const ctx=vm.createContext({window,document:doc,location,URL,URLSearchParams,Promise,fetch:async url=>{
  fetched.push(url);if(failShard)return {ok:false,status:503};const file=path.join(site,url.split('?')[0]);return {ok:true,json:async()=>JSON.parse(fs.readFileSync(file,'utf8'))};
 }});
 vm.runInContext(entry,ctx);await window.TracklineDetailReady;
 assert.equal(fetched.length,expectShard?1:0);
 assert.equal(loaded.at(-1),location.pathname.includes('release')?'release.js':'entity.js');
 assert(loaded.includes('metadata.js'));
 if(failShard){assert(loaded.includes('metadata-data.js'));assert(loaded.includes('work-intro.js'));}
 else{assert(!loaded.includes('metadata-data.js'));assert(loaded.includes('work-intro-runtime.js'));}
 loadCases++;
}
(async()=>{
 const rk=[...groups.release.keys()][0],ek=[...groups.entity.keys()].find(k=>k.startsWith('song-')),aid=[...groups.entity.keys()].find(k=>k.startsWith('album-'));
 await simulate('https://zzl120111.github.io/trackline/release.html?artist='+rk+'&id=0&track=0',true);
 await simulate('https://zzl120111.github.io/trackline/release.html?artist='+rk+'&id=e00000000000000000000',true,true);
 await simulate('https://zzl120111.github.io/trackline/release.html?artist=invalid-unindexed&id=0',false);
 await simulate('https://zzl120111.github.io/trackline/release.html?artist=../escape&id=0',false);
 await simulate('https://zzl120111.github.io/trackline/song.html?id='+ek.slice(5),true);
 await simulate('https://zzl120111.github.io/trackline/album.html?id='+aid.slice(6),true);
 await simulate('https://zzl120111.github.io/trackline/song.html?id=unmatched-sample-record',false);
 await simulate('https://zzl120111.github.io/trackline/song.html?id='+ek.slice(5),true,true);
 const payload=raw.metadataText+raw.workText,loaderRuntime=entry+wrt;
 const samples=[...groups.release.values()].map(p=>JSON.stringify(p)+'\n').sort((a,b)=>a.length-b.length);
 const med=samples[Math.floor(samples.length/2)],max=samples.at(-1);
 const baselineBytes=Buffer.byteLength(payload),after=Buffer.byteLength(loaderRuntime)+Buffer.byteLength(med),worst=Buffer.byteLength(loaderRuntime)+Buffer.byteLength(max);
 const gz=s=>zlib.gzipSync(s).length;
 function time(s,n){const a=performance.now();for(let i=0;i<n;i++)new vm.Script(s);return (performance.now()-a)/n;}
 const fullCompile=time(raw.metadataText+'\n'+raw.workText,12);
 const afterCompile=time('window.TracklineMetaData='+JSON.stringify(JSON.parse(med).metadata)+';window.TracklineWorkIntroData='+JSON.stringify(JSON.parse(med).intro)+';'+wrt,12);
 console.log(JSON.stringify({releaseCases,trackCases,entityCases,coverVariantCases,emptyReleaseCases,genreCases,loadCases,canonicalBytes:baselineBytes,medianBytes:after,worstBytes:worst,reductionPct:100*(1-after/baselineBytes),worstReductionPct:100*(1-worst/baselineBytes),canonicalGzip:gz(raw.metadataText)+gz(raw.workText),medianGzip:gz(entry)+gz(wrt)+gz(med),fullCompileMs:fullCompile,projectedCompileMs:afterCompile},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
