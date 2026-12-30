'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const raw=fs.readFileSync('metadata-data.js','utf8');const all=JSON.parse(raw.split('=').slice(1).join('=').trim().replace(/;$/,'')),source=fs.readFileSync('metadata.js','utf8');
const zip='https://github.com/zzl120111/trackline-media-photos/releases/download/licensed-20261230-2230/trackline-photos-20261230-licensed-originals.zip';
test('archived original gallery: all local HD display derivatives render and are not strict original pixels',()=>{
 let n=0,pages=0; const seen=new Set();
 for(const[id,r] of Object.entries(all.artists)){
  const g=[r.photo,...(r.photos||[])].filter(p=>p?.archiveOriginal?.url===zip);
  if(!g.length)continue;pages++;let out='';
  const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:{...all,artists:{[id]:r}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,html)=>out=html}),querySelectorAll:()=>[]})}});
  vm.runInContext(source,ctx);
  for(const p of g){
   assert.ok(fs.existsSync(p.localPath),p.localPath);
   assert.ok(out.includes(p.localPath),id+' '+p.localPath);
   assert.ok(p.localSha256!==p.sourceSha256);
   assert.equal(p.strictHd,false);assert.equal(p.clarityReview.method,'visual-source-rendition');
   assert.equal(p.archiveOriginal.originalSHA256,p.sourceSha256);assert.ok(Math.min(p.localW,p.localH)>=1000);
   assert.ok(!seen.has(p.sourceSha256));seen.add(p.sourceSha256);n++;
  }
  assert.ok(out.includes('原件归档ZIP'));assert.ok(out.includes(zip));
 }
 assert.equal(n,25);assert.equal(pages,6);
});
test('owned repository display used only after exact verified proof; primary local stays first',()=>{
 const r=all.artists['artist-iu'],q=[r.photo,...(r.photos??[])].find(p=>p?.repoDisplay?.httpStatus===200),url=q.repoDisplay.url;
 assert.ok(url.startsWith('https://raw.githubusercontent.com/zzl120111/trackline-media-photos/'));
 const render=p=>{let out='';const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/artist-fixture.html'},window:{TracklineMetaData:{photoArchiveProofs:all.photoArchiveProofs,artists:{'artist-fixture':{photo:p,fields:[]}}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,html)=>out=html}),querySelectorAll:()=>[]})}});vm.runInContext(source,ctx);return out;};
 const local=render(q);assert.ok(local.includes('src="../'+q.localPath));assert.ok(local.includes('data-repo-fallback="'+url+'"'));
 const remote={...q,localPath:null,localSha256:null,sha256:q.repoDisplay.sha256};
 const html=render(remote);assert.ok(html.includes('src="'+url+'"'));assert.ok(html.includes('width="'+q.repoDisplay.width+'"'));
 assert.ok(!render({...remote,repoDisplay:{...remote.repoDisplay,url:'https://example.com/fake.webp'}}).includes('example.com'));
 assert.ok(!render({...remote,repoDisplay:{...remote.repoDisplay,httpStatus:404}}).includes(url));
});
test('verified native original from user-owned photo repository retains actual native pixels',()=>{
 const hash='a4bd36baa5be369036f82594115dc08c0458cec26e99954dcce325b8998efa7c';
 const url='https://raw.githubusercontent.com/zzl120111/trackline-media-photos/cb2e39c396cf756cc5d465ad74499b78d84450a6/gen-3/originals/'+hash+'.jpg';
 const src=[all.artists['member-mamamoo-moonbyul'].photo,...all.artists['member-mamamoo-moonbyul'].photos].find(x=>x?.sourceSha256===hash);
 assert.ok(src&&src.originalClarityReview.sha256===hash);
 const record={...src,localPath:null,localSha256:null,sha256:hash,clarityReview:src.originalClarityReview,sourceOriginalFullFrame:true,strictHd:true,repoDisplay:{url,sha256:hash,width:1067,height:1600,httpStatus:200,contentType:'image/jpeg',kind:'native-original'},archiveOriginal:{...src.archiveOriginal,url,sha256:hash,entry:'gen-3/originals/'+hash+'.jpg'}};
 const proof=[record.page,record.url,record.credit,record.license,record.licenseUrl,hash,hash,hash,url,record.archiveOriginal.entry,url];
 let out='';const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/member-fixture.html'},window:{TracklineMetaData:{photoArchiveProofs:{[hash]:proof},artists:{'member-fixture':{photo:record}}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,html)=>out=html}),querySelectorAll:()=>[]})}});
 vm.runInContext(source,ctx);assert.ok(out.includes('src="'+url+'"'));assert.ok(out.includes('width="1067" height="1600"'));assert.ok(out.includes('原生高清原件'));
});
