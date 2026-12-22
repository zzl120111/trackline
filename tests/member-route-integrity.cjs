'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const missing=[];
function all(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()&&x.name!=='.git'&&x.name!=='assets'?all(path.join(dir,x.name)):x.isFile()&&x.name.endsWith('.html')?[path.join(dir,x.name)]:[])}
for(const f of all('.')){
 const html=fs.readFileSync(f,'utf8');
 for(const m of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)){
  const href=m[1].replace(/&amp;/g,'&').split(/[?#]/)[0];
  if(/^(?:https?:|\/\/|mailto:|javascript:)/i.test(href)||!/(?:^|\/)(?:member|artist)-[a-z0-9-]+\.html$/.test(href))continue;
  const full=path.resolve(path.dirname(f),decodeURIComponent(href));
  if(!fs.existsSync(full))missing.push(f+' → '+href);
 }
}
assert.deepEqual(missing,[],'Broken public artist/member links');
console.log('Passed: all static artist/member links resolve to actual local HTML files.');
