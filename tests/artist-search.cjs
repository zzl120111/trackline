const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');const ctx=vm.createContext({window:{}});for(const s of ['catalog','member-search','search-pinyin','search'])vm.runInContext(fs.readFileSync('artists/'+s+'.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('metadata-data.js','utf8'),ctx);
const {prepare,search}=ctx.window.TracklineArtistSearch,a=prepare(ctx.window.ArtistIndex,ctx.window.TracklineMemberSearch,ctx.window.TracklineMetaData.artists);
const top=(q,opts)=>search(a,q,opts).matches[0]?.id;
for(const [q,id] of [['防弹少年团','artist-bts'],['防彈少年團','artist-bts'],['ㅇㅁㅅ','artist-nmixx'],['(f x)','artist-fx'],['炽','artist-le-sserafim'],['娃','artist-i-dle'],['NMIXX LILY','member-nmixx-lily'],['릴리','member-nmixx-lily'],['eaJ','member-day6-jae'],['jisooo','member-blackpink-jisoo']])assert.equal(top(q),id,q);
// 배틀 is now a verified exact two-initial artist; BTS and BTOB remain searchable partial matches.
assert.equal(top('ㅂㅌ'),'artist-battle');
assert.equal(top('배틀'),'artist-battle');
assert.ok(search(a,'ㅂㅌ').matches.some(r=>r.id==='artist-bts'));
assert.ok(search(a,'ㅂㅌ').matches.some(r=>r.id==='artist-btob'));
assert.equal(top('비투비'),'artist-btob');
for(const [q,id] of [['ZB1','artist-zerobaseone'],['ㅇㅈㄴ','artist-izna'],['케플러','artist-kep1er'],['트레저','artist-treasure']])assert.equal(top(q),id,q);
for(const [q,id,label] of [['爱芙','artist-ive','花名'],['鯨','artist-newjeans','花名'],['小吒','artist-aespa','花名'],['nswer','artist-nmixx','粉丝名'],['엔써','artist-nmixx','粉丝名'],['兔兔们','artist-newjeans','粉丝名中文释义'],['BLINK','artist-blackpink','粉丝名'],['ONCE JAPAN','artist-twice','粉丝名'],['CARAT','artist-seventeen','粉丝名'],['STAY','artist-stray-kids','粉丝名'],['LUMINI','artist-luminous','粉丝名'],['PERFECTION','artist-100percent','粉丝名']]){const r=search(a,q).matches[0];assert.equal(r?.id,id,q);assert.equal(r.namedMatch?.label,label,q)}
for(const [q,id] of [["吒","artist-aespa"],["芙","artist-ive"],["炽","artist-le-sserafim"],["熾","artist-le-sserafim"],["鲸","artist-newjeans"],["鯨","artist-newjeans"],["娃","artist-i-dle"],["爻","artist-nmixx"],["墨","artist-blackpink"],["毛","artist-red-velvet"],["兔","artist-twice"],["梯","artist-itzy"],["葡","artist-kep1er"],["击","artist-itzy"]]){const hit=search(a,q).matches;assert.ok(hit.some(v=>v.id===id&&v.namedMatch?.label==='花名'),q);}
assert.ok(!search(a,'非官方').matches.length);
assert.ok(!search(a,'Fimbong').matches.some(r=>r.id==='artist-le-sserafim'));
for(const [q,id,tag] of [
 ['想看看爻最近的活动','artist-nmixx','爻'],['关于墨的出道资料','artist-blackpink','墨'],
 ['我想了解炽／熾有哪些歌曲','artist-le-sserafim','炽'],['请找鯨的新动态','artist-newjeans','鯨'],
 ['有人知道 NSWER 怎么念吗','artist-nmixx','NSWER'],['我是ARMY的一员','artist-bts','ARMY'],
 ['来看看 MY 的应援','artist-aespa','MY'],['请帮我找NMIXX的资料','artist-nmixx'],
 ['帮我看看防弹少年团的出道','artist-bts'],['请找 NMIXX LILY 的资料','member-nmixx-lily']
]){const hit=search(a,q).matches.find(v=>v.id===id);assert.ok(hit,q);if(tag)assert.equal(hit.namedMatch?.term,tag,q);}
assert.ok(!search(a,'我是ARMY的一员').matches.some(v=>v.id==='artist-aespa'));
const yaomei=search(a,'爻妹').matches[0];
assert.equal(yaomei.id,'artist-nmixx');
assert.equal(yaomei.matchReason.term,'爻');
assert.equal(yaomei.matchReason.label,'花名');
assert.equal(search(a,'最近想了解BLACKPINK').matches[0].matchReason.term,'BLACKPINK');
assert.equal(search(a,'我是一名NSWER').matches[0].matchReason.term,'NSWER');
assert.ok(!search(a,'').matches[0].matchReason);
const typo=search(a,'blakcpink');assert.ok(typo.suggested&&typo.matches[0].id==='artist-blackpink');assert.equal(typo.matches[0].matchReason.label,'近似拼写');
assert.ok(search(a,'',{scope:'member'}).matches.length>=110);
assert.ok(search(a,'',{generation:'五代'}).matches.every(r=>r.meta.startsWith('五代 ·')));
const duplicates=prepare([],[['demo-a','Jiwon','지원','A',[]],['demo-b','JIWON','지원','B',[]]]);
assert.equal(search(duplicates,'지원').matches.length,2);assert.equal(search(duplicates,'JIWON B').matches[0].id,'member-demo-b');
console.log('Passed: aliases, cross-script and initial search, typo suggestions, ambiguous names and filters');

for(const [raw,id,term] of [['防弹妹','artist-bts','防弹'],['爻妹','artist-nmixx','爻'],['少女','artist-girls-generation','少女'],['智','member-nmixx-jiwoo','智'],['엔','artist-enhypen','엔'],['nsw','artist-nmixx','nsw']]){
 const item=search(a,raw).matches.find(x=>x.id===id);assert.ok(item,raw);assert.equal(item.matchReason.term,term,raw);
}
assert.ok(search(a,'fangdanshaoniantuan').matches.some(x=>x.id==='artist-bts'&&x.matchReason.label==='名称拼音'));
assert.ok(search(a,'shaonvshidai').matches.some(x=>x.id==='artist-girls-generation'));
assert.ok(search(a,'wuhai').matches.some(x=>x.id==='member-nmixx-haewon'));
assert.ok(search(a,'少').matches.some(x=>x.id==='artist-girls-generation'));
assert.ok(search(a,'少').matches.some(x=>x.id==='artist-bts'));
assert.ok(search(a,'ㅇ').matches.length>1);
assert.ok(!search(a,'公司运营').matches.length);
console.log('Passed: single-character, embedded partial, pinyin and field reason regressions.');
