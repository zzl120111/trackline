'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),{test}=require('node:test'),{assemble}=require('../scripts/assemble-photo-originals.cjs');
const h=b=>crypto.createHash('sha256').update(b).digest('hex');
test('reconstructs each exact original without changing source bytes; publish only removes split copies',()=>{
 const t=fs.mkdtempSync(path.join(os.tmpdir(),'photo-parts-test-'));try{
  const r=path.join(t,'public'),d=path.join(r,'assets','artist-photo-source-parts');
  fs.mkdirSync(d,{recursive:true});fs.mkdirSync(path.join(r,'assets','artist-photos'));
  const bytes=Buffer.from('legitimate original byte fixture'),digest=h(bytes),pieces=[bytes.subarray(0,8),bytes.subarray(8)];
  const parts=pieces.map((b,i)=>{const name=digest+'.00'+(i+1)+'.bin';fs.writeFileSync(path.join(d,name),b);return{name,bytes:b.length,sha256:h(b)}});
  const out='assets/artist-photos/fixture.jpg';fs.writeFileSync(path.join(d,'manifest.json'),JSON.stringify({schema:'trackline-original-photo-parts.v1',originals:[{path:out,bytes:bytes.length,sha256:digest,parts}]}));
  a.equal(assemble(r).originals,1);a.deepEqual(fs.readFileSync(path.join(r,out)),bytes);a.ok(fs.existsSync(path.join(d,parts[0].name)));
  fs.writeFileSync(path.join(d,parts[0].name),'damaged');a.throws(()=>assemble(r),/Part bytes mismatch/);
  fs.writeFileSync(path.join(d,parts[0].name),pieces[0]);a.equal(assemble(r,'publish').originals,1);a.deepEqual(fs.readFileSync(path.join(r,out)),bytes);a.ok(!fs.existsSync(d));
 }finally{fs.rmSync(t,{recursive:true,force:true})}
});
