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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/adr.js')));
const example=readFileSync('website/examples/basics/188-adr-log.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='log'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('adr.log@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const rec=(id,title,x={})=>`    element ${id} as object : ${title}\n        with\n${Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`            metadata.x_adr.${k} ${val(v)}\n`).join('')}`;
const link=(a,b)=>`    connect ${a} to ${b} as sysml.trace\n`;
const OPT={adr_log:'Payments decisions'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview log as adr.log@1\n    with\n        id "log"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const OK={status:'accepted',context:'Why',decision:'What'};
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);

test('the example verifies with no diagnostic at review level and draws the band, the cards, the numbered list and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'payments-log');
 for(const s of ['Payments platform decisions','superseded','accepted','proposed','rejected','ADR-001','Keep the monolith for billing','2025-02-11','Context','Decision','Alternatives','Rationale','Consequences','Split billing into its own service','1.','ADR-003 supersedes ADR-001','5 records: 2 accepted, 1 proposed, 1 rejected, 1 superseded'])assert.ok(t.includes(s)||t.join(' | ').includes(s),s);
});
test('alternatives are split at every semicolon, trimmed, empty items dropped',()=>{
 assert.deepEqual(q.adrItems('a; b ;c'),['a','b','c']);
 assert.deepEqual(q.adrItems('a;;c;'),['a','c']);
 assert.deepEqual(q.adrItems('x (y; z)'),['x (y','z)']);
 assert.deepEqual(q.adrItems(''),[]);assert.deepEqual(q.adrItems(5),[]);
});
test('the caption counts records and statuses in a fixed order; a zero is left out; an unknown or missing status counts in the total only',()=>{
 const r=(s)=>q.computeAdr(s.map((st,i)=>({key:'k'+i,title:'T'+i,status:st})),[],'log');
 assert.equal(q.adrCaption(r(['proposed','accepted','accepted','superseded','rejected','deprecated'])),'6 records: 2 accepted, 1 proposed, 1 rejected, 1 deprecated, 1 superseded');
 assert.equal(q.adrCaption(r(['proposed'])),'1 record: 1 proposed');
 assert.equal(q.adrCaption(r([])),'0 records');
 assert.equal(q.adrCaption(r(['Accepted',undefined])),'2 records');
 assert.equal(q.adrCaption(r(['Accepted','accepted'])),'2 records: 1 accepted');
});
test('a name in the list is the number as written, else the title; there is no automatic record number',()=>{
 const r=q.computeAdr([{key:'a',title:'First',number:7},{key:'b',title:'Second'}],[{from:'b',to:'a'}],'log');
 assert.deepEqual(r.records.map(x=>x.name),['7','Second']);assert.deepEqual(r.records.map(x=>x.number),['7','']);
});
test('SBN-ADR-LOG is a warning while drafting and an error in a review',async()=>{
 const text=view({},rec('A','Use a queue',OK));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-ADR-LOG']);assert.equal(severity(d,'SBN-ADR-LOG'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-ADR-LOG'),'error');
 assert.deepEqual(codes(await verify(view({adr_note:'only a note'},rec('A','Use a queue',OK)),'semantic')),['SBN-ADR-LOG']);
});
test('SBN-ADR-STATUS: an unknown word (also in other capitals) is an error, a missing status a warning while drafting and an error in a review; the record is still drawn',async()=>{
 for(const word of ['approved','Accepted']){
  const text=view(OPT,rec('A','Use a queue',{...OK,status:word}));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',word);assert.deepEqual(codes(r),['SBN-ADR-STATUS']);
  const t=await all(text);assert.ok(t.includes(word));assert.ok(t.includes('Use a queue'));
 }
 const text=view(OPT,rec('A','Use a queue',{context:'Why'}));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-ADR-STATUS']);assert.equal(severity(d,'SBN-ADR-STATUS'),'warning');assert.equal(severity(r,'SBN-ADR-STATUS'),'error');
});
test('SBN-ADR-FIELD: a decided record with no decision and any record with no context are warnings; a proposed record needs no decision',async()=>{
 const a=await verify(view(OPT,rec('A','Use a queue',{status:'accepted',context:'Why'})),'review');
 assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-ADR-FIELD']);assert.ok(a.diagnostics.some(d=>/no decision/.test(d.message)));
 const b=await verify(view(OPT,rec('A','Use a queue',{status:'proposed',decision:'Maybe'})),'review');
 assert.deepEqual(codes(b),['SBN-ADR-FIELD']);assert.ok(b.diagnostics.some(d=>/no context/.test(d.message)));
 assert.deepEqual(codes(await verify(view(OPT,rec('A','Use a queue',{status:'proposed',context:'Why'})),'review')),[]);
});
test('SBN-ADR-SUPERSEDE: a self link, a cycle and a link to a note are errors, not drawn and not counted; a link written later keeps its number',async()=>{
 const two=view(OPT,rec('A','Old',{...OK,status:'superseded'}),rec('B','Newer',{...OK,status:'superseded'}),rec('C','Newest',OK));
 for(const bad of [link('A','A'),link('A','B')+link('B','A')]){
  const text=two+link('B','C').replace('B to C','C to B')+bad;
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',bad);assert.ok(codes(r).includes('SBN-ADR-SUPERSEDE'));assert.equal(severity(r,'SBN-ADR-SUPERSEDE'),'error');
 }
 const text=two+link('C','B')+link('B','A')+link('A','C');
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');
 const t=await all(text);assert.ok(t.join(' | ').includes('Newest supersedes Newer'));assert.ok(t.join(' | ').includes('Newer supersedes Old'));assert.ok(!t.includes('3.'),'the cycle link is not counted');
 const note=two+'    element N as note : Remark\n'+link('C','N');
 const n=await verify(note,'semantic');assert.ok(n.outcome==='invalid'||codes(n).includes('SBN-ADR-SUPERSEDE'),JSON.stringify(n.diagnostics));
});
test('a newer record may stand above or below the older one: both directions are drawn and numbered',async()=>{
 const text=view(OPT,rec('A','Newer written first',OK),rec('B','Older written second',{...OK,status:'superseded'}),link('A','B'));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);
 assert.ok((await all(text)).join(' | ').includes('Newer written first supersedes Older written second'));
});
test('SBN-ADR-SUPERSEDE warnings: a superseded record whose status says otherwise, and a superseded status no link supports',async()=>{
 const a=await verify(view(OPT,rec('A','Old',OK),rec('B','New',OK),link('B','A')),'review');
 assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-ADR-SUPERSEDE']);assert.equal(severity(a,'SBN-ADR-SUPERSEDE'),'warning');
 const b=await verify(view(OPT,rec('A','Old',{...OK,status:'superseded'})),'review');
 assert.equal(b.outcome,'valid');assert.deepEqual(codes(b),['SBN-ADR-SUPERSEDE']);
});
test('SBN-ADR-DUPLICATE: the same number text (ignoring capitals and spaces) and the same link twice are warnings; the link is drawn once',async()=>{
 const text=view(OPT,rec('A','Old',{...OK,number:'ADR-1',status:'superseded'}),rec('B','New',{...OK,number:' adr-1 '}),link('B','A')+link('B','A'));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-ADR-DUPLICATE','SBN-ADR-DUPLICATE']);
 const t=await all(text);assert.ok(t.includes('1.'));assert.ok(!t.includes('2.'));
});
test('SBN-ADR-EMPTY: no record is a warning, the caption says 0 records',async()=>{
 const text=view(OPT,'    element N as note : Nothing decided yet\n');
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-ADR-EMPTY']);
 assert.ok((await all(text)).includes('0 records'));
});
test('a number written without quotes is drawn as its digits; a record with only a title and a status draws no section',async()=>{
 const text=view(OPT,rec('A','Only a title',{status:'proposed',number:7}));
 const t=await all(text);assert.ok(t.includes('7'));assert.ok(t.includes('Only a title'));for(const w of ['Context','Decision','Alternatives','Rationale','Consequences'])assert.ok(!t.includes(w),w);
});
test('every authored text is drawn, even when it is long, and the card grows instead of cutting it',async()=>{
 const long='A very long text that has many words and must wrap in its place and still be drawn in full whatever the width of the card';
 const text=view({adr_log:long,adr_note:long},rec('A',long,{number:long,status:'accepted',date:long,context:long,decision:long,alternatives:long+'; '+long,rationale:long,consequences:long}));
 const t=(await all(text)).join(' ');
 for(const word of ['very','long','text','full','whatever','card'])assert.ok(t.includes(word),word);
 assert.ok((t.match(/whatever the/g)||[]).length>=3||(t.match(/card/g)||[]).length>=10);
});
