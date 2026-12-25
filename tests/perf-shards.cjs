'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),os=require('node:os'),path=require('node:path');
function expandAppleGenreNote(entry){
 if(!entry?.notePattern)return entry;
 const m=/^https:\/\/music\.apple\.com\/([a-z]{2})\/(album|song)\/(?:[^/?]+\/)?(\d+)(?:\?([^#]*))?$/.exec(entry.source??'');
 if(!m||!['a','b'].includes(entry.notePattern)||entry.note!==undefined||entry.noteRef!==undefined)throw Error('Invalid exact genre note pattern');
 const t=/(?:^|&)i=(\d+)(?:&|$)/.exec(m[4]??'')?.[1]??m[3], region=m[1].toUpperCase(), album=m[3];
 const note=entry.notePattern==='a'?`Apple iTunes 精确曲目ID ${t}（${region}）与曲名匹配；primaryGenreName 仅为平台曲目分类，不作为具体编曲风格。`:`Apple iTunes 地区 ${region} 精确发行ID ${album}；盘号、曲序及曲名匹配曲目ID ${t}。primaryGenreName 仅为平台曲目分类，不推断具体编曲风格。`;
 const {notePattern,...rest}=entry;return {...rest,note};
}
test('all 45967 track/song mappings preserved from canonical source in build-only shards',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'genre-perf-'));
 try {
 fs.copyFileSync('song-genres-data.js',path.join(root,'song-genres-data.js'));
 const db=JSON.parse(fs.readFileSync('song-genres-data.js','utf8').replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const shards=require('../scripts/build-genre-shards.cjs').build(root);
 const actual={track:{},song:{}};let max=0;
 for(const f of fs.readdirSync(path.join(root,'genre-shards'))){const p=path.join(root,'genre-shards',f),data=JSON.parse(fs.readFileSync(p));max=Math.max(max,fs.statSync(p).size);Object.assign(actual[f.split('-')[0]],data);}
 for(const kind of ['track','song']){const source=db[kind+'s'];assert.equal(Object.keys(source).length,Object.keys(actual[kind]).length);for(const [id,k] of Object.entries(source)){const entry=expandAppleGenreNote(db.records[k]);if(entry.noteRef!==undefined){assert.equal(entry.kind,'platform-category');assert.equal(typeof db.noteTemplates[entry.noteRef],'string');assert.equal(entry.note,undefined);const {noteRef,...rest}=entry;assert.deepEqual(actual[kind][id],{...rest,note:db.noteTemplates[noteRef]});}else assert.deepEqual(actual[kind][id],entry);}}
 assert.ok(max<128*1024);console.log('Verified all mapping values; max request',max,'bytes; buckets',shards.size);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('worker retains fuzzy name, Han folding, pinyin, aliases and exact routes',async()=>{
 const {URL}=global;const messages=[];let c;
 const self={location:{href:'https://zzl120111.github.io/trackline/artists/work-search-worker.js?v=test'},postMessage:v=>messages.push(v)};
 c=vm.createContext({self,URL,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('artists/work-index.json'))}),importScripts:(...paths)=>paths.forEach(p=>vm.runInContext(fs.readFileSync('artists/'+p.split('?')[0],'utf8'),c))});
 // Worker window is an alias to its global object. Reproduce that environment.
 c.self=c; c.location=self.location;c.postMessage=self.postMessage;
 vm.runInContext(fs.readFileSync('artists/work-search-worker.js','utf8'),c);
 for(const [request,term,scope,expected] of [[1,'我想听Love Options','song','Love Options'],[2,'花樣年華','album','The Most Beautiful Moment in Life'],[3,'O.O','song','O.O']]){
  await c.onmessage({data:{request,term,scope}});
  const reply=messages.at(-1);assert.equal(reply.request,request);const match=reply.results.find(x=>x.name.includes(expected));assert.ok(match,term);assert.ok(match.matchReason.term);assert.ok(match.href.startsWith('../'));assert.equal('variants' in match,false);
 }
});
