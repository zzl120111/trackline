'use strict';
// Build-only projections for exact detail pages. The canonical datasets and
// authored HTML remain unchanged in the repository; only Pages output is patched.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const asJson=s=>JSON.parse(s.trim().replace(/;$/,''));
function read(root){
 const metadataText=fs.readFileSync(path.join(root,'metadata-data.js'),'utf8');
 const workText=fs.readFileSync(path.join(root,'work-intro.js'),'utf8');
 const metadata=asJson(metadataText.slice(metadataText.indexOf('=')+1));
 const anchor='const rows=',split=', entities=',tail=';\nconst norm=';
 const start=workText.indexOf(anchor),mid=workText.indexOf(split,start+anchor.length),end=workText.indexOf(tail,mid+split.length);
 if(start<0||mid<0||end<0)throw Error('Unexpected work-intro declarations');
 const rows=asJson(workText.slice(start+anchor.length,mid));
 const entities=asJson(workText.slice(mid+split.length,end));
 if(!metadata.artists||!metadata.entities||!Array.isArray(metadata.releases)||!Array.isArray(rows)||!entities)throw Error('Unexpected detail metadata schema');
 const runtime=workText.slice(0,start)+'const {rows=[],entities={}}=window.TracklineWorkIntroData??{}'+workText.slice(end);
 return {metadata,rows,entities,runtime,metadataText,workText};
}
const make=key=>({schema:'trackline-detail-shard.v1',key,metadata:{artists:{},entities:{},releases:[]},intro:{rows:[],entities:{}}});
function project(raw){
 const release=new Map(),entity=new Map();
 const get=(m,k)=>{if(!m.has(k))m.set(k,make(k));return m.get(k)};
 const rkey=k=>typeof k==='string'&&/^[a-z0-9-]{1,128}$/.test(k);
 const ekey=k=>typeof k==='string'&&/^(?:song|album)-[a-z0-9-]{1,128}$/.test(k);
 for(const row of raw.metadata.releases){if(!Array.isArray(row)||!rkey(row[0]))throw Error('Invalid release metadata key');get(release,row[0]).metadata.releases.push(row);}
 for(const row of raw.rows){if(!Array.isArray(row)||!rkey(row[0]))throw Error('Invalid intro key');get(release,row[0]).intro.rows.push(row);}
 for(const [key,record] of Object.entries(raw.metadata.entities)){
  if(!ekey(key))throw Error('Unexpected entity metadata key '+key);
  get(entity,key).metadata.entities[key]=record;
 }
 for(const [key,record] of Object.entries(raw.entities)){
  if(!ekey(key))throw Error('Unexpected intro entity key '+key);
  get(entity,key).intro.entities[key]=record;
 }
 return {release,entity};
}
// Detail pages currently contain covers and textual metadata, never artist portraits.
// Keep the full canonical runtime and data. A photo-bearing future detail record disables
// this build-time optimization instead of omitting any potentially renderable photo.
function detailRuntime(metadata,source){
 const records=[...Object.values(metadata.entities??{}),...(metadata.releases??[]).map(row=>row[3])];
 if(records.some(x=>x&&typeof x==='object'&&(Object.hasOwn(x,'photo')||Object.hasOwn(x,'photos'))))return null;
 const start='  function photoItem(p){',end='  // Dates, not ingestion order, determine gallery order; unknown dates are last.';
 const a=source.indexOf(start),b=source.indexOf(end,a);
 if(a<0||b<=a||source.indexOf(start,a+start.length)>=0||source.indexOf(end,b+end.length)>=0)return null;
 const slim=source.slice(0,a)+'  function photoItem(){return \'\';} // No artist-photo records in validated detail shards.\n'+source.slice(b);
 new vm.Script(slim);return slim;
}
function build(root,loaderPath=path.join(__dirname,'..','detail-loader.js')){
 const raw=read(root),groups=project(raw),out=path.join(root,'detail-shards');fs.mkdirSync(out,{recursive:true});
 const loader=fs.readFileSync(loaderPath,'utf8');
 const coverVersion=require('./verified-covers.cjs').integrate(root,groups,make);
 const version=digest(coverVersion+raw.metadataText+raw.workText+loader+fs.readFileSync(__filename,'utf8')+['metadata.js','release.js','entity.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('')).slice(0,20);
 const sizes={release:[],entity:[]},manifest={version,release:{},entity:{},metadataRuntime:'metadata.js'};
 const slim=detailRuntime(raw.metadata,fs.readFileSync(path.join(root,'metadata.js'),'utf8'));
 if(slim!==null){manifest.metadataRuntime='detail-shards/metadata-detail-runtime.js';fs.writeFileSync(path.join(out,'metadata-detail-runtime.js'),slim);}
 fs.writeFileSync(path.join(out,'work-intro-runtime.js'),raw.runtime);
 for(const [kind,map] of Object.entries(groups)){
  const dir=path.join(out,kind);fs.mkdirSync(dir,{recursive:true});
  for(const [key,p] of map){
   const content=JSON.stringify(p)+'\n';fs.writeFileSync(path.join(dir,key+'.json'),content);
   sizes[kind].push(Buffer.byteLength(content));manifest[kind][key]=1;
  }
 }
 const entry='window.TracklineDetailConfig='+JSON.stringify(manifest)+';\n'+loader;
 fs.writeFileSync(path.join(out,'detail-entry.js'),entry);
 const bytes={loader:Buffer.byteLength(entry),runtime:Buffer.byteLength(raw.runtime),canonical:Buffer.byteLength(raw.metadataText)+Buffer.byteLength(raw.workText),metadataRuntime:Buffer.byteLength(slim??fs.readFileSync(path.join(root,'metadata.js'),'utf8')),fullMetadataRuntime:fs.statSync(path.join(root,'metadata.js')).size};
 for(const file of ['album.html','song.html','release.html']){
  const f=path.join(root,file);let html=fs.readFileSync(f,'utf8');
  // Preserve ordering of catalog, route, collaboration and presentation scripts.
  const scripts=/<script\b[^>]*\bsrc=(["'])([^"']+)\1[^>]*><\/script>/gi;
  let removed=0,main=0;
  html=html.replace(scripts,(tag,_quote,url)=>{
   const name=url.split('?')[0].split('/').pop();
   if(['metadata-data.js','metadata.js','work-intro.js'].includes(name)){removed++;return '';}
   if(name===(file==='release.html'?'release.js':'entity.js')){main++;
    return '<script defer src="detail-shards/detail-entry.js?v='+version+'"></script>';
   }
   return tag;
  });
  if(removed!==3||main!==1)throw Error('Unexpected detail script configuration '+file);
  const pre=[manifest.metadataRuntime,'detail-shards/work-intro-runtime.js',file==='release.html'?'release.js':'entity.js']
   .map(src=>'<link rel="preload" as="script" href="'+src+'?v='+version+'">').join('');
  html=html.replace('</head>',pre+'</head>');fs.writeFileSync(f,html);
 }
 const summary=s=>({files:s.length,bytes:s.reduce((a,b)=>a+b,0),median:s.sort((a,b)=>a-b)[Math.floor(s.length/2)]??0,max:Math.max(0,...s)});
 return {version,bytes,release:summary(sizes.release),entity:summary(sizes.entity)};
}
module.exports={read,project,build,detailRuntime};
if(require.main===module)console.log('Detail page metadata shards:',build(process.argv[2]??process.cwd()));
