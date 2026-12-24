'use strict';
// Canonical aggregate identity is independent of the original platform credit.
// Explicit cross-language aliases are supported by provider or authoritative sources.
// Ambiguous personal names are only matched using an exact track, never by substring.
(()=>{
 const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/[’]/g,"'").replace(/\s+/g,' ');
 const scoped=[
  {"key": "member-izone-yena", "name": "YENA", "aliases": ["YENA", "최예나", "YENA (최예나)", "YENA(최예나)", "예나"], "profile": true, "source": "https://www.yhent.co.kr/album/good-morning/", "songs": ["캐치 캐치", "Catch Catch", "사쿠란보"]},
  {key:'member-bts-jimin',name:'Jimin',aliases:['Jimin','지민'],songs:['Who'],profile:true,source:'https://ibighit.com/legacy/jimin/muse-en.html'},
  {key:'member-bts-jimin',name:'Jimin',aliases:['Jimin','지민'],songs:['Like Crazy'],profile:true,source:'https://ibighit.com/legacy/jimin/face-en.html'},
  {key:'artist-kim-na-young',profile:true,name:'Kim Na Young',aliases:['Kim Na Young','김나영','KimNaYoung'],songs:['A Letter For You','봄 내음보다 너를'],source:'https://www.youtube.com/watch?v=RaTCjhIS4AY'},
  {key:'source-apple-1495022606',name:'Choi Yu Ree',aliases:['최유리','Choi Yu Ree'],songs:['생각을 멈추다 보면','When I stop thinking'],source:'https://music.apple.com/us/artist/choi-yu-ree/1495022606'}
 ];
 const explicit=[
  {"key": "member-block-b-zico", "name": "ZICO", "aliases": ["ZICO", "지코", "ZICO (지코)", "지코 (ZICO)"], "profile": true, "source": "https://www.kozofficial.com/artist/profile/ZICO?lang=ja"},
  {key:'artist-nerd-connection',name:'Nerd Connection',aliases:['Nerd Connection','너드커넥션','너드커넥션 (Nerd Connection)'],profile:true,source:'https://music.apple.com/us/song/6785437315'},
  {key:'artist-car-the-garden',name:'Car, the garden',aliases:['Car, the garden','Car, the Garden','카더가든'],profile:true,source:'https://music.apple.com/kr/playlist/sjf2019-%EC%B9%B4%EB%8D%94%EA%B0%80%EB%93%A0-%EB%82%98%EB%A5%BC%EC%9D%BC%EC%9C%BC%EC%BC%9C%EC%A3%BC%EB%8A%94%EB%85%B8%EB%9E%98/pl.0a29e3298cf543bfb2252423d65fb56a?l=en-GB'},
  {key:'artist-huh-gak',name:'Huh Gak',aliases:['Huh Gak','허각'],profile:true,source:'https://musicbrainz.org/artist/487faa41-93da-4315-b713-ff796c80f057'},
  {key:'artist-girls-generation-hrs',name:'Girls’ Generation-HRS',aliases:["Girls' Generation-HRS",'소녀시대-효리수','소녀시대-효리수 (Girls\' Generation-HRS)'],profile:true,source:'https://www.melon.com/artist/detail.htm?artistId=5182427'}
 ];
 // Store source-separated registry, preserve original platform credit on all chart rows.
 const has=(r,n)=>r.aliases.some(x=>norm(x)===norm(n));
 function resolve(row){
  const raw=row?.artist??'';if(!norm(raw))return null;
  const match=scoped.find(x=>has(x,raw)&&x.songs.some(t=>norm(t)===norm(row.title)))??explicit.find(x=>has(x,raw));
  if(match)return {key:match.key,name:match.name,profileId:match.profile?match.key:null,source:match.source};
  if(scoped.some(x=>has(x,raw)))return {key:'raw:'+norm(raw),name:raw,profileId:null};
  const p=window.TracklineArtistRoute?.resolve(raw);
  if(p)return {key:p.id,name:p.name,profileId:p.id};
  return {key:'raw:'+norm(raw),name:raw,profileId:null};
 }
 function aggregate(charts){const m=new Map();for(const c of charts)for(const x of c.rows??[]){
  const who=resolve(x);if(!who)continue;const a=m.get(who.key)??{...who,raw:x.artist,cid:x.cid,cells:{},aliases:new Set()};
  a.aliases.add(x.artist);if(!a.cells[c.name]||x.rank<a.cells[c.name].rank)a.cells[c.name]=x;m.set(who.key,a)
 }return [...m.values()]}
 window.TracklineChartIdentity={resolve,aggregate};
})();
