'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{test}=require('node:test'),a=require('node:assert/strict'),{apply}=require('../scripts/apply-genre-overrides.cjs');
test('verified genre sidecar adds exact mapped positions without losing old data and applies only once',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'trackline-genre-'));try{
  for(const f of ['song-genres-data.js','song-genre-overrides.json'])fs.copyFileSync(f,path.join(root,f));
  const read=()=>JSON.parse(fs.readFileSync(path.join(root,'song-genres-data.js'),'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
  const before=read(),o=JSON.parse(fs.readFileSync('song-genre-overrides.json','utf8'));a.equal(apply(root),Object.keys(o.tracks).length);
  const after=read();a.deepEqual(after.records,{...before.records,...o.records});a.deepEqual(after.songs,before.songs);
  for(const [k,v] of Object.entries(before.tracks))a.equal(after.tracks[k],o.tracks[k]?.to??v);
  for(const [k,c] of Object.entries(o.tracks))a.equal(after.tracks[k],c.to);a.equal(apply(root),0)
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('wide source classification is separate and cannot overwrite a concrete genre',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'trackline-genre-wide-'));try{
  const rid='g112233',oid='g445566',tid='t01234567890123456789',empty='t11234567890123456789';
  const specific={primary:'合成器流行',secondary:[],kind:'specific',source:'https://example.com/official',note:'具体风格'};
  const wide={primary:'流行',secondary:[],kind:'platform-category',source:'https://example.com/official',note:'来源宽类'};
  const data={records:{[rid]:specific},tracks:{[tid]:rid},songs:{}};
  const file=path.join(root,'song-genres-data.js'),over=path.join(root,'song-genre-overrides.json');
  fs.writeFileSync(file,'window.TracklineSongGenres='+JSON.stringify(data)+';');
  fs.writeFileSync(over,JSON.stringify({schema:'trackline-genre-overrides.v1',records:{[oid]:wide},tracks:{[tid]:{from:rid,to:oid}}}));
  a.throws(()=>apply(root),/downgrade concrete/);
  fs.writeFileSync(over,JSON.stringify({schema:'trackline-genre-overrides.v1',records:{[oid]:wide},tracks:{[empty]:{from:null,to:oid}}}));
  a.equal(apply(root),1);a.equal(apply(root),0)
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
