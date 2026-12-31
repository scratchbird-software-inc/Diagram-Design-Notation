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
const pdca=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pdca.js')));
const example=readFileSync('website/examples/basics/156-pdca-cycle.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='pdca'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('pdca.cycle@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const x=o=>Object.keys(o).length?`            with\n${Object.entries(o).map(([k,v])=>`                metadata.x_pdca.${k} ${typeof v==='string'?JSON.stringify(v):v}\n`).join('')}`:'';
const entry=(id,title,o={})=>`        element ${id} as object : ${title}\n${x(o)}`;
const stage=(id,name,...entries)=>`    element ${id} as container : ${id}\n${name?`        with\n            metadata.x_pdca.stage ${name}\n`:''}${entries.join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview pdca as pdca.cycle@1\n    with\n        id "pdca"\n${parts.join('')}`;
const full=(...more)=>view(stage('P','plan',entry('P1','Plan one')),stage('D','do',entry('D1','Do one')),stage('C','check',entry('C1','Check one',{target:80,observed:92})),stage('A','act',entry('A1','Act one',{decision:'adopt'})),...more);
const checkOnly=o=>view(stage('P','plan',entry('P1','Plan one')),stage('D','do',entry('D1','Do one')),stage('C','check',entry('C1','Check one',o)),stage('A','act',entry('A1','Act one')));
const actOnly=o=>view(stage('P','plan',entry('P1','Plan one')),stage('D','do',entry('D1','Do one')),stage('C','check',entry('C1','Check one')),stage('A','act',entry('A1','Act one',o)));

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows the four stage titles with their numbers, the notes, the marks and the decision',async()=>{
 const t=(await scene(example,'cycle')).upsert.flatMap(texts);
 for(const s of ['1','2','3','4','Plan','Do','Check','Act','Today the wait is about 12 minutes','met','not met','adapt','next cycle'])assert.ok(t.includes(s),s);
 assert.ok(t.some(s=>s.startsWith('Target 8, observed 6.5')),'figures');
});
test('the four stages are drawn as a loop, whatever order they are written in',async()=>{
 const text=view(stage('A','act',entry('A1','Act one')),stage('C','check',entry('C1','Check one')),stage('P','plan',entry('P1','Plan one')),stage('D','do',entry('D1','Do one')));
 const items=(await scene(text)).upsert;
 const at=word=>items.find(i=>texts(i).includes(word)).bounds;
 const plan=at('Plan one'),doing=at('Do one'),check=at('Check one'),act=at('Act one');
 assert.ok(plan.x<doing.x&&plan.y===doing.y,'Plan left of Do');assert.ok(check.x===doing.x&&check.y>doing.y,'Check under Do');assert.ok(act.x===plan.x&&act.y===check.y,'Act under Plan');
 assert.deepEqual(codes(await verify(text)),[]);
});
test('the variant pdsa titles the third stage Study; any other value is an error of the schema',async()=>{
 const pdsa=(await scene(full().replace('        id "pdca"\n','        id "pdca"\n        projection.options.variant pdsa\n'))).upsert.flatMap(texts);
 assert.ok(pdsa.includes('Study'));assert.ok(!pdsa.includes('Check'));
 assert.ok((await scene(full())).upsert.flatMap(texts).includes('Check'));
 const bad=await verify(full().replace('        id "pdca"\n','        id "pdca"\n        projection.options.variant dmaic\n'),'semantic');
 assert.equal(bad.outcome,'invalid',JSON.stringify(bad.diagnostics));
});
test('a stage with no name is a warning while drafting and an error in a review; an unknown name is always an error',async()=>{
 const text=view(stage('P','',entry('P1','Plan one')),stage('D','do',entry('D1','Do one')),stage('C','check',entry('C1','Check one')),stage('A','act',entry('A1','Act one')));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft).filter(c=>c==='SBN-PDCA-STAGE'),['SBN-PDCA-STAGE']);assert.equal(diagnostics(draft).find(d=>d.code==='SBN-PDCA-STAGE').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-PDCA-STAGE').severity,'error');
 const unknown=await verify(text.replace('element P as container : P\n','element P as container : P\n        with\n            metadata.x_pdca.stage measure\n'),'semantic');
 assert.equal(unknown.outcome,'invalid',JSON.stringify(unknown.diagnostics));assert.ok(codes(unknown).includes('SBN-PDCA-STAGE'));
});
test('two containers for the same stage is the error SBN-PDCA-STAGE; both are drawn in the one stage',async()=>{
 const text=full(stage('P2','plan',entry('P2a','Second plan entry')));
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-PDCA-STAGE']);
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.equal(at('Plan one').x,at('Second plan entry').x);assert.ok(at('Second plan entry').y>at('Plan one').y);
});
test('an entry written outside any stage is listed under the picture with the same code (a draft warning, a review error)',async()=>{
 const text=full('    element X as object : Loose entry\n');
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-PDCA-STAGE']);assert.equal(review.outcome,'invalid');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('Loose entry (no stage)')));
});
test('a stage with no entries, or no container at all, is the warning SBN-PDCA-EMPTY and shows "None written"',async()=>{
 const text=view(stage('P','plan',entry('P1','Plan one')),stage('D','do'),stage('C','check',entry('C1','Check one')),stage('A','act',entry('A1','Act one')));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-PDCA-EMPTY']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('None written')));
 const none=await verify(view(stage('P','plan',entry('P1','Plan one')),stage('C','check',entry('C1','Check one')),stage('A','act',entry('A1','Act one'))));
 assert.deepEqual(codes(none),['SBN-PDCA-EMPTY']);
});
test('a target without an observed value, or the other way round, is the warning SBN-PDCA-MEASURE; no mark is drawn',async()=>{
 for(const o of [{target:8},{observed:7}]){
  const report=await verify(checkOnly(o));
  assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-PDCA-MEASURE']);assert.equal(diagnostics(report)[0].severity,'warning');
  const t=(await scene(checkOnly(o))).upsert.flatMap(texts);assert.ok(!t.includes('met')&&!t.includes('not met'));
 }
 assert.deepEqual(codes(await verify(checkOnly({measure:'Minutes'}))),[]);
 assert.deepEqual(codes(await verify(checkOnly({target:8,observed:7}))),[]);
});
test('a target or observed value that is not a number is the error SBN-PDCA-NUMBER (a text such as "80" is not a number)',async()=>{
 for(const o of [{target:8,observed:'about half'},{target:'80',observed:92}]){
  const report=await verify(checkOnly(o),'semantic');
  assert.equal(report.outcome,'invalid',JSON.stringify(report.diagnostics));assert.ok(codes(report).includes('SBN-PDCA-NUMBER'));
  const t=(await scene(checkOnly(o))).upsert.flatMap(texts);assert.ok(!t.includes('met')&&!t.includes('not met'));
 }
 assert.equal(diagnostics(await verify(checkOnly({target:8,observed:'about half'}),'semantic')).find(d=>d.code==='SBN-PDCA-NUMBER').severity,'error');
});
test('the mark: met when observed reaches target (higher), at or below it (lower); not met otherwise; equal is met',async()=>{
 const mark=async o=>{const t=(await scene(checkOnly(o))).upsert.flatMap(texts);return t.includes('not met')?'not met':t.includes('met')?'met':'none';};
 assert.equal(await mark({target:80,observed:92}),'met');assert.equal(await mark({target:80,observed:64}),'not met');assert.equal(await mark({target:80,observed:80}),'met');
 assert.equal(await mark({target:8,observed:6.5,direction:'lower'}),'met');assert.equal(await mark({target:8,observed:9,direction:'lower'}),'not met');assert.equal(await mark({target:8,observed:8,direction:'lower'}),'met');
 assert.equal(await mark({target:80,observed:92,direction:'higher'}),'met');
 const bad=await verify(checkOnly({target:8,observed:7,direction:'sideways'}),'semantic');assert.equal(bad.outcome,'invalid');
});
test('an Act decision of adopt, adapt or abandon gives no diagnostic; any other word is the warning SBN-PDCA-DECISION and is drawn as written',async()=>{
 for(const d of ['adopt','adapt','abandon'])assert.deepEqual(codes(await verify(actOnly({decision:d}))),[],d);
 const report=await verify(actOnly({decision:'maybe'}));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-PDCA-DECISION']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.ok((await scene(actOnly({decision:'maybe'}))).upsert.flatMap(texts).includes('maybe'));
});
test('measure, target, observed and direction are read only in the Check stage; a decision only in the Act stage',async()=>{
 const text=view(stage('P','plan',entry('P1','Plan one',{target:8,decision:'maybe'})),stage('D','do',entry('D1','Do one',{observed:'x'})),stage('C','check',entry('C1','Check one',{decision:'maybe'})),stage('A','act',entry('A1','Act one',{target:3})));
 const report=await verify(text);assert.deepEqual(codes(report),[]);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(!t.some(s=>s.startsWith('Target'))&&!t.includes('maybe'));
});
test('the placing is by the order written; the mark needs both numbers',()=>{
 const {computePdca,PDCA_STAGES,pdcaVerdict,pdcaStageTitle}=pdca;
 assert.deepEqual([...PDCA_STAGES],['plan','do','check','act']);
 assert.equal(pdcaVerdict(10,10,'higher'),'met');assert.equal(pdcaVerdict(10,9.99,'higher'),'not met');assert.equal(pdcaVerdict(10,10,'lower'),'met');assert.equal(pdcaVerdict(10,10.5,'lower'),'not met');
 assert.equal(pdcaStageTitle('check','pdca'),'Check');assert.equal(pdcaStageTitle('check','pdsa'),'Study');assert.equal(pdcaStageTitle('act','pdsa'),'Act');
 const r=computePdca([{key:'c1',title:'x',stage:'check',members:['b','a']},{key:'c2',title:'y',stage:' plan ',members:['c']}],[{key:'a',title:'A',target:5,observed:6},{key:'b',title:'B',note:' n ',target:'5',observed:6},{key:'c',title:'C'},{key:'d',title:'D'}]);
 assert.deepEqual(r.stages.map(s=>s.entries.map(e=>e.key)),[['c'],[],['b','a'],[]]);
 assert.equal(r.stages[2].entries[0].note,'n');assert.equal(r.stages[2].entries[0].verdict,undefined);assert.equal(r.stages[2].entries[1].verdict,'met');
 assert.deepEqual(r.unplaced.map(e=>e.key),['d']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-PDCA-EMPTY','SBN-PDCA-EMPTY','SBN-PDCA-NUMBER','SBN-PDCA-STAGE']);
});
