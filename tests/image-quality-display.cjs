'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const md=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const source=fs.readFileSync('metadata.js','utf8');
function render(id,rec){let inserted='';const mock={URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:{artists:{[id]:rec}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,s)=>inserted=s})})}};vm.runInContext(source,vm.createContext(mock));return inserted;}
const id='member-chakra-ryeowon',rec=md.artists[id],p=[rec.photo,...rec.photos??[]].find(p=>p?.flickrPhotoId==='9134112667');
assert.ok(p?.localSha256&&fs.existsSync(p.localPath));
const verdict=v=>({...p,personalPortrait:true,contextOnly:false,qualityExcluded:false,clarityReview:{method:'visual-original',sha256:p.localSha256,verdict:v,reason:'test visual original evidence'}});
assert.ok(render(id,{photo:verdict('clear')}).includes(p.localPath));
assert.ok(!render(id,{photo:{...verdict('clear'),personalPortrait:undefined}}).includes(p.localPath),'no verified individual identity, do not render in member gallery');
assert.ok(!render(id,{photo:verdict('unclear')}).includes(p.localPath));assert.ok(render(id,{photo:verdict('unclear')}).includes('暂无通过当前清晰度要求的照片'));
assert.ok(render(id,{photo:{...verdict('unclear'),clarityReview:{...verdict('unclear').clarityReview,sha256:'different'}}}).includes(p.localPath),'stale review is unknown not current low');
const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/release.html'},window:{TracklineMetaData:md},document:{querySelector:()=>null,createElement:()=>({}),head:{append(){}}}});
vm.runInContext(source,ctx);
const meta=ctx.window.TracklineMeta;
let inspected=0;
for(const name of fs.readdirSync('releases').filter(x=>x.endsWith('.json'))){
 const a=JSON.parse(fs.readFileSync('releases/'+name,'utf8'));
 for(const r of a.releases??[]){const c=r.cover;if(!c?.clarityReview||c.clarityReview.verdict!=='unclear'||c.clarityReview.method!=='visual-original'||!c.clarityReview.sha256||![c.sha256,c.localSha256].includes(c.clarityReview.sha256))continue;
 const result=meta.release(name.slice(0,-5),r.title,null,{release:r,ambiguous:true});
 assert.ok(result.includes('原图清晰度不足，暂不展示'));
 assert.ok(!result.includes('src="'+(c.localPath||c.url)+'"'),'confirmed low artwork not rendered');
 inspected++;
 if(inspected>=12)break;
 }if(inspected>=12)break;
}
assert.ok(inspected>0);
console.log('Confirmed low photo and '+inspected+' real cover entries suppressed; source retained, stale review not counted.');
