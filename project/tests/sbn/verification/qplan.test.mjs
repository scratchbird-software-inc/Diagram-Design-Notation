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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/qplan.js')));
const example=readFileSync('website/examples/basics/187-quality-plan.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='plan'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('qplan.sheet@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const step=(id,title,x={})=>`    element ${id} as object : ${title}\n        with\n${Object.entries({kind:'step',...x}).filter(([,v])=>v!==undefined).map(([k,v])=>`            metadata.x_qplan.${k} ${val(v)}\n`).join('')}`;
const link=(a,b)=>`    connect ${a} to ${b} as sysml.trace\n`;
const OPT={plan:'Bracket, revision C'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview plan as qplan.sheet@1\n    with\n        id "plan"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const GOOD={owner:'Ana',characteristics:'Length',methods:'Calliper',criteria:'120 mm',evidence:'Report'};
const two=(extra='')=>view(OPT,step('A','Cut',{number:'10',...GOOD}),step('B','Weld',{number:'20',...GOOD}),extra);
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);

test('the example verifies with no diagnostics at review level and draws the band, the table, the numbered list and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'bracket-plan');
 for(const s of ['Steel bracket B-12, revision C','Scope: Bracket line 2, all shifts','Step','Characteristic','Method','Acceptance criterion','Owner','Evidence','Incoming sheet','Weld gauge','1','2','3','6 steps, 11 controls','10 Incoming sheet feeds 40 Weld the brace'])assert.ok(t.includes(s)||t.join(' | ').includes(s),s);
});
test('items are split at every semicolon, trimmed; trailing empties are dropped, empties in the middle are kept',()=>{
 assert.deepEqual(q.qplanItems('a; b ;c'),['a','b','c']);
 assert.deepEqual(q.qplanItems('a;;c;'),['a','','c']);
 assert.deepEqual(q.qplanItems('Size (length; width)'),['Size (length','width)']);
 assert.deepEqual(q.qplanItems(''),[]);assert.deepEqual(q.qplanItems(5),[]);
});
test('steps take the number written or their position; the caption counts steps and non-empty characteristics items',()=>{
 const r=q.computeQplan([{key:'a',title:'A',number:'10',characteristics:'x; y'},{key:'b',title:'B'},{key:'c',title:'C',number:30,characteristics:'z;;w',methods:'m',criteria:'c',owner:'o'}],[],'plan');
 assert.deepEqual(r.steps.map(s=>s.number),['10','2','30']);
 assert.equal(r.controls,4);assert.equal(q.qplanCaption(r),'3 steps, 4 controls');
 assert.deepEqual(r.steps[1].rows,[]);assert.equal(r.steps[2].rows.length,3);
 assert.equal(q.qplanCaption(q.computeQplan([{key:'a',title:'A',characteristics:'x'}],[],'p')),'1 step, 1 control');
 assert.equal(q.qplanCaption(q.computeQplan([],[],'p')),'0 steps, 0 controls');
});
test('a clean plan has no diagnostic; the caption and the rows come from the lists aligned by position',async()=>{
 const text=two(link('A','B'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=await all(text);assert.ok(t.includes('2 steps, 2 controls'));assert.ok(t.includes('1.'));assert.ok(t.join(' | ').includes('10 Cut feeds 20 Weld'));
});
test('SBN-QPLAN-PLAN is a warning while drafting and an error in a review; a scope alone does not help',async()=>{
 const text=view({},step('A','Cut',GOOD));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-QPLAN-PLAN']);assert.equal(severity(d,'SBN-QPLAN-PLAN'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-QPLAN-PLAN'),'error');
 const s=await verify(view({qplan_scope:'Line 2'},step('A','Cut',GOOD)),'semantic');assert.deepEqual(codes(s),['SBN-QPLAN-PLAN']);
});
test('SBN-QPLAN-KIND: a kind other than step is an error and the step is still drawn; a missing kind is accepted',async()=>{
 const text=view(OPT,step('A','Cut',{...GOOD,kind:'phase'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-QPLAN-KIND']);
 assert.ok((await all(text)).includes('Cut'));
 assert.deepEqual(codes(await verify(view(OPT,step('A','Cut',{...GOOD,kind:undefined})),'review')),[]);
});
test('SBN-QPLAN-LISTS: methods, criteria or evidence longer than characteristics is an error and every extra item is still drawn',async()=>{
 const text=view(OPT,step('A','Cut',{owner:'Ana',characteristics:'Length',methods:'Calliper; Micrometer',criteria:'120 mm',evidence:'Report; Photo; Log'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-QPLAN-LISTS'));assert.equal(severity(r,'SBN-QPLAN-LISTS'),'error');
 const t=await all(text);for(const s of ['Micrometer','Photo','Log'])assert.ok(t.includes(s),s);
 const same=await verify(view(OPT,step('A','Cut',{...GOOD,evidence:'Report'})),'review');assert.deepEqual(codes(same),[]);
});
test('SBN-QPLAN-CRITERION and SBN-QPLAN-METHOD are warnings for a characteristic with nothing at its position; shorter evidence is no diagnostic',async()=>{
 const text=view(OPT,step('A','Cut',{owner:'Ana',characteristics:'Length; Width; Height',methods:'Calliper;; Gauge',criteria:'120 mm; 40 mm',evidence:'Report'}));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');
 assert.deepEqual(codes(r).sort(),['SBN-QPLAN-CRITERION','SBN-QPLAN-METHOD']);
 assert.equal(severity(r,'SBN-QPLAN-CRITERION'),'warning');assert.equal(severity(r,'SBN-QPLAN-METHOD'),'warning');
 assert.ok(r.diagnostics.some(d=>/Characteristic without an acceptance criterion/.test(d.message)));
});
test('SBN-QPLAN-OWNER: controls and no owner is a warning; no controls and no owner is not',async()=>{
 const a=await verify(view(OPT,step('A','Cut',{characteristics:'Length',methods:'Calliper',criteria:'120 mm'})),'review');assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-QPLAN-OWNER']);
 const b=await verify(view(OPT,step('A','Rack')),'review');assert.deepEqual(codes(b),[]);
});
test('SBN-QPLAN-LINK: a link to a note, to itself or to an earlier step is an error, not drawn and not counted; the others keep their numbers',async()=>{
 const base=view(OPT,step('A','Cut',{number:'10',...GOOD}),step('B','Weld',{number:'20',...GOOD}),step('C','Paint',{number:'30',...GOOD}));
 for(const bad of [link('B','A'),link('B','B')]){
  const text=base+bad+link('A','C');
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',bad);assert.deepEqual(codes(r),['SBN-QPLAN-LINK']);assert.equal(severity(r,'SBN-QPLAN-LINK'),'error');
  const t=await all(text);assert.ok(t.join(' | ').includes('10 Cut feeds 30 Paint'));assert.ok(!t.includes('2.'),'the bad link is not counted');
 }
 const note=base+'    element N as note : Remark\n'+link('A','N');
 const r=await verify(note,'semantic');assert.ok(codes(r).includes('SBN-QPLAN-LINK')||r.outcome==='invalid',JSON.stringify(r.diagnostics));
});
test('SBN-QPLAN-DUPLICATE: the same number text twice (ignoring capitals and spaces) and the same link twice are warnings; the link is drawn once',async()=>{
 const text=view(OPT,step('A','Cut',{number:'20A',...GOOD}),step('B','Cut again',{number:' 20a ',...GOOD}),link('A','B')+link('A','B'));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-QPLAN-DUPLICATE','SBN-QPLAN-DUPLICATE']);
 const t=await all(text);assert.ok(t.includes('1.'));assert.ok(!t.includes('2.'));
 const auto=await verify(view(OPT,step('A','Cut',{number:'2',...GOOD}),step('B','Weld',GOOD)),'review');assert.deepEqual(codes(auto),['SBN-QPLAN-DUPLICATE']);
});
test('SBN-QPLAN-EMPTY: no step is a warning and the table still shows its heads and the caption',async()=>{
 const text=view(OPT,'    element N as note : Steps are not written yet\n');
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-QPLAN-EMPTY']);
 const t=await all(text);assert.ok(t.includes('0 steps, 0 controls'));assert.ok(t.includes('Evidence'));
});
test('a step with no characteristics is one row: its name and number, nothing else, and it adds no control',async()=>{
 const text=view(OPT,step('A','Rack to cool',{number:'50',note:'Nothing is measured.'}));
 const t=await all(text);assert.ok(t.includes('50'));assert.ok(t.includes('Rack to cool'));assert.ok(t.includes('Nothing is measured.'));assert.ok(t.includes('1 step, 0 controls'));
});
test('every authored text is drawn, even when it is long, and the table grows instead of cutting it',async()=>{
 const long='A very long text that has many words and must wrap in its cell and still be drawn in full whatever the width of the column';
 const text=view({plan:long,qplan_scope:long},step('A',long,{number:'10',owner:long,note:long,characteristics:long,methods:long,criteria:long,evidence:long}));
 const t=(await all(text)).join(' ');
 for(const word of ['A','very','long','text','full','whatever','column'])assert.ok(t.includes(word),word);
 assert.equal((t.match(/whatever the width of the column/g)||[]).length>=7||(t.match(/column/g)||[]).length>=14,true);
});
