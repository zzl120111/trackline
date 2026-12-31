'use strict';
// Preserve the same complete global object and URL in the Pages artifact.
// Profile/detail pages already consume exact shards. The source repo remains
// ordinary JSON-in-JS, while the redundant public full copy is losslessly packed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const sum=b=>crypto.createHash('sha256').update(b).digest('hex'),filename='metadata-data.js';
function apply(root){
 const abs=path.resolve(root);if(path.basename(abs)!=='public'||fs.realpathSync(abs)!==abs)throw Error('Isolated public directory required');
 const f=path.join(abs,filename),raw=fs.readFileSync(f,'utf8'),prefix='window.TracklineMetaData=';
 if(!raw.startsWith(prefix))throw Error('Unexpected metadata script');
 const content=raw.slice(prefix.length).trim().replace(/;$/,'');if(content.startsWith('JSON.parse('))return {unchanged:true,reason:'already packed'};
 const db=JSON.parse(content),packed=require('./pack-profile-meta.cjs').metadataPayload(db);
 if(Buffer.byteLength(packed)>=Buffer.byteLength(raw))return {unchanged:true,reason:'packing not beneficial'};
 const window={};vm.runInNewContext(packed,{window,atob,TextDecoder,Uint8Array},{timeout:30000});
 if(JSON.stringify(window.TracklineMetaData)!==JSON.stringify(db))throw Error('Complete packed metadata round trip failed');
 const originalSHA=sum(raw),packedSHA=sum(packed),version=packedSHA.slice(0,12);let references=0;
 // Refresh only the exact metadata-data.js reference, preserving all other
 // page/helper versions and details-route preloads constructed earlier.
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.isSymbolicLink())continue;const file=path.join(dir,e.name);if(e.isDirectory()){if(!['assets','scripts','tests','meta-shards','detail-shards','genre-shards','chart-profile'].includes(e.name))walk(file);continue}if(!/\.html$/i.test(e.name))continue;
 const txt=fs.readFileSync(file,'utf8'),newTxt=txt.replace(/((?:src|href)=["'])((?:\.\.\/|\/trackline\/|https:\/\/zzl120111\.github\.io\/trackline\/)?metadata-data\.js)(?:\?([^"']*))?(["'])/g,(_all,pre,u,q,post)=>{const p=new URLSearchParams((q??'').replace(/&amp;/g,'&'));p.set('v',version);references++;return pre+u+'?'+p.toString().replace(/&/g,'&amp;')+post});if(newTxt!==txt)fs.writeFileSync(file,newTxt);}}
 walk(abs);
 fs.writeFileSync(f,packed);
 const report={schema:'trackline-public-metadata-pack.v1',canonicalSource:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/'+filename,originalSHA256:originalSHA,packedSHA256:packedSHA,beforeBytes:Buffer.byteLength(raw),afterBytes:Buffer.byteLength(packed),savedBytes:Buffer.byteLength(raw)-Buffer.byteLength(packed),artistRecords:Object.keys(db.artists??{}).length,entityRecords:Object.keys(db.entities??{}).length,releaseMetadataRows:db.releases?.length??0,photoArchiveProofs:Object.keys(db.photoArchiveProofs??{}).length,refreshedHtmlReferences:references,exactRoundTrip:true};
 fs.writeFileSync(path.join(abs,'metadata-packing-audit.json'),JSON.stringify(report)+'\n');return report;
}
module.exports={apply};
if(require.main===module)console.log(apply(process.argv[2]??process.cwd()));
