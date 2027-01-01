'use strict';
// Run in the Pages build. Only exact edition/source matches reach the browser.
// No image bytes are retained in this index.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const hash=x=>createHash('sha256').update(x).digest('hex');
function near(a,b){
 let x=a^b;
 for(let i=0;i<15;i++){if(!x)return true;x&=x-1n}
 return false;
}
function editionIdentity(source,provider){
 let u;
 try{u=new URL(source)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const h=u.hostname,p=u.pathname;
 if(provider==='Bugs'&&h==='music.bugs.co.kr'&&/^\/album\/\d+\/?$/.test(p))return 'bugs:'+p.split('/')[2];
 if(provider==='Apple Music'&&h==='music.apple.com'&&/^\/[a-z]{2}\/album\/(?:[^/]+\/)?\d+$/.test(p))return 'apple:'+p.split('/').pop();
 if(provider==='Spotify'&&h==='open.spotify.com'&&/^\/album\/[A-Za-z0-9]{22}\/?$/.test(p))return 'spotify:'+p.split('/')[2];
 if(provider==='Melon'&&h==='www.melon.com'&&p.startsWith('/album/')&&/^\d+$/.test(u.searchParams.get('albumId')))return 'melon:'+u.searchParams.get('albumId');
 if(provider==='Genie'&&h==='www.genie.co.kr'&&p.startsWith('/detail/albumInfo')&&/^\d+$/.test(u.searchParams.get('axnm')))return 'genie:'+u.searchParams.get('axnm');
 if(provider==='Universal Music Japan'&&h==='www.universal-music.co.jp'&&/^\/[a-z0-9-]+\/products\/[a-z0-9-]+\/?$/i.test(p))return source;
 if(provider==='Universal Music Japan Store'&&h==='store.universal-music.co.jp'&&/^\/products\/[a-z0-9-]+\/?$/i.test(p))return source;
 return null;
}
function validSupplement(a,source,token){
 if(!a||!Array.isArray(a.proof)||a.proof.length!==4)return false;
 const [sha,w,h,dh]=a.proof;
 if(!/^[0-9a-f]{64}$/.test(sha)||!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<500||Math.max(w,h)>2048||Math.max(w,h)>1.28*Math.min(w,h)||!/^[0-9a-f]{1,36}$/.test(dh))return false;
 if(!(a.kind==='page'?/^[0-9a-f]{64}$/.test(a.reference):['catalog','ledger'].includes(a.kind)&&/^e[0-9a-f]{12,40}$/.test(a.reference)))return false;
 const id=editionIdentity(source,a.provider);
 if(!id||id!==editionIdentity(a.source,a.provider)||hash(id).slice(0,16)!==token)return false;
 if(a.provider==='Apple Music'&&new URL(a.source).pathname.slice(0,4)!==new URL(source).pathname.slice(0,4))return false;
 if(!['Bugs','Apple Music','Spotify'].includes(a.provider)&&source!==a.source)return false;
 let u;
 try{u=new URL(a.url)}catch{return false}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||/(?:coming_soon|placeholder|nophoto)/i.test(u.pathname))return false;
 const hst=u.hostname,p=u.pathname;
 if(a.provider==='Bugs')return /^image\.bugsm?\.co\.kr$/.test(hst)&&/^\/album\/images\/\d+\/\d+\/\d+\.jpg$/.test(p)&&p.endsWith('/'+id.slice(5)+'.jpg')&&!u.search;
 if(a.provider==='Spotify')return /^(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)$/.test(hst)&&/^\/image\/[a-f0-9]{40}$/.test(p)&&!u.search;
 if(a.provider==='Apple Music')return /^is\d+(?:-ssl)?\.mzstatic\.com$/.test(hst)&&/^\/image\/thumb\/Music[^?]+\/\d+x\d+(?:bb\.(?:jpg|webp)|bf-60\.jpg)$/.test(p)&&!u.search;
 if(a.provider==='Genie')return hst==='image.genie.co.kr'&&p.includes('/'+id.slice(6)+'_');
 if(a.provider==='Melon')return /^cdnimg\.melon\.(?:co\.kr|com)$/.test(hst)&&p.includes('/'+id.slice(6)+'_');
 if(a.provider==='Universal Music Japan')return hst==='content-jp.umgi.net'&&p.startsWith('/products/')&&p.toLowerCase().includes(new URL(source).pathname.split('/')[3].toLowerCase());
 if(a.provider==='Universal Music Japan Store')return hst==='store.universal-music.co.jp'&&p.startsWith('/cdn/shop/files/');
 return false;
}
// Supplemental artwork is keyed to one catalog, route, title and edition source.
// A native cover or an existing edition-specific record always takes priority.
function addSupplements(filename,missing){
 if(!fs.existsSync(filename))return '';
 const raw=fs.readFileSync(filename,'utf8'),data=JSON.parse(raw);
 if(data.schema!==1||!Array.isArray(data.editions)||!data.assets)throw Error('Unknown cover supplement format');
 const keys=new Set();
 for(const [catalog,id,title,source,token] of data.editions){
  const k=catalog+'|'+id,a=data.assets[token];
  if(!/^[a-z0-9-]{1,128}$/.test(catalog)||!/^e[0-9a-f]{12,40}$/.test(id)||typeof title!=='string'||!title||keys.has(k)||!validSupplement(a,source,token))throw Error('Invalid or duplicate edition artwork '+k);
  keys.add(k);
  if(!missing.has(k))missing.set(k,{title,source,url:a.url,provider:a.provider,checks:a.proof});
 }
 return hash(raw);
}
function integrate(root,groups,make,ledger=path.join(__dirname,'cover-verification.json'),supplements=path.join(path.dirname(ledger),'cover-supplements.json')){
 if(!fs.existsSync(ledger)||!fs.existsSync(path.join(root,'releases')))return '';
 const raw=fs.readFileSync(ledger,'utf8'),db=JSON.parse(raw),missing=new Map();
 if(db.schema!==1)throw Error('Unknown cover verification format');
 for(const [key,id,title,source,url,...checks] of db.missing){
  const album=/^https:\/\/music\.bugs\.co\.kr\/album\/(\d+)$/.exec(source)?.[1];
  if(!album||!/^https:\/\/image\.bugsm?\.co\.kr\/album\/images\/(?:600|1200)\/\d+\/\d+\.jpg$/.test(url)||!url.endsWith('/'+album+'.jpg'))continue;
  missing.set(key+'|'+id,{title,url,source,checks});
 }
 const extraVersion=addSupplements(supplements,missing);
 let pages=0,albums=0,better=0,extras=0;
 const verified=new Set(),upgraded=new Set(),added=new Set();
 for(const file of fs.readdirSync(path.join(root,'releases'))){
  if(!/^[a-z0-9-]{1,128}\.json$/.test(file))continue;
  const key=file.slice(0,-5),d=JSON.parse(fs.readFileSync(path.join(root,'releases',file),'utf8'));
  const sourceOnly=d.sourceCreditOnly===true&&d.artistId===null;
  if(!Array.isArray(d.releases)||(!sourceOnly&&(!d.artistId||d.sourceCreditOnly)))continue;
  const covers=Object.create(null),supplement=Object.create(null),prints=[],rows=[];
  for(const r of d.releases){
   if(!/^e[a-f0-9]{12,40}$/.test(r.routeId)||r.identityExcluded||r.identityPending)continue;
   const list=[r.cover,...(Array.isArray(r.coverVariants)?r.coverVariants:[])];let add=missing.get(key+'|'+r.routeId);
   if(add?.provider&&(r.cover||r.source!==add.source||r.title!==add.title||r.videoOnly||r.type==='video-only'||r.coverVariants?.length||r.rightsExcluded||r.qualityExcluded))add=null;
   if(sourceOnly&&!add?.provider)continue;
   const own=new Set();
   const exactMatch=!r.cover&&add&&r.source===add.source&&r.title===add.title;
   if(exactMatch){
    const [,w,h]=add.checks;
    list[0]={title:r.title,url:add.url,source:add.source,w,h,provider:add.provider??'Bugs'};
   }
   for(const [i,c] of list.entries()){
    if(!c?.url||!c.source||c.qualityExcluded||c.rightsExcluded||c.identityExcluded||c.clarityReview?.verdict==='unclear'||(i&&!c.variantLabel))continue;
    const extra=exactMatch&&i===0;
    const result=extra?add.checks:db.assets[hash(c.url+'\n'+c.source+'\n'+c.provider)];
    if(!result)continue;
    const [sha,w,h,dh,larger]=result;
    if(!/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{1,36}$/.test(dh)||!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<500||Math.max(w,h)>2*Math.min(w,h))continue;
    if(larger&&!(c.provider==='Apple Music'&&/^https:\/\/is[0-9]+(?:-ssl)?\.mzstatic\.com\/image\/thumb\/Music[^?]+\/\d+x\d+bb\.jpg$/.test(c.url)&&Math.min(w,h)>=900))continue;
    const sig=BigInt('0x'+dh);
    let group=prints.findIndex(v=>v.sha===sha||near(v.sig,sig));
    if(group<0){group=prints.length;prints.push({sig,sha})}
    covers[c.url]=[w,h,larger||0,group];own.add(group);
    verified.add(sha);
    if(extra){supplement[r.routeId]=c;extras++;added.add(sha)}
    if(larger){better++;upgraded.add(sha)}
   }
   rows.push(own);
  }
  if(!prints.length)continue;
  // Exclude the current edition and all its variants when counting other covers.
  if(!sourceOnly){
   for(const own of rows)if(prints.length-own.size>=11)pages++;
   albums+=rows.length;
  }
  if(!groups.release.has(key))groups.release.set(key,make(key));
  const info=groups.release.get(key).metadata;info.checkedCovers=covers;
  if(Object.keys(supplement).length)info.editionCovers=supplement;
 }
 console.log('Cover verification',JSON.stringify({unique:verified.size,higher:upgraded.size,missingFilled:added.size,better,extras,albums,related11:pages}));
 return hash(raw+extraVersion);
}
module.exports={integrate,near,validSupplement};