'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.TRACKLINE_BASE||root,read=(f,d=base)=>fs.readFileSync(path.join(d,f),'utf8');
const current={URL,URLSearchParams};current.window=current;vm.createContext(current);
for(const f of ['data.js','artists/catalog.js','artists/member-search.js','artist-directory-route.js'])vm.runInContext(read(f,f==='artist-directory-route.js'?root:base),current);
const runEntity=new vm.Script(read('entity.js',root)),routes=current.TracklineArtistRoute,D=current.RoomData;
async function raw(name){const h={innerHTML:''},doc={getElementById:()=>h,body:{dataset:{kind:'credit'}}};let f;let c={window:{},document:doc,location:{search:'?date='+D.date+'&name='+encodeURIComponent(name)},URL,URLSearchParams,fetch:async(p)=>{f=p;return {ok:true,json:async()=>JSON.parse(read(p))}}};runEntity.runInNewContext(c);await new Promise(r=>setImmediate(r));return [h.innerHTML,f];}
test('every current chart artist resolves to a real profile, exact credit entity or edition-scoped source record with exact song links',async()=>{
 const uniq=new Set();let exact=0,credit=0,source=0;
 for(const t of D.charts)for(const r of t.rows){let profile=routes.resolve(r.artist);if(profile){a.ok(fs.existsSync(path.join(base,'artists',profile.id+'.html')));exact++;}else if(r.cid){a.ok(fs.existsSync(path.join(base,'entities','credit-'+r.cid+'.json')));credit++;}else{uniq.add(r.artist);source++;}}
 for(const n of uniq){const [html,p]=await raw(n);a.equal(p,'history/'+D.date+'.json');a.ok(html.includes('ARTIST CREDIT'),n);a.ok(html.includes('song.html?id='),n);for(const [,id] of html.matchAll(/song\.html\?id=([^"]+)"/g))a.ok(fs.existsSync(path.join(base,'entities','song-'+id+'.json')),id);}
 console.log({profileRows:exact,dedicatedCreditRows:credit,editionCreditRows:source,distinctEditionCredits:uniq.size});
 a.ok(!(await raw('<script>nonexistent</script>'))[0].includes('<script>'));
});
test('matched full catalog and member names resolve, ambiguous and genuine collaborations never forced to one person',()=>{a.equal(routes.resolve('CIX').id,'artist-cix');a.equal(routes.resolve('LILY').id,'member-nmixx-lily');a.equal(routes.resolve('CODE KUNST, Jung Kook'),null);a.equal(routes.resolve('unregistered'),null);});
