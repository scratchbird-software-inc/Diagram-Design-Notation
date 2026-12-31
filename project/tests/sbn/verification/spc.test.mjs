import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const sp=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/spc.js')));
const example=readFileSync('website/examples/basics/183-spc-chart.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='chart'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('spc.chart@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>JSON.stringify(v);
const pt=(id,x={})=>`    element ${id} as object : Reading ${id}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_spc.${k} ${val(v)}\n`).join('')}`:''}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview chart as spc.chart@1\n    with\n        id "chart"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const series=(values,options={})=>view(options,...values.map((v,i)=>pt('P'+(i+1),{label:String(i+1),...(v===undefined?{}:{value:v})})));
const all=async (text,id)=>(await scene(text,id)).upsert.flatMap(texts);

test('the example verifies with no diagnostics at review level and draws the labels, the flags, the bracket and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'shafts');
 for(const s of ['Individuals','Moving range','UCL = 11.2999','X-bar = 10.0667','LCL = 8.8334','MR-bar = 0.4636','baseline (12)','outside','20 points, 12 in the baseline, 2 outside the limits','mm'])assert.ok(t.includes(s),s);
 assert.equal(t.filter(x=>x==='outside').length,2);
 assert.ok(t.includes('14: New cutting tool fitted before this reading'));
});
test('a flagged point is never a diagnostic, and a value equal to a limit is not flagged',async()=>{
 const r=await verify(series([10,11,9,10,12,10,30],{spc_baseline:6}),'review');
 assert.deepEqual(codes(r),[]);assert.ok((await all(series([10,11,9,10,12,10,30],{spc_baseline:6}))).includes('7 points, 6 in the baseline, 1 outside the limits'));
 const f=sp.computeSpc([10,12,10,12].map((v,i)=>({key:'k'+i,title:'t'+i,value:v})),undefined,undefined);
 assert.equal(f.xbar,11);assert.equal(f.mrbar,2);assert.equal(f.ucl,16.32);assert.equal(f.flagged,0);
 assert.equal(sp.computeSpc([...[10,12,10,12],16.32].map((v,i)=>({key:'k'+i,title:'t'+i,value:v})),undefined,4).flagged,0,'exactly UCL is not strictly greater');
});
test('SBN-SPC-VALUE: a value that is not a number is an error, a missing value is a warning; neither is plotted and both are written under the charts',async()=>{
 const bad=view({},pt('A',{label:'a',value:5}),pt('B',{label:'b',value:'abc'}),pt('C',{label:'c',value:7}));
 const r=await verify(bad,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-SPC-VALUE']);assert.equal(severity(r,'SBN-SPC-VALUE'),'error');
 assert.ok((await all(bad)).includes('b: abc'));
 const missing=view({},pt('A',{label:'a',value:5}),pt('B',{label:'b'}),pt('C',{label:'c',value:7}));
 const m=await verify(missing,'review');assert.equal(m.outcome,'valid');assert.deepEqual(codes(m),['SBN-SPC-VALUE']);assert.equal(severity(m,'SBN-SPC-VALUE'),'warning');
 assert.ok((await all(missing)).includes('b: no value'));
});
test('SBN-SPC-BASELINE: a baseline below 2, not whole, or larger than the valid points is an error and computes nothing; fewer than 2 valid points is a warning while drafting and an error in a review',async()=>{
 for(const b of [1,2.5,9]){
  const text=series([10,11,9,10,12,10],{spc_baseline:b});
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',String(b));assert.deepEqual(codes(r),['SBN-SPC-BASELINE'],String(b));assert.equal(severity(r,'SBN-SPC-BASELINE'),'error');
  const t=await all(text);assert.ok(!t.some(x=>x.startsWith('UCL')),'no limits');assert.ok(t.includes('6 points, 0 in the baseline, 0 outside the limits'));assert.ok(t.includes('spc_baseline was not used: '+b));
 }
 const one=series([5]);
 const d=await verify(one,'semantic'),r=await verify(one,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-SPC-BASELINE']);assert.equal(severity(d,'SBN-SPC-BASELINE'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-SPC-BASELINE'),'error');
});
test('SBN-SPC-EMPTY and SBN-SPC-DUPLICATE are warnings',async()=>{
 const e=await verify(view({},'    element N as note : Nothing yet\n'),'semantic');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-SPC-EMPTY']);
 const dup=view({},pt('A',{label:'x',value:1}),pt('B',{label:' X ',value:2}),pt('C',{label:'y',value:3}));
 const r=await verify(dup,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-SPC-DUPLICATE']);assert.equal(severity(r,'SBN-SPC-DUPLICATE'),'warning');
});
test('the element title is the label when no label is written; a numeric label is shown as written',async()=>{
 const text=view({},pt('A',{value:1}),pt('B',{label:2,value:2}));
 const t=await all(text);assert.ok(t.includes('Reading A')&&t.includes('2'));
});
test('the calculation: the moving ranges span a gap, only baseline pairs count in MR-bar, binary noise is rounded away, and no baseline is chosen',()=>{
 const mk=values=>values.map((v,i)=>({key:'k'+i,title:'t'+i,value:v}));
 const g=sp.computeSpc(mk([10,undefined,'abc',13,12]),undefined,undefined);
 assert.deepEqual(g.points.map(p=>p.mr),[undefined,undefined,undefined,3,1]);assert.equal(g.valid,3);assert.equal(g.mrbar,2);
 const b=sp.computeSpc(mk([10,12,10,50]),undefined,3);assert.equal(b.xbar,10.6666666667);
 assert.equal(sp.computeSpc(mk([0.1,0.1,0.1,0.1,0.1,0.1]),undefined,undefined).xbar,0.1);
 assert.equal(sp.computeSpc(mk([1,2,3]),undefined,4).ucl,undefined);assert.equal(sp.computeSpc(mk([1]),undefined,undefined).ucl,undefined);
 assert.equal(sp.spcNumber(10.06666666),'10.0667');assert.equal(sp.spcNumber(3),'3');assert.equal(sp.spcNumber(-0.00001),'0');assert.equal(sp.spcNumber(5.66),'5.66');
 assert.equal(sp.spcCaption(1,0,0),'1 point, 0 in the baseline, 0 outside the limits');
});
