const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const c={window:{}};vm.createContext(c);
for(const f of ['song-genres-data.js','work-intro.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),c);
const fn=c.window.TracklineWorkIntro.genre,db=c.window.TracklineSongGenres,esc=s=>String(s).replace(/</g,'&lt;'),out=(url,txt)=>url+' '+txt;
test('verified recording genres include evidence, unknown stays unknown',()=>{
 const id='t00f3d3287479148e6bd2';
 assert.match(fn(id,'track',esc,out),/Pluggnb/);assert.match(fn(id,'track',esc,out),/weverse.io/);assert.match(fn('unverified','track',esc,out),/待核/);
 assert.match(fn('unverified','song',esc,out),/待核/);
});
test('no missing registry links',()=>{
 for(const t of Object.values(db.tracks))assert.ok(db.records[t]?.source.startsWith('https://'));for(const t of Object.values(db.songs))assert.ok(db.records[t]?.source.startsWith('https://'));
});
