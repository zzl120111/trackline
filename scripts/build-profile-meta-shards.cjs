'use strict';
// The canonical database stays untouched. A Pages build gives each artist/member
// the exact subset read by metadata.js and artist-releases.js on that page.
// Content-addressed files share identical payloads and cannot serve stale data
// after a catalog update. Non-profile pages keep the canonical database.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function readMeta(root){
 const s=fs.readFileSync(path.join(root,'metadata-data.js'),'utf8');
 const eq=s.indexOf('=');
 const db=JSON.parse(s.slice(eq+1).trim().replace(/;$/,''));
 if(!db.artists||!Array.isArray(db.releases)||!db.entities)throw Error('Unexpected metadata schema');
 return db;
}
function readAux(root){
 const dir=path.join(root,'artists'),read=f=>{try{return JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))}catch(error){if(error.code==='ENOENT')return undefined;throw error}};
 const context={};let hasContext=true;
 for(let i=0;i<16;i++){const row=read('profile-context-'+i+'.json');if(!row){hasContext=false;break}Object.assign(context,row)}
 const styles=read('style-index.json'),members=read('member-catalogs.json')?.members,ages=read('ages.json'),cache=new Map();
 function stylesFor(catalog){
  if(!styles)return undefined;
  if(cache.has(catalog))return cache.get(catalog);
  let r;try{r=JSON.parse(fs.readFileSync(path.join(root,'releases',catalog+'.json'),'utf8'))}catch(error){if(error.code==='ENOENT')return undefined;throw error}
  const selection={};
  for(const w of r.releases??[])for(const t of w.tracks??[])if(t.routeId&&Object.hasOwn(styles,t.routeId))selection[t.routeId]=styles[t.routeId];
  cache.set(catalog,selection);return selection;
 }
 const originals=read('native-photo-sources.json')?.originals||{};
 const galleryDisplays=read('gallery-display-index.json')?.sources||{};
 const mirroredLocalPhotos=Object.fromEntries((read('local-photo-mirror-index.json')?.entries||[]).map(x=>[x.sha256,x]));
 // Use a content revision so unchanged JSON is reusable on repeat navigation.
 // Only hash files actually requested by profiles, once per build.
 const revisions=new Map();
 function revision(name){
  if(!revisions.has(name)){
   const file=path.join(root,name);
   revisions.set(name,fs.existsSync(file)?crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16):null);
  }
  return revisions.get(name);
 }
 return {hasContext,context,stylesFor,members,ages,originals,galleryDisplays,mirroredLocalPhotos,revision};
}
function profileProjection(db,profileId,html,aux){
 // Existing HTML supplies precisely the catalog key used by the release filter.
 // Include all catalog keys if a page has multiple panels; the profile id is
 // also allowed for historical per-member mappings.
 const keys=new Set([profileId]);
 for(const m of html.matchAll(/\bdata-catalog\s*=\s*(["'])([a-z0-9-]+)\1/gi))keys.add(m[2]);
 const memberCatalog=aux?.members&&profileId.startsWith('member-')?(aux.members[profileId]??null):undefined;
 if(typeof memberCatalog==='string'&&/^[a-z0-9-]+$/.test(memberCatalog))keys.add(memberCatalog);
 const profileData={id:profileId};
 if(aux?.revision){
  const versions={};
  for(const k of keys){
   if(!/^[a-z0-9-]+$/.test(k))continue;
   const rev=aux.revision('releases/'+k+'.json');
   if(rev)versions[k]=rev;
  }
  if(Object.keys(versions).length)profileData.releaseVersions=versions;
  const namesRevision=aux.revision('artists/member-chinese-names.json');
  if(namesRevision)profileData.namesRevision=namesRevision;
 }
 const profile=db.artists[profileId];
 if(profile&&aux?.originals){
  for(const photo of [profile.photo,...(profile.photos||[])]){
   const hash=photo?.localSha256,source=hash&&aux.originals[hash];
   if(!source||!source.profiles.includes(profileId))continue;
   // An edited photo or attribution must not inherit a stale association.
   if(source.unchanged!==true||source.source!==photo.url||['w','h','credit','page','license','licenseUrl'].some(k=>source[k]!==photo[k]))continue;
   if(photo.sourceSha256&&photo.sourceSha256!==source.sourceSha256)continue;
   if(photo.sourceSha1&&photo.sourceSha1!==source.sourceSha1)continue;
   (profileData.nativePhotos??={})[hash]=[source.sourceSha256,source.url];
  }
 }
 if(profile&&aux?.galleryDisplays){
  for(const photo of [profile.photo,...(profile.photos||[])]){
   const hash=photo?.sourceSha256,source=hash&&aux.galleryDisplays[hash];if(!source||!source.profiles?.includes(profileId))continue;
   if(photo.qualityExcluded||photo.rightsExcluded||photo.identityExcluded||photo.nonOriginalDerivative||photo.contextOnly)continue;
   const candidateMirror=aux.mirroredLocalPhotos?.[photo.localSha256];
   const verifiedMirror=candidateMirror&&candidateMirror.profiles?.includes(profileId)&&candidateMirror.localPath===photo.localPath&&candidateMirror.sourceSha256===photo.sourceSha256&&candidateMirror.pagesProof?.publicVerified===true&&candidateMirror.rawProof?.publicVerified===true&&candidateMirror.sourcePage===photo.page&&candidateMirror.sourceUrl===photo.url&&candidateMirror.credit===photo.credit&&candidateMirror.license===photo.license&&candidateMirror.licenseUrl===photo.licenseUrl;
   const exactOriginal=verifiedMirror?candidateMirror.rawProof.url:photo.repoDisplay?.url||profileData.nativePhotos?.[photo.localSha256]?.[1];
   const localExact=!verifiedMirror&&photo.sourceSha256===photo.localSha256&&source.sourceLocalSha256===photo.localSha256&&source.sourceLocalPath===photo.localPath&&source.sourceOriginal==='https://zzl120111.github.io/trackline/'+photo.localPath&&source.sourceLocalProof?.publicVerified===true&&source.sourceLocalProof?.httpStatus===200&&source.sourceLocalProof?.verifiedSha256===photo.localSha256&&source.sourceLocalProof?.url===source.sourceOriginal&&source.sourceLocalProof?.verifiedWidth===photo.localW&&source.sourceLocalProof?.verifiedHeight===photo.localH;
   if((!localExact&&source.sourceOriginal!==exactOriginal)||source.sourceSha256!==hash||source.sourcePage!==photo.page||source.credit!==photo.credit||source.license!==photo.license||source.licenseUrl!==photo.licenseUrl)continue;
   if(!Array.isArray(source.variants)||!source.variants.some(v=>v.publicVerified===true))continue;
   (profileData.repoPreview??={})[hash]=source;
  }
 }
 if(profile&&aux?.mirroredLocalPhotos){
  for(const photo of [profile.photo,...(profile.photos||[])]){
   const hash=photo?.localSha256,source=hash&&aux.mirroredLocalPhotos[hash];
   if(!source||!source.profiles?.includes(profileId)||source.localPath!==photo.localPath||source.sourceSha256!==photo.sourceSha256)continue;
   if(['width','height','sourcePage','sourceUrl','credit','license','licenseUrl'].some((k,i)=>source[k]!==photo[['localW','localH','page','url','credit','license','licenseUrl'][i]]))continue;
   if(source.pagesProof?.publicVerified!==true||source.rawProof?.publicVerified!==true)continue;
   (profileData.mirroredLocalPhotos??={})[hash]=source;
  }
 }
 if(aux?.hasContext)profileData.context=aux.context[profileId]??null;
 if(memberCatalog!==undefined)profileData.memberCatalog=memberCatalog;
 if(aux?.stylesFor){const styles={};for(const k of keys){const row=aux.stylesFor(k);if(row!==undefined)styles[k]=row}if(Object.keys(styles).length)profileData.styles=styles}
 // Dynamic project roster sections may contain members not enumerated in the HTML;
 // retain their canonical full-age fetch. Static pages load exact linked IDs and roster.
 if(aux?.ages&&!/data-project-key|project-units\.js/.test(html)){
  const ids=new Set([profileId,...(aux.ages.groups?.[profileId]?.ids??[])]);
  for(const m of html.matchAll(/\bhref\s*=\s*["'](?:[^"']*\/)?((?:artist|member)-[a-z0-9-]+)\.html(?:[?#][^"']*)?["']/gi))ids.add(m[1]);
  profileData.ages={people:Object.fromEntries([...ids].filter(k=>Object.hasOwn(aux.ages.people??{},k)).map(k=>[k,aux.ages.people[k]])),groups:Object.hasOwn(aux.ages.groups??{},profileId)?{[profileId]:aux.ages.groups[profileId]}:{}};
 }
 return {
  ...(Object.keys(profileData).length>1?{profileData}:{}),
  artists:Object.hasOwn(db.artists,profileId)?{[profileId]:db.artists[profileId]}:{},
  ...(()=>{const r=db.artists[profileId]||{},p={};for(const photo of [r.photo,...(r.photos||[])])if(photo&&Object.hasOwn(db.photoArchiveProofs||{},photo.localSha256??photo.repoDisplay?.sha256))p[photo.localSha256??photo.repoDisplay.sha256]=db.photoArchiveProofs[photo.localSha256??photo.repoDisplay.sha256];return Object.keys(p).length?{photoArchiveProofs:p}:{}})(),
  entities:db.entities, // retain entire small entity map, including shared aliases
  releases:db.releases.filter(row=>Array.isArray(row)&&keys.has(row[0]))
 };
}
function build(root){
 const db=readMeta(root),aux=readAux(root),dir=path.join(root,'artists'),out=path.join(dir,'meta-shards');
 fs.mkdirSync(out,{recursive:true});
 let pages=0,beforeBytes=0,afterBytes=0;const files=new Set(),sizes=[];
 const canonicalBytes=fs.statSync(path.join(root,'metadata-data.js')).size;
 const profileScript=path.join(dir,'profile.js'),profileVersion=fs.existsSync(profileScript)?crypto.createHash('sha256').update(fs.readFileSync(profileScript)).digest('hex').slice(0,12):null;
 const reference=/<script\b[^>]*\bsrc=(["'])(?:\.\.\/|\/trackline\/)?metadata-data\.js(?:\?[^"']*)?\1[^>]*>/i;
 for(const name of fs.readdirSync(dir)){
  if(!/^(?:artist|member)-[a-z0-9-]+\.html$/.test(name))continue;
  const f=path.join(dir,name),html=fs.readFileSync(f,'utf8'),m=html.match(reference);
  // Pages already built can be run again without losing original records.
  if(!m){if(html.includes('meta-shards/'))continue;throw Error('Missing metadata entry on '+name)}
  const id=name.slice(0,-5),projection=profileProjection(db,id,html,aux),payload=require('./pack-profile-meta.cjs').metadataPayload(projection);
  const hash=crypto.createHash('sha256').update(payload).digest('hex').slice(0,24),filename=hash+'.js',target=path.join(out,filename);
  if(!fs.existsSync(target))fs.writeFileSync(target,payload);
  else if(fs.readFileSync(target,'utf8')!==payload)throw Error('Metadata hash collision');
  const replacement=m[0].replace(/\bsrc=(["'])[^"']+\1/i,(_all,quote)=>'src='+quote+'meta-shards/'+filename+quote);
  let next=html.replace(m[0],replacement);
  // The release list may start its fetch immediately. Ensure its metadata
  // projection is available first even on a warm cached catalog response.
  const releaseScript=next.match(/<script\b[^>]*\bsrc=(["'])[^"']*\/artist-releases\.js(?:\?[^"']*)?\1[^>]*><\/script>/i);
  if(releaseScript&&releaseScript.index<next.indexOf(replacement))next=next.replace(replacement+'</script>','').replace(releaseScript[0],replacement+'</script>'+releaseScript[0]);
  // Legacy authored pages often contain the same helper tags twice.
  // All of these same-domain URL versions are content-rewritten by the next Pages step.
  const seenScripts=new Set();
  next=next.replace(/<script\b[^>]*\bsrc=(["'])((?:(?:\.\.\/|\/trackline\/)|https:\/\/zzl120111\.github\.io\/trackline\/)?(?:release-types|artist-releases)\.js(?:\?[^"']*)?)\1[^>]*><\/script>/gi,(tag,_quote,src)=>{
   const key=src.split('?')[0].split('/').pop();if(seenScripts.has(key))return '';seenScripts.add(key);return tag;
  });
  if(profileVersion)next=next.replace(/(\bsrc=["'](?:\.\/)?profile\.js)(?:\?[^"']*)?(["'])/g,'$1?v='+profileVersion+'$2');
  fs.writeFileSync(f,next);
  const size=Buffer.byteLength(payload);files.add(filename);sizes.push(size);pages++;beforeBytes+=canonicalBytes;afterBytes+=size;
 }
 return {pages,files:files.size,canonicalBytes,beforeBytes,afterBytes,maxBytes:Math.max(0,...sizes),medianBytes:sizes.sort((a,b)=>a-b)[Math.floor(sizes.length/2)]??0};
}
module.exports={build,readMeta,readAux,profileProjection};
if(require.main===module)console.log(build(process.argv[2]??process.cwd()));
