import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/cohort.js')));
const example=readFileSync('website/examples/basics/207-cohort-retention.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad=12)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_cohort.${k} ${val(v)}`).join('\n');
const per=(id,m)=>`        element ${id} as object\n            with\n${meta({kind:'period',...m},16)}\n`;
const coh=(id,title,m,...ps)=>`    element ${id} as container : ${title}\n        with\n${meta({kind:'cohort',...m})}\n${ps.join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as cohort.retention@1\n    with\n        id "v"\n${parts.join('')}`;
const run=(...parts)=>verify(view(...parts),'review');
const key=(s,i)=>({key:'k'+i,title:s.title??'T'+i,kind:s.kind,size:s.size,note:s.note,members:s.members??[]});
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('percent is count over size, a half rounded up',()=>{
 assert.deepEqual([[1,8],[1,3],[2,3],[0,5],[5,0],[130,120]].map(([n,s])=>q.cohortPercent(n,s)),[13,33,67,0,undefined,108]);
});
test('the caption is written as specified',()=>{assert.equal(q.cohortCaption(1,1),'1 cohort, 1 period');assert.equal(q.cohortCaption(0,0),'0 cohorts, 0 periods');assert.equal(q.cohortCaption(6,7),'6 cohorts, 7 periods');});
test('the all-cohorts row counts only cohorts that have the period written',()=>{
 const cs=[{key:'a',title:'Alpha',kind:'cohort',size:100,members:['a0','a1','a2']},{key:'b',title:'Beta',kind:'cohort',size:50,members:['b0','b1']},{key:'g',title:'Gamma',kind:'cohort',size:200,members:['g0']}];
 const ps=[['a0',0,100],['a1',1,60],['a2',2,40],['b0',0,50],['b1',1,30],['g0',0,200]].map(([k,p,c])=>({key:k,title:k,kind:'period',period:p,count:c,members:[]}));
 const r=q.computeCohort(cs,ps);
 assert.deepEqual(r.columns,[0,1,2]);
 assert.deepEqual(r.totals.map(t=>[t.count,t.size,t.percent]),[[350,350,100],[90,150,60],[40,100,40]]);
});
test('columns run from the smallest to the largest period written and an unwritten cell is blank',()=>{
 const r=q.computeCohort([{key:'a',title:'A',kind:'cohort',size:10,members:['x','y']}],[{key:'x',title:'x',kind:'period',period:2,count:5,members:[]},{key:'y',title:'y',kind:'period',period:4,count:1,members:[]}]);
 assert.deepEqual(r.columns,[2,3,4]);assert.equal(r.cohorts[0].cells.has(3),false);
});
test('each rule gives its code and severity',async()=>{
 const ok=coh('C','Jan',{size:10},per('P0',{period:0,count:10}));
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-COHORT-SIZE','error',coh('C','Jan',{},per('P0',{period:0,count:1}))],
  ['SBN-COHORT-SIZE','error',coh('C','Jan',{size:2.5},per('P0',{period:0,count:1}))],
  ['SBN-COHORT-SIZE','warning',coh('C','Jan',{size:0},per('P0',{period:0,count:0}))],
  ['SBN-COHORT-PERIOD','error',coh('C','Jan',{size:10},per('P0',{period:-1,count:1}))],
  ['SBN-COHORT-PERIOD','error',coh('C','Jan',{size:10},per('P0',{period:0,count:-1}))],
  ['SBN-COHORT-PERIOD','error',coh('C','Jan',{size:10},per('P0',{period:0}))],
  ['SBN-COHORT-OVER','warning',coh('C','Jan',{size:10},per('P0',{period:0,count:11}))],
  ['SBN-COHORT-DUPLICATE-PERIOD','error',coh('C','Jan',{size:10},per('P0',{period:0,count:1}),per('P1',{period:0,count:2}))],
  ['SBN-COHORT-DUPLICATE','warning',coh('C','Jan',{size:10},per('P0',{period:0,count:1}))+coh('D','Jan',{size:10},per('Q0',{period:0,count:1}))],
  ['SBN-COHORT-KIND','error',coh('C','Jan',{size:10,kind:'group'},per('P0',{period:0,count:1}))],
  ['SBN-COHORT-EMPTY','warning',coh('C','Jan',{size:10})],
 ];
 for(const [code,severity,text] of cases){const r=await run(text);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code);}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-COHORT-EMPTY'));
});
test('a period outside every cohort is reported',async()=>{
 const r=await run(coh('C','Jan',{size:10},per('P0',{period:0,count:1})),`    element Lost as object\n        with\n${meta({kind:'period',period:1,count:1})}\n`);
 assert.ok(codes(r).includes('SBN-COHORT-OUTSIDE'),JSON.stringify(r.diagnostics));
});
