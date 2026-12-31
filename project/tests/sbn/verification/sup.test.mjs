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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/sup.js')));
const example=readFileSync('website/examples/basics/199-supplier-collaboration.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('sup.record@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_sup.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const co=(id,m={})=>entry(id,'Commitment '+id,{kind:'commitment',id,party:'Buyer Co',due:'May',status:'open',agreed:'none',...m});
const is=(id,m={})=>entry(id,'Issue '+id,{kind:'issue',id,raised:'Supplier Ltd',commitment:'K1',status:'open',agreed:'none',...m});
const ha=(id,m={})=>entry(id,'Handoff '+id,{kind:'handoff',id,from:'Supplier Ltd',to:'Buyer Co',time:'9 May',commitment:'K1',agreed:'none',...m});
const OPT={sup_record:'Q2 supply',sup_buyer:'Buyer Co',sup_supplier:'Supplier Ltd'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as sup.record@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,co('K1'),is('Q1'),ha('H1'),...extra);

test('the example verifies with no diagnostic at review level and draws the band, the sections, the numbers, the chips, the Confirmed cells and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'packaging-supply');
 for(const s of ['Packaging supply, Q4 2026','Buyer','Supplier','Northfield Foods','Kestrel Packaging','Commitments','Issues','Handoffs','C1','C5','I1','I4','H1','H4','No.','Commitment','Party','Due','Status','Evidence','Confirmed','Raised by','Concerns','From','To','Time','accepted','delivered','disputed','resolved','withdrawn','B','S','both','C3 K3','5 commitments, 4 issues, 4 handoffs: open 2, delivered 1, accepted 1, disputed 1, issue open 2, issue resolved 1, issue withdrawn 1; 4 confirmed by both'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('the match ignores capital letters and spaces at both ends; the first commitment with the same id is matched',()=>{
 const r=q.computeSup([{key:'a',title:'A',kind:'commitment',id:'K-1',party:' BUYER co '},{key:'b',title:'B',kind:'commitment',id:' k-1 '},{key:'c',title:'C',kind:'issue',raised:'supplier ltd',commitment:' K-1'},{key:'d',title:'D',kind:'handoff',from:'x',to:'y',commitment:'nope'}],{record:'R',buyer:'Buyer Co',supplier:'Supplier Ltd'});
 assert.equal(r.issues[0].concern,'C1 K-1');assert.equal(r.handoffs[0].concern,'nope');
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-SUP-COMMITMENT','SBN-SUP-DUPLICATE','SBN-SUP-PARTY','SBN-SUP-PARTY']);
});
test('the ticks follow the agreed word and the caption counts are written as specified',()=>{
 const cap=(...s)=>q.supCaption(q.computeSup(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),{record:'R',buyer:'B',supplier:'S'}));
 const e=(agreed)=>q.computeSup([{key:'k',title:'T',kind:'commitment',id:'1',agreed}],{record:'R',buyer:'B',supplier:'S'}).commitments[0].ticks;
 assert.deepEqual(e('both'),[true,true]);assert.deepEqual(e('buyer'),[true,false]);assert.deepEqual(e('supplier'),[false,true]);assert.deepEqual(e('none'),[false,false]);assert.deepEqual(e('Both'),[false,false]);assert.deepEqual(e(undefined),[false,false]);
 assert.equal(cap(),'0 commitments, 0 issues, 0 handoffs: 0 confirmed by both');
 assert.equal(cap({kind:'commitment',id:'a',status:'open',agreed:'both'},{kind:'issue',id:'b',status:'open'},{kind:'handoff',agreed:'both'}),'1 commitment, 1 issue, 1 handoff: open 1, issue open 1; 2 confirmed by both');
 assert.equal(cap({kind:'commitment',id:'a',status:'later'},{kind:'issue',id:'b',status:'delivered'}),'1 commitment, 1 issue, 0 handoffs: 0 confirmed by both');
});
test('an element with an unknown or missing kind is not counted in the caption, not even in the entries confirmed by both',()=>{
 const r=q.computeSup([{key:'x',title:'X',kind:'payment',agreed:'both',status:'open'},{key:'y',title:'Y',agreed:'both'},{key:'z',title:'Z',kind:'commitment',id:'1',agreed:'both'}],{record:'R',buyer:'B',supplier:'S'});
 assert.equal(r.both,1);assert.equal(q.supCaption(r),'1 commitment, 0 issues, 0 handoffs: 1 confirmed by both');assert.equal(r.others.length,2);
});
test('SBN-SUP-RECORD is a warning while drafting and an error in a review, for the record name and for each party',async()=>{
 for(const o of [{sup_buyer:'Buyer Co',sup_supplier:'Supplier Ltd'},{sup_record:'R',sup_supplier:'Supplier Ltd'},{sup_record:'R',sup_buyer:'Buyer Co'}]){
  const text=view(o,co('K1',{party:undefined}));
  const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-SUP-RECORD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-SUP-RECORD'),'error');
 }
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-SUP-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=view(OPT,co('K1'),entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-SUP-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-SUP-KIND'),'error');
 const bad=view(OPT,co('K1'),entry('X','Something',{kind:'payment'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-SUP-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-SUP-STATUS: an unknown word for the kind (also a capital) is an error; a missing status is allowed; every fixed word is accepted',async()=>{
 for(const [make,w] of [[co,'resolved'],[co,'Open'],[is,'delivered'],[is,'disputed'],[co,'done']]){const r=await verify(view(OPT,make('K1',{status:w})),'semantic');assert.equal(r.outcome,'invalid',w);assert.equal(severity(r,'SBN-SUP-STATUS'),'error',w);}
 for(const w of ['open','delivered','accepted','disputed'])assert.deepEqual(codes(await verify(view(OPT,co('K1',{status:w,evidence:'Note'})),'review')),[],w);
 for(const w of ['open','resolved','withdrawn'])assert.deepEqual(codes(await verify(view(OPT,co('K1'),is('Q1',{status:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(view(OPT,co('K1',{status:undefined})),'review')),[]);
});
test('SBN-SUP-AGREED: an unknown word is an error and draws no tick; the four words are accepted',async()=>{
 for(const w of ['Both','yes','buyer supplier']){const r=await verify(view(OPT,co('K1',{agreed:w})),'semantic');assert.equal(r.outcome,'invalid',w);assert.deepEqual(codes(r),['SBN-SUP-AGREED'],w);}
 for(const w of ['both','buyer','supplier','none'])assert.deepEqual(codes(await verify(view(OPT,co('K1',{agreed:w})),'review')),[],w);
});
test('SBN-SUP-PARTY: a party text that matches neither party and a handoff from a party to itself are warnings; a case difference matches',async()=>{
 const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid');return r;};
 assert.deepEqual(codes(await one(view(OPT,co('K1',{party:'Somebody Else'})))),['SBN-SUP-PARTY']);
 assert.deepEqual(codes(await one(view(OPT,co('K1'),is('Q1',{raised:'  SUPPLIER ltd '})))),[]);
 assert.deepEqual(codes(await one(view(OPT,co('K1'),ha('H1',{from:'Elsewhere'})))),['SBN-SUP-PARTY']);
 assert.deepEqual(codes(await one(view(OPT,co('K1'),ha('H1',{from:'Buyer Co',to:' buyer co'})))),['SBN-SUP-PARTY']);
});
test('SBN-SUP-COMMITMENT, DISPUTED, EVIDENCE, DUPLICATE and EMPTY are warnings with the words of the brief; nothing is said about counts, lateness or performance',async()=>{
 const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid');return r;};
 let r=await one(view(OPT,co('K1'),is('Q1',{commitment:'K9'})));assert.deepEqual(codes(r),['SBN-SUP-COMMITMENT']);
 r=await one(view(OPT,co('K1'),ha('H1',{commitment:'K9'})));assert.deepEqual(codes(r),['SBN-SUP-COMMITMENT']);
 r=await one(view(OPT,co('K1',{status:'disputed',agreed:'both'})));assert.deepEqual(codes(r),['SBN-SUP-DISPUTED']);assert.ok(r.diagnostics.some(d=>d.message.includes('Disputed but confirmed by both')));
 for(const w of ['delivered','accepted']){r=await one(view(OPT,co('K1',{status:w})));assert.deepEqual(codes(r),['SBN-SUP-EVIDENCE'],w);}
 r=await one(view(OPT,co('K1',{status:'open'})));assert.deepEqual(codes(r),[]);
 r=await one(view(OPT,co('K1'),co('K2',{id:' k1 '})));assert.deepEqual(codes(r),['SBN-SUP-DUPLICATE']);
 r=await one(view(OPT,co('K1'),is('Q1'),is('Q2',{id:'Q1'})));assert.deepEqual(codes(r),['SBN-SUP-DUPLICATE']);
 r=await one(view(OPT,co('K1'),ha('H1',{id:'x'}),ha('H2',{id:'x'})));assert.deepEqual(codes(r),[]);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-SUP-EMPTY']);
 const many=[...Array.from({length:40},(_,i)=>co('K'+i,{id:'K'+i})),...Array.from({length:30},(_,i)=>is('Q'+i,{id:'Q'+i,commitment:'K0'}))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
 const words=await verify(view(OPT,co('K1',{status:'open',due:'Yesterday, very late',evidence:'Performance was excellent'})),'review');
 assert.deepEqual(codes(words),[]);
});
test('all authored text is drawn, a section with no entries says none written, and no score, rate, percentage or verdict appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,sup_note:'A note, as written.'},co('K1',{note:'Commitment note',evidence:long,due:long,party:long}),is('Q1',{note:'Issue note',evidence:long,raised:long}),ha('H1',{note:'Handoff note',evidence:long,time:long,from:long,to:long})));
 for(const s of ['A note, as written.','Commitment note','Issue note','Handoff note'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=8);
 assert.ok(!t.includes('none written'));
 const none=await all(view(OPT,co('K1')));assert.equal(none.filter(x=>x==='none written').length,2);
 assert.ok(!t.some(x=>/%|score|rate|verdict|late/i.test(x)));
});
