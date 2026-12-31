import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const incident=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/incident.js')));
const example=readFileSync('website/examples/basics/154-incident-timeline.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('incident.timeline@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'timeline'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const entry=(id,title,x)=>`    element ${id} as object : ${title}\n        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_incident.${k} ${JSON.stringify(v)}\n`).join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview timeline as incident.timeline@1\n    with\n        id "timeline"\n${parts.join('')}`;
const at=(time,kind,more={})=>({time,kind,...more});

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows the header, the summary and each entry with its state and runbook',async()=>{
 const items=(await scene(example)).upsert,t=items.flatMap(texts);
 for(const s of ['Severity: sev2','Status: resolved','Lead: Maria Santos','detected','hypothesis','action','mitigated','update','resolved','rejected','confirmed','done','open','Payment errors alert fires','runbook: RB-12 Switch card network','2026-03-03T14:05:00Z'])assert.ok(t.includes(s),s);
 assert.ok(t.includes('9 entries · detected to mitigated: 47 min · detected to resolved: 130 min')||items.some(i=>texts(i).join(' ').includes('detected to resolved: 130 min')),'summary');
});
test('entries are drawn in time order, ties in the order written; unreadable times come last',async()=>{
 const text=view(entry('C','Third',at('2026-03-03T10:30','update')),entry('A','First tie',at('2026-03-03T10:00','detected')),entry('B','Second tie',at('2026-03-03T10:00','update')),entry('Z','No time',at('soon','update')));
 const rows=(await scene(text)).upsert.filter(i=>i.layer==='content'&&texts(i).some(s=>['First tie','Second tie','Third','No time'].includes(s)));
 const order=rows.sort((a,b)=>a.bounds.y-b.bounds.y).map(i=>texts(i).find(s=>['First tie','Second tie','Third','No time'].includes(s)));
 assert.deepEqual(order,['First tie','Second tie','Third','No time']);
});
test('a time that cannot be read is the error SBN-INCIDENT-TIME (a missing one only in a review); readable forms are accepted',async()=>{
 for(const time of ['2026-02-30T10:00','2026-03-03','yesterday','2026-03-03T25:00','2026-03-03T10:00+25:00','2026-03-03T10:61']){
  const report=await verify(view(entry('A','Start',at(time,'detected'))),'semantic');
  assert.equal(report.outcome,'invalid',time);assert.deepEqual(codes(report),['SBN-INCIDENT-TIME'],time);
 }
 for(const time of ['2026-03-03T10:00','2026-03-03 10:00:30','2026-03-03T10:00:30.250Z','2026-03-03T10:00+01:00','2028-02-29T23:59:59-05:30']){
  const report=await verify(view(entry('A','Start',at(time,'detected'))));
  assert.equal(report.outcome,'valid',time);assert.deepEqual(codes(report),[],time);
 }
 const text=view(entry('A','Start',{kind:'detected'})),draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-INCIDENT-TIME']);assert.equal(diagnostics(draft)[0].severity,'warning','a missing time is a draft warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review)[0].severity,'error');
});
test('a missing or unknown kind is a warning while drafting and an error in a review',async()=>{
 for(const kinds of [{},{kind:'cause'}]){
  const text=view(entry('A','Start',at('2026-03-03T10:00','detected')),entry('B','Odd',{time:'2026-03-03T10:05',...kinds}));
  const draft=await verify(text,'semantic'),review=await verify(text,'review');
  assert.equal(draft.outcome,'valid',JSON.stringify(draft.diagnostics));assert.deepEqual(codes(draft),['SBN-INCIDENT-KIND']);assert.equal(diagnostics(draft)[0].severity,'warning');
  assert.equal(review.outcome,'invalid');assert.deepEqual(codes(review),['SBN-INCIDENT-KIND']);assert.equal(diagnostics(review)[0].severity,'error');
 }
});
test('a mitigated or resolved entry earlier than detected is the warning SBN-INCIDENT-ORDER; the summary shows n/a',async()=>{
 const text=view(entry('A','Start',at('2026-03-03T10:00','detected')),entry('B','Fixed too early',at('2026-03-03T09:00','mitigated')));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-INCIDENT-ORDER']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).join(' ').includes('detected to mitigated: n/a')));
});
test('a hypothesis or an action with no (or a wrong) state is the warning SBN-INCIDENT-STATE',async()=>{
 const base=entry('A','Start',at('2026-03-03T10:00','detected'));
 for(const more of [entry('B','Idea',at('2026-03-03T10:05','hypothesis')),entry('B','Task',at('2026-03-03T10:05','action')),entry('B','Task',at('2026-03-03T10:05','action',{state:'confirmed'})),entry('B','Idea',at('2026-03-03T10:05','hypothesis',{state:'done'}))]){
  const report=await verify(view(base,more));
  assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-INCIDENT-STATE']);assert.equal(diagnostics(report)[0].severity,'warning');
 }
 const fine=await verify(view(base,entry('B','Note',at('2026-03-03T10:05','update')),entry('C','Idea',at('2026-03-03T10:06','hypothesis',{state:'rejected'})),entry('D','Task',at('2026-03-03T10:07','action',{state:'done'}))));
 assert.deepEqual(codes(fine),[]);
});
test('a timeline with entries but no detected entry is the warning SBN-INCIDENT-NOBEGIN; an empty view has none',async()=>{
 const report=await verify(view(entry('A','Update',at('2026-03-03T10:00','update'))));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-INCIDENT-NOBEGIN']);assert.equal(diagnostics(report)[0].severity,'warning');
 assert.deepEqual(codes(await verify(view())),[]);
});
test('the summary counts entries, minutes (rounded down) and open actions and hypotheses; nothing else',()=>{
 const {computeIncident}=incident;
 const r=computeIncident([
  {key:'a',title:'A',time:'2026-03-03T10:00:30Z',kind:'detected'},{key:'b',title:'B',time:'2026-03-03T10:59:29Z',kind:'mitigated'},
  {key:'c',title:'C',time:'2026-03-03T12:00:00+01:00',kind:'resolved'},{key:'d',title:'D',time:'2026-03-03T10:10',kind:'action',state:'open'},
  {key:'e',title:'E',time:'2026-03-03T10:11',kind:'action',state:'done'},{key:'f',title:'F',time:'2026-03-03T10:12',kind:'hypothesis',state:'open'},{key:'g',title:'G',time:'2026-03-03T10:13',kind:'hypothesis',state:'rejected'}]);
 assert.deepEqual(r.summary,{count:7,toMitigated:58,toResolved:59,openActions:1,openHypotheses:1});
 assert.deepEqual(r.issues,[]);
});
test('reading a time does not depend on the machine time zone',()=>{
 const script=`import(${JSON.stringify(pathToFileURL(resolve(output,'sbn/packages/profiles/src/incident.js')).href)}).then(m=>console.log(m.parseIncidentTime('2026-03-29T01:30'),m.parseIncidentTime('2026-03-29T01:30+02:00')))`;
 const results=['UTC','America/Toronto','Asia/Kolkata','Pacific/Auckland'].map(TZ=>execFileSync(process.execPath,['-e',script],{env:{...process.env,TZ},encoding:'utf8'}).trim());
 assert.equal(new Set(results).size,1,results.join(' | '));
 assert.equal(results[0],`${Date.UTC(2026,2,29,1,30)} ${Date.UTC(2026,2,28,23,30)}`);
});
test('the options are text shown as written, whatever the words',async()=>{
 const t=(await scene(view(...['        projection\n            options\n                severity "sev4"\n                status "monitoring"\n'],entry('A','Start',at('2026-03-03T10:00','detected'))))).upsert.flatMap(texts);
 assert.ok(t.includes('Severity: sev4'));assert.ok(t.includes('Status: monitoring'));
});
