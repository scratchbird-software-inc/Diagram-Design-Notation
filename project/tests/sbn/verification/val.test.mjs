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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/val.js')));
const example=readFileSync('website/examples/basics/200-validation-plan.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('val.plan@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*7}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_val.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const st=(id,m={})=>entry(id,id,{kind:'stakeholder',...m});
const sc=(id,m={})=>entry(id,'Scenario '+id,{kind:'scenario',id,stakeholders:'Staff',criteria:'Works; Is fast',met:'Works; Is fast',observed:'Seen',result:'passed',...m});
const OPT={val_plan:'Ordering',val_use:'Take orders at the counter'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as val.plan@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,st('Staff'),sc('A1'),...extra);
const cv=(...s)=>q.computeVal(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),{plan:'P',use:'U'});

test('the example verifies with no diagnostic at review level and draws the band, the chips, the table, the ticks, the tallies and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'counter-ordering');
 for(const s of ['Counter ordering app, spring release','Intended use','Stakeholders','Counter staff','Bakers','No.','Scenario','Acceptance criteria','Observed','Result','S1','S8','3 of 3','1 of 2','0 of 2','passed','failed','inconclusive','not run','8 scenarios: not run 2, passed 3, failed 2, inconclusive 1; 4 stakeholders'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('stakeholders and met items match ignoring capital letters and spaces at both ends; the matched title is drawn; an unmatched met item is extra and not counted',()=>{
 const r=cv({kind:'stakeholder',title:'Counter staff'},{kind:'scenario',id:'a',stakeholders:' COUNTER STAFF ; Nobody',criteria:'Works; Is fast',met:' works ; Other'});
 assert.deepEqual(r.scenarios[0].who,['Counter staff','Nobody']);assert.deepEqual(r.scenarios[0].criteria,[{text:'Works',met:true},{text:'Is fast',met:false}]);assert.deepEqual(r.scenarios[0].extras,['Other']);assert.equal(r.scenarios[0].met,1);
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-VAL-MET','SBN-VAL-STAKEHOLDER']);
});
test('the caption counts are written as specified',()=>{
 const cap=(...s)=>q.valCaption(cv(...s));
 assert.equal(cap(),'0 scenarios; 0 stakeholders');
 assert.equal(cap({kind:'stakeholder'},{kind:'scenario',result:'passed'},{kind:'scenario'}),'2 scenarios: passed 1; 1 stakeholder');
 assert.equal(cap({kind:'scenario',result:'failed'},{kind:'scenario',result:'not run'},{kind:'scenario',result:'Passed'},{kind:'scenario',result:'inconclusive'},{kind:'scenario',result:'failed'}),'5 scenarios: not run 1, failed 2, inconclusive 1; 0 stakeholders');
 assert.equal(cap({kind:'scenario',result:'passed'}),'1 scenario: passed 1; 0 stakeholders');
});
test('an element with an unknown or missing kind is not counted and is listed under the last heading',()=>{
 const r=cv({kind:'payment'},{},{kind:'scenario'},{kind:'stakeholder'});
 assert.equal(r.others.length,2);assert.equal(q.valCaption(r),'1 scenario; 1 stakeholder');
});
test('SBN-VAL-PLAN is a warning while drafting and an error in a review, for the plan name and for the intended use',async()=>{
 for(const o of [{val_use:'Take orders'},{val_plan:'Ordering'}]){
  const text=view(o,st('Staff'),sc('A1'));
  const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-VAL-PLAN'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-VAL-PLAN'),'error');
 }
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-VAL-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=view(OPT,st('Staff'),sc('A1'),entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-VAL-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-VAL-KIND'),'error');
 const bad=view(OPT,st('Staff'),sc('A1'),entry('X','Something',{kind:'risk'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-VAL-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-VAL-RESULT: any other word (also a capital) is an error; a missing result is allowed; the four words are accepted',async()=>{
 for(const w of ['Passed','done','not  run','pass']){const r=await verify(base(sc('A2',{result:w})),'semantic');assert.equal(r.outcome,'invalid',w);assert.equal(severity(r,'SBN-VAL-RESULT'),'error',w);}
 for(const w of ['not run','passed','failed','inconclusive'])assert.deepEqual(codes(await verify(base(sc('A2',{result:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(base(sc('A2',{result:undefined,observed:undefined})),'review')),[]);
});
test('SBN-VAL-STAKEHOLDER: an unknown stakeholder is an error, no stakeholder is a warning, a case difference matches',async()=>{
 let r=await verify(base(sc('A2',{stakeholders:'Somebody'})),'semantic');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-VAL-STAKEHOLDER'),'error');
 r=await verify(base(sc('A2',{stakeholders:undefined})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-VAL-STAKEHOLDER']);
 assert.deepEqual(codes(await verify(base(sc('A2',{stakeholders:'  STAFF '})),'review')),[]);
});
test('SBN-VAL-MET, PASSED, CRITERIA, UNUSED, DUPLICATE and EMPTY are warnings with the words of the brief; nothing is said about counts or coverage',async()=>{
 const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid');return r;};
 let r=await one(base(sc('A2',{met:'Works; Is fast; Extra'})));assert.deepEqual(codes(r),['SBN-VAL-MET']);
 r=await one(base(sc('A2',{met:'Works'})));assert.deepEqual(codes(r),['SBN-VAL-PASSED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Passed with criteria outstanding')));
 r=await one(base(sc('A2',{observed:undefined})));assert.deepEqual(codes(r),['SBN-VAL-PASSED']);
 r=await one(base(sc('A2',{result:'failed',met:'Works',observed:undefined})));assert.deepEqual(codes(r),[]);
 r=await one(base(sc('A2',{criteria:undefined,met:undefined})));assert.deepEqual(codes(r),['SBN-VAL-CRITERIA']);
 r=await one(view(OPT,st('Staff'),st('Unused'),sc('A1')));assert.deepEqual(codes(r),['SBN-VAL-UNUSED']);
 r=await one(base(sc('A2',{id:' a1 '})));assert.deepEqual(codes(r),['SBN-VAL-DUPLICATE']);
 r=await one(view(OPT,st('Staff'),entry('Staff2','staff ',{kind:'stakeholder'}),sc('A1')));assert.deepEqual(codes(r),['SBN-VAL-DUPLICATE']);
 const e=await verify(view(OPT,st('Staff')),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e).sort(),['SBN-VAL-EMPTY','SBN-VAL-UNUSED']);
 const many=[st('Staff'),...Array.from({length:40},(_,i)=>sc('A'+i))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn and no score, percentage, coverage or verdict appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,val_note:'A note, as written.',val_use:long},st('Staff',{concern:long}),sc('A1',{note:'Scenario note',observed:long,stakeholders:'Staff; Nobody',criteria:long+'; Short',met:'Short; Odd item'})));
 for(const s of ['A note, as written.','Scenario note','Nobody','(not in criteria)','1 of 2'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=8);
 assert.ok(!t.some(x=>/%|score|coverage|verdict|certif|fit for/i.test(x)));
});
