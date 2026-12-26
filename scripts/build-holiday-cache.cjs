'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const VERSION='20261225-holiday8';
function refreshHtml(html,assets={}){
 let revised=html.replace(/由\s*ChatGPT\s*制作/g,'由 ChatGPT Dot 制作').replace(/(route-guard\.js\?v=)[^"'&\s<>]+/g, '$1'+VERSION);
 return revised.replace(/((?:src|href)=["'])([^"']+)(["'])/g,(all,start,value,end)=>{
  const [raw,query='']=value.split('?'),name=raw.split('/').pop(),hash=assets[name];
  if(!hash||!/^https:\/\/zzl120111\.github\.io\/trackline\/|^(?!https?:|data:|\/\/)/.test(raw))return all;
  const params=new URLSearchParams(query.replace(/&amp;/g,"&"));params.set('v',hash);return start+raw+'?'+params.toString().replace(/&/g,'&amp;')+end;
 });
}
function refresh(root){
 let pages=0,changed=0,missing=[];
 const paths=['metadata.js','metadata-data.js','metadata.css','release.js','release-types.js','artist-releases.js','song-genres-data.js','work-intro.js','entity.js','artists/index.js','artists/directory-meta.js','artists/directory-sort.js','artists/search.js','artists/work-search.js','catalog-stats.js','artists/catalog.js','artists/member-search.js','preference-graph.js','calendar-data.js','data.js','schedule-data.js','artists/profile-layout.css','room.css'];const assets={};for(const p of paths){const f=path.join(root,p);if(fs.existsSync(f))assets[path.basename(p)]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,12);}
 // Worker and imports are tied to the directory controller's cache token.
 const workerFiles=['artists/index.js','artists/work-search-worker.js','artists/work-search.js','artists/directory-sort.js','artists/search-pinyin.js'];
 if(workerFiles.every(p=>fs.existsSync(path.join(root,p))))assets['index.js']=crypto.createHash('sha256').update(workerFiles.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n')).digest('hex').slice(0,12);
 function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name.startsWith('.'))continue;const p=path.join(dir,entry.name);if(entry.isDirectory())visit(p);else if(entry.isFile()&&p.endsWith('.html')){pages++;const old=fs.readFileSync(p,'utf8'),next=refreshHtml(old,assets);if(!next.includes('route-guard.js?v='+VERSION))missing.push(path.relative(root,p));if(old!==next){fs.writeFileSync(p,next);changed++}}}}
 visit(root);if(missing.length)throw Error('Missing shared logo entry: '+missing.join(', '));return {pages,changed};
}
module.exports={refresh,refreshHtml,VERSION};
if(require.main===module)console.log(refresh(process.argv[2]??process.cwd()));
