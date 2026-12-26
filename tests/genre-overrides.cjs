'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{test}=require('node:test'),a=require('node:assert/strict'),{apply}=require('../scripts/apply-genre-overrides.cjs');
test('verified genre sidecar adds exact mapped positions without losing old data and applies only once',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'trackline-genre-'));try{
  for(const f of ['song-genres-data.js','song-genre-overrides.json'])fs.copyFileSync(f,path.join(root,f));
  const read=()=>JSON.parse(fs.readFileSync(path.join(root,'song-genres-data.js'),'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
  const before=read(),o=JSON.parse(fs.readFileSync('song-genre-overrides.json','utf8'));a.equal(apply(root),Object.keys(o.tracks).length);
  const after=read();a.deepEqual(after.records,before.records);a.deepEqual(after.songs,before.songs);
  for(const [k,v] of Object.entries(before.tracks))a.equal(after.tracks[k],o.tracks[k]?.to??v);
  for(const [k,c] of Object.entries(o.tracks))a.equal(after.tracks[k],c.to);a.equal(apply(root),0)
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
