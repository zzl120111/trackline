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
function integrate(root,groups,make,ledger=path.join(__dirname,'cover-verification.json')){
 if(!fs.existsSync(ledger)||!fs.existsSync(path.join(root,'releases')))return '';
 const raw=fs.readFileSync(ledger,'utf8'),db=JSON.parse(raw),missing=new Map();
 if(db.schema!==1)throw Error('Unknown cover verification format');
 for(const [key,id,title,source,url,...checks] of db.missing){
  const album=/^https:\/\/music\.bugs\.co\.kr\/album\/(\d+)$/.exec(source)?.[1];
  if(!album||!/^https:\/\/image\.bugsm?\.co\.kr\/album\/images\/(?:600|1200)\/\d+\/\d+\.jpg$/.test(url)||!url.endsWith('/'+album+'.jpg'))continue;
  missing.set(key+'|'+id,{title,url,source,checks});
 }
 let pages=0,albums=0,better=0,extras=0;
 const verified=new Set(),upgraded=new Set(),added=new Set();
 for(const file of fs.readdirSync(path.join(root,'releases'))){
  if(!/^[a-z0-9-]{1,128}\.json$/.test(file))continue;
  const key=file.slice(0,-5),d=JSON.parse(fs.readFileSync(path.join(root,'releases',file),'utf8'));
  if(!d.artistId||d.sourceCreditOnly||!Array.isArray(d.releases))continue;
  const covers=Object.create(null),supplement=Object.create(null),prints=[],rows=[];
  for(const r of d.releases){
   if(!/^e[a-f0-9]{12,40}$/.test(r.routeId)||r.identityExcluded||r.identityPending)continue;
   const list=[r.cover,...(Array.isArray(r.coverVariants)?r.coverVariants:[])],add=missing.get(key+'|'+r.routeId);
   const own=new Set();
   if(!r.cover&&add&&r.source===add.source&&r.title===add.title){
    const [,w,h]=add.checks;
    list[0]={title:r.title,url:add.url,source:add.source,w,h,provider:'Bugs'};
   }
   for(const [i,c] of list.entries()){
    if(!c?.url||!c.source||c.qualityExcluded||c.rightsExcluded||c.identityExcluded||c.clarityReview?.verdict==='unclear'||(i&&!c.variantLabel))continue;
    const extra=!r.cover&&i===0&&add;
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
  for(const own of rows)if(prints.length-own.size>=11)pages++;
  albums+=rows.length;
  if(!groups.release.has(key))groups.release.set(key,make(key));
  const info=groups.release.get(key).metadata;info.checkedCovers=covers;
  if(Object.keys(supplement).length)info.editionCovers=supplement;
 }
 console.log('Cover verification',JSON.stringify({unique:verified.size,higher:upgraded.size,missingFilled:added.size,better,extras,albums,related11:pages}));
 return hash(raw);
}
module.exports={integrate,near};