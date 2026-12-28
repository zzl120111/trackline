'use strict';
const fs=require('node:fs'),path=require('node:path');
// Directory projection only contains the fields consumed by search.js and
// directory-sort.js; canonical metadata-data.js and all other fields stay intact.
const relevant=/^(?:历史官方粉丝名|官方粉丝名|粉丝名|粉丝称呼|粉丝名中文释义|中文(?:区)?粉丝(?:名|称呼)|(?:日本|韩国|全球)官方粉丝会|花名|艺人花名|团体花名|中文(?:区)?(?:单字)?花名|别称|官方中文名|中文名|其他写法|艺名|原名|本名|代际|团体代际|艺人类型|档案类型)$/u;
function build(root){
 const src=JSON.parse(fs.readFileSync(path.join(root,'metadata-data.js'),'utf8').replace(/^[^=]*=/,'').trim().replace(/;$/,''));
 const out=Object.fromEntries(Object.entries(src.artists??{}).map(([id,x])=>[id,{fields:(x.fields??[]).filter(([k])=>relevant.test(k))}]));
 const file=path.join(root,'artists','directory-meta.js');fs.writeFileSync(file,'window.TracklineDirectoryMeta='+JSON.stringify(out)+';\n');
 console.log('Directory metadata: '+Object.keys(out).length+' IDs, '+fs.statSync(file).size+' bytes.');
 return out;
}
module.exports={build};
if(require.main===module)build(process.argv[2]??process.cwd());
