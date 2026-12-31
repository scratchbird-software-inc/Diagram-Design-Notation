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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/rrp.js')));
const example=readFileSync('website/examples/basics/193-risk-response-plan.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('rrp.plan@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_rrp.${k} ${val(v)}`);
const plan=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta({kind:'plan',...m}).map(l=>'            '+l).join('\n')}\n`;
const OPT={rrp_plan:'Payments',rrp_levels:'low; medium; high; severe'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as rrp.plan@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const row=(id,m={})=>plan(id,'Risk '+id,{id,response:'mitigate',owner:'Ana',trigger:'It happens',actions:'Do it; Check it',before:'high',after:'medium',status:'active',...m});

test('the example verifies with no diagnostic at review level and draws the band, the ladder names, the table, the Change words and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'payments-plan');
 for(const s of ['Payments and orders: responses for the second quarter','low','severe','No.','Risk','Response','Owner','Trigger','Actions','Before','After','Change','Accepted by','Evidence','Status','R-01','mitigate','avoid','transfer','accept','escalate','lower','same','planned','active','closed','7 plans: 3 mitigate, 1 avoid, 1 transfer, 1 accept, 1 escalate; 4 lower, 3 same'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.includes('•'));
});
test('the levels and the actions are split at every semicolon, trimmed, empty items dropped; the assessments match ignoring capitals and spaces',()=>{
 assert.deepEqual(q.rrpList(' a; B ;;c; '),['a','B','c']);assert.deepEqual(q.rrpList(''),[]);assert.deepEqual(q.rrpList(5),[]);
 const r=q.computeRrp([{key:'x',title:'X',id:'1',response:'accept',accepted_by:'Ana',trigger:'t',before:'  HIGH ',after:'Low'}],'p','Low; medium; high');
 assert.equal(r.rows[0].change,'lower');assert.equal(r.rows[0].beforeLevel,2);assert.deepEqual(r.issues,[]);
});
test('the Change words and the caption: counts in a fixed order, zeros left out, singular form, nothing for a missing or unrecognised assessment',()=>{
 const run=(...s)=>q.computeRrp(s.map((x,i)=>({key:'k'+i,title:'T',id:'i'+i,response:x[0],trigger:'t',accepted_by:'a',before:x[1],after:x[2]})),'p','low; mid; high');
 const cap=r=>q.rrpCaption(r);
 assert.equal(cap(run(['escalate','low','high'],['mitigate','mid','mid'],['avoid','high','low'],['transfer','low','mid'],['accept','Mid',undefined],['mitigate','zzz','mid'])),'6 plans: 2 mitigate, 1 avoid, 1 transfer, 1 accept, 1 escalate; 1 lower, 1 same, 2 higher');
 assert.equal(cap(run(['mitigate','high','low'])),'1 plan: 1 mitigate; 1 lower');assert.equal(cap(run([undefined,'low',undefined])),'1 plan');assert.equal(cap(run()),'0 plans');
 assert.deepEqual(['lower','same','higher',''],['high,low','mid,mid','low,high','low,'].map(p=>{const [b,a]=p.split(',');return run(['mitigate',b,a||undefined]).rows[0].change;}));
});
test('SBN-RRP-PLAN is a warning while drafting and an error in a review',async()=>{
 const text=view({rrp_levels:OPT.rrp_levels},row('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-RRP-PLAN']);assert.equal(severity(d,'SBN-RRP-PLAN'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RRP-PLAN'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A')),'review')),[]);
});
test('SBN-RRP-LEVELS: none is a warning while drafting and an error in a review; one name or a repeated name is an error',async()=>{
 const text=view({rrp_plan:'P'},row('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.ok(codes(d).includes('SBN-RRP-LEVELS'));assert.equal(severity(d,'SBN-RRP-LEVELS'),'warning');assert.equal(severity(r,'SBN-RRP-LEVELS'),'error');
 for(const lv of ['only one','low; Low','a; b; a','one; ; one']){const x=await verify(view({rrp_plan:'P',rrp_levels:lv},plan('A','S',{id:'A',response:'accept',accepted_by:'x',trigger:'t'})),'semantic');assert.equal(x.outcome,'invalid',lv);assert.ok(codes(x).includes('SBN-RRP-LEVELS'),lv);}
});
test('SBN-RRP-RESPONSE: an unknown word is an error; a missing response is a warning while drafting and an error in a review; the five words are accepted',async()=>{
 const bad=await verify(view(OPT,row('A',{response:'ignore'})),'semantic');assert.equal(bad.outcome,'invalid');assert.deepEqual(codes(bad),['SBN-RRP-RESPONSE']);
 const text=view(OPT,row('A',{response:undefined}));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-RRP-RESPONSE']);assert.equal(severity(d,'SBN-RRP-RESPONSE'),'warning');assert.equal(severity(r,'SBN-RRP-RESPONSE'),'error');
 for(const w of ['avoid','mitigate','transfer','escalate'])assert.deepEqual(codes(await verify(view(OPT,row('A',{response:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{response:'accept',accepted_by:'Ben'})),'review')),[]);
});
test('SBN-RRP-STATE: an assessment that is not a level is an error (shown as written); a missing one is a warning; matching ignores capitals and spaces',async()=>{
 const text=view(OPT,row('A',{before:'huge'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-RRP-STATE']);
 const t=await all(text);assert.ok(t.includes('huge'));assert.ok(!t.some(x=>x==='lower'||x==='higher'||x==='same'));
 const miss=await verify(view(OPT,row('A',{after:undefined})),'review');
 assert.equal(miss.outcome,'valid');assert.deepEqual(codes(miss),['SBN-RRP-STATE']);assert.equal(severity(miss,'SBN-RRP-STATE'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,row('A',{before:'HIGH',after:'  Medium '})),'review')),[]);
});
test('SBN-RRP-KIND and SBN-RRP-STATUS: an unknown word is an error; a missing kind is accepted and a missing status is allowed',async()=>{
 const k=await verify(view(OPT,row('A',{kind:'register'})),'semantic');assert.equal(k.outcome,'invalid');assert.deepEqual(codes(k),['SBN-RRP-KIND']);
 const s=await verify(view(OPT,row('A',{status:'done'})),'semantic');assert.equal(s.outcome,'invalid');assert.deepEqual(codes(s),['SBN-RRP-STATUS']);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined,status:undefined})),'review')),[]);
 for(const w of ['planned','active'])assert.deepEqual(codes(await verify(view(OPT,row('A',{status:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{status:'closed',evidence:'Report'})),'review')),[]);
});
test('SBN-RRP-ACCEPT, OWNER, TRIGGER, HIGHER and CLOSED are warnings with the words of the brief',async()=>{
 const one=async m=>{const r=await verify(view(OPT,row('A',m)),'review');assert.equal(r.outcome,'valid');return r;};
 let r=await one({response:'accept'});assert.deepEqual(codes(r),['SBN-RRP-ACCEPT']);assert.ok(r.diagnostics.some(d=>d.message.includes('Residual risk accepted by no named person')));
 r=await one({owner:undefined});assert.deepEqual(codes(r),['SBN-RRP-OWNER']);
 assert.deepEqual(codes(await one({owner:undefined,actions:undefined})),[]);
 r=await one({trigger:undefined});assert.deepEqual(codes(r),['SBN-RRP-TRIGGER']);
 r=await one({before:'low',after:'high'});assert.deepEqual(codes(r),['SBN-RRP-HIGHER']);assert.ok(r.diagnostics.some(d=>d.message.includes('Residual assessment above the starting assessment')));
 r=await one({status:'closed'});assert.deepEqual(codes(r),['SBN-RRP-CLOSED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Closed without follow-up evidence')));
 r=await one({response:'mitigate',accepted_by:'Someone'});assert.deepEqual(codes(r),[]);
});
test('SBN-RRP-DUPLICATE and SBN-RRP-EMPTY are warnings; no diagnostic about the number of plans',async()=>{
 const r=await verify(view(OPT,row('A',{id:'R-1'}),row('B',{id:' r-1 '})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-RRP-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-RRP-EMPTY']);
 const many=Array.from({length:30},(_,i)=>row('O'+i,{id:'R-'+i}));
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn, each action on its own line with a bullet, and no score, percentage or adequacy statement appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,rrp_note:'A note, as written.'},row('A',{trigger:long,evidence:long,note:'Row note',actions:'First action; Second action'})));
 for(const s of ['A note, as written.','Row note','Risk A','First action','Second action'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x==='•').length,2);
 assert.equal(t.filter(x=>x.startsWith('word word')).length>=2,true);
 assert.ok(!t.some(x=>/%|score|adequate|approved|complete/i.test(x)));
});
