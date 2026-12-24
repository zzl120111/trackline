const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let inserted='';
const c=vm.createContext({URL,location:{pathname:'/trackline/artists/artist-ive.html'},window:{},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(where,s)=>inserted=s})})}});
for(const p of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(p,'utf8'),c);
for(const v of ['官方粉丝名','DIVE','爱芙','应援棒花名','아이해봉','CC BY 3.0','../assets/artist-photos/artist-ive.jpg','../song.html?id=ive-all-night'])assert.ok(inserted.includes(v),v);
const meta=c.window.TracklineMeta;
assert.ok(meta.entity('song','3d3f94d9b5516b292fbc').includes('tuki.'));
assert.ok(meta.entity('song','9e2d417c6503ab8a4929').includes('KARA'));
assert.ok(meta.entity('album','bts-hwayangyeonhwa-pt1').includes('花樣年華 Part.1'));
assert.ok(meta.release('fx',"The 2nd Album 'Pink Tape'",'첫 사랑니 (Rum Pum Pum Pum)').includes('初智齒'));
assert.ok(meta.release('nmixx','Winter Special Album','O.O (Reboot Ver.)').includes('原团重录'));
assert.equal(meta.release('other','Kiss - Single','Kiss'),'');
assert.ok(meta.release('nmixx','Kiss - Single','Kiss').includes('RAINBOW'));
assert.ok(meta.release('apink','ONE & SIX').includes('music.apple.com'));
assert.ok(!meta.release('apink','ONE & SIX').includes('<iframe'));
assert.ok(!meta.entity('album','bts-hwayangyeonhwa-pt1').includes('<iframe'));
console.log('Passed: field provenance, original artist, title variants, artwork and identity scoping.');

const data=c.window.TracklineMetaData;
for (const v of Object.values(data.artists)) for(const [key,value] of v.fields??[]) {
  if (key==='应援棒名称'||key==='应援棒花名') assert.ok(!/^(?:[A-Z0-9 ()-]*official (?:light ?stick|fanlight)|[^·]*官方应援棒)/i.test(value),value);
}
assert.ok(data.artists['artist-twice'].fields.some(v=>v[0]==='应援棒名称'&&v[1]==='CANDYBONG ∞'));
assert.ok(meta.release('izna','N/a','DRIP').includes('izna 版'));

// A genuine platform artwork must be directly linked, attributed, and reused from its parent on track pages.
assert.ok(meta.release('blackpink','BORN PINK').includes('release-cover-art'));
assert.ok(meta.release('blackpink','BORN PINK').includes('spotify-brand-black.svg'));
assert.ok(meta.release('blackpink','BORN PINK','Pink Venom').includes('所属发行封面'));
assert.ok(meta.release('itzy','GOLD','Imaginary Friend').includes('open.spotify.com/album/7EUIivZlOlSqQbFYZxNig9'));

for(const v of Object.values(data.artists)){if(!v.photo?.localPath)continue;assert.ok(fs.existsSync(v.photo.localPath));assert.ok((v.photo.credit==='臺南市政府新聞及國際關係處'&&v.photo.license==='臺南市政府網站資料開放宣告（署名）'&&v.photo.licenseUrl==='https://www.tainan.gov.tw/cp.aspx?n=13612'&&v.photo.permissionSource===v.photo.licenseUrl&&['https://commons.wikimedia.org/wiki/File:EPEX_2022_(3).jpg','https://commons.wikimedia.org/wiki/File:Evnne_Tainan_2024.jpg'].includes(v.photo.page))||v.photo.licenseUrl.startsWith('https://creativecommons.org/')||(v.photo.license==='Public domain'&&v.photo.licenseUrl===v.photo.page&&v.photo.page.startsWith('https://commons.wikimedia.org/')||(v.photo.credit==='©Chapter-I'&&v.photo.license==='新闻稿图片使用许可（署名）'&&v.photo.permissionSource===v.photo.page&&['https://prtimes.com/main/html/rd/p/000003204.000064643.html','https://prtimes.com/main/html/rd/p/000003205.000064643.html'].includes(v.photo.page))));assert.ok(v.photo.localW>0&&v.photo.localH>0);}

assert.ok(data.artists['artist-babyvox'].photo.license==='Public domain');
// Existing source-backed facts stay in their authored profile; only the repeated metadata view is omitted.
let dupView='';
const rootMock={querySelector:()=>({insertAdjacentHTML:(_,html)=>dupView=html}),querySelectorAll:()=>[{textContent:'母团',nextElementSibling:{tagName:'DD',textContent:'ZE:A · 出处',querySelectorAll:()=>[{href:'https://world.kbs.co.kr/service/contents_view.htm?board_seq=236569&id=&lang=e&menu_cate=artist&page=108'}]}}]};
const dupCtx=vm.createContext({URL,location:{pathname:'/trackline/artists/artist-zea-five.html'},window:{},document:{querySelector:()=>rootMock}});
for(const p of ['metadata-data.js','metadata.js'])vm.runInContext(fs.readFileSync(p,'utf8'),dupCtx);
assert.ok(!dupView.includes('<dt>母团</dt>'));assert.ok(dupView.includes('历史经纪公司'));

// Temporary mock gallery exceeds the former cap. Does not alter metadata-data.js.
let openGallery='';
const galleryCtx=vm.createContext({URL,location:{pathname:'/trackline/artists/artist-fixture.html'},window:{},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,html)=>openGallery=html})})}});
const fixture=Array.from({length:17},(_,i)=>({...data.artists['artist-ive'].photo,localPath:'assets/artist-photos/artist-fixture-'+i+'.jpg',localSha256:'fixture-'+i,date:'2024-01-'+String(17-i).padStart(2,'0')}));
galleryCtx.window.TracklineMetaData={artists:{'artist-fixture':{photo:fixture[0],photos:[...fixture,...fixture.slice(0,2)]}}};
vm.runInContext(fs.readFileSync('metadata.js','utf8'),galleryCtx);
assert.ok(openGallery.includes('艺人照片 · 17 张'));
assert.equal((openGallery.match(/class="sourced-photo"/g)||[]).length,17);
assert.equal((openGallery.match(/loading="lazy"/g)||[]).length,17);
assert.ok(openGallery.indexOf('artist-fixture-16.jpg')<openGallery.indexOf('artist-fixture-0.jpg'));
assert.ok(openGallery.includes('data-gallery-step="1"')&&openGallery.includes('tabindex="0"'));
console.log('PASS 17 unique fixture photos, lazy loading, date order, navigation controls retained.');
const mockTrack={scrollLeft:0,querySelector:()=>({getBoundingClientRect:()=>({width:100})}),scrollBy({left}){this.scrollLeft=Math.max(0,Math.min(16*112,this.scrollLeft+left))}};
for(let i=0;i<15;i++)galleryCtx.window.TracklineGalleryControl.move(mockTrack,1,'auto');
assert.equal(mockTrack.scrollLeft,15*112,'navigate to sixteenth fixture photo');
galleryCtx.window.TracklineGalleryControl.move(mockTrack,1,'auto');
assert.equal(mockTrack.scrollLeft,16*112,'navigate to seventeenth fixture photo');
galleryCtx.window.TracklineGalleryControl.move(mockTrack,-1,'auto');
assert.equal(mockTrack.scrollLeft,15*112,'navigate backward');
console.log('PASS gallery navigation step to photos 16 and 17 and back.');
