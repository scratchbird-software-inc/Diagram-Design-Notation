import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/procurement.js')));
const example=readFileSync('website/examples/basics/214-procurement-flow.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_procurement.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=12)=>`${' '.repeat(pad-8)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad-4)}with\n${meta(x,pad)}\n`;
const need=(id,title,x={})=>obj(id,title,{kind:'need',...x}),plan=(id,title,n,x={})=>obj(id,title,{kind:'plan',need:n,...x}),alt=(id,title,x={})=>obj(id,title,{kind:'alternative',...x});
const crit=(id,title,weight,scores,x={})=>obj(id,title,{kind:'criterion',weight,scores,...x});
const ord=(id,title,status,as_of,x={})=>obj(id,title,{kind:'order',status,as_of,...x},16);
const hand=(id,title,alternative,orders,x={})=>`    element ${id} as container : ${title}\n        with\n${meta({kind:'handoff',alternative,...x},12)}\n${orders.join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as procurement.flow@1\n    with\n        id "v"\n${parts.join('')}`;
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const OK=need('N1','Mixer')+plan('P1','Quotes','Mixer')+alt('A1','Alpha')+alt('A2','Beta')+crit('C1','Price',2,'Alpha=4, Beta=3')+hand('H1','Desk','Alpha',[ord('O1','PO-1','shipped','2026-12-10')]);
// An independent exact implementation: decimal texts to BigInt fractions, the weighted score by BigInt division.
// An independent exact implementation: decimal texts to BigInt hundredths, the sums as BigInt, the rounded quotient of the two sums by BigInt division.
const hund=t=>{const [a,b='']=String(t).split('.');return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));};
const exact=(weights,scores)=>{let num=0n,den=0n;for(let i=0;i<weights.length;i++){num+=hund(weights[i])*hund(scores[i]);den+=hund(weights[i]);}if(den===0n)return undefined;const v=(2n*num+den)/(2n*den);return `${v/100n}.${String(v%100n).padStart(2,'0')}`;};
const ind=t=>t.replace(/^(?=.)/gm,'    '),ded=t=>t.replace(/^ {4}/gm,'');
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('numbers read as hundredths and are drawn without trailing zeros',()=>{
 assert.deepEqual(['3','3.5','0.25','1000','0','12.30',3.5,'1000.01','1.234','-1','1e3','',' ','abc',1001].map(v=>q.procHundredths(v)),[300,350,25,100000,0,1230,350,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined]);
 assert.deepEqual([300,350,25,100000,0,1230,5].map(q.procNumber),['3','3.5','0.25','1000','0','12.3','0.05']);
 assert.equal(q.procFixed(390),'3.90');assert.equal(q.procFixed(5),'0.05');
});
test('the weighted score is sum of weight x score over the sum of weights, a half rounded up',()=>{
 const w=(ws,ss)=>q.procWeighted(ws.map(q.procHundredths),ss.map(q.procHundredths));
 assert.equal(w([5,3,2],[4,3,5]),390);assert.equal(w([5,3,2],[3,4,4]),350);assert.equal(w([5,3,2],[5,2,1]),330);
 assert.equal(w([1,1],[3.01,3.02]),302);assert.equal(w([1,1],[4,0.25]),213);assert.equal(w([1,2],[4,3.5]),367);assert.equal(w([0,0],[4,3]),undefined);
 // against the independent BigInt implementation, on a spread of values
 const values=['0','0.01','0.5','1','1.25','2.5','3.01','3.33','4','5','9.99','10','100.5'];
 let n=0;for(const a of values)for(const b of values)for(const x of values)for(const y of values){if(a==='0'&&b==='0')continue;const mine=q.procFixed(w([a,b],[x,y])),theirs=exact([a,b],[x,y]);assert.equal(mine,theirs,`${a},${b} / ${x},${y}`);n++;}
 assert.ok(n>20000);
});
test('the caption is written as specified',()=>{assert.equal(q.procCaption(1,1,1,1),'1 need, 1 alternative, 1 criterion, 1 order');assert.equal(q.procCaption(0,0,0,0),'0 needs, 0 alternatives, 0 criteria, 0 orders');assert.equal(q.procCaption(2,3,4,7),'2 needs, 3 alternatives, 4 criteria, 7 orders');});
test('the calendar is exact',()=>{
 assert.deepEqual(['2026-12-02','2024-02-29','2000-02-29','2026-02-29','1900-02-29','2026-04-31','2026-02-30','2026-13-01','2026-00-10','2026-1-5','12/01/2026','tomorrow','','2026-12-00',' 2026-12-02 '].map(q.procDate),[true,true,true,false,false,false,false,false,false,false,false,false,false,false,true]);
});
test('computeProcurement gives the lists, the scores and the order of the columns',()=>{
 const h=[{key:'h',title:'Desk',alternative:'beta',members:['o1','o2']}];
 const o=[{key:'a1',title:'Alpha',kind:'alternative'},{key:'a2',title:'Beta',kind:'alternative'},{key:'a3',title:'Gamma',kind:'alternative'},{key:'c1',title:'Price',kind:'criterion',weight:5,scores:'Alpha=4, Beta=3, Gamma=5'},{key:'c2',title:'Time',kind:'criterion',weight:'3',scores:'Alpha=3, Beta=4, Gamma=2'},{key:'c3',title:'Service',kind:'criterion',weight:2,scores:'Alpha=5, Beta=4, Gamma=1'},{key:'o1',title:'PO-1',kind:'order',status:'planned',as_of:'2026-01-02'},{key:'o2',title:'PO-2',kind:'order',status:'closed',as_of:'2026-01-03'}];
 const r=q.computeProcurement(h,o);
 assert.deepEqual(r.alternatives.map(a=>a.title),['Alpha','Beta','Gamma']);
 assert.deepEqual(r.weighted,['3.90','3.50','3.30']);assert.equal(r.totalWeight,'10');assert.equal(r.orderCount,2);
 assert.deepEqual(r.issues,[]);
 // a score missing for one alternative makes that one n/a and the others stay
 const r2=q.computeProcurement(h,o.map(x=>x.key==='c2'?{...x,scores:'Alpha=3, Beta=4'}:x));
 assert.deepEqual(r2.weighted,['3.90','3.50','n/a']);assert.ok(r2.issues.some(i=>i.code==='SBN-PROCUREMENT-SCORE'&&i.incomplete));
 // no weighted score of any kind when a weight is missing
 const r3=q.computeProcurement(h,o.map(x=>x.key==='c1'?{...x,weight:undefined}:x));
 assert.deepEqual(r3.weighted,['n/a','n/a','n/a']);assert.equal(r3.totalWeight,'');
 // all zero weights
 const r4=q.computeProcurement(h,o.map(x=>x.kind==='criterion'?{...x,weight:0}:x));
 assert.deepEqual(r4.weighted,['n/a','n/a','n/a']);assert.equal(r4.totalWeight,'0');assert.ok(r4.issues.some(i=>i.code==='SBN-PROCUREMENT-WEIGHT'&&!i.error));
});
test('each rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(OK)),[]);
 const cases=[
  ['SBN-PROCUREMENT-KIND','error',OK+obj('X1','Odd',{kind:'supplier'})],
  ['SBN-PROCUREMENT-KIND','error',OK.replace('"handoff"','"group"')],
  ['SBN-PROCUREMENT-OUTSIDE','error',OK+ded(ord('O9','PO-9','ordered','2026-12-01'))],
  ['SBN-PROCUREMENT-OUTSIDE','error',view(hand('H1','Desk','Alpha',[ind(need('N9','Inside'))+ord('O1','PO-1','ordered','2026-12-01')]),alt('A1','Alpha'))],
  ['SBN-PROCUREMENT-DUPLICATE','warning',OK+alt('A9','alpha')],
  ['SBN-PROCUREMENT-LINK','error',OK+plan('P2','Other','Nothing')],
  ['SBN-PROCUREMENT-LINK','error',OK+hand('H2','Desk two','Nobody',[ord('O2','PO-2','ordered','2026-12-01')])],
  ['SBN-PROCUREMENT-WEIGHT','error',OK+crit('C2','Bad',-1,'Alpha=1, Beta=1')],
  ['SBN-PROCUREMENT-WEIGHT','error',OK+crit('C2','Bad','heavy','Alpha=1, Beta=1')],
  ['SBN-PROCUREMENT-WEIGHT','error',OK+crit('C2','Bad',1.234,'Alpha=1, Beta=1')],
  ['SBN-PROCUREMENT-SCORE','error',OK+crit('C2','Bad',1,'Alpha 1, Beta=1')],
  ['SBN-PROCUREMENT-SCORE','error',OK+crit('C2','Bad',1,'Alpha=1, Beta=1, Nobody=2')],
  ['SBN-PROCUREMENT-SCORE','error',OK+crit('C2','Bad',1,'Alpha=1, Alpha=2, Beta=1')],
  ['SBN-PROCUREMENT-SCORE','error',OK+crit('C2','Bad',1,'Alpha=high, Beta=1')],
  ['SBN-PROCUREMENT-SCORE','error',OK+alt('A9','Smith, Jones')],
  ['SBN-PROCUREMENT-STATUS','error',view(alt('A1','Alpha'),hand('H1','Desk','Alpha',[ord('O1','PO-1','Shipped','2026-12-01')]))],
  ['SBN-PROCUREMENT-STATUS','error',view(alt('A1','Alpha'),hand('H1','Desk','Alpha',[ord('O1','PO-1','delivered','2026-12-01')]))],
  ['SBN-PROCUREMENT-ASOF','error',view(alt('A1','Alpha'),hand('H1','Desk','Alpha',[ord('O1','PO-1','ordered','2026-02-30')]))],
  ['SBN-PROCUREMENT-ASOF','error',view(alt('A1','Alpha'),hand('H1','Desk','Alpha',[ord('O1','PO-1','ordered','12/01/2026')]))],
  ['SBN-PROCUREMENT-EMPTY','warning',OK+hand('H2','Desk two','Alpha',[])],
  ['SBN-PROCUREMENT-EMPTY','warning',alt('A1','Alpha')],
  ['SBN-PROCUREMENT-EMPTY','warning',crit('C1','Price',1)],
  ['SBN-PROCUREMENT-WEIGHT','warning',alt('A1','Alpha')+crit('C1','Price',0,'Alpha=1')],
 ];
 for(const [code,severity,text] of cases){const r=await verify(text.startsWith('version')?text:view(text),'review');assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code+' '+text.slice(-160));}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-PROCUREMENT-EMPTY'));
 const nested=await run(`    element H1 as container : Outer\n        with\n            metadata.x_procurement.kind handoff\n            metadata.x_procurement.alternative "Alpha"\n        element H2 as container : Inner\n            with\n                metadata.x_procurement.kind handoff\n`,alt('A1','Alpha'));
 assert.ok(codes(nested).includes('SBN-PROCUREMENT-OUTSIDE'),JSON.stringify(nested.diagnostics));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const missing=[
  ['SBN-PROCUREMENT-KIND',OK+obj('X1','Unfinished',{})],
  ['SBN-PROCUREMENT-TITLE',OK+need('N9',undefined)],
  ['SBN-PROCUREMENT-LINK',OK+obj('P2','Plan',{kind:'plan'})],
  ['SBN-PROCUREMENT-LINK',OK+hand('H2','Desk two',undefined,[ord('O2','PO-2','ordered','2026-12-01')])],
  ['SBN-PROCUREMENT-WEIGHT',OK+crit('C2','No weight',undefined,'Alpha=1, Beta=1')],
  ['SBN-PROCUREMENT-SCORE',OK+crit('C2','Half scored',1,'Alpha=1')],
  ['SBN-PROCUREMENT-SCORE',OK+crit('C2','Not scored',1,undefined)],
  ['SBN-PROCUREMENT-STATUS',OK+hand('H2','Desk two','Alpha',[ord('O2','PO-2',undefined,'2026-12-01')])],
  ['SBN-PROCUREMENT-ASOF',OK+hand('H2','Desk two','Alpha',[ord('O2','PO-2','ordered',undefined)])],
 ];
 for(const [code,text] of missing){const d=await draft(text),r=await run(text);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
 const wrong=[['SBN-PROCUREMENT-WEIGHT',crit('C2','Bad',-1,'Alpha=1, Beta=1')],['SBN-PROCUREMENT-SCORE',crit('C2','Bad',1,'Alpha=x, Beta=1')],['SBN-PROCUREMENT-STATUS',hand('H2','Desk two','Alpha',[ord('O2','PO-2','late','2026-12-01')])],['SBN-PROCUREMENT-ASOF',hand('H2','Desk two','Alpha',[ord('O2','PO-2','ordered','soon')])]];
 for(const [code,text] of wrong){const d=await draft(OK+text),r=await run(OK+text);assert.equal(sev(d,code),'error',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('no diagnostic judges a supplier, a price, a weight, a winner or a late order',async()=>{
 const r=await run(need('N1','Mixer')+alt('A1','Alpha')+alt('A2','Beta')+crit('C1','Price',1000,'Alpha=1000, Beta=0')+crit('C2','Time',0.01,'Alpha=0, Beta=1000')+hand('H1','Desk','Alpha',[ord('O1','PO-1','ordered','1999-01-01'),ord('O2','PO-2','cancelled','2999-12-31')]));
 assert.deepEqual(codes(r),[]);
});
test('every diagnostic code of the module is listed by the profile contract',async()=>{
 const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8')),listed=new Set(contracts['procurement.flow@1'].baseline_observed.diagnostics);
 const text=readFileSync('project/sbn/packages/profiles/src/procurement.ts','utf8'),used=new Set(text.match(/SBN-PROCUREMENT-[A-Z]+/g));
 for(const c of used)assert.ok(listed.has(c),c);for(const c of listed)assert.ok(used.has(c),c);
});
