const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let inserted='';
const c=vm.createContext({URL,location:{pathname:'/trackline/artists/artist-ive.html'},window:{},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(where,s)=>inserted=s})})}});
for(const p of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(p,'utf8'),c);
for(const v of ['官方粉丝名','DIVE','爱芙','应援棒花名','아이해봉','CC BY 3.0','IVE_in_2023.jpg','../song.html?id=ive-all-night'])assert.ok(inserted.includes(v),v);
const meta=c.window.TracklineMeta;
assert.ok(meta.entity('song','3d3f94d9b5516b292fbc').includes('tuki.'));
assert.ok(meta.entity('song','9e2d417c6503ab8a4929').includes('KARA'));
assert.ok(meta.entity('album','bts-hwayangyeonhwa-pt1').includes('花樣年華 Part.1'));
assert.ok(meta.release('fx',"The 2nd Album 'Pink Tape'",'첫 사랑니 (Rum Pum Pum Pum)').includes('初智齒'));
assert.ok(meta.release('nmixx','Winter Special Album','O.O (Reboot Ver.)').includes('原团重录'));
assert.equal(meta.release('other','Kiss - Single','Kiss'),'');
assert.ok(meta.release('nmixx','Kiss - Single','Kiss').includes('RAINBOW'));
assert.ok(meta.release('apink','ONE & SIX').includes('embed.music.apple.com'));
console.log('Passed: field provenance, original artist, title variants, artwork and identity scoping.');

const data=c.window.TracklineMetaData;
for (const v of Object.values(data.artists)) for(const [key,value] of v.fields??[]) {
  if (key==='应援棒名称'||key==='应援棒花名') assert.ok(!/^(?:[A-Z0-9 ()-]*official (?:light ?stick|fanlight)|[^·]*官方应援棒)/i.test(value),value);
}
assert.ok(data.artists['artist-twice'].fields.some(v=>v[0]==='应援棒名称'&&v[1]==='CANDYBONG ∞'));
assert.ok(meta.release('izna','N/a','DRIP').includes('izna 版'));
