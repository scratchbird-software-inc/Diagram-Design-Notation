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
const dmaic=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/dmaic.js')));
const example=readFileSync('website/examples/basics/157-dmaic-project.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='project'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('dmaic.project@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const x=o=>Object.keys(o).length?`            with\n${Object.entries(o).map(([k,v])=>`                metadata.x_dmaic.${k} ${typeof v==='string'?JSON.stringify(v):v}\n`).join('')}`:'';
const entry=(id,title,o={})=>`        element ${id} as object : ${title}\n${x(o)}`;
const phase=(id,name,o,...entries)=>`    element ${id} as container : ${id}\n${name||Object.keys(o).length?`        with\n${name?`            metadata.x_dmaic.phase ${name}\n`:''}${Object.entries(o).map(([k,v])=>`            metadata.x_dmaic.${k} ${typeof v==='string'&&k!=='gate'?JSON.stringify(v):v}\n`).join('')}`:''}${entries.join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview project as dmaic.project@1\n    with\n        id "project"\n${parts.join('')}`;
const five=(g={},...more)=>view(phase('D','define',g.define??{},entry('D1','Define one',{kind:'artifact'})),phase('M','measure',g.measure??{},entry('M1','Measure one',{kind:'evidence'})),phase('A','analyze',g.analyze??{},entry('A1','Analyze one',{kind:'analysis'})),phase('I','improve',g.improve??{},entry('I1','Improve one',{kind:'action'})),phase('C','control',g.control??{},entry('C1','Control one',{kind:'artifact'})),...more);
const withMeasure=o=>view(phase('D','define',{},entry('D1','Define one')),phase('M','measure',{},entry('M1','Measure one',{kind:'measure',...o})),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one')));

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows the five phase names, the kinds, the figures, the gates and their notes',async()=>{
 const t=(await scene(example,'project')).upsert.flatMap(texts);
 for(const s of ['Define','Measure','Analyze','Improve','Control','artifact','measure','analysis','action','evidence','passed','open','12.5 -> 8 min'])assert.ok(t.includes(s),s);
 assert.ok(t.includes('Sponsor'),'gate note');
});
test('the five phases are drawn left to right, whatever order they are written in',async()=>{
 const text=view(phase('C','control',{},entry('C1','Control one')),phase('I','improve',{},entry('I1','Improve one')),phase('A','analyze',{},entry('A1','Analyze one')),phase('M','measure',{},entry('M1','Measure one')),phase('D','define',{},entry('D1','Define one')));
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 const xs=['Define one','Measure one','Analyze one','Improve one','Control one'].map(w=>at(w).x);
 assert.deepEqual([...xs].sort((a,b)=>a-b),xs);assert.equal(new Set(xs).size,5);assert.equal(new Set(['Define one','Measure one','Analyze one','Improve one','Control one'].map(w=>at(w).y)).size,1);
 assert.deepEqual(codes(await verify(text)),[]);
});
test('a phase with no name is a warning while drafting and an error in a review; an unknown name is always an error',async()=>{
 const text=view(phase('D','',{},entry('D1','Define one')),phase('M','measure',{},entry('M1','Measure one')),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one')));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft).filter(c=>c==='SBN-DMAIC-PHASE'),['SBN-DMAIC-PHASE']);assert.equal(diagnostics(draft).find(d=>d.code==='SBN-DMAIC-PHASE').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-DMAIC-PHASE').severity,'error');
 const unknown=await verify(text.replace('element D as container : D\n','element D as container : D\n        with\n            metadata.x_dmaic.phase check\n'),'semantic');
 assert.equal(unknown.outcome,'invalid',JSON.stringify(unknown.diagnostics));assert.ok(codes(unknown).includes('SBN-DMAIC-PHASE'));
});
test('two containers for the same phase is the error SBN-DMAIC-PHASE; both are drawn in the one phase',async()=>{
 const text=five({},phase('M2','measure',{},entry('M2a','Second measure entry')));
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-DMAIC-PHASE']);
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.equal(at('Measure one').x,at('Second measure entry').x);assert.ok(at('Second measure entry').y>at('Measure one').y);
});
test('an entry written outside any phase is listed under the picture with the same code (a draft warning, a review error)',async()=>{
 const text=five({},'    element X as object : Loose entry\n');
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-DMAIC-PHASE']);assert.equal(review.outcome,'invalid');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('Loose entry (no phase)')));
});
test('a phase with no entries, or no container at all, is the warning SBN-DMAIC-EMPTY and shows "None written"',async()=>{
 const text=view(phase('D','define',{},entry('D1','Define one')),phase('M','measure',{}),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one')));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-DMAIC-EMPTY']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('None written')));
 const none=await verify(view(phase('D','define',{},entry('D1','Define one')),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one'))));
 assert.deepEqual(codes(none),['SBN-DMAIC-EMPTY']);
});
test('a baseline or target that is not a number is the error SBN-DMAIC-NUMBER (a text such as "8" is not a number); it is not drawn',async()=>{
 for(const o of [{baseline:12.5,target:'eight'},{baseline:'12',target:8}]){
  const report=await verify(withMeasure(o),'semantic');
  assert.equal(report.outcome,'invalid',JSON.stringify(report.diagnostics));assert.ok(codes(report).includes('SBN-DMAIC-NUMBER'));assert.equal(diagnostics(report).find(d=>d.code==='SBN-DMAIC-NUMBER').severity,'error');
  const t=(await scene(withMeasure(o))).upsert.flatMap(texts);assert.ok(!t.includes('eight')&&!t.some(s=>s.includes('->')));
 }
 assert.deepEqual(codes(await verify(withMeasure({baseline:12.5,target:8,unit:'min'}))),[]);
 assert.deepEqual(codes(await verify(withMeasure({unit:'min'}))),[]);
});
test('a measure shows its numbers as written with the unit; other kinds ignore baseline, target and unit',async()=>{
 const t=async o=>(await scene(withMeasure(o))).upsert.flatMap(texts);
 assert.ok((await t({baseline:12.5,target:8,unit:'min'})).includes('12.5 -> 8 min'));assert.ok((await t({baseline:12.5,unit:'min'})).includes('Baseline 12.5 min'));assert.ok((await t({target:8})).includes('Target 8'));
 const other=view(phase('D','define',{},entry('D1','Define one',{kind:'action',baseline:'x',target:'y'})),phase('M','measure',{},entry('M1','Measure one')),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one')));
 assert.deepEqual(codes(await verify(other)),[]);assert.ok(!(await scene(other)).upsert.flatMap(texts).some(s=>s.includes('Target')||s.includes('Baseline')));
 const bad=await verify(withMeasure({kind:'statistic'}),'semantic');assert.equal(bad.outcome,'invalid');
});
test('a passed gate on a phase with an evidence or artifact entry gives no diagnostic; without one it is the warning SBN-DMAIC-EVIDENCE',async()=>{
 const gate={define:{gate:'passed',gate_note:'Reviewed'}};
 assert.deepEqual(codes(await verify(five(gate))),[]);
 const noEvidence=view(phase('D','define',{gate:'passed'},entry('D1','Define one',{kind:'action'})),phase('M','measure',{},entry('M1','Measure one')),phase('A','analyze',{},entry('A1','Analyze one')),phase('I','improve',{},entry('I1','Improve one')),phase('C','control',{},entry('C1','Control one')));
 const report=await verify(noEvidence);assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-DMAIC-EVIDENCE']);assert.equal(diagnostics(report)[0].severity,'warning');
 for(const kind of ['evidence','artifact'])assert.deepEqual(codes(await verify(noEvidence.replace('"action"',JSON.stringify(kind)))),[],kind);
});
test('a passed gate while an earlier gate is open is the warning SBN-DMAIC-ORDER',async()=>{
 const report=await verify(five({measure:{gate:'passed'}}));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-DMAIC-ORDER']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.deepEqual(codes(await verify(five({define:{gate:'passed'},measure:{gate:'passed'}}))),[]);
 assert.deepEqual(codes(await verify(five({define:{gate:'open'},measure:{gate:'open'}}))),[]);
});
test('a gate other than open or passed is an error of the schema; the gate of Control is not read',async()=>{
 const bad=await verify(five({define:{gate:'sideways'}}),'semantic');assert.equal(bad.outcome,'invalid');
 const control=five({control:{gate:'passed',gate_note:'Closed out'}});
 assert.deepEqual(codes(await verify(control)),[]);
 const t=(await scene(control)).upsert.flatMap(texts);assert.ok(!t.includes('Closed out'));assert.equal(t.filter(s=>s==='open').length,4);
});
test('the placing is by the order written; the gate is read from the first container of a phase',()=>{
 const {computeDmaic,DMAIC_PHASES,dmaicMeasureText,dmaicPhaseTitle}=dmaic;
 assert.deepEqual([...DMAIC_PHASES],['define','measure','analyze','improve','control']);assert.equal(dmaicPhaseTitle('analyze'),'Analyze');
 assert.equal(dmaicMeasureText({baseline:12.5,target:8,unit:'min'}),'12.5 -> 8 min');assert.equal(dmaicMeasureText({baseline:12.5,unit:''}),'Baseline 12.5');assert.equal(dmaicMeasureText({unit:'min'}),'');
 const r=computeDmaic([{key:'c1',title:'x',phase:'measure',gate:'passed',gateNote:' ok ',members:['b','a']},{key:'c2',title:'y',phase:' define ',members:['c']},{key:'c3',title:'z',phase:'measure',gate:'open',members:[]}],[{key:'a',title:'A',kind:'evidence'},{key:'b',title:'B',note:' n ',kind:'measure',baseline:'5',target:6},{key:'c',title:'C'},{key:'d',title:'D'}]);
 assert.deepEqual(r.phases.map(p=>p.entries.map(e=>e.key)),[['c'],['b','a'],[],[],[]]);
 assert.equal(r.phases[1].gate,'passed');assert.equal(r.phases[1].gateNote,'ok');assert.equal(r.phases[1].entries[0].note,'n');assert.equal(r.phases[1].entries[0].baseline,undefined);assert.equal(r.phases[1].entries[0].target,6);
 assert.deepEqual(r.unplaced.map(e=>e.key),['d']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-DMAIC-EMPTY','SBN-DMAIC-EMPTY','SBN-DMAIC-EMPTY','SBN-DMAIC-NUMBER','SBN-DMAIC-ORDER','SBN-DMAIC-PHASE','SBN-DMAIC-PHASE']);
});
