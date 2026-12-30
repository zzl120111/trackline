'use strict';
const fs=require('node:fs'),path=require('node:path');
function expandAppleGenreNote(entry){
 if(!entry?.notePattern)return entry;
 const m=/^https:\/\/music\.apple\.com\/([a-z]{2})\/(album|song)\/(?:[^/?]+\/)?(\d+)(?:\?([^#]*))?$/.exec(entry.source??'');
 if(!m||!['a','b'].includes(entry.notePattern)||entry.note!==undefined||entry.noteRef!==undefined)throw Error('Invalid exact genre note pattern');
 const t=/(?:^|&)i=(\d+)(?:&|$)/.exec(m[4]??'')?.[1]??m[3], region=m[1].toUpperCase(), album=m[3];
 const note=entry.notePattern==='a'?`Apple iTunes 精确曲目ID ${t}（${region}）与曲名匹配；primaryGenreName 仅为平台曲目分类，不作为具体编曲风格。`:`Apple iTunes 地区 ${region} 精确发行ID ${album}；盘号、曲序及曲名匹配曲目ID ${t}。primaryGenreName 仅为平台曲目分类，不推断具体编曲风格。`;
 const {notePattern,...rest}=entry;return {...rest,note};
}
function build(root){
 const raw=fs.readFileSync(path.join(root,'song-genres-data.js'),'utf8'), db=JSON.parse(raw.replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const dir=path.join(root,'genre-shards');fs.mkdirSync(dir,{recursive:true});
 const shards=new Map();
 for(const [kind,ids] of [['track',db.tracks],['song',db.songs]])for(const [id,ref] of Object.entries(ids)){
  if(!db.records[ref])throw Error('Missing genre record '+ref);
  const prefix=id.replace(/^t(?=[0-9a-f]{20}$)/,'').slice(0,2).toLowerCase(),bucket=kind+'-'+(/^[0-9a-f]{2}$/.test(prefix)?prefix:'other');
  if(!shards.has(bucket))shards.set(bucket,{});
  const entry=expandAppleGenreNote(db.records[ref]);
  if(entry.noteRef!==undefined){if(typeof db.noteTemplates?.[entry.noteRef]!=='string'||entry.note!==undefined)throw Error('Invalid shared genre note '+entry.noteRef);const {noteRef,...rest}=entry;shards.get(bucket)[id]={...rest,note:db.noteTemplates[noteRef]};}else shards.get(bucket)[id]=entry;
 }
 for(const [name,rows] of shards)fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(rows)+'\n');
 console.log('Genre shards: '+shards.size+'; '+Object.keys(db.tracks).length+' track and '+Object.keys(db.songs).length+' song mappings');
 return shards;
}
module.exports={build,expandAppleGenreNote};
