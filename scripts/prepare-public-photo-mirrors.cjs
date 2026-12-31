'use strict';
// Only omit a Pages duplicate once the exact same bytes have been independently verified on both media URLs.
// Never remove any source Git file. Never remove a visible photo record or modify canonical metadata.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const H=/^[a-f0-9]{64}$/,L=/^assets\/artist-photos\/(?:artist|member)-[a-z0-9-]+\.(?:jpg|png|webp)$/,CC=/^https:\/\/creativecommons\.org\/licenses\/(?:by|by-sa)\/(?:2\.0|2\.5|3\.0|4\.0)\/?$/;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const readMeta=f=>JSON.parse(fs.readFileSync(f,'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
function walk(root){return fs.readdirSync(root,{withFileTypes:true}).flatMap(x=>x.isSymbolicLink()?[]:x.isDirectory()?walk(path.join(root,x.name)):[path.join(root,x.name)])}
function guard(root,opts={}){
 const r=fs.realpathSync(root);if(path.basename(r)!=='public')throw Error('Require isolated Pages directory');
 const ip=path.join(r,'artists','local-photo-mirror-index.json');if(!fs.existsSync(ip))return {omitted:0,bytes:0,entries:[]};
 if(fs.realpathSync(ip)!==ip||fs.lstatSync(ip).isSymbolicLink())throw Error('Unsafe mirror index');
 const index=JSON.parse(fs.readFileSync(ip,'utf8'));if(index.schema!=='trackline-local-photo-mirror.v1'||!Array.isArray(index.entries)||index.fixtureOnly===true&&!opts.testOnly)throw Error('Invalid mirror index or test-only fixture');
 const md=readMeta(path.join(r,'metadata-data.js')),assocs=new Map(),rels=new Set(),entries=[];
 for(const e of index.entries){if(!L.test(e.localPath)||rels.has(e.localPath))throw Error('Unsafe/duplicate mirror path');rels.add(e.localPath)}
 for(const [id,a] of Object.entries(md.artists??{}))for(const p of [a.photo,...(a.photos||[]),...(a.groupContextPhotos||[])])if(p&&rels.has(p.localPath)){const list=assocs.get(p.localPath)||[];list.push({id,p});assocs.set(p.localPath,list)}
 const refs=new Map();
 for(const f of walk(r)){const rel=path.relative(r,f).split(path.sep).join('/');if(rel==='metadata-data.js'||rel==='artists/local-photo-mirror-index.json'||rel.startsWith('assets/')||rel.startsWith('scripts/')||rel.startsWith('tests/')||rel.startsWith('catalog-audit-')||!(/\.(html|js|json|css|svg|md)$/i.test(rel)))continue;
  for(const m of fs.readFileSync(f,'utf8').matchAll(/assets\/artist-photos\/[A-Za-z0-9_.%+-]+/g))if(rels.has(m[0]))refs.set(m[0],rel);
 }
 for(const e of index.entries){
  if(!H.test(e.sha256)||e.sourceSha256!==e.sha256||!CC.test(e.licenseUrl)||!Number.isInteger(e.width)||!Number.isInteger(e.height)||!Number.isInteger(e.bytes)||e.bytes<=0)throw Error('Invalid original proof');
  if(!new RegExp('^(?:gen-[1-9][0-9]*|solo|unclassified)/display-original/'+e.sha256+'\\.(?:jpg|png|webp)$').test(e.path))throw Error('Invalid mirror archive path');
  const page='https://zzl120111.github.io/trackline-media-photos/'+e.path,rawRe=new RegExp('^https://raw\\.githubusercontent\\.com/zzl120111/trackline-media-photos/[a-f0-9]{40}/'+e.path.replaceAll('.','\\.')+'$');
  const valid=p=>p&&p.publicVerified===true&&p.httpStatus===200&&p.verifiedSha256===e.sha256&&p.verifiedBytes===e.bytes&&p.verifiedWidth===e.width&&p.verifiedHeight===e.height&&p.verifiedUrl===p.url&&['image/jpeg','image/png','image/webp'].includes(p.verifiedContentType)&&typeof p.verifiedAt==='string'&&Number.isFinite(Date.parse(p.verifiedAt));
  if(!valid(e.pagesProof)||e.pagesProof.url!==page||!valid(e.rawProof)||!rawRe.test(e.rawProof.url))throw Error('Missing exact dual public verification: '+e.localPath);
  const rows=assocs.get(e.localPath)||[],profiles=[...new Set(rows.map(x=>x.id))].sort();
  if(!rows.length||JSON.stringify(profiles)!==JSON.stringify(e.profiles)||rows.some(({p})=>[p.localSha256,p.sourceSha256,p.localW,p.localH,p.page,p.url,p.credit,p.license,p.licenseUrl].some((x,i)=>x!==[e.sha256,e.sha256,e.width,e.height,e.sourcePage,e.sourceUrl,e.credit,e.license,e.licenseUrl][i])))throw Error('Changed metadata association: '+e.localPath);
  if(refs.has(e.localPath))throw Error('Direct runtime reference must remain local: '+e.localPath+' from '+refs.get(e.localPath));
  const f=path.join(r,e.localPath);if(!fs.existsSync(f)||fs.realpathSync(f)!==f||!fs.lstatSync(f).isFile()||fs.lstatSync(f).isSymbolicLink())throw Error('Missing exact staged duplicate '+e.localPath);
  const b=fs.readFileSync(f);if(b.length!==e.bytes||hash(b)!==e.sha256)throw Error('Byte mismatch '+e.localPath);
  entries.push({path:e.localPath,sha256:e.sha256,bytes:e.bytes,publicMirror:page,rawMirror:e.rawProof.url,sourceGit:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/'+e.localPath});
 }
 const report={schema:'trackline-identical-photo-mirror-stage.v1',description:'Only duplicate delivery bytes are omitted from isolated Pages artifact; exact source Git image and all profile/photo records preserved.',omitted:entries.length,bytes:entries.reduce((n,e)=>n+e.bytes,0),entries};
 if(!opts.dryRun){
  // Public packed global fallback must know the exact same mirror mapping even if a profile shard cannot load.
  // Only add a public build projection. Artist/release/entity/archive proof source records remain byte-equivalent.
  if(Object.hasOwn(md,'localPhotoMirrors'))throw Error('Unexpected preexisting mirror projection in canonical source');
  md.localPhotoMirrors=Object.fromEntries(index.entries.map(e=>[e.sha256,e]));
  fs.writeFileSync(path.join(r,'metadata-data.js'),'window.TracklineMetaData='+JSON.stringify(md)+';\n');
  for(const e of entries)fs.unlinkSync(path.join(r,e.path));
  fs.writeFileSync(path.join(r,'photo-identical-mirror-manifest.json'),JSON.stringify(report))
 }
 return report;
}
if(require.main===module)console.log(JSON.stringify(guard(process.argv[2],{dryRun:process.argv[3]==='dry-run'}),null,2));
module.exports={guard};
