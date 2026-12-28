'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.TRACKLINE_BASE||root,read=(x,where=base)=>fs.readFileSync(path.join(where,x),'utf8'),runner=new vm.Script(read('release.js',root));
async function render(query,data){const detail={innerHTML:''},d={querySelector:()=>detail};let fetched='';runner.runInNewContext({window:{},URLSearchParams,URL,location:{search:query},document:d,fetch:async u=>(fetched=u,{ok:true,json:async()=>data})});await new Promise(r=>setImmediate(r));return [detail.innerHTML,fetched];}
test('routes with raw artistId, releases, member portraits and track pages all retain identity',async()=>{
 let bare=0,total=0; for(const f of fs.readdirSync(path.join(base,'releases')).filter(f=>f.endsWith('.json'))){
  const data=JSON.parse(read('releases/'+f)),key=f.slice(0,-5),a=data.artistId===key&&!/^(artist|member)-/.test(key)?'artist-'+key:data.artistId;
  const scoped=data.sourceCreditOnly===true&&data.artistId===null;if(scoped){if(['loona','loona-1-3','hxw'].includes(key)){assert.ok(data.releases.every(r=>r.source?.startsWith('https://open.spotify.com/album/')))}else{assert.match(key,/^source-edition-(?:[0-9a-f]{14}|(?:apple|genie|bugs|melon)-[0-9]+)$/);assert.equal(data.releases.length,1);const r=data.releases[0];assert.equal(r.sourceMotherEdition,true);if(key.startsWith('source-edition-melon-'))assert.equal(r.source,'https://www.melon.com/album/detail.htm?albumId='+key.slice('source-edition-melon-'.length));assert.equal(r.full,true);assert.equal(r.catalogCount,r.tracks.length);assert.match(r.source,/^https:\/\/(?:open\.spotify\.com\/album\/[A-Za-z0-9]{22}|music\.apple\.com\/(?:us|jp)\/album\/(?:[^/?#]+\/)?\d+|music\.bugs\.co\.kr\/album\/(?:\d+|20313702\?wl_ref=list_tr_11_mab|20820128\?wl_ref=list_tr_07_mab|20411014\?wl_ref=S_tr_01_04)|www\.melon\.com\/album\/detail\.htm\?albumId=\d+|www\.melon\.com\/album\/music\.htm\?albumId=(?:321376|661851)|www\.genie\.co\.kr\/detail\/albumInfo\?axnm=\d+(?:Naver)?|www\.avexnet\.jp\/release\/1003500|www\.yes24\.com\/Product\/Goods\/6127895|fave1\.jp\/musics\/11798|m\.yes24\.com\/goods\/detail\/4977778|store\.universal-music\.co\.jp\/products\/(?:yrcs95117|upch20562)|www\.universal-music\.co\.jp\/t-ara\/products\/toct-29182|www\.kingrecords\.co\.jp\/cs\/g\/gKIZM-617\/|www\.universal-music\.co\.jp\/hkt48\/products\/(?:upch-80428|upch-89249|upch-20469|upch-20470)\/|www\.musickorea\.asia\/Mobile\/Product\/Detail\/view\/pid\/232621\/cid\/637|books\.rakuten\.co\.jp\/rb\/3847425\/|www\.cdjapan\.co\.jp\/product\/KICA-705|music\.amazon\.in\/albums\/(?:B0GDDLBR4M|B0G1RB1X1P|B0BV6H4SZX|B0B2DGX4YZ)|music\.amazon\.co\.uk\/albums\/B0CCDRWLXQ|www\.qobuz\.com\/us-en\/album\/whu-is-me-complex-hui\/u11nau5pvz6sc|music\.amazon\.it\/albums\/B081TQ3BRJ|music\.apple\.com\/vn\/album\/d-n-a\/1702668108\?uo=4|music\.apple\.com\/us\/album\/giordano\-cf\-background\-music\-single\/1467477859\?uo=4|music\.apple\.com\/us\/album\/memories\-single\/1535485361\?uo=4|music\.apple\.com\/us\/album\/%EB%8B%A4\-%EC%9D%B4%EB%A3%A8%EC%96%B4%EC%A7%88%EC%A7%80%EB%8B%88\-soundtrack\-from\-the\-netflix\-series\/1842787114\?uo=4|music\.apple\.com\/us\/album\/begin\-again\-korea\-episode\-6\-original\-television\-soundtrack\/1721099256\?uo=4|music\.apple\.com\/us\/album\/show\-me\-the\-money3\-pt\-4\-single\/1611521864\?uo=4|music\.apple\.com\/us\/album\/show\-me\-the\-money3\-pt\-2\-single\/1620487583\?uo=4|music\.apple\.com\/us\/album\/show\-me\-the\-money\-3\-pt\-5\-single\/1626461439\?uo=4|music\.apple\.com\/us\/album\/show\-me\-the\-money3\-bobby\-vs\-olltii\-single\/1634137704\?uo=4)$/);assert.equal(new Set(r.tracks.map(t=>t.disc+':'+t.number)).size,r.catalogCount);assert.ok(!fs.existsSync(path.join(base,'artists',key+'.html')))}}else assert.ok(fs.existsSync(path.join(base,'artists',a+'.html')));total++;
  if(!data.releases.length)continue;
  const raw=data.artistId===key&&!/^(artist|member)-/.test(key);if(raw)bare++;
  // For each formerly affected catalog walk every release plus its first and last track.
  const slices=raw?data.releases.map((v,i)=>i):[0];
  for(const i of slices){
   const tracks=data.releases[i].tracks??[];const args=[null,...new Set(tracks.length?[0,tracks.length-1]:[])];
   for(const n of args){const [body,target]=await render('?artist='+key+'&id='+data.releases[i].routeId+(n===null?'':'&track='+tracks[n].routeId),data);assert.equal(target,'releases/'+key+'.json');assert.ok(data.releases[i].identityExcluded?body.includes('身份纠错')&&body.includes('返回艺人目录'):data.releases[i].identityPending?body.includes('发行归属待核')&&body.includes('返回艺人目录'):scoped?body.includes('&amp;credit=1'):body.includes('href="artists/'+a+'.html"'),key);assert.ok(body.includes('<h1>'));assert.ok(!body.includes('没有找到这份发行资料'));}
  }
 }
 console.log('Catalogs exercised:',total,'bare IDs:',bare);
});
test('invalid catalog ownership and bounds still fail',async()=>{
 const x={artist:'X',artistId:'wrong-slug',releases:[{title:'Tape',tracks:[]}]};
 for(const query of ['?artist=test&id=0','?artist=test&id=255','?artist=test&id=0&track=7','?artist=../x&id=0']){
  let [html]=await render(query,x);assert.ok(html.includes('没有找到这份发行资料'));
 }
});

test('corrected IZ*ONE edition retains retired track bookmark and routes explicitly to true edition',async()=>{
 const data=JSON.parse(read('releases/izone.json'));const r=data.releases.find(x=>x.routeId==='eb49020a0da4b12b559a5');
 assert.equal(r.tracks.length,10);assert.equal(r.catalogCount,10);assert.ok(!r.tracks.some(x=>x.title==='Waiting'));
 const [body]=await render('?artist=izone&id=eb49020a0da4b12b559a5&track=t33cf4fa2df9611c5c4a4',data);
 assert.ok(body.includes('打开正确发行中的曲目')&&body.includes('t18037d3d2f046ed2c604')&&!body.includes('没有找到这份发行资料'));
});

test('iKON preserves mistaken historical link but does not claim other performers',async()=>{
 const data=JSON.parse(read('releases/ikon.json'));const r=data.releases.find(x=>x.routeId==='eb37b4fdbce5319c977d5');
 assert.equal(r.tracks.length,1);assert.equal(r.catalogCount,8);assert.equal(r.tracks[0].credit,'iKON');
 const [body]=await render('?artist=ikon&id=eb37b4fdbce5319c977d5&track=t67d0ce000307147aedaa',data);
 assert.ok(body.includes('归属纠错')&&body.includes('WeiBird')&&!body.includes('没有找到这份发行资料'));
});

test('BAE173 namesake source conflict preserves route, excludes confirmed discography',async()=>{
 const data=JSON.parse(read('releases/bae173.json'));const r=data.releases.find(x=>x.routeId==='eba6d9f07377d59ecca27');
 assert.equal(r.identityPending,true);assert.equal(r.full,false);assert.ok(r.identityReviewSources.length>=2);
 const [body]=await render('?artist=bae173&id='+r.routeId,data);assert.ok(body.includes('发行归属待核')&&!body.includes('没有找到这份发行资料'));
});

test('Jongmin partial edition preserves wrong-credit historical link',async()=>{const data=JSON.parse(read('releases/member-koyote-jongmin.json'));const r=data.releases.find(x=>x.routeId==='ea4190b366416b373fad7');assert.equal(r.catalogCount,4);assert.equal(r.tracks.length,2);assert.equal(r.tracks[1].credit,'김종민');const [body]=await render('?artist=member-koyote-jongmin&id='+r.routeId+'&track=t890e9af69d1dcdf9877b',data);assert.ok(body.includes('归属纠错')&&body.includes('Sage'));});

test('Italian VANNER recording remains a corrected historical route',async()=>{const data=JSON.parse(read('releases/vanner.json'));const r=data.releases.find(x=>x.routeId==='e70105bb131ca8de3e66a');assert.equal(r.identityExcluded,true);assert.equal(r.full,false);const [body]=await render('?artist=vanner&id='+r.routeId,data);assert.ok(body.includes('身份纠错')&&body.includes('返回艺人目录'));});

test('SKZ corrected duo historical routes retain old addresses and link correct recording',async()=>{for(const [k,id] of [['member-stray-kids-lee-know','e96deb7313ce4c6fabbea'],['member-stray-kids-seungmin','e33c394c802d6f7d72351'],['member-stray-kids-han','efd0f289d2da74163e21e'],['member-stray-kids-felix','ebe3e3743f915bad5e04f']]){const d=JSON.parse(read('releases/'+k+'.json'));const r=d.releases.find(x=>x.routeId===id);assert.ok(r.identityExcluded&&!r.full);const [body]=await render('?artist='+k+'&id='+id,d);assert.ok(body.includes('查看正确署名的曲目')&&body.includes('artist=stray-kids&amp;id='+r.correctReleaseRouteId)&&body.includes('身份纠错'));}});
test('alternate provider mother is linked without falsely claiming the same source edition',async()=>{
 const d=JSON.parse(read('releases/aoa.json')),r=d.releases.find(x=>x.alternateFullEditionEvidence?.sameEditionVerified===false);
 assert.ok(r);if(r.fullEditionLink){assert.equal(r.fullEditionLink.source,r.source);const mother=JSON.parse(read('releases/'+r.fullEditionLink.artist+'.json')).releases.find(x=>x.routeId===r.fullEditionLink.routeId);assert.ok(mother&&mother.full&&mother.source===r.source&&mother.tracks.length===r.catalogCount);};const [body]=await render('?artist=aoa&id='+r.routeId,d);
 assert.match(body,/查看另一平台完整来源/);assert.match(body,/非原Bugs同版核验/);if(r.fullEditionLink)assert.match(body,/查看同版完整曲目/);else assert.doesNotMatch(body,/查看同版完整曲目/);
});

test('BOBBY competition opponent-only historical track routes link to the correct full source edition',async()=>{
 const k='member-ikon-bobby';const d=JSON.parse(read('releases/'+k+'.json'));
 for(const id of ['e13483351c18d72efed76','edc943c6517929949b304','e826dd810c0c33eb1be7d','eba69236dab80c5721159']){
  const r=d.releases.find(x=>x.routeId===id);assert.equal(r.full,false);assert.equal(r.tracks.length,1);assert.equal(r.catalogCount,2);
  const [old,t]=Object.entries(r.retiredTracks)[0];assert.ok(t.originalTrack);assert.equal(t.originalTrack.routeId,old);assert.equal(t.relatedArtistKey,r.fullEditionLink.artist);
  const m=JSON.parse(read('releases/'+t.relatedArtistKey+'.json'));assert.equal(m.sourceCreditOnly,true);assert.equal(m.artistId,null);const edition=m.releases.find(v=>v.routeId===t.relatedEdition);const track=edition.tracks.find(v=>v.routeId===t.relatedTrack);assert.equal(track.credit,t.originalCredit);assert.equal(track.url,t.source);
  const [body]=await render('?artist='+k+'&id='+id+'&track='+old,d);assert.ok(body.includes('并非BOBBY本人录音'));assert.ok(body.includes('artist='+t.relatedArtistKey+'&amp;id='+t.relatedEdition+'&amp;track='+t.relatedTrack));
  const [actual]=await render('?artist='+t.relatedArtistKey+'&id='+t.relatedEdition+'&track='+t.relatedTrack,m);assert.ok(actual.includes(track.title.replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;')));
 }
});
test('OH MY GIRL Seunghee historical namesake tracks map individually to correct CLC source',async()=>{
 const key='member-oh-my-girl-seunghee',id='e4f102f07cb88030d613a',data=JSON.parse(read('releases/'+key+'.json')),r=data.releases.find(x=>x.routeId===id);
 assert.equal(r.identityExcluded,true);assert.equal(r.correctArtistKey,'member-clc-seunghee');assert.equal(Object.keys(r.correctTrackRouteMap).length,2);
 const target=JSON.parse(read('releases/member-clc-seunghee.json')).releases.find(x=>x.routeId===r.correctReleaseRouteId);
 for(const t of r.tracks){const dest=r.correctTrackRouteMap[t.routeId];assert.ok(target.tracks.some(x=>x.routeId===dest));const [body]=await render('?artist='+key+'&id='+id+'&track='+t.routeId,data);assert.match(body,/身份纠错/);assert.ok(body.includes('&amp;track='+dest));}
});
