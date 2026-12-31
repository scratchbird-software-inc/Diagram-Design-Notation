import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {listRecords}=await load('model');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const example=readFileSync('website/examples/basics/151-flow-metrics.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('flow.metrics@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'flow'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const item=(t,x)=>`    element "${t}" as object\n        with\n            metadata\n                x_flow\n${x}`;
const view=(options,...items)=>`version sbnd_v1.00\n\nview "flow" as "flow.metrics@1"\n    with\n        id "flow"\n${options}${items.join('')}`;
const OPTIONS='        projection\n            options\n                cutoff "2026-03-31"\n';
const dates=(a,s,f)=>[a&&`                    arrived "${a}"\n`,s&&`                    started "${s}"\n`,f&&`                    finished "${f}"\n`].filter(Boolean).join('');

test('the example verifies with no diagnostic at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows the figures worked out from its dates',async()=>{
 const all=(await scene(example)).upsert,t=all.flatMap(texts);
 for(const s of ['WIP','2','Throughput','5','items in 29 days','Average cycle time','5.8','Oldest age','21','Cutoff 2026-03-31'])assert.ok(t.includes(s),s);
 assert.ok(t.some(s=>s.startsWith('days: Rewrite the help')),'the oldest item is named under its age');
});
test('a view with no cutoff is an error',async()=>{
 const report=await verify(view('',item('A',dates('2026-03-01','2026-03-02'))));
 assert.equal(report.outcome,'invalid');assert.ok(codes(report).includes('SBN-FLOW-CUTOFF'));
});
test('while drafting, a missing cutoff is a warning, so an empty view can be edited',async()=>{
 const report=await verify(view('',item('A',dates('2026-03-01','2026-03-02'))),'semantic');
 assert.equal(report.outcome,'valid');assert.deepEqual(report.diagnostics.filter(d=>d.code==='SBN-FLOW-CUTOFF').map(d=>d.severity),['warning']);
});
test('a date that is not a real day, and a cutoff that is not, are errors',async()=>{
 assert.ok(codes(await verify(view(OPTIONS,item('A',dates('2026-02-30'))))).includes('SBN-FLOW-DATES'));
 assert.ok(codes(await verify(view(OPTIONS.replace('2026-03-31','soon'),item('A',dates('2026-03-01'))))).includes('SBN-FLOW-DATES'));
});
test('a finish with no start, and a finish before the start, are errors; the start is not guessed',async()=>{
 const none=await verify(view(OPTIONS,item('A',dates('2026-03-01',undefined,'2026-03-05'))));
 assert.equal(none.outcome,'invalid');assert.deepEqual(codes(none),['SBN-FLOW-DATES']);
 assert.deepEqual(codes(await verify(view(OPTIONS,item('A',dates(undefined,'2026-03-05','2026-03-04'))))),['SBN-FLOW-DATES']);
});
test('two finish dates are an error: reopened items are not supported',async()=>{
 const text=view(OPTIONS,item('A',dates(undefined,'2026-03-01')+'                    finished\n                        item "2026-03-05"\n                        item "2026-03-09"\n'));
 const report=await verify(text);
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-FLOW-DATES']);
});
test('a date after the cutoff is a warning; the item is ignored and not drawn',async()=>{
 const text=view(OPTIONS,item('Past',dates('2026-03-01','2026-03-02','2026-03-05')),item('Future',dates(undefined,'2026-04-02')));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-FLOW-AFTERCUTOFF']);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('Past'));assert.ok(!t.includes('Future'));
});
test('the average is rounded half up, to one decimal',async()=>{
 // Two items with cycle times 5 and 6 give 5.5; three with 5, 5 and 6 give 5.3 (16 / 3 = 5.33).
 const two=view(OPTIONS,item('A',dates(undefined,'2026-03-01','2026-03-06')),item('B',dates(undefined,'2026-03-01','2026-03-07')));
 assert.ok((await scene(two)).upsert.flatMap(texts).includes('5.5'));
 const three=view(OPTIONS,item('A',dates(undefined,'2026-03-01','2026-03-06')),item('B',dates(undefined,'2026-03-01','2026-03-06')),item('C',dates(undefined,'2026-03-01','2026-03-07')));
 assert.ok((await scene(three)).upsert.flatMap(texts).includes('5.3'));
});
test('the same day is 0 days and a day count does not move with the time zone',async()=>{
 const t=(await scene(view(OPTIONS,item('A',dates(undefined,'2026-03-29','2026-03-29'))))).upsert.flatMap(texts);
 assert.ok(t.includes('0.0'));
 // Across the clock change of 2026-03-29 in Europe and 2026-03-08 in North America: still whole days.
 const across=(await scene(view(OPTIONS,item('A',dates(undefined,'2026-03-07','2026-03-09'))))).upsert.flatMap(texts);
 assert.ok(across.includes('2.0'));
});
