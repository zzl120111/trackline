'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {readMeta,profileProjection,build}=require('../scripts/build-profile-meta-shards.cjs');
const R=path.resolve(__dirname,'..');
test('every profile keeps entire own metadata and every release alias row used by its catalog',()=>{
 const db=readMeta(R),dir=path.join(R,'artists'),pages=fs.readdirSync(dir).filter(x=>/^(?:artist|member)-[a-z0-9-]+\.html$/.test(x));
 assert.ok(pages.length>1000);let total=0;
 for(const name of pages){
  const text=fs.readFileSync(path.join(dir,name),'utf8'),id=name.slice(0,-5),p=profileProjection(db,id,text);
  assert.deepEqual(p.artists[id],db.artists[id],id);
  assert.deepEqual(p.entities,db.entities);
  const keys=new Set([id,...Array.from(text.matchAll(/\bdata-catalog\s*=\s*(["'])([a-z0-9-]+)\1/gi),m=>m[2])]);
  assert.deepEqual(p.releases,db.releases.filter(r=>keys.has(r[0])),id);
  total+=JSON.stringify(p).length;
 }
 assert.ok(total/pages.length < fs.statSync(path.join(R,'metadata-data.js')).size*.1);
 console.log('Verified all '+pages.length+' profile projections. Mean characters '+Math.round(total/pages.length)+'.');
});
test('generated pages retain script order, canonical data, and content-addressed exact payload',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'profile-meta-shards-'));
 try{
  fs.mkdirSync(path.join(tmp,'artists'));
  const canonical=fs.readFileSync(path.join(R,'metadata-data.js'));
  fs.writeFileSync(path.join(tmp,'metadata-data.js'),canonical);
  const sample='artist-kara.html',f=path.join(tmp,'artists',sample),source=fs.readFileSync(path.join(R,'artists',sample),'utf8');
  fs.writeFileSync(f,source);
  const r=build(tmp);assert.equal(r.pages,1);assert.deepEqual(fs.readFileSync(path.join(tmp,'metadata-data.js')),canonical);
  const built=fs.readFileSync(f,'utf8'),m=built.match(/src="(meta-shards\/[a-f0-9]{24}\.js)"/);
  assert.ok(m);assert.ok(built.indexOf(m[1])<built.indexOf('metadata.js'));
  const js=fs.readFileSync(path.join(tmp,'artists',m[1]),'utf8');
  assert.deepEqual(JSON.parse(js.slice(js.indexOf('=')+1).trim().replace(/;$/,'')),profileProjection(readMeta(R),'artist-kara',source));
  assert.ok(r.afterBytes<r.beforeBytes);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
