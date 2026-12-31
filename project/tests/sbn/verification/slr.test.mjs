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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/slr.js')));
const example=readFileSync('website/examples/basics/198-service-level-review.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('slr.review@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_slr.${k} ${val(v)}`);
const chg=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta({kind:'objective',...m}).map(l=>'            '+l).join('\n')}\n`;
const OPT={slr_review:'November 2026'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as slr.review@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const row=(id,m={})=>chg(id,'Objective '+id,{id,window:'Month',target:99.9,goal:'atleast',observed:99.95,unit:'%',...m});
const run=(m,review='R')=>q.computeSlr([{key:'x',title:'X',...m}],review).rows[0];
test('the example verifies with no diagnostic at review level and draws the band, the table, the observations, the chips, the margins and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'hosting-review');
 for(const s of ['Hosting service, November 2026','Agreement: Hosting agreement, schedule 2 (service levels)','No.','Objective','Window','Target','Observed','Gauge','Result','Margin','Note','SLO-1','>= 99.9 %','<= 800 ms','99.9491 %','computed from good / total','good 43178','total 43200','742 ms','met','missed','+0.0491 %','+0.12 %','-58 ms','-3.75 min','+4.5 %','0 nights','target 99.9','6 objectives: 5 met, 1 missed'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(!t.some(x=>/percent of objectives|score|penalt|credit|average|overall/i.test(x)));
});
test('the observation: observed, or good / total x 100 rounded to 12 significant digits; the unit of a computed observation is % unless one is written',()=>{
 let r=run({observed:42,target:40,goal:'atleast'});assert.equal(r.observation,42);assert.equal(r.computed,false);assert.equal(r.unit,'');
 r=run({good:43178,total:43200,target:99.9,goal:'atleast'});assert.equal(r.observation,99.9490740741);assert.equal(r.computed,true);assert.equal(r.unit,'%');assert.equal(r.good,43178);assert.equal(r.total,43200);
 assert.equal(run({good:1,total:3}).observation,33.3333333333);
 assert.equal(run({good:2,total:3,unit:'pct'}).unit,'pct');
 assert.equal(run({good:29.7,total:99}).observation,30);
 r=run({good:0,total:5});assert.equal(r.observation,0);
 for(const bad of [{observed:1,good:1},{observed:1,total:5},{observed:1,good:1,total:2},{good:1},{total:5},{good:-1,total:5},{good:1,total:0},{good:1,total:-2},{good:6,total:5},{observed:'high'},{good:'x',total:5},{good:1,total:'x'},{observed:Infinity},{observed:NaN}])assert.equal(run(bad).observation,undefined,JSON.stringify(bad));
});
test('the result: atleast needs the observation at least the target, atmost at most; exactly on the target is met; 12 significant digits decide; no result without target, goal or observation',()=>{
 const res=(g,t,o)=>run({goal:g,target:t,observed:o}).result;
 assert.equal(res('atleast',99.9,99.95),'met');assert.equal(res('atleast',99.9,99.9),'met');assert.equal(res('atleast',99.9,99.8),'missed');
 assert.equal(res('atmost',800,742),'met');assert.equal(res('atmost',800,800),'met');assert.equal(res('atmost',800,800.5),'missed');
 assert.equal(res('atmost',0.3,0.1+0.2),'met','0.1 + 0.2 is 0.30000000000000004; at 12 significant digits it equals 0.3');
 assert.equal(res('atleast',0.3,0.1+0.2),'met');
 assert.equal(res('atmost',0.3,0.3000001),'missed');
 assert.equal(res('atleast',100,99.99999999999),'met','99.99999999999 rounds to 100 at 12 significant digits');assert.equal(res('atleast',100,99.9999999999),'missed','99.9999999999 has 12 digits and is below 100');
});
test('the margin is observation minus target at 12 significant digits, signed, 0 when equal, at most 4 decimals',()=>{
 const m=(t,o)=>run({goal:'atleast',target:t,observed:o}).margin;
 assert.equal(m(99.9,99.95),0.05);assert.equal(m(0.3,0.1+0.2),0);assert.equal(m(800,742),-58);
 assert.equal(q.slrMargin(0.05),'+0.05');assert.equal(q.slrMargin(-58),'-58');assert.equal(q.slrMargin(0),'0');assert.equal(q.slrMargin(0.00001),'+0');assert.equal(q.slrMargin(-0.00004),'-0');assert.equal(q.slrMargin(1.23456789),'+1.2346');
});
test('no result when the target, the goal or the observation is missing; no margin without a target or an observation',()=>{
 for(const m of [{goal:'atleast',observed:1},{target:1,observed:1},{target:1,goal:'atleast'},{target:1,goal:'above',observed:2},{target:'x',goal:'atleast',observed:2}])assert.equal(run(m).result,'',JSON.stringify(m));
 assert.equal(run({target:1,goal:'atleast'}).margin,undefined);assert.equal(run({goal:'atleast',observed:3}).margin,undefined);assert.equal(run({target:1,observed:3}).margin,2);
});
test('the gauge range: min 0 and the nice maximum of the larger of target and observation; written ends win; an observation outside is off scale; min not below max is no range',()=>{
 let r=run({target:99.9,goal:'atleast',observed:99.5});assert.deepEqual(r.range,{min:0,max:100});assert.equal(r.off,'');
 r=run({target:800,goal:'atmost',observed:742});assert.deepEqual(r.range,{min:0,max:800});
 r=run({target:30,goal:'atleast',observed:30});assert.deepEqual(r.range,{min:0,max:30});
 r=run({target:0.5,goal:'atmost',observed:0.62});assert.deepEqual(r.range,{min:0,max:0.8});
 r=run({target:50,goal:'atleast',observed:120,max:100});assert.equal(r.off,'high');r=run({target:50,goal:'atleast',observed:-5});assert.equal(r.off,'low','the default minimum is 0');
 r=run({target:50,goal:'atleast',observed:-5,min:0,max:100});assert.equal(r.off,'low');
 r=run({target:50,observed:10,min:5,max:5});assert.equal(r.range,undefined);r=run({target:50,observed:10,min:70});assert.equal(r.range,undefined);
 r=run({target:99.9,observed:99.95,min:99,max:100});assert.deepEqual(r.range,{min:99,max:100});
});
test('the caption: n objectives, then the number met and missed, zero counts left out, singular form; an objective with no result is only in n',()=>{
 const caption=(...ms)=>q.slrCaption(q.computeSlr(ms.map((m,i)=>({key:'k'+i,title:'T',id:'i'+i,...m})),'R'));
 const met={goal:'atleast',target:1,observed:2},missed={goal:'atleast',target:3,observed:2};
 assert.equal(caption(met,missed,met,{}),'4 objectives: 2 met, 1 missed');assert.equal(caption(missed),'1 objective: 1 missed');assert.equal(caption(met,met),'2 objectives: 2 met');assert.equal(caption({}),'1 objective');assert.equal(caption(),'0 objectives');
});
test('SBN-SLR-REVIEW is a warning while drafting and an error in a review',async()=>{
 const text=view({},row('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-SLR-REVIEW']);assert.equal(severity(d,'SBN-SLR-REVIEW'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-SLR-REVIEW'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A')),'review')),[]);
});
test('SBN-SLR-KIND: an unknown word is an error; a missing kind is accepted',async()=>{
 const k=await verify(view(OPT,row('A',{kind:'ticket'})),'semantic');assert.equal(k.outcome,'invalid');assert.deepEqual(codes(k),['SBN-SLR-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined})),'review')),[]);
});
test('SBN-SLR-VALUE: a number that is not finite, a negative good and a total that is not above 0 are errors, and the text is drawn as written',async()=>{
 for(const m of [{target:'high'},{observed:'fast'},{good:'x',total:5,observed:undefined},{good:1,total:'x',observed:undefined},{min:'a'},{max:'b'},{good:-1,total:5,observed:undefined},{good:0,total:0,observed:undefined},{good:1,total:-5,observed:undefined}]){
  const r=await verify(view(OPT,row('A',m)),'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(m));assert.ok(codes(r).includes('SBN-SLR-VALUE'),JSON.stringify(m));
 }
 assert.ok((await all(view(OPT,row('A',{target:'high'})))).some(x=>x.includes('high')));
 assert.ok((await all(view(OPT,row('A',{observed:'fast'})))).some(x=>x.includes('fast')));
});
test('SBN-SLR-GOAL: an unknown goal is an error, a target with no goal is a warning',async()=>{
 const g=await verify(view(OPT,row('A',{goal:'above'})),'semantic');assert.equal(g.outcome,'invalid');assert.deepEqual(codes(g),['SBN-SLR-GOAL']);assert.equal(severity(g,'SBN-SLR-GOAL'),'error');
 const w=await verify(view(OPT,row('A',{goal:undefined})),'review');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-SLR-GOAL']);assert.equal(severity(w,'SBN-SLR-GOAL'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,row('A',{goal:'atmost'})),'review')),[]);
});
test('SBN-SLR-OBSERVATION: observed with good or total and only one of good and total are errors; a target with no observation is a warning',async()=>{
 for(const m of [{good:1,total:2},{good:1},{total:2},{observed:undefined,good:1}]){
  const r=await verify(view(OPT,row('A',m)),'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(m));assert.deepEqual(codes(r),['SBN-SLR-OBSERVATION'],JSON.stringify(m));
 }
 const w=await verify(view(OPT,row('A',{observed:undefined})),'review');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-SLR-OBSERVATION']);assert.equal(severity(w,'SBN-SLR-OBSERVATION'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,row('A',{observed:undefined,target:undefined,goal:undefined})),'review')),[]);
});
test('SBN-SLR-GOOD, RANGE, WINDOW, DUPLICATE and EMPTY with the words of the brief',async()=>{
 const one=async(text,sev,...want)=>{const r=await verify(text,'review');assert.equal(r.outcome,sev==='error'?'invalid':'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),want);return r;};
 await one(view(OPT,row('A',{observed:undefined,good:6,total:5})),'error','SBN-SLR-GOOD');
 await one(view(OPT,row('A',{observed:undefined,good:5,total:5})),'warning');
 await one(view(OPT,row('A',{min:10,max:10})),'error','SBN-SLR-RANGE');
 await one(view(OPT,row('A',{min:10,max:5})),'error','SBN-SLR-RANGE');
 await one(view(OPT,row('A',{min:99,max:100})),'warning');
 await one(view(OPT,row('A',{window:undefined})),'warning','SBN-SLR-WINDOW');
 let r=await verify(view(OPT,row('A',{id:'SLO-1'}),row('B',{id:' slo-1 '})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-SLR-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-SLR-EMPTY']);
 assert.deepEqual(codes(await verify(view(OPT,...Array.from({length:30},(_,i)=>row('O'+i,{id:'S-'+i}))),'review')),[]);
});
test('a written number or goal word that cannot be used is still drawn as written',async()=>{
 const drawn=async m=>(await all(view(OPT,row('A',m)))).join(' | ');
 let t=await drawn({observed:99.95,good:43178,total:43200});for(const s of ['99.95','good 43178','total 43200'])assert.ok(t.includes(s),s);assert.ok(!t.includes('computed from'));
 t=await drawn({observed:undefined,good:5});assert.ok(t.includes('good 5'));
 t=await drawn({observed:undefined,total:7});assert.ok(t.includes('total 7'));
 t=await drawn({observed:undefined,good:0,total:0});assert.ok(t.includes('good 0')&&t.includes('total 0'));
 t=await drawn({observed:undefined,good:6,total:5});assert.ok(t.includes('good 6')&&t.includes('total 5'));
 t=await drawn({observed:undefined,good:-3,total:5});assert.ok(t.includes('good -3')&&t.includes('total 5'));
 t=await drawn({observed:undefined,good:'many',total:5});assert.ok(t.includes('good many'));
 t=await drawn({goal:'above'});assert.ok(t.includes('above 99.9 %'));
 t=await drawn({goal:'AtLeast',target:800,unit:'ms'});assert.ok(t.includes('AtLeast'));
});
test('all authored text is drawn and no penalty, credit, score or average statement appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,slr_agreement:'The agreement, as written.',slr_note:'A note, as written.'},row('A',{service:long,measure:long,window:long,note:long,unit:'ms',observed:undefined,good:99,total:100})));
 for(const s of ['The agreement, as written.','A note, as written.','Objective A','99 ms','computed from good / total','good 99','total 100','1 objective: 1 missed'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x.startsWith('word word')||x.includes('word word')).length>=12,true);
 assert.ok(!t.some(x=>/percent|penalt|credit|score|average|overall|fee/i.test(x)));
});
