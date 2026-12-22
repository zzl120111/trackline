'use strict';
(()=>{if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;const prefix='https://zzl120111.github.io/trackline/';
 navigator.serviceWorker.register(prefix+'cover-cache-sw.js?v=20261223-cover1',{scope:prefix}).then(reg=>{reg.active?.postMessage({type:'purge-cover-cache'});document.addEventListener('error',e=>{const a=e.target;if(a?.classList?.contains('release-cover-art'))reg.active?.postMessage({type:'bad-cover',url:a.currentSrc||a.src})},true)}).catch(()=>{});
})();
