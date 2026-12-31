const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),test=require('node:test');
const root=path.resolve(__dirname,'..');
test('Official group logos have their own archive section, independent of lightsticks and portraits',()=>{
 const code=fs.readFileSync(path.join(root,'metadata.js'),'utf8');
 assert.match(code,/group-logo-section/);assert.match(code,/团徽与团标/);assert.match(code,/card\.append\(area\)/);assert.match(code,/lightstick-section/);assert.match(code,/profile-image-section/);
 const data=JSON.parse(fs.readFileSync(path.join(root,'metadata-data.js'),'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
 let versions=0,local=0;
 for(const [id,p] of Object.entries(data.artists))for(const mark of p.logos??[]){
  versions++;assert.match(id,/^artist-/);assert.equal(mark.verified,true);assert.match(mark.source,/^https:\/\//);assert.ok(mark.name);assert.ok(mark.period||mark.description);
  if(!mark.images?.length)assert.ok(mark.imageStatus);
  for(const image of mark.images??[]){
   local++;assert.match(image.localPath,/^assets\/(?:artist|group)-logos\/[a-z0-9-]+\.(?:svg|png|jpg|jpeg|webp)$/);assert.match(image.licenseUrl,/^https:\/\//);assert.ok(image.credit&&image.w>0&&image.h>0);
   const bytes=fs.readFileSync(path.join(root,image.localPath));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),image.sha256);
   if(image.localPath.endsWith('.svg'))assert.doesNotMatch(bytes.toString(),/<!DOCTYPE|<!ENTITY|<script|<foreignObject/i);
  }
 }
 assert.ok(versions>0);assert.ok(local>0);
});
test('Unconfirmed artist identity retains original stable release route with explicit warning',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(root,'releases/secret.json'),'utf8')).releases.find(x=>x.routeId==='e6baffb027c2b80501985');
 assert.ok(r);assert.equal(r.identityPending,true);assert.equal(r.full,false);assert.equal(r.identityStatus,'unconfirmed');assert.match(r.identityNote,/归属待核/);assert.match(r.identitySource,/music\.apple\.com/);
 assert.match(fs.readFileSync(path.join(root,'release.js'),'utf8'),/if\(x\.identityPending\)/);
 const search=JSON.parse(fs.readFileSync(path.join(root,'artists/work-index.json'),'utf8'));
 assert.ok(!search.some(r=>r[3]?.includes('artist=secret&id=e6baffb027c2b80501985')));
});

test('fractional SVG viewBoxes render with integer HTML dimensions, preserving raster and source checks',()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync(path.join(root,'metadata.js'),'utf8');
 const make=tag=>({
  tagName:tag.toUpperCase(),children:[],style:{},dataset:{},listeners:{},addEventListener(k,f){this.listeners[k]=f},classList:{add(){}},append(...nodes){this.children.push(...nodes)},
  querySelector(){return null},querySelectorAll(){return []},setAttribute(){},remove(){},after(){}
 });
 const main=make('main'),card=make('section');
 main.append(card);main.querySelector=()=>card;
 card.querySelector=q=>q==='h2'?{textContent:'档案'}:null;
 const src='https://example.org/mark',original={localPath:'assets/group-logos/test.svg',w:438.1,h:286.11,source:src,credit:'Studio',license:'Test',licenseUrl:src};
 const images=[original,{...original,w:0.2,h:23.9},{...original,localPath:'assets/group-logos/test.png'},
  {...original,w:NaN},{...original,h:Infinity},{...original,w:-0.1},{...original,h:'42'},
  {...original,w:0},{...original,license:''},{...original,qualityExcluded:true}];
 const mark={name:'Mark',verified:true,source:src,images};
 const data={artists:{'artist-example':{logos:[mark]}}};
 const doc={querySelector:()=>main,createElement:make,createTextNode:text=>({textContent:text})};
 vm.runInNewContext(source,{URL,fetch:()=>Promise.resolve({ok:false}),location:{pathname:'/artists/artist-example.html'},document:doc,window:{TracklineMetaData:data}});
 const find=node=>[node,...(node.children||[]).flatMap(find)];
 const panel=find(main).find(x=>x.tagName==='DETAILS');
 assert.ok(panel&&!panel.open);
 const marks=find(panel).filter(x=>x.tagName==='IMG');
 assert.ok(marks.length&&marks.every(im=>!im.src&&im.dataset.markOriginal));
 panel.querySelectorAll=()=>marks.filter(im=>im.dataset.markOriginal);
 panel.open=true;panel.listeners.toggle();
 const rendered=[];
 const collect=node=>{if(node.tagName==='IMG')rendered.push([node.src,node.width,node.height]);for(const child of node.children??[])collect(child)};
 collect(main);
 assert.deepEqual(rendered,[['../'+original.localPath,438,286],['../'+original.localPath,1,24]]);
 assert.deepEqual([original.w,original.h],[438.1,286.11]);
});
