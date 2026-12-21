'use strict';
(()=>{
const rows=[["nmixx","AD MARE","https://nmixx.jype.com/discography/514qe3en","NMIXX 的出道单曲专辑。以《O.O》介绍组合的 MIXX POP，另收《占 (TANK)》，两曲都附伴奏版。",{"O.O":"出道主打。JYP 将它描述为对巴西 baile funk 的重新演绎，曲中转场也是 NMIXX 用来介绍 MIXX POP 的一部分。","占 (TANK)":"专辑开场曲。厂牌资料列出 Ryan Jhun 团队及 Dem Jointz 的制作参与。","O.O (Inst.)":"《O.O》的伴奏版本，与第 2 轨原版分列。","占 (TANK) (Inst.)":"第 1 轨《占 (TANK)》的伴奏版本，不是后续重录版。"}],["nmixx","Blue Valentine","https://music.apple.com/us/album/blue-valentine/1839523838","NMIXX 的首张正规专辑。除同名主打，还收录成员参与填词的歌曲，末尾两轨将出道曲《O.O》的两个段落分别发展成独立版本。",{"Blue Valentine":"专辑同名主打，速度与段落发生变化，唱的是试着挽回一段转冷的关系。","Reality Hurts":"LILY 参与填词的英语舞曲。歌词从遇到挫折仍要撑下去的角度展开。","PODIUM":"HAEWON 参与填词；它是《Blue Valentine》的专辑曲。","Crush On You":"HAEWON 参与填词；与她参与创作的《PODIUM》同收录于这张专辑。","O.O Part 1 (Baila)":"从出道曲《O.O》拆出的第一部分，作为专辑独立曲目收录。","O.O Part 2 (Superhero)":"《O.O》第二部分的独立版本；与同专辑的 Baila 版本分列。"}],["apink","ONE & SIX","https://apink-japan.com/musics/11976","Apink 的第七张韩语迷你专辑，2018 年 7 月 2 日发行。主打《1도 없어 (I'm So Sick)》，共六曲。",{"1도 없어":"这张迷你专辑的主打。Apink 在同一次宣传期也表演了专辑曲《A L R I G H T》。","A L R I G H T":["专辑第 2 曲，SBS 记录了它和主打《I'm So Sick》在宣传期的舞台。","https://news.sbs.co.kr/english/endPagePrintPopup.do?news_id=N1004836359"]}],["apink","Seven springs of Apink","https://music.apple.com/us/album/seven-springs-of-apink-ep/1004830623","Apink 2011 年的出道 EP。五曲从同名开场曲起，收录《몰라요》和《It Girl》等早期曲目。",{"Seven springs of Apink":"出道 EP 的同名开场曲。","몰라요":"原发行第 2 轨，Apple Music 另以《I Don't Know》显示同一曲目。","It Girl":"出道 EP 的第 3 轨。此处是 EP 版本，不应与之后同名单曲中的 Remix 混为一条。"}],["fx","The 2nd Album 'Pink Tape'","https://music.apple.com/us/album/the-2nd-album-pink-tape/905856933","f(x) 的第二张正规专辑，包含主打《첫 사랑니 (Rum Pum Pum Pum)》和《Shadow》。",{"첫 사랑니 (Rum Pum Pum Pum)":"《Pink Tape》的主打与开场曲。韩文标题指第一颗智齿。"}],["fx","The 3rd Album ‘Red Light’","https://music.apple.com/us/album/the-3rd-album-red-light/896036646","f(x) 的第三张正规专辑。这一发行版本以同名歌曲开场，共收录 11 曲。",{"Red Light":"第三张正规专辑的同名开场及主打曲。"}]], entities={"album-apink-seven-springs":["Apink 2011 年的出道 EP。五曲从同名开场曲起，收录《몰라요》和《It Girl》等早期曲目。","https://music.apple.com/us/album/seven-springs-of-apink-ep/1004830623"],"album-fx-pink-tape":["f(x) 的第二张正规专辑，包含主打《첫 사랑니 (Rum Pum Pum Pum)》和《Shadow》。","https://music.apple.com/us/album/the-2nd-album-pink-tape/905856933"],"album-fx-red-light":["f(x) 的第三张正规专辑。这一发行版本以同名歌曲开场，共收录 11 曲。","https://music.apple.com/us/album/the-3rd-album-red-light/896036646"],"song-dddbfd613f1b6ad7f426":["专辑同名主打，速度与段落发生变化，唱的是试着挽回一段转冷的关系。","https://music.apple.com/us/album/blue-valentine/1839523838"],"song-582c5c2567053bca371e":["《연애의 조건》是 BESTie 的韩语单曲，英文曲名为《Love Options》；发行还收录了伴奏版。","https://music.apple.com/us/album/love-options-single/727452822"],"song-74efcceaedd9486a8172":["原发行第 2 轨，Apple Music 另以《I Don't Know》显示同一曲目。","https://music.apple.com/us/album/seven-springs-of-apink-ep/1004830623"],"song-1847dc1836d5f0091029":["出道 EP 的第 3 轨。此处是 EP 版本，不应与之后同名单曲中的 Remix 混为一条。","https://music.apple.com/us/album/seven-springs-of-apink-ep/1004830623"]};
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim();
const label=s=>typeof s==='string'?s.trim():'';
const sourceLink=(src,out)=>src?out(src,'简介来源'):'';
const display=(note,fallback,esc,out)=>'<div class="panel details"><h2>简介</h2>'+(note?'<p>'+esc(note[0])+'</p><p>'+sourceLink(note[1],out)+'</p>':'<p>'+esc(fallback)+'</p>')+'</div>';
const artist=(s)=>label(s)||'平台署名艺人';
function release(key,x,track,index,types,esc,out){
 const item=rows.find(r=>key===r[0]&&norm(x.title)===norm(r[1]));
 const t=item&&track?Object.entries(item[4]).find(([k])=>norm(k)===norm(track.title))?.[1]:null;
 const note=track?(Array.isArray(t)?t:t?[t,item[2]]:null):item?[item[3],item[2]]:null;
 const date=label(x.date), on=date?'，该发行版本标注 '+date:'', type=types?.[x.type];
 const disc=track?(Number.isInteger(track.number)?'第 '+track.number+' 轨':'曲目表中第 '+(index+1)+' 项'):'';
 const edition=track&&(/\binst\.?\b|伴奏|instrumental/i.test(track.title)?'，曲名标示为伴奏版':/remix/i.test(track.title)?'，曲名标示为混音版':'');
 const fallback=track
  ?'《'+track.title+'》以 '+artist(track.credit||x.credit)+' 署名收录于《'+x.title+'》的'+disc+edition+on+'。'
  :'《'+x.title+'》是 '+artist(x.credit)+' 的'+(type||'发行作品')+on+'。'+(x.full?'该版本列有 ':'本站已收录该署名的 ')+x.tracks.length+' 首。';
 return display(note,fallback,esc,out);
}
function entity(kind,id,x,esc,out){
 let note=Object.prototype.hasOwnProperty.call(entities,kind+'-'+id)?entities[kind+'-'+id]:null;
 const names=Object.values(x.albums??{}).filter(v=>typeof v==='string'&&v);
 const rank=(x.ranks??[]).find(v=>Number.isInteger(v.rank)&&v.platform&&v.period);
 const f=kind==='album'
 ?'《'+x.title+'》是 '+artist(x.artist)+' 的发行作品'+(x.date?'，该版本标注 '+x.date:'')+(Number.isInteger(x.count)?'、共 '+x.count+' 首':'')+'。'
 :'《'+x.title+'》在已收录资料中署名 '+artist(x.artist)+'。'+(names.length?'核实的发行关联：'+names.map(n=>'《'+n+'》').join('、')+'。':rank?'例如，'+rank.platform+' 的 '+rank.period+' 记录中列第 '+rank.rank+' 名。':'目前只核实了当前页面所列的署名。');
 return display(note,f,esc,out);
}
window.TracklineWorkIntro={release,entity};
})();
