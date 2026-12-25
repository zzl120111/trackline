'use strict';
const fs=require('node:fs'),path=require('node:path');
function build(root){
 const raw=fs.readFileSync(path.join(root,'song-genres-data.js'),'utf8'), db=JSON.parse(raw.replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const dir=path.join(root,'genre-shards');fs.mkdirSync(dir,{recursive:true});
 const shards=new Map();
 for(const [kind,ids] of [['track',db.tracks],['song',db.songs]])for(const [id,ref] of Object.entries(ids)){
  if(!db.records[ref])throw Error('Missing genre record '+ref);
  const prefix=id.replace(/^t(?=[0-9a-f]{20}$)/,'').slice(0,2).toLowerCase(),bucket=kind+'-'+(/^[0-9a-f]{2}$/.test(prefix)?prefix:'other');
  if(!shards.has(bucket))shards.set(bucket,{});
  const entry=db.records[ref];
  if(entry.noteRef!==undefined){if(typeof db.noteTemplates?.[entry.noteRef]!=='string'||entry.note!==undefined)throw Error('Invalid shared genre note '+entry.noteRef);const {noteRef,...rest}=entry;shards.get(bucket)[id]={...rest,note:db.noteTemplates[noteRef]};}else shards.get(bucket)[id]=entry;
 }
 for(const [name,rows] of shards)fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(rows)+'\n');
 console.log('Genre shards: '+shards.size+'; '+Object.keys(db.tracks).length+' track and '+Object.keys(db.songs).length+' song mappings');
 return shards;
}
module.exports={build};
