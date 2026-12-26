const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]??'.';let n=0;
for(const file of fs.readdirSync(path.join(root,'artists')).filter(x=>/^member-.*\.html$/.test(x))){
 const html=fs.readFileSync(path.join(root,'artists',file),'utf8'),m=html.match(/data-catalog="([^"]+)"/);
 if(!m||!fs.existsSync(path.join(root,'releases',m[1]+'.json')))continue;
 assert.match(html,/<script[^>]+src="[^"]*artist-releases\.js(?:\?[^"]*)?"[^>]*>/,file+' missing release loader');
 assert.match(html,/<script[^>]+src="[^"]*release-types\.js(?:\?[^"]*)?"[^>]*>/,file+' missing release type registry');n++;
}
assert.ok(n>=314);console.log(n+' existing member catalog pages have type registry and release loader');
