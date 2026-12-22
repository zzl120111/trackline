const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('artists/member-chinese-names.json','utf8'));
assert.equal(data.schema,'trackline-official-member-chinese-names.v1');
for(const [id,r] of Object.entries(data.records)){
 assert.match(id,/^member-[a-z0-9-]+$/);assert.match(r.name,/[\u3400-\u9fff]/u);
 assert.equal(new URL(r.source).protocol,'https:');assert.ok(r.label);
 const member=fs.readFileSync('artists/'+id+'.html','utf8');
 assert.ok(/src="(?:profile|member-names)\.js(?:\?[^"]*)?"/.test(member),id);
}
function el(tag,text=''){return {tag,own:text,children:[],dataset:{},className:'',get textContent(){return this.own+this.children.map(x=>typeof x==='string'?x:x.textContent).join('')},set textContent(x){this.own=x;this.children=[]},append(...x){this.children.push(...x)},querySelector(q){return this.children.find(x=>typeof x==='object'&&((q==='[data-official-name-source]'&&x.dataset?.officialNameSource)||(q.startsWith('.')&&x.className===q.slice(1))))??null}}}
function run(path,root){
 const ctx=vm.createContext({URL,location:{href:'https://example.test/trackline/artists/'+path,origin:'https://example.test',pathname:'/trackline/artists/'+path},document:{querySelector:()=>root,createElement:el},window:{},fetch:()=>Promise.resolve({ok:false})});
 vm.runInContext(fs.readFileSync('artists/member-names.js','utf8'),ctx);return ctx.window.TracklineMemberNames;
}
const link=el('a','LILY');link.getAttribute=()=> 'member-nmixx-lily.html';link.parentElement=el('li','릴리');const other=el('a','JINI');other.getAttribute=()=> 'member-nmixx-jinni.html';other.parentElement=el('li');
const same=el('a','LILY（朴珍）');same.getAttribute=link.getAttribute;same.parentElement=el('li','LILY（朴珍）');
const sec={querySelector:()=>({textContent:'成员资料'}),querySelectorAll:()=>[link,other,same]};
const root={querySelectorAll:()=>[sec]};const api=run('artist-nmixx.html',root);
api.apply(data.records);api.apply(data.records);
assert.equal(link.textContent,'LILY（朴珍）');assert.equal(other.textContent,'JINI');assert.equal(same.textContent,'LILY（朴珍）');
const dl=el('dl');dl.querySelectorAll=()=>[];
const api2=run('member-nmixx-lily.html',{querySelectorAll:()=>[],querySelector:()=>dl});
api2.apply(data.records);assert.equal(dl.children[0].textContent,'官方中文名');assert.ok(dl.children[1].textContent.includes('朴珍'));
console.log('Passed: sourced names, group link identity, deduplication and member field rendering.');
