const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const items=new Map,callbacks=new Map,timers=new Map;let seq=0;
const node=id=>{if(!items.has(id))items.set(id,{value:'',options:[{value:''},{value:'四代'}],addEventListener:(ev,cb)=>callbacks.set(id+':'+ev,cb)});return items.get(id);};
const fire=(id,ev,x={})=>callbacks.get(id+':'+ev)?.(x);
const flush=()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn();}};
const ctx=vm.createContext({window:{},document:{querySelector:node},history:{replaceState(){}},location:{search:'?page=2'},URLSearchParams,setTimeout:cb=>{const id=++seq;timers.set(id,cb);return id;},clearTimeout:id=>timers.delete(id)});
for(const f of ['artists/catalog.js','artists/member-search.js','metadata-data.js','artists/search-pinyin.js','artists/search.js','artists/directory-sort.js','artists/index.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const box=node('#term'),cards=node('#cards');const before=cards.innerHTML;assert.match(node('#page').textContent,/^2 \/ /);
box.value='爻妹';fire('#term','input');flush();assert.ok(cards.innerHTML.includes('关联字/词：爻'));assert.equal(node('#page').textContent,'1 / 1');
fire('#term','compositionstart');box.value='n';fire('#term','input',{isComposing:true});flush();assert.ok(cards.innerHTML.includes('关联字/词：爻'));
box.value='爱芙';fire('#term','compositionend');flush();assert.ok(cards.innerHTML.includes('关联字/词：爱芙'));
box.value='';fire('#term','input');flush();assert.notEqual(cards.innerHTML,before);assert.match(node('#page').textContent,/^1 \/ /);assert.ok(!cards.innerHTML.includes('关联字/词：'));
box.value='BLINK';fire('#term','input');let stopped=false;fire('#directory-search','submit',{preventDefault(){stopped=true;}});assert.ok(stopped);assert.ok(cards.innerHTML.includes('关联字/词：BLINK'));assert.equal(timers.size,0);
console.log('Passed: live typing, clear, pagination, IME composition and manual submit.');

box.value='防弹妹';fire('#term','input');flush();assert.ok(cards.innerHTML.includes('关联字/词：防弹'));assert.ok(cards.innerHTML.includes('BTS'));
box.value='智';fire('#term','input');flush();assert.ok(cards.innerHTML.includes('关联字/词：智'));assert.ok(cards.innerHTML.includes('JIWOO'));
box.value='shaonvshidai';fire('#term','input');flush();assert.ok(cards.innerHTML.includes('Girls’ Generation'));assert.ok(cards.innerHTML.includes('名称拼音'));
console.log('Passed: live fragment and pinyin browser DOM events.');
