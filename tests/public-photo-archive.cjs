const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),a=require('node:assert/strict'),{test}=require('node:test');
const {apply,plan}=require('../scripts/prepare-public-photo-archive.cjs');
test('only explicitly hidden photos are omitted from copied Pages public output, active/shared/reference files preserved',()=>{
 const dir=fs.mkdtempSync(p.join(os.tmpdir(),'trackline-archive-test-')),root=p.join(dir,'public'),img=p.join(root,'assets','artist-photos');
 fs.mkdirSync(img,{recursive:true});for(const n of ['old','shared','active','linked','unknown','identity'])fs.writeFileSync(p.join(img,n+'.jpg'),n);
 const ar=n=>'assets/artist-photos/'+n+'.jpg';const md={artists:{'artist-test':{photos:[{localPath:ar('old'),qualityExcluded:true},{localPath:ar('shared'),qualityExcluded:true},{localPath:ar('linked'),qualityExcluded:true},{localPath:ar('identity'),identityExcluded:true}]},'member-test':{photos:[{localPath:ar('shared'),personalPortrait:true},{localPath:ar('active'),personalPortrait:true},{localPath:ar('unknown')}]}}};
 fs.writeFileSync(p.join(root,'metadata-data.js'),'window.TracklineMetaData='+JSON.stringify(md)+';');
 fs.writeFileSync(p.join(root,'index.html'),'<img src="'+ar('linked')+'">');
 const before=fs.readFileSync(p.join(root,'metadata-data.js'),'utf8');const res=apply(root);
 a.deepEqual(res.entries.map(x=>x.path),[ar('identity'),ar('old')]);a.equal(fs.readFileSync(p.join(root,'metadata-data.js'),'utf8'),before);
 for(const n of ['shared','active','linked','unknown'])a.ok(fs.existsSync(p.join(img,n+'.jpg')));
 a.throws(()=>plan(dir));fs.rmSync(dir,{recursive:true,force:true});
});
