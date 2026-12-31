import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/production.js')));
const example=readFileSync('website/examples/basics/215-production-flow.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_production.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const step=(id,title,children=[],x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'step',...x},12)}\n`+children.map(([t,y],k)=>obj(`${id}c${k}`,t,y,8)).join('');
const con=(type,text)=>[text,{kind:'constraint',type}],work=(id,item,quantity,status,as_of,x={})=>[item,{kind:'work',id,quantity,status,as_of,...x}];
const hand=(id,from,to,count,x={})=>obj(id,undefined,{kind:'handoff',from,to,count,...x});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as production.flow@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=step('S1','Cutting',[con('capacity','Two saws'),work('W-1','Boards',10,'planned','2026-03-02')])+step('S2','Assembly',[work('W-2','Frames',5,'done','2026-03-03')])+hand('H1','Cutting','Assembly',7);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked plan (the same nine records and three handoffs as the conformance case production-worked and the chapter).
const W={Cutting:[['A1','Boards',40,'done'],['A2','Boards',40,'done'],['A3','Boards',20,'in-progress']],Assembly:[['B1','Frames',30,'in-progress'],['B2','Frames',15,'blocked'],['B3','Frames',5,'blocked'],['B4','Frames',40,'planned']],Packing:[['C1','Chairs',12,'planned'],['C2','Chairs',12,'planned']]};
const H=[['Cutting','Assembly',30],['Assembly','Packing',12],['Packing','Cutting',3]];
function worked(extra={}){
 const steps=Object.keys(W).map(n=>({key:n,title:n,kind:'step',members:W[n].map(r=>r[0])})),
  objs=[...Object.values(W).flat().map(([id,item,quantity,status])=>({key:id,title:item,kind:'work',id,quantity,status,asOf:'2026-03-04',members:[]})),...H.map(([from,to,count],i)=>({key:'h'+i,title:'',kind:'handoff',from,to,count,members:[]}))];
 return q.computeProduction(steps,objs.map(o=>({...o,...(extra[o.key]??{})})));
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked plan: counts by status, totals, work in progress, handoffs in and out, with an independent count',()=>{
 const r=worked(),by=n=>r.steps.find(s=>s.title===n);
 // The independent count: a loop over the authored data, not the module.
 const status=['planned','in-progress','blocked','done'],own=n=>status.map(w=>W[n].filter(x=>x[3]===w).length);
 for(const n of Object.keys(W)){assert.deepEqual([...by(n).counts],own(n),n);assert.equal(by(n).total,W[n].length);assert.equal(by(n).wip,W[n].filter(x=>x[3]==='in-progress'||x[3]==='blocked').length);}
 assert.deepEqual([...by('Cutting').counts],[0,1,0,2]);assert.deepEqual([...by('Assembly').counts],[1,1,2,0]);assert.deepEqual([...by('Packing').counts],[2,0,0,0]);
 assert.deepEqual([by('Cutting').wip,by('Assembly').wip,by('Packing').wip],[1,3,0]);
 assert.deepEqual([...r.counts],[3,2,2,2]);assert.equal(r.total,9);assert.equal(r.wip,4);
 assert.deepEqual([by('Cutting').handedIn,by('Cutting').handedOut,by('Assembly').handedIn,by('Assembly').handedOut,by('Packing').handedIn,by('Packing').handedOut],[3,30,30,12,12,3]);
 assert.equal(q.productionCaption(r.steps.length,r.steps.reduce((a,s)=>a+s.work.length,0),r.handoffs.length),'3 steps, 9 work records, 3 handoffs');assert.deepEqual(r.issues,[]);
});
test('a record with no readable status, or with a repeated id, is drawn and not counted; a wrong quantity is still counted',()=>{
 const r=worked({A1:{status:'shipped'},B1:{id:'A2'},C1:{quantity:'lots'}}),by=n=>r.steps.find(s=>s.title===n);
 assert.deepEqual([...by('Cutting').counts],[0,1,0,1],'shipped is not a status');assert.deepEqual([...by('Assembly').counts],[1,0,2,0],'the id A2 was used before');assert.deepEqual([...by('Packing').counts],[2,0,0,0],'the quantity does not change the counts');
 assert.equal(by('Cutting').work.length,3);assert.equal(r.total,7);assert.ok(r.notDrawn.some(l=>/Not counted \(status not read: shipped\)/.test(l)));assert.ok(r.notDrawn.some(l=>/same id as an earlier record/.test(l)));
 assert.ok(r.issues.some(i=>i.error&&/unknown status word: shipped/.test(i.message)));assert.ok(r.issues.some(i=>i.error&&/quantity is not a number/.test(i.message)));
});
test('quantities, counts and dates: what reads and what does not',()=>{
 assert.equal(q.productionDate('2026-03-02'),true);assert.equal(q.productionDate('2026-02-29'),false,'2026 is not a leap year');assert.equal(q.productionDate('2028-02-29'),true);assert.equal(q.productionDate('2026-13-01'),false);assert.equal(q.productionDate('2 March 2026'),false);assert.equal(q.productionDate('2026-3-2'),false);
 const r=worked({A1:{quantity:12.5},A2:{quantity:1234567.891},A3:{quantity:0}}),w=r.steps[0].work;assert.deepEqual(w.map(x=>x.quantity),['12.5','1234567.89','0']);assert.ok(w.every(x=>x.quantityRead));
 const b=worked({A1:{quantity:-4},A2:{quantity:'1e3'}}).steps[0].work;assert.deepEqual(b.map(x=>[x.quantity,x.quantityRead]).slice(0,2),[['-4',false],['1e3',false]]);
 assert.deepEqual(worked({h0:{count:0}}).handoffs.map(h=>h.count),[0,12,3]);
 const e=worked({h0:{count:2.5},h1:{count:-1},h2:{count:'many'}});assert.equal(e.handoffs.length,0);assert.equal(e.issues.filter(i=>i.error).length,3);
});
test('handoffs: names are matched ignoring capital letters; one for each ordered pair; the same step twice, an unknown step',()=>{
 const r=worked({h0:{from:' cutting ',to:'ASSEMBLY'}});assert.deepEqual(r.handoffs.map(h=>[h.from,h.to]),[[0,1],[1,2],[2,0]]);
 const t=worked({h1:{from:'Cutting',to:'Assembly'}});assert.deepEqual(t.handoffs.map(h=>[h.from,h.to]),[[0,1],[2,0]]);assert.ok(t.issues.some(i=>i.error&&/Two handoffs go from Cutting to Assembly/.test(i.message)));
 const s=worked({h0:{to:'Cutting'}});assert.ok(s.issues.some(i=>/two different steps/.test(i.message)));const u=worked({h0:{to:'Shipping'}});assert.ok(u.issues.some(i=>i.error&&/to is not a step: Shipping/.test(i.message)));assert.ok(u.notDrawn.some(l=>/Handoff left out: Cutting to Shipping/.test(l)));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-PRODUCTION-KIND',ok+step('S9','Extra',[['Unfinished',{note:'no kind'}]])],
  ['SBN-PRODUCTION-CONSTRAINT',ok+step('S9','Extra',[con(undefined,'Two saws')])],
  ['SBN-PRODUCTION-CONSTRAINT',ok+step('S9','Extra',[con('time',undefined)])],
  ['SBN-PRODUCTION-WORK',ok+step('S9','Extra',[work(undefined,'Boards',1,'planned','2026-03-02')])],
  ['SBN-PRODUCTION-WORK',ok+step('S9','Extra',[work('W-9',undefined,1,'planned','2026-03-02')])],
  ['SBN-PRODUCTION-WORK',ok+step('S9','Extra',[work('W-9','Boards',undefined,'planned','2026-03-02')])],
  ['SBN-PRODUCTION-WORK',ok+step('S9','Extra',[work('W-9','Boards',1,undefined,'2026-03-02')])],
  ['SBN-PRODUCTION-WORK',ok+step('S9','Extra',[work('W-9','Boards',1,'planned',undefined)])],
  ['SBN-PRODUCTION-HANDOFF',ok+hand('H9',undefined,'Assembly',1)],
  ['SBN-PRODUCTION-HANDOFF',ok+hand('H9','Cutting',undefined,1)],
  ['SBN-PRODUCTION-HANDOFF',ok+hand('H9','Assembly','Cutting',undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const w=(...a)=>ok+step('S9','Extra',[work(...a)]),c=(...a)=>ok+step('S9','Extra',[con(...a)]);
 const cases=[
  ['SBN-PRODUCTION-STEP','error',ok+step('S9','Extra',[],{kind:'stage'})],
  ['SBN-PRODUCTION-STEP','warning',ok+step('S9','cutting')],
  ['SBN-PRODUCTION-KIND','error',ok+step('S9','Extra',[['Odd',{kind:'task'}]])],
  ['SBN-PRODUCTION-KIND','error',ok+obj('X1','Odd',{kind:'task'})],
  ['SBN-PRODUCTION-CONSTRAINT','error',c('money','Budget')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards',-1,'planned','2026-03-02')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards','lots','planned','2026-03-02')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards',1,'shipped','2026-03-02')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards',1,'Planned','2026-03-02')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards',1,'planned','2026-02-30')],
  ['SBN-PRODUCTION-WORK','error',w('W-9','Boards',1,'planned','2 March 2026')],
  ['SBN-PRODUCTION-WORK','error',w('w-1','Boards',1,'planned','2026-03-02')],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Cutting','Shipping',1)],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Shipping','Cutting',1)],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Cutting','cutting',1)],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Assembly','Cutting',-1)],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Assembly','Cutting',1.5)],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Assembly','Cutting','many')],
  ['SBN-PRODUCTION-HANDOFF','error',ok+hand('H9','Cutting','Assembly',9)],
  ['SBN-PRODUCTION-OUTSIDE','error',ok+step('S9','Extra',[['Inside',{kind:'handoff',from:'Cutting',to:'Assembly',count:1}]])],
  ['SBN-PRODUCTION-OUTSIDE','error',ok+obj('X1','Stray',{kind:'work',id:'W-8',quantity:1,status:'planned',as_of:'2026-03-02'})],
  ['SBN-PRODUCTION-OUTSIDE','error',ok+obj('X2','Stray',{kind:'constraint',type:'time'})],
  ['SBN-PRODUCTION-EMPTY','warning',hand('H1','A','B',1)],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-PRODUCTION-EMPTY'));
});
test('a step with no title (a model built another way: in source the name of an element is its id) is a warning while drafting and an error in a review, and is left out',()=>{
 const r=q.computeProduction([{key:'s',title:'',kind:'step',members:['a']}],[{key:'a',title:'Boards',kind:'work',id:'W-1',quantity:1,status:'planned',asOf:'2026-03-02',members:[]}]);
 assert.equal(r.steps.length,0);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-PRODUCTION-STEP').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);assert.ok(r.notDrawn.some(l=>/A step with no title/.test(l)));
});
test('a step inside a step and an object inside an object are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'step'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'step'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-PRODUCTION-OUTSIDE'));
 const r=q.computeProduction([{key:'d',title:'D',kind:'step',members:['a']}],[{key:'a',title:'A',kind:'work',members:['b']},{key:'b',title:'B',kind:'work',members:[]}]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-PRODUCTION-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('there is no diagnostic about how good, full, late or balanced a plan is, and nothing is scheduled',async()=>{
 const lopsided=step('S1','Cutting',[work('W-1','Boards',999999,'blocked','1999-01-01'),work('W-2','Boards',1,'blocked','1999-01-01')])+step('S2','Assembly')+hand('H1','Cutting','Assembly',0)+hand('H2','Assembly','Cutting',500);
 assert.deepEqual(codes(await run(lopsided)),[]);
 assert.ok(!q.computeProduction.toString().match(/late|overdue|schedul|optimi|bottleneck|recommend|forecast|capacity.*sum/i));
});
