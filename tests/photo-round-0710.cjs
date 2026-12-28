const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const md=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''))
const source=fs.readFileSync('metadata.js','utf8');
function render(id,rec){let inserted='';const mock={URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:{artists:{[id]:rec}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,s)=>inserted=s})})}};vm.runInContext(source,vm.createContext(mock));return inserted;}
for(const id of ['member-cnblue-lee-jung-shin','member-b1a4-jinyoung']){
 const p=md.artists[id].photos.find(p=>p.localPath?.includes('-flickr-')&&p.clarityReview?.method==='visual-source-rendition'&&p.license==='CC BY-ND 2.0');
 assert.ok(p,id);assert.equal(p.personalPortrait,true);assert.equal(p.clarityReview.sha256,p.localSha256);assert.equal(p.sourceSha256,p.localSha256);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p.localPath)).digest('hex'),p.localSha256);
 let output=render(id,{photos:[p]});assert.ok(output.includes(p.localPath),id);assert.ok(output.includes('全尺寸原图未核'),id);
 assert.ok(!render(id,{photos:[{...p,permissionSource:'https://example.com/other'}]}).includes(p.localPath),id);
 assert.ok(!render(id,{photos:[{...p,localSha256:'0'.repeat(64)}]}).includes(p.localPath),id);
}
console.log('Two exact licensed unchanged ND single-person source renditions displayed, native full-size still unknown; permission/hash negatives blocked.');
