'use strict';
// Usage: node generate... BEFORE.js AFTER.js destination-dir 20261231T154000Z
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {existingArtistPage,obj,schema,maxBytes,buckets,own,state,parseCanonical,validate,equal}=require('./apply-catalog-metadata-overlays.cjs');
function generate(before,after){
 const a=parseCanonical(before),b=parseCanonical(after),changes=[],photoArchiveProofs=[],artistProfileInitializations=[];
 const keys=[...new Set([...Object.keys(a),...Object.keys(b)])];
 for(const k of keys)if(![...buckets,'photoArchiveProofs'].includes(k)&&!equal(state(a,k),state(b,k)))throw Error('Unexpected top-level difference: '+k);
 for(const bucket of buckets){
  const aa=a[bucket],bb=b[bucket];
  for(const id of [...new Set([...Object.keys(aa),...Object.keys(bb)])].sort()){
   if(!own(bb,id))throw Error('Profile deletion not permitted: '+bucket+'/'+id);
   if(!own(aa,id)){
    if(bucket!=='artists'||!obj(bb[id])||!existingArtistPage(path.dirname(path.resolve(after)),id))throw Error('Profile addition not permitted without existing artist HTML page: '+bucket+'/'+id);
    artistProfileInitializations.push({id,old:{present:false},new:{present:true,value:bb[id]}});
    continue;
   }
   for(const field of [...new Set([...Object.keys(aa[id]),...Object.keys(bb[id])])].sort()){
    const old=state(aa[id],field),next=state(bb[id],field);if(equal(old,next))continue;
    if(!next.present)throw Error('Profile field deletion not permitted: '+bucket+'/'+id+'/'+field);
    changes.push({bucket,id,field,old,new:next});
   }
  }
 }
 const pp=a.photoArchiveProofs||{},qq=b.photoArchiveProofs||{};
 for(const key of [...new Set([...Object.keys(pp),...Object.keys(qq)])].sort()){
  const old=state(pp,key),next=state(qq,key);if(equal(old,next))continue;
  if(old.present||!next.present)throw Error('Proof replacement/deletion not permitted: '+key);
  photoArchiveProofs.push({key,old,new:next});
 }
 return {changes,photoArchiveProofs,artistProfileInitializations};
}
function write(before,after,out,stamp){
 if(!/^\d{8}T\d{6}Z$/.test(stamp))throw Error('Use timestamp YYYYMMDDTHHMMSSZ');
 const {changes,photoArchiveProofs,artistProfileInitializations}=generate(before,after),files=[];
 const meta={schema,createdAt:stamp,baseSha256:crypto.createHash('sha256').update(fs.readFileSync(before)).digest('hex')};
 const empty=()=>({...meta,changes:[],photoArchiveProofs:[],artistProfileInitializations:[]});
 let doc=empty(),size=Buffer.byteLength(JSON.stringify(doc))+1;
 const flush=()=>{if(doc.changes.length||doc.photoArchiveProofs.length||doc.artistProfileInitializations.length){validate(doc);files.push(JSON.stringify(doc)+'\n');doc=empty();size=Buffer.byteLength(JSON.stringify(doc))+1;}};
 for(const [key,list] of [['artistProfileInitializations',artistProfileInitializations],['changes',changes],['photoArchiveProofs',photoArchiveProofs]])for(const row of list){
  const n=Buffer.byteLength(JSON.stringify(row))+1;if(n+size>maxBytes)flush();if(n+size>maxBytes)throw Error('Single exact-field shard over limit');
  doc[key].push(row);size+=n;
 }
 flush();
 if(files.length>9999)throw Error('Too many shards');
 const paths=files.map((s,i)=>path.join(out,stamp+'-'+String(i+1).padStart(4,'0')+'.json'));
 if(paths.some(f=>fs.existsSync(f)))throw Error('Refusing to overwrite existing overlay shard');
 fs.mkdirSync(out,{recursive:true});
 files.forEach((s,i)=>fs.writeFileSync(paths[i],s,{flag:'wx'}));
 return {initialized:artistProfileInitializations.length,changes:changes.length,proofs:photoArchiveProofs.length,files:paths.map((file,i)=>({file,bytes:Buffer.byteLength(files[i]),sha256:crypto.createHash('sha256').update(files[i]).digest('hex')}))};
}
if(require.main===module)console.log(JSON.stringify(write(...process.argv.slice(2)),null,2));
module.exports={generate,write};
