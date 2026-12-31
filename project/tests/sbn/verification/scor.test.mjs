import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/scor.js')));
const example=readFileSync('website/examples/basics/213-scor-map.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_scor.${k} ${val(v)}`).join('\n');
// A category with the objects written inside it: each item is [name, x_scor fields].
const cat=(id,word,items=[],x={},title)=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({...(word===undefined?{}:{category:word}),...x},12)}\n`+items.map(([name,f],k)=>`        element ${id}I${k} as object${name?' : '+name:''}\n            with\n${meta(f,16)||'                metadata.x_scor.note "x"'}\n`).join('');
const proc=(name,owner,link,note)=>[name,{...(owner?{owner}:{}),...(link?{link}:{}),...(note?{note}:{})}];
const meas=(name,value,unit,target)=>[name,{kind:'measure',...(value===undefined?{}:{value}),...(unit?{unit}:{}),...(target===undefined?{}:{target})}];
const obj=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x,12)}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as scor.map@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=cat('C4','source',[proc('Buy stocked items','Purchasing','wiki/source'),meas('Supplier lead time',12,'days',10)]);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked map (the same elements as the conformance case scor-worked and the chapter).
const C=(key,category,members,extra={})=>({key,title:'',category,members,...extra}),O=(key,title,extra={})=>({key,title,members:[],...extra});
function worked(){
 return q.computeScor([C('c2','plan',['p1']),C('c3','order',['p2']),C('c4','source',['p3','p4','m1']),C('c6','fulfill',['m2'])],
  [O('p1','Demand plan',{owner:'Ana Reyes',link:'wiki/plan/demand'}),O('p2','Receive orders'),O('p3','Buy stocked items'),O('p4','Receive goods'),O('m1','Supplier lead time',{kind:'measure',value:12,unit:'days',target:10}),O('m2','Delivered on the promised day',{kind:'measure',value:93.456,unit:'%',target:95})]);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked map: counts, the caption and the numbers as written, nothing compared',()=>{
 const r=worked();
 assert.deepEqual(r.categories.map(c=>[c.label,c.written,c.processes.length,c.measures.length]),[['Orchestrate',false,0,0],['Plan',true,1,0],['Order',true,1,0],['Source',true,2,1],['Transform',false,0,0],['Fulfill',true,0,1],['Return',false,0,0]]);
 assert.equal(q.scorCaption(r.used,r.processes,r.measures),'4 categories used, 4 sub-processes, 2 measures');
 assert.equal(q.scorCounts(2,1),'2 sub-processes, 1 measure'); assert.equal(q.scorCounts(0,1),'0 sub-processes, 1 measure');
 assert.deepEqual(r.categories[3].measures.map(m=>[m.valueText,m.targetText]),[['12 days','10 days']]);assert.deepEqual(r.categories[5].measures.map(m=>[m.valueText,m.targetText]),[['93.46 %','95 %']]);
 assert.deepEqual(r.issues,[]);assert.deepEqual(r.notDrawn,[]);
 assert.equal(q.scorCaption(1,1,1),'1 category used, 1 sub-process, 1 measure');assert.equal(q.scorCaption(0,0,0),'0 categories used, 0 sub-processes, 0 measures');
 assert.deepEqual([98.456,12.5,7.0,0,-4.2,1234567.891,0.005].map(q.scorNumber),['98.46','12.5','7','0','-4.2','1234567.89','0.01']);
});
test('the seven fixed words, in this order, and nothing else is a category',()=>{
 assert.deepEqual([...q.SCOR_CATEGORIES],['orchestrate','plan','order','source','transform','fulfill','return']);
 assert.deepEqual(Object.values(q.SCOR_LABELS),['Orchestrate','Plan','Order','Source','Transform','Fulfill','Return']);
 const r=q.computeScor([C('a','SOURCE',['x']),C('b','Source',['y']),C('c','deliver',['z']),C('d','',['w'])],[O('x','One'),O('y','Two'),O('z','Three'),O('w','Four')]);
 assert.deepEqual(r.categories[3].processes.map(p=>p.name),['One']);assert.equal(r.processes,1);
 assert.deepEqual(r.issues.map(i=>[i.code,i.error===true,i.incomplete===true]),[['SBN-SCOR-CATEGORY',true,false],['SBN-SCOR-CATEGORY',true,false],['SBN-SCOR-CATEGORY',false,true]]);
 assert.equal(r.notDrawn.length,3);
});
test('a title equal to the label is not repeated; notes follow the order of the categories',()=>{
 const r=q.computeScor([C('f','fulfill',['a'],{title:'Outbound',note:'Includes shops'}),C('s','source',['b'],{title:'source'})],[O('a','Deliver',{note:'Own fleet'}),O('b','Buy',{note:'Frameworks'})]);
 assert.deepEqual(r.categories.filter(c=>c.written).map(c=>[c.label,c.title]),[['Source',''],['Fulfill','Outbound']]);
 assert.deepEqual(r.notes,['Source, Buy: Frameworks','Fulfill: Includes shops','Fulfill, Deliver: Own fleet']);
});
test('a field on the wrong kind of element is not drawn in its place and is written',()=>{
 const r=q.computeScor([C('s','source',['a','b'])],[O('a','Buy',{value:5,unit:'days'}),O('b','Lead time',{kind:'measure',value:3,owner:'Purchasing',link:'x'})]);
 assert.deepEqual(r.notDrawn,['Not read on a sub-process, so not drawn: value, unit (Buy in Source)','Not read on a measure, so not drawn: owner, link (Lead time in Source)']);
 assert.deepEqual(r.issues.map(i=>[i.code,i.error===true,i.incomplete===true,i.key]),[['SBN-SCOR-PROCESS',false,false,'a'],['SBN-SCOR-MEASURE',false,false,'b']]);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-SCOR-CATEGORY',cat('C9',undefined,[proc('Lost')])],
  ['SBN-SCOR-PROCESS',ok+cat('C5','plan',[['',{owner:'Someone'}]])],
  ['SBN-SCOR-MEASURE',ok+cat('C5','plan',[['',{kind:'measure',value:3}]])],
  ['SBN-SCOR-MEASURE',ok+cat('C5','plan',[meas('Forecast error',undefined,'%')])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-SCOR-CATEGORY','error',cat('C9','deliver',[proc('Lost')])],
  ['SBN-SCOR-CATEGORY','error',ok+cat('C9','SOURCE',[proc('Second')])],
  ['SBN-SCOR-KIND','error',ok+cat('C9','plan',[proc('Lost')],{kind:'stage'})],
  ['SBN-SCOR-KIND','error',ok+cat('C9','plan',[['Odd',{kind:'cell'}]])],
  ['SBN-SCOR-MEASURE','error',cat('C9','plan',[meas('Lead time','about twelve','days')])],
  ['SBN-SCOR-MEASURE','error',cat('C9','plan',[meas('Lead time',12,'days','ten')])],
  ['SBN-SCOR-OUTSIDE','error',ok+obj('X1','Stray',{owner:'Nobody'})],
  ['SBN-SCOR-OUTSIDE','error',`    element A as container : Outer\n        with\n${meta({category:'plan'},12)}\n        element B as container : Inner\n            with\n${meta({category:'order'},16)}\n`],
  ['SBN-SCOR-PROCESS','warning',cat('C9','source',[['Buy',{owner:'Purchasing',value:5}]])],
  ['SBN-SCOR-MEASURE','warning',cat('C9','source',[['Lead time',{kind:'measure',value:3,owner:'Purchasing'}]])],
  ['SBN-SCOR-DUPLICATE','warning',cat('C9','source',[proc('Receive goods'),proc('receive goods')])],
  ['SBN-SCOR-DUPLICATE','warning',cat('C9','source',[meas('Lead time',1),meas('LEAD TIME',2)])],
  ['SBN-SCOR-EMPTY','warning',ok+cat('C9','plan',[])],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-SCOR-EMPTY'));
});
test('a category in a category and an object in an object are reported in the module too',()=>{
 const r=q.computeScor([C('a','plan',['b','x']),C('b','order',['y'])],[O('x','One'),O('y','Two',{members:['z']}),O('z','Three')]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-SCOR-OUTSIDE').map(i=>[i.key,i.error]),[['b',true],['z',true]]);
 assert.equal(r.processes,1);
});
test('there is no diagnostic about a value, a target, a count or the shape, and nothing is compared or inferred',async()=>{
 const r=await run(cat('C9','plan',[meas('Forecast error',1,'%',100),meas('Open changes',500,undefined,0)]));assert.deepEqual(codes(r),[]);
 const body=q.computeScor.toString().replace(/\/\*[\s\S]*?\*\//g,'');
 assert.ok(!body.match(/benchmark|recommend|better|worse|best|met target|achiev|score|rating|percent/i));
 assert.ok(!/SBN-SCOR-(TARGET|VALUE|RANGE|SIZE)/.test(body));
});
