import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pperformance.js')));
const example=readFileSync('website/examples/basics/224-process-performance.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_pperformance.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const ev=(id,c,a,at,start,x={})=>obj(id,x.title,{kind:'event',case:c,activity:a,at,start,note:x.note,...(x.kind?{kind:x.kind}:{})});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as process.performance@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=ev('E1','A','Register','2026-03-02T09:00')+ev('E2','A','Check','2026-03-02T10:00','2026-03-02T09:30');
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked log (the same eleven events as the conformance case pperf-worked and the chapter).
const W=[['A','Register','2026-03-02T09:00'],['A','Check','2026-03-02T10:00','2026-03-02T09:30'],['A','Approve','2026-03-02T11:00'],['B','Register','2026-03-02T10:00'],['B','Check','2026-03-02T11:30','2026-03-02T10:30'],['B','Approve','2026-03-02T12:00'],
 ['C','Register','2026-03-03T09:00'],['C','Reject','2026-03-03T09:10'],['D','Register','2026-03-03T10:00'],['D','Check','2026-03-03T10:45','2026-03-03T10:30'],['D','Approve','2026-03-04T10:00']];
const inputs=(rows=W,extra={})=>rows.map(([c,a,at,start],i)=>({key:'e'+i,title:'',kind:'event',case:c,activity:a,at,start,members:[],...(extra['e'+i]??{})}));
const MIN=60000;
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked log: elapsed times, variants, minimum, mean and maximum, with an independent count',()=>{
 const r=q.computePerformance(inputs());
 assert.equal(r.events,11);assert.deepEqual(r.cases.map(c=>[c.id,c.variant,c.events,c.from,c.to,c.elapsed/MIN]),[['A',0,3,'2026-03-02T09:00','2026-03-02T11:00',120],['B',0,3,'2026-03-02T10:00','2026-03-02T12:00',120],['C',1,2,'2026-03-03T09:00','2026-03-03T09:10',10],['D',0,3,'2026-03-03T10:00','2026-03-04T10:00',1440]]);
 assert.deepEqual(r.variants.map(v=>[v.label,v.trace.join('>'),v.cases,v.min/MIN,v.mean/MIN,v.max/MIN]),[['V1','Register>Check>Approve',3,120,(120+120+1440)/3,1440],['V2','Register>Reject',1,10,10,10]]);
 assert.deepEqual([r.all.cases,r.all.min/MIN,r.all.mean/MIN,r.all.max/MIN],[4,10,(120+120+10+1440)/4,1440]);
 assert.deepEqual(r.activities.map(a=>[a.name,a.events,a.measured,a.min===undefined?null:a.min/MIN,a.mean===undefined?null:a.mean/MIN,a.max===undefined?null:a.max/MIN]),[['Register',4,0,null,null,null],['Check',3,3,15,35,60],['Approve',3,0,null,null,null],['Reject',1,0,null,null,null]]);
 assert.equal(q.pperfCaption(11,4,2),'11 events, 4 cases, 2 variants');assert.equal(q.pperfCaption(1,1,1),'1 event, 1 case, 1 variant');assert.deepEqual(r.issues,[]);
});
test('a case begins at its earliest start when that is before the first finish; an activity with no start is not measured',()=>{
 const r=q.computePerformance(inputs([['A','Go','2026-03-02T09:00','2026-03-02T08:00'],['A','Stop','2026-03-02T10:00']]));
 assert.equal(r.cases[0].from,'2026-03-02T08:00');assert.equal(r.cases[0].elapsed,120*MIN);
 assert.deepEqual(r.activities.map(a=>[a.name,a.measured,a.min]),[['Go',1,3600000],['Stop',0,undefined]]);assert.equal(r.rows[1].duration,undefined);assert.equal(r.rows[0].duration,3600000);
});
test('events are read by time within a case, then by the order written; a tie is a warning',()=>{
 const r=q.computePerformance(inputs([['A','Approve','2026-03-02T11:00'],['A','Register','2026-03-02T09:00'],['A','Check','2026-03-02T10:00']]));assert.deepEqual(r.variants[0].trace,['Register','Check','Approve']);
 const t=q.computePerformance(inputs([['B','Pack','2026-03-02T10:00'],['B','Label','2026-03-02T10:00'],['C','Label','2026-03-02T10:00'],['C','Pack','2026-03-02T10:00']]));
 assert.deepEqual(t.variants.map(v=>v.trace.join('>')),['Pack>Label','Label>Pack']);assert.deepEqual(t.issues.map(i=>[i.code,!!i.error]),[['SBN-PPERF-TIE',false],['SBN-PPERF-TIE',false]]);
});
test('variants are listed by count, then by the first case written',()=>{
 const r=q.computePerformance(inputs([['A','X','2026-03-02T09:00'],['A','Y','2026-03-02T10:00'],['B','X','2026-03-02T09:00'],['B','Z','2026-03-02T10:00'],['C','X','2026-03-02T09:00'],['C','Z','2026-03-02T10:00']]));
 assert.deepEqual(r.variants.map(v=>[v.label,v.trace.join('>'),v.cases]),[['V1','X>Z',2],['V2','X>Y',1]]);assert.deepEqual(r.cases.map(c=>c.variant),[1,0,0]);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[['SBN-PPERF-KIND',ok+obj('X','Unfinished',{case:'A',activity:'Approve',at:'2026-03-02T11:00'})],['SBN-PPERF-CASE',ok+ev('E9',undefined,'Approve','2026-03-02T11:00')],['SBN-PPERF-ACTIVITY',ok+ev('E9','A',undefined,'2026-03-02T11:00')],['SBN-PPERF-TIME',ok+ev('E9','A','Approve',undefined,'2026-03-02T10:30')]];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[['SBN-PPERF-KIND','error',ok+ev('E9','A','Approve','2026-03-02T11:00',undefined,{kind:'task'})],['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','2026-02-30')],['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','9:00')],['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','2026-03-02T25:00')],
  ['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','2026-03-02T09:00+01:00')],['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','2026-03-02T11:00','soon')],['SBN-PPERF-TIME','error',ok+ev('E9','A','Approve','2026-03-02T11:00','2026-03-02T12:00')],
  ['SBN-PPERF-TIE','warning',ok+ev('E9','A','Approve','2026-03-02T10:00')],['SBN-PPERF-LIMIT','warning',Array.from({length:61},(_,i)=>ev('K'+i,'C'+i,'Go','2026-03-02T09:00')).join('')],['SBN-PPERF-LIMIT','warning',Array.from({length:31},(_,i)=>ev('K'+i,'A','S'+i,'2026-03-02T09:00')).join('')],['SBN-PPERF-EMPTY','warning','']];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('an object inside an object is an error and both are read',()=>{
 const r=q.computePerformance([{key:'a',title:'',kind:'event',case:'A',activity:'Register',at:'2026-03-02T09:00',members:['b']},{key:'b',title:'',kind:'event',case:'A',activity:'Check',at:'2026-03-02T10:00',members:[]}]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,i.error]),[['SBN-PPERF-OUTSIDE','b',true]]);assert.equal(r.events,2);
});
test('what is not read is written under the picture, in the order written, with the reason',()=>{
 const r=q.computePerformance(inputs([['A','Register','2026-03-02T09:00'],[undefined,'Check','2026-03-02T10:00'],['A','Approve','soon'],['A','Pay','2026-03-02T09:00','2026-03-03T09:00'],['A','Close','2026-03-02T12:00','x']],{e1:{note:'Whose claim?',title:'Check'}}));
 assert.deepEqual(r.notDrawn,['Event not read (case not written): Check, Check: Whose claim?','Event not read (finish time not read: soon): A, Approve','Event not read (start is after finish): A, Pay','Event not read (start time not read: x): A, Close']);
 assert.equal(r.events,1);
});
test('the limits of the event log: 60 cases and 30 activities are read, the others are written under the picture',()=>{
 const c=q.computePerformance(inputs(Array.from({length:61},(_,i)=>['C'+i,'Go','2026-03-02T09:00'])));assert.equal(c.cases.length,60);assert.deepEqual(c.notDrawn,['Event not read (past the limit of 60 cases): C60, Go']);
 const a=q.computePerformance(inputs(Array.from({length:31},(_,i)=>['A','S'+i,'2026-03-02T09:00'])));assert.equal(a.activities.length,30);assert.deepEqual(a.notDrawn,['Event not read (past the limit of 30 activities): A, S30']);
 const e=q.computePerformance(inputs(Array.from({length:501},(_,i)=>['C'+(i%50),'S'+(i%20),'2026-03-02T09:00'])));assert.equal(e.events,500);assert.deepEqual(e.notDrawn,['Event not read (past the limit of 500 events): C0, S0']);
});
test('notes list the title and the note of a read event',()=>{
 const r=q.computePerformance(inputs([['A','Register','2026-03-02T09:00'],['A','Check','2026-03-02T10:00']],{e0:{title:'First',note:'By phone'},e1:{note:'Late'}}));
 assert.deepEqual(r.notes,['A, Register, 2026-03-02T09:00: First - By phone','A, Check, 2026-03-02T10:00: Late']);
});
test('there is no diagnostic about how long, slow or late a case is, and nothing is estimated or named a bottleneck',async()=>{
 const slow=ev('E1','A','Register','2026-03-02T09:00')+ev('E2','A','Check','2030-03-02T10:00','1999-03-02T09:30');
 assert.deepEqual(codes(await run(slow)),[]);
 assert.ok(!q.computePerformance.toString().match(/bottleneck|queue|waiting|service|estimate|slow|late|overdue|recommend|forecast/i));
});
