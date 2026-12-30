'use strict';
// Only omit a complete, redundant source representation from a generated
// Pages artifact. All source files and all per-track records remain in Git.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const f='song-genres-data.js';
function plan(root){
 const abs=path.resolve(root);if(path.basename(abs)!=='public'||fs.realpathSync(abs)!==abs)throw Error('Isolated public directory required');
 const filename=path.join(abs,f);if(!fs.existsSync(filename))return null;
 const raw=fs.readFileSync(filename);const db=JSON.parse(String(raw).replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const overridePath=path.join(abs,'song-genre-overrides.json');
 if(fs.existsSync(overridePath)){
  const o=JSON.parse(fs.readFileSync(overridePath,'utf8'));
  if(o.schema!=='trackline-genre-overrides.v1')throw Error('Unrecognized override representation');
  for(const [id,v] of Object.entries(o.records??{})){
   if(db.records[id]&&JSON.stringify(v)!==JSON.stringify(db.records[id]))throw Error('Genre record conflict '+id);
   db.records[id]=v;
  }
  for(const [id,v] of Object.entries(o.tracks??{})){
   if((db.tracks[id]??null)!==v.from&&db.tracks[id]!==v.to||!db.records[v.to])throw Error('Genre override mismatch '+id);
   db.tracks[id]=v.to;
  }
 }
 const expand=require('./build-genre-shards.cjs').expandAppleGenreNote;
 const visible=path.join(abs,'genre-shards');if(!fs.existsSync(visible))return null;
 const shards=new Map();
 for(const p of fs.readdirSync(visible))if(/^(track|song)-[a-z0-9]+\.json$/.test(p)){
  const kind=p.split('-')[0];for(const [id,v] of Object.entries(JSON.parse(fs.readFileSync(path.join(visible,p),'utf8')))){
   const k=kind+':'+id;if(shards.has(k))throw Error('Duplicate genre shard mapping: '+k);shards.set(k,v);
  }
 }
 let count=0;
 for(const [kind,ids] of [['track',db.tracks],['song',db.songs]])for(const [id,ref] of Object.entries(ids)){
  const expected=expand(db.records[ref]),actual=shards.get(kind+':'+id);
  if(!expected||!actual)throw Error('Missing genre record '+kind+':'+id);
  const {notePattern,noteRef,...rest}=expected;
  for(const [key,val] of Object.entries(rest))if(JSON.stringify(val)!==JSON.stringify(actual[key]))throw Error('Genre mismatch: '+kind+':'+id+'/'+key);
  if(noteRef!==undefined&&actual.note!==db.noteTemplates[noteRef])throw Error('Genre note mismatch');
  if(notePattern!==undefined)throw Error('Unexpanded genre note');
  if(Object.keys(actual).some(key=>!Object.hasOwn(rest,key)&&!(key==='note'&&(notePattern!==undefined||noteRef!==undefined))))throw Error('Unexpected genre mapping property');
  count++;
 }
 if(count!==shards.size)throw Error('Genre shard count mismatch');
 // No runtime may require the redundant canonical file. Source tests and
 // build scripts are not browser runtime; protect all other real pages.
 const refs=[];
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const x=path.join(dir,e.name), rel=path.relative(abs,x).split(path.sep).join('/');
   if(e.isSymbolicLink())continue;
   if(e.isDirectory()){if(!['assets','scripts','tests','genre-shards'].includes(rel))walk(x);continue;}
   if(rel===f||rel==='genre-source-archive.json'||/^catalog-audit.*\.json$/.test(rel)||!(/\.(js|html|json|css|svg)$/.test(rel)))continue;
   if(fs.readFileSync(x).includes(Buffer.from(f)))refs.push(rel);
  }
 }
 walk(abs);
 if(refs.length){console.log('Canonical genre file kept; runtime references:',refs);return null;}
 return {schema:'trackline-genre-source-archive.v1',path:f,bytes:raw.length,sha256:crypto.createHash('sha256').update(raw).digest('hex'),archiveSource:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/'+f,archiveOverride:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/song-genre-overrides.json',description:'The exact public track/song shard mappings retain all canonical data after verified overrides; the original canonical and override sources stay in Git.',publicRepresentation:'genre-shards/',verifiedMappings:count,originalSourceKept:true};
}
function apply(root,dryRun=false){
 const p=plan(root);if(!p)return null;
 if(!dryRun){fs.writeFileSync(path.join(root,'genre-source-archive.json'),JSON.stringify(p));fs.unlinkSync(path.join(root,f));}
 return p;
}
module.exports={plan,apply};
if(require.main===module)console.log(apply(process.argv[2],process.argv[3]==='dry-run'));
