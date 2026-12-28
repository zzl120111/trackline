'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({
 URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/release.html'},
 window:{},document:{querySelector:()=>null,createElement:()=>({}),head:{append(){}}}
});
for(const path of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
const meta=ctx.window.TracklineMeta;
const variants=html=>(html.match(/封面版本 · /g)||[]).length;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let editions=0,artworks=0,pages=0,fixture;
for(const filename of fs.readdirSync('releases').filter(x=>x.endsWith('.json'))){
 const key=filename.slice(0,-5),catalog=JSON.parse(fs.readFileSync('releases/'+filename,'utf8'));
 for(const release of catalog.releases??[]){
  if(!Array.isArray(release.coverVariants)||!release.coverVariants.length)continue;
  editions++;artworks+=release.coverVariants.length;
  for(const track of [null,...release.tracks]){
   const html=meta.release(key,release.title,track?.title,{release,track,ambiguous:true});
   assert.equal(variants(html),release.coverVariants.length,key+' / '+release.title+' / '+(track?.title??'发行'));
   for(const cover of release.coverVariants){
    assert.ok(html.includes('封面版本 · '+esc(cover.variantLabel)),cover.variantLabel+' label');
    assert.ok(html.includes(esc(cover.source)),cover.variantLabel+' source');
    if(cover.localPath){
     assert.ok(fs.existsSync(cover.localPath),'missing '+cover.localPath);
     const q=cover.clarityReview, rejected=cover.qualityExcluded===true||cover.nonOriginalDerivative===true||(q?.method==='visual-original'&&q?.verdict==='unclear'&&q?.reason&&[cover.sha256,cover.localSha256].includes(q.sha256));
     assert.equal(html.includes(esc(cover.localPath)),!rejected,'local cover visibility must follow the exact original quality verdict');
    }
   }
   pages++;
  }
  fixture??={key,release};
 }
}
assert.ok(editions>=10&&artworks>=13,'published variant coverage unexpectedly reduced');
const {key,release}=fixture;
const first=release.coverVariants[0],same=meta.release(key,release.title,null,{
 release:{...release,coverVariants:[...release.coverVariants,first,{...first,variantLabel:'exact duplicate'}]},ambiguous:true
});
assert.equal(variants(same),release.coverVariants.length,'same image must not repeat');
const rejected=meta.release(key,release.title,null,{
 release:{...release,coverVariants:[...release.coverVariants,{...first,localPath:undefined,localSha256:undefined,url:'https://invalid.example/not-an-artwork.jpg',source:'https://invalid.example/archive',provider:'Unknown',variantLabel:'invalid fixture'}]},ambiguous:true
});
assert.equal(variants(rejected),release.coverVariants.length,'unverified provider must not render');
const historic=meta.release(key,release.title,null,{
 release:{...release,coverVariants:[],previousCovers:[...release.coverVariants]},ambiguous:true
});
assert.equal(variants(historic),0,'replacement provenance is not an asserted artwork variant');
console.log('PASS: '+editions+' editions, '+artworks+' alternate artworks, '+pages+' release/track views; exact duplicate, invalid provider and historic artwork guards.');
// Exact new official source-image pairs only: do not enable arbitrary sibling assets or mismatched product sources.
for(const key of ['txt','cravity','stayc']){
 const book=JSON.parse(fs.readFileSync('releases/'+key+'.json','utf8'));
 for(const release of book.releases.filter(r=>['TXT Japan Official','High Up Entertainment official'].includes(r.cover?.provider)||(key==='cravity'&&r.cover?.provider==='Victor Entertainment Japan'&&r.title.includes('日本实体初回限定')))){
  const html=meta.release(key,release.title,null,{release,ambiguous:true});
  assert.ok(html.includes(esc(release.cover.url)),release.title+' source-backed original cover');
  if(['TXT Japan Official','High Up Entertainment official'].includes(release.cover.provider)){
   const bad={...release,cover:{...release.cover,source:release.cover.source+'-unverified'}};
   const badHtml=meta.release(key,release.title,null,{release:bad,ambiguous:true});
   assert.ok(!badHtml.includes('src="'+esc(release.cover.url)+'"'),'unverified exact source pair must not render');
  }
 }
}
