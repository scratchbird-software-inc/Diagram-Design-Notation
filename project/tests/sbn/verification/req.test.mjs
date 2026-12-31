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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/req.js')));
const example=readFileSync('website/examples/basics/195-request-management.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('req.board@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_req.${k} ${val(v)}`);
const req=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta({kind:'request',...m}).map(l=>'            '+l).join('\n')}\n`;
const OPT={req_board:'IT requests',req_stages:'received; information needed; in progress; fulfilled'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as req.board@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const row=(id,m={})=>req(id,'Request '+id,{id,requester:'Maya',owner:'Ravi',needs:'Form; Approval',provided:'Form; Approval',stage:'in progress',...m});

test('the example verifies with no diagnostic at review level and draws the band, the stage names, the table, the tallies and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'it-requests');
 for(const s of ['IT requests, week 12','received','fulfilled','No.','Request','Requester','Owner','Information','Progress','Evidence','REQ-101','Start date','Desk location','2 of 3','1 of 2','2 of 2','6 requests: received 1, information needed 2, in progress 2, fulfilled 1'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>/^\d of \d$/.test(x)).length,5,'the request with no needs has no tally');
});
test('the lists are split at every semicolon, trimmed, empty items dropped; items match ignoring capitals and spaces at both ends; the tally counts matched needs',()=>{
 const run=(m,stages='a; b; c')=>q.computeReq([{key:'x',title:'X',id:'1',owner:'o',...m}],'B',stages);
 let r=run({needs:' Form ; Approval;;Date ',provided:' form;DATE; Extra ; ',stage:' B '}).rows[0];
 assert.deepEqual(r.needs,[{text:'Form',provided:true},{text:'Approval',provided:false},{text:'Date',provided:true}]);
 assert.deepEqual(r.extras,['Extra']);assert.equal(r.provided,2);assert.equal(r.stageIndex,1);
 r=run({}).rows[0];assert.deepEqual(r.needs,[]);assert.equal(r.provided,0);assert.equal(r.stageIndex,-1);
 r=run({needs:'a b',provided:'a  b'}).rows[0];assert.equal(r.provided,0,'inner spaces count');
 assert.deepEqual(q.computeReq([],'B',' a;B ;;c').stages,['a','B','c']);
});
test('the caption: each stage name as written then its count, in the order of the stages, zeros left out, singular form, unknown stages only in the first number',()=>{
 const run=(...s)=>q.computeReq(s.map((x,i)=>({key:'k'+i,title:'T',id:'i'+i,owner:'o',stage:x})),'B','Received; In progress; Done');
 assert.equal(q.reqCaption(run('done','received','DONE',' in progress ','zzz',undefined)),'6 requests: Received 1, In progress 1, Done 2');
 assert.equal(q.reqCaption(run('Received')),'1 request: Received 1');assert.equal(q.reqCaption(run(undefined)),'1 request');assert.equal(q.reqCaption(run()),'0 requests');
});
test('SBN-REQ-BOARD is a warning while drafting and an error in a review',async()=>{
 const text=view({req_stages:OPT.req_stages},row('A'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-REQ-BOARD']);assert.equal(severity(d,'SBN-REQ-BOARD'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-REQ-BOARD'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A')),'review')),[]);
});
test('SBN-REQ-STAGES: none is a warning while drafting and an error in a review; one name or a repeated name is an error',async()=>{
 const text=view({req_board:'B'},row('A',{stage:undefined}));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.ok(codes(d).includes('SBN-REQ-STAGES'));assert.equal(severity(d,'SBN-REQ-STAGES'),'warning');assert.equal(severity(r,'SBN-REQ-STAGES'),'error');
 for(const s of ['only one','low; Low','a; b; a','one; ; one']){const x=await verify(view({req_board:'B',req_stages:s},row('A',{stage:undefined})),'semantic');assert.equal(x.outcome,'invalid',s);assert.ok(codes(x).includes('SBN-REQ-STAGES'),s);}
});
test('SBN-REQ-STAGE: a stage that is not one of the stages is an error (shown as written); a missing one is a warning; matching ignores capitals and spaces at both ends',async()=>{
 const text=view(OPT,row('A',{stage:'huge'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-REQ-STAGE']);
 assert.ok((await all(text)).includes('huge'));
 const miss=await verify(view(OPT,row('A',{stage:undefined})),'review');
 assert.equal(miss.outcome,'valid');assert.deepEqual(codes(miss),['SBN-REQ-STAGE']);assert.equal(severity(miss,'SBN-REQ-STAGE'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,row('A',{stage:'  IN PROGRESS '})),'review')),[]);
});
test('SBN-REQ-KIND: an unknown word is an error; a missing kind is accepted',async()=>{
 const k=await verify(view(OPT,row('A',{kind:'ticket'})),'semantic');assert.equal(k.outcome,'invalid');assert.deepEqual(codes(k),['SBN-REQ-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined})),'review')),[]);
 assert.deepEqual(codes(await verify(view(OPT,row('A',{kind:undefined})),'semantic')),[]);
});
test('SBN-REQ-PROVIDED, FULFILLED, OWNER, DUPLICATE and EMPTY are warnings with the words of the brief',async()=>{
 const one=async m=>{const r=await verify(view(OPT,row('A',m)),'review');assert.equal(r.outcome,'valid');return r;};
 let r=await one({provided:'Form; Approval; Badge'});assert.deepEqual(codes(r),['SBN-REQ-PROVIDED']);
 r=await one({stage:'fulfilled',provided:'Form',evidence:'Email'});assert.deepEqual(codes(r),['SBN-REQ-FULFILLED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Fulfilled with information outstanding')));
 r=await one({stage:'fulfilled'});assert.deepEqual(codes(r),['SBN-REQ-FULFILLED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Fulfilled without evidence')));
 r=await one({stage:'fulfilled',needs:undefined,provided:undefined,evidence:'Email'});assert.deepEqual(codes(r),[]);
 r=await one({stage:'received',provided:undefined});assert.deepEqual(codes(r),[]);
 r=await one({owner:undefined});assert.deepEqual(codes(r),['SBN-REQ-OWNER']);
 r=await verify(view(OPT,row('A',{id:'R-1'}),row('B',{id:' r-1 '})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-REQ-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-REQ-EMPTY']);
 const many=Array.from({length:30},(_,i)=>row('O'+i,{id:'R-'+i}));
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn, the not-in-needs line is written, and no percentage, service level or completion statement appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,req_note:'A note, as written.'},row('A',{evidence:long,requester:long,note:'Row note',needs:'First item; Second item',provided:'First item; Third item'})));
 for(const s of ['A note, as written.','Row note','Request A','First item','Second item','Third item (not in needs)','1 of 2'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x.startsWith('word word')).length>=2,true);
 assert.ok(!t.some(x=>/%|percent|service level|complete|overdue|due/i.test(x)));
});
