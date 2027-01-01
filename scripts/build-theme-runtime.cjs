'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex').slice(0,16);
function build(root){
 const read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const scripts=['personalization.js','holiday-mark.js','holiday-effects.js'],styles=['personalization.css','holiday-theme.css','seasonal-theme.css','theme-depth.css'];
 const js="'use strict';\nif(typeof window!=='undefined')window.TracklineThemeBundled=true;\n"+scripts.map(read).join('\n;\n');
 const css=styles.map(read).join('\n');
 if(/\bcurrentScript\b|document\.write\(/.test(js)||/@import\b/.test(css))throw Error('Unbundlable theme source');
 new vm.Script(js);const jsHash=sha(js),cssHash=sha(css);
 fs.writeFileSync(path.join(root,'theme-runtime.js'),js);
 fs.writeFileSync(path.join(root,'theme-runtime.css'),css);
 const guard=read('route-guard.js');
 const out=guard.replace(/theme-runtime\.js\?v=(?:TL_THEME_JS_HASH|[a-f\d]{16})/,'theme-runtime.js?v='+jsHash).replace(/theme-runtime\.css\?v=(?:TL_THEME_CSS_HASH|[a-f\d]{16})/,'theme-runtime.css?v='+cssHash);
 if(!out.includes('theme-runtime.js?v='+jsHash)||!out.includes('theme-runtime.css?v='+cssHash))throw Error('Theme runtime token missing');
 fs.writeFileSync(path.join(root,'route-guard.js'),out);
 return {jsHash,cssHash,bytes:[Buffer.byteLength(js),Buffer.byteLength(css)],requests:2};
}
if(require.main===module)console.log('Theme runtime:',build(process.argv[2]??process.cwd()));
module.exports={build};
