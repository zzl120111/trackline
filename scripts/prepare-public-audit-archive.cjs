'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const re=/^catalog-audit-[A-Za-z0-9-]+\.json$/;
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isSymbolicLink()?[]:e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function apply(root,opts={}){
 const pub=path.resolve(root);
 if(path.basename(pub)!=='public'||fs.realpathSync(pub)!==pub)throw Error('Require isolated Pages public directory');
 const candidates=new Set(fs.readdirSync(pub,{withFileTypes:true}).filter(x=>x.isFile()&&re.test(x.name)).map(x=>x.name));
 const keep=new Set();
 for(const f of walk(pub)){
  const rel=path.relative(pub,f).split(path.sep).join('/');
  if(candidates.has(rel)||rel==='catalog-evidence-archive.json'||/^(assets|scripts|tests)\//.test(rel)||!(/\.(html|js|json|css|svg|md)$/i.test(rel)))continue;
  const s=fs.readFileSync(f,'utf8');
  // Do not remove any file referenced in rendered pages or runtime data.
  for(const m of s.matchAll(/catalog-audit-[A-Za-z0-9-]+\.json/g))if(candidates.has(m[0]))keep.add(m[0]);
  // A dynamic prefix is a potential runtime dependency. Preserve the entire set.
  if(rel.endsWith('.js')&&/catalog-audit-/.test(s)&&!/catalog-audit-[A-Za-z0-9-]+\.json/.test(s))for(const n of candidates)keep.add(n);
 }
 const entries=[];
 for(const rel of [...candidates].sort()){
  if(keep.has(rel))continue;const f=path.join(pub,rel),b=fs.readFileSync(f);
  // Only historical audit evidence; never omit a release, entity, news or chart.
  const d=JSON.parse(b.toString('utf8'));
  if(!d||typeof d!=='object')continue;
  entries.push({path:rel,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex'),source:'https://github.com/zzl120111/trackline/blob/'+(process.env.GITHUB_SHA||'main')+'/'+rel});
 }
 const report={schema:'trackline-audit-source-archive.v1',description:'Historical build audit evidence is retained byte-for-byte in the GitHub source repository; public runtime pages and all artist, release, song, and chart datasets remain unchanged. Public links are retained when referenced.',entries,kept:[...keep].sort(),removedBytes:entries.reduce((s,e)=>s+e.bytes,0)};
 if(!opts.dryRun){for(const e of entries)fs.unlinkSync(path.join(pub,e.path));fs.writeFileSync(path.join(pub,'catalog-evidence-archive.json'),JSON.stringify(report));}
 return report;
}
if(require.main===module){const r=apply(process.argv[2],{dryRun:process.argv[3]==='dry-run'});console.log('Historical source-only audit files:',r.entries.length,'bytes omitted from Pages duplicate:',r.removedBytes,'references kept:',r.kept.length);}
module.exports={apply};
