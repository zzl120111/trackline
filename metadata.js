'use strict';
(()=>{
 const db=window.TracklineMetaData??{},e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const n=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
 const web=(x,host)=>{try{const u=new URL(x);return u.protocol==='https:'&&(!host||u.hostname===host)?u.href:null}catch{return null}};
 const href=(url,text)=>{const u=web(url);return u?'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(text)+'</a>':''};
 const has=(db,k)=>Object.prototype.hasOwnProperty.call(db,k)?db[k]:null;
 function view(x,h){
  if(!x)return '';
  const fields=(x.fields??[]).filter(v=>Array.isArray(v)&&v[0]&&v[1]&&web(v[2])).map(([k,v,u])=>'<dt>'+e(k)+'</dt><dd>'+e(v)+' <small>· '+href(u,'出处')+'</small></dd>').join('');
  // Photos are a primary image plus an optional array of independently sourced images.
  function photoItem(p){
   if(!p||typeof p!=='object'||p.qualityExcluded)return '';
   const local=/^assets\/artist-photos\/(?:artist|member)-[a-z0-9-]+\.(?:jpg|png|webp)$/.test(p.localPath??'')&&Number.isInteger(p.localW)&&Number.isInteger(p.localH)?'../'+p.localPath:null;
   const press=local&&p.permissionSource===p.page&&['https://prtimes.com/main/html/rd/p/000003204.000064643.html','https://prtimes.com/main/html/rd/p/000003205.000064643.html'].includes(p.page)&&p.credit==='©Chapter-I'&&p.license==='新闻稿图片使用许可（署名）';
   const tainan=local&&p.credit==='臺南市政府新聞及國際關係處'&&p.license==='臺南市政府網站資料開放宣告（署名）'&&p.licenseUrl==='https://www.tainan.gov.tw/cp.aspx?n=13612'&&p.permissionSource===p.licenseUrl&&['https://commons.wikimedia.org/wiki/File:EPEX_2022_(3).jpg','https://commons.wikimedia.org/wiki/File:Evnne_Tainan_2024.jpg'].includes(p.page);
   const govTainan=local&&p.credit==='臺南市政府新聞及國際關係處新聞傳播科'&&p.license==='臺南市政府網站資料開放宣告（署名）'&&p.licenseUrl==='https://www.tainan.gov.tw/cp.aspx?n=13612'&&p.permissionSource===p.licenseUrl&&[
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8853246&sms=9748','/002/FS01/1/relpic/9748/8853246/'],
    ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8787061','/001/Upload/1/relpic/9748/8787061/'],
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7737638','/001/Upload/1/relpic/9748/7737638/'],
    ['https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8714285','/001/Upload/1/relpic/9748/8714285/'],
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7942083','/001/Upload/1/relpic/9748/7942083/'],
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7942116','/001/Upload/1/relpic/9748/7942116/'],
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8712305','/001/Upload/1/relpic/9748/8712305/'],
    ['https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8712399','/001/Upload/1/relpic/9748/8712399/']
   ].some(([page,prefix])=>p.page===page&&web(p.url,'w3fs.tainan.gov.tw')&&new URL(p.url).pathname.startsWith(prefix)&&/^[a-f0-9-]+@710x470\.jpg$/.test(new URL(p.url).pathname.slice(prefix.length)));
   const govKogl=local&&p.credit==='대한체육회 홍보실（韩国体育会宣传室）'&&p.license==='KOGL Type 1 / 공공누리 1유형（署名）'&&p.licenseUrl==='https://www.kogl.or.kr/info/licenseType1.do'&&p.permissionSource===p.page&&p.page==='https://www.sports.or.kr/sports/bbs/BMSR00001/view.do?bbsId=BMSR00001&boardId=71259&menuNo=200024'&&[2,3].some(i=>p.url==='https://www.sports.or.kr/sports/cmmn/file/fileDown.do?menuNo=200024&atchFileId=a7a3783de7334aab88a65fdc633d533d&fileSn='+i);
   const govHualien=local&&p.credit==='花蓮縣政府'&&p.license==='花蓮縣政府網站資料開放宣告（署名）'&&p.licenseUrl==='https://www.hl.gov.tw/cp.aspx?n=32789'&&p.permissionSource===p.licenseUrl&&p.page==='https://www.hl.gov.tw/News_Content.aspx?n=32725&s=234542'&&/^https:\/\/ws\.hl\.gov\.tw\/001\/Upload\/399\/relpic\/25832\/234542\/[a-f0-9-]+\.jpg$/.test(p.url);
   const govDaejeon=local&&p.page==='https://daejeon.go.kr/drh/drhStoryDaejeonView.do?boardId=blog_0001&categorySeq=296&menuSeq=1629&ntatcSeq=138867&pageIndex=1'&&p.permissionSource===p.page&&p.url==='https://daejeon.go.kr/FileUpload/BEF/ION/administration/storyDaejeon/s013d6/__icsFiles/artimage/2013/10/02/c013d6/1LJH_8838.JPG'&&p.credit==='大田广域市'&&p.license==='KOGL Type 1'&&p.licenseUrl==='https://www.kogl.or.kr/info/licenseType1.do';
   const govTaoyuan=local&&p.page==='https://news.tycg.gov.tw/News_Content.aspx?n=5016&s=1601314&sms=7885'&&p.url==='https://ws.tycg.gov.tw/001/Upload/1/relpic/7885/1601314/1e85d8e9-df80-49e2-88ad-a42ca2228f07@710x470.jpg'&&p.credit==='桃園市政府新聞處'&&p.license==='桃園市政府網站資料開放規範（署名）'&&p.licenseUrl==='https://webopenapi.tycg.gov.tw/cp.aspx?n=3423'&&p.permissionSource===p.licenseUrl;
   const govThird=local&&[["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7563526","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7563526/61117a54-f776-44aa-9cf1-1900a77dabe1@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7563526","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7563526/753c65b9-94a2-4351-9882-290b7414fa31@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7574092","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7574092/97cac7a1-609f-41a8-8057-fe0cee82c903@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=7574092","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7574092/0e353e67-db12-4da3-adba-bea7be771566@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/8b6f5335-0202-4c6b-a034-e011d5e43c3d@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/b95651df-bace-40c9-91ab-7f1a29d4d136@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=7579109","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/7579109/301fb3cb-dada-4cd9-8554-240b9ce7e0a2@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/6068242c-465e-4c70-a802-9f735aead4a3@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/2d05bbdf-a8b4-4857-8c3e-b2598feae678@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/e2964247-1b79-442f-942e-a3d65c913f2c@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608786","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608786/78b0fda8-a524-4579-a2a7-ace128e4b3f0@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/news_content.aspx?n=13370&s=8608837","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608837/0007fcf5-23d5-4843-82a5-0478c8116d7f@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/8923cb9e-55f7-45a0-be37-18aefeeadd67@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/343ef23f-49aa-4b16-b087-a960945940aa@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610108","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610108/8e033d5b-446e-4abc-b924-fec9f77bc7cc@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8610175","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8610175/f19c1615-e5d8-4ffc-9d63-e72ffc40219b@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/c91b6e2b-2c52-4217-bbb0-3786111ac201@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/e2bb7c56-552f-4021-adde-aefa49f62f74@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608810","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608810/763932bc-57c3-4f4c-ba24-1fadcc07e285@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608842","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608842/3fc10e49-8bf8-44cb-a1d3-f17cd3cdcc86@710x470.png","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8608842","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8608842/13e59710-973e-466e-86a4-68a8f4548070@710x470.png","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232874&sms=25832","https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232874/9c9e8df5-c888-44ca-acb8-4755929d2da9.jpg","花蓮縣政府","花蓮縣政府網站資料開放宣告（署名）","https://www.hl.gov.tw/cp.aspx?n=32789"],["https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920&sms=25832","https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/63dff4aa-d4ee-4dc8-bbac-a8575a492d0d.jpg","花蓮縣政府","花蓮縣政府網站資料開放宣告（署名）","https://www.hl.gov.tw/cp.aspx?n=32789"],["https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920&sms=25832","https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/0ea58b6a-9c6d-4fba-b32f-235ba2fc4312.jpg","花蓮縣政府","花蓮縣政府網站資料開放宣告（署名）","https://www.hl.gov.tw/cp.aspx?n=32789"],["https://www.dvidshub.net/image/7267990/2022-katusa-us-soldier-friendship-week-k-pop-concert","https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267990/2000w_q95.jpg","Cpl. Estevan Hidalgo / U.S. Army via DVIDS","Public domain（DVIDS 原条目标示）","https://www.dvidshub.net/about/copyright"],["https://www.dvidshub.net/image/7267986/2022-katusa-us-soldier-friendship-week-k-pop-concert","https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267986/2000w_q95.jpg","Cpl. Estevan Hidalgo / U.S. Army via DVIDS","Public domain（DVIDS 原条目标示）","https://www.dvidshub.net/about/copyright"],["https://www.dvidshub.net/image/7267989/2022-katusa-us-soldier-friendship-week-k-pop-concert","https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2206/7267989/2000w_q95.jpg","Cpl. Estevan Hidalgo / U.S. Army via DVIDS","Public domain（DVIDS 原条目标示）","https://www.dvidshub.net/about/copyright"],["https://www.ntpc.gov.tw/ch/home.jsp?dataserno=201803160015&id=28&mcustomize=news_view.jsp&parentpath=0%2C6%2C27","https://www.ntpc.gov.tw/uploaddowndoc?file=news/201803161444331.jpg&filedisplay=%E6%B7%A1%E5%8F%A4%E5%85%AC%E9%97%9C%E7%85%A7%EF%BC%9A%E5%8D%97%E9%9F%93%E5%A5%B3%E5%9C%98EXID%E4%BA%BA%E6%B0%A3%E6%88%90%E5%93%A1%E5%93%88%E5%A6%AE%E6%89%8B%E8%A3%A1%E6%8B%BF%E8%91%97%E6%96%87%E5%8C%96%E5%B1%80%E6%89%80%E5%87%BA%E7%89%88%E7%9A%84%E9%9F%93%E6%96%87%E7%89%88%E6%96%87%E5%8C%96%E5%9C%B0%E5%9C%96%E3%80%82.jpg&flag=pic","新北市立淡水古蹟博物館（淡古公關照）／新北市政府","新北市政府網站資料開放宣告（署名）","https://www.ntpc.gov.tw/ch/home.jsp?id=a1e9c949d23835d7"],["https://www.ntpc.gov.tw/ch/home.jsp?dataserno=201803160015&id=28&mcustomize=news_view.jsp&parentpath=0%2C6%2C27","https://www.ntpc.gov.tw/uploaddowndoc?file=news/201803161445362.jpg&filedisplay=%E6%B7%A1%E5%8F%A4%E5%85%AC%E9%97%9C%E7%85%A7%EF%BC%9A%E5%8D%97%E9%9F%93%E7%AF%80%E7%9B%AE%E3%80%8A%E7%AA%AE%E9%81%8A%E8%B1%AA%E8%8F%AF%E5%9C%98%E3%80%8B%E9%80%A0%E8%A8%AA%E6%B7%A1%E6%B0%B4%E3%80%82.jpg&flag=pic","新北市立淡水古蹟博物館（淡古公關照）／新北市政府","新北市政府網站資料開放宣告（署名）","https://www.ntpc.gov.tw/ch/home.jsp?id=a1e9c949d23835d7"],["https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/33fd6090-3726-4880-a23f-cf40659b78c9@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/1445228e-2cb5-4661-b31c-2d39ccb6e7d5@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://info.tainan.gov.tw/News_Content.aspx?n=25742&s=8788960","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788960/6f14ddcd-2744-468e-9a37-f7aa73f8e812@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.flickr.com/photos/jus10h/54231203684","https://live.staticflickr.com/65535/54231203684_fa7d59224a_b.jpg","Justin Higuchi","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],["https://www.flickr.com/photos/jus10h/54230960276","https://live.staticflickr.com/65535/54230960276_76cfd5a02c_b.jpg","Justin Higuchi","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/e4d9e62d-3e5c-4c0d-ba26-09794c7e7350/17b02dbd-801b-4fb5-9186-2359d18d051b/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/9f7ebc18-b6d8-4595-b38d-cfb15ba6858b/9f521301-0aab-42c9-8e43-9372d792124a/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/1967ef15-2210-41df-9d6b-8d02131c9166/c64a9afd-7f2b-41b4-b7a6-3bec01128f1a/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/8bdbcbf0-a296-468f-a43f-dffd815aaa7d/d15d94a2-da54-4f0b-9caf-035b6770a036/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/a7886a0f-6199-4707-983a-e0a4bc8b4cc5/2363f7c1-9c00-4b65-9781-94c349aa4d60/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a","https://image.static.bstage.in/cdn-cgi/image/metadata=none/ateez/5be6a0a0-0e8a-4970-8dcd-a9640badf19c/912ce0db-4ce7-4920-acc5-ada5481389d3/ori.jpg","ATEEZ Official Platform (https://ateez.kqent.com/)","FOR. ATINY — official board external-sharing permission with attribution","https://ateez.kqent.com/en/contents/68a6a1cea6e8d36306dd178a"],["https://news.tycg.gov.tw/News_Content.aspx?n=5016&s=1413277","https://ws.tycg.gov.tw/001/Upload/1/relpic/7885/1413277/5f0f9c89-f2d5-4c3a-9f6f-bbb1363afd2c.jpg","桃園市政府新聞處","桃園市政府暨所屬機關網站資料開放宣告（署名）","https://webopenapi.tycg.gov.tw/cp.aspx?n=3423"],["https://culture.tycg.gov.tw/News_Content.aspx?n=11103&s=1367982","https://ws.tycg.gov.tw/001/Upload/111/relpic/14561/1367982/f4450f48-4909-4cbc-9f26-0087b31f8509.jpg","桃園市政府文化局（教育推廣組）","政府資料開放授權條款-第1版","https://www.tycg.gov.tw/cp.aspx?n=5847&s=1314"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8788619","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788619/c1e4c67c-430c-4eca-9765-975e43e7b1ca@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.flickr.com/photos/mduangdara/20351961736/","https://live.staticflickr.com/427/20351961736_82f0bb4daf_b.jpg","mduangdara / techjunkie452","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/davidjlee/55535114252/","https://live.staticflickr.com/65535/55535114252_09da1e2748_b.jpg","David Lee","CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8788951","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788951/0d0845d8-c8d5-4371-99de-8f6121992d00@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.tainan.gov.tw/News_Content.aspx?n=13370&s=8788951","https://w3fs.tainan.gov.tw/001/Upload/1/relpic/9748/8788951/caedb8ab-ac88-4cc0-81cb-d2fbc1903488@710x470.jpg","臺南市政府新聞及國際關係處新聞傳播科","臺南市政府網站資料開放宣告（署名）","https://www.tainan.gov.tw/cp.aspx?n=13612"],["https://www.taichung.gov.tw/8868/8872/9962/3053404","https://www.taichung.gov.tw/media/1283273/%E5%A5%B3%E5%9C%98baby-dont-cry%E4%BB%8A%E6%97%A5%E4%B9%9F%E7%89%B9%E5%88%A5%E5%87%BA%E5%B8%AD%E8%A8%98%E8%80%85%E6%9C%83%E8%88%87%E5%A4%A7%E5%AE%B6%E4%BA%92%E5%8B%95.jpg","臺中市政府新聞局","臺中市政府網站資料開放宣告（署名）","https://www.taichung.gov.tw/13599/post"],["https://www.flickr.com/photos/davidjlee/54382519457/","https://live.staticflickr.com/65535/54382519457_819bab4a33_b.jpg","David Lee","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],["https://www.flickr.com/photos/davidjlee/55536294929/","https://live.staticflickr.com/65535/55536294929_2f14b6ec02_b.jpg","David Lee","CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"],["https://www.flickr.com/photos/davidjlee/55044092307/","https://live.staticflickr.com/65535/55044092307_e599113493_b.jpg","David Lee","CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"],["https://www.flickr.com/photos/mduangdara/36639834502/","https://live.staticflickr.com/4348/36639834502_5721bb6478_b.jpg","techjunkie452","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/davidjlee/55045249089/","https://live.staticflickr.com/65535/55045249089_c57e93c035_b.jpg","David Lee","CC BY 4.0","https://creativecommons.org/licenses/by/4.0/"],["https://www.flickr.com/photos/paparazzistudio/9082923296/","https://live.staticflickr.com/3793/9082923296_908ff60095_b.jpg","KIYOUNG KIM (paparazzistudio)","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],["https://www.flickr.com/photos/koreanet/8031994317/","https://live.staticflickr.com/8456/8031994317_7901a2d5c6_b.jpg","Korea.net / KOCIS / Jeon Han","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/koreanet/8031990858/","https://live.staticflickr.com/8318/8031990858_188431a811_b.jpg","Korea.net / KOCIS / Jeon Han","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/20499928271/","https://live.staticflickr.com/463/20499928271_ffc55984ee_b.jpg","mduangdara","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/20306956709/","https://live.staticflickr.com/536/20306956709_a833d21bc0_b.jpg","mduangdara","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/scottfusion/445146301/","https://live.staticflickr.com/199/445146301_f35b1420c6_z.jpg","Scott McLaughlin","CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"],["https://www.flickr.com/photos/mduangdara/29049652285/","https://live.staticflickr.com/8782/29049652285_b8da100e3e_b.jpg","mduangdara","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920","https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/b4f94885-2520-4a71-a667-834540d4321e.jpg","花蓮縣政府新聞科","花蓮縣政府網站資料開放宣告（署名）","https://www.hl.gov.tw/cp.aspx?n=32789"],["https://www.hl.gov.tw/News_Content.aspx?n=32725&s=232920","https://ws.hl.gov.tw/001/Upload/399/relpic/25832/232920/dd5b8554-5e96-4f0b-85c7-2253277ed810.jpg","花蓮縣政府新聞科","花蓮縣政府網站資料開放宣告（署名）","https://www.hl.gov.tw/cp.aspx?n=32789"],["https://www.flickr.com/photos/mduangdara/28689086324/","https://live.staticflickr.com/8270/28689086324_fa78346cf5_b.jpg","techjunkie452 (mduangdara)","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/29311686115/","https://live.staticflickr.com/7493/29311686115_dc3082e559_b.jpg","techjunkie452 (mduangdara)","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/36001079933/","https://live.staticflickr.com/4372/36001079933_d2402ebe9d_b.jpg","techjunkie452 (mduangdara)","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/36639734862/","https://live.staticflickr.com/4432/36639734862_a601376a86_b.jpg","techjunkie452 (mduangdara)","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"],["https://www.flickr.com/photos/mduangdara/36810271345/","https://live.staticflickr.com/4333/36810271345_69b998d11f_b.jpg","techjunkie452 (mduangdara)","CC BY-SA 2.0","https://creativecommons.org/licenses/by-sa/2.0/"]].some(([page,url,credit,license,lic])=>p.page===page&&p.url===url&&p.credit===credit&&p.license===license&&p.licenseUrl===lic&&(p.permissionSource===lic||(page.startsWith("https://www.flickr.com/photos/")&&p.permissionSource===page)));
   const government=govTainan||govKogl||govHualien||govDaejeon||govTaoyuan||govThird;
   const img=local||web(p.url,'upload.wikimedia.org'),liz=(government?web(p.licenseUrl):null)||(tainan?web(p.licenseUrl,'www.tainan.gov.tw'):null)||(press?web(p.permissionSource,'prtimes.com'):null)||web(p.licenseUrl,'creativecommons.org')||(p.license==='Public domain'&&p.licenseUrl===p.page?web(p.licenseUrl,'commons.wikimedia.org'):null),pw=local?p.localW:p.w,ph=local?p.localH:p.h;
   if(!img||!liz||!(government||press||web(p.page,'commons.wikimedia.org'))||!Number.isInteger(pw)||!Number.isInteger(ph)||pw<=0||ph<=0)return '';
   return '<figure class="sourced-photo"><img src="'+e(img)+'" alt="'+e(p.alt)+'" width="'+pw+'" height="'+ph+'" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer"><figcaption>'+e(p.date)+(p.dateNote?'（'+e(p.dateNote)+'）':'')+' · '+e(p.credit)+' · '+href(p.page,'图源')+' · '+href(liz,p.license)+' · '+e(local?p.localNote:'未裁切')+'</figcaption></figure>';
  }
  // Dates, not ingestion order, determine gallery order; unknown dates are last.
  const dateKey=p=>{const v=String(p?.date??'').trim();return /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(v)?v+(v.length===4?'-99-99':v.length===7?'-99':''):'9999-99-99'};
  const timeKey=p=>{const v=String(p?.captureTime??p?.time??'').trim();return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(v)?v.padEnd(8,':00'):'99:99:99'};
  const seqKey=p=>Number.isFinite(p?.sequence)?p.sequence:Number.MAX_SAFE_INTEGER;
  const seenPhotos=new Set(),photoRows=[];
  for(const p of [x.photo,...(Array.isArray(x.photos)?x.photos:[])]){if(!p)continue;const id=p.localSha256||p.localPath||p.url||p.page;if(!id||seenPhotos.has(id))continue;const item=photoItem(p);if(item){seenPhotos.add(id);photoRows.push({item,date:dateKey(p),time:timeKey(p),sequence:seqKey(p),id:String(id)})}}
  photoRows.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.sequence-b.sequence||a.id.localeCompare(b.id));
  const photoHtml=photoRows.map(row=>row.item).join('');
  const photo=photoRows.length>1?'<div class="artist-gallery" aria-label="艺人照片图集"><div class="gallery-toolbar"><p class="gallery-count">艺人照片 · '+photoRows.length+' 张</p><div class="gallery-controls"><button type="button" data-gallery-step="-1" aria-label="上一张照片">‹ 上一张</button><button type="button" data-gallery-step="1" aria-label="下一张照片">下一张 ›</button></div></div><div class="gallery-track" role="region" aria-label="照片图集，可横向滑动" tabindex="0">'+photoHtml+'</div></div>':photoHtml;
  const m=x.player, play=m&&/^\d{6,14}$/.test(m.albumId)&&(!m.trackId||/^\d{6,14}$/.test(m.trackId))?'https://embed.music.apple.com/us/album/'+m.albumId+(m.trackId?'?i='+m.trackId:''):'';
  const media=play?'<p class="muted">发行资料来源：'+href(play.replace('embed.music.apple.com','music.apple.com'),'Apple Music')+'</p>':'';
  const c=x.cover, cu=web(c?.url), providers={
   'Spotify':{image:/^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)\/image\/[0-9a-f]+$/,source:/^https:\/\/open\.spotify\.com\/(?:album|track)\/[A-Za-z0-9]+/},
   'Apple Music':{image:/^https:\/\/is[0-9]+(?:-ssl)?\.mzstatic\.com\/image\/thumb\//,source:/^https:\/\/music\.apple\.com\//},
   'Bugs':{image:/^https:\/\/(?:image\.bugsm\.co\.kr|image\.bugs\.co\.kr)\/album\//,source:/^https:\/\/music\.bugs\.co\.kr\/(?:album|track)\//},
   'Melon':{image:/^https:\/\/(?:cdnimg\.melon\.co\.kr|cdnimg\.melon\.com)\/.*album\//,source:/^https:\/\/www\.melon\.com\/(?:album|song)\//},
   'QQ Music':{image:/^https:\/\/(?:y\.gtimg\.cn|qpic\.y\.qq\.com)\/music\/photo_new\//,source:/^https:\/\/(?:y\.qq\.com|u\.y\.qq\.com)\//},
   'Universal Music Japan':{image:/^https:\/\/content-jp\.umgi\.net\//,source:/^https:\/\/www\.universal-music\.co\.jp\//},
   'Warner Music Japan':{image:/^https:\/\/prod-v2-assets\.wmg\.jp\//,source:/^https:\/\/wmg\.jp\//},
   'Apink Japan official':{image:/^https:\/\/apink-japan\.com\//,source:/^https:\/\/apink-japan\.com\//},
   'Block B Japan official':{image:/^https:\/\/blockb\.jp\//,source:/^https:\/\/blockb\.jp\//},
   'EVNNE Japan official':{image:/^https:\/\/d1rjcmiyngzjnh\.cloudfront\.net\//,source:/^https:\/\/evnne\.jp\//},
   'Tokuma Japan Communications':{image:/^https:\/\/www\.tkma\.co\.jp\//,source:/^https:\/\/www\.tkma\.co\.jp\//},
   'CNBLUE Japan official':{image:/^https:\/\/(?:www\.cnblue-official\.jp|static\.wixstatic\.com)\//,source:/^https:\/\/www\.cnblue-official\.jp\//},
   'YG Entertainment':{image:/^https:\/\/(?:www\.)?ygfamily\.com\//,source:/^https:\/\/(?:www\.)?ygfamily\.com\//},
   'FNC Entertainment':{image:/^https:\/\/(?:www\.)?fncent\.com\/files\//,source:/^https:\/\/(?:www\.)?fncent\.com\/\?bid=album/},
   'Victor Entertainment Japan':{image:/^https:\/\/www\.jvcmusic\.co\.jp\/img\/jackets\//,source:/^https:\/\/www\.jvcmusic\.co\.jp\/-\/Discography\//},
   'BTS Japan Official':{image:/^https:\/\/officialsite\.cds-jp\.online\/migs\/bts\/files_jacket\/single\/(?:PCCA-04229|PCCA-04121|PCCA-04360)\.jpg$/,source:/^https:\/\/bts-official\.jp\/discography\/(?:57318fb6fb0f|01e3a2cff1e6|119dd4ede3f1)(?:\?|$)/},
   'JYP Entertainment':{image:/^https:\/\/d1meds70430yck\.cloudfront\.net\//,source:/^https:\/\/(?:straykids|kickflip|jyp|itzy|nmixx|nexz)\.jype\.com\/discography\//},
   'ITZY Japan Official':{image:/^https:\/\/s3-aop\.plusmember\.jp\/prod\/public\/itzy\/contents\/discography\//,source:/^https:\/\/www\.itzyjapan\.com\/discography\/detail\//},
   'Universal Music Japan Special':{image:/^https:\/\/sp\.universal-music\.co\.jp\/izone\//,source:/^https:\/\/sp\.universal-music\.co\.jp\/izone\//},
   'Universal Music Japan Store':{image:/^https:\/\/store\.universal-music\.co\.jp\/cdn\/shop\/files\//,source:/^https:\/\/store\.universal-music\.co\.jp\/(?:products\/|collections\/myname\/products\/)/},
   'Billboard JAPAN':{image:/^https:\/\/www\.billboard-japan\.com\/scale\/jackets\//,source:/^https:\/\/www\.billboard-japan\.com\/goods\/detail\//},
   'Genie':{image:/^https:\/\/image\.genie\.co\.kr\/Y\/IMAGE\/IMG_ALBUM\//,source:/^https:\/\/www\.genie\.co\.kr\/detail\/albumInfo/},
   'Melon':{image:/^https:\/\/cdnimg\.melon\.co\.kr\/cm2\/album\/images\//,source:/^https:\/\/www\.melon\.com\/album\/detail\.htm/},
   'BOYNEXTDOOR Japan official':{image:/^https:\/\/image\.weversejapan\.com\/official\/live\/boynextdoor\/contents\/Discography\//,source:/^https:\/\/boynextdoor-official\.jp\/Discography\//},
   'TWS Japan official':{image:/^https:\/\/image\.weversejapan\.com\/official\/live\/tws\/contents\/Discography\//,source:/^https:\/\/tws-official\.jp\/Discography\//},
   'PLAVE Japan official':{image:/^https:\/\/image\.weversejapan\.com\/official\/live\/plave\/contents\/Discography\//,source:/^https:\/\/plave-official\.jp\/Discography\//},
   'Wikimedia Commons':{image:/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//,source:/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/}
  },provider=providers[c?.provider], coverSource=provider&&web(c?.source)&&provider.source.test(c.source)?c.source:null, allowedLocal=c&&/^assets\/release-covers\/[a-z0-9-]+\.(?:png|jpg|webp)$/.test(c.localPath??'')&&typeof c.license==='string'&&!!c.license&&c.provider==='Wikimedia Commons';
  const exactOfficialPairs=[["Universal Music Japan Special","https://sp.universal-music.co.jp/izone/190206/","https://sp.universal-music.co.jp/izone/190206/images/Type_A.jpg"],["Universal Music Japan Special","https://sp.universal-music.co.jp/izone/190206/","https://sp.universal-music.co.jp/izone/190206/images/Type_B.jpg"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch80519","https://store.universal-music.co.jp/cdn/shop/files/UPCH-80519_efe2d805-962e-48ab-83e9-0a7bb52494a1_1440x1440.jpg?v=1747513801"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch80520","https://store.universal-music.co.jp/cdn/shop/files/UPCH-80520_1440x1440.jpg?v=1747514604"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch80522","https://store.universal-music.co.jp/cdn/shop/files/UPCH-80522_1440x1440.jpg?v=1747514701"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch80523","https://store.universal-music.co.jp/cdn/shop/files/UPCH-80523_1440x1440.jpg?v=1747514285"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch20561","https://store.universal-music.co.jp/cdn/shop/files/UPCH-20561_32edb0c3-14c3-49f0-8474-a46211285195_1440x1440.jpg?v=1747519023"],["Universal Music Japan Store","https://store.universal-music.co.jp/products/upch20562","https://store.universal-music.co.jp/cdn/shop/files/UPCH-20562_7a11a6d7-aa1c-4de2-aa97-f9853d1b8c49_1440x1440.jpg?v=1747518219"],["ITZY Japan Official","https://www.itzyjapan.com/discography/detail/1/","https://s3-aop.plusmember.jp/prod/public/itzy/contents/discography/8e353057ba26747c74a1f87a994d52d0.jpeg"],["Universal Music Japan Special","https://sp.universal-music.co.jp/izone/190206/","https://sp.universal-music.co.jp/izone/190206/images/WIZ_01.jpg"],["JYP Entertainment","https://kickflip.jype.com/discography/816e3l0w","https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584484256-b1f5d402.webp"],["JYP Entertainment","https://kickflip.jype.com/discography/arlpdybv","https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584444149-7c0c4c4c.webp"],["JYP Entertainment","https://kickflip.jype.com/discography/t0rde26b","https://d1meds70430yck.cloudfront.net/artists/kickflip/albums/1763584348760-95e4e279.webp"],["JYP Entertainment","https://straykids.jype.com/discography/vuykzg89","https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_NOT.jpg"],["JYP Entertainment","https://straykids.jype.com/discography/72f8fi4f","https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_WHO.jpg"],["JYP Entertainment","https://straykids.jype.com/discography/ph98aap6","https://d1meds70430yck.cloudfront.net/artist/straykids/I_am_YOU.jpg"],["JYP Entertainment","https://straykids.jype.com/discography/7nwhy7vu","https://d1meds70430yck.cloudfront.net/artist/straykids/MIROH.jpg"],["JYP Entertainment","https://straykids.jype.com/discography/nj0n3459","https://d1meds70430yck.cloudfront.net/artist/straykids/LEVANTER.jpg"],["JYP Entertainment","https://nexz.jype.com/discography/i4k507u4","https://d1meds70430yck.cloudfront.net/artist/nexz/a159987ddca84f248d6507b94cb75886-_RTV_cover_3000.png"],["BOYNEXTDOOR Japan official","https://boynextdoor-official.jp/Discography/1e938b7ad96e","https://image.weversejapan.com/official/live/boynextdoor/contents/Discography/1b9aa043a1fe454eb122b41ca9a40017.jpg"],["BOYNEXTDOOR Japan official","https://boynextdoor-official.jp/Discography/ca6e69325e66","https://image.weversejapan.com/official/live/boynextdoor/contents/Discography/117062f48ce0424b94a6213d438fddf9.jpg"],["TWS Japan official","https://tws-official.jp/Discography/0fc3893f09ce","https://image.weversejapan.com/official/live/tws/contents/Discography/f0267550d3d84391be5e287ef059bab4.jpg"],["PLAVE Japan official","https://plave-official.jp/Discography/4a351da6ac90","https://image.weversejapan.com/official/live/plave/contents/Discography/1cb327138c5142408c90f2cac7358b73.png"],["Genie","https://www.genie.co.kr/detail/albumInfo?axnm=21047844","https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/021/047/844/21047844_1524816318133_1_600x600.JPG"],["Melon","https://www.melon.com/album/detail.htm?albumId=11588016","https://cdnimg.melon.co.kr/cm2/album/images/115/88/016/11588016_20240924115426_500.jpg?a99516557288d3e11592a569828b3ae6"],["Genie","https://www.genie.co.kr/detail/albumInfo?axnm=81145239","https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/081/145/239/81145239_1546589970743_1_600x600.JPG"],["Genie","https://www.genie.co.kr/detail/albumInfo?axnm=80902170","https://image.genie.co.kr/Y/IMAGE/IMG_ALBUM/080/902/170/80902170_1481015455501_1_600x600.JPG"],["Billboard JAPAN","https://www.billboard-japan.com/goods/detail/372265","https://www.billboard-japan.com/scale/jackets/00000079/200x_P2_G5714984W.JPG"],["Billboard JAPAN","https://www.billboard-japan.com/goods/detail/547365","https://www.billboard-japan.com/scale/jackets/00000089/200x_P2_G6254940W.JPG"],["Universal Music Japan Store","https://store.universal-music.co.jp/collections/myname/products/uicv1080","https://store.universal-music.co.jp/cdn/shop/files/UICV-1080.jpg?v=1747526281"]];
  const exactRequired=["JYP Entertainment","ITZY Japan Official","Universal Music Japan Special","Universal Music Japan Store","BOYNEXTDOOR Japan official","TWS Japan official","PLAVE Japan official","Genie","Melon","Billboard JAPAN"].includes(c?.provider),exactOK=!exactRequired||exactOfficialPairs.some(([p,s,u])=>c.provider===p&&c.source===s&&c.url===u);
  const coverUrl=exactOK&&(allowedLocal?'https://zzl120111.github.io/trackline/'+c.localPath:provider&&cu&&provider.image.test(cu)?cu:null);
  const providerLabel=c?.provider==='Spotify'?'<img src="spotify-brand-black.svg" alt="Spotify" width="92" loading="lazy">查看原发行':escProvider(c?.provider);
  function escProvider(v){return e(v??'原图来源')+' · 原图来源'}
  const artwork=coverUrl&&coverSource&&Number.isInteger(c.w)&&Number.isInteger(c.h)&&c.w>0&&c.h>0&&c.w<=2048&&c.h<=2048&&c.w/c.h>=0.5&&c.w/c.h<=2?'<figure class="release-cover"><a href="'+e(coverSource)+'" target="_blank" rel="noopener noreferrer"><img class="release-cover-art" src="'+e(coverUrl)+'" alt="'+e(c.title)+' '+(c.inherited?'所属发行封面':'正式发行封面')+'" width="'+c.w+'" height="'+c.h+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><figcaption>'+e(c.title)+' · '+(c.inherited?'所属发行封面':'发行封面')+(allowedLocal&&c.license?' · '+e(c.license):'')+'<a class="release-cover-provider" href="'+e(coverSource)+'" target="_blank" rel="noopener noreferrer">'+providerLabel+'</a></figcaption></figure>':'';
  const extra=(x.works??[]).filter(([u])=>/^(song|album)\.html\?id=[a-z0-9-]+$/.test(u)).map(([u,t])=>'<li><a href="../'+e(u)+'">'+e(t)+'</a></li>').join('');
  return fields||photo||artwork||media||extra?'<section class="panel details sourced-meta"><h2>'+e(h)+'</h2>'+(fields?'<dl>'+fields+'</dl>':'')+photo+artwork+media+(extra?'<ul>'+extra+'</ul>':'')+'</section>':'';
 }
 if(typeof document.addEventListener==='function')document.addEventListener('error',event=>{const img=event.target;if(!img?.classList?.contains('release-cover-art'))return;const figure=img.closest('figure');if(!figure||figure.querySelector('.cover-load-note'))return;img.hidden=true;const note=document.createElement('p');note.className='muted cover-load-note';note.textContent='封面原图暂未加载，可打开下方原图来源链接查看。';figure.append(note);},true);
 const key=location.pathname.split('/').pop()?.replace(/\.html$/,'');
 const root=document.querySelector('main');
 // Artist metadata belongs in the authored profile, not a second standalone card.
 // Similar field names are reconciled only when they have the same meaning; regional fandom
 // aliases, historical management and present-day labels remain separate facts.
 function fieldKey(label){
  const k=n(label).replace(/\s+/g,'').replaceAll('／','/');
  const aliases={
   '其他写法':'aliases','别名':'aliases','艺名别称':'aliases','原文写法':'aliases',
   '官方粉丝名':'fandom-official','粉丝名':'fandom-official','官方名称（粉丝）':'fandom-official',
   '应援棒名称':'lightstick-name','官方应援棒名称':'lightstick-name',
   '应援棒花名':'lightstick-alias','应援棒中文花名':'lightstick-alias',
   '中文区单字花名':'cn-short-nickname','中国区单字花名':'cn-short-nickname',
   '团体经纪公司':'agency','经纪公司':'agency','所属经纪公司':'agency',
   '团体厂牌':'label','运营厂牌':'label','厂牌':'label',
   '国籍':'nationality','国籍/地区':'nationality','国籍/地区或背景':'nationality'
  };return aliases[k]??k;
 }
 function factText(dd){
  const clone=dd.cloneNode(true);
  clone.querySelectorAll('small').forEach(v=>v.remove());
  clone.querySelectorAll('a[href]').forEach(v=>{if(/^(出处|来源|原始资料|所属资料|核对|官方资料|官方说明|参考资料)$/u.test(v.textContent.trim()))v.remove()});
  return clone.textContent.trim().replace(/[·・\s]+$/u,'');
 }
 const valueKey=v=>n(v).replace(/[\s·・、，,/／（）()]+/gu,'');
 function mergeProfile(root,x){
  const sections=Array.from(root.children).filter(el=>el.tagName==='SECTION'),head=sections[0];if(!head)return;
  let card=sections.find(el=>/^(档案|艺人档案|基本档案|基本资料|艺人资料|成员基本档案)$/u.test(el.querySelector('h2')?.textContent.trim()??''))||head.querySelector('dl')&&head;
  if(!card){card=document.createElement('section');card.className='panel artist-card';const heading=document.createElement('h2');heading.textContent='档案';card.append(heading);head.after(card)}
  card.classList.add('profile-archive');
  let dl=card.querySelector('dl');if(!dl){dl=document.createElement('dl');card.append(dl)}else if(card===head&&!card.querySelector('h2')){let h=document.createElement('h2');h.textContent='档案';dl.before(h)}
  const index=new Map();
  for(const dt of dl.querySelectorAll('dt')){
   const dd=dt.nextElementSibling;if(dd?.tagName!=='DD')continue;
   const k=fieldKey(dt.textContent),v=factText(dd),prior=index.get(k);
   if(!prior){index.set(k,{dt,dd,values:[v]});continue}
   // Existing equivalent archive entries: combine once, retaining any unique source.
   if(prior.values.some(text=>valueKey(text)===valueKey(v))){
    for(const a of dd.querySelectorAll('a[href]'))if(!Array.from(prior.dd.querySelectorAll('a[href]')).some(b=>b.href===a.href)){const small=document.createElement('small');small.append(' · ',a.cloneNode(true));prior.dd.append(small)}
   }else{if(prior.dd.textContent.trim())prior.dd.append(' / ');prior.dd.append(...Array.from(dd.childNodes));prior.values.push(v)}
   dt.remove();dd.remove();
  }
  const seen=new Set();
  for(const row of x.fields??[]){
   if(!Array.isArray(row)||!row[0]||!row[1]||!web(row[2]))continue;
   const [label,value,src]=row,k=fieldKey(label),v=String(value),vk=valueKey(v),tag=k+'\0'+vk+'\0'+web(src);
   if(seen.has(tag))continue;seen.add(tag);
   let entry=index.get(k);
   if(!entry){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dl.append(dt,dd);entry={dt,dd,values:[]};index.set(k,entry)}
   const {dd}=entry;
   const old=entry.values.join(' / ');
   if(old&&/^(?:公开资料待核|公开担当待核|待核|未核实|未知|未公开|尚未核实|暂无资料)$/u.test(old.trim())){dd.replaceChildren();entry.values=[]}
   const nameLike=['aliases','fandom-official','lightstick-name','lightstick-alias','cn-short-nickname'].includes(k);
   const same=entry.values.some(text=>valueKey(text)===vk||(nameLike&&vk.length>1&&valueKey(text).includes(vk)));
   if(!same){
    const oldValue=entry.values.length===1?entry.values[0]:'',ok=valueKey(oldValue);
    // A longer sourced name spelling can enrich the same plain-text value instead of repeating it.
    const isSource=node=>node.nodeType===1&&(node.tagName==='SMALL'||node.tagName==='A'&&/^(出处|来源|原始资料|所属资料|核对|官方资料|官方说明|参考资料)$/u.test(node.textContent.trim()));
    const plain=Array.from(dd.childNodes).filter(node=>!isSource(node));
    if(nameLike&&ok.length>1&&vk.includes(ok)&&plain.every(node=>node.nodeType===3)){
     for(const node of plain)node.remove();dd.prepend(document.createTextNode(v+(dd.firstElementChild?.tagName==='A'?' · ':' ')));entry.values=[v];
    }else{if(dd.textContent.trim())dd.append(document.createTextNode(' / '));dd.append(document.createTextNode(v));entry.values.push(v)}
   }
   if(!Array.from(dd.querySelectorAll('a[href]')).some(a=>a.href===web(src))){
    const small=document.createElement('small'),a=document.createElement('a');a.href=web(src);a.target='_blank';a.rel='noopener noreferrer';a.textContent='出处';small.append(' · ',a);dd.append(small)
   }
  }
  // Light sticks are merchandise, not artist portraits. Only render vetted actual
  // model/version assets, placed directly beneath their own source-backed description.
  const stickItems=Array.isArray(x.lightsticks)?x.lightsticks:[];
  const renderedSticks=[];
  for(const item of stickItems){
   if(!item?.name||!web(item.source))continue;
   const figures=[];
   for(const image of item.photos??[]){
    const path=image.localPath,licensed=web(image.licenseUrl)&&image.license&&image.credit&&web(image.source);
    if(!licensed||!/^assets\/lightsticks\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(path??'')||!Number.isInteger(image.w)||!Number.isInteger(image.h)||image.w<=0||image.h<=0||image.qualityExcluded)continue;
    const f=document.createElement('figure');f.className='lightstick-photo';
    const img=document.createElement('img');img.src='../'+path;img.alt=item.name+(item.version?' · '+item.version:'')+' 实物照片';img.width=image.w;img.height=image.h;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    const cap=document.createElement('figcaption');cap.append((image.credit||'')+' · '+(image.license||'')+' · ');
    const a=document.createElement('a');a.href=web(image.source);a.target='_blank';a.rel='noopener noreferrer';a.textContent='原图出处';cap.append(a);
    const lic=document.createElement('a');lic.href=web(image.licenseUrl);lic.target='_blank';lic.rel='noopener noreferrer';lic.textContent=' · 使用许可';cap.append(lic);f.append(img,cap);figures.push(f)
   }
   const model=item.model;
   const localModel=model?.verified===true&&web(model.source)&&web(model.licenseUrl)&&model.author&&/^assets\/lightsticks\/[a-z0-9-]+\.glb$/.test(model.localPath??'')&&/^lightstick-model\.html\?id=[a-z0-9-]+$/.test(model.viewer??'');
   if(!figures.length&&!localModel&&item.verifiedProduct!==true)continue;
   const section=document.createElement('section');section.className='lightstick-version';const h=document.createElement('h4');h.textContent=item.name+(item.version?' · '+item.version:'');section.append(h);
   const details=document.createElement('p');details.className='lightstick-spec';
   if(Array.isArray(item.dimensionsMm)&&item.dimensionsMm.length>=2&&item.dimensionsMm.every(v=>Number.isFinite(v)&&v>0))details.append('商品尺寸：'+item.dimensionsMm.map(String).join(' × ')+' mm · ');
   const source=document.createElement('a');source.href=web(item.source);source.target='_blank';source.rel='noopener noreferrer';source.textContent='官方／原始资料';details.append(source);section.append(details);
   if(Array.isArray(item.aliases)&&item.aliases.some(v=>typeof v==='string')&&web(item.aliasSource)){const alias=document.createElement('p');alias.className='lightstick-spec';alias.append('称呼：'+item.aliases.filter(v=>typeof v==='string').join('、')+' · ');const a=document.createElement('a');a.href=web(item.aliasSource);a.target='_blank';a.rel='noopener noreferrer';a.textContent='名称出处';alias.append(a);section.append(alias);if(item.aliasNote){const note=document.createElement('small');note.textContent=item.aliasNote;section.append(note)}}
   if(!figures.length&&!localModel&&item.imageStatus){const note=document.createElement('small');note.className='muted';note.textContent=item.imageStatus;section.append(note)}
   if(figures.length){const grid=document.createElement('div');grid.className='lightstick-media-grid';grid.append(...figures);section.append(grid)}
   if(localModel){const a=document.createElement('a');a.href='../'+model.viewer;a.textContent='查看高清 3D 模型';a.className='lightstick-model-link';const attribution=document.createElement('small');attribution.textContent='模型作者：'+model.author+' · '+(model.description??'');section.append(a,attribution)}
   renderedSticks.push(section)
  }
  if(renderedSticks.length){
   const stick=document.createElement('section');stick.className='lightstick-section';stick.setAttribute('aria-label','应援棒介绍与图片');
   const h=document.createElement('h3');h.textContent='应援棒';stick.append(h);
   const intro=document.createElement('dl');for(const dt of Array.from(dl.querySelectorAll('dt'))){if(/应援棒|应援灯|手灯/u.test(dt.textContent)&&dt.nextElementSibling?.tagName==='DD'){const dd=dt.nextElementSibling;intro.append(dt,dd)}}
   if(intro.children.length)stick.append(intro);
   const title=document.createElement('h4');title.textContent=renderedSticks.some(s=>s.querySelector('.lightstick-photo'))?'应援棒图片区与版本':renderedSticks.some(s=>s.querySelector('.lightstick-model-link'))?'应援棒三维模型与版本':'应援棒版本与出处';stick.append(title,...renderedSticks);card.append(stick)
  }
  // Official group and subgroup emblems are separate from portraits and lightsticks.
  const marks=Array.isArray(x.logos)?x.logos:[];
  const shownMarks=[];
  for(const item of marks){
   if(item?.verified!==true||!item.name||!web(item.source))continue;
   const section=document.createElement('section');section.className='group-logo-version';
   const heading=document.createElement('h4');heading.textContent=item.name+(item.version?' · '+item.version:'');section.append(heading);
   const detail=document.createElement('p');detail.textContent=[item.period,item.description].filter(Boolean).join(' · ');if(detail.textContent)section.append(detail);
   for(const [label,u] of [['原始出处',item.source],['官方资料',item.officialSource]]){
    if(!web(u)||label==='官方资料'&&u===item.source)continue;const a=document.createElement('a');a.href=web(u);a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;section.append(a,document.createTextNode(' '));
   }
   const figures=[];
   for(const im of item.images??[]){
    if(!/^assets\/(?:artist|group)-logos\/[a-z0-9-]+\.(?:svg|png|jpg|jpeg|webp)$/.test(im.localPath??'')||!im.license||!im.credit||!web(im.source)||!web(im.licenseUrl)||!Number.isInteger(im.w)||!Number.isInteger(im.h)||im.w<=0||im.h<=0)continue;
    const f=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption');f.className='group-logo-image';img.src='../'+im.localPath;img.alt=item.name;img.width=im.w;img.height=im.h;img.loading='lazy';img.decoding='async';cap.textContent=im.credit+' · '+im.license+' · ';
    const a=document.createElement('a');a.href=web(im.licenseUrl);a.target='_blank';a.rel='noopener noreferrer';a.textContent='使用许可';cap.append(a);f.append(img,cap);figures.push(f)
   }
   if(figures.length){const grid=document.createElement('div');grid.className='group-logo-grid';grid.append(...figures);section.append(grid)}
   else if(item.imageStatus){const note=document.createElement('small');note.className='muted';note.textContent=item.imageStatus;section.append(note)}
   shownMarks.push(section)
  }
  if(shownMarks.length){const area=document.createElement('section');area.className='group-logo-section';area.setAttribute('aria-label','团徽与团标');const h=document.createElement('h3');h.textContent='团徽与团标';area.append(h,...shownMarks);card.append(area)}
  // Keep gallery controls, ordering, source attributions and responsive scrolling intact.
  const rendered=view({...x,fields:[]},'档案');if(!rendered)return;
  const box=document.createElement('div');box.innerHTML=rendered;const extra=box.firstElementChild;if(!extra)return;
  const visuals=Array.from(extra.children).filter(el=>el.classList.contains('artist-gallery')||el.classList.contains('sourced-photo')||el.classList.contains('release-cover'));
  if(visuals.length){const area=document.createElement('section');area.className='profile-image-section';area.setAttribute('aria-label','图片区');const h=document.createElement('h3');h.textContent='图片区';area.append(h,...visuals);card.append(area)}
  const others=Array.from(extra.children).filter(el=>el.tagName!=='H2');
  if(others.length){const area=document.createElement('div');area.className='profile-archive-related';const h=document.createElement('h3');h.textContent='相关资料';area.append(h,...others);card.append(area)}
  if(!dl.children.length)dl.remove();
 }
 if(root&&key&&db.artists){const x=has(db.artists,key);if(x){const q=root.querySelector('section');if(q){
  if(typeof document.createElement==='function'&&root.children&&q.after)mergeProfile(root,x);
  else { // Minimal non-DOM compatibility for archived render tests.
   const existing=Array.from(root.querySelectorAll?.('dt')??[]).map(dt=>{const dd=dt.nextElementSibling;if(!dd||dd.tagName!=='DD')return null;return [dt.textContent.trim(),dd.textContent.trim().replace(/\s*·\s*出处\s*$/,'').trim(),Array.from(dd.querySelectorAll('a[href]')).map(a=>a.href)]}).filter(Boolean);
   const filtered=(x.fields??[]).filter(([label,value,source])=>!existing.some(([k,v,refs])=>k===label&&v===value&&refs.includes(source)));
   const html=view({...x,fields:filtered},'档案');if(html)q.insertAdjacentHTML('afterend',html);
  }
 }}}
 window.TracklineMeta={
   entity:(kind,id)=>view(has(db.entities??{},kind+'-'+id),'名称、版本与封面'),
   release:(artist,title,track,version)=>{const exact=(x)=>!version?.ambiguous||x?.cover?.source===version?.release?.source||x?.editionSource===version?.release?.source;
    const row=(db.releases??[]).find(([x,y,z,v])=>x===artist&&n(y)===n(title)&&(track==null?z==null:z!=null&&n(z)===n(track))&&exact(v));
    const album=track==null?null:(db.releases??[]).find(([x,y,z,v])=>x===artist&&n(y)===n(title)&&z==null&&exact(v));
    const own=row?.[3], ownCover=version?.track?.cover??(track==null?version?.release?.cover:null)??own?.cover;
    const parentCover=version?.release?.cover??album?.[3]?.cover;
    const cover=ownCover??(track!=null&&parentCover?{...parentCover,inherited:true}:null);
    return view(own||cover?{...own,...(cover?{cover}:{})}:null,'名称、版本与封面');
   }
 };
})();

;(()=>{if(!location.pathname.includes("/artists/")||!document.createElement||!document.head)return;const s=document.createElement("script");s.src="age.js?v=20261224-0610";s.defer=true;document.head.append(s)})();

;(()=>{if(typeof document==='undefined'||!document.createElement||!document.head||window.TracklineCanonicalRoute)return;const q=document.createElement('script');q.src="https://zzl120111.github.io/trackline/route-guard.js?v=20261223-0152";q.async=false;document.head.append(q)})();

;(()=>{
 // A factual profile introduction built only from the reviewed personal page.
 // Separate historical vs present affiliation, and retain source citations beside the facts.
 function summarize(name,fields){
   const pick=(keys)=>keys.map(k=>fields.find(f=>f.key===k)).find(f=>f&&f.text&&!/^(待核|尚未|暂无|未公开|不明|—|未知)/.test(f.text));
   const affiliation=pick(['所属团体','团体','企划','历史团籍','团籍']);
   const nationality=pick(['国籍','国籍 / 地区','国籍／地区','国籍／地区或背景']);
   const birth=pick(['生日','出生日期','出生年月日']);
   const role=pick(['团内定位','团内担当（资料整理）','团内定位 / 关系','团内定位／历史团籍','团内定位（公开活动）','团内定位（公开资料）','团内担当']);
   const status=pick(['所属状态','团体关系','团籍状态','团体关系状态','所属记录','团体加入／出道']);
   const sentences=[];
   if(affiliation)sentences.push({text:name+'的团体／企划资料与'+affiliation.text+'相关。',facts:[affiliation]});
   else sentences.push({text:name+'是音序已收录的艺人。',facts:[]});
   if(nationality||birth){const a=[nationality&&'国籍／地区为'+nationality.text,birth&&'出生于'+birth.text].filter(Boolean);sentences.push({text:a.join('，')+'。',facts:[nationality,birth].filter(Boolean)})}
   if(status&&status!==affiliation)sentences.push({text:'团籍与经历：'+status.text.replace(/[。；]$/,'')+'。',facts:[status]});
   if(role&&role!==status)sentences.push({text:'公开资料记载的团内定位：'+role.text.replace(/[。；]$/,'')+'。',facts:[role]});
   return sentences;
 }
 window.TracklineMemberIntro={summarize};
 if(typeof document==='undefined'||!document.createElement||!/^\/trackline\/artists\/member-[^/]+\.html$/.test(location.pathname))return;
 const main=document.querySelector('main');const card=main?.querySelector('section');const name=card?.querySelector('h1')?.textContent?.trim();
 if(!name||!card||main.querySelector('.member-intro')||Array.from(main.querySelectorAll('h2')).some(h=>/^(个人简介|人物简介)$/.test(h.textContent.trim())))return;
 function fact(dt){
   const dd=dt.nextElementSibling;if(!dd||dd.tagName!=='DD')return null;
   const c=dd.cloneNode(true);for(const n of c.querySelectorAll('small'))n.remove();
   for(const n of c.querySelectorAll('a'))if(/^https?:$/.test(n.protocol)&&n.hostname!==location.hostname)n.remove();
   const val=c.textContent.trim().replace(/[·・\s]+$/,'');
   return {key:dt.textContent.trim(),text:val,refs:Array.from(dd.querySelectorAll('a[href]')).filter(a=>a.protocol==='https:'&&a.hostname!==location.hostname).map(a=>a.href)};
 }
 const fields=Array.from(card.querySelectorAll('dt')).map(fact).filter(Boolean);
 const section=document.createElement('section');section.className='panel artist-card member-intro';
 const h=document.createElement('h2');h.textContent='个人简介';section.append(h);
 const p=document.createElement('p');
 const rows=summarize(name,fields);p.textContent=rows.map(x=>x.text).join('');
 section.append(p);
 const highlights=Array.from(main.querySelectorAll('section')).filter(x=>x!==card&&/团籍与出道经历|个人与分队音乐经历|个人与合作发行|个人经历|生涯经历/.test(x.querySelector('h2')?.textContent||'')).flatMap(x=>Array.from(x.querySelectorAll('li,p')).map(e=>({e,text:e.textContent.trim().replace(/\s+/g,' ')}))).filter(x=>/(?:19|20)\d{2}|《[^》]+》/.test(x.text)&&!/待核|待完整|尚未|正在读取|暂无/.test(x.text)&&x.text.length<=200).slice(0,3);
 if(highlights.length){const career=document.createElement('p');career.textContent='已核个人经历：'+highlights.map(x=>x.text.replace(/(?:·\s*)?(?:音乐资料|资料出处|出处)\s*$/,'').replace(/[。；]$/,'')).join('；')+'。';section.append(career)}
 const urls=Array.from(new Set([...rows.flatMap(r=>r.facts.flatMap(f=>f.refs||[])),...highlights.flatMap(x=>Array.from(x.e.querySelectorAll('a[href]')).filter(a=>a.protocol==='https:'&&a.hostname!==location.hostname).map(a=>a.href))]));
 if(urls.length){const src=document.createElement('p');src.className='muted';src.textContent='简介出处：';urls.slice(0,8).forEach((url,i)=>{if(i)src.append(' · ');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='资料 '+(i+1);src.append(a)});section.append(src)}
 // Detailed, dated biography already verified in the profile remains in its original sections.
 const existing=Array.from(main.querySelectorAll('section')).filter(x=>x!==card&&/团籍与出道经历|个人与分队音乐经历|个人与合作发行|个人经历|生涯经历|分队关系与团内担当/.test(x.querySelector('h2')?.textContent||''));
 if(existing.length){const note=document.createElement('p');note.className='muted';note.textContent='完整的已核出道、团籍或个人音乐经历请见本页相应栏目。';section.append(note)}
 else {const note=document.createElement('p');note.className='muted';note.textContent='以上为当前已核实的简要资料，个人活动与履历仍在持续补充。';section.append(note)}
 card.after(section);
})();

;(()=>{if(typeof document==='undefined'||!/^\/trackline\/artists\/(?:artist|member)-[a-z0-9-]+\.html$/.test(location.pathname))return;
 const base="https://zzl120111.github.io/trackline/";function js(f){return new Promise((resolve,reject)=>{const q=document.createElement('script');q.src=base+f;q.onload=resolve;q.onerror=reject;document.head.append(q)})}
 js("preference-graph.js?v=20261224-1810").then(()=>js("preferences.js?v=20261224-perf1")).then(()=>js("preference-ui.js?v=20261223-pref1")).then(()=>js("member-profile-parity.js?v=20261223-single1")).catch(()=>{});
})();

;(()=>{if(typeof document==="undefined"||!/^\/trackline\/(?:release|song|album)\.html$/.test(location.pathname))return;const t=document.createElement("script");t.src="https://zzl120111.github.io/trackline/cover-cache-init.js?v=20261223-cover1";document.head.append(t)})();


;(()=>{
 function galleryMove(track,dir,behavior){
  const card=track?.querySelector?.('.sourced-photo'); if(!card||!track?.scrollBy)return 0;
  const gap=typeof getComputedStyle==='function'?parseFloat(getComputedStyle(track).columnGap)||0:12;
  const step=(card.getBoundingClientRect().width+gap)*Math.sign(dir);
  track.scrollBy({left:step,behavior:behavior||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});
  return step;
 }
 window.TracklineGalleryControl={move:galleryMove};
 if(typeof document==='undefined'||typeof document.addEventListener!=='function')return;
 document.addEventListener('click',e=>{
  const button=e.target?.closest?.('button[data-gallery-step]');if(!button)return;
  const track=button.closest('.artist-gallery')?.querySelector('.gallery-track');
  galleryMove(track,Number(button.dataset.galleryStep));
 });
 document.addEventListener('keydown',e=>{
  if(!e.target?.classList?.contains('gallery-track')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();galleryMove(e.target,e.key==='ArrowLeft'?-1:1);
 });
 let drag=null;
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||!e.target?.matches?.('.gallery-track img'))return;
  const track=e.target.closest('.gallery-track');if(!track||track.scrollWidth<=track.clientWidth)return;
  drag={track,x:e.clientX,left:track.scrollLeft,id:e.pointerId};
  track.setPointerCapture?.(e.pointerId);track.classList.add('gallery-dragging');e.preventDefault();
 });
 document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.track.scrollLeft=drag.left+drag.x-e.clientX;e.preventDefault()});
 const end=e=>{if(!drag||e.pointerId!==drag.id)return;drag.track.classList.remove('gallery-dragging');if(drag.track.hasPointerCapture?.(e.pointerId))drag.track.releasePointerCapture(e.pointerId);drag=null};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);document.addEventListener('lostpointercapture',end);
})();

