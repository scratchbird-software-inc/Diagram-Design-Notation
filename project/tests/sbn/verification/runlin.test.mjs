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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/runlin.js')));
const example=readFileSync('website/examples/basics/204-run-lineage.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('runlin.record@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_runlin.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const ro=(id,m={})=>entry(id,id,{kind:'role',holders:'Ana',...m});
const re=(id,m={})=>entry(id,id,{kind:'resource',...m});
const gr=(id,m={})=>entry(id,'Grant '+id,{kind:'grant',role:'Staff',resource:'Orders',actions:'read',...m});
const OPT={runlin_record:'Nightly sales',runlin_namespace:'warehouse'};
const jb=(id,m={})=>entry(id,id,{kind:'job',...m});
const ds=(id,m={})=>entry(id,id,{kind:'dataset',...m});
const rn=(id,m={})=>entry(id,id,{kind:'run',job:'Load',inputs:'Orders',outputs:'Clean',state:'completed',...m});
const ev=(id,m={})=>entry(id,'Event '+id,{kind:'event',run:'R1',type:'start',...m});
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as runlin.record@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,jb('Load'),ds('Orders'),ds('Clean'),rn('R1'),...extra);
const cv=(...s)=>q.computeRunlin(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),{record:'P',namespace:'U'});
const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));return r;};

