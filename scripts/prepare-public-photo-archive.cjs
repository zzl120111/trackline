'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const safeRel=/^assets\/artist-photos\/[A-Za-z0-9_.%+-]+$/;
const hidden=p=>p && (p.qualityExcluded===true||p.identityExcluded===true||p.rightsExcluded===true||p.nonOriginalDerivative===true);
const walk=(root,base=root)=>{
 let out=[];
 for(const e of fs.readdirSync(base,{withFileTypes:true})){
  const f=path.join(base,e.name);
  if(e.isSymbolicLink())continue;
  if(e.isDirectory())out.push(...walk(root,f));
  else if(e.isFile())out.push(f);
 }
 return out;
};
function plan(root){
 const abs=path.resolve(root);
 if(path.basename(abs)!=='public'||fs.realpathSync(abs)!==abs)throw Error('Require isolated Pages public directory');
 const p=path.join(abs,'assets','artist-photos');
 if(fs.realpathSync(p)!==p)throw Error('Refuse symlink or non-isolated photo directory');
 const canon=path.join(abs,'metadata-data.js'),s=fs.readFileSync(canon,'utf8');
 const m=JSON.parse(s.slice(s.indexOf('=')+1).trim().replace(/;$/,''));
 const possible=new Map(),runtimeRefs=new Set();
 for(const [id,v] of Object.entries(m.artists||{})){
  for(const ph of [v.photo,...(v.photos||[]),...(v.groupContextPhotos||[])]){
   if(!ph||typeof ph.localPath!=='string'||!safeRel.test(ph.localPath))continue;
   const k=ph.localPath,arr=possible.get(k)||[];
   arr.push({id,hidden:hidden(ph)});
   possible.set(k,arr);
  }
 }
 for(const f of walk(abs)){
  const rel=path.relative(abs,f).split(path.sep).join('/');
  if(rel==='metadata-data.js'||rel.startsWith('assets/')||rel.startsWith('tests/')||rel.startsWith('scripts/')||/^catalog-audit[^/]+\.json$/.test(rel)||rel==='gallery-archive-manifest.json')continue;
  if(!/\.(html|js|json|css|md|svg)$/i.test(rel))continue;
  const text=fs.readFileSync(f,'utf8');
  for(const match of text.matchAll(/assets\/artist-photos\/[A-Za-z0-9_.%+-]+/g))runtimeRefs.add(match[0]);
 }
 const entries=[];
 for(const [rel,associations] of possible){
  if(!associations.length||!associations.every(v=>v.hidden)||runtimeRefs.has(rel))continue;
  const f=path.join(abs,rel);
  if(!fs.existsSync(f)||fs.lstatSync(f).isSymbolicLink()||!fs.statSync(f).isFile())continue;
  const bytes=fs.readFileSync(f);entries.push({path:rel,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),archiveSource:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/'+rel});
 }
 entries.sort((a,b)=>a.path.localeCompare(b.path));
 return {schema:'trackline-gallery-source-archive.v1',description:'Only files explicitly excluded from every gallery association and not directly linked by public runtime are omitted from the Pages copy. All source archive files and all catalog associations remain in the GitHub source repository; public active galleries and all catalog/artist/song/edition routes unchanged.',entries,removedBytes:entries.reduce((s,x)=>s+x.bytes,0)};
}
function apply(root,opts={}){
 const info=plan(root);
 if(opts.dryRun)return info;
 for(const e of info.entries)fs.unlinkSync(path.join(root,e.path));
 fs.writeFileSync(path.join(root,'gallery-archive-manifest.json'),JSON.stringify(info));
 return info;
}
function measure(root){
 const files=walk(root);return files.reduce((sum,f)=>sum+fs.statSync(f).size,0);
}
if(require.main===module){
 const root=process.argv[2],cmd=process.argv[3]||'apply';
 if(cmd==='measure'){
  console.log('Lossless complete public metadata packing:',require('./pack-public-metadata.cjs').apply(root));
  console.log('Optimized entry requests:',require('./fast-entry-assets.cjs').apply(root));
  const bytes=measure(root);
  console.log('Trackline actual published bytes:',bytes);
  if(bytes>1000000000)throw Error('Pages 1 GB hard limit: leave current public deploy untouched; do not delete catalog data');
 } else{
  const p=apply(root,{dryRun:cmd==='dry-run'});
  console.log('Explicitly hidden archival photos kept in source only:',p.entries.length,'bytes omitted from public copy:',p.removedBytes);
  if(cmd==='apply'){const a=require('./prepare-public-audit-archive.cjs').apply(root);console.log('Historical source-only audit files:',a.entries.length,'bytes omitted from Pages duplicate:',a.removedBytes,'references kept:',a.kept.length);}
 }
}
module.exports={plan,apply,measure};
