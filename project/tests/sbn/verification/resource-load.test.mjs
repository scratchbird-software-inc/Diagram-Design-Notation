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
const example=readFileSync('website/examples/basics/152-resource-load.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('resource.load@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'load'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const assignment=(t,from,to,amount)=>`        element "${t}"\n            with\n                metadata\n                    x_load\n${from?`                        from "${from}"\n`:''}${to?`                        to "${to}"\n`:''}${amount===undefined?'':`                        amount ${amount}\n`}`;
const resource=(t,capacity,...assignments)=>`    element "${t}" as container\n        with\n            metadata\n                x_load\n${capacity===undefined?'                    unit "hours"\n':`                    capacity ${capacity}\n`}${assignments.join('')}`;
const view=(options,...resources)=>`version sbnd_v1.00\n\nview "load" as "resource.load@1"\n    with\n        id "load"\n${options}${resources.join('')}`;
const OPTIONS=(bucket='week',extra='')=>`        projection\n            options\n                bucket "${bucket}"\n${extra}`;
const WEEKS=[assignment('A','2026-03-02','2026-03-13',25),assignment('B','2026-03-09','2026-03-13',20)];

test('the example verifies, with a warning for each week that is over capacity',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),['SBN-LOAD-OVER','SBN-LOAD-OVER','SBN-LOAD-OVER']);
 assert.ok(diagnostics(report).every(d=>d.severity==='warning'));
 const message=diagnostics(report)[0].message;
 assert.match(message,/Priya Shah/);assert.match(message,/2026-03-09/);assert.match(message,/44/);assert.match(message,/40 hours/);
});
test('the example shows the loads worked out from its dates',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Priya Shah','capacity 40 hours','Aisha Khan','capacity 20 hours','44','30','03-02','03-30'])assert.ok(t.includes(s),s);
});
test('a load exactly at capacity is not a warning',async()=>{
 const report=await verify(view(OPTIONS(),resource('Dana',45,...WEEKS)));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),[]);
});
test('a load over capacity is a warning that names the resource and the week',async()=>{
 const report=await verify(view(OPTIONS(),resource('Dana',40,...WEEKS)));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-LOAD-OVER']);
 assert.match(diagnostics(report)[0].message,/Dana is booked 45 against a capacity of 40 in the week bucket starting 2026-03-09/);
});
test('a to before the from, a date that is not real and a missing date are errors',async()=>{
 for(const [from,to] of [['2026-03-10','2026-03-02'],['2026-02-30','2026-03-02'],['2026-03-02',undefined],[undefined,'2026-03-02']]){
  const report=await verify(view(OPTIONS(),resource('Dana',40,assignment('A',from,to,10))));
  assert.equal(report.outcome,'invalid',`${from} ${to}`);assert.ok(codes(report).includes('SBN-LOAD-DATES'),`${from} ${to}`);
 }
});
test('a missing capacity, a missing amount and an unknown bucket are errors',async()=>{
 const noCapacity=await verify(view(OPTIONS(),resource('Dana',undefined,assignment('A','2026-03-02','2026-03-06',10))));
 assert.equal(noCapacity.outcome,'invalid');assert.ok(codes(noCapacity).includes('SBN-LOAD-DATES'));
 const noAmount=await verify(view(OPTIONS(),resource('Dana',40,assignment('A','2026-03-02','2026-03-06'))));
 assert.equal(noAmount.outcome,'invalid');assert.deepEqual(codes(noAmount),['SBN-LOAD-DATES']);
 const bucket=await verify(view(OPTIONS('fortnight'),resource('Dana',40,...WEEKS)));
 assert.equal(bucket.outcome,'invalid');assert.ok(codes(bucket).includes('SBN-LOAD-DATES'));
});
test('an assignment under no resource is an error',async()=>{
 const loose=`    element "Loose" as object\n        with\n            metadata\n                x_load\n                    from "2026-03-02"\n                    to "2026-03-06"\n                    amount 5\n`;
 const text=view(OPTIONS(),resource('Dana',40,assignment('A','2026-03-02','2026-03-06',10)))+loose;
 const report=await verify(text);
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-LOAD-DATES']);
});
test('a range clips an assignment and that is a warning; one wholly outside is not drawn',async()=>{
 const text=view(OPTIONS('week','                range_start "2026-03-09"\n                range_end "2026-03-13"\n'),resource('Dana',40,assignment('Long','2026-03-02','2026-03-27',10),assignment('Early','2026-03-02','2026-03-06',10)));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-LOAD-RANGE','SBN-LOAD-RANGE']);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('Long'));assert.ok(t.includes('Early (outside the range)'));
});
test('a range that ends before it starts, and more than sixty buckets, are errors',async()=>{
 const backwards=await verify(view(OPTIONS('week','                range_start "2026-03-09"\n                range_end "2026-03-02"\n'),resource('Dana',40,...WEEKS)));
 assert.equal(backwards.outcome,'invalid');assert.ok(codes(backwards).includes('SBN-LOAD-DATES'));
 const long=await verify(view(OPTIONS('day'),resource('Dana',40,assignment('A','2026-01-01','2026-06-30',1))));
 assert.equal(long.outcome,'invalid');assert.ok(codes(long).includes('SBN-LOAD-DATES'));
});
test('the load is by whole buckets: a one-day assignment uses its whole amount in its week',async()=>{
 const t=(await scene(view(OPTIONS(),resource('Dana',40,assignment('Friday','2026-03-06','2026-03-06',30))))).upsert.flatMap(texts);
 assert.ok(t.includes('30'));
});
test('amounts are exact to the hundredth, so 0.1 and 0.2 make 0.3',async()=>{
 const t=(await scene(view(OPTIONS(),resource('Dana',1,assignment('A','2026-03-02','2026-03-06',0.1),assignment('B','2026-03-02','2026-03-06',0.2))))).upsert.flatMap(texts);
 assert.ok(t.includes('0.3'));
});
test('while drafting, what is only missing is a warning, so a new resource or assignment can be edited',async()=>{
 const loose=`    element "Loose" as object\n`;
 const text=view(OPTIONS(),resource('Dana',undefined,assignment('A','2026-03-02',undefined,undefined)))+loose;
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'valid');
 assert.ok(codes(report).every(c=>c==='SBN-LOAD-DATES'));assert.ok(diagnostics(report).every(d=>d.severity==='warning'));
 assert.equal((await verify(text)).outcome,'invalid');
 // A date that is not real is an error even while drafting.
 assert.equal((await verify(view(OPTIONS(),resource('Dana',40,assignment('A','2026-02-30','2026-03-02',1))),'semantic')).outcome,'invalid');
});
