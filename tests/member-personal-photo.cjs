'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict'),{test}=require('node:test');
const data=JSON.parse(fs.readFileSync('metadata-data.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const photo=data.artists['artist-ive'].photo,src=fs.readFileSync('metadata.js','utf8');
test('member page never displays group context or explicitly non-personal photo, group gallery unchanged',()=>{
 let out='';
 const ctx=vm.createContext({URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/trackline/artists/member-fixture.html'},window:{},document:{querySelector:()=>({querySelector:()=>({insertAdjacentHTML:(_,html)=>out=html}),querySelectorAll:()=>[]})}});
 const make=(name,extra)=>({...photo,localPath:'assets/artist-photos/member-fixture-'+name+'.jpg',localSha256:'test-'+name,qualityExcluded:false,identityExcluded:false,nonOriginalDerivative:false,clarityReview:undefined,alt:'单人肖像',...extra});
 ctx.window.TracklineMetaData={artists:{'member-fixture':{photo:make('group',{fullGroupPortrait:true}),photos:[make('group2',{contextOnly:true}),make('group3',{sharedGroupPhoto:true}),make('group4',{personalPortrait:false}),make('group5',{alt:'团体合照'}),make('low',{personalPortrait:true,qualityExcluded:true}),make('unknown',{personalPortrait:undefined}),make('solo',{personalPortrait:true}),make('personal-event',{personalPortrait:true,personalContext:true,strictHd:false})],groupContextPhotos:[make('archived',{})]}}};
 vm.runInContext(src,ctx);
 a.match(out,/member-fixture-solo.jpg/);a.match(out,/member-fixture-personal-event.jpg/);a.match(out,/本人为主要拍摄对象的现场照片/);for(const k of ['group.jpg','group2.jpg','group3.jpg','group4.jpg','group5.jpg','archived.jpg','low.jpg','unknown.jpg'])a.doesNotMatch(out,new RegExp(k.replace('.','\\.')));
});
test('existing member personal gallery has no explicit group-context flags',()=>{
 for(const [id,r] of Object.entries(data.artists))if(id.startsWith('member-')){
  for(const p of [r.photo,...(r.photos??[])])if(p){a.notEqual(p.contextOnly,true,id);a.notEqual(p.sharedGroupPhoto,true,id);a.notEqual(p.fullGroupPortrait,true,id);a.notEqual(p.personalPortrait,false,id);a.doesNotMatch(String(p.alt??''),/非个人肖像|团体合照|成员合照|多人合照/,id)}
 }
});
