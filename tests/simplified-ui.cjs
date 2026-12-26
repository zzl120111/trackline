const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {refreshHtml}=require('../scripts/build-holiday-cache.cjs');
test('fixed authored eyebrows use simplified Chinese, preserve official titles, source and alias text',()=>{
 const pairs=[['MEMBER PROFILE','成员档案'],['ARTIST FILE','艺人档案'],['ARTIST DIRECTORY','艺人目录'],['MUSIC PROJECT','音乐企划'],['LABEL DIRECTORY','厂牌目录'],['WISH POOL · COMMUNITY FEEDBACK','许愿池 · 用户反馈'],['THE BRIEF','新闻简报'],['ISSUE ARCHIVE','历史刊期'],['FOLLOWING','关注动态'],['DAILY MUSIC DESK ','每日音乐成绩'],['CHART DESK','分榜'],['CATALOG STATUS','资料库更新状态']];
 const stable='<title>ARTIST FILE · 團體</title><h1>MEMBER PROFILE</h1><p class="eyebrow">本地日期 · 活动时间见标注</p><p class="eyebrow">官方團體 ARTIST FILE</p><a href="https://example.org/ARTIST%20FILE">ARTIST FILE</a><script>const x="ARTIST FILE";</script>';
 const before=pairs.map(([en])=>'<p class="eyebrow">'+en+'</p>').join('')+stable;
 const expected=pairs.map(([,cn])=>'<p class="eyebrow">'+cn+'</p>').join('')+stable;
 assert.equal(refreshHtml(before),expected); assert.equal(refreshHtml(expected),expected);
});
test('dynamic credit, track and edition display labels translated without changing data',()=>{
 const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
 assert.match(read('release.js'),/track\?'歌曲':'发行'/);assert.match(read('release.js'),/发行署名<\/p>/);assert.match(read('release.js'),/第'\+disc\+'碟/);assert.match(read('release.js'),/第'\+esc\(track\.disc\?\?1\)\+'碟/);
 assert.match(read('artist-releases.js'),/第'\+d\+'碟/);
 assert.match(read('entity.js'),/song:'歌曲',credit:'艺人署名',album:'专辑'/);
});
