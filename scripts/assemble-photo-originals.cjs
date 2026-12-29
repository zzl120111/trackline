'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hex=/^[a-f0-9]{64}$/, targetRe=/^assets\/artist-photos\/[A-Za-z0-9_.+-]+\.(?:jpg|jpeg|png|webp)$/i, partRe=/^[a-f0-9]{64}\.\d{3}\.bin$/;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function assemble(root,mode='local'){
 const r=fs.realpathSync(root),dir=path.join(r,'assets','artist-photo-source-parts'),manifest=path.join(dir,'manifest.json');
 if(!fs.existsSync(manifest))return {originals:0,bytes:0};
 if(fs.realpathSync(dir)!==dir||fs.lstatSync(manifest).isSymbolicLink())throw Error('Unsafe source parts');
 if(mode==='publish'&&path.basename(r)!=='public')throw Error('Publish cleanup requires isolated public copy');
 const m=JSON.parse(fs.readFileSync(manifest,'utf8'));
 if(m.schema!=='trackline-original-photo-parts.v1'||!Array.isArray(m.originals))throw Error('Invalid source parts manifest');
 const seen=new Set(),used=new Set(['manifest.json']);let total=0;
 for(const item of m.originals){
  if(!targetRe.test(item.path)||seen.has(item.path)||!hex.test(item.sha256)||!Array.isArray(item.parts)||item.parts.length<2)throw Error('Invalid original');
  seen.add(item.path);
  const b=Buffer.concat(item.parts.map(p=>{
   if(!partRe.test(p.name)||used.has(p.name)||!hex.test(p.sha256))throw Error('Invalid part');
   used.add(p.name);const f=path.join(dir,p.name);if(fs.realpathSync(f)!==f||fs.lstatSync(f).isSymbolicLink())throw Error('Unsafe part path');
   const x=fs.readFileSync(f);if(x.length!==p.bytes||hash(x)!==p.sha256)throw Error('Part bytes mismatch');return x;
  }));
  if(b.length!==item.bytes||hash(b)!==item.sha256)throw Error('Original bytes mismatch');
  const target=path.join(r,item.path),parent=path.dirname(target);
  if(fs.realpathSync(parent)!==parent)throw Error('Unsafe gallery directory');
  if(fs.existsSync(target)){if(fs.lstatSync(target).isSymbolicLink()||hash(fs.readFileSync(target))!==item.sha256)throw Error('Existing original differs; preserve it');}
  else fs.writeFileSync(target,b,{flag:'wx'});
  total+=b.length;
 }
 if(mode==='publish'){
  for(const f of used)fs.unlinkSync(path.join(dir,f));
  fs.rmdirSync(dir); // no unrelated source file can be deleted
 }
 return {originals:seen.size,bytes:total};
}
if(require.main===module)console.log('Exact original reconstruction:',assemble(process.argv[2],process.argv[3]||'local'));
module.exports={assemble};
