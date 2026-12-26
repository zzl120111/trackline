'use strict';
const fs=require('node:fs'),path=require('node:path');
function apply(root){
 const override=path.join(root,'song-genre-overrides.json'),dest=path.join(root,'song-genres-data.js');if(!fs.existsSync(override))return 0;
 const data=JSON.parse(fs.readFileSync(override,'utf8'));if(data.schema!=='trackline-genre-overrides.v1')throw Error('Invalid override schema');
 const raw=fs.readFileSync(dest,'utf8'),i=raw.indexOf('='),db=JSON.parse(raw.slice(i+1).trim().replace(/;$/,''));
 let recordsAdded=0;
 for(const [id,record] of Object.entries(data.records??{})){
  if(!/^g[0-9a-f]+$/.test(id)||!record||typeof record.primary!=='string'||!record.primary.trim()||!Array.isArray(record.secondary)||record.secondary.some(x=>typeof x!=='string')||!['specific','specific-style','platform-category'].includes(record.kind)||typeof record.source!=='string'||!record.source.startsWith('https://')||typeof record.note!=='string'||!record.note.trim())throw Error('Invalid genre evidence record '+id);
  if(db.records[id]){if(JSON.stringify(db.records[id])!==JSON.stringify(record))throw Error('Genre record conflicts with base '+id);continue;}
  db.records[id]=record;recordsAdded++;
 }
 let applied=0;for(const [id,c] of Object.entries(data.tracks??{})){
  if(!/^t[0-9a-f]{20}$/.test(id)||!c||!/^g[0-9a-f]+$/.test(c.to)||!db.records[c.to])throw Error('Invalid genre override '+id);
  const target=db.records[c.to],prior=db.tracks[id]??null;if(prior===c.to)continue;
  if(prior!==c.from)throw Error('Genre override base mismatch '+id);
  if(!['specific','specific-style','platform-category'].includes(target.kind??'specific')||typeof target.source!=='string'||!target.source.startsWith('https://'))throw Error('Genre override not concrete or sourced '+id);
  if(target.kind==='platform-category'&&prior!==null&&db.records[prior]?.kind!=='platform-category')throw Error('Do not downgrade concrete genre '+id);
  db.tracks[id]=c.to;applied++;
 }
 if(applied||recordsAdded)fs.writeFileSync(dest,raw.slice(0,i+1)+JSON.stringify(db)+';\n');return applied
}
module.exports={apply};
