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
     assert.ok(html.includes(esc(cover.localPath)),'local cover not rendered');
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
