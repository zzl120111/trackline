'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
// Pages delivery only. The original scripts and styles remain individually addressable.
function apply(root){
 let pages=0;
 const names=new Map(),read=f=>fs.readFileSync(path.join(root,f),'utf8');
 function artifact(files,type){
  const id=files.join('|');if(names.has(id))return names.get(id);
  const parts=files.map(read);
  if(parts.some(x=>type==='js'?/currentScript|document\.write\(/.test(x):/@import\b/.test(x)))return;
  const body=parts.join(type==='js'?'\n;\n':'\n');
  if(type==='js')new vm.Script(body);
  const name='entry-'+crypto.createHash('sha256').update(body).digest('hex').slice(0,20)+'.'+type;
  const f=path.join(root,name);
  if(!fs.existsSync(f))fs.writeFileSync(f,body);
  if(read(name)!==body)throw Error('Entry digest collision');
  names.set(id,name);return name;
 }
 function page(file){
  const home=file==='index.html',directory=file==='artists/index.html',prefix=home?'':'../';
  const original=read(file);let html=original;
  function combine(type,files){
   const tags=files.map(f=>{
    const url=home?f:path.posix.relative('artists',f);
    const src=url.replaceAll('.','\\.')+'(?:\\?[^"]*)?';
    return html.match(new RegExp(type==='js'?'<script defer src="'+src+'"></script>':'<link rel="stylesheet" href="'+src+'">'))?.[0];
   });
   if(!tags.every(Boolean)||tags.some((v,i)=>i&&html.indexOf(v)<=html.indexOf(tags[i-1])))return;
   if(type==='js'&&!html.includes(tags.join('')))return;
   const dest=artifact(files,type);if(!dest)return;
   const token=type==='js'?'<script defer src="'+prefix+dest+'"></script>':'<link rel="stylesheet" href="'+prefix+dest+'">';
   html=html.replace(tags[0],token);
   for(const tag of tags.slice(1))html=html.replace(tag,'');
  }
  if(home||directory)combine('js',['artists/catalog.js','artists/member-search.js']);
  if(home){
   combine('css',['room.css','event-status.css','catalog-stats.css','christmas.css']);
   combine('js',['artist-directory-route.js','chart-identity.js']);
   combine('js',['schedule-data.js','schedule-details.js']);
   combine('js',['preference-graph.js','preferences.js']);
   combine('js',['calendar-data.js','history/issues.js','event-status.js','content-route.js','following.js','legacy-pages.js']);
   // Render the actual overview on the build server. The runtime remains in place.
   const source=read('room.js'),match=/^window\.RoomData\s*=\s*([\s\S]*?);?\s*$/.exec(read('data.js'));
   const body=/if\(q\('#overview'\)\)\{([\s\S]*?)\n\}/.exec(source);
   const helpers=source.split('\n').filter(l=>/^const (currentCharts|availableCharts|stagedChart|published|provisional|references)=/.test(l));
   if(match&&body&&helpers.length===6){
    const D=JSON.parse(match[1]),nodes={'#edition-code':{},'#date-note':{},'#stats':{}};
    if(/^\d{4}-\d\d-\d\d$/.test(D.date)){
     vm.runInNewContext("const q=s=>nodes[s],fmt=n=>new Intl.NumberFormat('zh-CN').format(n);\n"+helpers.join('\n')+'\n'+body[1],{D,nodes},{timeout:1200});
     for(const id of Object.keys(nodes)){
      const val=nodes[id].textContent??nodes[id].innerHTML;
      if(typeof val!=='string'||/[<>]/.test(val.replace(/<\/?b>|<div class="signal-row">|<\/div>|<\/?span>/g,'')))continue;
      html=html.replace('id="'+id.slice(1)+'"></','id="'+id.slice(1)+'">'+val+'</');
     }
    }
   }
  }else if(directory){
   combine('js',['artists/directory-meta.js','artists/search-pinyin.js','artists/search.js','artists/work-search.js','artists/directory-sort.js']);
  }else{
   combine('css',['room.css','metadata.css']);
   combine('js',['release-types.js','artist-releases.js']);
  }
  if(html!==original){fs.writeFileSync(path.join(root,file),html);pages++}
 }
 page('index.html');page('artists/index.html');
 for(const f of fs.readdirSync(path.join(root,'artists')))if(/^(?:artist|member)-[\w-]+\.html$/.test(f))page('artists/'+f);
 return {pages,assets:names.size};
}
module.exports={apply};
