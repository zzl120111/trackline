const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const md=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const source=fs.readFileSync('metadata.js','utf8');
function render(id,rec){let inserted='';const mock={URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/'+id+'.html'},window:{TracklineMetaData:{artists:{[id]:rec}}},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,s)=>inserted=s})})}};vm.runInContext(source,vm.createContext(mock));return inserted;}
let n=0;
for(const id of ['member-chakra-ryeowon','member-zea-siwan','member-katseye-yoonchae']){
 const rec=md.artists[id],photos=rec.photos.filter(p=>p.flickrPhotoId&&['9134112667','8920006770','53021687404','55660694336','55661120000'].includes(p.flickrPhotoId));
 for(const p of photos){const output=render(id,rec);assert.ok(output.includes(p.localPath),p.localPath);const bad={...p,permissionSource:'https://example.com/other'};assert.ok(!render(id,{photo:bad,photos:[bad]}).includes(p.localPath));n++;}
}
assert.equal(n,5);console.log('All five exact newly authorized photo sources render; altered permission rejected.');
