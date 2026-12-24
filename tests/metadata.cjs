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

function verifiedGovernmentPhoto(p){
 const tainan=p.credit==='臺南市政府新聞及國際關係處新聞傳播科'&&p.license==='臺南市政府網站資料開放宣告（署名）'&&p.licenseUrl==='https://www.tainan.gov.tw/cp.aspx?n=13612'&&p.permissionSource===p.licenseUrl&&[
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8853246&sms=9748','/002/FS01/1/relpic/9748/8853246/'],
 ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8787061','/001/Upload/1/relpic/9748/8787061/'],
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7737638','/001/Upload/1/relpic/9748/7737638/'],
 ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8714285','/001/Upload/1/relpic/9748/8714285/'],
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7942083','/001/Upload/1/relpic/9748/7942083/'],
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7942116','/001/Upload/1/relpic/9748/7942116/'],
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8712305','/001/Upload/1/relpic/9748/8712305/'],
 ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8712399','/001/Upload/1/relpic/9748/8712399/']
 ].some(([a,b])=>p.page===a&&p.url.startsWith('https://w3fs.tainan.gov.tw'+b)&&/^[a-f0-9-]+@710x470\.jpg$/.test(p.url.slice(('https://w3fs.tainan.gov.tw'+b).length)));
 const kogl=p.credit==='대한체육회 홍보실（韩国体育会宣传室）'&&p.license==='KOGL Type 1 / 공공누리 1유형（署名）'&&p.licenseUrl==='https://www.kogl.or.kr/info/licenseType1.do'&&p.permissionSource===p.page&&p.page==='https://www.sports.or.kr/sports/bbs/BMSR00001/view.do?bbsId=BMSR00001&boardId=71259&menuNo=200024'&&[2,3].some(i=>p.url==='https://www.sports.or.kr/sports/cmmn/file/fileDown.do?menuNo=200024&atchFileId=a7a3783de7334aab88a65fdc633d533d&fileSn='+i);
 const hualien=p.credit==='花蓮縣政府'&&p.license==='花蓮縣政府網站資料開放宣告（署名）'&&p.licenseUrl==='https://www.hl.gov.tw/cp.aspx?n=32789'&&p.permissionSource===p.licenseUrl&&p.page==='https://www.hl.gov.tw/News_Content.aspx?n=32725&s=234542'&&/^https:\/\/ws\.hl\.gov\.tw\/001\/Upload\/399\/relpic\/25832\/234542\/[a-f0-9-]+\.jpg$/.test(p.url);
 const daejeon=p.page==='https://daejeon.go.kr/drh/drhStoryDaejeonView.do?boardId=blog_0001&categorySeq=296&menuSeq=1629&ntatcSeq=138867&pageIndex=1'&&p.permissionSource===p.page&&p.url==='https://daejeon.go.kr/FileUpload/BEF/ION/administration/storyDaejeon/s013d6/__icsFiles/artimage/2013/10/02/c013d6/1LJH_8838.JPG'&&p.credit==='大田广域市'&&p.license==='KOGL Type 1'&&p.licenseUrl==='https://www.kogl.or.kr/info/licenseType1.do';
 const taoyuan=p.page==='https://news.tycg.gov.tw/News_Content.aspx?n=5016&s=1601314&sms=7885'&&p.url==='https://ws.tycg.gov.tw/001/Upload/1/relpic/7885/1601314/1e85d8e9-df80-49e2-88ad-a42ca2228f07@710x470.jpg'&&p.credit==='桃園市政府新聞處'&&p.license==='桃園市政府網站資料開放規範（署名）'&&p.licenseUrl==='https://webopenapi.tycg.gov.tw/cp.aspx?n=3423'&&p.permissionSource===p.licenseUrl;
 return tainan||kogl||hualien||daejeon||taoyuan;
}
for(const v of Object.values(data.artists)){if(!v.photo?.localPath)continue;assert.ok(fs.existsSync(v.photo.localPath));assert.ok(verifiedGovernmentPhoto(v.photo)||(v.photo.credit==='臺南市政府新聞及國際關係處'&&v.photo.license==='臺南市政府網站資料開放宣告（署名）'&&v.photo.licenseUrl==='https://www.tainan.gov.tw/cp.aspx?n=13612'&&v.photo.permissionSource===v.photo.licenseUrl&&['https://commons.wikimedia.org/wiki/File:EPEX_2022_(3).jpg','https://commons.wikimedia.org/wiki/File:Evnne_Tainan_2024.jpg'].includes(v.photo.page))||v.photo.licenseUrl.startsWith('https://creativecommons.org/')||(v.photo.license==='Public domain'&&v.photo.licenseUrl===v.photo.page&&v.photo.page.startsWith('https://commons.wikimedia.org/')||(v.photo.credit==='©Chapter-I'&&v.photo.license==='新闻稿图片使用许可（署名）'&&v.photo.permissionSource===v.photo.page&&['https://prtimes.com/main/html/rd/p/000003204.000064643.html','https://prtimes.com/main/html/rd/p/000003205.000064643.html'].includes(v.photo.page))));assert.ok(v.photo.localW>0&&v.photo.localH>0);}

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

// Licensed government photos must actually be rendered and carry source attribution.
for(const id of ['member-2pm-taecyeon','member-apink-eunji','member-girls-generation-hyoyeon','member-2pm-junho','member-shinee-minho','artist-ftisland','artist-girl-s-day','artist-epex','artist-evnne','artist-apink']){let html='';const ctx=vm.createContext({URL,location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:data},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,v)=>html=v})})}});vm.runInContext(fs.readFileSync('metadata.js','utf8'),ctx);const x=data.artists[id];for(const p of [x?.photo,...(x?.photos??[])].filter(v=>v&&verifiedGovernmentPhoto(v)))assert.ok(html.includes(p.localPath),'government gallery not rendered: '+id);}

for(const id of ["artist-epex","artist-evnne"]){const x=data.artists[id];const list=[x.photo,...(x.photos??[])].filter(Boolean);assert.ok(new Set(list.filter(p=>p.localPath).map(p=>p.localSha256)).size>=5, id+" gallery requires five distinct local licensed photos")};
