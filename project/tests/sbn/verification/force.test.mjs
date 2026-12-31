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
const force=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/force.js')));
const example=readFileSync('website/examples/basics/161-force-field.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='field'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('force.field@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const entry=(id,title,o={})=>`        element ${id} as object : ${title}\n${Object.keys(o).length?`            with\n${Object.entries(o).map(([k,v])=>`                metadata.x_force.${k} ${typeof v==='string'?JSON.stringify(v):v}\n`).join('')}`:''}`;
const side=(id,s,...entries)=>`    element ${id} as container : ${id}\n${s?`        with\n            metadata.x_force.side ${s}\n`:''}${entries.join('')}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview field as force.field@1\n    with\n        id "field"\n${options?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const CHANGE={change:'Open on Sundays'};
const F=(id,o={})=>entry(id,'Force '+id,{evidence:'Seen',...o});
// A picture with two forces on each side; `o` replaces a side's forces: {driving:[...]}.
const full=(o={},more=[],options=CHANGE)=>view(options,side('Driving','driving',...(o.driving??[F('D1',{score:4}),F('D2',{score:2})])),side('Restraining','restraining',...(o.restraining??[F('R1',{score:3}),F('R2',{score:5})])),...more);

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example draws the change, the goal, the headings, the counts, the badges and the evidence',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Open the shop on Sundays','Change being considered','Driving forces','Restraining forces','3 forces','2 forces','4/5','5/5','2/5'])assert.ok(s==='Open the shop on Sundays'?t.some(x=>x==='Open the shop on'||x===s):t.includes(s),s);
 assert.ok(t.some(x=>x.startsWith('Evidence:')));assert.ok(t.some(x=>x.startsWith('Goal:')));
});
test('the sides are drawn in the same place whatever order they are written in; arrows point towards the centre',async()=>{
 const text=view(CHANGE,side('Restraining','restraining',F('R1')),side('Driving','driving',F('D1')));
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.ok(at('Force R1').x>at('Force D1').x);
 const arrows=items.filter(i=>i.primitives.some(p=>p.kind==='path')&&!texts(i).length&&i.bounds.width===90);
 assert.equal(arrows.length,2);
});
test('only counts are derived: scores are never added and no total, balance or verdict is drawn',async()=>{
 const t=(await scene(full())).upsert.flatMap(texts);
 assert.ok(t.includes('2 forces'));assert.ok(!t.some(s=>/total|balance|net|winner|likely|score:/i.test(s)));
 assert.ok(!t.some(s=>/^(9|8|14|13|7)\b/.test(s)));
});
test('a missing side name is a warning while drafting and an error in a review; an unknown or repeated side is always an error',async()=>{
 const text=view(CHANGE,side('Driving','driving',F('D1')),side('Other','',F('R1')));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-FORCE-SIDE'),'warning');
 assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-FORCE-SIDE'),'error');
 const unknown=await verify(view(CHANGE,side('Driving','driving',F('D1')),side('Other','against',F('R1'))),'semantic');assert.equal(unknown.outcome,'invalid');
 const twice=await verify(view(CHANGE,side('Driving','driving',F('D1')),side('Again','driving',F('D2')),side('Restraining','restraining',F('R1'))),'semantic');
 assert.equal(twice.outcome,'invalid');assert.deepEqual(codes(twice),['SBN-FORCE-SIDE']);
 const items=(await scene(view(CHANGE,side('Driving','driving',F('D1')),side('Again','driving',F('D2')),side('Restraining','restraining',F('R1'))))).upsert,at=w=>items.find(i=>texts(i).includes(w)).bounds;
 assert.equal(at('Force D1').x,at('Force D2').x);assert.ok(at('Force D2').y>at('Force D1').y);
});
test('a force written outside any side is listed under the picture with the same code',async()=>{
 const text=full({},['    element X as object : Loose force\n']);
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-FORCE-SIDE','SBN-FORCE-EVIDENCE']);assert.equal(review.outcome,'invalid');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('Loose force (no side)')));
});
test('no change option is a warning while drafting and an error in a review; the box says so',async()=>{
 const text=full({},[],null);
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-FORCE-CHANGE'),'warning');assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-FORCE-CHANGE'),'error');
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('No change written'));
});
test('a score that is not a whole number from 1 to 5 is the error SBN-FORCE-SCORE',async()=>{
 for(const score of [6,0,2.5,-1,'high','3']){const r=await verify(full({driving:[F('D1',{score}),F('D2',{score:2})]}),'semantic');assert.equal(r.outcome,'invalid',String(score));assert.ok(codes(r).includes('SBN-FORCE-SCORE'),String(score));assert.equal(severity(r,'SBN-FORCE-SCORE'),'error');}
 for(const score of [1,2,3,4,5]){const r=await verify(full({driving:[F('D1',{score}),F('D2',{score:2})]}));assert.deepEqual(codes(r),[],String(score));}
});
test('a force with no evidence is the warning SBN-FORCE-EVIDENCE',async()=>{
 const r=await verify(full({driving:[entry('D1','No proof',{score:3}),F('D2',{score:2})]}));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-FORCE-EVIDENCE']);assert.equal(severity(r,'SBN-FORCE-EVIDENCE'),'warning');
});
test('a side with no forces, or no container, is the warning SBN-FORCE-EMPTY',async()=>{
 const r=await verify(full({restraining:[]}));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-FORCE-EMPTY']);
 const none=view(CHANGE,side('Driving','driving',F('D1')));
 assert.deepEqual(codes(await verify(none)),['SBN-FORCE-EMPTY']);
 assert.ok((await scene(none)).upsert.flatMap(texts).includes('None written'));
 assert.ok((await scene(none)).upsert.flatMap(texts).includes('0 forces'));
});
test('scored and unscored forces on one side is the warning SBN-FORCE-MIXED; an invalid score counts as unscored',async()=>{
 const r=await verify(full({driving:[F('D1',{score:4}),F('D2')]}));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-FORCE-MIXED']);assert.equal(severity(r,'SBN-FORCE-MIXED'),'warning');
 assert.deepEqual(codes(await verify(full({driving:[F('D1'),F('D2')]}))),[]);
 assert.deepEqual(codes(await verify(full({driving:[F('D1',{score:4}),F('D2',{score:7})]}),'semantic')).sort(),['SBN-FORCE-MIXED','SBN-FORCE-SCORE']);
 assert.deepEqual(codes(await verify(full({driving:[F('D1',{score:4})],restraining:[F('R1')]}))),[]);
});
test('the arrow weight comes from a fixed table; a force with no valid score has the weight of score 1 and no badge',async()=>{
 const {FORCE_WEIGHTS,forceWeight,forceScore}=force;
 assert.deepEqual(FORCE_WEIGHTS,{1:1.5,2:2.5,3:4,4:5.5,5:7});assert.equal(forceWeight(undefined),1.5);assert.equal(forceScore(2.5),undefined);assert.equal(forceScore('3'),undefined);assert.equal(forceScore(5),5);
 const items=(await scene(full({driving:[F('D1',{score:5}),F('D2')]}))).upsert;
 const widths=items.filter(i=>/force-arrow-driving/.test(i.id??'')||(!texts(i).length&&i.primitives.some(p=>p.kind==='path')&&i.bounds.width===90)).map(i=>i.primitives.find(p=>p.kind==='path'));
 assert.ok(widths.length>=2);
 assert.ok(!(items.find(i=>texts(i).includes('Force D2')).primitives).some(p=>p.kind==='text'&&p.runs.some(r=>/\/5$/.test(r.text))));
});
test('the module counts forces and places by the order written',()=>{
 const {computeForce,FORCE_SIDES,forceName,forceCountText}=force;
 assert.deepEqual([...FORCE_SIDES],['driving','restraining']);assert.equal(forceName('driving'),'Driving forces');assert.equal(forceCountText(1),'1 force');assert.equal(forceCountText(0),'0 forces');assert.equal(forceCountText(3),'3 forces');
 const r=computeForce([{key:'c1',title:'x',side:'restraining',members:['b','a']},{key:'c2',title:'y',side:' driving ',members:['c']}],[{key:'a',title:'A',score:3,evidence:'e'},{key:'b',title:'B',evidence:'e'},{key:'c',title:'C',note:' n ',evidence:'e'},{key:'d',title:'D',evidence:'e'}],'Change');
 assert.deepEqual(r.sides.map(s=>s.forces.map(f=>f.key)),[['c'],['b','a']]);assert.equal(r.sides[0].forces[0].note,'n');assert.deepEqual(r.unplaced.map(f=>f.key),['d']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-FORCE-MIXED','SBN-FORCE-SIDE']);
});
