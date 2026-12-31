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
const example=readFileSync('website/examples/basics/153-dataset-lineage.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('lineage.dataset@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'lineage'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const dataset=(id,title,x)=>`    element ${id} as dataset : ${title}\n${x?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_lineage.${k} ${JSON.stringify(v)}\n`).join('')}`:''}`;
const link=(from,to,x)=>`    connect ${from} to ${to} as derives\n${x?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_lineage.${k} ${JSON.stringify(v)}\n`).join('')}`:''}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview lineage as lineage.dataset@1\n    with\n        id "lineage"\n${parts.join('')}`;
const TWO=[dataset('A','Source table',{kind:'source'}),dataset('B','Derived table')];

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows each dataset, each transform and the key',async()=>{
 const items=(await scene(example)).upsert,t=items.flatMap(texts);
 for(const s of ['Orders export','Web visits','Clean orders','Orders with visits','Remove test orders','Match by session','Sum by month','source','output','Confidence:','observed','declared','inferred','2026-03-01 · Nightly job log','version 2026-03 · owner Sales operations'])assert.ok(t.includes(s),s);
 assert.ok(items.some(i=>texts(i).join(' ').includes('Monthly revenue report')),'a long title may wrap onto two lines');
});
test('the arrow runs from the upstream dataset to the derived one, and each confidence has its own line',async()=>{
 const items=(await scene(example)).upsert;
 const edges=items.filter(i=>i.layer==='relations'),box=name=>items.find(i=>i.layer==='content'&&texts(i).includes(name)).bounds;
 const dash=edge=>edge.primitives.find(p=>p.kind==='path'&&p.paint.fill==='none'&&p.paint['stroke-width']===2.5).paint['stroke-dasharray'];
 const by=Object.fromEntries(edges.map(e=>[texts(e)[0],e]));
 assert.equal(dash(by['Remove test orders']),undefined,'observed is solid');
 assert.equal(dash(by['Join on customer']),'6 4','declared is dashed');
 assert.equal(dash(by['Match by session']),'2 3','inferred is dotted');
 // The first arrow starts at the right of Orders export (the original) and ends at the left of Clean orders (the result).
 const d=by['Remove test orders'].primitives.find(p=>p.kind==='path'&&p.paint.fill==='none'&&p.paint['stroke-width']===2.5).d,numbers=d.match(/-?\d+(\.\d+)?/g).map(Number);
 assert.ok(Math.abs(numbers[0]-(box('Orders export').x+box('Orders export').width))<1.5&&Math.abs(numbers.at(-2)-box('Clean orders').x)<1.5);
});
test('a dataset derived from itself, or through others, is the error SBN-LINEAGE-CYCLE and names the datasets',async()=>{
 const loop=await verify(view(dataset('A','Orders',{}),dataset('B','Invoices',{}),dataset('C','Payments',{}),link('A','B',{confidence:'declared'}),link('B','C',{confidence:'declared'}),link('C','A',{confidence:'declared'})));
 assert.equal(loop.outcome,'invalid');assert.deepEqual(codes(loop),['SBN-LINEAGE-CYCLE']);
 assert.match(diagnostics(loop)[0].message,/"Orders", "Invoices", "Payments"/);
 const self=await verify(view(...TWO,link('A','A',{confidence:'declared'}),link('A','B',{confidence:'declared'})));
 assert.equal(self.outcome,'invalid');assert.deepEqual(codes(self),['SBN-LINEAGE-CYCLE']);assert.match(diagnostics(self)[0].message,/"Source table" is derived from itself/);
 const diamond=await verify(view(dataset('A','One',{}),dataset('B','Two',{}),dataset('C','Three',{}),dataset('D','Four',{}),link('A','B',{confidence:'declared'}),link('A','C',{confidence:'declared'}),link('B','D',{confidence:'declared'}),link('C','D',{confidence:'declared'})));
 assert.equal(diamond.outcome,'valid',JSON.stringify(diamond.diagnostics));assert.deepEqual(codes(diamond),[],'two ways to the same dataset are not a cycle');
});
test('a link with no confidence is a warning while drafting (semantic level) and an error in a review',async()=>{
 const text=view(...TWO,link('A','B',{transform:'Copy'}));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-LINEAGE-CONFIDENCE']);assert.equal(diagnostics(draft)[0].severity,'warning');
 assert.equal(review.outcome,'invalid');assert.deepEqual(codes(review),['SBN-LINEAGE-CONFIDENCE']);assert.equal(diagnostics(review)[0].severity,'error');
});
test('a confidence that is not declared, observed or inferred is an error even while drafting (semantic level)',async()=>{
 const report=await verify(view(...TWO,link('A','B',{confidence:'certain'})),'semantic');
 assert.equal(report.outcome,'invalid');
});
test('an extracted day that is not real is the error SBN-LINEAGE-DATE; a real day is accepted',async()=>{
 for(const extracted of ['2026-02-30','yesterday','2026-3-1']){
  const report=await verify(view(...TWO,link('A','B',{confidence:'observed',extracted})),'semantic');
  assert.equal(report.outcome,'invalid',extracted);assert.ok(codes(report).includes('SBN-LINEAGE-DATE'),extracted);
 }
 const ok=await verify(view(...TWO,link('A','B',{confidence:'observed',extracted:'2028-02-29'})));
 assert.equal(ok.outcome,'valid');assert.deepEqual(codes(ok),[]);
});
test('a dataset with no links is a warning that names it; the view stays valid',async()=>{
 const report=await verify(view(...TWO,dataset('C','Unused extract',{}),link('A','B',{confidence:'observed'})));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-LINEAGE-ORPHAN']);
 assert.equal(diagnostics(report)[0].severity,'warning');assert.match(diagnostics(report)[0].message,/Unused extract/);
});
test('a kind that is not source, derived or output is refused',async()=>{
 const report=await verify(view(dataset('A','Odd',{kind:'raw'}),dataset('B','Other',{}),link('A','B',{confidence:'observed'})),'semantic');
 assert.equal(report.outcome,'invalid');
});
test('a link with only a source and a day still gets its small text; a link with no transform uses its own title',async()=>{
 const t=(await scene(view(...TWO,link('A','B',{confidence:'declared',source:'Data team wiki',extracted:'2026-02-15'})))).upsert.flatMap(texts);
 assert.ok(t.includes('2026-02-15 · Data team wiki'));
 const titled=(await scene(view(...TWO,'    connect A to B as derives : copied nightly\n        with\n            metadata.x_lineage.confidence "observed"\n'))).upsert.map(i=>texts(i).join(' '));
 assert.ok(titled.some(j=>j.includes('copied nightly')),'the connector title is the caption when there is no transform');
});
test('the key lists a fourth style only when a link has no confidence',async()=>{
 const without=(await scene(view(...TWO,link('A','B',{confidence:'observed'})))).upsert.flatMap(texts);
 const withOne=(await scene(view(...TWO,link('A','B',{})))).upsert.flatMap(texts);
 assert.ok(!without.includes('not stated'));assert.ok(withOne.includes('not stated'));
});
