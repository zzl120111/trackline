'use strict';
// Run with node --test tests/cover-supplements.cjs after refreshing the manifest.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(process.env.TRACKLINE_ROOT??path.join(__dirname,'..'));
const {integrate,validSupplement}=require('../scripts/verified-covers.cjs');
const {read,project,detailRuntime}=require(path.join(root,'scripts/build-detail-shards.cjs'));
const ledger=path.join(root,'scripts/cover-verification.json');
const supplements=path.join(__dirname,'../scripts/cover-supplements.json');
const db=JSON.parse(fs.readFileSync(supplements,'utf8'));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'","&#39;").replaceAll('<','&lt;').replaceAll('>','&gt;');
const norm=s=>s.normalize('NFKC').toLowerCase().trim();
const make=key=>({key,metadata:{artists:{},entities:{},releases:[]}});
test('Edition identity and image checks are mandatory',()=>{
 for(const [token,a] of Object.entries(db.assets)){
  assert.ok(validSupplement(a,a.source,token),token);
  assert.ok(!validSupplement(a,a.source,'wrong-id'));
  assert.ok(!validSupplement(a,'https://unrelated.example/album/123',token));
  assert.ok(!validSupplement({...a,url:'https://unrelated.example/cover.jpg'},a.source,token));
  assert.ok(!validSupplement({...a,proof:[a.proof[0],120,120,a.proof[3]]},a.source,token));
  assert.ok(!validSupplement({...a,provider:'unverified'},a.source,token));
  if(a.provider==='Bugs')assert.ok(!validSupplement({...a,url:a.url.replace(/\d+\.jpg$/,'0.jpg')},a.source,token));
  if(a.provider==='Apple Music')assert.ok(!validSupplement(a,a.source.replace(/com\/..\//,'com/zz/'),token));
 }
});
test('Supplementary editions and inherited tracks use the correct catalog record',()=>{
 const raw=read(root),before=project(raw),after=project(raw);
 const previous=integrate(root,before,make,ledger,path.join(__dirname,'absent.json'));
 const next=integrate(root,after,make,ledger,supplements);
 assert.ok(previous&&next&&previous!==next);
 let retained=0;
 for(const [key,shard] of before.release){
  for(const [id,art] of Object.entries(shard.metadata.editionCovers??{})){
   assert.deepEqual(after.release.get(key).metadata.editionCovers[id],art);
   retained++;
  }
 }
 const source=fs.readFileSync(path.join(root,'metadata.js'),'utf8');
 const runtime=new vm.Script(detailRuntime(raw.metadata,source)??source);
 function load(metadata){
  const ctx=vm.createContext({window:{TracklineMetaData:metadata},location:{pathname:'/trackline/release.html'},URL,document:{querySelector:()=>null,createElement:()=>({}),head:{append(){} }}});
  runtime.runInContext(ctx);
  return ctx.window.TracklineMeta;
 }
 const curr={},prev={},meta=load(curr),old=load(prev);
 let albums=0,tracks=0,sourceCreditOnly=0;
 const keys=new Set(db.editions.map(x=>x[0])),used=new Set();
 for(const key of keys){
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'releases',key+'.json'),'utf8'));
  const projected=after.release.get(key).metadata;
  for(const item of [curr,prev])for(const field of Object.keys(item))delete item[field];
  Object.assign(curr,projected);Object.assign(prev,before.release.get(key)?.metadata??{});
  for(const [,id,title,edition,token] of db.editions.filter(row=>row[0]===key)){
   const release=catalog.releases.find(x=>x.routeId===id),a=db.assets[token];
   assert.equal(release.title,title);
   assert.equal(release.source,edition);
   assert.ok(!release.cover&&!release.coverVariants?.length);
   assert.equal(projected.editionCovers?.[id]?.url,a.url,key+'/'+id);
   assert.deepEqual(projected.checkedCovers[a.url].slice(0,2),a.proof.slice(1,3));
   const ambiguous=catalog.releases.filter(r=>norm(r.title)===norm(title)).length>1;
   const render=(renderer,track,r=release)=>renderer.release(key,r.title,track?.title,{release:r,track,ambiguous});
   for(const track of [null,...release.tracks]){
    const html=render(meta,track),prior=render(old,track);
    const msg=[key,id,track?.routeId,a.provider].join('/');
    assert.ok(!prior.includes('class="release-cover-art"'),msg+' already had artwork');
    assert.ok(html.includes('class="release-cover-art" src="'+esc(a.url)+'"'),msg+' missing artwork');
    assert.ok(html.includes('href="'+esc(edition)+'"'),msg+' missing attribution');
    if(track){assert.ok(html.includes('所属发行封面'),msg);tracks++}else albums++;
   }
   assert.ok(!render(meta,null,{...release,source:edition+'#other'}).includes(esc(a.url)));
   assert.ok(!render(meta,null,{...release,title:title+' (other)'}).includes(esc(a.url)));
   assert.ok(!render(meta,null,{...release,routeId:'e000000000000'}).includes(esc(a.url)));
   used.add(token);
   if(catalog.sourceCreditOnly)sourceCreditOnly++;
  }
 }
 assert.equal(used.size,Object.keys(db.assets).length);
 const uniqueHashes=new Set(Object.values(db.assets).map(a=>a.proof[0])).size;
 console.log({retained,albums,tracks,sourceCreditOnly,catalogs:keys.size,uniqueHashes});
});
