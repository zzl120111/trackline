'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const VERSION='20270102-themeparallel1';
// Only exact authored eyebrow labels are translated; content, official titles and
// search aliases never enter this map. The generated public HTML is localized.
const EYEBROW_ZH=Object.freeze({'MEMBER PROFILE':'成员档案','ARTIST FILE':'艺人档案','ARTIST DIRECTORY':'艺人目录','MUSIC PROJECT':'音乐企划','LABEL DIRECTORY':'厂牌目录','WISH POOL · COMMUNITY FEEDBACK':'许愿池 · 用户反馈','THE BRIEF':'新闻简报','ISSUE ARCHIVE':'历史刊期','FOLLOWING':'关注动态','DAILY MUSIC DESK':'每日音乐成绩','CHART DESK':'分榜','CATALOG STATUS':'资料库更新状态'});
function localizeEyebrows(html){
 return html.replace(/(<p\b[^>]*\bclass=["']eyebrow["'][^>]*>)([^<]*)(<\/p>)/g,(all,start,label,end)=>Object.hasOwn(EYEBROW_ZH,label.trim())?start+EYEBROW_ZH[label.trim()]+end:all);
}
function refreshHtml(html,assets={}){
 let revised=localizeEyebrows(html).replace(/由\s*ChatGPT\s*制作/g,'由 ChatGPT Dot 制作').replace(/(route-guard\.js\?v=)[^"'&\s<>]+/g, '$1'+VERSION);
 return revised.replace(/((?:src|href)=["'])([^"']+)(["'])/g,(all,start,value,end)=>{
  const [preFragment,fragment]=value.split('#',2),[raw,query='']=preFragment.split('?'),name=raw.split('/').pop(),hash=assets[name];
  // Calendar navigation uses the current data/content version, never an old fixed date.
  if(name==='calendar.html'&&!/^https:\/\/zzl120111\.github\.io\/trackline\/calendar\.html$|^(?:\.\.?\/)*calendar\.html$|^\/trackline\/calendar\.html$/.test(raw))return all;
  if(name==='news.html'&&!/^https:\/\/zzl120111\.github\.io\/trackline\/news\.html$|^(?:\.\.?\/)*news\.html$|^\/trackline\/news\.html$/.test(raw))return all;
  if(!hash||!/^https:\/\/zzl120111\.github\.io\/trackline\/|^(?!https?:|data:|\/\/)/.test(raw))return all;
  const params=new URLSearchParams(query.replace(/&amp;/g,"&"));params.set('v',hash);return start+raw+'?'+params.toString().replace(/&/g,'&amp;')+(fragment===undefined?'':'#'+fragment)+end;
 });
}
function refresh(root){
 let pages=0,changed=0,missing=[];
 const paths=['metadata.js','metadata-data.js','metadata.css','release.js','release-types.js','artist-releases.js','song-genres-data.js','work-intro.js','entity.js','artists/index.js','artists/directory-meta.js','artists/directory-sort.js','artists/search.js','artists/work-search.js','catalog-stats.js','artists/catalog.js','artists/member-search.js','preference-graph.js','preferences.js','calendar-data.js','data.js','news-analysis-data.js','schedule-data.js','room.js','chart-routes.js','history/history.js','artists/profile-layout.css','artists/age.js','room.css'];const assets={};for(const p of paths){const f=path.join(root,p);if(fs.existsSync(f))assets[path.basename(p)]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,12);}
 // Include calendar content and rendering dependencies in the navigation cache token.
 // Normalize generated version parameters so a repeated build is deterministic.
 const calendarFiles=['calendar.html','data.js','schedule-data.js','calendar-data.js','room.js','following.js'];
 if(calendarFiles.every(p=>fs.existsSync(path.join(root,p))))assets['calendar.html']=crypto.createHash('sha256').update(JSON.stringify(calendarFiles.map(p=>{
  const content=fs.readFileSync(path.join(root,p),'utf8');
  return [p,p==='calendar.html'?refreshHtml(content).replace(/((?:src|href)=["'])([^"']+)(["'])/g,(all,start,value,end)=>{
   const [pre,fragment]=value.split('#',2),[raw,query='']=pre.split('?'),params=new URLSearchParams(query.replace(/&amp;/g,'&'));
   params.delete('v');const q=params.toString().replace(/&/g,'&amp;');return start+raw+(q?'?'+q:'')+(fragment===undefined?'':'#'+fragment)+end;
  }):content];
 }))).digest('hex').slice(0,12);
 // Tie news navigation to both verified news rows and analysis; avoid stale HTML/JS after daily updates.
 const newsFiles=['news.html','data.js','news-analysis-data.js','room.js'];
 if(newsFiles.every(p=>fs.existsSync(path.join(root,p))))assets['news.html']=crypto.createHash('sha256').update(JSON.stringify(newsFiles.map(p=>{
  const content=fs.readFileSync(path.join(root,p),'utf8');
  if(p!=='news.html')return [p,content];
  return [p,refreshHtml(content).replace(/((?:src|href)=["'])([^"']+)(["'])/g,(all,start,value,end)=>{
   const [pre,fragment]=value.split('#',2),[raw,query='']=pre.split('?'),params=new URLSearchParams(query.replace(/&amp;/g,'&'));
   params.delete('v');const q=params.toString().replace(/&/g,'&amp;');return start+raw+(q?'?'+q:'')+(fragment===undefined?'':'#'+fragment)+end;
  })];
 }))).digest('hex').slice(0,12);
 // Worker and imports are tied to the directory controller's cache token.
 const workerFiles=['artists/index.js','artists/work-search-worker.js','artists/work-search.js','artists/directory-sort.js','artists/search-pinyin.js'];
 if(workerFiles.every(p=>fs.existsSync(path.join(root,p))))assets['index.js']=crypto.createHash('sha256').update(workerFiles.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n')).digest('hex').slice(0,12);
 function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name.startsWith('.'))continue;const p=path.join(dir,entry.name);if(entry.isDirectory())visit(p);else if(entry.isFile()&&p.endsWith('.html')){pages++;const old=fs.readFileSync(p,'utf8'),next=refreshHtml(old,assets);if(!next.includes('route-guard.js?v='+VERSION))missing.push(path.relative(root,p));if(old!==next){fs.writeFileSync(p,next);changed++}}}}
 visit(root);if(missing.length)throw Error('Missing shared logo entry: '+missing.join(', '));return {pages,changed};
}
module.exports={refresh,refreshHtml,VERSION};
if(require.main===module)console.log(refresh(process.argv[2]??process.cwd()));
