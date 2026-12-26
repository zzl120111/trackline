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
function profileProjection(db,profileId,html){
 // Existing HTML supplies precisely the catalog key used by the release filter.
 // Include all catalog keys if a page has multiple panels; the profile id is
 // also allowed for historical per-member mappings.
 const keys=new Set([profileId]);
 for(const m of html.matchAll(/\bdata-catalog\s*=\s*(["'])([a-z0-9-]+)\1/gi))keys.add(m[2]);
 return {
  artists:Object.hasOwn(db.artists,profileId)?{[profileId]:db.artists[profileId]}:{},
  entities:db.entities, // retain entire small entity map, including shared aliases
  releases:db.releases.filter(row=>Array.isArray(row)&&keys.has(row[0]))
 };
}
function build(root){
 const db=readMeta(root),dir=path.join(root,'artists'),out=path.join(dir,'meta-shards');
 fs.mkdirSync(out,{recursive:true});
 let pages=0,beforeBytes=0,afterBytes=0;const files=new Set(),sizes=[];
 const canonicalBytes=fs.statSync(path.join(root,'metadata-data.js')).size;
 const reference=/<script\b[^>]*\bsrc=(["'])(?:\.\.\/|\/trackline\/)?metadata-data\.js(?:\?[^"']*)?\1[^>]*>/i;
 for(const name of fs.readdirSync(dir)){
  if(!/^(?:artist|member)-[a-z0-9-]+\.html$/.test(name))continue;
  const f=path.join(dir,name),html=fs.readFileSync(f,'utf8'),m=html.match(reference);
  // Pages already built can be run again without losing original records.
  if(!m){if(html.includes('meta-shards/'))continue;throw Error('Missing metadata entry on '+name)}
  const id=name.slice(0,-5),projection=profileProjection(db,id,html),payload='window.TracklineMetaData='+JSON.stringify(projection)+';\n';
  const hash=crypto.createHash('sha256').update(payload).digest('hex').slice(0,24),filename=hash+'.js',target=path.join(out,filename);
  if(!fs.existsSync(target))fs.writeFileSync(target,payload);
  else if(fs.readFileSync(target,'utf8')!==payload)throw Error('Metadata hash collision');
  const replacement=m[0].replace(/\bsrc=(["'])[^"']+\1/i,(_all,quote)=>'src='+quote+'meta-shards/'+filename+quote);
  const next=html.replace(m[0],replacement);
  fs.writeFileSync(f,next);
  const size=Buffer.byteLength(payload);files.add(filename);sizes.push(size);pages++;beforeBytes+=canonicalBytes;afterBytes+=size;
 }
 return {pages,files:files.size,canonicalBytes,beforeBytes,afterBytes,maxBytes:Math.max(0,...sizes),medianBytes:sizes.sort((a,b)=>a-b)[Math.floor(sizes.length/2)]??0};
}
module.exports={build,readMeta,profileProjection};
if(require.main===module)console.log(build(process.argv[2]??process.cwd()));
