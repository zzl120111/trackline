'use strict';
(()=>{
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
const graph=window.TracklinePreferenceGraph??{people:{},parents:{}};
const people=graph.people??{},parents=graph.parents??{};
let looked=null;
function aliasIndex(){
 if(looked)return looked;
 const next=new Map();
 for(const [id,p] of Object.entries(people))for(const alias of [id,p.name,...(p.aliases??[])]){const n=norm(alias);if(!n)continue;if(!next.has(n))next.set(n,new Set());next.get(n).add(id)}
 return looked=next;
}
const resolve=x=>{const k=norm(x);if(people[k])return k;if(!k)return null;const v=aliasIndex().get(k);return v?.size===1?[...v][0]:null};
const KEY='seoul-tracks.preferences.v1';
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')??{}}catch{return{}}}
function explicit(p,id){const name=resolve(id)??norm(id);for(const f of ['neutral','hide','follow'])if((p[f]??[]).some(v=>(resolve(v)??norm(v))===name))return f;return null}
function effective(p,raw){
 const id=resolve(raw)??norm(raw),own=explicit(p,id);if(own)return {kind:own,source:id,explicit:true};
 const seen=new Set([id]);let layer=[id];
 while(layer.length){const next=[...new Set(layer.flatMap(n=>parents[n]??[]))].filter(n=>!seen.has(n));for(const n of next)seen.add(n);if(!next.length)break;
  const states=next.map(n=>({kind:explicit(p,n),source:n})).filter(x=>x.kind==='hide'||x.kind==='follow');if(states.length){const s=states.find(x=>x.kind==='hide')??states[0];return{...s,explicit:false}}layer=next;}
 return {kind:'neutral',source:null,explicit:false}
}
// One immutable preference snapshot for large views; no storage mutations or global cache.
function prepare(p){
 const own=new Map(),memo=new Map();
 for(const f of ['neutral','hide','follow'])for(const v of (Array.isArray(p[f])?p[f]:[])){const n=resolve(v)??norm(v);if(!own.has(n))own.set(n,f)}
 const explicit=id=>own.get(resolve(id)??norm(id))??null;
 const effective=raw=>{
  const id=resolve(raw)??norm(raw);if(memo.has(id))return memo.get(id);
  const ownKind=own.get(id);let result=ownKind?{kind:ownKind,source:id,explicit:true}:null;
  const seen=new Set([id]);let layer=[id];
  while(!result&&layer.length){const next=[...new Set(layer.flatMap(n=>parents[n]??[]))].filter(n=>!seen.has(n));for(const n of next)seen.add(n);if(!next.length)break;
   const states=next.map(n=>({kind:own.get(n),source:n})).filter(x=>x.kind==='hide'||x.kind==='follow');if(states.length){const s=states.find(x=>x.kind==='hide')??states[0];result={...s,explicit:false};break}layer=next;}
  result??={kind:'neutral',source:null,explicit:false};memo.set(id,result);return result;
 };
 return {explicit,effective};
}
function set(p,raw,kind){const id=resolve(raw)??norm(raw);if(!id||!['follow','hide','neutral','inherit'].includes(kind))return p;for(const f of ['follow','hide','neutral'])p[f]=(Array.isArray(p[f])?p[f]:[]).filter(v=>(resolve(v)??norm(v))!==id);if(kind!=='inherit')p[kind].push(id);return p}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p));return true}catch{return false}}
function label(raw){const id=resolve(raw)??raw;return people[id]?.name??raw}
window.TracklinePreferences={resolve,effective,explicit,prepare,set,save,read,label,people,parents};
})();
