'use strict';
// Generated detail-entry.js injects the exact build index above this bootstrap.
// All canonical files are retained; a missing expected shard uses those as fallback.
(()=> {
 const cfg=window.TracklineDetailConfig;if(!cfg)return;
 const q=new URLSearchParams(location.search),page=location.pathname.split('/').pop();
 const release=page==='release.html',kind=document.body.dataset.kind??'';
 const key=release?(q.get('artist')??''):(kind+'-'+(q.get('id')??''));
 const valid=release?/^[a-z0-9-]{1,128}$/.test(key):['song','album'].includes(kind)&&/^(?:[a-f0-9]{12,40}|[a-z0-9]+(?:-[a-z0-9]+)+)$/.test(q.get('id')??'')&&key.length<=136;
 const known=valid&&Object.hasOwn(release?cfg.release:cfg.entity,key);
 const empty=()=>({metadata:{artists:{},entities:{},releases:[]},intro:{rows:[],entities:{}}});
 const path=release?'release':'entity';
 const version='?v='+encodeURIComponent(cfg.version);
 const load=file=>new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=new URL(file,location.href).href;
  script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error('Unable to load '+file));document.head.append(script);
 });
 const warn=()=>{
  const host=document.querySelector('main');if(!host||host.querySelector('[data-detail-recovery]'))return;
  const node=document.createElement('p');node.className='muted';node.dataset.detailRecovery='true';
  node.setAttribute('role','status');node.textContent='部分资料暂时无法读取，请稍后刷新重试。';
  host.append(node);
 };
 async function core(){
  if(!known){ // Unknown/absent keys have no exact metadata records.
   const d=empty();window.TracklineMetaData=d.metadata;window.TracklineWorkIntroData=d.intro;
  }else{
   try{
    const response=await fetch('detail-shards/'+path+'/'+encodeURIComponent(key)+'.json'+version,{cache:'no-cache'});
    if(!response.ok)throw new Error('detail shard '+response.status);
    const d=await response.json();
    if(d.schema!=='trackline-detail-shard.v1'||d.key!==key||!d.metadata||!d.intro||!Array.isArray(d.metadata.releases)||!Array.isArray(d.intro.rows))throw new Error('Invalid detail shard');
    window.TracklineMetaData=d.metadata;window.TracklineWorkIntroData=d.intro;
   }catch{
    // Keep the old complete renderer if a CDN/cache or malformed-shard error occurs.
    await Promise.allSettled([load('metadata-data.js'+version),load('work-intro.js'+version)]);
    if(!window.TracklineMetaData||!window.TracklineWorkIntro)warn();
   }
  }
  const runtime=[];
  if(!window.TracklineMeta)runtime.push(load('metadata.js'+version));
  if(!window.TracklineWorkIntro)runtime.push(load('detail-shards/work-intro-runtime.js'+version));
  const result=await Promise.allSettled(runtime);
  if(result.some(x=>x.status==='rejected'))warn();
  await load((release?'release.js':'entity.js')+version);
 }
 window.TracklineDetailReady=core().catch(warn);
})();
