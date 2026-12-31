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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/chg.js')));
const example=readFileSync('website/examples/basics/197-change-log.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('chg.log@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_chg.${k} ${val(v)}`);
const chg=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta({kind:'change',...m}).map(l=>'            '+l).join('\n')}\n`;
const OPT={chg_log:'Week 51'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as chg.log@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const row=(id,m={})=>chg(id,'Change '+id,{id,type:'standard',affected:'Server A',plan:'Do it',criteria:'Tested; Safe',met:'tested',approvals:'Ana: approved',status:'proposed',...m});
const late=(id,m={})=>row(id,{status:'implemented',outcome:'successful',...m});
test('the example verifies with no diagnostic at review level and draws the band, the table, the tallies, the chips and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'production-changes');
 for(const s of ['Production changes, week 51','No.','Change','Type','Affected','Plan','Review criteria','Approval records','Status','Outcome','CHG-201','Dana Okoye','approved','rejected','deferred','successful','partial','rolled back','3 of 3','1 of 2','0 of 1','7 changes: proposed 1, approved 1, scheduled 1, implemented 1, closed 2, cancelled 1'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(!t.some(x=>/%|percent|authori|success rate|risk/i.test(x)));
});
test('lists are split at every semicolon and trimmed; criteria match met items ignoring capitals and end spaces; the tally counts matched criteria; approvals split at the last colon',()=>{
 const run=m=>q.computeChg([{key:'x',title:'X',id:'1',...m}],'L').rows[0];
 let r=run({criteria:' Form ; Approval;;Date ',met:' form;DATE; Extra ; ',affected:' A ;; B '});
 assert.deepEqual(r.criteria,[{text:'Form',met:true},{text:'Approval',met:false},{text:'Date',met:true}]);
 assert.deepEqual(r.extras,['Extra']);assert.equal(r.met,2);assert.deepEqual(r.affected,['A','B']);
 r=run({criteria:'a b',met:'a  b'});assert.equal(r.met,0,'inner spaces count');
 r=run({approvals:'Dana: Ops: approved; no colon here; :approved; Ana:; Sam: Approved; Lee : deferred '}).approvals;
 assert.deepEqual(r.map(a=>[a.who,a.decision,a.parsed,a.known]),[['Dana: Ops','approved',true,true],['','',false,false],['','approved',false,false],['Ana','',false,false],['Sam','Approved',true,false],['Lee','deferred',true,true]]);
});
test('the caption: one count for each status in the fixed order, zeros left out, singular form, unknown or missing status only in the first number',()=>{
 const run=(...s)=>q.computeChg(s.map((x,i)=>({key:'k'+i,title:'T',id:'i'+i,status:x})),'L');
 assert.equal(q.chgCaption(run('closed','proposed','closed','scheduled','zzz',undefined,'Closed')),'7 changes: proposed 1, scheduled 1, closed 2');
 assert.equal(q.chgCaption(run('cancelled')),'1 change: cancelled 1');assert.equal(q.chgCaption(run(undefined)),'1 change');assert.equal(q.chgCaption(run()),'0 changes');
 assert.equal(q.chgCaption(run('proposed','approved','scheduled','implemented','closed','cancelled')),'6 changes: proposed 1, approved 1, scheduled 1, implemented 1, closed 1, cancelled 1');
});
test('SBN-CHG-LOG is a warning while drafting and an error in a review',async()=>{
 const text=view({},row('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-CHG-LOG']);assert.equal(severity(d,'SBN-CHG-LOG'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-CHG-LOG'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A')),'review')),[]);
});
test('SBN-CHG-KIND: an unknown word is an error; a missing kind is accepted',async()=>{
 const k=await verify(view(OPT,row('A',{kind:'ticket'})),'semantic');assert.equal(k.outcome,'invalid');assert.deepEqual(codes(k),['SBN-CHG-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined})),'review')),[]);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined})),'semantic')),[]);
});
test('SBN-CHG-STATUS and SBN-CHG-OUTCOME: an unknown word is an error and is drawn as written; a missing word is allowed',async()=>{
 const s=await verify(view(OPT,row('A',{status:'Done'})),'semantic');assert.equal(s.outcome,'invalid');assert.deepEqual(codes(s),['SBN-CHG-STATUS']);
 assert.ok((await all(view(OPT,row('A',{status:'Done'})))).includes('Done'));
 const o=await verify(view(OPT,late('A',{outcome:'great'})),'semantic');assert.equal(o.outcome,'invalid');assert.deepEqual(codes(o),['SBN-CHG-OUTCOME']);
 assert.ok((await all(view(OPT,late('A',{outcome:'great'})))).includes('great'));
 assert.deepEqual(codes(await verify(view(OPT,row('A',{status:undefined,approvals:undefined})),'review')),[]);
 assert.deepEqual(codes(await verify(view(OPT,late('A',{outcome:'rolled back'}),late('B',{outcome:'partial'}),late('C',{outcome:'failed'})),'review')),[]);
});
test('SBN-CHG-APPROVAL: a record with no colon, no Who or no decision, and a decision that is not one of the three words, are errors; every record is drawn as written',async()=>{
 for(const a of ['Ana approved',':approved','Ana:','Ana: ok','Ana: Approved']){
  const r=await verify(view(OPT,row('A',{approvals:a})),'semantic');assert.equal(r.outcome,'invalid',a);assert.deepEqual(codes(r),['SBN-CHG-APPROVAL'],a);
  assert.ok((await all(view(OPT,row('A',{approvals:a})))).some(x=>a.includes(x.trim())||x.includes(a.split(':')[0].trim())),a);
 }
 assert.deepEqual(codes(await verify(view(OPT,row('A',{approvals:'Dana: Ops: deferred; Ana: rejected'})),'review')),[]);
 assert.ok((await all(view(OPT,row('A',{approvals:'Dana: Ops: deferred'})))).includes('Dana: Ops'));
});
test('SBN-CHG-MET, NOAPPROVAL, REJECTED, OUTCOMEEARLY, CLOSED, PLAN, AFFECTED, DUPLICATE and EMPTY are warnings with the words of the brief',async()=>{
 const one=async(text,...want)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),want);return r;};
 await one(view(OPT,row('A',{met:'tested; Other'})),'SBN-CHG-MET');
 let r=await one(view(OPT,late('A',{approvals:undefined})),'SBN-CHG-NOAPPROVAL');assert.ok(r.diagnostics.some(d=>d.message.includes('no recorded approval')));
 for(const s of ['scheduled','implemented','closed'])await one(view(OPT,row('A',{status:s,approvals:'Ana: deferred',outcome:s==='scheduled'?undefined:'successful'})),'SBN-CHG-NOAPPROVAL');
 for(const s of ['proposed','approved','cancelled'])await one(view(OPT,row('A',{status:s,approvals:undefined})));
 await one(view(OPT,late('A',{approvals:'Ana: approved; Bo: rejected'})),'SBN-CHG-REJECTED');
 await one(view(OPT,row('A',{status:'proposed',approvals:'Bo: rejected'})));
 for(const s of ['proposed','approved','scheduled','cancelled'])await one(view(OPT,row('A',{status:s,outcome:'failed'})),'SBN-CHG-OUTCOMEEARLY');
 await one(view(OPT,row('A',{status:'closed'})),'SBN-CHG-CLOSED');
 await one(view(OPT,late('A',{plan:undefined})),'SBN-CHG-PLAN');
 await one(view(OPT,late('A',{affected:undefined})),'SBN-CHG-AFFECTED');
 r=await verify(view(OPT,row('A',{id:'C-1'}),row('B',{id:' c-1 '})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CHG-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-CHG-EMPTY']);
 const many=Array.from({length:30},(_,i)=>row('O'+i,{id:'C-'+i}));
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn, the not-in-criteria line is written, and no percentage, authorisation or success-rate statement appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,chg_note:'A note, as written.'},row('A',{result:long,outcome:'partial',status:'implemented',plan:long,type:long,note:'Row note',criteria:'First item; Second item',met:'First item; Third item',approvals:'Ana: approved',affected:'Alpha; Beta'})));
 for(const s of ['A note, as written.','Row note','Change A','First item','Second item','1 of 2','Alpha','Beta','Ana','approved','partial','implemented'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.join(' ').includes('Third item (not in criteria)'));
 assert.equal(t.filter(x=>x.startsWith('word word')).length>=3,true);
 assert.ok(!t.some(x=>/%|percent|authori|success rate|risk|calendar/i.test(x)));
});
