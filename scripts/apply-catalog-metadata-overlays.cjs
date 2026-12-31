'use strict';
// No evaluation of source JS: only the canonical JSON assignment is accepted.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {isDeepStrictEqual:equal}=require('node:util');
const schema='trackline-catalog-metadata-overlay.v1',filename=/^\d{8}T\d{6}Z(?:-\d{4})?\.json$/,maxBytes=6*1024*1024;
const buckets=['artists','entities'];
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safe=k=>typeof k==='string'&&k.length>0&&k.length<=1024&&!['__proto__','constructor','prototype'].includes(k)&&!/[\x00-\x1f]/.test(k);
const artistId=id=>safe(id)&&/^[A-Za-z0-9_-]+$/.test(id)&&id.length<=200;
function existingArtistPage(root,id){
 if(!root||!artistId(id))return false;
 try{const r=fs.realpathSync(root),dir=path.join(r,'artists'),f=path.join(dir,id+'.html');
  return !fs.lstatSync(dir).isSymbolicLink()&&fs.realpathSync(dir)===dir&&fs.lstatSync(f).isFile()&&!fs.lstatSync(f).isSymbolicLink()&&fs.realpathSync(f)===f&&fs.statSync(f).size>0;
 }catch{return false;}
}
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const state=(x,k)=>own(x,k)?{present:true,value:x[k]}:{present:false};
function parseCanonical(file){
 const s=fs.readFileSync(file,'utf8');
 const m=s.match(/^\s*window\.TracklineMetaData\s*=\s*([\s\S]+?)\s*;?\s*$/);
 if(!m)throw Error('Invalid canonical assignment: '+file);
 const d=JSON.parse(m[1]);if(!obj(d)||!buckets.every(k=>obj(d[k]))||(own(d,'photoArchiveProofs')&&!obj(d.photoArchiveProofs)))throw Error('Invalid canonical schema');
 return d;
}
function validState(s){
 return obj(s)&& typeof s.present==='boolean' && (s.present? Object.keys(s).length===2&&own(s,'value'):Object.keys(s).length===1);
}
function validate(doc){
 if(!obj(doc)||doc.schema!==schema||!Array.isArray(doc.changes)||!Array.isArray(doc.photoArchiveProofs)||Object.keys(doc).some(k=>!['schema','changes','photoArchiveProofs','createdAt','baseSha256','batch','artistProfileInitializations'].includes(k)))throw Error('Invalid overlay document');
 if(own(doc,'artistProfileInitializations')&&!Array.isArray(doc.artistProfileInitializations))throw Error('Invalid artist profile initializations');
 const initialized=new Set(),seen=new Set();
 for(const c of doc.artistProfileInitializations||[]){
  if(!obj(c)||Object.keys(c).length!==3||!artistId(c.id)||!validState(c.old)||c.old.present||!validState(c.new)||!c.new.present||!obj(c.new.value)||Object.keys(c.new.value).some(k=>!safe(k)))throw Error('Invalid artist profile initialization');
  if(initialized.has(c.id))throw Error('Duplicate artist profile initialization');
  initialized.add(c.id);
 }
 for(const c of doc.changes){
  if(!obj(c)||Object.keys(c).length!==5||!buckets.includes(c.bucket)||!safe(c.id)||!safe(c.field)||!validState(c.old)||!validState(c.new)||!c.new.present||equal(c.old,c.new))throw Error('Invalid profile field change (deletes prohibited)');
  if(c.bucket==='artists'&&initialized.has(c.id))throw Error('Initialization overlaps field change in same shard');
  const key=JSON.stringify([c.bucket,c.id,c.field]);if(seen.has(key))throw Error('Duplicate profile field in overlay');seen.add(key);
 }
 for(const c of doc.photoArchiveProofs){
  if(!obj(c)||Object.keys(c).length!==3||!/^[a-f0-9]{64}$/.test(c.key)||!validState(c.old)||c.old.present||!validState(c.new)||!c.new.present||!Array.isArray(c.new.value))throw Error('Invalid photo archive proof addition');
  if(seen.has(c.key))throw Error('Duplicate proof key in overlay');seen.add(c.key);
 }
 return doc;
}
function applyOverlay(d,doc,label='overlay',root=null){
 validate(doc);const r={file:label,applied:0,already:0,conflicts:[]};
 const conflict=(key,kind,current,expected,desired)=>r.conflicts.push({key,kind,current:digest(current),expected:digest(expected),desired:digest(desired)});
 const put=(target,key,c,desc)=>{
  const current=state(target,key);
  if(equal(current,c.new)){r.already++;return}
  if(!equal(current,c.old)){conflict(desc,'value-mismatch',current,c.old,c.new);return}
  Object.defineProperty(target,key,{value:c.new.value,writable:true,enumerable:true,configurable:true});r.applied++;
 };
 for(const c of doc.artistProfileInitializations||[]){
  const desc=['artists',c.id];
  if(!existingArtistPage(root,c.id)){conflict(desc,'artist-page-missing',state(d.artists,c.id),c.old,c.new);continue}
  put(d.artists,c.id,c,desc);
 }
 for(const c of doc.changes){
  const container=d[c.bucket],desc=[c.bucket,c.id,c.field];
  if(!own(container,c.id)||!obj(container[c.id])){conflict(desc,'profile-missing',{present:false},c.old,c.new);continue}
  put(container[c.id],c.field,c,desc);
 }
 for(const c of doc.photoArchiveProofs){
  if(!own(d,'photoArchiveProofs'))d.photoArchiveProofs={};
  put(d.photoArchiveProofs,c.key,c,['photoArchiveProofs',c.key]);
 }
 return r;
}
function readOverlayFiles(root){
 const r=fs.realpathSync(root),dir=path.join(r,'catalog-metadata-overlays');if(!fs.existsSync(dir))return {r,dir,files:[]};
 if(fs.lstatSync(dir).isSymbolicLink()||fs.realpathSync(dir)!==dir)throw Error('Unsafe overlay directory');
 const files=fs.readdirSync(dir).sort().map(name=>{
  if(!filename.test(name))throw Error('Unexpected overlay filename '+name);
  const file=path.join(dir,name),s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.size>maxBytes)throw Error('Unsafe/oversize overlay '+name);
  return {name,file,doc:validate(JSON.parse(fs.readFileSync(file,'utf8')))};
 });
 return {r,dir,files};
}
function run(root,mode='local'){
 if(!['local','publish'].includes(mode))throw Error('Bad mode');
 const {r,dir,files}=readOverlayFiles(root);
 if(mode==='publish'&&path.basename(r)!=='public')throw Error('Publish cleanup requires isolated public copy');
 if(!files.length)return {files:[],applied:0,already:0,conflicts:[]};
 const target=path.join(r,'metadata-data.js');if(fs.lstatSync(target).isSymbolicLink()||fs.realpathSync(target)!==target)throw Error('Unsafe metadata target');
 const d=parseCanonical(target),audit={files:[],applied:0,already:0,conflicts:[]};
 for(const f of files){const x=applyOverlay(d,f.doc,f.name,r);audit.files.push(x);audit.applied+=x.applied;audit.already+=x.already;audit.conflicts.push(...x.conflicts.map(c=>({...c,file:f.name})))}
 // Do not publish a partial overlay or mutate baseline if any conflict.
 if(audit.conflicts.length)return audit;
 if(audit.applied){
  const tmp=path.join(r,'.metadata-data-overlay-'+process.pid+'.tmp');
  fs.writeFileSync(tmp,'window.TracklineMetaData='+JSON.stringify(d)+';\n',{flag:'wx'});
  fs.renameSync(tmp,target);
 }
 // Only remove validated staging copies to keep previous assets and proof values private to source.
 if(mode==='publish'){for(const f of files)fs.unlinkSync(f.file);fs.rmdirSync(dir);}
 return audit;
}
if(require.main===module){const a=run(process.argv[2]||'.',process.argv[3]||'local');console.log(JSON.stringify(a,null,2));if(a.conflicts.length){console.error('Metadata overlay conflict; unchanged canonical staging content; build aborted.');process.exitCode=1;}}
module.exports={existingArtistPage,artistId,schema,filename,maxBytes,buckets,own,obj,safe,state,parseCanonical,validate,applyOverlay,run,equal};
