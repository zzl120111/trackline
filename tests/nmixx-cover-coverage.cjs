const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const d=JSON.parse(fs.readFileSync(path.join(root,'releases/nmixx.json'),'utf8'));
const spotify=d.releases.filter(x=>x.cover?.provider==='Spotify');assert(spotify.length>=27);assert(spotify.reduce((a,x)=>a+x.tracks.length,0)>=100);
const ctx=vm.createContext({window:{},document:{addEventListener(){},querySelector(){return null;}},URL,location:{pathname:'/release.html'}});
for(const f of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
let covers=new Set;const rejected=c=>c.qualityExcluded===true||c.nonOriginalDerivative===true||(c.clarityReview?.method==='visual-original'&&c.clarityReview.sha256===c.sha256&&c.clarityReview.verdict==='unclear');
for(const r of spotify){
 assert(r.verified_spotify_album===r.cover.source && /^https:\/\/open.spotify.com\/album\/[\w]+$/.test(r.cover.source));assert(r.cover.provider==='Spotify');assert(!covers.has(r.cover.source));covers.add(r.cover.source);
 for(const track of r.tracks){assert(track.spotify_source&&track.spotify_credit.includes('NMIXX'));const h=ctx.window.TracklineMeta.release('nmixx',r.title,track.title,{release:r,track});if(rejected(r.cover))assert(!h.includes('src="'+r.cover.url+'"'),r.title+' rejected low-quality cover');else assert(h.includes(r.cover.url)&&h.includes('所属发行封面'),r.title+' / '+track.title);}
}
assert(d.releases.find(x=>x.title==='FEIFEI - Single').aliases.includes('蜚蜚'));
for(const r of d.releases.filter(x=>x.cover?.provider==='Apple Music')){assert(/^https:\/\/is[0-9]+(?:-ssl)?\.mzstatic\.com\/image\/thumb\//.test(r.cover.url));assert.equal(r.cover.source,r.source);for(const t of r.tracks){const h=ctx.window.TracklineMeta.release('nmixx',r.title,t.title,{release:r,track:t});if(rejected(r.cover))assert(!h.includes('src="'+r.cover.url+'"'),r.title+' rejected low-quality cover');else assert(h.includes(r.cover.url),r.title+' / '+t.title);}}
console.log('Passed: '+spotify.length+' Spotify editions; all current Apple artwork checked separately without mixing versions.');
