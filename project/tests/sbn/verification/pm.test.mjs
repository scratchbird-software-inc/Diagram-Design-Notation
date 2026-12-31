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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pm.js')));
const example=readFileSync('website/examples/basics/194-postmortem.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('pm.record@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_pm.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const ev=(id,m={})=>entry(id,'Event '+id,{kind:'event',time:'09:00',source:'Log',...m});
const fa=(id,m={})=>entry(id,'Factor '+id,{kind:'factor',evidence:'Report',...m});
const ac=(id,m={})=>entry(id,'Action '+id,{kind:'action',owner:'Ana',due:'May',status:'open',addresses:'Factor F',...m});
const OPT={pm_title:'Checkout outage'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as pm.record@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,ev('E'),fa('F'),ac('A'),...extra);

test('the example verifies with no diagnostic at review level and draws the band, the sections, the numbers, the Addresses cells, the chips and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'checkout-postmortem');
 for(const s of ['Checkout outage of 3 May','INC-2041, 3 May, 09:12 to 11:40','Summary','Impact','Timeline','Contributing factors','Follow-up actions','09:12','Source: Support queue','F1','F4','A1','A5','No.','Action','Owner','Due','Addresses','Status','Evidence','open','in progress','done','dropped','Evidence: Alarm settings show a 10 minute wait before paging.','6 events, 4 factors, 5 actions: 2 open, 1 in progress, 1 done, 1 dropped'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('the lists are split at every semicolon, trimmed, empty items dropped; the match ignores capitals and spaces at both ends',()=>{
 assert.deepEqual(q.pmList(' a; B ;;c; '),['a','B','c']);assert.deepEqual(q.pmList(''),[]);assert.deepEqual(q.pmList(5),[]);
 const r=q.computePm([{key:'f1',title:'Late alarm',kind:'factor',evidence:'e'},{key:'f2',title:'No test',kind:'factor',evidence:'e'},{key:'a1',title:'Fix',kind:'action',owner:'o',addresses:' NO TEST ;late alarm; nothing here'}],'T');
 assert.deepEqual(r.actions[0].addresses,[1,2]);assert.deepEqual(r.issues.map(i=>i.code),['SBN-PM-ADDRESS']);
 const dup=q.computePm([{key:'f1',title:'Same',kind:'factor',evidence:'e'},{key:'f2',title:' same ',kind:'factor',evidence:'e'},{key:'a1',title:'Fix',kind:'action',owner:'o',addresses:'SAME; same'}],'T');
 assert.deepEqual(dup.actions[0].addresses,[1]);assert.deepEqual(dup.issues.map(i=>i.code).sort(),['SBN-PM-DUPLICATE','SBN-PM-UNADDRESSED']);
});
test('the caption: three counts always written, singular for 1, zero status counts left out, nothing after the colon without a status word',()=>{
 const cap=(...s)=>q.pmCaption(q.computePm(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),'T'));
 assert.equal(cap({kind:'event',time:'1'},{kind:'factor',evidence:'e'},{kind:'action',owner:'o',status:'open',addresses:'T1'}),'1 event, 1 factor, 1 action: 1 open');
 assert.equal(cap({kind:'action',owner:'o'},{kind:'action',owner:'o',status:'in progress'},{kind:'action',owner:'o',status:'finished'}),'0 events, 0 factors, 3 actions: 1 in progress');
 assert.equal(cap(),'0 events, 0 factors, 0 actions');
 assert.equal(cap({kind:'action',owner:'o',status:'done',evidence:'e'},{kind:'action',owner:'o',status:'dropped'},{kind:'action',owner:'o',status:'open'},{kind:'action',owner:'o',status:'open'}),'0 events, 0 factors, 4 actions: 2 open, 1 done, 1 dropped');
});
test('SBN-PM-TITLE is a warning while drafting and an error in a review',async()=>{
 const text=view({},ev('E'),fa('F'),ac('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-PM-TITLE']);assert.equal(severity(d,'SBN-PM-TITLE'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-PM-TITLE'),'error');
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-PM-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=view(OPT,ev('E'),entry('X','Something',{time:'09:00'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-PM-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-PM-KIND'),'error');
 const bad=view(OPT,ev('E'),entry('X','Something',{time:'09:00',kind:'cause'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-PM-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-PM-STATUS: an unknown word (also Done with a capital) is an error; a missing status is allowed; the four words are accepted',async()=>{
 for(const w of ['finished','Done','in-progress']){const r=await verify(base(ac('B',{status:w,addresses:'Factor F'})),'semantic');assert.equal(r.outcome,'invalid',w);assert.deepEqual(codes(r),['SBN-PM-STATUS'],w);}
 assert.deepEqual(codes(await verify(view(OPT,ev('E'),fa('F'),ac('A',{status:undefined})),'review')),[]);
 for(const w of ['open','in progress','dropped'])assert.deepEqual(codes(await verify(view(OPT,ev('E'),fa('F'),ac('A',{status:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(view(OPT,ev('E'),fa('F'),ac('A',{status:'done',evidence:'Plan'})),'review')),[]);
});
test('SBN-PM-ADDRESS: an item that matches no factor is an error and its text is never drawn in the Addresses cell; a case difference matches',async()=>{
 const bad=await verify(view(OPT,ev('E'),fa('F'),ac('A',{addresses:'Factor F; Nobody wrote this'})),'semantic');
 assert.equal(bad.outcome,'invalid');assert.deepEqual(codes(bad),['SBN-PM-ADDRESS']);
 const t=await all(view(OPT,ev('E'),fa('F'),ac('A',{addresses:'Factor F; Nobody wrote this'})));
 assert.ok(t.includes('F1'));assert.ok(!t.some(x=>x.includes('Nobody wrote this')));
 assert.deepEqual(codes(await verify(view(OPT,ev('E'),fa('F'),ac('A',{addresses:'  FACTOR f '})),'review')),[]);
});
test('SBN-PM-UNADDRESSED, ACTION, DONE, EVIDENCE and TIME are warnings with the words of the brief',async()=>{
 const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid');return r;};
 let r=await one(view(OPT,ev('E'),fa('F'),fa('G'),ac('A')));assert.deepEqual(codes(r),['SBN-PM-UNADDRESSED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Factor with no follow-up action')));
 r=await one(view(OPT,ev('E'),fa('F'),ac('A',{addresses:undefined})));assert.deepEqual(codes(r).filter(c=>c==='SBN-PM-ACTION'),['SBN-PM-ACTION']);
 r=await one(view(OPT,ev('E'),fa('F'),ac('A',{owner:undefined})));assert.deepEqual(codes(r),['SBN-PM-ACTION']);
 r=await one(view(OPT,ev('E'),fa('F'),ac('A',{status:'done'})));assert.deepEqual(codes(r),['SBN-PM-DONE']);assert.ok(r.diagnostics.some(d=>d.message.includes('Done without follow-up evidence')));
 r=await one(view(OPT,ev('E'),fa('F',{evidence:undefined}),ac('A')));assert.deepEqual(codes(r),['SBN-PM-EVIDENCE']);
 r=await one(view(OPT,ev('E',{time:undefined}),fa('F'),ac('A')));assert.deepEqual(codes(r),['SBN-PM-TIME']);
});
test('SBN-PM-DUPLICATE and SBN-PM-EMPTY are warnings; no diagnostic about the number of entries or about words in free text',async()=>{
 let r=await verify(view(OPT,ev('E'),entry('F1','Same',{kind:'factor',evidence:'e'}),entry('F2',' SAME',{kind:'factor',evidence:'e'}),ac('A',{addresses:'same'})),'review');
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r).sort(),['SBN-PM-DUPLICATE','SBN-PM-UNADDRESSED']);
 r=await verify(view(OPT,ev('E'),fa('F'),entry('A1','Same',{kind:'action',owner:'o',addresses:'Factor F'}),entry('A2','same ',{kind:'action',owner:'o',addresses:'Factor F'})),'review');
 assert.deepEqual(codes(r),['SBN-PM-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-PM-EMPTY']);
 const many=[...Array.from({length:40},(_,i)=>ev('E'+i)),fa('F'),...Array.from({length:30},(_,i)=>ac('A'+i))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
 const words=await verify(base(entry('G','The root cause was a careless person to blame',{kind:'factor',evidence:'It will never happen again'}),),'review');
 assert.deepEqual(codes(words),['SBN-PM-UNADDRESSED']);
});
test('all authored text is drawn, a section with no entries says none written, and no cause, score, percentage or recurrence statement appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,pm_incident:'INC-1',pm_summary:'A summary.',pm_impact:'All shoppers.',pm_note:'A note, as written.'},ev('E',{note:'Event note',source:long}),fa('F',{category:'Process',evidence:long,note:'Factor note'}),ac('A',{note:'Action note',evidence:long})));
 for(const s of ['INC-1','A summary.','All shoppers.','A note, as written.','Event note','Factor note','Action note','Process'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=3);
 assert.ok(!t.includes('none written'));
 const none=await all(view(OPT,fa('F')));assert.equal(none.filter(x=>x==='none written').length,2);
 assert.ok(!t.some(x=>/%|score|root cause|blame|prevent|recur/i.test(x)));
});
