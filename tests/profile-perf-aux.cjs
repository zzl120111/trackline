'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const {readMeta,readAux,profileProjection}=require('../scripts/build-profile-meta-shards.cjs');
const ROOT=process.env.PROFILE_PERF_ROOT??path.resolve(__dirname,'..');
const dir=path.join(ROOT,'artists'),db=readMeta(ROOT),aux=readAux(ROOT),all=fs.readdirSync(dir).filter(x=>/^(artist|member)-[a-z0-9-]+\.html$/.test(x));
const load=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
const ages=load('ages.json'),members=load('member-catalogs.json').members,style=load('style-index.json');
test('all static profile auxiliary projections keep exact source records; dynamic project keeps full-age fallback',()=>{
 let ctx=0,styles=0,memb=0,aged=0,fallback=0;
 for(const file of all){
  const html=fs.readFileSync(path.join(dir,file),'utf8'),id=file.slice(0,-5),p=profileProjection(db,id,html,aux),pd=p.profileData;
  const expectedContext=load('profile-context-'+([...id].reduce((a,t)=>a+t.charCodeAt(0),0)%16)+'.json')[id]??null;
  assert.deepEqual(pd.context,expectedContext,id);ctx++;
  if(id.startsWith('member-')){assert.equal(pd.memberCatalog,members[id]??null,id);memb++}
  const keys=new Set([id,...Array.from(html.matchAll(/\bdata-catalog\s*=\s*(["'])([a-z0-9-]+)\1/gi),m=>m[2])]);if(members[id])keys.add(members[id]);
  assert.deepEqual(p.releases,db.releases.filter(r=>keys.has(r[0])),id);
  for(const k of keys){
   const f=path.join(ROOT,'releases',k+'.json');if(!fs.existsSync(f)){assert.equal(pd.styles?.[k],undefined);continue}
   const r=JSON.parse(fs.readFileSync(f,'utf8')),wanted={};
   for(const w of r.releases??[])for(const t of w.tracks??[])if(Object.hasOwn(style,t.routeId))wanted[t.routeId]=style[t.routeId];
   assert.deepEqual(pd.styles[k],wanted,id+' '+k);styles++;
  }
  if(/data-project-key|project-units\.js/.test(html)){assert.equal(pd.ages,undefined,id);fallback++;continue}
  const links=[...html.matchAll(/\bhref\s*=\s*["'](?:[^"']*\/)?((?:artist|member)-[a-z0-9-]+)\.html(?:[?#][^"']*)?["']/gi)].map(x=>x[1]);
  const roster=ages.groups[id];assert.deepEqual(pd.ages.groups[id],roster,id);
  for(const key of [id,...links,...(roster?.ids??[])])assert.deepEqual(pd.ages.people[key],ages.people[key],id+' '+key);
  aged++;
 }
 console.log(JSON.stringify({profiles:all.length,ctx,styles,memb,aged,ageFallback:fallback}));
});
