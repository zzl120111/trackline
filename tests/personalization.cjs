'use strict';const assert=require('node:assert/strict'),{normalize,svg,cssCursor,labels}=require('../personalization.js');
assert.deepEqual(normalize(null),{desktop:'native',mobile:'native',motion:true,trail:false,blur:false});
assert.deepEqual(normalize({desktop:'hidden',mobile:'hidden',motion:false,trail:false,blur:false}),{desktop:'hidden',mobile:'native',motion:false,trail:false,blur:false});
assert.deepEqual(normalize({desktop:'orbit',mobile:'tree'}),{desktop:'orbit',mobile:'tree',motion:true,trail:false,blur:false});
assert.deepEqual(normalize({desktop:'constructor',mobile:'other'}),normalize(null));
for(const k of ['tree','disc','star','heart','orbit']){assert(svg(k).includes('viewBox="0 0 32 32"'));assert(cssCursor(k).endsWith('16 16'));assert(labels[k]);}
assert.deepEqual(normalize({desktop:'orbit',trail:true,blur:true}),{desktop:'orbit',mobile:'native',motion:true,trail:true,blur:true});
console.log('PASS default / desktop hide / mobile / 3D orbit / sanitization');
