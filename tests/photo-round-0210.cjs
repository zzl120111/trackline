const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const md=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const source=fs.readFileSync('metadata.js','utf8');
function render(id,rec){let inserted='';const mock={URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:{artists:{[id]:rec}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,s)=>inserted=s})})}};vm.runInContext(source,vm.createContext(mock));return inserted;}
let n=0,archived=0;
for(const id of ['member-chakra-ryeowon','member-zea-siwan','member-katseye-yoonchae']){
 const rec=md.artists[id],photos=[...new Map([rec.photo,...(rec.photos??[])].filter(Boolean).map(p=>[p.localPath,p])).values()].filter(p=>p.flickrPhotoId&&['9134112667','8920006770','53021687404','55660694336','55661120000'].includes(p.flickrPhotoId));
 for(const p of photos){const output=render(id,rec);const low=p.clarityReview?.method==='visual-original'&&p.clarityReview?.sha256===p.localSha256&&p.clarityReview?.verdict==='unclear';assert.equal(output.includes(p.localPath),!low,p.localPath);assert.ok(fs.existsSync(p.localPath),'Archived source kept');const bad={...p,permissionSource:'https://example.com/other'};assert.ok(!render(id,{photo:bad,photos:[bad]}).includes(p.localPath));n++;}
 for(const p of rec.groupContextPhotos??[]){if(!['55660694336','55661120000'].includes(p.flickrPhotoId))continue;assert.ok(fs.existsSync(p.localPath));assert.equal(p.contextOnly,true);assert.ok(!render(id,rec).includes(p.localPath),'Group scene must not become member portrait');archived++;}
}
assert.equal(n,3);assert.equal(archived,2);console.log('Three authorized individual photos independently checked; confirmed low clarity hidden, originals preserved; two group scenes are retained but excluded from member portrait gallery. Altered permission rejected.');