test('the example verifies with no diagnostic at review level and draws the band, the job strips, the boxes, the chips, the events and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'nightly-pipeline');
 for(const s of ['Nightly sales pipeline','Namespace','J1','J3','D1','D6','R1','R5','completed','failed','running','aborted','started: 2026-01-01 01:00','Events','No.','E1','E7','complete','fail','abort','3 jobs, 5 runs, 6 datasets, 7 events: running 1, completed 2, failed 1, aborted 1'])assert.ok(t.some(x=>x===s),s);
 assert.ok(!t.includes('Runs without a job')&&!t.includes('Datasets not used'));
});
test('texts match a title or an id ignoring capital letters and spaces at both ends; the first wins; the index is kept',()=>{
 const r=cv({kind:'job',title:'Load',id:'j1'},{kind:'job',title:'load'},{kind:'dataset',title:'Orders',id:'d-o'},{kind:'run',title:'r',job:' J1 ',inputs:'orders; D-O; Nothing',outputs:''},{kind:'run',title:'q',job:'LOAD'},{kind:'event',run:' R '});
 assert.deepEqual(r.runs.map(x=>x.jobAt),[0,0]);
 assert.deepEqual(r.runs[0].inputs.map(u=>u.at),[0,0,-1]);
 assert.equal(r.events[0].runAt,0);
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-RUNLIN-DATASET','SBN-RUNLIN-DUPLICATE','SBN-RUNLIN-NOIO']);
});
test('the caption counts are written as specified',()=>{
 const cap=(...s)=>q.runlinCaption(cv(...s));
 assert.equal(cap(),'0 jobs, 0 runs, 0 datasets, 0 events');
 assert.equal(cap({kind:'job'},{kind:'dataset'},{kind:'event'},{kind:'run',state:'failed'}),'1 job, 1 run, 1 dataset, 1 event: failed 1');
 assert.equal(cap({kind:'run'},{kind:'run',state:'completed'},{kind:'run',state:'completed'},{kind:'run',state:'weird'},{kind:'run',state:'running'}),'0 jobs, 5 runs, 0 datasets, 0 events: running 1, completed 2, unknown 1');
});
test('an element with an unknown or missing kind is not counted and is listed under the last heading',()=>{
 const r=cv({kind:'payment'},{},{kind:'job'});
 assert.equal(r.others.length,2);assert.equal(q.runlinCaption(r),'1 job, 0 runs, 0 datasets, 0 events');
});
test('SBN-RUNLIN-RECORD is a warning while drafting and an error in a review',async()=>{
 const text=view({},jb('Load'),ds('Orders'),ds('Clean'),rn('R1'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-RUNLIN-RECORD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RUNLIN-RECORD'),'error');
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-RUNLIN-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=base(entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-RUNLIN-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RUNLIN-KIND'),'error');
 const bad=base(entry('X','Something',{kind:'schedule'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-RUNLIN-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-RUNLIN-STATE and SBN-RUNLIN-TYPE: an unknown word (also a capital) is an error; the five states and six types are accepted; a missing one is not a diagnostic',async()=>{
 for(const w of ['Completed','finished'])assert.equal(severity(await verify(base(rn('R2',{state:w})),'semantic'),'SBN-RUNLIN-STATE'),'error',w);
 for(const w of ['running','completed','failed','aborted','unknown',undefined])assert.deepEqual(codes(await verify(base(rn('R2',{state:w})),'review')),[],String(w));
 for(const w of ['Start','started'])assert.equal(severity(await verify(base(ev('E1',{type:w})),'semantic'),'SBN-RUNLIN-TYPE'),'error',w);
 for(const w of ['start','running','complete','fail','abort','other',undefined])assert.deepEqual(codes(await verify(base(rn('R2',{state:'running'}),ev('E1',{type:w,run:'R2'})),'review')),[],String(w));
});
test('SBN-RUNLIN-JOB, -DATASET and -RUN are warnings (never an error in a review)',async()=>{
 let r=await one(base(rn('R2',{job:undefined})));assert.deepEqual(codes(r),['SBN-RUNLIN-JOB']);
 r=await one(base(rn('R2',{job:'Nothing'})));assert.deepEqual(codes(r),['SBN-RUNLIN-JOB']);
 r=await one(base(rn('R2',{inputs:'Orders; Ghost',outputs:'Phantom'})));assert.deepEqual(codes(r),['SBN-RUNLIN-DATASET','SBN-RUNLIN-DATASET']);
 r=await one(base(ev('E1',{run:undefined}),ev('E2',{run:'Nope'}),ev('E3')));assert.deepEqual(codes(r),['SBN-RUNLIN-RUN','SBN-RUNLIN-RUN']);
 const t=await all(base(rn('R2',{job:'Nothing',inputs:'Ghost'})));
 assert.ok(t.includes('Runs without a job'));assert.ok(t.includes('job: Nothing'));assert.ok(t.includes('Ghost'));
});
test('SBN-RUNLIN-EVENTSTATE: completed with a fail or abort event, or failed with a complete event, is one warning for each run',async()=>{
 let r=await one(base(ev('E1',{type:'fail'}),ev('E2',{type:'abort'})));assert.deepEqual(codes(r),['SBN-RUNLIN-EVENTSTATE']);
 r=await one(base(rn('R2',{state:'failed'}),ev('E1',{run:'R2',type:'complete'})));assert.deepEqual(codes(r),['SBN-RUNLIN-EVENTSTATE']);
 r=await one(base(ev('E1',{type:'complete'}),rn('R2',{state:'failed'}),ev('E2',{run:'R2',type:'fail'})));assert.deepEqual(codes(r),[]);
 r=await one(base(rn('R2',{state:'aborted'}),ev('E1',{run:'R2',type:'complete'})));assert.deepEqual(codes(r),[]);
});
test('SBN-RUNLIN-UNUSED, -NOIO, -DUPLICATE and -EMPTY are warnings; nothing is said about counts, failures or timing',async()=>{
 let r=await one(base(ds('Spare')));assert.deepEqual(codes(r),['SBN-RUNLIN-UNUSED']);
 let t=await all(base(ds('Spare')));assert.ok(t.includes('Datasets not used'));
 r=await one(base(rn('R2',{inputs:undefined,outputs:undefined})));assert.deepEqual(codes(r),['SBN-RUNLIN-NOIO']);
 r=await one(base(jb(' load ')));assert.deepEqual(codes(r),['SBN-RUNLIN-DUPLICATE']);
 r=await one(base(ds('ORDERS')));assert.deepEqual(codes(r).sort(),['SBN-RUNLIN-DUPLICATE','SBN-RUNLIN-UNUSED']);
 r=await one(base(rn(' r1')));assert.deepEqual(codes(r),['SBN-RUNLIN-DUPLICATE']);
 r=await one(view(OPT,ds('Orders'),ds('Clean'),rn('R1')));assert.deepEqual(codes(r).sort(),['SBN-RUNLIN-EMPTY','SBN-RUNLIN-JOB']);
 const many=[jb('Load'),ds('Orders'),ds('Clean'),...Array.from({length:40},(_,i)=>rn('R'+i,{state:'failed',started:'t'+i}))];
 const rep=await verify(view(OPT,...many),'review');
 assert.deepEqual(codes(rep),[]);assert.ok(!rep.diagnostics.some(d=>/success|rate|slow|late|duration|complete record/i.test(d.message)));
});
test('a job with no runs draws no runs written; a run is drawn in the section of its job',async()=>{
 const t=await all(view(OPT,jb('Load'),jb('Empty'),ds('Orders'),ds('Clean'),rn('R1')));
 assert.ok(t.includes('no runs written'));assert.ok(!t.includes('Runs without a job'));
});
test('all authored text is drawn and no rate, duration or completeness appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,runlin_note:'A note, as written.',runlin_namespace:long},jb('Load',{id:'job-1',note:'Job note'}),ds('Orders',{id:'ds-1',note:'Dataset note'}),ds('Clean'),rn('R1',{id:'run-1',note:'Run note',started:'Mon, early',ended:long}),ev('E1',{time:'Mon, later',note:'Event note'})));
 for(const s of ['A note, as written.','job-1','Job note','ds-1','Dataset note','run-1','Run note','started: Mon, early','Mon, later','Event note'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=8);
 assert.ok(!t.some(x=>/%|success rate|duration|complete record/i.test(x)));
});
test('an input that matches no dataset is drawn with a dashed outline; arrowheads are filled triangles',async()=>{
 const s=await scene(base(rn('R2',{inputs:'Ghost'})));
 const prims=s.upsert.flatMap(i=>i.primitives??[]);
 assert.ok(prims.some(p=>p.paint&&String(p.paint['stroke-dasharray']??'').length>0));
 const heads=prims.filter(p=>p.kind==='path'&&p.paint&&p.paint.fill!=='none'&&/^M[^M]*L[^M]*L[^M]*Z?$/.test(p.d)&&[...p.d.matchAll(/[ML]/g)].length===3);
 assert.ok(heads.length>=3,String(heads.length));
});
