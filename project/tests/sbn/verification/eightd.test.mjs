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
const eightd=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/eightd.js')));
const example=readFileSync('website/examples/basics/158-eightd-report.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='report'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('eightd.report@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const entry=(id,title,o={})=>`        element ${id} as object : ${title}\n${Object.keys(o).length?`            with\n${Object.entries(o).map(([k,v])=>`                metadata.x_eightd.${k} ${typeof v==='string'&&!['kind','verified'].includes(k)?JSON.stringify(v):v}\n`).join('')}`:''}`;
const disc=(id,d,status,...entries)=>`    element ${id} as container : ${id}\n${d||status?`        with\n${d?`            metadata.x_eightd.discipline ${d}\n`:''}${status?`            metadata.x_eightd.status ${status}\n`:''}`:''}${entries.join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview report as eightd.report@1\n    with\n        id "report"\n${parts.join('')}`;
const D=['d1','d2','d3','d4','d5','d6','d7','d8'];
// A report whose eight disciplines each hold one entry; `o` changes a discipline: {d4: {status:'done', entries:[...]}}.
const full=(o={},more=[])=>view(...D.map((d,i)=>{const c=o[d]??{};return disc(d.toUpperCase(),c.discipline??d,c.status,...(c.entries??[entry(d.toUpperCase()+'e','Entry '+(i+1),{kind:['member','fact','containment','fact','fact','fact','prevention','fact'][i]})]));}),...more);
const WORDS=['Team','Problem','Containment','Causes','Corrective actions','Fix and validate','Prevention','Closure'];

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example draws the eight names and descriptions, the summary, the cause count, the kinds and the verified words',async()=>{
 const t=(await scene(example,'report')).upsert.flatMap(texts);
 for(const s of [...WORDS,'D1','D8','3 of 8 disciplines done','1 of 2 causes verified','member','fact','containment','cause','action','prevention','verified','not verified','Owner: Dana','None written','Who is on the team','Review and close'])assert.ok(t.includes(s),s);
});
test('the eight panels are drawn in two rows of four, whatever order they are written in',async()=>{
 const text=view(...[...D].reverse().map((d,i)=>disc(d.toUpperCase(),d,'',entry(d.toUpperCase()+'e','Entry '+d,{kind:'fact'}))));
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 const xs=D.map(d=>at('Entry '+d).x),ys=D.map(d=>at('Entry '+d).y);
 assert.equal(new Set(xs.slice(0,4)).size,4);assert.deepEqual(xs.slice(0,4),xs.slice(4));assert.deepEqual([...xs.slice(0,4)].sort((a,b)=>a-b),xs.slice(0,4));
 assert.equal(new Set(ys.slice(0,4)).size,1);assert.equal(new Set(ys.slice(4)).size,1);assert.ok(ys[4]>ys[0]);
});
test('a discipline with no name is a warning while drafting and an error in a review; an unknown name is always an error',async()=>{
 const text=full({d3:{discipline:''}});
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft).filter(c=>c==='SBN-8D-DISCIPLINE').length>0,true);assert.equal(diagnostics(draft).find(d=>d.code==='SBN-8D-DISCIPLINE').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-8D-DISCIPLINE').severity,'error');
 const unknown=await verify(full({d3:{discipline:'d9'}}),'semantic');
 assert.equal(unknown.outcome,'invalid',JSON.stringify(unknown.diagnostics));assert.ok(codes(unknown).includes('SBN-8D-DISCIPLINE'));
});
test('two containers for the same discipline is the error SBN-8D-DISCIPLINE; both are drawn in the one panel',async()=>{
 const text=full({},[disc('Again','d2','',entry('X','Second problem entry',{kind:'fact'}))]);
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-8D-DISCIPLINE']);
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.equal(at('Entry 2').x,at('Second problem entry').x);assert.ok(at('Second problem entry').y>at('Entry 2').y);
});
test('an entry written outside any discipline is listed under the picture with the same code (a draft warning, a review error)',async()=>{
 const text=full({},['    element X as object : Loose entry\n']);
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-8D-DISCIPLINE']);assert.equal(review.outcome,'invalid');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('Loose entry (no discipline)')));
});
test('a discipline that is active or done with no entries is the warning SBN-8D-EMPTY; an open one is not',async()=>{
 for(const status of ['active','done']){
  const text=full({d2:{status,entries:[]},d1:{status:'done'}});
  const report=await verify(text);
  assert.equal(report.outcome,'valid');assert.ok(codes(report).includes('SBN-8D-EMPTY'),status);assert.equal(diagnostics(report).find(d=>d.code==='SBN-8D-EMPTY').severity,'warning');
 }
 const open=full({d2:{entries:[]}});assert.ok(!codes(await verify(open)).includes('SBN-8D-EMPTY'));
 assert.ok((await scene(open)).upsert.some(i=>texts(i).includes('None written')));
});
test('a later discipline done while an earlier one is not is the warning SBN-8D-ORDER',async()=>{
 const report=await verify(full({d3:{status:'done'}}));
 assert.equal(report.outcome,'valid');assert.ok(codes(report).includes('SBN-8D-ORDER'));assert.equal(diagnostics(report).find(d=>d.code==='SBN-8D-ORDER').severity,'warning');
 const ok=full({d1:{status:'done'},d2:{status:'done'},d3:{status:'done'}});assert.ok(!codes(await verify(ok)).includes('SBN-8D-ORDER'));
 assert.ok(!codes(await verify(full({d1:{status:'active'},d2:{status:'active'}}))).includes('SBN-8D-ORDER'));
});
const cause=(verified)=>entry('K','A cause',{kind:'cause',...(verified?{verified}:{})});
test('actions with no cause marked verified yes is the warning SBN-8D-CAUSE',async()=>{
 const withAction=v=>full({d4:{entries:[cause(v)]},d5:{entries:[entry('A','An action',{kind:'action'})]}});
 for(const v of [undefined,'no']){const r=await verify(withAction(v));assert.ok(codes(r).includes('SBN-8D-CAUSE'),String(v));assert.equal(diagnostics(r).find(d=>d.code==='SBN-8D-CAUSE').severity,'warning');}
 assert.ok(!codes(await verify(withAction('yes'))).includes('SBN-8D-CAUSE'));
 const noAction=full({d4:{entries:[cause('no')]},d5:{entries:[entry('A','Just a fact',{kind:'fact'})]}});assert.ok(!codes(await verify(noAction)).includes('SBN-8D-CAUSE'));
});
test('D6 done with no entry of kind validation is the warning SBN-8D-VALIDATION',async()=>{
 const done=o=>full({d1:{status:'done'},d2:{status:'done'},d3:{status:'done'},d4:{status:'done'},d5:{status:'done'},d6:{status:'done',entries:o}});
 const r=await verify(done([entry('V','Torque lowered',{kind:'action'})]));assert.ok(codes(r).includes('SBN-8D-VALIDATION'));assert.equal(diagnostics(r).find(d=>d.code==='SBN-8D-VALIDATION').severity,'warning');
 assert.ok(!codes(await verify(done([entry('V','A hundred units tested',{kind:'validation'})]))).includes('SBN-8D-VALIDATION'));
 assert.ok(!codes(await verify(full({d6:{status:'active',entries:[entry('V','Torque lowered',{kind:'action'})]}}))).includes('SBN-8D-VALIDATION'));
});
test('D1 with no entry of kind member is the warning SBN-8D-MEMBER',async()=>{
 const r=await verify(full({d1:{entries:[entry('M','Dana',{kind:'fact'})]}}));assert.ok(codes(r).includes('SBN-8D-MEMBER'));assert.equal(diagnostics(r).find(d=>d.code==='SBN-8D-MEMBER').severity,'warning');
 assert.ok(!codes(await verify(full())).includes('SBN-8D-MEMBER'));
});
test('a clean report has no diagnostic; a status, kind or verified outside the lists is an error of the schema',async()=>{
 assert.deepEqual(codes(await verify(full({d4:{entries:[cause('yes')]}}))),[]);
 for(const bad of [full({d1:{status:'sideways'}}),full({d1:{entries:[entry('M','Dana',{kind:'person'})]}}),full({d4:{entries:[entry('K','A cause',{kind:'cause',verified:'maybe'})]}})]){const r=await verify(bad,'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(r.diagnostics));}
});
test('the summary counts the disciplines done and D4 counts the verified causes; verified is read on causes only',async()=>{
 const text=full({d1:{status:'done'},d2:{status:'done'},d4:{entries:[cause('yes'),entry('K2','Another cause',{kind:'cause',verified:'no'}),entry('K3','A third cause',{kind:'cause'}),entry('F','A fact',{kind:'fact',verified:'yes'})]}});
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('2 of 8 disciplines done'));assert.ok(t.includes('1 of 3 causes verified'));assert.equal(t.filter(s=>s==='verified').length,1);assert.equal(t.filter(s=>s==='not verified').length,2);
 assert.ok(!(await scene(full())).upsert.flatMap(texts).some(s=>s.includes('causes verified')),'no count when D4 has no cause');
 assert.ok((await scene(full())).upsert.flatMap(texts).includes('0 of 8 disciplines done'));
});
test('the placing is by the order written; the status is read from the first container of a discipline',()=>{
 const {computeEightd,EIGHTD_DISCIPLINES,eightdName,eightdDescription,eightdDoneText,eightdCauseText}=eightd;
 assert.deepEqual([...EIGHTD_DISCIPLINES],D);assert.deepEqual(D.map(d=>eightdName(d)),WORDS);assert.equal(eightdDescription('d4'),'Why it happened');
 assert.equal(eightdDoneText(3),'3 of 8 disciplines done');assert.equal(eightdCauseText(1,1),'1 of 1 cause verified');assert.equal(eightdCauseText(0,2),'0 of 2 causes verified');
 const r=computeEightd([{key:'c1',title:'x',discipline:'d2',status:'done',members:['b','a']},{key:'c2',title:'y',discipline:' d1 ',members:['c']},{key:'c3',title:'z',discipline:'d2',status:'open',members:[]}],[{key:'a',title:'A',kind:'cause',verified:'yes'},{key:'b',title:'B',note:' n ',kind:'fact',verified:'yes'},{key:'c',title:'C',kind:'member'},{key:'d',title:'D'}]);
 assert.deepEqual(r.disciplines.map(p=>p.entries.map(e=>e.key)),[['c'],['b','a'],[],[],[],[],[],[]]);
 assert.equal(r.disciplines[1].status,'done');assert.equal(r.disciplines[1].entries[0].note,'n');assert.equal(r.disciplines[1].entries[0].verified,false);assert.equal(r.disciplines[1].entries[1].verified,true);
 assert.deepEqual(r.unplaced.map(e=>e.key),['d']);assert.equal(r.done,1);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-8D-DISCIPLINE','SBN-8D-DISCIPLINE','SBN-8D-ORDER']);
});
