'use strict';
const fs=require('node:fs'),path=require('node:path');
const VERSION='20261225-holiday7';
function refreshHtml(html){
 return html.replace(/(route-guard\.js\?v=)[^"'&\s<>]+/g, '$1'+VERSION);
}
function refresh(root){
 let pages=0,changed=0,missing=[];
 function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name.startsWith('.'))continue;const p=path.join(dir,entry.name);if(entry.isDirectory())visit(p);else if(entry.isFile()&&p.endsWith('.html')){pages++;const old=fs.readFileSync(p,'utf8'),next=refreshHtml(old);if(!next.includes('route-guard.js?v='+VERSION))missing.push(path.relative(root,p));if(old!==next){fs.writeFileSync(p,next);changed++}}}}
 visit(root);if(missing.length)throw Error('Missing shared logo entry: '+missing.join(', '));return {pages,changed};
}
module.exports={refresh,refreshHtml,VERSION};
if(require.main===module)console.log(refresh(process.argv[2]??process.cwd()));
