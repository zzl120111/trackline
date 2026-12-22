const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const JS=fs.readFileSync(__dirname+'/../metadata.js','utf8');
const context={window:{},document:{querySelector:()=>null},location:{pathname:'/trackline/artists/member-x.html'}};
vm.runInNewContext(JS,context);
const s=context.window.TracklineMemberIntro.summarize;
test('summary uses only documented personal fields, respects historical affiliation and missing fields',()=>{
 const result=s('LILY',[{key:'团体',text:'NMIXX'},{key:'国籍 / 地区',text:'韩国、澳大利亚'},{key:'生日',text:'2002-10-17'},{key:'团内定位',text:'主唱、舞蹈'},{key:'所属状态',text:'出道成员'}]).map(r=>r.text).join('');
 assert.match(result,/NMIXX/);assert.match(result,/韩国、澳大利亚/);assert.match(result,/2002-10-17/);assert.match(result,/出道成员/);assert.match(result,/主唱、舞蹈/);
 const hist=s('A',[{key:'历史团籍',text:'历史团体A'},{key:'生日',text:'待核'},{key:'团内定位',text:'未公开'},{key:'团籍状态',text:'前成员'}]).map(r=>r.text).join('');
 assert.match(hist,/前成员/);assert.doesNotMatch(hist,/出生于|定位|现任/);
});
