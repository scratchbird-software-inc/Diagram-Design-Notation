import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pconformance.js')));
const example=readFileSync('website/examples/basics/223-process-conformance.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_pconformance.${k} ${val(v)}`).join('\n');
const el=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x,12)}\n`;
const step=(from,to,activity,x={})=>`    connect ${from} to ${to} as assoc\n        with\n${meta({kind:'step',activity,...x},12)}\n`;
const state=(id,title,x={})=>el(id,title,{kind:'state',...x}),event=(id,c,activity,at,x={})=>el(id,undefined,{kind:'event',case:c,activity,at,...x});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as process.conformance@1\n    with\n        id "v"\n        title "A process"\n${parts.join('')}`;
const ok=state('R','Received',{initial:'yes'})+state('P','Paid',{final:'yes'})+event('E1','C1','Pay','2026-03-02T09:00')+step('R','P','Pay');
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked example (the same data as the conformance case pconf-worked and the chapter).
const nodes=[['r','Received','state',{initial:'yes'}],['p','Paid','state',{}],['s','Shipped','state',{final:'yes'}]];
const log={C1:['Pay','Ship'],C2:['Pay','Return'],C3:['Pay'],C4:['Ship']};
Object.entries(log).forEach(([c,acts])=>acts.forEach((a,i)=>nodes.push([`${c}-${i}`,'','event',{case:c,activity:a,at:`2026-03-02T0${8+i}:00`}])));
const L=[['t1','r','p','Pay'],['t2','p','s','Ship'],['t3','s','p','Return']];
function worked(extra={},links=L,title='Orders'){
 return q.computePconformance(nodes.map(([key,t,kind,x])=>({key,title:t,kind,...x,...(extra[key]??{}),members:[]})),links.map(([key,from,to,activity])=>({key,from,to,kind:'step',activity,...(extra[key]??{})})),title);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked example: the replay of each case, with an independent replay',()=>{
 const r=worked();
 // The independent replay: loops over the authored data, not the module.
 const next={Received:{Pay:'Paid'},Paid:{Ship:'Shipped'},Shipped:{Return:'Paid'}},final={Shipped:true};
 const expect=Object.entries(log).map(([c,acts])=>{let at='Received';for(let i=0;i<acts.length;i++){const to=next[at][acts[i]];if(!to)return[c,'invalid',i+1,acts[i],at];at=to;}return[c,final[at]?'conforms':'incomplete',0,'',at];});
 assert.deepEqual(r.cases.map(c=>[c.id,c.verdict,c.position,c.activity,c.verdict==='invalid'?c.state:c.ended]),expect);
 assert.deepEqual([...r.counts],[1,2,1,0]);assert.equal(r.events,6);assert.equal(r.initial,0);
 assert.equal(r.cases[1].detail,'Event 2 (Return) in state Paid: no step with this activity');assert.equal(r.cases[2].detail,'Ended in Paid, which is not a final state');assert.equal(r.cases[0].detail,'Ended in Shipped');
 assert.equal(q.pconformanceCaption(3,3,6,4,r.counts),'3 states, 3 steps, 6 events in 4 cases: conforms 1, first invalid event 2, incomplete 1');
 assert.equal(q.pconformanceCaption(1,1,1,1,[0,0,0,1]),'1 state, 1 step, 1 event in 1 case: conforms 0, first invalid event 0, incomplete 0, not replayed 1');
 assert.deepEqual(r.issues,[]);
});
test('the activity is compared exactly after trimming; the first step with an activity is the only one',()=>{
 const a=worked({'C3-0':{activity:'pay'}});assert.equal(a.cases[2].verdict,'invalid');assert.equal(a.cases[2].position,1);
 const b=worked({'C3-0':{activity:'  Pay  '}});assert.equal(b.cases[2].verdict,'incomplete');
 const c=worked({},[...L,['t4','r','s','Pay']]);assert.equal(c.steps.length,3,'the second step with one activity from one state is not read');assert.ok(c.issues.some(i=>i.error&&/not deterministic: two steps from Received have the activity Pay/.test(i.message)));assert.ok(c.notDrawn.some(l=>/Step not read: Received to Shipped \(activity Pay\)/.test(l)));
});
test('the order of the events: by finish time, then by the order written',()=>{
 const r=q.computePconformance([{key:'r',title:'R',kind:'state',initial:'yes'},{key:'p',title:'P',kind:'state'},{key:'s',title:'S',kind:'state',final:'yes'},
  {key:'e1',title:'',kind:'event',case:'A',activity:'Ship',at:'2026-03-02T10:00'},{key:'e2',title:'',kind:'event',case:'A',activity:'Pay',at:'2026-03-02T09:00'},
  {key:'e3',title:'',kind:'event',case:'B',activity:'Ship',at:'2026-03-02'},{key:'e4',title:'',kind:'event',case:'B',activity:'Pay',at:'2026-03-02'}],[{key:'l1',from:'r',to:'p',activity:'Pay'},{key:'l2',from:'p',to:'s',activity:'Ship'}],'T');
 assert.deepEqual(r.cases.map(c=>[c.id,c.verdict]),[['A','conforms'],['B','invalid']],'A is sorted by time; B has equal times, so Ship, written first, is the first event');
});
test('no case is replayed without exactly one initial state',()=>{
 const none=worked({r:{initial:undefined}});assert.deepEqual(none.cases.map(c=>c.verdict),['not-replayed','not-replayed','not-replayed','not-replayed']);assert.equal(none.initial,-1);assert.equal(none.cases[0].detail,'No initial state');assert.ok(none.issues.some(i=>i.incomplete&&/no initial state/.test(i.message)));
 const two=worked({p:{initial:'yes'}});assert.equal(two.cases[0].detail,'More than one initial state');assert.ok(two.issues.some(i=>i.error&&/2 initial states \(Received, Paid\)/.test(i.message)));
 const flag=worked({r:{initial:'true'}});assert.ok(flag.issues.some(i=>i.error&&/initial is written as true/.test(i.message)));assert.equal(flag.initial,-1);
 const nofinal=worked({s:{final:undefined}});assert.deepEqual([...nofinal.counts],[0,2,2,0]);assert.ok(nofinal.issues.some(i=>i.incomplete&&/no final state/.test(i.message)));
 const nostates=q.computePconformance([{key:'e1',title:'',kind:'event',case:'A',activity:'Pay',at:'2026-03-02'}],[],'T');assert.equal(nostates.cases[0].detail,'No states written');assert.ok(nostates.issues.some(i=>i.incomplete&&/no state/.test(i.message)));
});
test('the events: a time that cannot be read, a missing value and the title of an event',()=>{
 const t=worked({'C1-0':{at:'2026-02-30'},'C1-1':{at:''}});assert.ok(t.issues.some(i=>i.error&&/cannot be read/.test(i.message)));assert.ok(t.issues.some(i=>i.incomplete&&/needs a finish time/.test(i.message)));assert.equal(t.cases.some(c=>c.id==='C1'),false,'both events of C1 are left out, so the case does not exist');assert.equal(t.events,4);
 const m=worked({'C2-0':{case:undefined},'C2-1':{activity:undefined}});assert.equal(m.issues.filter(i=>i.incomplete).length,2);assert.ok(m.notDrawn.some(l=>/Event not read \(something is not written\)/.test(l)));
 const title=worked({'C3-0':{title:'Payment arrived'}});assert.ok(title.issues.some(i=>!i.error&&!i.incomplete&&/title of the event C3 \/ Pay is not used/.test(i.message)));assert.ok(title.notDrawn.some(l=>/Event title not drawn: Payment arrived/.test(l)));
});
test('the steps: ends, activity, kind, limits',()=>{
 const ends=worked({},[...L,['t4','r','C1-0','Go'],['t5','zzz','p','Go'],['t6','r','p','Go',]],'T');assert.equal(ends.steps.length,4);
 const n=worked({},[['t1','r','p',undefined],['t2','p','s','Ship']]);assert.ok(n.issues.some(i=>i.incomplete&&/needs an activity/.test(i.message)));assert.equal(n.steps.length,1);
 const k=worked({t1:{kind:'flow'}});assert.ok(k.issues.some(i=>i.error&&/must be step, not flow/.test(i.message)));assert.equal(k.steps.length,2);
 const many=Array.from({length:20},(_,i)=>['m'+i,'r','p','A'+i]).concat(Array.from({length:25},(_,i)=>['n'+i,'p','s','B'+i]));const big=worked({},many);assert.equal(big.steps.length,40);assert.ok(big.issues.some(i=>i.error&&/up to 40 steps/.test(i.message)));
 const st=Array.from({length:18},(_,i)=>['x'+i,'State '+i,'state',{}]);const lim=q.computePconformance(st.map(([key,title,kind])=>({key,title,kind})),[],'T');assert.equal(lim.states.length,16);assert.equal(lim.issues.filter(i=>/up to 16 states/.test(i.message)).length,2);
});
test('the states: a title that no other has, flags',()=>{
 const d=worked({p:{title:' RECEIVED '}});assert.deepEqual(d.states.map(s=>s.title),['Received','Shipped']);assert.ok(d.issues.some(i=>i.error&&/Two states have the same title/.test(i.message)));
 const e=worked({p:{title:''}});assert.ok(e.issues.some(i=>i.incomplete&&/no title/.test(i.message)));assert.ok(e.notDrawn.some(l=>/A state with no title/.test(l)));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-PCONFORMANCE-KIND',ok+el('X1','Unfinished',{note:'no kind'})],
  ['SBN-PCONFORMANCE-EVENT',ok+event('E9','C9','Pay',undefined)],
  ['SBN-PCONFORMANCE-EVENT',ok+event('E9',undefined,'Pay','2026-03-02')],
  ['SBN-PCONFORMANCE-EVENT',ok+event('E9','C9',undefined,'2026-03-02')],
  ['SBN-PCONFORMANCE-STATE',ok+el('S9',undefined,{kind:'state'})],
  ['SBN-PCONFORMANCE-STEP',ok+state('Q','Queued')+step('R','Q',undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
 for(const [name,parts] of [['no initial',state('R','Received')+state('P','Paid',{final:'yes'})],['no final',state('R','Received',{initial:'yes'})+state('P','Paid')]]){const d=await draft(parts),r=await run(parts);assert.equal(sev(d,'SBN-PCONFORMANCE-MODEL'),'warning',name);assert.equal(sev(r,'SBN-PCONFORMANCE-MODEL'),'error',name);}
 const bare=`version sbnd_v1.00\n\nview V as process.conformance@1\n    with\n        id "v"\n${ok}`,d=await verify(bare,'semantic'),r=await verify(bare,'review');
 assert.equal(sev(d,'SBN-PCONFORMANCE-TITLE'),'warning');assert.equal(sev(r,'SBN-PCONFORMANCE-TITLE'),'error');
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-PCONFORMANCE-KIND','error',ok+el('X1','Odd',{kind:'task'})],
  ['SBN-PCONFORMANCE-KIND','warning',ok+state('Q','Queued',{case:'C1'})],
  ['SBN-PCONFORMANCE-EVENT','error',ok+event('E9','C9','Pay','2026-02-30')],
  ['SBN-PCONFORMANCE-EVENT','error',ok+event('E9','C9','Pay','2026-03-02T09:00',{start:'2026-03-02T10:00'})],
  ['SBN-PCONFORMANCE-EVENT','warning',ok+el('E9','Paid by card',{kind:'event',case:'C9',activity:'Pay',at:'2026-03-02'})],
  ['SBN-PCONFORMANCE-STATE','error',ok+state('Q','received')],
  ['SBN-PCONFORMANCE-STATE','error',ok+state('Q','Queued',{final:'true'})],
  ['SBN-PCONFORMANCE-MODEL','error',ok+state('Q','Queued',{initial:'yes'})],
  ['SBN-PCONFORMANCE-STEP','error',ok+state('Q','Queued')+step('R','Q','Pay')],
  ['SBN-PCONFORMANCE-STEP','error',ok+step('R','E1','Go')],
  ['SBN-PCONFORMANCE-STEP','error',ok+step('R','P','Other',{kind:'flow'})],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code+' '+parts.join('').slice(-200));const d=await draft(...parts);assert.equal(sev(d,code),severity,code+' while drafting');}
 const empty=await verify(`version sbnd_v1.00\n\nview V as process.conformance@1\n    with\n        id "v"\n        title "A process"\n`);assert.equal(sev(empty,'SBN-PCONFORMANCE-EMPTY'),'warning');
});
test('the module reports every code of the rules',()=>{
 const seen=new Set([...worked({p:{title:' RECEIVED '}}).issues,...worked({'C1-0':{at:'x'}}).issues,...worked({},[['t1','r','C1-0','Go']]).issues,...worked({r:{initial:undefined}}).issues,...q.computePconformance([],[],'').issues,...q.computePconformance([{key:'k',title:'x',kind:'task'}],[],'').issues,...q.computePconformance([{key:'a',title:'a',kind:'state',members:['b']},{key:'b',title:'b',kind:'state'}],[],'T').issues].map(i=>i.code));
 assert.deepEqual([...seen].sort(),['SBN-PCONFORMANCE-EMPTY','SBN-PCONFORMANCE-EVENT','SBN-PCONFORMANCE-KIND','SBN-PCONFORMANCE-MODEL','SBN-PCONFORMANCE-OUTSIDE','SBN-PCONFORMANCE-STATE','SBN-PCONFORMANCE-STEP','SBN-PCONFORMANCE-TITLE']);
});
