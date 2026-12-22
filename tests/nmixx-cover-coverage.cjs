const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const d=JSON.parse(fs.readFileSync(path.join(root,'releases/nmixx.json'),'utf8'));
assert.equal(d.releases.length,27);assert.equal(d.releases.reduce((a,x)=>a+x.tracks.length,0),100);
const ctx=vm.createContext({window:{},document:{addEventListener(){},querySelector(){return null;}},URL,location:{pathname:'/release.html'}});
for(const f of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
let covers=new Set;
for(const r of d.releases){
 assert(r.verified_spotify_album===r.cover.source && /^https:\/\/open.spotify.com\/album\/[\w]+$/.test(r.cover.source));assert(r.cover.provider==='Spotify');assert(!covers.has(r.cover.source));covers.add(r.cover.source);
 for(const track of r.tracks){assert(track.spotify_source&&track.spotify_credit.includes('NMIXX'));const h=ctx.window.TracklineMeta.release('nmixx',r.title,track.title,{release:r,track});assert(h.includes(r.cover.url)&&h.includes('所属发行封面'),r.title+' / '+track.title);}
}
assert(d.releases.find(x=>x.title==='FEIFEI - Single').aliases.includes('蜚蜚'));
console.log('Passed: 27 exact Spotify edition covers; 100 tracks render corresponding original artwork; no mixed album versions.');
